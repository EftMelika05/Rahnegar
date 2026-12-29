from datetime import timedelta

from django.db import connection, transaction, IntegrityError
from django.http import JsonResponse
from django.views.decorators.http import require_POST

from .common import (
    authenticated_user_id, parse_json_body, positive_int, parse_iso_date,
    api_error, api_success,
)


@require_POST
def start_execution(request):
    """Create an immutable execution snapshot from a saved plan card."""
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای شروع سفر ابتدا وارد حساب کاربری شوید.", 401)

    try:
        data = parse_json_body(request)
        plan_card_id = positive_int(data.get("plan_card_id", data.get("planCardId")), "شناسه پلن‌کارت")
        start_date = parse_iso_date(data.get("start_date", data.get("startDate")), "تاریخ شروع")
    except ValueError as exc:
        return api_error(str(exc))

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                # Serialize starts for this user. The partial unique index remains the final guard.
                cursor.execute("SELECT user_id FROM users WHERE user_id = %s AND is_active = TRUE FOR UPDATE", [user_id])
                if not cursor.fetchone():
                    return api_error("حساب کاربری فعال پیدا نشد.", 401)

                cursor.execute("""
                    SELECT execution_id
                    FROM plan_executions
                    WHERE user_id = %s AND status = 'in_progress'
                    LIMIT 1
                    FOR UPDATE
                """, [user_id])
                if cursor.fetchone():
                    return api_error("در حال حاضر یک سفر فعال دارید. ابتدا آن را به پایان برسانید یا لغو کنید.", 409)

                cursor.execute("""
                    SELECT pc.plan_card_id, pc.title, pc.day_count, pc.creator_user_id,
                           pc.status, pc.visibility
                    FROM plan_cards pc
                    WHERE pc.plan_card_id = %s
                    FOR SHARE
                """, [plan_card_id])
                plan = cursor.fetchone()
                if not plan:
                    return api_error("پلن‌کارت موردنظر پیدا نشد.", 404)

                _, plan_title, total_days, creator_user_id, plan_status, visibility = plan
                # A user may execute their own plan or a published public plan.
                if creator_user_id != user_id and not (visibility == "public" and plan_status == "published"):
                    return api_error("اجازه اجرای این پلن‌کارت را ندارید.", 403)

                end_date = start_date + timedelta(days=total_days - 1)

                cursor.execute("""
                    INSERT INTO plan_executions (
                        user_id, plan_card_id, plan_title_snapshot, total_days,
                        start_date, end_date, current_day, status
                    )
                    VALUES (%s, %s, %s, %s, %s, %s, 1, 'in_progress')
                    RETURNING execution_id
                """, [user_id, plan_card_id, plan_title, total_days, start_date, end_date])
                execution_id = cursor.fetchone()[0]

                cursor.execute("""
                    SELECT dp.day_number, da.activity_id, da.title, da.start_time,
                           da.end_time, da.duration_minutes, da.kind, da.place_id,
                           da.sort_order
                    FROM daily_plans dp
                    LEFT JOIN daily_activities da ON da.daily_plan_id = dp.daily_plan_id
                    WHERE dp.plan_card_id = %s
                    ORDER BY dp.day_number, da.sort_order, da.activity_id
                """, [plan_card_id])
                source_rows = cursor.fetchall()

                # Create every day, including days with no activities.
                day_ids = {}
                for day_number in range(1, total_days + 1):
                    cursor.execute("""
                        INSERT INTO execution_days (execution_id, day_number, execution_date)
                        VALUES (%s, %s, %s)
                        RETURNING execution_day_id
                    """, [execution_id, day_number, start_date + timedelta(days=day_number - 1)])
                    day_ids[day_number] = cursor.fetchone()[0]

                for row in source_rows:
                    day_number, activity_id, title, start_time, end_time, duration, kind, place_id, sort_order = row
                    if activity_id is None:
                        continue
                    cursor.execute("""
                        INSERT INTO daily_execution_items (
                            execution_day_id, activity_id, place_id, title_snapshot,
                            start_time, end_time, duration_minutes, kind, sort_order, status
                        )
                        VALUES (%s, %s, %s, %s, %s, %s, %s, %s, %s, 'pending')
                    """, [
                        day_ids[day_number], activity_id, place_id, title,
                        start_time, end_time, duration, kind, sort_order
                    ])

                # Copy optional packing defaults if the project later adds a plan-level packing source.
                return api_success(
                    "سفر با موفقیت شروع شد.",
                    status=201,
                    execution_id=str(execution_id),
                    current_day=1,
                    total_days=total_days,
                )
    except IntegrityError:
        return api_error("یک سفر فعال دیگر برای این حساب ثبت شده است.", 409)
    except Exception:
        return api_error("هنگام شروع سفر خطایی رخ داد.", 500)
