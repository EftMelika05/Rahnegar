import json
from datetime import date, datetime, time
from decimal import Decimal, InvalidOperation

from django.db import connection
from django.http import JsonResponse


def api_error(message, status=400, **extra):
    payload = {"success": False, "message": message}
    payload.update(extra)
    return JsonResponse(payload, status=status)


def api_success(message=None, status=200, **extra):
    payload = {"success": True}
    if message:
        payload["message"] = message
    payload.update(extra)
    return JsonResponse(payload, status=status)


def authenticated_user_id(request):
    user_id = request.session.get("user_id")
    if not user_id:
        return None
    try:
        user_id = int(user_id)
        return user_id if user_id > 0 else None
    except (TypeError, ValueError):
        return None


def parse_json_body(request):
    try:
        data = json.loads(request.body or b"{}")
    except (json.JSONDecodeError, UnicodeDecodeError, TypeError):
        raise ValueError("ساختار JSON ارسالی معتبر نیست.")
    if not isinstance(data, dict):
        raise ValueError("بدنه درخواست باید یک شیء JSON باشد.")
    return data


def positive_int(value, field_name="شناسه"):
    if isinstance(value, bool):
        raise ValueError(f"{field_name} معتبر نیست.")
    try:
        parsed = int(value)
    except (TypeError, ValueError):
        raise ValueError(f"{field_name} معتبر نیست.")
    if parsed <= 0:
        raise ValueError(f"{field_name} معتبر نیست.")
    return parsed


def parse_iso_date(value, field_name="تاریخ"):
    if not isinstance(value, str):
        raise ValueError(f"{field_name} معتبر نیست.")
    try:
        return date.fromisoformat(value)
    except ValueError:
        raise ValueError(f"{field_name} معتبر نیست.")


def parse_time_value(value, field_name="ساعت"):
    if value is None or value == "":
        return None
    if isinstance(value, time):
        return value
    if not isinstance(value, str):
        raise ValueError(f"{field_name} معتبر نیست.")
    try:
        return time.fromisoformat(value)
    except ValueError:
        raise ValueError(f"{field_name} معتبر نیست.")


def json_date(value):
    return value.isoformat() if value else None


def json_time(value):
    return value.strftime("%H:%M") if value else None


def decimal_amount(value):
    try:
        amount = Decimal(str(value))
    except (InvalidOperation, TypeError, ValueError):
        raise ValueError("مبلغ هزینه معتبر نیست.")
    if not amount.is_finite() or amount <= 0:
        raise ValueError("مبلغ هزینه باید بزرگ‌تر از صفر باشد.")
    if amount > Decimal("999999999999.99"):
        raise ValueError("مبلغ هزینه بیش از حد مجاز است.")
    return amount


def get_owned_execution(cursor, execution_id, user_id, lock=False):
    sql = """
        SELECT execution_id, user_id, plan_card_id, plan_title_snapshot,
               total_days, start_date, end_date, current_day, status,
               created_at, updated_at
        FROM plan_executions
        WHERE execution_id = %s AND user_id = %s
    """
    if lock:
        sql += " FOR UPDATE"
    cursor.execute(sql, [execution_id, user_id])
    return cursor.fetchone()


def get_owned_item(cursor, execution_id, item_id, user_id, lock=False):
    sql = """
        SELECT dei.execution_item_id, dei.execution_day_id, ed.day_number,
               pe.status, dei.status, dei.rating
        FROM daily_execution_items dei
        JOIN execution_days ed ON ed.execution_day_id = dei.execution_day_id
        JOIN plan_executions pe ON pe.execution_id = ed.execution_id
        WHERE pe.execution_id = %s
          AND pe.user_id = %s
          AND dei.execution_item_id = %s
    """
    if lock:
        sql += " FOR UPDATE OF dei"
    cursor.execute(sql, [execution_id, user_id, item_id])
    return cursor.fetchone()


def execution_payload(row):
    return {
        "id": str(row[0]),
        "userId": str(row[1]),
        "planCardId": str(row[2]),
        "title": row[3],
        "totalDays": row[4],
        "startDate": json_date(row[5]),
        "endDate": json_date(row[6]),
        "currentDay": row[7],
        "status": row[8],
        "createdAt": row[9].isoformat() if row[9] else None,
        "updatedAt": row[10].isoformat() if row[10] else None,
    }
