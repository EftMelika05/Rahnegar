from django.db import connection
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from .common import authenticated_user_id, positive_int, api_error, execution_payload, json_date, json_time


def _build_execution(cursor, execution_row):
    execution = execution_payload(execution_row)
    execution["days"] = []

    cursor.execute("""
        SELECT execution_day_id, day_number, execution_date
        FROM execution_days
        WHERE execution_id = %s
        ORDER BY day_number
    """, [execution_row[0]])
    days = cursor.fetchall()

    for day_id, day_number, execution_date in days:
        cursor.execute("""
            SELECT
                dei.execution_item_id, dei.activity_id, dei.place_id,
                dei.title_snapshot, dei.start_time, dei.end_time,
                dei.duration_minutes, dei.kind, dei.sort_order,
                dei.status, dei.rating,
                p.name,
                (SELECT pi.image_url FROM place_images pi
                 WHERE pi.place_id = dei.place_id
                 ORDER BY pi.is_cover DESC, pi.sort_order, pi.image_id
                 LIMIT 1) AS place_image
            FROM daily_execution_items dei
            LEFT JOIN places p ON p.place_id = dei.place_id
            WHERE dei.execution_day_id = %s
            ORDER BY dei.sort_order, dei.execution_item_id
        """, [day_id])
        items = []
        for r in cursor.fetchall():
            items.append({
                "id": str(r[0]),
                "activityId": str(r[1]) if r[1] else None,
                "placeId": str(r[2]) if r[2] else None,
                "title": r[3],
                "startTime": json_time(r[4]),
                "endTime": json_time(r[5]),
                "durationMinutes": r[6],
                "kind": r[7],
                "sortOrder": r[8],
                "status": r[9],
                "rating": r[10],
                "placeName": r[11],
                "placeImage": r[12],
                "memory": None,
            })
        if items:
            ids = [int(item["id"]) for item in items]
            cursor.execute("""
                SELECT execution_item_id, memory_id, memory_text, media_url,
                       created_at, updated_at
                FROM memories
                WHERE execution_item_id = ANY(%s)
            """, [ids])
            memories = {
                row[0]: {
                    "id": str(row[1]), "text": row[2], "mediaUrl": row[3],
                    "createdAt": row[4].isoformat() if row[4] else None,
                    "updatedAt": row[5].isoformat() if row[5] else None,
                }
                for row in cursor.fetchall()
            }
            for item in items:
                item["memory"] = memories.get(int(item["id"]))
        execution["days"].append({
            "id": str(day_id),
            "dayNumber": day_number,
            "date": json_date(execution_date),
            "items": items,
        })
    return execution


@require_GET
def get_active_execution(request):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای مشاهده سفر فعال ابتدا وارد حساب کاربری شوید.", 401)
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT execution_id, user_id, plan_card_id, plan_title_snapshot,
                   total_days, start_date, end_date, current_day, status,
                   created_at, updated_at
            FROM plan_executions
            WHERE user_id = %s AND status = 'in_progress'
            ORDER BY created_at DESC
            LIMIT 1
        """, [user_id])
        row = cursor.fetchone()
        if not row:
            return api_error("سفر فعالی پیدا نشد.", 404)
        execution = _build_execution(cursor, row)
    return JsonResponse({"success": True, "execution": execution})


@require_GET
def get_execution_detail(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای مشاهده جزئیات سفر ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
    except ValueError as exc:
        return api_error(str(exc))
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT execution_id, user_id, plan_card_id, plan_title_snapshot,
                   total_days, start_date, end_date, current_day, status,
                   created_at, updated_at
            FROM plan_executions
            WHERE execution_id = %s AND user_id = %s
        """, [execution_id, user_id])
        row = cursor.fetchone()
        if not row:
            return JsonResponse({
                "success": True,
                "execution": None
            })
        execution = _build_execution(cursor, row)
    return JsonResponse({"success": True, "execution": execution})
