-- 16_places_food.sql : مکان‌ها و تصاویر
SET client_encoding = 'UTF8';

BEGIN;

-- 1) ثبت رستوران‌ها
INSERT INTO places (
    slug, name, description, inside_city, budget_level,
    latitude, longitude, address, city_id, category_id
)
VALUES
(
    'pizza-vita-kerman',
    'پیتزا ویتا',
    'رستوران ایتالیایی با انواع پیتزا، برگر، پنینی و سالاد در محوطه هتل ایرانگردی کرمان.',
    TRUE, 'normal',
    30.28483, 57.03424,
    'کرمان، چهارراه شفا، محوطه هتل ایرانگردی',
    20, 3
),
(
    'abgoosht-zangiabad',
    'آبگوشت زنگی‌آباد',
    'رستوران سنتی کرمانی با غذاهای محلی از جمله آبگوشت و بزقورمه.',
    TRUE, 'economical',
    30.29875, 57.03625,
    'کرمان، محدوده زنگی‌آباد، کد مکانی 72XP+VPC',
    20, 3
),
(
    'dido-italian-restaurant',
    'رستوران ایتالیایی دیدو',
    'رستوران با منوی غذاهای ایتالیایی، پیتزا، پاستا و غذاهای فست‌فودی.',
    TRUE, 'normal',
    30.29625, 57.03125,
    'کرمان، کد مکانی 72WJ+626',
    20, 3
),
(
    'we-lounge-kerman',
    'رستوران وی لانژ',
    'رستوران مدرن با منوی غذاهای ایتالیایی و بین‌المللی.',
    TRUE, 'luxury',
    30.30125, 57.03125,
    'کرمان، کد مکانی 822J+2XF',
    20, 3
),
(
    'pasta-la-vista-kerman',
    'پاستا لاویستا',
    'رستوران ایتالیایی با تمرکز بر انواع پاستا و غذاهای دست‌ساز.',
    TRUE, 'normal',
    30.29375, 57.03875,
    'کرمان، کد مکانی 72VQ+CCF',
    20, 3
),
(
    'alma-pizza-kerman',
    'پیتزا آلما',
    'پیتزافروشی با انواع پیتزاهای ایتالیایی و ترکیبی.',
    TRUE, 'normal',
    30.28875, 57.03125,
    'کرمان، خیابان هزار و یک شب، کد مکانی 72QJ+VW4',
    20, 3
),
(
    'shabdiz-restaurant-sirjan',
    'رستوران شبدیز',
    'رستوران با فضای باغی و منوی غذاهای ایرانی و کبابی.',
    TRUE, 'luxury',
    29.51875, 55.62875,
    'سیرجان، کد مکانی GJ9H+6J6',
    15, 3
),
(
    'paytakht-restaurant-rayen',
    'رستوران پایتخت',
    'رستوران ایرانی در شهر راین با انواع غذاهای سنتی و کبابی.',
    TRUE, 'economical',
    29.60125, 57.43625,
    'راین، کد مکانی JC2P+WC3',
    17, 3
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = EXCLUDED.budget_level,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = NOW();


-- 2) افزودن عکس‌ها
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    v.image_url,
    v.alt_text,
    1,
    TRUE
FROM (
    VALUES
    (
        'pizza-vita-kerman',
        'https://images.unsplash.com/photo-1513104890138-7c749659a591',
        'تصویر پیتزا'
    ),
    (
        'abgoosht-zangiabad',
        'https://images.unsplash.com/photo-1547592180-85f173990554',
        'تصویر غذای سنتی'
    ),
    (
        'dido-italian-restaurant',
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5',
        'تصویر فضای رستوران'
    ),
    (
        'we-lounge-kerman',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
        'تصویر فضای رستوران'
    ),
    (
        'pasta-la-vista-kerman',
        'https://images.unsplash.com/photo-1473093295043-cdd812d0e601',
        'تصویر پاستا'
    ),
    (
        'alma-pizza-kerman',
        'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
        'تصویر پیتزا'
    ),
    (
        'shabdiz-restaurant-sirjan',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
        'تصویر فضای رستوران'
    ),
    (
        'paytakht-restaurant-rayen',
        'https://images.unsplash.com/photo-1547592180-85f173990554',
        'تصویر غذای ایرانی'
    )
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.is_cover = TRUE
);

COMMIT;
