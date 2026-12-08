
import json

from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.db import connection, IntegrityError, transaction


@require_POST
def update_profile(request):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse(
            {"success": False, "message": "ابتدا وارد حساب کاربری شوید."},
            status=401
        )

    # 2. دریافت اطلاعات از فرانت‌اند
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"success": False, "message": "فرمت اطلاعات نامعتبر است."},
            status=400
        )

    username = data.get("username", "").strip()
    first_name = data.get("first_name", "").strip()
    last_name = data.get("last_name", "").strip()
    biography = data.get("biography", "").strip() or None

    # 3. اعتبارسنجی اطلاعات
    if not all([username, first_name, last_name]):
        return JsonResponse(
            {
                "success": False,
                "message": "نام کاربری، نام و نام خانوادگی الزامی هستند."
            },
            status=400
        )

    if len(username) < 3 or len(username) > 50:
        return JsonResponse(
            {"success": False, "message": "نام کاربری باید بین ۳ تا ۵۰ کاراکتر باشد."},
            status=400
        )

    if len(first_name) > 75 or len(last_name) > 75:
        return JsonResponse(
            {"success": False, "message": "نام یا نام خانوادگی بیش از حد طولانی است."},
            status=400
        )

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:

                # 4. بررسی تکراری نبودن نام کاربری
                cursor.execute(
                    """
                    SELECT user_id
                    FROM users
                    WHERE LOWER(username) = LOWER(%s)
                      AND user_id != %s
                    """,
                    [username, user_id]
                )

                if cursor.fetchone():
                    return JsonResponse(
                        {
                            "success": False,
                            "message": "این نام کاربری قبلاً استفاده شده است."
                        },
                        status=409
                    )

                # 5. به‌روزرسانی اطلاعات کاربر
                cursor.execute(
                    """
                    UPDATE users
                    SET username = %s,
                        first_name = %s,
                        last_name = %s,
                        biography = %s,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = %s
                      AND is_active = TRUE
                    RETURNING user_id
                    """,
                    [
                        username,
                        first_name,
                        last_name,
                        biography,
                        user_id
                    ]
                )

                updated_user = cursor.fetchone()

                if not updated_user:
                    request.session.flush()

                    return JsonResponse(
                        {
                            "success": False,
                            "message": "کاربر موردنظر پیدا نشد یا حساب کاربری غیرفعال است."
                        },
                        status=404
                    )

        # 6. پاسخ موفقیت‌آمیز
        return JsonResponse(
            {
                "success": True,
                "message": "اطلاعات پروفایل با موفقیت ویرایش شد."
            },
            status=200
        )

    except IntegrityError:
        return JsonResponse(
            {
                "success": False,
                "message": "اطلاعات واردشده تکراری یا نامعتبر است."
            },
            status=409
        )
