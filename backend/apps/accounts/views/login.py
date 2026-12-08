
import json

from django.http import JsonResponse
from django.views.decorators.http import require_POST
from django.db import connection
from django.contrib.auth.hashers import check_password
from django.core.files.storage import default_storage


@require_POST
def login(request):

    # 1. دریافت اطلاعات از فرانت‌اند
    try:
        data = json.loads(request.body)
    except (json.JSONDecodeError, UnicodeDecodeError):
        return JsonResponse(
            {"success": False, "message": "فرمت اطلاعات نامعتبر است."},
            status=400
        )

    identifier = data.get("identifier", "").strip()
    password = data.get("password", "")

    # 2. بررسی خالی نبودن فیلدها
    if not identifier or not password:
        return JsonResponse(
            {
                "success": False,
                "message": "ایمیل یا شماره موبایل و رمز عبور الزامی هستند."
            },
            status=400
        )

    # 3. جست‌وجوی کاربر
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT user_id, username, first_name, last_name,
                   email, mobile, password_hash, is_active,
                   joined_at, biography, profile_image_url
            FROM users
            WHERE (
                email IS NOT NULL
                AND LOWER(email) = LOWER(%s)
            )
            OR (
                mobile IS NOT NULL
                AND mobile = %s
            )
            """,
            [identifier, identifier]
        )

        user = cursor.fetchone()

    # 4. بررسی صحت اطلاعات ورود
    if not user or not check_password(password, user[6]):
        return JsonResponse(
            {
                "success": False,
                "message": "ایمیل/شماره موبایل یا رمز عبور اشتباه است."
            },
            status=401
        )

    # 5. بررسی فعال بودن حساب
    if not user[7]:
        return JsonResponse(
            {"success": False, "message": "حساب کاربری شما غیرفعال است."},
            status=403
        )

    # 6. ایجاد نشست کاربر
    request.session.cycle_key()
    request.session["user_id"] = user[0]

    # 7. تبدیل مسیر عکس به آدرس قابل استفاده در فرانت‌اند
    profile_image_url = (
        request.build_absolute_uri(default_storage.url(user[10]))
        if user[10] else None
    )

    # 8. پاسخ موفقیت‌آمیز
    return JsonResponse(
        {
            "success": True,
            "message": "ورود با موفقیت انجام شد.",
            "user": {
                "user_id": user[0],
                "username": user[1],
                "first_name": user[2],
                "last_name": user[3],
                "email": user[4],
                "mobile": user[5],
                "joined_at": user[8].isoformat() if user[8] else None,
                "biography": user[9] or "",
                "profile_image_url": profile_image_url,
            }
        },
        status=200
    )
