from django.db import connection
from django.http import JsonResponse

from .reviews import review_rows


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

    if sort_by not in ("newest", "rating", "reviews", "name"):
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
            ) AS review_count
        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN provinces pr ON pr.province_id = c.province_id
        JOIN place_categories pc ON pc.category_id = p.category_id
    """

    if conditions:
        query += " WHERE " + " AND ".join(conditions)

    orders = {
        "newest": "p.place_id DESC",
        "rating": "average_rating DESC NULLS LAST, review_count DESC, p.place_id DESC",
        "reviews": "review_count DESC, average_rating DESC NULLS LAST, p.place_id DESC",
        "name": "p.name, p.place_id",
    }
    query += " ORDER BY " + orders[sort_by]

    # Without page_size the previous behaviour (first 100 rows) is kept.
    page = parse_optional_id(request, "page")
    if isinstance(page, JsonResponse):
        return page
    page_size = parse_optional_id(request, "page_size")
    if isinstance(page_size, JsonResponse):
        return page_size
    page, page_size = min(page or 1, 100000), min(page_size or 100, 100)

    count_query = """
        SELECT COUNT(*) AS total
        FROM places p
        JOIN cities c ON c.city_id = p.city_id
        JOIN provinces pr ON pr.province_id = c.province_id
        JOIN place_categories pc ON pc.category_id = p.category_id
    """
    if conditions:
        count_query += " WHERE " + " AND ".join(conditions)
    total = fetch_one(count_query, params)["total"]

    query += " LIMIT %s OFFSET %s;"
    places = fetch_all(query, [*params, page_size, (page - 1) * page_size])

    return JsonResponse({"places": places, "pagination": {
        "page": page, "page_size": page_size, "total_count": total,
        "total_pages": (total + page_size - 1) // page_size,
    }})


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
            ) AS review_count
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
        SELECT t.theme_id, t.title
        FROM place_theme_categories pt
        JOIN theme_categories t ON t.theme_id = pt.theme_id
        WHERE pt.place_id = %s
        ORDER BY t.title;
        """,
        [place_id],
    )

    # Latest page only; the rest is served by places/<id>/reviews/.
    with connection.cursor() as cursor:
        place["reviews"] = review_rows(cursor, "r.place_id = %s", [place_id], request.session.get("user_id"))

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
