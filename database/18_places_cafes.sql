-- 18_places_cafes.sql : مکان‌ها و تصاویر
SET client_encoding = 'UTF8';

BEGIN;

-- =========================================
-- 1. اطلاعات 12 مکان جدید
-- =========================================

CREATE TEMP TABLE seed_places (
    slug TEXT,
    name TEXT,
    description TEXT,
    inside_city BOOLEAN,
    budget_level TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    address TEXT,
    city_id BIGINT,
    category_id BIGINT
) ON COMMIT DROP;

INSERT INTO seed_places VALUES

-- طبیعت‌گردی | category_id = 2

(
    'shahdad-kaluts',
    'کلوت‌های شهداد',
    'از شگفت‌انگیزترین پدیده‌های طبیعی بیابان لوت؛ مجموعه‌ای از سازه‌های طبیعی فرسایش‌یافته در اثر باد و آب که منظره‌ای منحصربه‌فرد ایجاد کرده‌اند. مناسب کویرگردی و عکاسی طبیعت.',
    FALSE, NULL,
    30.800000, 58.300000,
    'استان کرمان، شرق شهداد، محدوده کلوت‌های بیابان لوت',
    16, 2
),

(
    'keshit-waterfall',
    'آبشار کشیت',
    'آبشاری زیبا در دره کشیت در حاشیه کویر لوت؛ ترکیب آب جاری، نخلستان و دیواره‌های سنگی، این منطقه را به یکی از جاذبه‌های خاص طبیعت‌گردی کرمان تبدیل کرده است.',
    FALSE, NULL,
    29.848000, 58.116000,
    'استان کرمان، شهرستان کرمان، بخش گلباف، روستای کشیت',
    9, 2
),

(
    'simak-valley',
    'دره سیمک',
    'دره‌ای کوهستانی در منطقه کوهپایه کرمان با دیواره‌های سنگی، مسیرهای پیاده‌روی و آبشارهای فصلی؛ مناسب علاقه‌مندان به کوهنوردی و طبیعت‌گردی.',
    FALSE, NULL,
    30.495675, 57.189344,
    'کرمان، منطقه کوهپایه، دره سیمک',
    20, 2
),

(
    'rayen-waterfall',
    'آبشار راین',
    'آبشاری کوهستانی در نزدیکی شهر راین و دامنه‌های کوه هزار. این منطقه به دلیل طبیعت کوهستانی و هوای خنک‌تر، مقصد مناسبی برای طبیعت‌گردی به‌ویژه در فصل بهار است.',
    FALSE, NULL,
    29.550150, 57.298110,
    'استان کرمان، جنوب غربی شهر راین، دامنه کوه هزار',
    17, 2
),

(
    'khabr-national-park',
    'پارک ملی خبر',
    'منطقه‌ای حفاظت‌شده با چشم‌اندازهای کوهستانی، تنوع زیستی و پوشش گیاهی متنوع. زیستگاه گونه‌های مختلف جانوری و گیاهی و مقصدی مناسب برای طبیعت‌گردی مسئولانه.',
    FALSE, NULL,
    28.833000, 56.333000,
    'استان کرمان، شهرستان بافت، محدوده پارک ملی خبر',
    1, 2
),

-- کافه | category_id = 4

(
    'ritoon-cafe-kerman',
    'کافه ریتون',
    'کافه‌ای در شهر کرمان با انواع نوشیدنی‌های گرم و سرد، قهوه، دسر و میان‌وعده؛ مناسب دورهمی و استراحت.',
    TRUE, 'normal',
    30.294425, 57.046594,
    'کرمان، محدوده کد مکانی 72VW+QJP',
    20, 4
),

(
    'cafe-lab-kerman',
    'کافه لاب',
    'کافه‌ای با تمرکز بر قهوه، نوشیدنی‌های بر پایه اسپرسو، قهوه سرد و دسر؛ مناسب علاقه‌مندان به قهوه تخصصی.',
    TRUE, 'luxury',
    30.286025, 57.036969,
    'کرمان، خیابان ویلا، محدوده کد مکانی 72PP+CQG',
    20, 4
),

(
    'wheelie-cafe-kerman',
    'ویلی کافه',
    'کافه‌ای در محدوده بازار تاریخی کرمان و کاروانسرای گنجعلی‌خان؛ مناسب سفارش قهوه و نوشیدنی هنگام بازدید از بافت تاریخی شهر.',
    TRUE, 'economical',
    30.290000, 57.078100,
    'کرمان، بازار تاریخی، محدوده کاروانسرای گنجعلی‌خان',
    20, 4
),

-- مذهبی | category_id = 7

(
    'shah-nematollah-vali-shrine',
    'آرامگاه شاه نعمت‌الله ولی',
    'مجموعه آرامگاهی و زیارتی شاه نعمت‌الله ولی در شهر ماهان؛ از بناهای شاخص معماری ایرانی با گنبد، صحن‌ها، کاشی‌کاری و فضاهای تاریخی و مذهبی.',
    TRUE, NULL,
    30.059720, 57.290000,
    'استان کرمان، شهر ماهان، خیابان ولیعصر',
    19, 7
),

(
    'jameh-mosque-kerman',
    'مسجد جامع کرمان',
    'مسجد تاریخی مظفری کرمان از بناهای شاخص معماری دوره مظفری؛ مشهور به سردر کاشی‌کاری‌شده، ایوان‌ها و تزئینات معماری اسلامی.',
    TRUE, NULL,
    30.292780, 57.084720,
    'کرمان، میدان شهدا، محدوده بازار تاریخی',
    20, 7
),

(
    'malek-mosque-kerman',
    'مسجد ملک کرمان',
    'مسجد تاریخی امام خمینی یا مسجد ملک، از بناهای مهم تاریخی کرمان با صحن بزرگ، ایوان‌ها و معماری آجری.',
    TRUE, NULL,
    30.287780, 57.081670,
    'کرمان، بافت تاریخی شهر، محدوده مسجد ملک',
    20, 7
),

(
    'zoroastrian-fire-temple-kerman',
    'آتشکده زرتشتیان کرمان',
    'از مراکز مهم معرفی فرهنگ و میراث زرتشتی در استان کرمان؛ مجموعه‌ای مرتبط با تاریخ و آیین زرتشتیان.',
    TRUE, NULL,
    30.296175, 57.088906,
    'کرمان، محدوده کد مکانی 73WQ+FHP',
    20, 7
);


-- =========================================
-- 2. به‌روزرسانی مکان‌های موجود
-- =========================================

UPDATE places p
SET
    slug = s.slug,
    name = s.name,
    description = s.description,
    inside_city = s.inside_city,
    budget_level = s.budget_level,
    latitude = s.latitude,
    longitude = s.longitude,
    address = s.address,
    city_id = s.city_id,
    category_id = s.category_id,
    updated_at = NOW()
FROM seed_places s
WHERE p.city_id = s.city_id
  AND (p.slug = s.slug OR p.name = s.name);


-- =========================================
-- 3. درج مکان‌های جدید
-- =========================================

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
SELECT
    s.slug,
    s.name,
    s.description,
    s.inside_city,
    s.budget_level,
    s.latitude,
    s.longitude,
    s.address,
    s.city_id,
    s.category_id
FROM seed_places s
WHERE NOT EXISTS (
    SELECT 1
    FROM places p
    WHERE p.slug = s.slug
       OR (p.name = s.name AND p.city_id = s.city_id)
);


-- =========================================
-- 4. تعریف عکس کاور
-- =========================================

CREATE TEMP TABLE seed_images (
    slug TEXT,
    image_url TEXT,
    alt_text TEXT
) ON COMMIT DROP;

INSERT INTO seed_images VALUES

(
    'shahdad-kaluts',
    'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=1200&q=85',
    'چشم‌انداز کویر و کلوت‌های طبیعی'
),

(
    'keshit-waterfall',
    'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1200&q=85',
    'تصویر آبشار و طبیعت'
),

(
    'simak-valley',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85',
    'چشم‌انداز کوهستانی دره سیمک'
),

(
    'rayen-waterfall',
    'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1200&q=85',
    'تصویر آبشار کوهستانی'
),

(
    'khabr-national-park',
    'https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=85',
    'طبیعت و حیات وحش'
),

(
    'ritoon-cafe-kerman',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85',
    'قهوه و نوشیدنی در کافه'
),

(
    'cafe-lab-kerman',
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=85',
    'فضای داخلی کافه'
),

(
    'wheelie-cafe-kerman',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1200&q=85',
    'فنجان قهوه'
),

(
    'shah-nematollah-vali-shrine',
    'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1200&q=85',
    'معماری بنای مذهبی'
),

(
    'jameh-mosque-kerman',
    'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=85',
    'معماری مسجد تاریخی'
),

(
    'malek-mosque-kerman',
    'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=85',
    'معماری مسجد'
),

(
    'zoroastrian-fire-temple-kerman',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=85',
    'تصویر فضای تاریخی و فرهنگی'
);


-- =========================================
-- 5. حذف وضعیت کاور قبلی این مکان‌ها
-- =========================================

UPDATE place_images pi
SET is_cover = FALSE
FROM places p
JOIN seed_images s ON s.slug = p.slug
WHERE pi.place_id = p.place_id;


-- =========================================
-- 6. جایگزینی اولین عکس موجود با عکس جدید
-- =========================================

WITH first_images AS (
    SELECT DISTINCT ON (p.place_id)
        p.place_id,
        pi.image_id,
        s.image_url,
        s.alt_text
    FROM places p
    JOIN seed_images s ON s.slug = p.slug
    JOIN place_images pi ON pi.place_id = p.place_id
    ORDER BY p.place_id, pi.sort_order, pi.image_id
)
UPDATE place_images pi
SET
    image_url = f.image_url,
    alt_text = f.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM first_images f
WHERE pi.image_id = f.image_id;


-- =========================================
-- 7. افزودن عکس برای مکان‌های بدون عکس
-- =========================================

INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    s.image_url,
    s.alt_text,
    1,
    TRUE
FROM places p
JOIN seed_images s ON s.slug = p.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);


COMMIT;


-- =========================================
-- 8. بررسی نتیجه نهایی
-- =========================================

SELECT
    p.place_id,
    p.name,
    p.slug,
    p.city_id,
    p.category_id,
    p.budget_level,
    p.latitude,
    p.longitude,
    p.address,
    pi.image_url,
    pi.is_cover
FROM places p
LEFT JOIN place_images pi
    ON pi.place_id = p.place_id
   AND pi.is_cover = TRUE
WHERE p.slug IN (
    'shahdad-kaluts',
    'keshit-waterfall',
    'simak-valley',
    'rayen-waterfall',
    'khabr-national-park',
    'ritoon-cafe-kerman',
    'cafe-lab-kerman',
    'wheelie-cafe-kerman',
    'shah-nematollah-vali-shrine',
    'jameh-mosque-kerman',
    'malek-mosque-kerman',
    'zoroastrian-fire-temple-kerman'
)
ORDER BY p.category_id, p.name;



BEGIN;

-- آدرس عکس کاور هر مکان
CREATE TEMP TABLE temp_place_covers (
    slug TEXT,
    image_url TEXT,
    alt_text TEXT
) ON COMMIT DROP;

INSERT INTO temp_place_covers VALUES

-- طبیعت‌گردی
(
    'shahdad-kaluts',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Kaluts%20of%20Shahdad.jpg',
    'کلوت‌های شهداد'
),
(
    'keshit-waterfall',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/1a/64/6b/c4/keshit-waterfall.jpg?h=1400&s=1&w=1400',
    'آبشار کشیت'
),
(
    'simak-valley',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85',
    'دره و کوهستان سیمک'
),
(
    'rayen-waterfall',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/1b/47/ff/94/rayen-tour-2018.jpg?h=1100&s=1&w=1100',
    'آبشار راین'
),
(
    'khabr-national-park',
    'https://fa.tripyar.com/uploads/picture/2582/11.jpg',
    'طبیعت پارک ملی خبر'
),

-- کافه‌ها
(
    'ritoon-cafe-kerman',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85',
    'کافه ریتون'
),
(
    'cafe-lab-kerman',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/12/ef/bc/46/ta-img-20180513-212148.jpg?h=500&s=1&w=800',
    'کافه لاب کرمان'
),
(
    'wheelie-cafe-kerman',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/19/15/81/1b/wheelie.jpg?h=1200&s=1&w=1200',
    'ویلی کافه کرمان'
),

-- مکان‌های مذهبی
(
    'shah-nematollah-vali-shrine',
    'https://commons.wikimedia.org/wiki/Special:FilePath/2020-01-03%20Iran%2C%20Kerman%2C%20Mahan%2C%20Shah%20Nematollah%20Vali%20Shrine%20DSC%200176%20DxO.jpg',
    'آرامگاه شاه نعمت‌الله ولی ماهان'
),
(
    'jameh-mosque-kerman',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Jameh%20Mosque%20of%20Kerman%2001.jpg',
    'مسجد جامع کرمان'
),
(
    'malek-mosque-kerman',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Malek%20Mosque%20Entrance%20Eivan.jpg',
    'مسجد ملک کرمان'
),
(
    'zoroastrian-fire-temple-kerman',
    'https://irandoostan.com/dostcont/uploads/2024/06/Kerman-Fire-Temple.webp',
    'آتشکده زرتشتیان کرمان'
);


-- 1. حذف وضعیت کاور قبلی برای این مکان‌ها
UPDATE place_images pi
SET is_cover = FALSE
FROM places p
JOIN temp_place_covers t ON t.slug = p.slug
WHERE pi.place_id = p.place_id;


-- 2. جایگزینی اولین عکس موجود هر مکان
WITH first_images AS (
    SELECT DISTINCT ON (p.place_id)
        p.place_id,
        pi.image_id,
        t.image_url,
        t.alt_text
    FROM places p
    JOIN temp_place_covers t ON t.slug = p.slug
    JOIN place_images pi ON pi.place_id = p.place_id
    ORDER BY p.place_id, pi.sort_order, pi.image_id
)
UPDATE place_images pi
SET
    image_url = f.image_url,
    alt_text = f.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM first_images f
WHERE pi.image_id = f.image_id;


-- 3. افزودن عکس برای مکان‌هایی که هیچ عکسی ندارند
INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    t.image_url,
    t.alt_text,
    1,
    TRUE
FROM places p
JOIN temp_place_covers t ON t.slug = p.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);


COMMIT;


-- 4. بررسی عکس کاور هر 12 مکان
SELECT
    p.name,
    p.slug,
    pi.image_url,
    pi.is_cover
FROM places p
LEFT JOIN place_images pi
    ON pi.place_id = p.place_id
   AND pi.is_cover = TRUE
WHERE p.slug IN (
    'shahdad-kaluts',
    'keshit-waterfall',
    'simak-valley',
    'rayen-waterfall',
    'khabr-national-park',
    'ritoon-cafe-kerman',
    'cafe-lab-kerman',
    'wheelie-cafe-kerman',
    'shah-nematollah-vali-shrine',
    'jameh-mosque-kerman',
    'malek-mosque-kerman',
    'zoroastrian-fire-temple-kerman'
)
ORDER BY p.category_id, p.name;
