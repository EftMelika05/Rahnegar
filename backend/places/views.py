
from django.http import JsonResponse
from django.db import connection


def fetch_all(query, params=None):
    with connection.cursor() as cursor:
        cursor.execute(query, params or [])
        columns = [column[0] for column in cursor.description]
        return [
            dict(zip(columns, row))
            for row in cursor.fetchall()
        ]


def fetch_one(query, params=None):
    with connection.cursor() as cursor:
        cursor.execute(query, params or [])
        row = cursor.fetchone()

        if row is None:
            return None

        columns = [column[0] for column in cursor.description]
        return dict(zip(columns, row))


def get_provinces(request):
    provinces = fetch_all("""
        SELECT province_id, name
        FROM provinces
        ORDER BY name;
    """)

    return JsonResponse({"provinces": provinces})


def get_cities(request):
    province_id = request.GET.get("province_id")

    query = """
        SELECT
            c.city_id,
            c.name,
            c.province_id,
            p.name AS province_name,
            c.is_provincial_capital
        FROM cities c
        JOIN provinces p ON p.province_id = c.province_id
    """

    params = []

    if province_id:
        query += " WHERE c.province_id = %s"
        params.append(province_id)

    query += " ORDER BY c.name;"

    cities = fetch_all(query, params)

    return JsonResponse({"cities": cities})


def get_categories(request):
    categories = fetch_all("""
        SELECT category_id, name
        FROM place_categories
        ORDER BY name;
    """)

    return JsonResponse({"categories": categories})


def get_places(request):
    conditions = []
    params = []

    search = request.GET.get("search")
    city_id = request.GET.get("city_id")
    province_id = request.GET.get("province_id")
    category_id = request.GET.get("category_id")
    budget_level = request.GET.get("budget_level")
    inside_city = request.GET.get("inside_city")

    if search:
        conditions.append("(p.name ILIKE %s OR p.description ILIKE %s)")
        params.extend([f"%{search}%", f"%{search}%"])

    if city_id:
        conditions.append("p.city_id = %s")
        params.append(city_id)

    if province_id:
        conditions.append("c.province_id = %s")
        params.append(province_id)

    if category_id:
        conditions.append("p.category_id = %s")
        params.append(category_id)

    if budget_level:
        conditions.append("p.budget_level = %s")
        params.append(budget_level)

    if inside_city in ("true", "false"):
        conditions.append("p.inside_city = %s")
        params.append(inside_city == "true")

    query = """
        SELECT
            p.place_id,
            p.slug,
            p.name,
            p.description,
            p.inside_city,
            p.budget_level,
            p.latitude,
            p.longitude,
            p.address,
            c.city_id,
            c.name AS city_name,
            pr.province_id,
            pr.name AS province_name,
            pc.category_id,
            pc.name AS category_name,

            (
                SELECT pi.image_url
                FROM place_images pi
                WHERE pi.place_id = p.place_id
                ORDER BY pi.is_cover DESC, pi.sort_order ASC
                LIMIT 1
            ) AS cover_image,

            (
                SELECT ROUND(AVG(r.rating), 1)
                FROM reviews r
                WHERE r.place_id = p.place_id
            ) AS average_rating,

            (
                SELECT COUNT(*)
                FROM reviews r
                WHERE r.place_id = p.place_id
            ) AS review_count

        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN provinces pr ON pr.province_id = c.province_id
        JOIN place_categories pc ON pc.category_id = p.category_id
    """

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    query += " ORDER BY p.place_id DESC LIMIT 100;"

    places = fetch_all(query, params)

    return JsonResponse({"places": places})


def get_place_detail(request, place_id):
    place = fetch_one("""
        SELECT
            p.place_id,
            p.slug,
            p.name,
            p.description,
            p.inside_city,
            p.budget_level,
            p.latitude,
            p.longitude,
            p.address,
            c.city_id,
            c.name AS city_name,
            pr.province_id,
            pr.name AS province_name,
            pc.category_id,
            pc.name AS category_name,

            (
                SELECT ROUND(AVG(r.rating), 1)
                FROM reviews r
                WHERE r.place_id = p.place_id
            ) AS average_rating,

            (
                SELECT COUNT(*)
                FROM reviews r
                WHERE r.place_id = p.place_id
            ) AS review_count

        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN provinces pr ON pr.province_id = c.province_id
        JOIN place_categories pc ON pc.category_id = p.category_id
        WHERE p.place_id = %s;
    """, [place_id])

    if place is None:
        return JsonResponse(
            {"error": "مکان موردنظر پیدا نشد."},
            status=404
        )

    images = fetch_all("""
        SELECT image_id, image_url, alt_text, sort_order, is_cover
        FROM place_images
        WHERE place_id = %s
        ORDER BY is_cover DESC, sort_order ASC;
    """, [place_id])

    amenities = fetch_all("""
        SELECT a.amenity_id, a.name, pa.description
        FROM place_amenities pa
        JOIN amenities a ON a.amenity_id = pa.amenity_id
        WHERE pa.place_id = %s
        ORDER BY a.name;
    """, [place_id])

    themes = fetch_all("""
        SELECT tc.theme_id, tc.title
        FROM place_theme_categories pt
        JOIN theme_categories tc ON tc.theme_id = pt.theme_id
        WHERE pt.place_id = %s
        ORDER BY tc.title;
    """, [place_id])

    reviews = fetch_all("""
        SELECT
            r.review_id,
            r.rating,
            r.review_text,
            r.created_at,
            u.user_id,
            u.username,
            u.full_name,
            u.profile_image_url
        FROM reviews r
        JOIN users u ON u.user_id = r.user_id
        WHERE r.place_id = %s
        ORDER BY r.created_at DESC;
    """, [place_id])

    place["images"] = images
    place["amenities"] = amenities
    place["themes"] = themes
    place["reviews"] = reviews

    return JsonResponse({"place": place})



def get_place_detail_by_slug(request, slug):
    result = fetch_one("""
        SELECT place_id
        FROM places
        WHERE slug = %s;
    """, [slug])

    if result is None:
        return JsonResponse(
            {"error": "مکان موردنظر پیدا نشد."},
            status=404
        )

    return get_place_detail(request, result["place_id"])
