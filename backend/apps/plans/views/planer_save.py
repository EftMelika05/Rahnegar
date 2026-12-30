
import json
import uuid

from datetime import date, time
from decimal import Decimal, InvalidOperation

from django.http import JsonResponse
from django.views.decorators.http import require_POST
import logging

from django.conf import settings
from django.db import connection, transaction, IntegrityError
from .plan_validation import validate_daily_schedule
from .plan_validation import validate_plan_places


BUDGET_MAP = {
    "اقتصادی": "economical",
    "معمولی": "normal",
    "لوکس": "luxury",
}

logger = logging.getLogger(__name__)


def parse_activity_time(value):
    """
    تبدیل ساعت ارسالی فرانت‌اند به مقدار قابل ذخیره در دیتابیس.
    """

    if not isinstance(value, str):
        raise ValueError("فرمت ساعت معتبر نیست.")

    try:
        return time.fromisoformat(value)
    except ValueError:
        raise ValueError("فرمت ساعت معتبر نیست.")


def parse_place_id(value):
    """
    تبدیل شناسه مکان به عدد صحیح.
    """

    if value is None:
        return None
    if isinstance(value, bool):
        raise ValueError("شناسه مکان معتبر نیست.")

    try:
        return int(value)
    except (ValueError, TypeError):
        raise ValueError("شناسه مکان معتبر نیست.")


@require_POST
def save_plan(request):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse({
            "success": False,
            "message": "برای ذخیره برنامه ابتدا وارد حساب کاربری شوید."
        }, status=401)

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
            "message": "ساختار اطلاعات ارسالی معتبر نیست."
        }, status=400)
    
    plan = data.get("plan")

    if not isinstance(plan, dict):
        return JsonResponse({
            "success": False,
            "message": "اطلاعات برنامه ارسال نشده است."
        }, status=400)

    # 3. دریافت اطلاعات اصلی برنامه
    title = plan.get("title")
    province_name = plan.get("city")
    start = plan.get("start")
    end = plan.get("end")
    days = plan.get("days")
    budget = plan.get("budget")
    travel_type = plan.get("type")
    outside = plan.get("outside", False)
    description = plan.get("description", "")

    wanted = plan.get("wanted", [])
    day_themes = plan.get("dayThemes", [])
    activities = plan.get("activities", [])

    # 4. اعتبارسنجی اطلاعات اصلی
    if not isinstance(title, str) or not title.strip():
        return JsonResponse({
            "success": False,
            "message": "عنوان برنامه معتبر نیست."
        }, status=400)

    if len(title.strip()) > 200:
        return JsonResponse({
            "success": False,
            "message": "عنوان برنامه نباید بیشتر از ۲۰۰ کاراکتر باشد."
        }, status=400)

    if not isinstance(description, str):
        return JsonResponse({
            "success": False,
            "message": "توضیحات برنامه معتبر نیست."
        }, status=400)

    if not isinstance(province_name, str) or not province_name:
        return JsonResponse({
            "success": False,
            "message": "استان مقصد مشخص نشده است."
        }, status=400)

    if not isinstance(days, int) or isinstance(days, bool) or not 1 <= days <= 14:
        return JsonResponse({
            "success": False,
            "message": "مدت برنامه باید بین ۱ تا ۱۴ روز باشد."
        }, status=400)

    if not isinstance(outside, bool):
        return JsonResponse({
            "success": False,
            "message": "محدوده سفر معتبر نیست."
        }, status=400)

    if not isinstance(wanted, list) or not isinstance(day_themes, list):
        return JsonResponse({
            "success": False,
            "message": "ساختار مکان‌ها یا تم‌های انتخابی معتبر نیست."
        }, status=400)

    
    if len(day_themes) != days:
        return JsonResponse({
            "success": False,
            "message": "برای تمام روزهای برنامه باید تم مشخص شود."
        }, status=400)

    if not isinstance(activities, list) or not activities:
        return JsonResponse({
            "success": False,
            "message": "برنامه باید حداقل یک فعالیت داشته باشد."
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

    if end_date < start_date:
        return JsonResponse({
            "success": False,
            "message": "تاریخ پایان نمی‌تواند قبل از تاریخ شروع باشد."
        }, status=400)

    if (end_date - start_date).days + 1 != days:
        return JsonResponse({
            "success": False,
            "message": "تعداد روزها با بازه تاریخ مطابقت ندارد."
        }, status=400)

    # 6. تبدیل سطح بودجه
    budget_level = BUDGET_MAP.get(budget)

    if not budget_level:
        return JsonResponse({
            "success": False,
            "message": "سطح بودجه معتبر نیست."
        }, status=400)

    # 7. آماده‌سازی فعالیت‌ها و شناسه مکان‌ها
    prepared_activities = []
    place_ids = set()

    try:
        for index, activity in enumerate(activities):

            if not isinstance(activity, dict):
                raise ValueError("ساختار یکی از فعالیت‌ها معتبر نیست.")

            activity_title = activity.get("title")
            activity_day = activity.get("day")
            activity_kind = activity.get("kind")
            activity_place = parse_place_id(activity.get("place"))

            if not isinstance(activity_title, str) or not activity_title.strip():
                raise ValueError("عنوان یکی از فعالیت‌ها خالی است.")

            if len(activity_title.strip()) > 200:
                raise ValueError("عنوان فعالیت نباید بیشتر از ۲۰۰ کاراکتر باشد.")

            if (
                not isinstance(activity_day, int)
                or isinstance(activity_day, bool)
                or not 1 <= activity_day <= days
            ):
                raise ValueError("شماره روز یکی از فعالیت‌ها معتبر نیست.")

            if activity_place is None and activity_kind not in ("صبحانه", "ناهار", "شام"):
                raise ValueError("برای فعالیت بازدید باید مکان انتخاب شود.")

            if not isinstance(activity_kind, str):
                raise ValueError("نوع یکی از فعالیت‌ها معتبر نیست.")

            start_time = parse_activity_time(activity.get("time"))
            end_time = parse_activity_time(activity.get("endTime"))

            if end_time <= start_time:
                raise ValueError("ساعت پایان فعالیت باید بعد از ساعت شروع باشد.")

            duration = int(
                (
                    end_time.hour * 60 + end_time.minute
                ) - (
                    start_time.hour * 60 + start_time.minute
                )
            )

            distance = activity.get("distance")

            if distance is not None:
                distance = Decimal(str(distance))

                if not distance.is_finite() or distance < 0:
                    raise ValueError("فاصله فعالیت معتبر نیست.")

            if activity_place is not None:
                place_ids.add(activity_place)

            prepared_activities.append({
                "title": activity_title.strip(),
                "day": activity_day,
                "kind": activity_kind,
                "place_id": activity_place,
                "start_time": start_time,
                "end_time": end_time,
                "duration": duration,
                "distance": distance,
                "sort_order": index,
            })

        validate_daily_schedule(prepared_activities, days)

        wanted_ids = {
            parse_place_id(place_id)
            for place_id in wanted
        }

        if None in wanted_ids:
            raise ValueError("شناسه یکی از مکان‌های انتخابی معتبر نیست.")
        
        if len(wanted_ids) != len(wanted):
            raise ValueError(
                "مکان تکراری در فهرست مکان‌های انتخابی وجود دارد."
            )

        place_ids.update(wanted_ids)

    except (ValueError, InvalidOperation, TypeError) as error:
        return JsonResponse({
            "success": False,
            "message": str(error)
        }, status=400)

    # 8. شروع تراکنش دیتابیس
    try:
        with transaction.atomic():

            with connection.cursor() as cursor:

                # 9. بررسی وجود کاربر
                cursor.execute(
                    """
                    SELECT user_id
                    FROM users
                    WHERE user_id = %s
                      AND is_active = TRUE
                    """,
                    [user_id]
                )

                if not cursor.fetchone():
                    return JsonResponse({
                        "success": False,
                        "message": "حساب کاربری معتبر نیست."
                    }, status=401)

                # 10. دریافت شناسه استان
                cursor.execute(
                    """
                    SELECT province_id
                    FROM provinces
                    WHERE name = %s
                    """,
                    [province_name]
                )

                province = cursor.fetchone()

                if not province:
                    return JsonResponse({
                        "success": False,
                        "message": "استان موردنظر پیدا نشد."
                    }, status=404)

                province_id = province[0]

                # 11. دریافت شناسه نوع سفر
                cursor.execute(
                    """
                    SELECT travel_type_id
                    FROM travel_types
                    WHERE title = %s
                    """,
                    [travel_type]
                )

                travel = cursor.fetchone()

                if not travel:
                    return JsonResponse({
                        "success": False,
                        "message": "نوع سفر انتخاب‌شده در دیتابیس وجود ندارد."
                    }, status=400)

                travel_type_id = travel[0]

                # 12. بررسی تعلق تمام مکان‌ها به استان انتخاب‌شده
                # 12. بررسی اعتبار مکان‌ها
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
                
                # 13. دریافت شناسه تم‌ها
                theme_ids_by_day = {}

                for day_number in range(1, days + 1):

                    selected_themes = (
                        day_themes[day_number - 1]
                        if day_number - 1 < len(day_themes)
                        else []
                    )

                    if not isinstance(selected_themes, list):
                        return JsonResponse({
                            "success": False,
                            "message": "ساختار تم‌های روزانه معتبر نیست."
                        }, status=400)

                    # تم ترکیبی یک انتخاب عمومی است و رکورد جداگانه ندارد.
                    selected_themes = [
                        theme for theme in selected_themes
                        if theme != "ترکیبی"
                    ]

                    theme_ids = []

                    for theme in selected_themes:

                        if not isinstance(theme, str):
                            return JsonResponse({
                                "success": False,
                                "message": "نام یکی از تم‌ها معتبر نیست."
                            }, status=400)

                        cursor.execute(
                            """
                            SELECT category_id
                            FROM place_categories
                            WHERE name = %s
                            """,
                            [theme]
                        )

                        result = cursor.fetchone()

                        if not result:
                            return JsonResponse({
                                "success": False,
                                "message": f"تم «{theme}» در دیتابیس پیدا نشد."
                            }, status=400)

                        theme_ids.append(result[0])

                    theme_ids_by_day[day_number] = theme_ids

                # 14. ایجاد رکورد اصلی برنامه
                slug = "personal-" + uuid.uuid4().hex

                cursor.execute(
                    """
                    INSERT INTO plan_cards (
                        slug,
                        title,
                        description,
                        budget_level,
                        travel_type_id,
                        day_count,
                        can_leave_city,
                        province_id,
                        city_id,
                        creator_user_id,
                        status,
                        visibility,
                        start_date,
                        end_date
                    )
                    VALUES (
                        %s, %s, %s, %s, %s, %s,
                        %s, %s, NULL, %s,
                        'draft', 'private', %s, %s
                    )
                    RETURNING plan_card_id
                    """,
                    [
                        slug,
                        title.strip(),
                        description,
                        budget_level,
                        travel_type_id,
                        days,
                        outside,
                        province_id,
                        user_id,
                        start_date,
                        end_date,
                    ]
                )

                plan_card_id = cursor.fetchone()[0]

                # 15. ذخیره مکان‌های مهم انتخاب‌شده توسط کاربر
                for sort_order, place_id in enumerate(sorted(wanted_ids)):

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
                        [
                            plan_card_id,
                            place_id,
                            sort_order,
                        ]
                    )

                # 16. ایجاد روزهای برنامه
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
                        [
                            plan_card_id,
                            day_number,
                        ]
                    )

                    daily_plan_id = cursor.fetchone()[0]

                    # 17. ذخیره تم‌های روز
                    for theme_id in theme_ids_by_day[day_number]:

                        cursor.execute(
                            """
                            INSERT INTO daily_plan_theme_categories (
                                daily_plan_id,
                                category_id
                            )
                            VALUES (%s, %s)
                            """,
                            [
                                daily_plan_id,
                                theme_id,
                            ]
                        )

                    # 18. ذخیره فعالیت‌های همان روز
                    day_activities = [
                        activity
                        for activity in prepared_activities
                        if activity["day"] == day_number
                    ]

                    for activity in day_activities:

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

        # 19. پاسخ موفق
        return JsonResponse({
            "success": True,
            "message": "برنامه با موفقیت ذخیره شد.",
            "plan_card_id": plan_card_id,
        }, status=201)

    except IntegrityError as error:
        logger.exception("Plan was rejected by the database")
        diag = getattr(error.__cause__, "diag", None)
        detail = (getattr(diag, "message_primary", "") or str(error)) if settings.DEBUG else ""
        return JsonResponse({
            "success": False,
            "message": "ذخیره برنامه به دلیل مغایرت اطلاعات با دیتابیس انجام نشد." + (f" ({detail})" if detail else "")
        }, status=400)

    except Exception:
        logger.exception("Saving the plan failed")
        return JsonResponse({
            "success": False,
            "message": "هنگام ذخیره برنامه خطایی رخ داد."
        }, status=500)
