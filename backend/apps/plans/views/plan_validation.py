
BREAKFAST_RESTAURANT_SLUGS = {
    "fuman-jeyran",
    "torghabeh-sun",
    "fasham-avita",
}


def validate_daily_schedule(activities, days):
    """
    بررسی کامل بودن برنامه روزانه و ترتیب فعالیت‌ها.
    activities باید از قبل آماده شده باشند.
    """

    required_meals = ["صبحانه", "ناهار", "شام"]

    for day_number in range(1, days + 1):

        day_activities = [
            activity
            for activity in activities
            if activity["day"] == day_number
        ]

        # هر روز باید حداقل سه فعالیت داشته باشد.
        if len(day_activities) < 3:
            raise ValueError(
                f"برنامه روز {day_number} کامل نیست."
            )

        # مرتب‌سازی فعالیت‌ها بر اساس ترتیب
        day_activities.sort(
            key=lambda activity: activity["sort_order"]
        )

        # بررسی وعده‌های غذایی
        meal_kinds = [
            activity["kind"]
            for activity in day_activities
            if activity["kind"] in required_meals
        ]

        if meal_kinds != required_meals:
            raise ValueError(
                f"روز {day_number} باید دقیقاً شامل صبحانه، ناهار و شام باشد."
            )

        # صبحانه باید اولین فعالیت باشد.
        if day_activities[0]["kind"] != "صبحانه":
            raise ValueError(
                f"صبحانه باید اولین فعالیت روز {day_number} باشد."
            )

        # شام باید آخرین فعالیت باشد.
        if day_activities[-1]["kind"] != "شام":
            raise ValueError(
                f"شام باید آخرین فعالیت روز {day_number} باشد."
            )

        # بررسی ترتیب ساعت‌ها و تداخل فعالیت‌ها
        for index in range(1, len(day_activities)):

            previous = day_activities[index - 1]
            current = day_activities[index]

            if current["start_time"] < previous["end_time"]:
                raise ValueError(
                    f"ساعت فعالیت‌های روز {day_number} با یکدیگر تداخل دارند."
                )

    return True


def validate_plan_places(
    cursor,
    place_ids,
    activities,
    province_id,
    outside
):
    """
    بررسی اعتبار مکان‌های برنامه و تناسب آن‌ها با فعالیت‌ها.
    """

    if not place_ids:
        raise ValueError("برنامه باید حداقل یک مکان داشته باشد.")

    if not isinstance(outside, bool):
        raise ValueError("محدوده سفر معتبر نیست.")

    placeholders = ", ".join(["%s"] * len(place_ids))

    cursor.execute(
        f"""
        SELECT
            p.place_id,
            p.slug,
            pc.name AS category_name,
            c.is_provincial_capital
        FROM places p
        JOIN cities c
            ON c.city_id = p.city_id
        JOIN place_categories pc
            ON pc.category_id = p.category_id
        WHERE p.place_id IN ({placeholders})
          AND c.province_id = %s
        """,
        [*place_ids, province_id]
    )

    rows = cursor.fetchall()

    places = {
        row[0]: {
            "slug": row[1],
            "category": row[2],
            "is_capital": row[3],
        }
        for row in rows
    }

    # بررسی وجود تمام مکان‌ها در استان مقصد
    if set(places.keys()) != set(place_ids):
        raise ValueError(
            "بعضی از مکان‌ها وجود ندارند یا به استان مقصد تعلق ندارند."
        )

    # اگر خروج از شهر مجاز نباشد،
    # فقط مکان‌های مرکز استان پذیرفته می‌شوند.
    if not outside:
        for place in places.values():

            if not place["is_capital"]:
                raise ValueError(
                    "در این برنامه فقط انتخاب مکان‌های مرکز استان مجاز است."
                )

    # بررسی تناسب دسته‌بندی مکان با نوع فعالیت
    for activity in activities:

        place_id = activity.get("place_id")
        kind = activity.get("kind")

        if place_id not in places:
            raise ValueError(
                "مکان یکی از فعالیت‌ها معتبر نیست."
            )

        if not isinstance(kind, str):
            raise ValueError(
                "نوع فعالیت معتبر نیست."
            )

        place = places[place_id]

        category = place["category"]
        slug = place["slug"]

        if kind == "صبحانه":

            is_cafe = category == "کافه"

            is_special_restaurant = (
                slug in BREAKFAST_RESTAURANT_SLUGS
            )

            if not (is_cafe or is_special_restaurant):
                raise ValueError(
                    "برای صبحانه باید کافه یا رستوران مجاز انتخاب شود."
                )

        elif kind in ("ناهار", "شام"):

            if category != "رستوران":
                raise ValueError(
                    "برای ناهار و شام باید رستوران انتخاب شود."
                )

        elif kind == "گردش":

            if category in ("کافه", "رستوران"):
                raise ValueError(
                    "برای فعالیت گردش نمی‌توان کافه یا رستوران انتخاب کرد."
                )

        else:
            raise ValueError(
                f"نوع فعالیت «{kind}» معتبر نیست."
            )

    return True
