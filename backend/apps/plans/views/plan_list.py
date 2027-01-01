
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.db import connection


BUDGET_REVERSE_MAP = {
    "economical": "اقتصادی",
    "normal": "معمولی",
    "luxury": "لوکس",
}


@require_GET
def get_user_plans(request):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse({
            "success": False,
            "message": "برای مشاهده برنامه‌ها ابتدا وارد حساب کاربری شوید."
        }, status=401)

    # 2. دریافت شماره صفحه و تعداد نتایج
    try:
        page = int(request.GET.get("page", 1))
        page_size = int(request.GET.get("page_size", 10))

    except (ValueError, TypeError):
        return JsonResponse({
            "success": False,
            "message": "شماره صفحه یا تعداد نتایج معتبر نیست."
        }, status=400)

    if page < 1 or not 1 <= page_size <= 50:
        return JsonResponse({
            "success": False,
            "message": "شماره صفحه یا تعداد نتایج خارج از محدوده مجاز است."
        }, status=400)

    offset = (page - 1) * page_size

    # 3. دریافت برنامه‌های کاربر
    with connection.cursor() as cursor:

        # تعداد کل برنامه‌های کاربر
        cursor.execute(
            """
            SELECT COUNT(*)
            FROM plan_cards
            WHERE creator_user_id = %s
            """,
            [user_id]
        )

        total_count = cursor.fetchone()[0]

        # دریافت اطلاعات برنامه‌ها
        cursor.execute(
            """
            SELECT
                pc.plan_card_id,
                pc.title,
                pc.description,
                pc.cover_image_url,
                pc.budget_level,
                tt.title AS travel_type,
                pc.day_count,
                pc.can_leave_city,
                pr.name AS province_name,
                pc.status,
                pc.visibility,
                pc.is_featured,
                pc.start_date,
                pc.end_date,
                pc.created_at,
                pc.updated_at,

                latest.status AS execution_status,

                EXISTS (
                    SELECT 1
                    FROM plan_executions pe
                    WHERE pe.plan_card_id = pc.plan_card_id
                    AND pe.user_id = %s
                    AND pe.status = 'completed'
                ) AS has_completed_execution

            FROM plan_cards pc

            JOIN travel_types tt
                ON tt.travel_type_id = pc.travel_type_id

            JOIN provinces pr
                ON pr.province_id = pc.province_id

            LEFT JOIN LATERAL (
                SELECT pe.status
                FROM plan_executions pe
                WHERE pe.plan_card_id = pc.plan_card_id
                AND pe.user_id = %s
                ORDER BY pe.created_at DESC, pe.execution_id DESC
                LIMIT 1
            ) latest ON TRUE

            WHERE pc.creator_user_id = %s

            ORDER BY pc.updated_at DESC, pc.plan_card_id DESC

            LIMIT %s OFFSET %s
            """,
            [user_id, user_id, user_id, page_size, offset]
        )
        rows = cursor.fetchall()

    # 4. تبدیل نتایج دیتابیس به خروجی JSON
    plans = []

    for row in rows:

        plans.append({
            "id": str(row[0]),
            "title": row[1],
            "description": row[2],
            "image": row[3],
            "budget": BUDGET_REVERSE_MAP.get(row[4]),
            "type": row[5],
            "days": row[6],
            "outside": row[7],
            "city": row[8],
            "status": row[9],
            "visibility": row[10],
            "isFeatured": row[11],
            "start": row[12].isoformat() if row[12] else None,
            "end": row[13].isoformat() if row[13] else None,
            "createdAt": row[14].isoformat() if row[14] else None,
            "updatedAt": row[15].isoformat() if row[15] else None,
            "execution_status": row[16],
           "has_completed_execution": row[17],
        })

    # 5. پاسخ نهایی
    return JsonResponse({
        "success": True,
        "plans": plans,
        "pagination": {
            "page": page,
            "page_size": page_size,
            "total_count": total_count,
            "total_pages": (total_count + page_size - 1) // page_size,
        }
    })
