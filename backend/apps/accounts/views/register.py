
import json
from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.db import connection, IntegrityError, transaction
from django.contrib.auth.hashers import make_password
from django.core.exceptions import ValidationError
from django.contrib.auth.password_validation import validate_password


@require_POST
def register(request):

    # 1. دریافت اطلاعات از فرانت‌اند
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

    email = (data.get("email") or "").strip().lower() or None
    mobile = (data.get("mobile") or "").strip() or None

    password = data.get("password", "")
    confirm_password = data.get("confirm_password", "")

    # 2. بررسی فیلدهای ضروری
    if not all([username, first_name, last_name, password, confirm_password]):
        return JsonResponse(
            {"success": False, "message": "لطفاً تمام فیلدهای ضروری را پر کنید."},
            status=400
        )

    # کاربر باید دقیقاً یکی از ایمیل یا موبایل را وارد کند
    if (email is None) == (mobile is None):
        return JsonResponse(
            {
                "success": False,
                "message": "باید دقیقاً یکی از ایمیل یا شماره موبایل را وارد کنید."
            },
            status=400
        )

    # 3. بررسی طول فیلدها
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
            {"success": False, "message": "طول ایمیل نامعتبر است."},
            status=400
        )

    if mobile and (len(mobile) != 11 or not mobile.isdigit()):
        return JsonResponse(
            {"success": False, "message": "شماره موبایل باید ۱۱ رقم و معتبر باشد."},
            status=400
        )

    # 4. بررسی یکسان بودن رمز عبور
    if password != confirm_password:
        return JsonResponse(
            {"success": False, "message": "رمز عبور و تکرار آن یکسان نیستند."},
            status=400
        )

    # 5. اعتبارسنجی رمز عبور
    try:
        validate_password(password)
    except ValidationError as error:
        return JsonResponse(
            {"success": False, "message": error.messages},
            status=400
        )


    try:
        with transaction.atomic():
            with connection.cursor() as cursor:

                # 6. بررسی تکراری نبودن نام کاربری، ایمیل و موبایل
                cursor.execute(
                    """
                    SELECT username, email, mobile
                    FROM users
                    WHERE LOWER(username) = LOWER(%s)
                       OR (%s IS NOT NULL AND LOWER(email) = LOWER(%s))
                       OR (%s IS NOT NULL AND mobile = %s)
                    """,
                    [
                        username,
                        email, email,
                        mobile, mobile
                    ]
                )

                existing_user = cursor.fetchone()

                if existing_user:
                    if existing_user[0].lower() == username.lower():
                        message = "این نام کاربری قبلاً ثبت شده است."
                    elif email and existing_user[1] and existing_user[1].lower() == email:
                        message = "این ایمیل قبلاً ثبت شده است."
                    else:
                        message = "این شماره موبایل قبلاً ثبت شده است."

                    return JsonResponse(
                        {"success": False, "message": message},
                        status=409
                    )

                # 7. هش کردن رمز عبور
                password_hash = make_password(password)

                # 8. ذخیره کاربر در دیتابیس
                cursor.execute(
                    """
                    INSERT INTO users
                    (username, first_name, last_name, email, mobile, password_hash)
                    VALUES (%s, %s, %s, %s, %s, %s)
                    RETURNING user_id, joined_at
                    """,
                    [
                        username,
                        first_name,
                        last_name,
                        email,
                        mobile,
                        password_hash,
                    ]
                )

                user_id, joined_at = cursor.fetchone()

        request.session.cycle_key()
        request.session["user_id"] = user_id

        # 9. پاسخ موفقیت‌آمیز
        return JsonResponse(
            {
                "success": True,
                "message": "ثبت‌نام با موفقیت انجام شد.",
                "user": {
                    "user_id": user_id,
                    "username": username,
                    "first_name": first_name,
                    "last_name": last_name,
                    "email": email,
                    "mobile": mobile,
                    "joined_at": joined_at.isoformat() if joined_at else None,
                }
            },
            status=201
        )

    except IntegrityError:
        return JsonResponse(
            {"success": False, "message": "اطلاعات تکراری یا نامعتبر است."},
            status=409
        )
