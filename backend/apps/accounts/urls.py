from django.urls import path
from . import views

urlpatterns = [
    path("register/", views.register, name="register"),
    path("login/", views.login , name="login"),
    path("profile/", views.get_profile , name="login"),
    path("profile/update/", views.update_profile, name="update_profile"),
    path(
    "profile/upload-image/",
    views.upload_profile_image,
    name="upload_profile_image"),
    path("logout/", views.logout, name="logout"),
]
