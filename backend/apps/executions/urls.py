from django.urls import path
from . import views


urlpatterns = [
    path("start/", views.start_execution, name="start"),
    path("active/", views.get_active_execution, name="active"),
    path("my/", views.get_my_executions, name="my"),
    path("<int:execution_id>/", views.get_execution_detail, name="detail"),
    path("<int:execution_id>/summary/", views.get_execution_summary, name="summary"),

    path("<int:execution_id>/items/<int:item_id>/", views.update_execution_item, name="item-update"),
    path("<int:execution_id>/memories/<int:item_id>/", views.upsert_memory, name="memory-upsert"),
    path("<int:execution_id>/memories/<int:item_id>/delete/", views.delete_memory, name="memory-delete"),

    path("expense-categories/", views.list_expense_categories, name="expense-categories"),
    path("<int:execution_id>/expenses/", views.list_expenses, name="expenses-list"),
    path("<int:execution_id>/expenses/create/", views.create_expense, name="expenses-create"),
    path("<int:execution_id>/expenses/<int:expense_id>/", views.update_expense, name="expenses-update"),
    path("<int:execution_id>/expenses/<int:expense_id>/delete/", views.delete_expense, name="expenses-delete"),

    path("<int:execution_id>/days/<int:day_id>/update/", views.update_future_execution_day, name="day-update"),
    path("<int:execution_id>/advance/", views.advance_execution_day, name="advance"),
    path("<int:execution_id>/complete/", views.complete_execution, name="complete"),
    path("<int:execution_id>/cancel/", views.cancel_execution, name="cancel"),
    path(
        "<int:execution_id>/memories/<int:item_id>/upload/",
        views.upload_memory_image,
        name="memory-upload",
    ),

]
