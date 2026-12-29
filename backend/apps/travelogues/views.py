"""Travelogues API (raw SQL). 'published' is public; 'draft' is visible only to its owner."""
import base64
import binascii
import io
import uuid
from datetime import date
from urllib.parse import unquote, urlsplit

from django.conf import settings
from django.core.files.base import ContentFile
from django.core.files.storage import default_storage
from django.db import connection, transaction, IntegrityError
from django.views.decorators.http import require_GET, require_http_methods
from PIL import Image

from apps.executions.views.common import api_error, api_success, authenticated_user_id, parse_json_body

DEFAULT_COVER = "masal"
MAX_PHOTO = 1_300_000
MAX_ENTRIES = 60


def rows(cursor, sql, params=()):
    cursor.execute(sql, params)
    names = [c[0] for c in cursor.description]
    return [dict(zip(names, row)) for row in cursor.fetchall()]


def media_url(request, path):
    return request.build_absolute_uri(default_storage.url(path)) if path else None


def serialize(request, cursor, records, viewer_id):
    """Public DTO: never includes contact data. Fixed number of queries for any list size."""
    if not records:
        return []
    ids = [r["travelogue_id"] for r in records]
    entries = rows(cursor, """
        SELECT e.travelogue_id, e.day_number, e.title, e.body, e.photo_url, e.place_id, p.name AS place_name
        FROM travelogue_entries e LEFT JOIN places p ON p.place_id = e.place_id
        WHERE e.travelogue_id = ANY(%s) ORDER BY e.travelogue_id, e.day_number, e.sort_order
    """, [ids])
    photos = rows(cursor, """
        SELECT travelogue_id, image_url FROM travelogue_photos
        WHERE travelogue_id = ANY(%s) ORDER BY sort_order, photo_id
    """, [ids])
    result = []
    for r in records:
        tid = r["travelogue_id"]
        owner = viewer_id == r["user_id"]
        result.append({
            "id": r["slug"],
            "title": r["title"],
            "summary": r["summary"] or "",
            "body": r["body"] or "",
            "city": r["city_name"] or r["province_name"] or "",
            "cityId": r["city_id"],
            "author": r["author"],
            "authorUsername": r["username"],
            "image": media_url(request, r["cover_image_url"]) or DEFAULT_COVER,
            "status": "published" if r["status"] == "published" else "draft",
            "createdAt": r["created_at"].isoformat(),
            "publishedAt": r["published_at"].isoformat() if r["published_at"] else None,
            "startDate": r["start_date"].isoformat() if r["start_date"] else None,
            "endDate": r["end_date"].isoformat() if r["end_date"] else None,
            "place": str(r["place_id"]) if r["place_id"] else None,
            "placeName": r["place_name"],
            "planId": str(r["public_plan_id"]) if r["public_plan_id"] else None,
            "trip": str(r["execution_id"]) if owner and r["execution_id"] else None,
            "likes": r["likes"],
            "liked": r["liked"],
            "isOwner": owner,
            "photos": [media_url(request, p["image_url"]) for p in photos if p["travelogue_id"] == tid],
            "journal": [{
                "day": e["day_number"], "title": e["title"], "text": e["body"],
                "photo": media_url(request, e["photo_url"]),
                "placeId": str(e["place_id"]) if e["place_id"] else None,
                "placeName": e["place_name"],
            } for e in entries if e["travelogue_id"] == tid],
        })
    return result


def select_travelogues(cursor, viewer_id, where, params, order="t.created_at DESC", limit=50, offset=0):
    return rows(cursor, f"""
        SELECT t.travelogue_id, t.slug, t.user_id, t.title, t.summary, t.body, t.cover_image_url, t.status,
               t.city_id, t.province_id, t.place_id, t.execution_id, t.created_at, t.published_at,
               t.start_date, t.end_date, u.username,
               COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), u.username) AS author,
               c.name AS city_name, pr.name AS province_name, p.name AS place_name,
               pc.plan_card_id AS public_plan_id,
               (SELECT COUNT(*) FROM travelogue_likes l WHERE l.travelogue_id = t.travelogue_id) AS likes,
               EXISTS (SELECT 1 FROM travelogue_likes l
                       WHERE l.travelogue_id = t.travelogue_id AND l.user_id = %s) AS liked
        FROM travelogues t
        JOIN users u ON u.user_id = t.user_id
        LEFT JOIN cities c ON c.city_id = t.city_id
        LEFT JOIN provinces pr ON pr.province_id = t.province_id
        LEFT JOIN places p ON p.place_id = t.place_id
        LEFT JOIN plan_cards pc ON pc.plan_card_id = t.plan_card_id
             AND pc.visibility = 'public' AND pc.status = 'published'
        WHERE {where}
        ORDER BY {order}, t.travelogue_id DESC
        LIMIT %s OFFSET %s
    """, [viewer_id, *params, limit, offset])


def get_one(request, cursor, slug, viewer_id):
    found = select_travelogues(cursor, viewer_id,
                               "t.slug = %s AND (t.status = 'published' OR t.user_id = %s)", [slug, viewer_id])
    return serialize(request, cursor, found, viewer_id)[0] if found else None


# ---------- write helpers ----------

class Images:
    """Turns client values into stored relative paths and remembers files written in this request."""

    def __init__(self, allowed):
        self.allowed = set(allowed)
        self.created = []

    def store(self, value):
        if value in (None, "", DEFAULT_COVER):
            return None
        if not isinstance(value, str):
            raise ValueError("تصویر معتبر نیست.")
        if value.startswith("data:image/"):
            return self._save(value)
        path = unquote(urlsplit(value).path)
        prefix = settings.MEDIA_URL
        relative = path[len(prefix):] if path.startswith(prefix) else None
        if relative not in self.allowed:
            raise ValueError("آدرس تصویر مجاز نیست.")
        return relative

    def _save(self, value):
        try:
            raw = base64.b64decode(value.split(",", 1)[1], validate=True)
            if len(raw) > MAX_PHOTO:
                raise ValueError("حجم تصویر بیش از حد مجاز است.")
            with Image.open(io.BytesIO(raw)) as image:
                extension = {"JPEG": "jpg", "PNG": "png", "WEBP": "webp"}.get(image.format)
                if not extension or image.width * image.height > 25_000_000:
                    raise ValueError("فقط تصاویر JPG، PNG و WEBP با ابعاد معقول مجازند.")
                image.verify()
        except (IndexError, binascii.Error, OSError, SyntaxError, Image.DecompressionBombError):
            raise ValueError("فایل انتخاب‌شده تصویر معتبر نیست.")
        path = default_storage.save(f"travelogues/{uuid.uuid4().hex}.{extension}", ContentFile(raw))
        self.created.append(path)
        return path

    def discard(self):
        for path in self.created:
            default_storage.delete(path)


def stored_paths(cursor, travelogue_id):
    cursor.execute("""
        SELECT cover_image_url FROM travelogues WHERE travelogue_id = %s
        UNION SELECT image_url FROM travelogue_photos WHERE travelogue_id = %s
        UNION SELECT photo_url FROM travelogue_entries WHERE travelogue_id = %s
    """, [travelogue_id] * 3)
    return {r[0] for r in cursor.fetchall() if r[0]}


def remove_unused(paths):
    # فقط فایل‌های خود سفرنامه؛ عکس خاطرات اجرای سفر دست‌نخورده می‌ماند.
    for path in paths:
        if path.startswith("travelogues/"):
            default_storage.delete(path)


def text_field(data, key, limit, label):
    value = data.get(key) or ""
    if not isinstance(value, str) or len(value.strip()) > limit or "\x00" in value:
        raise ValueError(f"{label} معتبر نیست (حداکثر {limit} نویسه).")
    return value.strip()


def optional_id(value, label):
    if value in (None, ""):
        return None
    if isinstance(value, bool) or not str(value).isdigit() or not 0 < int(value) < 2**62:
        raise ValueError(f"{label} معتبر نیست.")
    return int(value)


def optional_date(value):
    if not value:
        return None
    try:
        return date.fromisoformat(value)
    except (TypeError, ValueError):
        raise ValueError("تاریخ سفر معتبر نیست.")


def validate(cursor, data):
    status = data.get("status", "draft")
    if status not in ("draft", "published"):
        raise ValueError("وضعیت انتشار معتبر نیست.")
    doc = {
        "status": status,
        "title": text_field(data, "title", 200, "عنوان"),
        "body": text_field(data, "body", 10000, "متن"),
        "city_id": optional_id(data.get("cityId"), "شهر"),
        "start_date": optional_date(data.get("startDate")),
        "end_date": optional_date(data.get("endDate")),
        "province_id": None,
    }
    if doc["start_date"] and doc["end_date"] and doc["end_date"] < doc["start_date"]:
        raise ValueError("تاریخ پایان نباید قبل از تاریخ شروع باشد.")
    if doc["city_id"]:
        cursor.execute("SELECT province_id FROM cities WHERE city_id = %s", [doc["city_id"]])
        found = cursor.fetchone()
        if not found:
            raise ValueError("شهر انتخاب‌شده وجود ندارد.")
        doc["province_id"] = found[0]
    journal = data.get("journal") or []
    photos = data.get("photos") or []
    if not isinstance(journal, list) or len(journal) > MAX_ENTRIES:
        raise ValueError(f"حداکثر {MAX_ENTRIES} توقف قابل ثبت است.")
    if not isinstance(photos, list) or len(photos) > 6:
        raise ValueError("حداکثر ۶ عکس در آلبوم مجاز است.")
    entries = []
    for item in journal:
        if not isinstance(item, dict):
            raise ValueError("اطلاعات توقف معتبر نیست.")
        day = optional_id(item.get("day"), "شماره روز")
        if not day or day > 60:
            raise ValueError("شماره روز باید بین ۱ تا ۶۰ باشد.")
        entries.append({
            "day": day, "title": text_field(item, "title", 200, "عنوان توقف"),
            "text": text_field(item, "text", 20000, "توضیح توقف"),
            "place_id": optional_id(item.get("placeId"), "مکان توقف"), "photo": item.get("photo"),
        })
    # مکان مرتبط را کاربر جداگانه انتخاب نمی‌کند؛ همان مکان‌های بازدیدشده است.
    visited = [e["place_id"] for e in sorted(entries, key=lambda e: e["day"]) if e["place_id"]]
    doc["place_id"] = visited[0] if visited else None
    wanted = set(visited)
    names = {}
    if wanted:
        cursor.execute("SELECT place_id, name FROM places WHERE place_id = ANY(%s)", [list(wanted)])
        names = dict(cursor.fetchall())
    if set(names) != wanted:
        raise ValueError("یکی از مکان‌های انتخاب‌شده وجود ندارد.")
    for e in entries:
        e["title"] = e["title"] or names.get(e["place_id"]) or f"توقف روز {e['day']}"
    if status == "published" and not (doc["title"] and doc["city_id"] and (doc["body"] or any(e["text"] for e in entries))):
        raise ValueError("برای انتشار، عنوان، شهر و متن سفرنامه لازم است.")
    doc["title"] = doc["title"] or "سفرنامه بدون عنوان"
    return doc, entries, photos


def save_document(cursor, travelogue_id, data, images):
    doc, entries, photos = validate(cursor, data)
    cover = images.store(data.get("image"))
    cursor.execute("""
        UPDATE travelogues SET title = %s, body = %s, summary = %s, cover_image_url = %s, status = %s,
            city_id = %s, province_id = %s, place_id = %s, start_date = %s, end_date = %s,
            published_at = CASE WHEN %s = 'published' THEN COALESCE(published_at, CURRENT_TIMESTAMP) END,
            updated_at = CURRENT_TIMESTAMP
        WHERE travelogue_id = %s
    """, [doc["title"], doc["body"], doc["body"][:200], cover, doc["status"], doc["city_id"],
          doc["province_id"], doc["place_id"], doc["start_date"], doc["end_date"], doc["status"], travelogue_id])
    stored_entries = [(e, images.store(e["photo"])) for e in entries]
    stored_photos = [images.store(p) for p in photos]
    cursor.execute("DELETE FROM travelogue_entries WHERE travelogue_id = %s", [travelogue_id])
    order = {}
    for e, photo in stored_entries:
        order[e["day"]] = order.get(e["day"], -1) + 1
        cursor.execute("""
            INSERT INTO travelogue_entries (travelogue_id, day_number, title, body, photo_url, sort_order, place_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, [travelogue_id, e["day"], e["title"], e["text"], photo, order[e["day"]], e["place_id"]])
    cursor.execute("DELETE FROM travelogue_photos WHERE travelogue_id = %s", [travelogue_id])
    for index, path in enumerate(p for p in stored_photos if p):
        cursor.execute("INSERT INTO travelogue_photos (travelogue_id, image_url, sort_order) VALUES (%s, %s, %s)",
                       [travelogue_id, path, index])


def new_row(cursor, user_id, execution_id=None, plan_card_id=None):
    cursor.execute("""
        INSERT INTO travelogues (slug, user_id, title, execution_id, plan_card_id)
        VALUES (%s, %s, 'سفرنامه بدون عنوان', %s, %s) RETURNING travelogue_id, slug
    """, ["story-" + uuid.uuid4().hex[:20], user_id, execution_id, plan_card_id])
    return cursor.fetchone()


def create_from_execution(cursor, user_id, execution_id):
    """Private draft from a completed trip. Returns the slug (existing one if already created)."""
    cursor.execute("""
        SELECT plan_card_id, plan_title_snapshot, start_date, end_date, status
        FROM plan_executions WHERE execution_id = %s AND user_id = %s FOR UPDATE
    """, [execution_id, user_id])
    trip = cursor.fetchone()
    if not trip:
        return None, api_error("سفر موردنظر پیدا نشد.", 404)
    plan_card_id, title, start, end, status = trip
    if status != "completed":
        return None, api_error("فقط از سفر پایان‌یافته می‌توان سفرنامه ساخت.", 409)
    cursor.execute("SELECT slug FROM travelogues WHERE execution_id = %s", [execution_id])
    existing = cursor.fetchone()
    if existing:
        return existing[0], None
    travelogue_id, slug = new_row(cursor, user_id, execution_id, plan_card_id)
    cursor.execute("""
        SELECT p.city_id, c.province_id FROM daily_execution_items i
        JOIN execution_days d USING (execution_day_id)
        JOIN places p ON p.place_id = i.place_id JOIN cities c ON c.city_id = p.city_id
        WHERE d.execution_id = %s GROUP BY 1, 2 ORDER BY COUNT(*) DESC, 1 LIMIT 1
    """, [execution_id])
    city = cursor.fetchone() or (None, None)
    cursor.execute("""
        UPDATE travelogues SET title = %s, start_date = %s, end_date = %s, city_id = %s, province_id = %s
        WHERE travelogue_id = %s
    """, [title[:200], start, end, city[0], city[1], travelogue_id])
    stops = rows(cursor, """
        SELECT d.day_number, i.title_snapshot, i.place_id, m.memory_text, m.media_url
        FROM daily_execution_items i
        JOIN execution_days d USING (execution_day_id)
        LEFT JOIN memories m USING (execution_item_id)
        WHERE d.execution_id = %s AND i.status = 'completed'
        ORDER BY d.day_number, i.sort_order, i.execution_item_id
    """, [execution_id])
    order = {}
    marker = f"{settings.MEDIA_URL}memories/{execution_id}/"
    for stop in stops[:MAX_ENTRIES]:
        day = stop["day_number"]
        order[day] = order.get(day, -1) + 1
        url_path = unquote(urlsplit(stop["media_url"] or "").path)
        photo = url_path[len(settings.MEDIA_URL):] if url_path.startswith(marker) and ".." not in url_path else None
        cursor.execute("""
            INSERT INTO travelogue_entries (travelogue_id, day_number, title, body, photo_url, sort_order, place_id)
            VALUES (%s, %s, %s, %s, %s, %s, %s)
        """, [travelogue_id, day, stop["title_snapshot"], stop["memory_text"] or "", photo, order[day], stop["place_id"]])
    return slug, None


# ---------- views ----------

def public_list(request):
    viewer = authenticated_user_id(request)
    where, params = ["t.status = 'published'", "u.is_active"], []
    try:
        page = max(1, min(100000, int(request.GET.get("page", 1))))
        size = max(1, min(30, int(request.GET.get("page_size", 12))))
        province = optional_id(request.GET.get("province_id"), "استان")
        city = optional_id(request.GET.get("city_id"), "شهر")
        category = optional_id(request.GET.get("category_id"), "دسته‌بندی")
    except ValueError:
        return api_error("پارامترهای فیلتر معتبر نیست.")
    sort = request.GET.get("sort_by", "latest")
    if sort not in ("latest", "popular"):
        return api_error("مرتب‌سازی معتبر نیست.")
    search = (request.GET.get("search") or "").strip()[:100]
    author = (request.GET.get("author") or "").strip()[:150]
    if search:
        pattern = "%" + search.replace("\\", "\\\\").replace("%", "\\%").replace("_", "\\_") + "%"
        where.append("(t.title ILIKE %s OR t.body ILIKE %s OR CONCAT(u.first_name, ' ', u.last_name) ILIKE %s"
                     " OR EXISTS (SELECT 1 FROM cities x WHERE x.city_id = t.city_id AND x.name ILIKE %s))")
        params += [pattern] * 4
    if author:
        where.append("(u.username = %s OR CONCAT(u.first_name, ' ', u.last_name) = %s)")
        params += [author, author]
    if province:
        where.append("t.province_id = %s")
        params.append(province)
    if city:
        where.append("t.city_id = %s")
        params.append(city)
    if category:
        where.append("EXISTS (SELECT 1 FROM places x WHERE x.category_id = %s AND (x.place_id = t.place_id OR"
                     " x.place_id IN (SELECT place_id FROM travelogue_entries e WHERE e.travelogue_id = t.travelogue_id)))")
        params.append(category)
    clause = " AND ".join(where)
    order = "likes DESC, t.published_at DESC" if sort == "popular" else "t.published_at DESC"
    with connection.cursor() as cursor:
        cursor.execute(f"SELECT COUNT(*) FROM travelogues t JOIN users u ON u.user_id = t.user_id WHERE {clause}", params)
        total = cursor.fetchone()[0]
        found = select_travelogues(cursor, viewer, clause, params, order, size, (page - 1) * size)
        items = serialize(request, cursor, found, viewer)
    return api_success(travelogues=items, pagination={
        "page": page, "page_size": size, "total_count": total, "total_pages": (total + size - 1) // size})


@require_http_methods(["GET", "POST"])
def travelogues(request):
    if request.method == "GET":
        return public_list(request)
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ساخت سفرنامه وارد حساب کاربری شوید.", 401)
    images = Images([])
    try:
        data = parse_json_body(request)
        with transaction.atomic(), connection.cursor() as cursor:
            if data.get("executionId") is not None:
                slug, error = create_from_execution(cursor, user_id, optional_id(data["executionId"], "سفر"))
                if error:
                    return error
            else:
                travelogue_id, slug = new_row(cursor, user_id)
                save_document(cursor, travelogue_id, data, images)
            item = get_one(request, cursor, slug, user_id)
    except ValueError as exc:
        images.discard()
        return api_error(str(exc))
    except IntegrityError:
        images.discard()
        return api_error("ذخیره سفرنامه با محدودیت‌های داده سازگار نیست.", 409)
    except Exception:
        images.discard()
        raise
    return api_success("سفرنامه ساخته شد.", status=201, travelogue=item)


@require_GET
def my_travelogues(request):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("ابتدا وارد حساب کاربری شوید.", 401)
    with connection.cursor() as cursor:
        found = select_travelogues(cursor, user_id, "t.user_id = %s", [user_id], limit=200)
        return api_success(travelogues=serialize(request, cursor, found, user_id))


@require_http_methods(["GET", "PUT", "DELETE"])
def travelogue_detail(request, slug):
    user_id = authenticated_user_id(request)
    if request.method == "GET":
        with connection.cursor() as cursor:
            item = get_one(request, cursor, slug, user_id)
        return api_success(travelogue=item) if item else api_error("سفرنامه پیدا نشد.", 404)
    if not user_id:
        return api_error("ابتدا وارد حساب کاربری شوید.", 401)
    images = Images([])
    try:
        data = parse_json_body(request) if request.method == "PUT" else None
        with transaction.atomic(), connection.cursor() as cursor:
            cursor.execute("SELECT travelogue_id FROM travelogues WHERE slug = %s AND user_id = %s FOR UPDATE",
                           [slug, user_id])
            owned = cursor.fetchone()
            if not owned:
                return api_error("سفرنامه پیدا نشد.", 404)
            before = stored_paths(cursor, owned[0])
            if request.method == "DELETE":
                cursor.execute("DELETE FROM travelogues WHERE travelogue_id = %s", [owned[0]])
                transaction.on_commit(lambda: remove_unused(before))
                return api_success("سفرنامه حذف شد.")
            images.allowed = before
            save_document(cursor, owned[0], data, images)
            after = stored_paths(cursor, owned[0])
            transaction.on_commit(lambda: remove_unused(before - after))
            item = get_one(request, cursor, slug, user_id)
    except ValueError as exc:
        images.discard()
        return api_error(str(exc))
    except IntegrityError:
        images.discard()
        return api_error("ذخیره سفرنامه با محدودیت‌های داده سازگار نیست.", 409)
    except Exception:
        images.discard()
        raise
    return api_success("سفرنامه ذخیره شد.", travelogue=item)


@require_http_methods(["POST", "DELETE"])
def travelogue_like(request, slug):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای پسندیدن وارد حساب کاربری شوید.", 401)
    with transaction.atomic(), connection.cursor() as cursor:
        cursor.execute("SELECT travelogue_id FROM travelogues WHERE slug = %s AND status = 'published'", [slug])
        found = cursor.fetchone()
        if not found:
            return api_error("سفرنامه پیدا نشد.", 404)
        if request.method == "POST":
            cursor.execute("INSERT INTO travelogue_likes (user_id, travelogue_id) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                           [user_id, found[0]])
        else:
            cursor.execute("DELETE FROM travelogue_likes WHERE user_id = %s AND travelogue_id = %s", [user_id, found[0]])
        cursor.execute("SELECT COUNT(*) FROM travelogue_likes WHERE travelogue_id = %s", [found[0]])
        likes = cursor.fetchone()[0]
    return api_success(likes=likes, liked=request.method == "POST")


def _commentable(cursor, slug, user_id):
    cursor.execute("SELECT travelogue_id, user_id FROM travelogues WHERE slug = %s AND (status = 'published' OR user_id = %s)",
                   [slug, user_id])
    return cursor.fetchone()


@require_http_methods(["GET", "POST"])
def travelogue_comments(request, slug):
    user_id = authenticated_user_id(request)
    with connection.cursor() as cursor:
        story = _commentable(cursor, slug, user_id)
        if not story:
            return api_error("سفرنامه پیدا نشد.", 404)
        if request.method == "POST":
            if not user_id:
                return api_error("برای ثبت دیدگاه وارد حساب کاربری شوید.", 401)
            try:
                body = text_field(parse_json_body(request), "body", 1000, "دیدگاه")
            except ValueError as exc:
                return api_error(str(exc))
            if len(body) < 2:
                return api_error("متن دیدگاه خیلی کوتاه است.")
            cursor.execute("INSERT INTO travelogue_comments (travelogue_id, user_id, body) VALUES (%s, %s, %s)",
                           [story[0], user_id, body])
        found = rows(cursor, """
            SELECT c.comment_id AS id, c.body, c.created_at, c.user_id,
                   COALESCE(NULLIF(TRIM(CONCAT(u.first_name, ' ', u.last_name)), ''), u.username) AS name
            FROM travelogue_comments c JOIN users u ON u.user_id = c.user_id
            WHERE c.travelogue_id = %s ORDER BY c.created_at DESC, c.comment_id DESC LIMIT 100
        """, [story[0]])
    for item in found:
        author = item.pop("user_id")
        item["can_delete"] = user_id is not None and user_id in (author, story[1])
    return api_success(status=201 if request.method == "POST" else 200, comments=found)


@require_http_methods(["DELETE"])
def travelogue_comment(request, slug, comment_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("ابتدا وارد حساب کاربری شوید.", 401)
    with connection.cursor() as cursor:
        # نویسنده‌ی دیدگاه یا صاحب سفرنامه
        cursor.execute("""
            DELETE FROM travelogue_comments c USING travelogues t
            WHERE c.comment_id = %s AND t.travelogue_id = c.travelogue_id AND t.slug = %s
              AND (c.user_id = %s OR t.user_id = %s)
        """, [comment_id, slug, user_id, user_id])
        if cursor.rowcount == 0:
            return api_error("دیدگاه پیدا نشد.", 404)
    return api_success("دیدگاه حذف شد.")
