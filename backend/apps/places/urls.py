from django.urls import path
from . import views

urlpatterns = [
    path("provinces/", views.get_provinces, name="api-provinces"),
    path("cities/", views.get_cities, name="api-cities"),
    path("categories/", views.get_categories, name="api-categories"),
    path("places/", views.get_places, name="api-places"),
    path(
        "places/by-slug/<slug:slug>/",
        views.get_place_detail_by_slug,
        name="api-place-detail-by-slug",
    ),
    path(
        "places/<int:place_id>/",
        views.get_place_detail,
        name="api-place-detail",
    ),
]
