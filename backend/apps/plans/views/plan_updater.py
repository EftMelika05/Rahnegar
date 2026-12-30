
import json
from datetime import date, datetime, time, timedelta
from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
import logging

from django.conf import settings
from django.db import connection, transaction, IntegrityError
from .plan_validation import validate_daily_schedule
from .plan_validation import validate_plan_places
from .route_service import get_route


BUDGET_MAP = {
    "اقتصادی": "economical",
    "معمولی": "normal",
    "لوکس": "luxury",
}

logger = logging.getLogger(__name__)


def parse_time(value):
    if not isinstance(value, str):
        raise ValueError("فرمت ساعت معتبر نیست.")

    try:
        parsed_time = time.fromisoformat(value)

    except ValueError:
        raise ValueError("فرمت ساعت معتبر نیست.")

    if parsed_time.tzinfo is not None:
        raise ValueError("ساعت نباید دارای منطقه زمانی باشد.")

    return parsed_time



@require_http_methods(["PUT"])
def update_plan(request, plan_id):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse({
            "success": False,
            "message": "ابتدا وارد حساب کاربری شوید."
        }, status=401)

    try:
       plan_id = int(plan_id)

       if plan_id <= 0:
          raise ValueError

    except (ValueError, TypeError):
       return JsonResponse({
            "success": False,
            "message": "شناسه برنامه معتبر نیست."
        }, status=400)
    
    # مدت سفر پس از ساخت پلن ثابت است؛ تعداد روزها از دیتابیس خوانده می‌شود.
    with connection.cursor() as cursor:
        cursor.execute(
            "SELECT day_count FROM plan_cards WHERE plan_card_id = %s AND creator_user_id = %s",
            [plan_id, user_id],
        )
        stored_plan = cursor.fetchone()
    if not stored_plan:
        return JsonResponse({"success": False, "message": "برنامه پیدا نشد یا اجازه ویرایش آن را ندارید."}, status=404)
    fixed_days = stored_plan[0]

    # 2. دریافت اطلاعات ارسالی
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({
            "success": False,
            "message": "اطلاعات ارسالی معتبر نیست."
        }, status=400)

    if not isinstance(data, dict):
        return JsonResponse({
            "success": False,
            "message": "ساختار اطلاعات معتبر نیست."
        }, status=400)

    # 3. دریافت اطلاعات برنامه
    title = data.get("title")
    description = data.get("description", "")
    start = data.get("start")
    # end و days از سمت کاربر قابل تغییر نیستند.
    days = fixed_days
    budget = data.get("budget")
    travel_type = data.get("type")
    outside = data.get("outside")
    # dayThemes intentionally ignored: themes are immutable after generation.
    wanted = data.get("wanted", [])
    activities = data.get("activities", [])

    # 4. اعتبارسنجی اطلاعات اصلی
    if not isinstance(title, str) or not title.strip() or len(title.strip()) > 200:
        return JsonResponse({
            "success": False,
            "message": "عنوان برنامه معتبر نیست."
        }, status=400)

    if not isinstance(description, str):
        return JsonResponse({
            "success": False,
            "message": "توضیحات برنامه معتبر نیست."
        }, status=400)

    if len(description) > 10000:
        return JsonResponse({
            "success": False,
            "message": "توضیحات برنامه بیش از حد طولانی است."
        }, status=400)

    if not isinstance(outside, bool):
        return JsonResponse({
            "success": False,
            "message": "محدوده سفر معتبر نیست."
        }, status=400)
    
    if not isinstance(budget, str):
       return JsonResponse({
            "success": False,
            "message": "بودجه معتبر نیست."
        }, status=400)

    budget_level = BUDGET_MAP.get(budget)

    if not budget_level:
        return JsonResponse({
            "success": False,
            "message": "بودجه معتبر نیست."
        }, status=400)

    if not isinstance(wanted, list) or not isinstance(activities, list):
        return JsonResponse({
            "success": False,
            "message": "ساختار مکان‌ها یا فعالیت‌ها معتبر نیست."
        }, status=400)

    # 5. بررسی تاریخ‌ها
    try:
        start_date = date.fromisoformat(start)
        end_date = start_date + timedelta(days=days - 1)
    except (ValueError, TypeError):
        return JsonResponse({
            "success": False,
            "message": "تاریخ شروع یا پایان معتبر نیست."
        }, status=400)


    prepared_activities = []
    place_ids = set()
    wanted_ids = []

    # 6. اعتبارسنجی فعالیت‌ها
    try:
        for index, activity in enumerate(activities):

            if not isinstance(activity, dict):
                raise ValueError("اطلاعات یکی از فعالیت‌ها معتبر نیست.")

            activity_title = activity.get("title")
            activity_day = activity.get("day")
            activity_kind = activity.get("kind")
            place_id = activity.get("place")

            if isinstance(place_id, bool):
                raise ValueError("شناسه مکان معتبر نیست.")

            if not isinstance(activity_title, str) or not activity_title.strip():
                raise ValueError("عنوان فعالیت معتبر نیست.")

            if len(activity_title.strip()) > 200:
                raise ValueError("عنوان فعالیت بیش از حد طولانی است.")

            if (
                not isinstance(activity_day, int)
                or isinstance(activity_day, bool)
                or not 1 <= activity_day <= days
            ):
                raise ValueError("شماره روز فعالیت معتبر نیست.")

            if not isinstance(activity_kind, str) or not activity_kind.strip():
                raise ValueError("نوع فعالیت معتبر نیست.")

            if place_id is None and activity_kind.strip() not in ("صبحانه", "ناهار", "شام"):
                raise ValueError("برای فعالیت گردش باید مکان انتخاب شود.")

            place_id = int(place_id) if place_id is not None else None

            start_time = parse_time(activity.get("time"))
            end_time = parse_time(activity.get("endTime"))

            if end_time <= start_time:
                raise ValueError("ساعت پایان باید بعد از ساعت شروع باشد.")

            duration = (
                end_time.hour * 60 + end_time.minute
                - start_time.hour * 60 - start_time.minute
            )

            distance = activity.get("distance")

            if distance is not None:
                distance = Decimal(str(distance))

                if not distance.is_finite() or distance < 0:
                    raise ValueError("فاصله فعالیت معتبر نیست.")

            if place_id is not None:
                place_ids.add(place_id)

            prepared_activities.append({
                "title": activity_title.strip(),
                "day": activity_day,
                "kind": activity_kind.strip(),
                "place_id": place_id,
                "start_time": start_time,
                "end_time": end_time,
                "duration": duration,
                "distance": distance,
                "sort_order": index,
            })

        parsed_wanted = []
        for item in wanted:
            if isinstance(item, bool):
                raise ValueError("شناسه مکان انتخابی معتبر نیست.")
            parsed_id = int(item)
            if parsed_id <= 0:
                raise ValueError("شناسه مکان انتخابی معتبر نیست.")
            parsed_wanted.append(parsed_id)
        if len(parsed_wanted) != len(set(parsed_wanted)):
            raise ValueError("مکان تکراری در فهرست انتخابی وجود دارد.")
        wanted_ids = set(parsed_wanted)
        place_ids.update(wanted_ids)

        # After the user finishes editing (including choosing a new meal venue),
        # ensure every consecutive activity has enough time for the road journey.
        if place_ids:
            placeholders = ", ".join(["%s"] * len(place_ids))
            with connection.cursor() as route_cursor:
                route_cursor.execute(
                    f"SELECT place_id, latitude, longitude FROM places WHERE place_id IN ({placeholders})",
                    list(place_ids),
                )
                route_places = {
                    row[0]: {"id": str(row[0]), "latitude": row[1], "longitude": row[2]}
                    for row in route_cursor.fetchall()
                }

            for day_number in range(1, days + 1):
                day_items = sorted(
                    [item for item in prepared_activities if item["day"] == day_number],
                    key=lambda item: item["start_time"],
                )
                previous = None
                for current in day_items:
                    if previous and previous.get("place_id") in route_places and current.get("place_id") in route_places:
                        route = get_route(route_places[previous["place_id"]], route_places[current["place_id"]])
                        required_start = datetime.combine(date.today(), previous["end_time"]) + timedelta(minutes=route["duration_minutes"])
                        current_start = datetime.combine(date.today(), current["start_time"])
                        if current_start < required_start:
                            shift = required_start - current_start
                            current["start_time"] = (current_start + shift).time()
                            current["end_time"] = (datetime.combine(date.today(), current["end_time"]) + shift).time()
                        current["distance"] = route["distance_km"]
                        current["travel_minutes"] = route["duration_minutes"]
                    previous = current

        validate_daily_schedule(prepared_activities, days)

    except (ValueError, TypeError, InvalidOperation) as error:
        return JsonResponse({
            "success": False,
            "message": str(error)
        }, status=400)

    # 7. شروع تراکنش
    try:
        with transaction.atomic():

            with connection.cursor() as cursor:

                # 8. بررسی مالکیت و دریافت برنامه
                cursor.execute(
                    """
                    SELECT
                        pc.province_id,
                        pc.travel_type_id,
                        pc.day_count
                    FROM plan_cards pc
                    WHERE pc.plan_card_id = %s
                      AND pc.creator_user_id = %s
                    FOR UPDATE
                    """,
                    [plan_id, user_id]
                )

                plan_row = cursor.fetchone()

                if not plan_row:
                    return JsonResponse({
                        "success": False,
                        "message": "برنامه پیدا نشد یا اجازه ویرایش آن را ندارید."
                    }, status=404)

                # ویرایش، فعالیت‌ها را از نو می‌سازد و پیوند خاطرات سفرهای اجراشده قطع می‌شود.
                cursor.execute("SELECT 1 FROM plan_executions WHERE plan_card_id = %s LIMIT 1", [plan_id])
                if cursor.fetchone():
                    return JsonResponse({"success": False, "message": "این برنامه قبلاً اجرا شده است. برای حفظ سوابق سفر، یک برنامه جدید بسازید."}, status=409)

                province_id = plan_row[0]
                if plan_row[2] != fixed_days:
                    return JsonResponse({"success": False, "message": "مدت برنامه تغییر کرده است؛ صفحه را تازه‌سازی کنید."}, status=409)

                # 9. دریافت نوع سفر
                cursor.execute(
                    """
                    SELECT travel_type_id
                    FROM travel_types
                    WHERE title = %s
                    """,
                    [travel_type]
                )

                travel_row = cursor.fetchone()

                if not travel_row:
                    return JsonResponse({
                        "success": False,
                        "message": "نوع سفر در دیتابیس پیدا نشد."
                    }, status=400)

                travel_type_id = travel_row[0]

                # 10. بررسی تعلق مکان‌ها به استان برنامه
                try:
                    validate_plan_places(
                        cursor,
                        place_ids,
                        prepared_activities,
                        province_id,
                        outside
                    )

                except ValueError as error:
                    return JsonResponse({
                        "success": False,
                        "message": str(error)
                    }, status=400)
                
                # تم‌های روز پس از تولید برنامه قابل ویرایش نیستند.
                # پیش از بازسازی روزها، شناسه تم‌های ذخیره‌شده را حفظ می‌کنیم.
                theme_ids_by_day = {day: [] for day in range(1, days + 1)}
                cursor.execute(
                    """
                    SELECT dp.day_number, dptc.category_id
                    FROM daily_plans dp
                    LEFT JOIN daily_plan_theme_categories dptc
                        ON dptc.daily_plan_id = dp.daily_plan_id
                    WHERE dp.plan_card_id = %s
                    ORDER BY dp.day_number, dptc.category_id
                    """,
                    [plan_id],
                )
                for day_number, theme_id in cursor.fetchall():
                    if theme_id is not None and day_number in theme_ids_by_day:
                        theme_ids_by_day[day_number].append(theme_id)

                # 12. به‌روزرسانی اطلاعات اصلی برنامه
                cursor.execute(
                    """
                    UPDATE plan_cards
                    SET
                        title = %s,
                        description = %s,
                        budget_level = %s,
                        travel_type_id = %s,
                        day_count = %s,
                        can_leave_city = %s,
                        start_date = %s,
                        end_date = %s,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE plan_card_id = %s
                    """,
                    [
                        title.strip(),
                        description,
                        budget_level,
                        travel_type_id,
                        days,
                        outside,
                        start_date,
                        end_date,
                        plan_id,
                    ]
                )

                # 13. حذف اطلاعات روزهای قبلی
                # با توجه به ON DELETE CASCADE،
                # فعالیت‌ها و تم‌های قبلی هم حذف می‌شوند.
                cursor.execute(
                    """
                    DELETE FROM daily_plans
                    WHERE plan_card_id = %s
                    """,
                    [plan_id]
                )

                # 14. حذف مکان‌های انتخاب‌شده قبلی
                cursor.execute(
                    """
                    DELETE FROM plan_card_places
                    WHERE plan_card_id = %s
                    """,
                    [plan_id]
                )

                # 15. ذخیره مکان‌های انتخابی جدید
                for sort_order, place_id in enumerate(wanted_ids):

                    cursor.execute(
                        """
                        INSERT INTO plan_card_places (
                            plan_card_id,
                            place_id,
                            is_wanted,
                            sort_order
                        )
                        VALUES (%s, %s, TRUE, %s)
                        """,
                        [plan_id, place_id, sort_order]
                    )

                # 16. ساخت روزهای جدید و فعالیت‌ها
                for day_number in range(1, days + 1):

                    cursor.execute(
                        """
                        INSERT INTO daily_plans (
                            plan_card_id,
                            day_number
                        )
                        VALUES (%s, %s)
                        RETURNING daily_plan_id
                        """,
                        [plan_id, day_number]
                    )

                    daily_plan_id = cursor.fetchone()[0]

                    # ذخیره تم‌های روز
                    for theme_id in theme_ids_by_day[day_number]:

                        cursor.execute(
                            """
                            INSERT INTO daily_plan_theme_categories (
                                daily_plan_id,
                                category_id
                            )
                            VALUES (%s, %s)
                            """,
                            [daily_plan_id, theme_id]
                        )

                    # ذخیره فعالیت‌های روز
                    for activity in prepared_activities:

                        if activity["day"] != day_number:
                            continue

                        cursor.execute(
                            """
                            INSERT INTO daily_activities (
                                daily_plan_id,
                                title,
                                start_time,
                                end_time,
                                duration_minutes,
                                kind,
                                distance_km,
                                place_id,
                                sort_order
                            )
                            VALUES (
                                %s, %s, %s, %s, %s,
                                %s, %s, %s, %s
                            )
                            """,
                            [
                                daily_plan_id,
                                activity["title"],
                                activity["start_time"],
                                activity["end_time"],
                                activity["duration"],
                                activity["kind"],
                                activity["distance"],
                                activity["place_id"],
                                activity["sort_order"],
                            ]
                        )

        return JsonResponse({
            "success": True,
            "message": "برنامه با موفقیت ویرایش شد.",
            "plan_card_id": plan_id,
        })

    except IntegrityError as error:
        logger.exception("Plan was rejected by the database")
        diag = getattr(error.__cause__, "diag", None)
        detail = (getattr(diag, "message_primary", "") or str(error)) if settings.DEBUG else ""
        return JsonResponse({
            "success": False,
            "message": "اطلاعات برنامه با محدودیت‌های دیتابیس مطابقت ندارد." + (f" ({detail})" if detail else "")
        }, status=400)

    except Exception:
        logger.exception("Saving the plan failed")
        return JsonResponse({
            "success": False,
            "message": "هنگام ویرایش برنامه خطایی رخ داد."
        }, status=500)
