
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.db import connection
from django.core.files.storage import default_storage


@require_GET
def get_profile(request):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse(
            {
                "success": False,
                "message": "ابتدا وارد حساب کاربری شوید."
            },
            status=401
        )

    # 2. دریافت اطلاعات پروفایل
    with connection.cursor() as cursor:
        cursor.execute(
            """
            SELECT
                user_id,
                username,
                first_name,
                last_name,
                email,
                mobile,
                biography,
                profile_image_url,
                joined_at
            FROM users
            WHERE user_id = %s AND is_active = TRUE
            """,
            [user_id]
        )

        user = cursor.fetchone()

    # 3. بررسی وجود و فعال بودن کاربر
    if not user:
        request.session.flush()

        return JsonResponse(
            {
                "success": False,
                "message": "کاربر موردنظر پیدا نشد یا حساب کاربری غیرفعال است."
            },
            status=404
        )

    profile_image_url = user[7]

    if profile_image_url:
        profile_image_url = request.build_absolute_uri(
            default_storage.url(profile_image_url)
    )

    # 4. برگرداندن اطلاعات پروفایل
    return JsonResponse(
        {
            "success": True,
            "user": {
                "user_id": user[0],
                "username": user[1],
                "first_name": user[2],
                "last_name": user[3],
                "email": user[4],
                "mobile": user[5],
                "biography": user[6],
                "profile_image_url": profile_image_url,
                "joined_at": user[8]
            }
        },
        status=200
    )
