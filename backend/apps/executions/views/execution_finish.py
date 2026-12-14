from django.db import connection, transaction
from django.views.decorators.http import require_POST

from .common import authenticated_user_id, positive_int, api_error, api_success, get_owned_execution


@require_POST
def complete_execution(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای پایان سفر ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
    except ValueError as exc:
        return api_error(str(exc))
    with transaction.atomic():
        with connection.cursor() as cursor:
            execution = get_owned_execution(cursor, execution_id, user_id, lock=True)
            if not execution:
                return api_error("اجرای سفر پیدا نشد.", 404)
            if execution[8] != "in_progress":
                return api_error("این سفر در حال اجرا نیست.", 409)
            if execution[7] != execution[4]:
                return api_error("برای پایان سفر ابتدا همه روزهای برنامه را طی کنید.", 409)
            cursor.execute("""
                SELECT COUNT(*)
                FROM daily_execution_items dei
                JOIN execution_days ed ON ed.execution_day_id = dei.execution_day_id
                WHERE ed.execution_id = %s AND dei.status NOT IN ('completed', 'skipped')
            """, [execution_id])
            unresolved = cursor.fetchone()[0]
            if unresolved:
                return api_error("برای پایان سفر ابتدا وضعیت تمام فعالیت‌ها را مشخص کنید.",
                                 409, unresolvedActivities=unresolved)
            cursor.execute("""
                UPDATE plan_executions
                SET status = 'completed', end_date = GREATEST(CURRENT_DATE, start_date),
                    updated_at = CURRENT_TIMESTAMP
                WHERE execution_id = %s
            """, [execution_id])
    return api_success("سفر با موفقیت به پایان رسید.", status_name="completed")


@require_POST
def cancel_execution(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای لغو سفر ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
    except ValueError as exc:
        return api_error(str(exc))
    with transaction.atomic():
        with connection.cursor() as cursor:
            execution = get_owned_execution(cursor, execution_id, user_id, lock=True)
            if not execution:
                return api_error("اجرای سفر پیدا نشد.", 404)
            if execution[8] != "in_progress":
                return api_error("فقط سفر در حال اجرا را می‌توان لغو کرد.", 409)
            cursor.execute("""
                UPDATE plan_executions
                SET status = 'cancelled', updated_at = CURRENT_TIMESTAMP
                WHERE execution_id = %s
            """, [execution_id])
    return api_success("اجرای سفر لغو شد. اکنون می‌توانید پلن‌کارت دیگری را شروع کنید.",
                       status_name="cancelled")
