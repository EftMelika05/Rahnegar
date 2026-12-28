from django.http import JsonResponse
from django.views.decorators.http import require_POST


@require_POST
def logout(request):
    request.session.flush()

    return JsonResponse({
        "success": True,
        "message": "با موفقیت از حساب کاربری خارج شدید."
    }, status=200)
