from django.urls import path
from . import views

urlpatterns = [
    path("", views.saved_list, name="saved-list"),
    path("<str:kind>/<slug:item>/", views.saved_item, name="saved-item"),
]
