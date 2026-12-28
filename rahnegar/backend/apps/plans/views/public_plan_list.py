
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.db import connection


@require_GET
def get_public_plans(request):

    # 1. دریافت شماره صفحه و تعداد نتایج
    try:
        page = max(1, int(request.GET.get("page", 1)))
        page_size = min(30, max(1, int(request.GET.get("page_size", 12))))
    except (ValueError, TypeError):
        return JsonResponse({
            "success": False,
            "message": "شماره صفحه یا تعداد نتایج نامعتبر است."
        }, status=400)

    offset = (page - 1) * page_size

    # 2. دریافت فیلترهای اختیاری
    province = request.GET.get("province")
    budget = request.GET.get("budget")
    travel_type = request.GET.get("type")

    budget_map = {
        "اقتصادی": "economical",
        "معمولی": "normal",
        "لوکس": "luxury",
    }

    if budget and budget not in budget_map:
        return JsonResponse({
            "success": False,
            "message": "محدوده بودجه نامعتبر است."
        }, status=400)

    filters = [
        "pc.visibility = 'public'",
        "pc.status = 'published'"
    ]
    params = []

    if province:
        filters.append("pr.name = %s")
        params.append(province)

    if budget:
        filters.append("pc.budget_level = %s")
        params.append(budget_map[budget])

    if travel_type:
        filters.append("tt.title = %s")
        params.append(travel_type)

    where_clause = " AND ".join(filters)

    try:
        with connection.cursor() as cursor:

            # 3. تعداد کل برنامه‌های عمومی
            cursor.execute(f"""
                SELECT COUNT(*)
                FROM plan_cards pc
                JOIN provinces pr
                    ON pr.province_id = pc.province_id
                JOIN travel_types tt
                    ON tt.travel_type_id = pc.travel_type_id
                WHERE {where_clause}
            """, params)

            total = cursor.fetchone()[0]

            # 4. دریافت برنامه‌های عمومی
            cursor.execute(f"""
                SELECT
                    pc.plan_card_id,
                    pc.slug,
                    pc.title,
                    pc.description,
                    pc.cover_image_url,
                    pc.budget_level,
                    pc.day_count,
                    pc.can_leave_city,
                    pc.start_date,
                    pc.end_date,
                    pc.created_at,
                    pc.updated_at,
                    pr.name AS province_name,
                    tt.title AS travel_type,
                    pc.is_featured
                FROM plan_cards pc
                JOIN provinces pr
                    ON pr.province_id = pc.province_id
                JOIN travel_types tt
                    ON tt.travel_type_id = pc.travel_type_id
                WHERE {where_clause}
                ORDER BY pc.is_featured DESC, pc.created_at DESC
                LIMIT %s OFFSET %s
            """, params + [page_size, offset])

            rows = cursor.fetchall()

        budget_reverse = {
            "economical": "اقتصادی",
            "normal": "معمولی",
            "luxury": "لوکس",
        }

        plans = []

        for row in rows:
            plans.append({
                "id": row[0],
                "slug": row[1],
                "title": row[2],
                "description": row[3],
                "image": row[4],
                "budget": budget_reverse.get(row[5]),
                "days": row[6],
                "outside": row[7],
                "start": row[8].isoformat() if row[8] else None,
                "end": row[9].isoformat() if row[9] else None,
                "createdAt": row[10].isoformat() if row[10] else None,
                "updatedAt": row[11].isoformat() if row[11] else None,
                "city": row[12],
                "type": row[13],
                "isFeatured": bool(row[14]) if len(row) > 14 else False,
            })

        return JsonResponse({
            "success": True,
            "plans": plans,
            "pagination": {
                "page": page,
                "pageSize": page_size,
                "total": total,
                "totalPages": (total + page_size - 1) // page_size,
            }
        })

    except Exception:
        return JsonResponse({
            "success": False,
            "message": "دریافت برنامه‌های عمومی با خطا مواجه شد."
        }, status=500)
