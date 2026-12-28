-- 13_places_kerman_3.sql : مکان‌ها
SET client_encoding = 'UTF8';

BEGIN;

-- 1) ثبت یا به‌روزرسانی مکان‌ها
INSERT INTO places (
    slug,
    name,
    description,
    inside_city,
    budget_level,
    latitude,
    longitude,
    address,
    city_id,
    category_id
)
VALUES
(
    'gohar-park',
    'دهکده تفریحی و گردشگری گهرپارک',
    'مجموعه بزرگ تفریحی و گردشگری سیرجان با امکاناتی مانند شهربازی سرپوشیده، پارک آبی، زیپ‌لاین، باغ‌وحش، فضاهای ورزشی، رستوران و اقامتگاه.',
    FALSE,
    'normal',
    29.273521,
    55.554405,
    'استان کرمان، سیرجان، کیلومتر ۲۰ جاده سیرجان به شیراز',
    15,
    6
),
(
    'royal-park-kerman',
    'رویال پارک کرمان',
    'مجموعه تفریحی سرپوشیده در بلوار پرستار کرمان با امکانات سرگرمی و بازی‌های خانوادگی.',
    TRUE,
    'luxury',
    30.2883115,
    57.0253602,
    'کرمان، بلوار پرستار، جنب پارک مادر',
    20,
    6
),
(
    'kerman-amusement-park',
    'شهربازی کرمان',
    'شهربازی کرمان در محدوده میدان پژوهش و بلوار ۲۲ بهمن، دارای وسایل بازی و سرگرمی برای کودکان و بزرگسالان.',
    TRUE,
    'economical',
    30.2625,
    57.1025,
    'کرمان، میدان پژوهش، بلوار ۲۲ بهمن',
    20,
    6
),
(
    'misagh-mellat-cable-car',
    'تله‌کابین میثاق ملل کرمان',
    'مجموعه تفریحی تله‌کابین در پارک پردیسان کرمان با مسیر هوایی، دو ایستگاه و چشم‌انداز کوهستان و شهر.',
    TRUE,
    'normal',
    30.2871,
    57.12236,
    'کرمان، پارک پردیسان، محدوده جنگل قائم',
    20,
    6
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


-- 2) افزودن تصاویر
INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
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
        'gohar-park',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Goharpark.jpg?width=1280',
        'تصویر مجموعه گهرپارک سیرجان',
        1,
        TRUE
    ),
    (
        'royal-park-kerman',
        'https://eti.adschi.com/public/imports/ir-google/4f4acca7c79d3c240c5d9cc7.jpg',
        'تصویر فضای داخلی رویال پارک کرمان',
        1,
        TRUE
    ),
    (
        'kerman-amusement-park',
        'https://ak-d.tripcdn.com/images/0HJ3g12000i7u4m3l788B.jpg',
        'تصویر وسایل بازی شهربازی کرمان',
        1,
        TRUE
    ),
    (
        'misagh-mellat-cable-car',
        'https://telecabiniran.com/projects/kerman/7.webp',
        'نمای مسیر تله‌کابین میثاق ملل',
        1,
        TRUE
    ),
    (
        'misagh-mellat-cable-car',
        'https://telecabiniran.com/projects/kerman/8.webp',
        'تصویر کابین و ایستگاه تله‌کابین کرمان',
        2,
        FALSE
    )
) AS v(slug, image_url, alt_text, sort_order, is_cover)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.image_url = v.image_url
);


-- 3) افزودن امکانات
INSERT INTO amenities (name)
SELECT DISTINCT v.name
FROM (
    VALUES
        ('پارکینگ'),
        ('رستوران'),
        ('سرویس بهداشتی'),
        ('بازی و سرگرمی'),
        ('فضای خانوادگی'),
        ('امکانات ورزشی'),
        ('اقامتگاه'),
        ('پارک آبی'),
        ('زیپ‌لاین'),
        ('باغ‌وحش'),
        ('کافه'),
        ('چشم‌انداز طبیعی')
) AS v(name)
WHERE NOT EXISTS (
    SELECT 1
    FROM amenities a
    WHERE a.name = v.name
);


-- 4) اتصال امکانات به مکان‌ها
INSERT INTO place_amenities (
    place_id,
    amenity_id,
    description
)
SELECT
    p.place_id,
    a.amenity_id,
    v.description
FROM (
    VALUES
        ('gohar-park', 'پارکینگ', 'پارکینگ مجموعه'),
        ('gohar-park', 'رستوران', 'رستوران‌ها و فضاهای پذیرایی'),
        ('gohar-park', 'سرویس بهداشتی', 'امکانات رفاهی'),
        ('gohar-park', 'بازی و سرگرمی', 'شهربازی و سرگرمی‌های متنوع'),
        ('gohar-park', 'امکانات ورزشی', 'فضاهای ورزشی'),
        ('gohar-park', 'اقامتگاه', 'امکانات اقامتی'),
        ('gohar-park', 'پارک آبی', 'پارک آبی مجموعه'),
        ('gohar-park', 'زیپ‌لاین', 'زیپ‌لاین تفریحی'),
        ('gohar-park', 'باغ‌وحش', 'بخش حیات‌وحش مجموعه'),

        ('royal-park-kerman', 'بازی و سرگرمی', 'بازی‌های تفریحی سرپوشیده'),
        ('royal-park-kerman', 'فضای خانوادگی', 'مناسب تفریح خانوادگی'),
        ('royal-park-kerman', 'کافه', 'امکانات پذیرایی'),

        ('kerman-amusement-park', 'بازی و سرگرمی', 'وسایل بازی شهربازی'),
        ('kerman-amusement-park', 'فضای خانوادگی', 'مناسب تفریح خانوادگی'),
        ('kerman-amusement-park', 'پارکینگ', 'پارکینگ مراجعه‌کنندگان'),

        ('misagh-mellat-cable-car', 'چشم‌انداز طبیعی', 'نمای کوهستان و شهر'),
        ('misagh-mellat-cable-car', 'رستوران', 'امکانات پذیرایی در محدوده مجموعه'),
        ('misagh-mellat-cable-car', 'بازی و سرگرمی', 'تجربه تفریحی تله‌کابین'),
        ('misagh-mellat-cable-car', 'پارکینگ', 'دسترسی به پارک پردیسان')
) AS v(slug, amenity_name, description)
JOIN places p ON p.slug = v.slug
JOIN amenities a ON a.name = v.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities pa
    WHERE pa.place_id = p.place_id
      AND pa.amenity_id = a.amenity_id
);

COMMIT;
