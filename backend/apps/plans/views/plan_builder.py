
import json
import math
import uuid
from datetime import date

from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.db import connection


# تبدیل مقادیر بودجه فرانت‌اند به مقادیر دیتابیس
BUDGET_MAP = {
    "اقتصادی": "economical",
    "معمولی": "normal",
    "لوکس": "luxury",
}


# زمان پایان هر فعالیت
END_TIMES = {
    "08:00": "09:00",
    "09:30": "11:30",
    "12:30": "13:30",
    "14:00": "16:00",
    "19:00": "20:00",
}


# رستوران‌هایی که امکان ارائه صبحانه دارند
BREAKFAST_RESTAURANT_SLUGS = {
    "fuman-jeyran",
    "torghabeh-sun",
    "fasham-avita",
}


def calculate_distance(a, b):
    """
    محاسبه فاصله دو مکان با فرمول Haversine
    """

    if (
        a["latitude"] is None
        or a["longitude"] is None
        or b["latitude"] is None
        or b["longitude"] is None
    ):
        return None

    radius = 6371

    lat1 = math.radians(float(a["latitude"]))
    lon1 = math.radians(float(a["longitude"]))

    lat2 = math.radians(float(b["latitude"]))
    lon2 = math.radians(float(b["longitude"]))

    dlat = lat2 - lat1
    dlon = lon2 - lon1

    h = (
        math.sin(dlat / 2) ** 2
        + math.cos(lat1)
        * math.cos(lat2)
        * math.sin(dlon / 2) ** 2
    )

    return radius * 2 * math.asin(min(1, math.sqrt(h)))


def is_food(kind):
    return kind in ["کافه", "رستوران"]


def meal_matches(place, meal_kind):
    """
    بررسی تناسب دسته‌بندی مکان با وعده غذایی
    """

    if meal_kind == "صبحانه":
        return (
            place["kind"] == "کافه"
            or place["slug"] in BREAKFAST_RESTAURANT_SLUGS
        )

    return place["kind"] == "رستوران"


def create_activity(
    day,
    title,
    time,
    kind,
    place=None,
    distance=None
):
    """
    ساخت یک فعالیت در برنامه سفر
    """

    return {
        "id": str(uuid.uuid4()),
        "day": day,
        "title": title,
        "time": time,
        "endTime": END_TIMES.get(time),
        "kind": kind,
        "duration": "۲ ساعت" if kind == "گردش" else "۱ ساعت",
        "place": str(place["id"]) if place else None,
        "distance": distance,
    }


@require_POST
def generate_plan(request):

    # 1. دریافت اطلاعات ارسالی از فرانت‌اند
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

    # 2. دریافت فیلدهای ورودی
    province_name = data.get("city")
    start = data.get("start")
    end = data.get("end")
    days = data.get("days")
    budget = data.get("budget")
    travel_type = data.get("type")
    outside = data.get("outside", False)
    day_themes = data.get("dayThemes", [])
    themes = data.get("themes", [])
    wanted = data.get("wanted", [])

    # 3. اعتبارسنجی اولیه
    if not all([province_name, start, end, budget, travel_type]):
        return JsonResponse({
            "success": False,
            "message": "اطلاعات سفر ناقص است."
        }, status=400)

    if not isinstance(province_name, str):
        return JsonResponse({
            "success": False,
            "message": "استان انتخاب‌شده معتبر نیست."
        }, status=400)

    if not isinstance(travel_type, str):
        return JsonResponse({
            "success": False,
            "message": "نوع سفر معتبر نیست."
        }, status=400)

    if not isinstance(outside, bool):
        return JsonResponse({
            "success": False,
            "message": "مقدار محدوده سفر معتبر نیست."
        }, status=400)

    if (
        not isinstance(days, int)
        or isinstance(days, bool)
        or not 1 <= days <= 14
    ):
        return JsonResponse({
            "success": False,
            "message": "مدت سفر باید بین ۱ تا ۱۴ روز باشد."
        }, status=400)

    if (
        not isinstance(wanted, list)
        or not isinstance(themes, list)
        or not isinstance(day_themes, list)
    ):
        return JsonResponse({
            "success": False,
            "message": "ساختار تم‌ها یا مکان‌های انتخابی معتبر نیست."
        }, status=400)

    if not all(isinstance(theme, str) for theme in themes):
        return JsonResponse({
            "success": False,
            "message": "ساختار تم‌های سفر معتبر نیست."
        }, status=400)

    for daily_themes in day_themes:
        if (
            not isinstance(daily_themes, list)
            or not all(
                isinstance(theme, str)
                for theme in daily_themes
            )
        ):
            return JsonResponse({
                "success": False,
                "message": "ساختار تم‌های روزانه معتبر نیست."
            }, status=400)

    # 4. بررسی تاریخ‌ها
    try:
        start_date = date.fromisoformat(start)
        end_date = date.fromisoformat(end)

    except (TypeError, ValueError):
        return JsonResponse({
            "success": False,
            "message": "فرمت تاریخ معتبر نیست."
        }, status=400)

    calculated_days = (end_date - start_date).days + 1

    if calculated_days != days:
        return JsonResponse({
            "success": False,
            "message": "تعداد روزهای سفر با بازه تاریخ مطابقت ندارد."
        }, status=400)

    # 5. تبدیل بودجه به مقدار دیتابیس
    if not isinstance(budget, str):
        return JsonResponse({
            "success": False,
            "message": "سطح بودجه معتبر نیست."
        }, status=400)

    budget_level = BUDGET_MAP.get(budget)

    if not budget_level:
        return JsonResponse({
            "success": False,
            "message": "سطح بودجه معتبر نیست."
        }, status=400)

    # 6. دریافت استان از دیتابیس
    with connection.cursor() as cursor:

        cursor.execute(
            """
            SELECT province_id, name
            FROM provinces
            WHERE name = %s
            """,
            [province_name]
        )

        province = cursor.fetchone()

        if not province:
            return JsonResponse({
                "success": False,
                "message": "استان موردنظر در دیتابیس پیدا نشد."
            }, status=404)

        province_id = province[0]
        province_name = province[1]

        # 7. دریافت مکان‌های استان
        cursor.execute(
            """
            SELECT
                p.place_id,
                p.slug,
                p.name,
                pc.name AS kind,
                c.name AS city_name,
                p.budget_level,
                p.latitude,
                p.longitude,
                image.image_url,
                place_themes.themes

            FROM places p

            JOIN cities c
                ON c.city_id = p.city_id

            JOIN place_categories pc
                ON pc.category_id = p.category_id

            LEFT JOIN LATERAL (
                SELECT ARRAY_AGG(tc.title) AS themes
                FROM place_theme_categories ptc
                JOIN theme_categories tc
                    ON tc.theme_id = ptc.theme_id
                WHERE ptc.place_id = p.place_id
            ) place_themes ON TRUE

            LEFT JOIN LATERAL (
                SELECT pi.image_url
                FROM place_images pi
                WHERE pi.place_id = p.place_id
                ORDER BY pi.is_cover DESC, pi.sort_order ASC
                LIMIT 1
            ) image ON TRUE

            WHERE
                c.province_id = %s
                AND (%s = TRUE OR c.is_provincial_capital = TRUE)

            ORDER BY p.place_id
            """,
            [province_id, outside]
        )

        rows = cursor.fetchall()

    # 8. تبدیل نتیجه دیتابیس به ساختار قابل استفاده در الگوریتم
    pool = []

    for row in rows:
        pool.append({
            "id": str(row[0]),
            "slug": row[1],
            "title": row[2],
            "kind": row[3],
            "city": row[4],
            "financialLevel": row[5],
            "latitude": row[6],
            "longitude": row[7],
            "image": row[8],
            "themes": row[9] or [],
        })

    if not pool:
        return JsonResponse({
            "success": False,
            "message": "برای محدوده انتخاب‌شده مکانی ثبت نشده است."
        }, status=404)

    # 9. بررسی مکان‌های انتخاب‌شده توسط کاربر
    wanted_ids = []

    try:
        for place_id in wanted:

            if isinstance(place_id, bool):
                raise ValueError

            if isinstance(place_id, int):
                parsed_id = place_id

            elif isinstance(place_id, str) and place_id.isdigit():
                parsed_id = int(place_id)

            else:
                raise ValueError

            if parsed_id <= 0:
                raise ValueError

            wanted_ids.append(str(parsed_id))

    except (ValueError, TypeError):
        return JsonResponse({
            "success": False,
            "message": "شناسه یکی از مکان‌های انتخابی معتبر نیست."
        }, status=400)

    if len(wanted_ids) != len(set(wanted_ids)):
        return JsonResponse({
            "success": False,
            "message": "مکان تکراری در فهرست انتخابی وجود دارد."
        }, status=400)

    pool_by_id = {
        place["id"]: place
        for place in pool
    }

    pool_ids = set(pool_by_id)

    if not set(wanted_ids).issubset(pool_ids):
        return JsonResponse({
            "success": False,
            "message": "یکی از مکان‌های انتخابی در محدوده سفر وجود ندارد."
        }, status=400)

    valid_wanted_ids = {
        place_id
        for place_id in wanted_ids
        if not is_food(pool_by_id[place_id]["kind"])
    }

    # مکان‌های غیرغذایی که هنوز در برنامه استفاده نشده‌اند
    unused = [
        place for place in pool
        if not is_food(place["kind"])
    ]

    activities = []

    # 10. انتخاب مکان گردش
    def pick(selected_themes, near=None):

        if near:
            eligible = [
                place for place in unused
                if place["city"] == near["city"]
            ]
        else:
            eligible = list(unused)

        def score(place):

            wanted_score = (
                -1000 if place["id"] in valid_wanted_ids else 0
            )

            theme_match = bool(
                set(place["themes"]) & set(selected_themes)
            )

            theme_score = -100 if theme_match else 0

            budget_score = (
                -20
                if place["financialLevel"] == budget_level
                else 0
            )

            distance = 0

            if near:
                calculated_distance = calculate_distance(near, place)

                if calculated_distance is not None:
                    distance = calculated_distance

            return (
                wanted_score
                + theme_score
                + budget_score
                + distance
            )

        eligible.sort(key=score)

        if not eligible:
            return None

        selected = eligible[0]
        unused.remove(selected)

        return selected

    # 11. انتخاب کافه و رستوران
    def pick_meal(meal_kind, near=None, exclude=None):

        target_city = (
            near["city"]
            if near
            else capital_city
        )

        if target_city is None:
            return None

        eligible = [
            place for place in pool
            if (
                place["city"] == target_city
                and meal_matches(place, meal_kind)
            )
        ]

        def meal_score(place):

            exclude_score = (
                1 if place["id"] == exclude else 0
            )

            distance_score = 0

            if near:
                calculated_distance = calculate_distance(near, place)

                if calculated_distance is not None:
                    distance_score = calculated_distance

            return exclude_score, distance_score

        eligible.sort(key=meal_score)

        return eligible[0] if eligible else None

    # 12. دریافت نام مرکز استان
    def get_capital_city():

        with connection.cursor() as cursor:
            cursor.execute(
                """
                SELECT name
                FROM cities
                WHERE province_id = %s
                  AND is_provincial_capital = TRUE
                LIMIT 1
                """,
                [province_id]
            )

            result = cursor.fetchone()

        return result[0] if result else None

    capital_city = get_capital_city()

    if not outside and not capital_city:
        return JsonResponse({
            "success": False,
            "message": "مرکز استان در دیتابیس مشخص نشده است."
        }, status=400)

    # 13. تولید برنامه روزانه
    for day in range(1, days + 1):

        selected_themes = (
            day_themes[day - 1]
            if (
                day - 1 < len(day_themes)
                and day_themes[day - 1]
            )
            else [
                themes[day - 1]
                if day - 1 < len(themes)
                else "ترکیبی"
            ]
        )

        # انتخاب دو مکان گردش
        first_place = pick(selected_themes)
        second_place = pick(selected_themes, first_place)

        # انتخاب وعده‌های غذایی
        breakfast = pick_meal("صبحانه", first_place)
        lunch = pick_meal("ناهار", first_place)

        dinner = pick_meal(
            "شام",
            second_place or first_place,
            lunch["id"] if lunch else None
        )

        # متن جایگزین در صورت نبود مکان گردش
        theme = (
            selected_themes[0]
            if selected_themes
            else "ترکیبی"
        )

        fallback = {
            "خرید": "گشت بازار و خرید محلی",
            "طبیعت": "پیاده‌روی در فضای باز",
            "تاریخی": "گشت بافت تاریخی",
        }.get(theme, "گشت آزاد در محله")

        # صبحانه
        activities.append(
            create_activity(
                day,
                breakfast["title"] if breakfast else "صبحانه · نیاز به انتخاب کافه",
                "08:00",
                "صبحانه",
                breakfast
            )
        )

        # گردش اول
        activities.append(
            create_activity(
                day,
                first_place["title"] if first_place else fallback,
                "09:30",
                "گردش",
                first_place
            )
        )

        # ناهار
        activities.append(
            create_activity(
                day,
                lunch["title"] if lunch else "ناهار · نیاز به انتخاب رستوران",
                "12:30",
                "ناهار",
                lunch
            )
        )

        # محاسبه فاصله بین دو مکان گردش
        distance = None

        if first_place and second_place:
            distance = calculate_distance(first_place, second_place)

            if distance is not None:
                distance = round(distance, 1)

        # گردش دوم
        activities.append(
            create_activity(
                day,
                second_place["title"] if second_place else fallback,
                "14:00",
                "گردش",
                second_place,
                distance
            )
        )

        # شام
        activities.append(
            create_activity(
                day,
                dinner["title"] if dinner else "شام · نیاز به انتخاب رستوران",
                "19:00",
                "شام",
                dinner
            )
        )

    # 14. ساخت خروجی نهایی برای فرانت‌اند
    plan = {
        "id": str(uuid.uuid4()),
        "title": "سفر به " + province_name,
        "city": province_name,
        "start": start,
        "end": end,
        "days": days,
        "budget": budget,
        "type": travel_type,
        "outside": outside,
        "themes": themes,
        "dayThemes": day_themes,
        "wanted": [
            place_id
            for place_id in wanted_ids
            if place_id in valid_wanted_ids
        ],
        "image": pool[0]["image"] or "hero",
        "description": (
            "برنامه پیشنهادی روزانه · "
            "زمان رفت‌وآمد و ساعات بازدید نیازمند بررسی است."
        ),
        "activities": activities,
    }

    return JsonResponse({
        "success": True,
        "plan": plan
    })
