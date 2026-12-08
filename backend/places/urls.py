from django.urls import path
from . import views

urlpatterns = [
    path("provinces/", views.get_provinces),
    path("cities/", views.get_cities),
    path("categories/", views.get_categories),
    path("places/", views.get_places),
    path("places/by-slug/<slug:slug>/", views.get_place_detail_by_slug),
    path("places/<int:place_id>/", views.get_place_detail),
]
