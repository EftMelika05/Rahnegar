from datetime import timedelta

from django.db import connection, transaction
from django.views.decorators.http import require_http_methods, require_POST

from .common import (
    authenticated_user_id, parse_json_body, positive_int, api_error, api_success,
    get_owned_execution, parse_time_value,
)


@require_POST
def advance_execution_day(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ادامه سفر ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
    except ValueError as exc:
        return api_error(str(exc))

    with transaction.atomic():
        with connection.cursor() as cursor:
            execution = get_owned_execution(cursor, execution_id, user_id, lock=True)
            if not execution:
                return api_error("اجرای سفر پیدا نشد.", 404)
            total_days, current_day, status = execution[4], execution[7], execution[8]
            if status != "in_progress":
                return api_error("این سفر در حال اجرا نیست.", 409)
            if current_day >= total_days:
                return api_error("روز دیگری برای شروع وجود ندارد؛ سفر را پایان دهید.", 409)
            cursor.execute("""
                SELECT COUNT(*)
                FROM daily_execution_items dei
                JOIN execution_days ed ON ed.execution_day_id = dei.execution_day_id
                WHERE ed.execution_id = %s AND ed.day_number = %s
                  AND dei.status NOT IN ('completed', 'skipped')
            """, [execution_id, current_day])
            unresolved = cursor.fetchone()[0]
            if unresolved:
                return api_error("ابتدا وضعیت تمام فعالیت‌های روز جاری را مشخص کنید.", 409,
                                 unresolvedActivities=unresolved)
            next_day = current_day + 1
            cursor.execute("""
                UPDATE plan_executions
                SET current_day = %s, updated_at = CURRENT_TIMESTAMP
                WHERE execution_id = %s
            """, [next_day, execution_id])
    return api_success("روز بعد با موفقیت شروع شد.", current_day=next_day)


@require_http_methods(["PUT", "PATCH"])
def update_future_execution_day(request, execution_id, day_id):
    """Replace all scheduled items for a future day; past/current days are immutable."""
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ویرایش برنامه ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        day_id = positive_int(day_id, "شناسه روز")
        data = parse_json_body(request)
    except ValueError as exc:
        return api_error(str(exc))
    activities = data.get("activities")
    if not isinstance(activities, list):
        return api_error("فهرست فعالیت‌های روز معتبر نیست.")

    prepared = []
    for index, item in enumerate(activities):
        if not isinstance(item, dict):
            return api_error("ساختار یکی از فعالیت‌ها معتبر نیست.")
        title = item.get("title")
        if not isinstance(title, str) or not title.strip() or len(title.strip()) > 200:
            return api_error("عنوان فعالیت معتبر نیست.")
        try:
            start_time = parse_time_value(item.get("start_time", item.get("startTime")), "ساعت شروع")
            end_time = parse_time_value(item.get("end_time", item.get("endTime")), "ساعت پایان")
            duration = item.get("duration_minutes", item.get("durationMinutes"))
            duration = int(duration) if duration not in (None, "") else None
            place_id = item.get("place_id", item.get("placeId"))
            place_id = positive_int(place_id, "شناسه مکان") if place_id not in (None, "") else None
            if start_time is None:
                raise ValueError("ساعت شروع فعالیت الزامی است.")
            if end_time and end_time <= start_time:
                raise ValueError("ساعت پایان باید بعد از ساعت شروع باشد.")
            if duration is not None and duration <= 0:
                raise ValueError("مدت فعالیت معتبر نیست.")
        except (ValueError, TypeError) as exc:
            return api_error(str(exc))
        kind = item.get("kind")
        if kind is not None and (not isinstance(kind, str) or len(kind) > 60):
            return api_error("نوع فعالیت معتبر نیست.")
        prepared.append((title.strip(), start_time, end_time, duration, kind, place_id, index))

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                execution = get_owned_execution(cursor, execution_id, user_id, lock=True)
                if not execution:
                    return api_error("اجرای سفر پیدا نشد.", 404)
                if execution[8] != "in_progress":
                    return api_error("فقط سفر در حال اجرا قابل ویرایش است.", 409)
                cursor.execute("""
                    SELECT day_number FROM execution_days
                    WHERE execution_day_id = %s AND execution_id = %s
                    FOR UPDATE
                """, [day_id, execution_id])
                day = cursor.fetchone()
                if not day:
                    return api_error("روز موردنظر پیدا نشد.", 404)
                if day[0] <= execution[7]:
                    return api_error("فقط روزهای آینده قابل ویرایش هستند.", 409)

                # Validate all place IDs and keep edits inside the plan's selected province.
                place_ids = [x[5] for x in prepared if x[5] is not None]
                if place_ids:
                    cursor.execute("""
                        SELECT pc.province_id
                        FROM plan_cards pc
                        WHERE pc.plan_card_id = %s
                    """, [execution[2]])
                    plan_province = cursor.fetchone()
                    if not plan_province:
                        return api_error("اطلاعات مقصد پلن‌کارت پیدا نشد.", 409)
                    cursor.execute("""
                        SELECT p.place_id, c.province_id
                        FROM places p
                        JOIN cities c ON c.city_id = p.city_id
                        WHERE p.place_id = ANY(%s)
                    """, [place_ids])
                    place_rows = cursor.fetchall()
                    found = {r[0] for r in place_rows}
                    if found != set(place_ids):
                        return api_error("یکی از مکان‌های انتخاب‌شده پیدا نشد.", 400)
                    if any(r[1] != plan_province[0] for r in place_rows):
                        return api_error("مکان‌های برنامه باید در استان مقصد پلن‌کارت باشند.", 400)

                cursor.execute("DELETE FROM daily_execution_items WHERE execution_day_id = %s", [day_id])
                for title, start, end, duration, kind, place_id, order in prepared:
                    cursor.execute("""
                        INSERT INTO daily_execution_items (
                            execution_day_id, activity_id, place_id, title_snapshot,
                            start_time, end_time, duration_minutes, kind, sort_order, status
                        )
                        VALUES (%s, NULL, %s, %s, %s, %s, %s, %s, %s, 'pending')
                    """, [day_id, place_id, title, start, end, duration, kind, order])
    except Exception:
        return api_error("هنگام ذخیره برنامه روز آینده خطایی رخ داد.", 500)
    return api_success("برنامه روز آینده ذخیره شد.")
