from django.db import connection, transaction
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods

from .common import (
    authenticated_user_id, parse_json_body, positive_int, api_error, api_success,
    get_owned_item,
)


@require_http_methods(["PATCH"])
def update_execution_item(request, execution_id, item_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ویرایش فعالیت ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        item_id = positive_int(item_id, "شناسه فعالیت")
        data = parse_json_body(request)
    except ValueError as exc:
        return api_error(str(exc))

    allowed = {"pending", "in_progress", "completed", "skipped"}
    status = data.get("status")
    rating = data.get("rating", ...)
    if status is not None and status not in allowed:
        return api_error("وضعیت فعالیت معتبر نیست.")
    if rating is not ... and rating is not None:
        if isinstance(rating, bool) or not isinstance(rating, int) or not 1 <= rating <= 5:
            return api_error("امتیاز باید عددی بین ۱ تا ۵ باشد.")

    if status is None and rating is ...:
        return api_error("حداقل یکی از وضعیت یا امتیاز باید ارسال شود.")

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                item = get_owned_item(cursor, execution_id, item_id, user_id, lock=True)
                if not item:
                    return api_error("فعالیت موردنظر پیدا نشد.", 404)
                _, _, day_number, execution_status, old_status, old_rating = item
                if execution_status != "in_progress":
                    return api_error("فقط سفر در حال اجرا قابل ویرایش است.", 409)
                if rating is not ... and old_status == "skipped" and status != "pending":
                     return api_error("برای فعالیت صرف‌نظرشده امکان ثبت امتیاز وجود ندارد.", 409)
                updates, params = [], []
                
                if status is not None:
                    updates.append("status = %s")
                    params.append(status)
                
                if status == "skipped":
                    updates.append("rating = NULL")

                    cursor.execute(
                      "DELETE FROM memories WHERE execution_item_id = %s",
                     [item_id],
                    )

                elif rating is not ...:
                    updates.append("rating = %s")
                    params.append(rating)

                updates.append("updated_at = CURRENT_TIMESTAMP")
                params.extend([item_id])
                cursor.execute(
                    f"UPDATE daily_execution_items SET {', '.join(updates)} WHERE execution_item_id = %s",
                    params,
                )
        return api_success("فعالیت با موفقیت به‌روزرسانی شد.")
    except Exception:
        return api_error("هنگام به‌روزرسانی فعالیت خطایی رخ داد.", 500)
