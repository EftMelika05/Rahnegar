
import uuid
import logging

from PIL import Image, UnidentifiedImageError

from django.core.files.storage import default_storage
from django.db import connection, transaction
from django.http import JsonResponse
from django.views.decorators.http import require_POST


logger = logging.getLogger(__name__)


@require_POST
def upload_profile_image(request):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse(
            {"success": False, "message": "ابتدا وارد حساب کاربری شوید."},
            status=401
        )

    # 2. دریافت تصویر
    image = request.FILES.get("profile_image")

    if not image:
        return JsonResponse(
            {"success": False, "message": "لطفاً یک تصویر انتخاب کنید."},
            status=400
        )

    # 3. بررسی حجم تصویر (حداکثر 5 مگابایت)
    if image.size > 5 * 1024 * 1024:
        return JsonResponse(
            {"success": False, "message": "حجم تصویر نباید بیشتر از ۵ مگابایت باشد."},
            status=400
        )

    # 4. بررسی فرمت و اعتبار واقعی تصویر
    try:
        with Image.open(image) as img:

            image_format = img.format

            if image_format not in ["JPEG", "PNG", "WEBP"]:
                return JsonResponse(
                    {"success": False, "message": "فقط تصاویر JPG، PNG و WEBP مجاز هستند."},
                    status=400
                )

            if (
                img.width > 6000
                or img.height > 6000
                or img.width * img.height > 25_000_000
            ):
                return JsonResponse(
                    {"success": False, "message": "ابعاد تصویر بیش از حد بزرگ است."},
                    status=400
                )

            img.verify()

    except (
        UnidentifiedImageError,
        OSError,
        Image.DecompressionBombError
    ):
        return JsonResponse(
            {"success": False, "message": "فایل انتخاب‌شده یک تصویر معتبر نیست."},
            status=400
        )

    # 5. تعیین پسوند فایل بر اساس فرمت واقعی تصویر
    extensions = {
        "JPEG": "jpg",
        "PNG": "png",
        "WEBP": "webp"
    }

    extension = extensions[image_format]

    # 6. ذخیره تصویر جدید
    file_path = f"profiles/{uuid.uuid4().hex}.{extension}"

    image.seek(0)

    try:
        saved_path = default_storage.save(file_path, image)

    except Exception:
        logger.exception("Failed to save profile image.")

        return JsonResponse(
            {"success": False, "message": "ذخیره تصویر با مشکل مواجه شد."},
            status=500
        )

    try:
        # 7. به‌روزرسانی آدرس تصویر در دیتابیس
        with transaction.atomic():
            with connection.cursor() as cursor:

                # دریافت آدرس تصویر قبلی
                cursor.execute(
                    """
                    SELECT profile_image_url
                    FROM users
                    WHERE user_id = %s AND is_active = TRUE
                    """,
                    [user_id]
                )

                user = cursor.fetchone()

                if not user:
                    return JsonResponse(
                        {"success": False, "message": "کاربر موردنظر پیدا نشد."},
                        status=404
                    )

                old_image_path = user[0]

                # ثبت آدرس تصویر جدید
                cursor.execute(
                    """
                    UPDATE users
                    SET profile_image_url = %s,
                        updated_at = CURRENT_TIMESTAMP
                    WHERE user_id = %s AND is_active = TRUE
                    """,
                    [saved_path, user_id]
                )

    except Exception:
        logger.exception("Failed to update profile image in database.")

        # حذف تصویر جدید در صورت شکست عملیات دیتابیس
        try:
            default_storage.delete(saved_path)
        except Exception:
            logger.exception(
                "Failed to delete uploaded image after database error."
            )

        return JsonResponse(
            {"success": False, "message": "به‌روزرسانی تصویر پروفایل انجام نشد."},
            status=500
        )

    # 8. حذف تصویر جدید در صورت پیدا نشدن کاربر
    if not user:
        try:
            default_storage.delete(saved_path)
        except Exception:
            logger.exception("Failed to delete uploaded image.")

        return JsonResponse(
            {"success": False, "message": "کاربر موردنظر پیدا نشد."},
            status=404
        )

    # 9. حذف تصویر قبلی بعد از موفقیت ثبت تصویر جدید
    if old_image_path and old_image_path != saved_path:
        try:
            default_storage.delete(old_image_path)
        except Exception:
            logger.exception("Failed to delete old profile image.")

    # 10. ساخت آدرس تصویر
    image_url = request.build_absolute_uri(
        default_storage.url(saved_path)
    )

    # 11. پاسخ موفقیت‌آمیز
    return JsonResponse(
        {
            "success": True,
            "message": "تصویر پروفایل با موفقیت تغییر کرد.",
            "profile_image_url": image_url
        },
        status=200
    )
