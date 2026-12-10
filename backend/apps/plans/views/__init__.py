from .plan_builder import generate_plan
from .planer_save import save_plan
from  .plan_list import get_user_plans
from .plan_detail import get_plan_detail
from .plan_updater import update_plan
from .plan_deleter import delete_plan
from .public_plan_list import get_public_plans
from django.views.decorators.csrf import ensure_csrf_cookie
from django.middleware.csrf import get_token
from django.http import JsonResponse

@ensure_csrf_cookie
def csrf_token(request):
    return JsonResponse({
        "csrfToken": get_token(request)
    })