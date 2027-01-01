from django.db import connection
from django.views.decorators.http import require_POST

from apps.executions.views.common import api_error, api_success, authenticated_user_id, parse_json_body


@require_POST
def set_plan_visibility(request, plan_id):
    """The creator can hide (or show again) a plan card."""
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("ابتدا وارد حساب کاربری شوید.", 401)
    try:
        public = parse_json_body(request).get("public")
    except ValueError as exc:
        return api_error(str(exc))
    if not isinstance(public, bool):
        return api_error("مقدار public معتبر نیست.")
    with connection.cursor() as cursor:
        cursor.execute("""
            UPDATE plan_cards SET visibility = %s, status = CASE WHEN %s THEN 'published' ELSE status END,
                updated_at = CURRENT_TIMESTAMP
            WHERE plan_card_id = %s AND creator_user_id = %s
        """, ["public" if public else "private", public, plan_id, user_id])
        if cursor.rowcount == 0:
            return api_error("برنامه پیدا نشد.", 404)
    return api_success("پلن‌کارت عمومی شد." if public else "پلن‌کارت خصوصی شد.", public=public)
