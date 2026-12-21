"""Validation helpers shared by plan generation, saving and editing."""

MEAL_KINDS = ("صبحانه", "ناهار", "شام")


def validate_daily_schedule(activities, days, enforce_meals=True):
    """Validate actual chronological order, meals and overlapping activities."""
    for day_number in range(1, days + 1):
        day_activities = [item for item in activities if item["day"] == day_number]
        day_activities.sort(key=lambda item: (item["start_time"], item["end_time"]))

        if not day_activities:
            raise ValueError(f"برای روز {day_number} هیچ فعالیتی ثبت نشده است.")

        for activity in day_activities:
            if activity["start_time"].strftime("%H:%M") < "08:00" or activity["end_time"].strftime("%H:%M") > "22:00":
                raise ValueError(f"تمام فعالیت‌های روز {day_number} باید بین ساعت ۸ تا ۲۲ باشند.")

        meals = [item for item in day_activities if item.get("kind") in MEAL_KINDS]
        if enforce_meals:
            kinds = [item.get("kind") for item in meals]
            if any(kinds.count(kind) != 1 for kind in MEAL_KINDS):
                raise ValueError(f"روز {day_number} باید دقیقاً یک صبحانه، یک ناهار و یک شام داشته باشد.")
            meal_times = {item["kind"]: item["start_time"] for item in meals}
            if not (meal_times["صبحانه"] < meal_times["ناهار"] < meal_times["شام"]):
                raise ValueError(f"ترتیب وعده‌های غذایی روز {day_number} صحیح نیست.")

        # Meals and visits are expected to be sequential in the current data model.
        for previous, current in zip(day_activities, day_activities[1:]):
            if current["start_time"] < previous["end_time"]:
                raise ValueError(f"ساعت فعالیت‌های روز {day_number} با یکدیگر تداخل دارند.")

        # Persist an order matching the actual clock times.
        for order, activity in enumerate(day_activities):
            activity["sort_order"] = order

    return True


def validate_plan_places(cursor, place_ids, activities, province_id, outside):
    """Ensure places belong to the selected province and activity types fit."""
    if not isinstance(outside, bool):
        raise ValueError("محدوده سفر معتبر نیست.")

    ids = set(place_ids)
    if not ids:
        raise ValueError("برنامه باید حداقل یک مکان داشته باشد.")

    placeholders = ", ".join(["%s"] * len(ids))
    cursor.execute(f"""
        SELECT p.place_id, pc.name, c.is_provincial_capital
        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN place_categories pc ON pc.category_id = p.category_id
        WHERE p.place_id IN ({placeholders}) AND c.province_id = %s
    """, [*ids, province_id])
    places = {
        row[0]: {"category": row[1], "is_capital": row[2]}
        for row in cursor.fetchall()
    }

    if set(places) != ids:
        raise ValueError("بعضی از مکان‌ها وجود ندارند یا به استان مقصد تعلق ندارند.")

    if not outside and any(not item["is_capital"] for item in places.values()):
        raise ValueError("در این برنامه فقط انتخاب مکان‌های مرکز استان مجاز است.")

    for activity in activities:
        place_id = activity.get("place_id")
        kind = activity.get("kind")

        # A meal can be left unselected when no suitable venue exists.
        if place_id is None and kind in MEAL_KINDS:
            continue
        if place_id not in places:
            raise ValueError("مکان یکی از فعالیت‌ها معتبر نیست.")

        category = places[place_id]["category"]
        if kind in MEAL_KINDS:
            if category not in ("کافه", "رستوران"):
                raise ValueError("برای وعده غذایی باید کافه یا رستوران انتخاب شود.")
        elif kind == "بازدید":
            if category in ("کافه", "رستوران"):
                raise ValueError("برای فعالیت بازدید نمی‌توان کافه یا رستوران انتخاب کرد.")
        else:
            raise ValueError(f"نوع فعالیت «{kind}» معتبر نیست.")

    return True
