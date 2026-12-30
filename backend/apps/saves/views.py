"""Bookmarks for places, plan cards and travelogues (raw SQL, existing user_saved_* tables)."""
from django.db import connection, transaction
from django.views.decorators.http import require_GET, require_http_methods

from apps.executions.views.common import api_error, api_success, authenticated_user_id
from apps.travelogues.views import rows, select_travelogues, serialize

# A user may only save (and later see) what they are allowed to open.
VISIBLE_PLAN = "((pc.visibility = 'public' AND pc.status = 'published') OR pc.creator_user_id = %s)"
VISIBLE_STORY = "(t.status = 'published' OR t.user_id = %s)"
BUDGETS = {"economical": "اقتصادی", "normal": "معمولی", "luxury": "لوکس"}


@require_GET
def saved_list(request):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("ابتدا وارد حساب کاربری شوید.", 401)
    with connection.cursor() as cursor:
        places = rows(cursor, """
            SELECT p.place_id, p.slug, p.name, p.description, p.address, p.inside_city, p.budget_level,
                   c.city_id, c.name AS city_name, pr.province_id, pr.name AS province_name,
                   pc.category_id, pc.name AS category_name,
                   (SELECT image_url FROM place_images i WHERE i.place_id = p.place_id
                    ORDER BY is_cover DESC, sort_order, image_id LIMIT 1) AS cover_image,
                   (SELECT ROUND(AVG(rating), 1) FROM reviews r WHERE r.place_id = p.place_id) AS average_rating,
                   (SELECT COUNT(*) FROM reviews r WHERE r.place_id = p.place_id) AS review_count
            FROM user_saved_places s
            JOIN places p ON p.place_id = s.place_id
            JOIN cities c ON c.city_id = p.city_id
            JOIN provinces pr ON pr.province_id = c.province_id
            JOIN place_categories pc ON pc.category_id = p.category_id
            WHERE s.user_id = %s ORDER BY s.saved_at DESC LIMIT 200
        """, [user_id])
        plans = rows(cursor, f"""
            SELECT pc.plan_card_id AS id, pc.title, pc.description, pc.cover_image_url AS image,
                   pc.budget_level AS budget, pc.day_count AS days, pc.can_leave_city AS outside,
                   pc.start_date AS start, pc.end_date AS end, pr.name AS city, tt.title AS type
            FROM user_saved_plan_cards s
            JOIN plan_cards pc ON pc.plan_card_id = s.plan_card_id
            JOIN provinces pr ON pr.province_id = pc.province_id
            JOIN travel_types tt ON tt.travel_type_id = pc.travel_type_id
            WHERE s.user_id = %s AND {VISIBLE_PLAN} ORDER BY s.saved_at DESC LIMIT 200
        """, [user_id, user_id])
        for plan in plans:
            plan["budget"] = BUDGETS.get(plan["budget"])
        stories = serialize(request, cursor, select_travelogues(
            cursor, user_id,
            f"{VISIBLE_STORY} AND t.travelogue_id IN (SELECT travelogue_id FROM user_saved_travelogues WHERE user_id = %s)",
            [user_id, user_id], limit=200), user_id)
    keys = ([f"place:{p['place_id']}" for p in places] + [f"plan:{p['id']}" for p in plans]
            + [f"story:{s['id']}" for s in stories])
    return api_success(keys=keys, places=places, plans=plans, travelogues=stories)


KINDS = {
    "place": ("user_saved_places", "place_id", "SELECT place_id FROM places WHERE place_id = %s", False),
    "plan": ("user_saved_plan_cards", "plan_card_id",
             f"SELECT plan_card_id FROM plan_cards pc WHERE plan_card_id = %s AND {VISIBLE_PLAN}", True),
    "story": ("user_saved_travelogues", "travelogue_id",
              f"SELECT travelogue_id FROM travelogues t WHERE slug = %s AND {VISIBLE_STORY}", True),
}


@require_http_methods(["POST", "DELETE"])
def saved_item(request, kind, item):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ذخیره کردن وارد حساب کاربری شوید.", 401)
    if kind not in KINDS or (kind != "story" and not (item.isdigit() and len(item) < 18)):
        return api_error("مورد موردنظر پیدا نشد.", 404)
    table, column, lookup, owner_aware = KINDS[kind]
    with transaction.atomic(), connection.cursor() as cursor:
        cursor.execute(lookup, [item, user_id] if owner_aware else [item])
        found = cursor.fetchone()
        if not found:
            return api_error("مورد موردنظر پیدا نشد.", 404)
        if request.method == "POST":
            cursor.execute(f"INSERT INTO {table} (user_id, {column}) VALUES (%s, %s) ON CONFLICT DO NOTHING",
                           [user_id, found[0]])
        else:
            cursor.execute(f"DELETE FROM {table} WHERE user_id = %s AND {column} = %s", [user_id, found[0]])
    return api_success(saved=request.method == "POST")
