UPDATE plan_cards
SET travel_type_id = (
    SELECT travel_type_id
    FROM travel_types
    WHERE title = 'خانوادگی'
)
WHERE title = 'سفر دو روزه به جاذبه‌های کرمان';


UPDATE plan_cards
SET travel_type_id = (
    SELECT travel_type_id
    FROM travel_types
    WHERE title = 'انفرادی'
)
WHERE title = 'گشت یک روزه در شیراز';