import json
import math
import uuid
from datetime import date, datetime, timedelta

from django.db import connection
from django.http import JsonResponse
from django.views.decorators.http import require_POST

from .route_service import get_route, get_route_matrix, haversine_km

BUDGET_MAP = {"اقتصادی": "economical", "معمولی": "normal", "لوکس": "luxury"}
BUDGET_ORDER = {"economical": 0, "normal": 1, "luxury": 2}


DEFAULT_VISIT_MINUTES = 120
DAY_START = "08:00"
DAY_END = "22:00"
MEAL_DURATION = 60
FULL_DAY_CATEGORY = "روستا"
WEIGHTS = {"budget": 0.30, "theme": 0.40, "distance": 0.30}


def is_food(place):
    return place.get("kind") in ("کافه", "رستوران")


def _budget_score(place, budget_level):
    level = place.get("financialLevel")
    if level not in BUDGET_ORDER:
        return 50
    difference = abs(BUDGET_ORDER[level] - BUDGET_ORDER[budget_level])
    return {0: 100, 1: 60, 2: 20}[difference]


def _theme_score(place, selected_themes):
    if not selected_themes or "ترکیبی" in selected_themes:
        return 70
    # تم‌های فرم همان دسته‌بندی مکان‌ها هستند؛ تم‌های اختصاصی مکان هم لحاظ می‌شوند.
    tags = set(place.get("themes") or []) | {place.get("kind")}
    return 100 if tags & set(selected_themes) else 0


def _distance_score_route(route):
    # Driving time is used as the distance criterion when the route API is available.
    minutes = route.get("duration_minutes", 50) if route else 50
    return max(0, 100 - min(minutes, 50) * 2)


def _weighted_score(place, selected_themes, budget_level, route):
    return (
        WEIGHTS["budget"] * _budget_score(place, budget_level)
        + WEIGHTS["theme"] * _theme_score(place, selected_themes)
        + WEIGHTS["distance"] * _distance_score_route(route)
    )


def _is_full_day_place(place):
    return place.get("kind") == FULL_DAY_CATEGORY or FULL_DAY_CATEGORY in (place.get("themes") or [])

def _duration_for_place(place):
    return place.get("durationMinutes") or DEFAULT_VISIT_MINUTES

def _format_duration(minutes):
    hours, remainder = divmod(minutes, 60)
    if hours and remainder:
        return f"{hours} ساعت و {remainder} دقیقه"
    if hours:
        return f"{hours} ساعت"
    return f"{remainder} دقیقه"


def _time_string(minutes):
    return f"{minutes // 60:02d}:{minutes % 60:02d}"


def _activity(day, title, start, end, kind, place=None, route=None, duration=None, **extra):
    route = route or {}
    result = {
        "id": str(uuid.uuid4()),
        "day": day,
        "title": title,
        "time": _time_string(start),
        "endTime": _time_string(end),
        "kind": kind,
        "duration": _format_duration(duration if duration is not None else end - start),
        "place": str(place["id"]) if place else None,
        "distance": route.get("distance_km"),
        "travelMinutes": route.get("duration_minutes", 0),
        "routeSource": route.get("source", "none"),
    }
    result.update(extra)
    return result


def _meal_candidates(pool, budget_level, near, used_meals):
    candidates = [p for p in pool if is_food(p)]
    if not candidates:
        return []

    route_map = get_route_matrix(near, candidates) if near else {}
    scored = []
    for place in candidates:
        route = route_map.get(place["id"], {"duration_minutes": 0, "distance_km": None, "source": "none"})
        budget_score = _budget_score(place, budget_level)
        distance_score = _distance_score_route(route)
        # Default choice balances price and proximity.
        combined = 0.55 * budget_score + 0.45 * distance_score
        scored.append((place, budget_score, distance_score, combined, route))

    available = [item for item in scored if item[0]["id"] not in used_meals] or scored
    economical = sorted(available, key=lambda x: (-x[1], -x[2], x[0]["id"]))[0]
    nearby = sorted(available, key=lambda x: (-x[2], -x[1], x[0]["id"]))[0]
    # Prefer the budget-friendlier option when its trip is practical; otherwise
    # use the nearer option so a default meal does not consume most of the day.
    default_candidates = [economical, nearby]
    practical = [item for item in default_candidates if item[4].get("duration_minutes", 0) <= 60]
    default = max(practical or [nearby], key=lambda item: (item[3], item[0]["id"]))

    options = []
    for label, item in (("اقتصادی‌تر", economical), ("نزدیک‌تر", nearby)):
        place = item[0]
        route = item[4] if near else {"distance_km": None, "duration_minutes": 0, "source": "none"}
        if all(existing["place"]["id"] != place["id"] for existing in options):
            options.append({
                "label": label,
                "place": place,
                "distance": route.get("distance_km"),
                "travelMinutes": route.get("duration_minutes", 0),
                "routeSource": route.get("source", "none"),
            })

    default_place = default[0]
    default_route = default[4] if near else {"distance_km": None, "duration_minutes": 0, "source": "none"}
    default = (default_place, default_route)
    return [{"default": default, "options": options}]


def _choose_meal(pool, budget_level, near, used_meals):
    bundles = _meal_candidates(pool, budget_level, near, used_meals)
    if not bundles:
        return None, []
    bundle = bundles[0]
    place, route = bundle["default"][0], bundle["default"][1]
    options = bundle["options"]
    used_meals.add(place["id"])
    return {"place": place, "route": route}, options


def _assign_wanted(wanted_places, days):
    """Spread mandatory visits across days; full-day places reserve a day."""
    assigned = [[] for _ in range(days)]
    loads = [0] * days
    full_days = set()
    unassigned = []

    full_places = [p for p in wanted_places if _is_full_day_place(p)]
    regular_places = [p for p in wanted_places if not _is_full_day_place(p)]

    for place in full_places:
        available = [i for i in range(days) if i not in full_days and not assigned[i]]
        if not available:
            unassigned.append(place)
            continue
        chosen = min(available, key=lambda i: (loads[i], i))
        assigned[chosen].append(place)
        loads[chosen] = 480
        full_days.add(chosen)

    regular_places.sort(key=lambda p: _duration_for_place(p), reverse=True)
    for place in regular_places:
        available = [i for i in range(days) if i not in full_days]
        if not available:
            unassigned.append(place)
            continue
        chosen = min(available, key=lambda i: (loads[i], len(assigned[i]), i))
        assigned[chosen].append(place)
        loads[chosen] += _duration_for_place(place)

    return assigned, full_days, unassigned


def _choose_next(candidates, selected_themes, budget_level, near=None, available=None):
    if not candidates:
        return None, None
    route_map = get_route_matrix(near, candidates) if near else {}
    ranked = []
    for place in candidates:
        route = route_map.get(place["id"], {"duration_minutes": 0, "distance_km": None, "source": "none"})
        score = _weighted_score(place, selected_themes, budget_level, route)
        # مکانی که با رفت‌وآمد در زمان باقی‌مانده جا نمی‌شود کنار می‌رود تا بازه خالی نماند.
        duration = _duration_for_place(place)
        if available is not None and (duration > 300 or route.get("duration_minutes", 0) + duration > available):
            continue
        ranked.append((score, place, route))
    if not ranked:
        return None, None
    ranked.sort(key=lambda item: (-item[0], item[1]["id"]))
    _, place, route = ranked[0]
    return place, route


def _schedule_day(day_number, selected_themes, mandatory, candidates, pool, budget_level, used_meals):
    activities = []
    warnings = []
    missing_wanted = []
    used_places = set()

    # Breakfast is budget-led; when a mandatory attraction exists, its proximity
    # is used to produce the alternative "nearer" suggestion as well.
    breakfast_anchor = mandatory[0] if mandatory else None
    breakfast, breakfast_options = _choose_meal(pool, budget_level, breakfast_anchor, used_meals)
    breakfast_place = breakfast["place"] if breakfast else None
    if breakfast_place and breakfast_anchor:
        breakfast["route"] = get_route(breakfast_place, breakfast_anchor)
    activities.append(_activity(
        day_number,
        breakfast_place["title"] if breakfast_place else "صبحانه · کافه یا رستوران در دسترس نیست",
        8 * 60, 9 * 60, "صبحانه", breakfast_place,
        breakfast.get("route") if breakfast else None,
        mealOptions=breakfast_options,
    ))

    day_is_full = any(_is_full_day_place(p) for p in mandatory)
    morning_anchor = None
    afternoon_anchor = None

    if day_is_full:
        village = next(p for p in mandatory if _is_full_day_place(p))
        route_in = get_route(breakfast_place, village) if breakfast_place else {"duration_minutes": 0, "distance_km": None, "source": "estimate"}
        morning_start = 9 * 60 + route_in["duration_minutes"]
        if morning_start + 180 > 13 * 60:
            warnings.append(f"زمان رفت‌وآمد به {village['title']} باعث فشردگی برنامه روز {day_number} شده است.")
        activities.append(_activity(day_number, f"بازدید از {village['title']} · بخش اول", morning_start, morning_start + 180,
                                    "بازدید", village, route_in, duration=180, fullDay=True))
        morning_anchor = village
        used_places.add(village["id"])

        lunch, lunch_options = _choose_meal(pool, budget_level, village, used_meals)
        lunch_place = lunch["place"] if lunch else None
        route_to_lunch = lunch.get("route") if lunch else {"duration_minutes": 0, "distance_km": None, "source": "estimate"}
        lunch_start = max(12 * 60, morning_start + 180 + route_to_lunch.get("duration_minutes", 0))
        if lunch_start > 14 * 60:
            warnings.append(f"ناهار روز {day_number} به دلیل مسیر طولانی دیرتر از زمان معمول قرار گرفته است.")
        activities.append(_activity(day_number,
            lunch_place["title"] if lunch_place else "ناهار · رستوران در دسترس نیست",
            lunch_start, lunch_start + MEAL_DURATION, "ناهار", lunch_place,
            route_to_lunch, mealOptions=lunch_options))

        route_back = get_route(lunch_place, village) if lunch_place else {"duration_minutes": 0, "distance_km": None, "source": "estimate"}
        second_start = lunch_start + MEAL_DURATION + route_back["duration_minutes"]
        second_end = min(21 * 60, second_start + 300)
        if second_end <= second_start:
            warnings.append(f"برای تکمیل بازدید تمام‌روزه از {village['title']} زمان کافی باقی نمانده است.")
        if second_end > second_start:
            activities.append(_activity(day_number, f"بازدید از {village['title']} · بخش دوم", second_start, second_end,
                                        "بازدید", village, route_back, duration=second_end-second_start, fullDay=True))
        afternoon_anchor = village

    else:
        # Two broad visit windows leave fixed meal breaks and room for travel.
        pending = list(mandatory)
        morning_cursor = 9 * 60
        morning_last = breakfast_place
        morning_end = 13 * 60
        while pending or True:
            if morning_cursor >= morning_end:
                break
            next_place = None
            route = None
            if pending:
                # Choose the closest mandatory place first to avoid unnecessary travel.
                if morning_last:
                    route_map = get_route_matrix(morning_last, pending)
                    ranked = [(route_map.get(p["id"], {}).get("duration_minutes", float("inf")), p) for p in pending]
                    _, next_place = min(ranked, key=lambda x: (x[0], x[1]["id"]))
                    route = route_map.get(next_place["id"]) or get_route(morning_last, next_place)
                else:
                    next_place = pending[0]
                    route = {"duration_minutes": 0, "distance_km": None, "source": "none"}
            else:
                next_place, route = _choose_next(candidates, selected_themes, budget_level, morning_last, morning_end - morning_cursor)
            if next_place is None:
                break
            duration = _duration_for_place(next_place)
            if duration > 300:
                break
            start_minute = morning_cursor + (route or {}).get("duration_minutes", 0)
            if start_minute + duration > morning_end:
                break
            activities.append(_activity(day_number, next_place["title"], start_minute, start_minute + duration,
                                        "بازدید", next_place, route, duration=duration))
            used_places.add(next_place["id"])
            if next_place in pending:
                pending.remove(next_place)
            elif next_place in candidates:
                candidates.remove(next_place)
            morning_cursor = start_minute + duration
            morning_last = next_place
        morning_anchor = morning_last

        lunch, lunch_options = _choose_meal(pool, budget_level, morning_last, used_meals)
        lunch_place = lunch["place"] if lunch else None
        lunch_route = lunch.get("route") if lunch else {"duration_minutes": 0, "distance_km": None, "source": "estimate"}
        lunch_start = max(13 * 60, morning_cursor + lunch_route.get("duration_minutes", 0))
        activities.append(_activity(day_number,
            lunch_place["title"] if lunch_place else "ناهار · کافه یا رستوران در دسترس نیست",
            lunch_start, lunch_start + MEAL_DURATION, "ناهار", lunch_place,
            lunch_route, mealOptions=lunch_options))

        afternoon_cursor = lunch_start + MEAL_DURATION
        afternoon_last = lunch_place or morning_last
        afternoon_end = 21 * 60
        pending_afternoon = list(pending)
        while afternoon_cursor < afternoon_end:
            if pending_afternoon:
                if afternoon_last:
                    route_map = get_route_matrix(afternoon_last, pending_afternoon)
                    _, next_place = min(
                        ((route_map.get(p["id"], {}).get("duration_minutes", float("inf")), p) for p in pending_afternoon),
                        key=lambda x: (x[0], x[1]["id"]),
                    )
                    route = route_map.get(next_place["id"]) or get_route(afternoon_last, next_place)
                else:
                    next_place = pending_afternoon[0]
                    route = {"duration_minutes": 0, "distance_km": None, "source": "none"}
            else:
                next_place, route = _choose_next(candidates, selected_themes, budget_level, afternoon_last, afternoon_end - afternoon_cursor)
            if next_place is None:
                break
            duration = _duration_for_place(next_place)
            if duration > 300:
                break
            start_minute = afternoon_cursor + (route or {}).get("duration_minutes", 0)
            if start_minute + duration > afternoon_end:
                break
            activities.append(_activity(day_number, next_place["title"], start_minute, start_minute + duration,
                                        "بازدید", next_place, route, duration=duration))
            used_places.add(next_place["id"])
            if next_place in pending_afternoon:
                pending_afternoon.remove(next_place)
            elif next_place in candidates:
                candidates.remove(next_place)
            afternoon_cursor = start_minute + duration
            afternoon_last = next_place
        missing_wanted.extend(pending_afternoon)
        afternoon_anchor = afternoon_last

    # Dinner at 19:00-20:00. It is allowed to be absent if the province has no food venues.
    dinner, dinner_options = _choose_meal(pool, budget_level, afternoon_anchor or morning_anchor, used_meals)
    dinner_place = dinner["place"] if dinner else None
    dinner_route = dinner.get("route") if dinner else {"duration_minutes": 0, "distance_km": None, "source": "estimate"}
    last_visit_end = max(
        [int(a["endTime"][:2]) * 60 + int(a["endTime"][3:]) for a in activities if a["day"] == day_number and a["kind"] == "بازدید"]
        or [19 * 60]
    )
    dinner_start = max(19 * 60, last_visit_end + dinner_route.get("duration_minutes", 0))
    if dinner_start > 21 * 60:
        warnings.append(f"زمان رفت‌وآمد روز {day_number} باعث می‌شود وعده شام به محدودیت پایان روز نزدیک شود.")
        dinner_start = 21 * 60
    activities.append(_activity(day_number,
        dinner_place["title"] if dinner_place else "شام · کافه یا رستوران در دسترس نیست",
        dinner_start, dinner_start + MEAL_DURATION, "شام", dinner_place,
        dinner_route, mealOptions=dinner_options))

    # If breakfast had no nearby anchor, still offer a warning rather than inventing a venue.
    if not breakfast_place or not lunch_place or not dinner_place:
        warnings.append(f"برای یکی از وعده‌های غذایی روز {day_number} مکان مناسبی در داده‌های استان پیدا نشد.")

    return activities, used_places, missing_wanted, warnings


@require_POST
def generate_plan(request):
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse({"success": False, "message": "اطلاعات ارسالی معتبر نیست."}, status=400)
    if not isinstance(data, dict):
        return JsonResponse({"success": False, "message": "ساختار اطلاعات ارسالی معتبر نیست."}, status=400)

    province_name = data.get("city")
    start, end, days = data.get("start"), data.get("end"), data.get("days")
    budget, travel_type = data.get("budget"), data.get("type")
    outside = data.get("outside", False)
    day_themes, themes, wanted = data.get("dayThemes", []), data.get("themes", []), data.get("wanted", [])

    if not isinstance(province_name, str) or not province_name or not isinstance(travel_type, str) or not travel_type:
        return JsonResponse({"success": False, "message": "استان یا نوع سفر معتبر نیست."}, status=400)
    if not isinstance(outside, bool):
        return JsonResponse({"success": False, "message": "محدوده سفر معتبر نیست."}, status=400)
    if not isinstance(days, int) or isinstance(days, bool) or not 1 <= days <= 14:
        return JsonResponse({"success": False, "message": "مدت سفر باید بین ۱ تا ۱۴ روز باشد."}, status=400)
    if not isinstance(wanted, list) or not isinstance(themes, list) or not isinstance(day_themes, list):
        return JsonResponse({"success": False, "message": "ساختار تم‌ها یا مکان‌های انتخابی معتبر نیست."}, status=400)
    if not all(isinstance(item, str) for item in themes):
        return JsonResponse({"success": False, "message": "ساختار تم‌های سفر معتبر نیست."}, status=400)
    if len(day_themes) > days or any(not isinstance(items, list) or not all(isinstance(x, str) for x in items) for items in day_themes):
        return JsonResponse({"success": False, "message": "ساختار تم‌های روزانه معتبر نیست."}, status=400)
    try:
        start_date, end_date = date.fromisoformat(start), date.fromisoformat(end)
    except (TypeError, ValueError):
        return JsonResponse({"success": False, "message": "فرمت تاریخ معتبر نیست."}, status=400)
    if (end_date - start_date).days + 1 != days:
        return JsonResponse({"success": False, "message": "تعداد روزهای سفر با بازه تاریخ مطابقت ندارد."}, status=400)
    budget_level = BUDGET_MAP.get(budget) if isinstance(budget, str) else None
    if not budget_level:
        return JsonResponse({"success": False, "message": "سطح بودجه معتبر نیست."}, status=400)

    with connection.cursor() as cursor:
        cursor.execute("SELECT province_id, name FROM provinces WHERE name = %s", [province_name])
        province = cursor.fetchone()
        if not province:
            return JsonResponse({"success": False, "message": "استان موردنظر در دیتابیس پیدا نشد."}, status=404)
        province_id, province_name = province
        cursor.execute("""
           SELECT p.place_id, p.slug, p.name, pc.name, c.name, p.budget_level,
                p.latitude, p.longitude, image.image_url, place_themes.themes,
                cvd.duration_minutes
            FROM places p
            JOIN cities c ON c.city_id = p.city_id
            JOIN place_categories pc ON pc.category_id = p.category_id
            LEFT JOIN category_visit_durations cvd
                ON cvd.category_id = p.category_id
            LEFT JOIN LATERAL (
                SELECT ARRAY_AGG(tc.title) AS themes
                FROM place_theme_categories ptc
                JOIN theme_categories tc ON tc.theme_id = ptc.theme_id
                WHERE ptc.place_id = p.place_id
            ) place_themes ON TRUE
            LEFT JOIN LATERAL (
                SELECT pi.image_url FROM place_images pi
                WHERE pi.place_id = p.place_id
                ORDER BY pi.is_cover DESC, pi.sort_order ASC LIMIT 1
            ) image ON TRUE
            WHERE c.province_id = %s AND (%s = TRUE OR c.is_provincial_capital = TRUE)
            ORDER BY p.place_id
        """, [province_id, outside])
        rows = cursor.fetchall()
        cursor.execute("SELECT name FROM cities WHERE province_id = %s AND is_provincial_capital = TRUE LIMIT 1", [province_id])
        capital = cursor.fetchone()

    pool = [{
        "id": str(row[0]), "slug": row[1], "title": row[2], "kind": row[3], "city": row[4],
        "financialLevel": row[5], "latitude": row[6], "longitude": row[7], "image": row[8], "themes": row[9] or [],"durationMinutes": row[10],
    } for row in rows]
    if not pool:
        return JsonResponse({"success": False, "message": "برای محدوده انتخاب‌شده مکانی ثبت نشده است."}, status=404)
    if not outside and not capital:
        return JsonResponse({"success": False, "message": "مرکز استان در دیتابیس مشخص نشده است."}, status=400)

    try:
        wanted_ids = []
        for item in wanted:
            if isinstance(item, bool):
                raise ValueError
            parsed = int(item)
            if parsed <= 0:
                raise ValueError
            wanted_ids.append(str(parsed))
        if len(wanted_ids) != len(set(wanted_ids)):
            raise ValueError
    except (ValueError, TypeError):
        return JsonResponse({"success": False, "message": "شناسه مکان انتخابی معتبر یا یکتا نیست."}, status=400)

    pool_by_id = {p["id"]: p for p in pool}
    if not set(wanted_ids).issubset(pool_by_id):
        return JsonResponse({"success": False, "message": "یکی از مکان‌های انتخابی در محدوده سفر وجود ندارد."}, status=400)
    # Food venues cannot be selected as must-visit attractions.
    wanted_ids = [item for item in wanted_ids if not is_food(pool_by_id[item])]
    wanted_places = [pool_by_id[item] for item in wanted_ids]

    daily_themes = [
        day_themes[i] if i < len(day_themes) and day_themes[i]
        else ([themes[i]] if i < len(themes) else ["ترکیبی"])
        for i in range(days)
    ]
    assigned, full_days, unassigned = _assign_wanted(wanted_places, days)
    if any(len(day_places) > 1 for day_places in assigned):
        warnings = ["در بعضی روزها بیش از یک مکان ضروری قرار گرفته است؛ برنامه ممکن است فشرده باشد."]
    else:
        warnings = []
    used_meals = set()
    all_activities, scheduled_wanted, scheduled_any = [], set(), set()

    for day_index in range(days):
        # A village-themed day can reserve a full day for a village even when
        # the user did not explicitly add one to the must-visit list.
        if "روستا" in daily_themes[day_index] and not assigned[day_index]:
            villages = [p for p in pool if not is_food(p) and _is_full_day_place(p) and p["id"] not in scheduled_any]
            village, _ = _choose_next(villages, daily_themes[day_index], budget_level)
            if village:
                assigned[day_index].append(village)

        # Exclude all already scheduled attractions from the optional pool.
        candidates = [p for p in pool if not is_food(p) and not _is_full_day_place(p) and p["id"] not in wanted_ids and p["id"] not in scheduled_any]
        day_activities, used, missing, day_warnings = _schedule_day(
            day_index + 1, daily_themes[day_index], assigned[day_index], candidates,
            pool, budget_level, used_meals,
        )
        scheduled_wanted.update(used & set(wanted_ids))
        scheduled_any.update(used)
        all_activities.extend(day_activities)
        warnings.extend(day_warnings)
        for place in missing:
            warnings.append(f"مکان ضروری «{place['title']}» در زمان‌بندی روز {day_index + 1} جا نشد.")

    unscheduled = [p for p in wanted_places if p["id"] not in scheduled_wanted]
    unscheduled.extend(unassigned)
    # Deduplicate unscheduled mandatory locations.
    unscheduled = list({p["id"]: p for p in unscheduled}.values())
    if unscheduled:
        warnings.append("برخی مکان‌های ضروری به دلیل محدودیت زمانی یا تعداد روزها زمان‌بندی نشدند.")
    if len(unscheduled) or any("فشرده" in item for item in warnings):
        warnings.append("برنامه سفر فشرده است؛ برای بازدید راحت‌تر، افزایش تعداد روزها را در نظر بگیرید.")

    # Ensure response order is chronological per day.
    for day in range(1, days + 1):
        day_items = sorted([a for a in all_activities if a["day"] == day], key=lambda a: a["time"])
        for order, activity in enumerate(day_items):
            activity["sortOrder"] = order

    plan = {
        "id": str(uuid.uuid4()), "title": "سفر به " + province_name, "city": province_name,
        "start": start, "end": end, "days": days, "budget": budget, "type": travel_type,
        "outside": outside, "themes": themes, "dayThemes": daily_themes,
        "wanted": wanted_ids, "scheduledWanted": sorted(scheduled_wanted),
        "missingWanted": [{"id": p["id"], "title": p["title"]} for p in unscheduled],
        "warnings": list(dict.fromkeys(warnings)), "image": pool[0]["image"] or "hero",
        "description": "برنامه پیشنهادی با زمان بازدید دسته‌بندی‌شده و تخمین زمان رفت‌وآمد.",
        "dayStart": DAY_START, "dayEnd": DAY_END, "activities": all_activities,
    }
    return JsonResponse({"success": True, "plan": plan})
