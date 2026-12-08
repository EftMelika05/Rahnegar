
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

    username = (data.get("username") or "").strip()
    first_name = (data.get("first_name") or "").strip()
    last_name = (data.get("last_name") or "").strip()
    email = (data.get("email") or "").strip().lower() or None
    mobile = (data.get("mobile") or "").strip() or None
    biography = (data.get("biography") or "").strip() or None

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

    if email and len(email) > 254:
        return JsonResponse(
            {"success": False, "message": "ایمیل بیش از حد طولانی است."},
            status=400
        )

    if mobile and (
        len(mobile) != 11 or
        not mobile.isdigit() or
        not mobile.startswith("09")
    ):
        return JsonResponse(
            {"success": False, "message": "شماره موبایل باید ۱۱ رقم و با ۰۹ شروع شود."},
            status=400
        )

    # 4. بررسی اینکه حداقل یکی از ایمیل یا موبایل وجود داشته باشد
    if not email and not mobile:
        return JsonResponse(
            {
                "success": False,
                "message": "حداقل یکی از ایمیل یا شماره موبایل باید وارد شود."
            },
            status=400
        )

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:

                # 5. بررسی تکراری نبودن اطلاعات
                cursor.execute(
                    """
                    SELECT user_id, username, email, mobile
                    FROM users
                    WHERE user_id != %s
                      AND (
                          LOWER(username) = LOWER(%s)
                          OR (
                              %s IS NOT NULL
                              AND LOWER(email) = LOWER(%s)
                          )
                          OR (
                              %s IS NOT NULL
                              AND mobile = %s
                          )
                      )
                    """,
                    [
                        user_id,
                        username,
                        email, email,
                        mobile, mobile
                    ]
                )

                existing_user = cursor.fetchone()

                if existing_user:
                    if existing_user[1].lower() == username.lower():
                        message = "این نام کاربری قبلاً استفاده شده است."

                    elif email and existing_user[2] and existing_user[2].lower() == email:
                        message = "این ایمیل قبلاً ثبت شده است."

                    else:
                        message = "این شماره موبایل قبلاً ثبت شده است."

                    return JsonResponse(
                        {"success": False, "message": message},
                        status=409
                    )

                # 6. به‌روزرسانی اطلاعات پروفایل
                cursor.execute(
                    """
                    UPDATE users
                    SET username = %s,
                        first_name = %s,
                        last_name = %s,
                        email = %s,
                        mobile = %s,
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
                        email,
                        mobile,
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

        # 7. پاسخ موفقیت‌آمیز
        return JsonResponse(
            {
                "success": True,
                "message": "اطلاعات پروفایل با موفقیت ویرایش شد."
            },
            status=200
        )

    except IntegrityError as e:

        print("DATABASE INTEGRITY ERROR:", e)
        return JsonResponse(
          {
              "success": False,
              "message": str(e)
          },
          status=409
        )
