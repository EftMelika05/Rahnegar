from .views.plan_visibility import set_plan_visibility
from django.urls import path
from . import views

urlpatterns = [
    path("generate/", views.generate_plan, name="generate_plan"),
    path("save/", views.save_plan, name="save_plan"),
    path("my-plans/", views.get_user_plans, name="get_user_plans"),
    path("<int:plan_id>/visibility/", set_plan_visibility, name="plan-visibility"),
    path("<int:plan_id>/", views.get_plan_detail, name="get_plan_detail"),
    path("<int:plan_id>/update/", views.update_plan, name="update_plan"),
    path("<int:plan_id>/delete/", views.delete_plan, name="delete_plan"),
    path("public/", views.get_public_plans, name="get_public_plans"),
]


