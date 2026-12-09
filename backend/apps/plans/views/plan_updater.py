
import json
from datetime import date, time
from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.db import connection, transaction, IntegrityError
from .plan_validation import validate_daily_schedule
from .plan_validation import validate_plan_places


BUDGET_MAP = {
    "اقتصادی": "economical",
    "معمولی": "normal",
    "لوکس": "luxury",
}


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
    end = data.get("end")
    days = data.get("days")
    budget = data.get("budget")
    travel_type = data.get("type")
    outside = data.get("outside")
    day_themes = data.get("dayThemes", [])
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

    if not isinstance(days, int) or isinstance(days, bool) or not 1 <= days <= 14:
        return JsonResponse({
            "success": False,
            "message": "تعداد روزها باید بین ۱ تا ۱۴ باشد."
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

    if not isinstance(day_themes, list) or len(day_themes) != days:
        return JsonResponse({
            "success": False,
            "message": "تم‌های روزانه معتبر نیستند."
        }, status=400)

    if not isinstance(wanted, list) or not isinstance(activities, list):
        return JsonResponse({
            "success": False,
            "message": "ساختار مکان‌ها یا فعالیت‌ها معتبر نیست."
        }, status=400)

    # 5. بررسی تاریخ‌ها
    try:
        start_date = date.fromisoformat(start)
        end_date = date.fromisoformat(end)
    except (ValueError, TypeError):
        return JsonResponse({
            "success": False,
            "message": "تاریخ شروع یا پایان معتبر نیست."
        }, status=400)

    if end_date < start_date or (end_date - start_date).days + 1 != days:
        return JsonResponse({
            "success": False,
            "message": "بازه تاریخ با تعداد روزهای برنامه مطابقت ندارد."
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

            if place_id is None:
                raise ValueError("برای هر فعالیت باید یک مکان انتخاب شود.")

            place_id = int(place_id)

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

        validate_daily_schedule(prepared_activities, days)

        wanted_ids = {int(item) for item in wanted}
        place_ids.update(wanted_ids)

        if len(set(wanted_ids)) != len(wanted_ids):
            raise ValueError("مکان تکراری یا نامعتبر در فهرست انتخابی وجود دارد.")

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
                        pc.travel_type_id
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

                province_id = plan_row[0]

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
                
                # 11. دریافت شناسه تم‌ها
                theme_ids_by_day = {}

                for day_number, themes in enumerate(day_themes, start=1):

                    if not isinstance(themes, list):
                        return JsonResponse({
                            "success": False,
                            "message": "ساختار تم روزانه معتبر نیست."
                        }, status=400)

                    theme_ids = []

                    for theme in themes:

                        if not isinstance(theme, str):
                            return JsonResponse({
                                "success": False,
                                "message": "نام تم معتبر نیست."
                            }, status=400)

                        if theme == "ترکیبی":
                            continue

                        cursor.execute(
                            """
                            SELECT theme_id
                            FROM theme_categories
                            WHERE title = %s
                            """,
                            [theme]
                        )

                        result = cursor.fetchone()

                        if not result:
                            return JsonResponse({
                                "success": False,
                                "message": f"تم {theme} پیدا نشد."
                            }, status=400)

                        theme_ids.append(result[0])

                    theme_ids_by_day[day_number] = theme_ids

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
                                theme_id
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

    except IntegrityError:
        return JsonResponse({
            "success": False,
            "message": "اطلاعات برنامه با محدودیت‌های دیتابیس مطابقت ندارد."
        }, status=400)

    except Exception:
        return JsonResponse({
            "success": False,
            "message": "هنگام ویرایش برنامه خطایی رخ داد."
        }, status=500)
