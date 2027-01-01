
from django.http import JsonResponse
from django.views.decorators.http import require_GET
from django.db import connection


BUDGET_REVERSE_MAP = {
    "economical": "اقتصادی",
    "normal": "معمولی",
    "luxury": "لوکس",
}


@require_GET
def get_plan_detail(request, plan_id):

    # 1. دریافت شناسه کاربر
    # ممکن است کاربر وارد حساب نشده باشد.
    user_id = request.session.get("user_id")

    # 2. بررسی معتبر بودن شناسه
    try:
        plan_id = int(plan_id)

        if plan_id <= 0:
            raise ValueError

    except (ValueError, TypeError):
        return JsonResponse({
            "success": False,
            "message": "شناسه برنامه معتبر نیست."
        }, status=400)

    with connection.cursor() as cursor:

        # 3. دریافت اطلاعات اصلی برنامه
        # کاربر فقط برنامه خودش یا برنامه عمومی منتشرشده را می‌بیند.
        cursor.execute(
            """
            SELECT
                pc.plan_card_id,
                pc.title,
                pc.description,
                pc.cover_image_url,
                pc.budget_level,
                tt.title,
                pc.day_count,
                pc.can_leave_city,
                pr.name,
                pc.status,
                pc.visibility,
                pc.is_featured,
                pc.start_date,
                pc.end_date,
                pc.created_at,
                pc.updated_at,
                pc.creator_user_id

            FROM plan_cards pc

            JOIN travel_types tt
                ON tt.travel_type_id = pc.travel_type_id

            JOIN provinces pr
                ON pr.province_id = pc.province_id

            WHERE pc.plan_card_id = %s
              AND (
                    pc.creator_user_id = %s
                    OR (
                        pc.visibility = 'public'
                        AND pc.status = 'published'
                    )
              )
            """,
            [plan_id, user_id]
        )

        row = cursor.fetchone()

        if not row:
            return JsonResponse({
                "success": False,
                "message": "برنامه موردنظر پیدا نشد."
            }, status=404)

        # 4. آماده‌سازی اطلاعات اصلی برنامه
        plan = {
            "id": str(row[0]),
            "title": row[1],
            "description": row[2],
            "image": row[3],
            "budget": BUDGET_REVERSE_MAP.get(row[4]),
            "type": row[5],
            "days": row[6],
            "outside": row[7],
            "city": row[8],
            "status": row[9],
            "visibility": row[10],
            "isOwner": user_id is not None and row[16] == user_id,
            "isFeatured": row[11],
            "start": row[12].isoformat() if row[12] else None,
            "end": row[13].isoformat() if row[13] else None,
            "createdAt": row[14].isoformat() if row[14] else None,
            "updatedAt": row[15].isoformat() if row[15] else None,
            "activities": [],
            "dayThemes": [],
            "wanted": [],
        }

        # 5. دریافت روزهای برنامه و تم‌های هر روز
        cursor.execute(
            """
            SELECT
                dp.daily_plan_id,
                dp.day_number,
                tc.name

            FROM daily_plans dp

            LEFT JOIN daily_plan_theme_categories dpt
                ON dpt.daily_plan_id = dp.daily_plan_id

            LEFT JOIN place_categories tc
                ON tc.category_id = dpt.category_id

            WHERE dp.plan_card_id = %s

            ORDER BY dp.day_number, tc.name
            """,
            [plan_id]
        )

        day_rows = cursor.fetchall()

        # آماده‌سازی آرایه تم‌های روزانه
        day_themes = {
            day: [] for day in range(1, plan["days"] + 1)
        }

        for daily_plan_id, day_number, theme_title in day_rows:

            if theme_title and day_number in day_themes:
                day_themes[day_number].append(theme_title)

        plan["dayThemes"] = [
            day_themes[day] if day_themes[day] else ["ترکیبی"]
            for day in range(1, plan["days"] + 1)
        ]

        # 6. دریافت فعالیت‌های تمام روزها
        cursor.execute(
            """
            SELECT
                da.activity_id,
                dp.day_number,
                da.title,
                da.start_time,
                da.end_time,
                da.duration_minutes,
                da.kind,
                da.distance_km,
                da.place_id,
                p.name AS place_name

            FROM daily_activities da

            JOIN daily_plans dp
                ON dp.daily_plan_id = da.daily_plan_id

            LEFT JOIN places p
                ON p.place_id = da.place_id

            WHERE dp.plan_card_id = %s

            ORDER BY dp.day_number, da.sort_order, da.activity_id
            """,
            [plan_id]
        )

        activity_rows = cursor.fetchall()

        for activity in activity_rows:

            (
                activity_id,
                day_number,
                title,
                start_time,
                end_time,
                duration,
                kind,
                distance,
                place_id,
                place_name,
            ) = activity

            plan["activities"].append({
                "id": str(activity_id),
                "day": day_number,
                "title": title,
                "time": start_time.strftime("%H:%M"),
                "endTime": (
                    end_time.strftime("%H:%M")
                    if end_time else None
                ),
                "duration": (
                    f"{duration} دقیقه"
                    if duration else None
                ),
                "kind": kind,
                "distance": (
                    float(distance)
                    if distance is not None else None
                ),
                "place": str(place_id) if place_id else None,
                "placeName": place_name,
            })

        # 7. دریافت مکان‌های مهم انتخاب‌شده توسط کاربر
        cursor.execute(
            """
            SELECT place_id

            FROM plan_card_places

            WHERE plan_card_id = %s
              AND is_wanted = TRUE

            ORDER BY sort_order, place_id
            """,
            [plan_id]
        )

        plan["wanted"] = [
            str(row[0])
            for row in cursor.fetchall()
        ]

    # 8. ارسال پاسخ
    return JsonResponse({
        "success": True,
        "plan": plan
    })
