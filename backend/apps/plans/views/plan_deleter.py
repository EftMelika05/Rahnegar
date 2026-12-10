
from django.http import JsonResponse
from django.views.decorators.http import require_http_methods
from django.db import connection, transaction, IntegrityError


@require_http_methods(["DELETE"])
def delete_plan(request, plan_id):

    # 1. بررسی ورود کاربر
    user_id = request.session.get("user_id")

    if not user_id:
        return JsonResponse({
            "success": False,
            "message": "برای حذف برنامه ابتدا وارد حساب کاربری شوید."
        }, status=401)

    try:
        # 2. بررسی مالکیت و حذف برنامه
        with transaction.atomic():

            with connection.cursor() as cursor:

                cursor.execute("""
                    SELECT plan_card_id
                    FROM plan_cards
                    WHERE plan_card_id = %s
                      AND creator_user_id = %s
                    FOR UPDATE
                """, [plan_id, user_id])

                plan = cursor.fetchone()

                if not plan:
                    return JsonResponse({
                        "success": False,
                        "message": "برنامه موردنظر پیدا نشد یا اجازه حذف آن را ندارید."
                    }, status=404)

                # 3. بررسی وجود سابقه اجرای برنامه
                cursor.execute("""
                    SELECT EXISTS (
                        SELECT 1
                        FROM plan_executions
                        WHERE plan_card_id = %s
                    )
                """, [plan_id])

                has_execution = cursor.fetchone()[0]

                if has_execution:
                    return JsonResponse({
                        "success": False,
                        "message": "این برنامه قبلاً اجرا شده و امکان حذف آن وجود ندارد."
                    }, status=409)

                # 4. حذف برنامه
                cursor.execute("""
                    DELETE FROM plan_cards
                    WHERE plan_card_id = %s
                      AND creator_user_id = %s
                """, [plan_id, user_id])

        return JsonResponse({
            "success": True,
            "message": "برنامه با موفقیت حذف شد."
        })

    except IntegrityError:
        return JsonResponse({
            "success": False,
            "message": "به دلیل وجود اطلاعات وابسته، امکان حذف این برنامه وجود ندارد."
        }, status=409)

    except Exception:
        return JsonResponse({
            "success": False,
            "message": "هنگام حذف برنامه خطایی رخ داد."
        }, status=500)
