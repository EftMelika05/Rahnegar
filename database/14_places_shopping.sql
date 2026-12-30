-- 14_places_shopping.sql : مراکز خرید
SET client_encoding = 'UTF8';

BEGIN;

-- ثبت ۴ مرکز خرید دارای تصویر
INSERT INTO places (
    slug, name, description, inside_city,
    budget_level, latitude, longitude,
    address, city_id, category_id
)
VALUES
(
    'kerman-mall',
    'کرمان مال',
    'مجتمع تجاری و چندمنظوره کرمان با فروشگاه‌ها، هایپرمارکت، رستوران و فضاهای تفریحی.',
    TRUE, 'luxury',
    30.287000, 57.076625,
    'کرمان، محدوده بافت تاریخی شهر',
    20, 5
),
(
    'first-tower-kerman',
    'برج اول کرمان',
    'مجتمع تجاری و اداری چندطبقه در بلوار جمهوری کرمان.',
    TRUE, 'luxury',
    30.269550, 56.994380,
    'کرمان، بلوار جمهوری، برج اول',
    20, 5
),
(
    'ziggurat-shopping-center',
    'مرکز خرید زیگورات',
    'مجتمع تجاری و تفریحی زیگورات سیرجان با فروشگاه‌ها و فضاهای پذیرایی.',
    TRUE, 'normal',
    29.438375, 55.688750,
    'سیرجان، بلوار سید جمال‌الدین اسدآبادی',
    15, 5
),
(
    'atlas-shopping-center-bam',
    'مرکز خرید اطلس بم',
    'مجتمع تجاری اطلس در شهر بم با واحدهای تجاری و فروشگاه‌های متنوع.',
    TRUE, 'economical',
    29.105840, 58.358090,
    'بم، خیابان کاشانی ۷، پلاک ۴۸',
    18, 5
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
    updated_at = CURRENT_TIMESTAMP;


-- ثبت تصاویر
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    v.image_url,
    v.alt_text,
    v.sort_order,
    v.is_cover
FROM (
    VALUES
    (
        'kerman-mall',
        'https://thekermanmall.ir/WEB/wp-content/uploads/2025/11/11-1-2-scaled.webp',
        'نمای ورودی کرمان مال',
        1, TRUE
    ),
    (
        'first-tower-kerman',
        'https://saytal.com/wp-content/uploads/2022/01/19.jpg',
        'نمای برج اول کرمان',
        1, TRUE
    ),
    (
        'ziggurat-shopping-center',
        'https://static.getoccupi.com/uploads/mall/cover_photo/720/1117258cf728d2bb1d74a2335382a9f0%282%29.jpeg',
        'ورودی مرکز خرید زیگورات',
        1, TRUE
    ),
    (
        'atlas-shopping-center-bam',
        'https://iranianatlas.ir/uploads/thumbs/slider/2018/07/1088x556_112746Bc1088-8.jpg',
        'نمای مرکز خرید اطلس بم',
        1, TRUE
    )
) AS v(slug, image_url, alt_text, sort_order, is_cover)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.image_url = v.image_url
);

COMMIT;
