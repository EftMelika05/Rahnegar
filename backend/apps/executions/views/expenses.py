from django.db import connection, transaction
from django.http import JsonResponse
from django.views.decorators.http import require_GET, require_http_methods, require_POST

from .common import (
    authenticated_user_id, parse_json_body, positive_int, decimal_amount,
    api_error, api_success, get_owned_execution,
)


def _owned_day(cursor, execution_id, day_id, user_id, lock=False):
    sql = """
        SELECT ed.execution_day_id, ed.day_number, pe.status, pe.current_day
        FROM execution_days ed
        JOIN plan_executions pe ON pe.execution_id = ed.execution_id
        WHERE ed.execution_id = %s AND ed.execution_day_id = %s AND pe.user_id = %s
    """
    if lock:
        sql += " FOR UPDATE OF ed"
    cursor.execute(sql, [execution_id, day_id, user_id])
    return cursor.fetchone()


def _expense_row(row):
    return {
        "id": str(row[0]), "dayId": str(row[1]), "dayNumber": row[2],
        "executionItemId": str(row[3]) if row[3] else None,
        "categoryId": str(row[4]), "category": row[5], "title": row[6],
        "amount": str(row[7]), "createdAt": row[8].isoformat() if row[8] else None,
        "updatedAt": row[9].isoformat() if row[9] else None,
    }


@require_GET
def list_expense_categories(request, execution_id=None):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای دریافت دسته‌بندی‌ها ابتدا وارد حساب کاربری شوید.", 401)
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT expense_category_id, title
            FROM expense_categories
            ORDER BY title
        """)
        rows = cursor.fetchall()
    return JsonResponse({"success": True, "categories": [
        {"id": str(r[0]), "title": r[1]} for r in rows
    ]})


@require_GET
def list_expenses(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای مشاهده هزینه‌ها ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
    except ValueError as exc:
        return api_error(str(exc))
    day_id = request.GET.get("day_id")
    params = [execution_id, user_id]
    extra = ""
    if day_id:
        try:
            day_id = positive_int(day_id, "شناسه روز")
        except ValueError as exc:
            return api_error(str(exc))
        extra = " AND e.execution_day_id = %s"
        params.append(day_id)
    with connection.cursor() as cursor:
        if not get_owned_execution(cursor, execution_id, user_id):
            return api_error("اجرای سفر پیدا نشد.", 404)
        cursor.execute(f"""
            SELECT e.expense_id, e.execution_day_id, ed.day_number,
                   e.execution_item_id, e.expense_category_id, ec.title,
                   e.title, e.amount, e.created_at, e.updated_at
            FROM expenses e
            JOIN execution_days ed ON ed.execution_day_id = e.execution_day_id
            JOIN expense_categories ec ON ec.expense_category_id = e.expense_category_id
            WHERE ed.execution_id = %s AND EXISTS (
                SELECT 1 FROM plan_executions pe
                WHERE pe.execution_id = ed.execution_id AND pe.user_id = %s
            ) {extra}
            ORDER BY ed.day_number, e.created_at DESC, e.expense_id DESC
        """, params)
        rows = cursor.fetchall()
        cursor.execute("""
            SELECT COALESCE(SUM(e.amount), 0)
            FROM expenses e JOIN execution_days ed ON ed.execution_day_id = e.execution_day_id
            WHERE ed.execution_id = %s
        """, [execution_id])
        total = cursor.fetchone()[0]
    return JsonResponse({
        "success": True, "expenses": [_expense_row(r) for r in rows],
        "totalAmount": str(total),
    })


@require_POST
def create_expense(request, execution_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ثبت هزینه ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        data = parse_json_body(request)
        day_id = positive_int(data.get("day_id", data.get("dayId")), "شناسه روز")
        category_id = positive_int(data.get("category_id", data.get("categoryId")), "دسته‌بندی")
        amount = decimal_amount(data.get("amount"))
        title = data.get("title", data.get("description"))
        item_id = data.get("execution_item_id", data.get("executionItemId"))
        item_id = positive_int(item_id, "شناسه فعالیت") if item_id not in (None, "") else None
        if not isinstance(title, str) or not title.strip() or len(title.strip()) > 200:
            raise ValueError("عنوان یا شرح هزینه معتبر نیست.")
    except ValueError as exc:
        return api_error(str(exc))

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                day = _owned_day(cursor, execution_id, day_id, user_id, lock=True)
                if not day:
                    return api_error("روز سفر پیدا نشد.", 404)
                _, day_number, status, current_day = day
                if status != "in_progress":
                    return api_error("فقط سفر در حال اجرا امکان ثبت هزینه دارد.", 409)
                if day_number > current_day:
                    return api_error("برای روزهای آینده نمی‌توان هزینه ثبت کرد.", 409)
                if item_id:
                    cursor.execute("""
                        SELECT 1
                        FROM daily_execution_items dei
                        JOIN execution_days ed ON ed.execution_day_id = dei.execution_day_id
                        WHERE dei.execution_item_id = %s
                          AND ed.execution_day_id = %s
                    """, [item_id, day_id])
                    if not cursor.fetchone():
                        return api_error("فعالیت انتخاب‌شده متعلق به این روز نیست.", 400)
                cursor.execute("SELECT 1 FROM expense_categories WHERE expense_category_id = %s", [category_id])
                if not cursor.fetchone():
                    return api_error("دسته‌بندی هزینه پیدا نشد.", 400)
                cursor.execute("""
                    INSERT INTO expenses (
                        execution_day_id, execution_item_id, expense_category_id, title, amount
                    )
                    VALUES (%s, %s, %s, %s, %s)
                    RETURNING expense_id, created_at, updated_at
                """, [day_id, item_id, category_id, title.strip(), amount])
                row = cursor.fetchone()
                cursor.execute("""
                    SELECT ec.title FROM expense_categories ec WHERE ec.expense_category_id = %s
                """, [category_id])
                category_title = cursor.fetchone()[0]
        return api_success(
            "هزینه ثبت شد.", status=201,
            expense={
                "id": str(row[0]), "dayId": str(day_id), "dayNumber": day_number,
                "executionItemId": str(item_id) if item_id else None,
                "categoryId": str(category_id), "category": category_title,
                "title": title.strip(), "amount": str(amount),
                "createdAt": row[1].isoformat(), "updatedAt": row[2].isoformat(),
            },
        )
    except Exception:
        return api_error("هنگام ثبت هزینه خطایی رخ داد.", 500)


@require_http_methods(["PATCH"])
def update_expense(request, execution_id, expense_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ویرایش هزینه ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        expense_id = positive_int(expense_id, "شناسه هزینه")
        data = parse_json_body(request)
    except ValueError as exc:
        return api_error(str(exc))

    allowed = {"title", "description", "amount", "category_id", "categoryId", "execution_item_id", "executionItemId"}
    if not any(key in data for key in allowed):
        return api_error("هیچ فیلد قابل ویرایشی ارسال نشده است.")

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                cursor.execute("""
                    SELECT e.expense_id, e.execution_day_id, e.execution_item_id,
                           e.expense_category_id, e.title, e.amount,
                           ed.day_number, pe.status, pe.current_day
                    FROM expenses e
                    JOIN execution_days ed ON ed.execution_day_id = e.execution_day_id
                    JOIN plan_executions pe ON pe.execution_id = ed.execution_id
                    WHERE pe.execution_id = %s AND pe.user_id = %s AND e.expense_id = %s
                    FOR UPDATE OF e
                """, [execution_id, user_id, expense_id])
                row = cursor.fetchone()
                if not row:
                    return api_error("هزینه پیدا نشد.", 404)
                _, day_id, old_item, old_category, old_title, old_amount, day_number, status, current_day = row
                if status != "in_progress":
                    return api_error("فقط هزینه‌های سفر در حال اجرا قابل ویرایش هستند.", 409)
                if day_number > current_day:
                    return api_error("هزینه روزهای آینده قابل ویرایش نیست.", 409)

                title = data.get("title", data.get("description", old_title))
                if not isinstance(title, str) or not title.strip() or len(title.strip()) > 200:
                    raise ValueError("عنوان یا شرح هزینه معتبر نیست.")
                amount = decimal_amount(data["amount"]) if "amount" in data else old_amount
                category = data.get("category_id", data.get("categoryId", old_category))
                category = positive_int(category, "دسته‌بندی")
                item = data.get("execution_item_id", data.get("executionItemId", old_item))
                item = positive_int(item, "شناسه فعالیت") if item not in (None, "") else None

                cursor.execute("SELECT 1 FROM expense_categories WHERE expense_category_id = %s", [category])
                if not cursor.fetchone():
                    raise ValueError("دسته‌بندی هزینه پیدا نشد.")
                if item:
                    cursor.execute("""
                        SELECT 1 FROM daily_execution_items
                        WHERE execution_item_id = %s AND execution_day_id = %s
                    """, [item, day_id])
                    if not cursor.fetchone():
                        raise ValueError("فعالیت انتخاب‌شده متعلق به روز این هزینه نیست.")
                cursor.execute("""
                    UPDATE expenses
                    SET title = %s, amount = %s, expense_category_id = %s,
                        execution_item_id = %s, updated_at = CURRENT_TIMESTAMP
                    WHERE expense_id = %s
                """, [title.strip(), amount, category, item, expense_id])
        return api_success("هزینه ویرایش شد.")
    except ValueError as exc:
        return api_error(str(exc))
    except Exception:
        return api_error("هنگام ویرایش هزینه خطایی رخ داد.", 500)


@require_http_methods(["DELETE"])
def delete_expense(request, execution_id, expense_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای حذف هزینه ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        expense_id = positive_int(expense_id, "شناسه هزینه")
    except ValueError as exc:
        return api_error(str(exc))
    with connection.cursor() as cursor:
        cursor.execute("""
            SELECT pe.status, ed.day_number, pe.current_day
            FROM expenses e
            JOIN execution_days ed ON ed.execution_day_id = e.execution_day_id
            JOIN plan_executions pe ON pe.execution_id = ed.execution_id
            WHERE pe.execution_id = %s AND pe.user_id = %s AND e.expense_id = %s
        """, [execution_id, user_id, expense_id])
        row = cursor.fetchone()
        if not row:
            return api_error("هزینه پیدا نشد.", 404)
        if row[0] != "in_progress" or row[1] > row[2]:
            return api_error("این هزینه در وضعیت فعلی قابل حذف نیست.", 409)
        cursor.execute("DELETE FROM expenses WHERE expense_id = %s", [expense_id])
    return api_success("هزینه حذف شد.")
