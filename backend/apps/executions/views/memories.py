from django.db import connection, transaction
from django.views.decorators.http import require_http_methods

from .common import (
    authenticated_user_id, parse_json_body, positive_int, api_error, api_success,
    get_owned_item,
)
import uuid

from django.conf import settings
from django.core.files.storage import default_storage
from django.views.decorators.http import require_POST
from PIL import Image


@require_http_methods(["PUT", "POST"])
def upsert_memory(request, execution_id, item_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای ثبت خاطره ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        item_id = positive_int(item_id, "شناسه فعالیت")
        data = parse_json_body(request)
    except ValueError as exc:
        return api_error(str(exc))

    memory_text = data.get("text", data.get("memory_text"))
    media_url = data.get("media_url", data.get("mediaUrl"))
    if memory_text is not None and not isinstance(memory_text, str):
        return api_error("متن خاطره معتبر نیست.")
    if media_url is not None and not isinstance(media_url, str):
        return api_error("آدرس تصویر خاطره معتبر نیست.")
    memory_text = memory_text.strip() if memory_text else None
    media_url = media_url.strip() if media_url else None
    if memory_text and len(memory_text) > 20000:
        return api_error("متن خاطره بیش از حد طولانی است.")
    if media_url and len(media_url) > 1000:
        return api_error("آدرس تصویر بیش از حد طولانی است.")
    if not memory_text and not media_url:
        return api_error("برای ثبت خاطره، متن یا تصویر وارد کنید.")

    try:
        with transaction.atomic():
            with connection.cursor() as cursor:
                item = get_owned_item(cursor, execution_id, item_id, user_id, lock=True)
                if not item:
                    return api_error("فعالیت موردنظر پیدا نشد.", 404)
                _, _, day_number, execution_status  ,  item_status, _ = item

                if item_status == "skipped":
                     return api_error("برای فعالیت صرف‌نظرشده امکان ثبت خاطره وجود ندارد.", 409)
                
                if execution_status != "in_progress":
                    return api_error("فقط سفر در حال اجرا قابل ویرایش است.", 409)
                cursor.execute("""
                    INSERT INTO memories (execution_item_id, memory_text, media_url)
                    VALUES (%s, %s, %s)
                    ON CONFLICT (execution_item_id)
                    DO UPDATE SET memory_text = EXCLUDED.memory_text,
                                  media_url = EXCLUDED.media_url,
                                  updated_at = CURRENT_TIMESTAMP
                    RETURNING memory_id, created_at, updated_at
                """, [item_id, memory_text, media_url])
                row = cursor.fetchone()
        return api_success(
            "خاطره ذخیره شد.",
            memory={
                "id": str(row[0]), "executionItemId": str(item_id),
                "text": memory_text, "mediaUrl": media_url,
                "createdAt": row[1].isoformat(), "updatedAt": row[2].isoformat(),
            },
        )
    except Exception:
        return api_error("هنگام ذخیره خاطره خطایی رخ داد.", 500)

@require_POST
def upload_memory_image(request, execution_id, item_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای آپلود تصویر ابتدا وارد حساب کاربری شوید.", 401)

    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        item_id = positive_int(item_id, "شناسه فعالیت")
    except ValueError as exc:
        return api_error(str(exc))

    uploaded_file = request.FILES.get("image")

    if not uploaded_file:
        return api_error("تصویری برای آپلود انتخاب نشده است.")

    if uploaded_file.size > 5 * 1024 * 1024:
        return api_error("حجم تصویر نباید بیشتر از ۵ مگابایت باشد.")

    try:
        image = Image.open(uploaded_file)
        image.verify()

        image_format = image.format
        extensions = {
            "JPEG": ".jpg",
            "PNG": ".png",
            "WEBP": ".webp",
        }

        extension = extensions.get(image_format)

        if not extension:
            return api_error("فرمت تصویر باید JPG، PNG یا WEBP باشد.")

        uploaded_file.seek(0)

    except Exception:
        return api_error("فایل انتخاب‌شده تصویر معتبر نیست.")

    with connection.cursor() as cursor:
        item = get_owned_item(cursor, execution_id, item_id, user_id)

        if not item:
            return api_error("فعالیت موردنظر پیدا نشد.", 404)

        if item[3] != "in_progress":
            return api_error("فقط سفر در حال اجرا قابل ویرایش است.", 409)

    filename = f"memories/{execution_id}/{uuid.uuid4().hex}{extension}"

    saved_path = default_storage.save(filename, uploaded_file)
    media_url = request.build_absolute_uri(
        settings.MEDIA_URL + saved_path
    )

    return api_success(
        "تصویر با موفقیت آپلود شد.",
        mediaUrl=media_url,
    )

@require_http_methods(["DELETE"])
def delete_memory(request, execution_id, item_id):
    user_id = authenticated_user_id(request)
    if not user_id:
        return api_error("برای حذف خاطره ابتدا وارد حساب کاربری شوید.", 401)
    try:
        execution_id = positive_int(execution_id, "شناسه اجرا")
        item_id = positive_int(item_id, "شناسه فعالیت")
    except ValueError as exc:
        return api_error(str(exc))
    with connection.cursor() as cursor:
        item = get_owned_item(cursor, execution_id, item_id, user_id)
        if not item:
            return api_error("فعالیت موردنظر پیدا نشد.", 404)
        if item[3] != "in_progress":
            return api_error("فقط سفر در حال اجرا قابل ویرایش است.", 409)
        if item[4] == "skipped":
            return api_error("برای فعالیت صرف‌نظرشده امکان آپلود تصویر وجود ندارد.", 409)
        cursor.execute("DELETE FROM memories WHERE execution_item_id = %s", [item_id])
    return api_success("خاطره حذف شد.")
