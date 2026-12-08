from django.db import connection
from django.http import JsonResponse


ALLOWED_BUDGET_LEVELS = {"economical", "normal", "luxury"}


def fetch_all(query, params=None):
    with connection.cursor() as cursor:
        cursor.execute(query, params or [])
        columns = [column[0] for column in cursor.description]
        return [dict(zip(columns, row)) for row in cursor.fetchall()]


def fetch_one(query, params=None):
    with connection.cursor() as cursor:
        cursor.execute(query, params or [])
        row = cursor.fetchone()

        if row is None:
            return None

        columns = [column[0] for column in cursor.description]
        return dict(zip(columns, row))


def parse_optional_id(request, parameter_name):
    """Return a positive integer, None when omitted, or an API error response."""
    raw_value = request.GET.get(parameter_name)

    if raw_value in (None, ""):
        return None

    try:
        value = int(raw_value)
    except (TypeError, ValueError):
        return JsonResponse(
            {"error": f"پارامتر {parameter_name} باید عدد معتبر باشد."},
            status=400,
        )

    if value <= 0:
        return JsonResponse(
            {"error": f"پارامتر {parameter_name} باید عددی بزرگ‌تر از صفر باشد."},
            status=400,
        )

    return value


def get_provinces(request):
    provinces = fetch_all(
        """
        SELECT province_id, name
        FROM provinces
        ORDER BY name;
        """
    )
    return JsonResponse({"provinces": provinces})


def get_cities(request):
    province_id = parse_optional_id(request, "province_id")
    if isinstance(province_id, JsonResponse):
        return province_id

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

    if province_id is not None:
        query += " WHERE c.province_id = %s"
        params.append(province_id)

    query += " ORDER BY p.name, c.name;"

    return JsonResponse({"cities": fetch_all(query, params)})


def get_categories(request):
    categories = fetch_all(
        """
        SELECT category_id, name
        FROM place_categories
        ORDER BY name;
        """
    )
    return JsonResponse({"categories": categories})


def get_places(request):
    city_id = parse_optional_id(request, "city_id")
    if isinstance(city_id, JsonResponse):
        return city_id

    province_id = parse_optional_id(request, "province_id")
    if isinstance(province_id, JsonResponse):
        return province_id

    category_id = parse_optional_id(request, "category_id")
    if isinstance(category_id, JsonResponse):
        return category_id

    search = (request.GET.get("search") or "").strip()
    budget_level = (request.GET.get("budget_level") or "").strip()
    inside_city = (request.GET.get("inside_city") or "").strip().lower()
    sort_by = (request.GET.get("sort_by") or "newest").strip().lower()

    if budget_level and budget_level not in ALLOWED_BUDGET_LEVELS:
        return JsonResponse(
            {"error": "سطح هزینه انتخاب‌شده معتبر نیست."},
            status=400,
        )

    if inside_city not in ("", "true", "false"):
        return JsonResponse(
            {"error": "مقدار inside_city باید true یا false باشد."},
            status=400,
        )

    if sort_by not in ("newest", "rating"):
        return JsonResponse(
            {"error": "مرتب‌سازی انتخاب‌شده معتبر نیست."},
            status=400,
        )

    conditions = []
    params = []

    if search:
        search_pattern = f"%{search}%"
        conditions.append(
            "(" 
            "p.name ILIKE %s "
            "OR COALESCE(p.description, '') ILIKE %s "
            "OR COALESCE(p.address, '') ILIKE %s "
            "OR c.name ILIKE %s "
            "OR pr.name ILIKE %s "
            "OR pc.name ILIKE %s"
            ")"
        )
        params.extend([search_pattern] * 6)

    if city_id is not None:
        conditions.append("p.city_id = %s")
        params.append(city_id)

    if province_id is not None:
        conditions.append("c.province_id = %s")
        params.append(province_id)

    if category_id is not None:
        conditions.append("p.category_id = %s")
        params.append(category_id)

    if budget_level:
        # Destinations without a defined visit-cost level (NULL) remain
        # compatible with every selected budget filter.
        conditions.append("(p.budget_level = %s OR p.budget_level IS NULL)")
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
                ORDER BY pi.is_cover DESC, pi.sort_order ASC, pi.image_id ASC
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
            ) AS review_count,
            (
                SELECT COUNT(r.rating)
                FROM reviews r
                WHERE r.place_id = p.place_id
            ) AS rating_count
        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN provinces pr ON pr.province_id = c.province_id
        JOIN place_categories pc ON pc.category_id = p.category_id
    """

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    if sort_by == "rating":
        query += " ORDER BY average_rating DESC NULLS LAST, p.place_id DESC"
    else:
        query += " ORDER BY p.place_id DESC"

    query += " LIMIT 100;"

    return JsonResponse({"places": fetch_all(query, params)})


def get_place_detail(request, place_id):
    place = fetch_one(
        """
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
            ) AS review_count,
            (
                SELECT COUNT(r.rating)
                FROM reviews r
                WHERE r.place_id = p.place_id
            ) AS rating_count
        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN provinces pr ON pr.province_id = c.province_id
        JOIN place_categories pc ON pc.category_id = p.category_id
        WHERE p.place_id = %s;
        """,
        [place_id],
    )

    if place is None:
        return JsonResponse(
            {"error": "مکان موردنظر پیدا نشد."},
            status=404,
        )

    place["images"] = fetch_all(
        """
        SELECT image_id, image_url, alt_text, sort_order, is_cover
        FROM place_images
        WHERE place_id = %s
        ORDER BY is_cover DESC, sort_order ASC, image_id ASC;
        """,
        [place_id],
    )

    place["amenities"] = fetch_all(
        """
        SELECT a.amenity_id, a.name, pa.description
        FROM place_amenities pa
        JOIN amenities a ON a.amenity_id = pa.amenity_id
        WHERE pa.place_id = %s
        ORDER BY a.name;
        """,
        [place_id],
    )

    place["themes"] = fetch_all(
        """
        SELECT tc.theme_id, tc.title
        FROM place_theme_categories pt
        JOIN theme_categories tc ON tc.theme_id = pt.theme_id
        WHERE pt.place_id = %s
        ORDER BY tc.title;
        """,
        [place_id],
    )

    place["reviews"] = fetch_all(
        """
        SELECT
            r.review_id,
            r.rating,
            r.review_text,
            r.created_at,
            u.user_id,
            COALESCE(u.username, '') AS username,
            COALESCE(u.full_name, u.username, 'کاربر ره‌نگار') AS full_name,
            u.profile_image_url
        FROM reviews r
        LEFT JOIN users u ON u.user_id = r.user_id
        WHERE r.place_id = %s
        ORDER BY r.created_at DESC, r.review_id DESC;
        """,
        [place_id],
    )

    return JsonResponse({"place": place})


def get_place_detail_by_slug(request, slug):
    result = fetch_one(
        """
        SELECT place_id
        FROM places
        WHERE slug = %s;
        """,
        [slug],
    )

    if result is None:
        return JsonResponse(
            {"error": "مکان موردنظر پیدا نشد."},
            status=404,
        )

    return get_place_detail(request, result["place_id"])
