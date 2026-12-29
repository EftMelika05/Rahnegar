
from django.contrib import admin
from django.urls import path, include
from django.conf import settings
from django.conf.urls.static import static

urlpatterns = [
    path("admin/", admin.site.urls),
    path("api/", include("apps.places.urls")),
    path("api/travelogues/", include("apps.travelogues.urls")),
    path("api/saves/", include("apps.saves.urls")),
    path("api/accounts/" , include("apps.accounts.urls")),
    path("api/plans/" , include("apps.plans.urls")),
    path("api/executions/" , include("apps.executions.urls")),
]
if settings.DEBUG:
    urlpatterns += static(
        settings.MEDIA_URL,
        document_root=settings.MEDIA_ROOT
    )
