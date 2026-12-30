"""Place review API (raw SQL). Any visitor can read; writes need a session and ownership."""
from django.db import connection, transaction, IntegrityError
from django.views.decorators.http import require_http_methods

from apps.executions.views.common import api_error, api_success, authenticated_user_id, parse_json_body

MAX_TEXT = 2000

REVIEW_SELECT = """
    SELECT r.review_id, r.rating, r.review_text, r.created_at, r.updated_at, u.user_id, u.username,
           COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), u.username) AS full_name
    FROM reviews r JOIN users u ON u.user_id = r.user_id
"""


def review_rows(cursor, where, params, viewer_id, limit=20, offset=0):
    cursor.execute(
        REVIEW_SELECT + f" WHERE {where} ORDER BY r.created_at DESC, r.review_id DESC LIMIT %s OFFSET %s",
        [*params, limit, offset],
    )
    names = [c[0] for c in cursor.description]
    rows = [dict(zip(names, row)) for row in cursor.fetchall()]
    for row in rows:
        row["is_owner"] = viewer_id is not None and row["user_id"] == viewer_id
    return rows


def review_stats(cursor, place_id):
    cursor.execute("SELECT ROUND(AVG(rating), 1), COUNT(*) FROM reviews WHERE place_id = %s", [place_id])
    average, count = cursor.fetchone()
    return {"average_rating": float(average) if average is not None else None, "review_count": count}


def _validated(request):
    data = parse_json_body(request)
    rating, text = data.get("rating"), data.get("review_text")
    if isinstance(rating, bool) or not isinstance(rating, int) or not 1 <= rating <= 5:
        raise ValueError("امتیاز باید عددی بین ۱ تا ۵ باشد.")
    if not isinstance(text, str) or len(text.strip()) < 3:
        raise ValueError("متن نظر باید حداقل ۳ کاراکتر باشد.")
    if len(text.strip()) > MAX_TEXT or "\x00" in text:
        raise ValueError("متن نظر معتبر نیست یا بیش از ۲۰۰۰ کاراکتر است.")
    return rating, text.strip()


def _place_exists(cursor, place_id):
    cursor.execute("SELECT 1 FROM places WHERE place_id = %s", [place_id])
    return cursor.fetchone() is not None


@require_http_methods(["GET", "POST"])
def place_reviews(request, place_id):
    user_id = authenticated_user_id(request)
    with connection.cursor() as cursor:
        if not _place_exists(cursor, place_id):
            return api_error("مکان موردنظر پیدا نشد.", 404)
        if request.method == "GET":
            try:
                page = max(1, min(100000, int(request.GET.get("page", 1))))
            except ValueError:
                return api_error("شماره صفحه معتبر نیست.")
            stats = review_stats(cursor, place_id)
            mine = review_rows(cursor, "r.place_id = %s AND r.user_id = %s", [place_id, user_id], user_id, 1) if user_id else []
            return api_success(
                reviews=review_rows(cursor, "r.place_id = %s", [place_id], user_id, 20, (page - 1) * 20),
                my_review=mine[0] if mine else None, page=page,
                total_pages=(stats["review_count"] + 19) // 20, **stats,
            )
    if not user_id:
        return api_error("برای ثبت نظر ابتدا وارد حساب کاربری شوید.", 401)
    try:
        rating, text = _validated(request)
    except ValueError as exc:
        return api_error(str(exc))
    duplicate = "شما قبلاً برای این مکان نظر ثبت کرده‌اید؛ می‌توانید آن را ویرایش کنید."
    try:
        with transaction.atomic(), connection.cursor() as cursor:
            # قفل ردیف کاربر، دو درخواست هم‌زمان را سریالی می‌کند.
            cursor.execute("SELECT 1 FROM users WHERE user_id = %s AND is_active FOR UPDATE", [user_id])
            if not cursor.fetchone():
                return api_error("حساب کاربری فعال پیدا نشد.", 401)
            cursor.execute("SELECT 1 FROM reviews WHERE user_id = %s AND place_id = %s", [user_id, place_id])
            if cursor.fetchone():
                return api_error(duplicate, 409)
            cursor.execute(
                "INSERT INTO reviews (user_id, place_id, rating, review_text) VALUES (%s, %s, %s, %s) RETURNING review_id",
                [user_id, place_id, rating, text],
            )
            review_id = cursor.fetchone()[0]
            review = review_rows(cursor, "r.review_id = %s", [review_id], user_id, 1)[0]
            stats = review_stats(cursor, place_id)
    except IntegrityError:
        return api_error(duplicate, 409)
    return api_success("نظر شما ثبت شد.", status=201, review=review, **stats)


@require_http_methods(["PATCH", "DELETE"])
def place_review_detail(request, place_id, review_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("ابتدا وارد حساب کاربری شوید.", 401)
    if request.method == "PATCH":
        try:
            rating, text = _validated(request)
        except ValueError as exc:
            return api_error(str(exc))
    with transaction.atomic(), connection.cursor() as cursor:
        owned = [review_id, place_id, user_id]
        where = "review_id = %s AND place_id = %s AND user_id = %s"
        if request.method == "DELETE":
            cursor.execute(f"DELETE FROM reviews WHERE {where}", owned)
        else:
            cursor.execute(
                f"UPDATE reviews SET rating = %s, review_text = %s, updated_at = CURRENT_TIMESTAMP WHERE {where}",
                [rating, text, *owned],
            )
        if cursor.rowcount == 0:
            return api_error("نظر پیدا نشد یا متعلق به شما نیست.", 404)
        stats = review_stats(cursor, place_id)
    return api_success("نظر حذف شد." if request.method == "DELETE" else "نظر ویرایش شد.", **stats)
