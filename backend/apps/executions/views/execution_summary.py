from django.db import connection
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from .common import authenticated_user_id, positive_int, api_error, json_date


@require_GET
def get_execution_summary(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای مشاهده خلاصه سفر ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
    except ValueError as exc:
        return api_error(str(exc))

    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT execution_id, plan_card_id, plan_title_snapshot, total_days,
                   start_date, end_date, current_day, status, created_at
            FROM plan_executions
            WHERE execution_id = %s AND user_id = %s
        """, [execution_id, user_id])
        row = cursor.fetchone()
        if not row:
            return api_error("اجرای سفر پیدا نشد.", 404)

        cursor.execute("""
            SELECT
                COUNT(DISTINCT ed.execution_day_id),
                COUNT(DISTINCT dei.execution_item_id),
                COUNT(DISTINCT dei.execution_item_id) FILTER (WHERE dei.status = 'completed'),
                COUNT(DISTINCT dei.execution_item_id) FILTER (WHERE dei.status = 'skipped'),
                COUNT(DISTINCT dei.place_id) FILTER (WHERE dei.status = 'completed'),
                AVG(dei.rating) FILTER (WHERE dei.rating IS NOT NULL)
            FROM execution_days ed
            LEFT JOIN daily_execution_items dei ON dei.execution_day_id = ed.execution_day_id
            WHERE ed.execution_id = %s
        """, [execution_id])
        stats = cursor.fetchone()

        cursor.execute("""
            SELECT COUNT(*)
            FROM execution_days ed
            WHERE ed.execution_id = %s
              AND ed.day_number <= %s
              AND NOT EXISTS (
                  SELECT 1
                  FROM daily_execution_items dei
                  WHERE dei.execution_day_id = ed.execution_day_id
                    AND dei.status NOT IN ('completed', 'skipped')
              )
        """, [execution_id, row[6]])
        completed_days = cursor.fetchone()[0]

        cursor.execute("""
            SELECT COALESCE(SUM(e.amount), 0)
            FROM expenses e
            JOIN execution_days ed ON ed.execution_day_id = e.execution_day_id
            WHERE ed.execution_id = %s
        """, [execution_id])
        total_expenses = cursor.fetchone()[0]

        cursor.execute("""
            SELECT ed.day_number, ed.execution_date,
                   COUNT(dei.execution_item_id) FILTER (WHERE dei.status = 'completed') AS completed,
                   COUNT(dei.execution_item_id) FILTER (WHERE dei.status = 'skipped') AS skipped,
                   COUNT(dei.execution_item_id) AS total
            FROM execution_days ed
            LEFT JOIN daily_execution_items dei ON dei.execution_day_id = ed.execution_day_id
            WHERE ed.execution_id = %s
            GROUP BY ed.execution_day_id
            ORDER BY ed.day_number
        """, [execution_id])
        day_rows = cursor.fetchall()

        cursor.execute("""
            SELECT dei.execution_item_id, dei.place_id, dei.title_snapshot,
                   dei.rating, dei.status, p.name,
                   (SELECT pi.image_url FROM place_images pi
                    WHERE pi.place_id = dei.place_id
                    ORDER BY pi.is_cover DESC, pi.sort_order, pi.image_id LIMIT 1)
            FROM daily_execution_items dei
            JOIN execution_days ed ON ed.execution_day_id = dei.execution_day_id
            LEFT JOIN places p ON p.place_id = dei.place_id
            WHERE ed.execution_id = %s AND dei.status = 'completed'
            ORDER BY ed.day_number, dei.sort_order, dei.execution_item_id
        """, [execution_id])
        visited_rows = cursor.fetchall()

        cursor.execute("""
            SELECT memory_id, execution_item_id, memory_text, media_url, created_at, updated_at
            FROM memories m
            JOIN daily_execution_items dei ON dei.execution_item_id = m.execution_item_id
            JOIN execution_days ed ON ed.execution_day_id = dei.execution_day_id
            WHERE ed.execution_id = %s
            ORDER BY ed.day_number, dei.sort_order
        """, [execution_id])
        memory_rows = cursor.fetchall()

    total_items = stats[1] or 0
    completed_items = stats[2] or 0
    return JsonResponse({
        "success": True,
        "summary": {
            "id": str(row[0]), "planCardId": str(row[1]), "title": row[2],
            "totalDays": row[3], "startDate": json_date(row[4]), "endDate": json_date(row[5]),
            "currentDay": row[6], "status": row[7],
            "daysCount": stats[0] or 0, "completedDays": completed_days,
            "totalActivities": total_items,
            "completedActivities": completed_items, "skippedActivities": stats[3] or 0,
            "progressPercent": round(completed_days / row[3] * 100) if row[3] else 0,
            "visitedPlacesCount": stats[4] or 0,
            "averageRating": round(float(stats[5]), 2) if stats[5] is not None else None,
            "totalExpenses": str(total_expenses),
            "days": [{
                "dayNumber": r[0], "date": json_date(r[1]),
                "completedActivities": r[2], "skippedActivities": r[3],
                "totalActivities": r[4],
            } for r in day_rows],
            "visitedPlaces": [{
                "executionItemId": str(r[0]), "placeId": str(r[1]) if r[1] else None,
                "title": r[2], "rating": r[3], "status": r[4],
                "placeName": r[5], "image": r[6],
            } for r in visited_rows],
            "memories": [{
                "id": str(r[0]), "executionItemId": str(r[1]),
                "text": r[2], "mediaUrl": r[3],
                "createdAt": r[4].isoformat() if r[4] else None,
                "updatedAt": r[5].isoformat() if r[5] else None,
            } for r in memory_rows],
        }
    })
