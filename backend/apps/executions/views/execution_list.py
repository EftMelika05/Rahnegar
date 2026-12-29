from django.db import connection
from django.http import JsonResponse
from django.views.decorators.http import require_GET

from .common import authenticated_user_id, api_error, json_date


@require_GET
def get_my_executions(request):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای مشاهده سفرها ابتدا وارد حساب کاربری شوید.", 401)

    status = request.GET.get("status")
    allowed = {"in_progress", "completed", "cancelled"}
    if status and status not in allowed:
        return api_error("وضعیت فیلتر معتبر نیست.")

    try:
        page = max(1, int(request.GET.get("page", 1)))
        page_size = min(50, max(1, int(request.GET.get("page_size", 10))))
    except (TypeError, ValueError):
        return api_error("شماره صفحه یا تعداد نتایج معتبر نیست.")

    params = [user_id]
    where = "WHERE pe.user_id = %s"
    if status:
        where += " AND pe.status = %s"
        params.append(status)

    with connection.cursor() as cursor:
        cursor.execute(f"SELECT COUNT(*) FROM plan_executions pe {where}", params)
        total = cursor.fetchone()[0]
        cursor.execute(f"""
            SELECT pe.execution_id, pe.plan_card_id, pe.plan_title_snapshot,
                   pe.total_days, pe.start_date, pe.end_date, pe.current_day,
                   pe.status, pe.created_at,
                   COUNT(DISTINCT dei.execution_item_id) FILTER (WHERE dei.status = 'completed') AS completed_items,
                   COUNT(DISTINCT dei.execution_item_id) AS total_items,
                   COUNT(DISTINCT resolved_days.execution_day_id) AS completed_days
            FROM plan_executions pe
            LEFT JOIN execution_days ed ON ed.execution_id = pe.execution_id
            LEFT JOIN daily_execution_items dei ON dei.execution_day_id = ed.execution_day_id
            LEFT JOIN (
                SELECT ed2.execution_id, ed2.execution_day_id
                FROM execution_days ed2
                LEFT JOIN daily_execution_items unresolved
                    ON unresolved.execution_day_id = ed2.execution_day_id
                GROUP BY ed2.execution_id, ed2.execution_day_id
                HAVING COUNT(unresolved.execution_item_id) FILTER (
                    WHERE unresolved.status NOT IN ('completed', 'skipped')
                ) = 0
            ) resolved_days ON resolved_days.execution_day_id = ed.execution_day_id
            {where}
            GROUP BY pe.execution_id
            ORDER BY pe.created_at DESC, pe.execution_id DESC
            LIMIT %s OFFSET %s
        """, params + [page_size, (page - 1) * page_size])
        rows = cursor.fetchall()

    executions = []
    for r in rows:
        executions.append({
            "id": str(r[0]), "planCardId": str(r[1]), "title": r[2],
            "totalDays": r[3], "startDate": json_date(r[4]), "endDate": json_date(r[5]),
            "currentDay": r[6], "status": r[7],
            "createdAt": r[8].isoformat() if r[8] else None,
            "completedActivities": r[9], "totalActivities": r[10],
            "completedDays": r[11],
            "progressPercent": round((r[11] / r[3]) * 100) if r[3] else 0,
        })
    return JsonResponse({
        "success": True, "executions": executions,
        "pagination": {
            "page": page, "page_size": page_size, "total_count": total,
            "total_pages": (total + page_size - 1) // page_size,
        }
    })
