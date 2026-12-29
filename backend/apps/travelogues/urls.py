from django.urls import path
from . import views

urlpatterns = [
    path("", views.travelogues, name="travelogues"),
    path("mine/", views.my_travelogues, name="my-travelogues"),
    path("<slug:slug>/", views.travelogue_detail, name="travelogue-detail"),
    path("<slug:slug>/comments/", views.travelogue_comments, name="travelogue-comments"),
    path("<slug:slug>/comments/<int:comment_id>/", views.travelogue_comment, name="travelogue-comment"),
    path("<slug:slug>/like/", views.travelogue_like, name="travelogue-like"),
]
