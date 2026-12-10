from .register import register
from .login import login
from .get_profile import get_profile
from .update_profile import update_profile
from .upload_profile_image import upload_profile_image
from .logout import logout
from django.views.decorators.csrf import ensure_csrf_cookie
from django.middleware.csrf import get_token
from django.http import JsonResponse

@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({
        "csrfToken": get_token(request)
    })