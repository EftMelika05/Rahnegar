-- 12_places_kerman_2.sql : مکان‌های کرمان ۲
SET client_encoding = 'UTF8';

BEGIN;

-- 1) ثبت مکان‌ها
INSERT INTO places (
    slug, name, description, inside_city,
    budget_level, latitude, longitude,
    address, city_id, category_id,
    created_at, updated_at
)
SELECT
    d.slug,
    d.name,
    d.description,
    d.inside_city,
    NULL,
    d.latitude,
    d.longitude,
    d.address,
    c.city_id,
    pc.category_id,
    NOW(),
    NOW()
FROM (
    VALUES
    (
        'fathabad-garden',
        'باغ فتح‌آباد',
        'باغ فتح‌آباد یا باغ بیگلربیگی در اختیارآباد کرمان از باغ‌های تاریخی دوره قاجار است. این مجموعه با عمارت مرکزی، حوض‌ها، مسیرهای باغ و فضای سبز، نمونه‌ای از باغ‌سازی ایرانی در منطقه کرمان به شمار می‌رود.',
        TRUE, 30.3457, 56.9194,
        'استان کرمان، اختیارآباد، باغ فتح‌آباد',
        'اختیارآباد', 'آثار تاریخی'
    ),
    (
        'harandi-garden',
        'باغ هرندی',
        'باغ هرندی از باغ‌های تاریخی شهر کرمان است که در دوره قاجار شکل گرفته است. عمارت این باغ امروزه میزبان بخش‌هایی از موزه‌های فرهنگی و تاریخی از جمله موزه سازهای سنتی است.',
        TRUE, 30.287778, 57.060722,
        'کرمان، باغ هرندی، خیابان بهمنیار',
        'کرمان', 'آثار تاریخی'
    ),
    (
        'ibrahim-khan-complex',
        'مجموعه ابراهیم‌خان',
        'مجموعه ابراهیم‌خان از بناهای ارزشمند دوره قاجار در بافت تاریخی کرمان است. این مجموعه شامل مدرسه، حمام، بازار و آب‌انبار بوده و معماری و کاشی‌کاری آن از ویژگی‌های شاخص بنا محسوب می‌شود.',
        TRUE, 30.291389, 57.078333,
        'کرمان، بازار بزرگ، مجموعه ابراهیم‌خان',
        'کرمان', 'آثار تاریخی'
    ),
    (
        'khajeh-atabak-tomb',
        'آرامگاه خواجه اتابک',
        'آرامگاه خواجه اتابک از بناهای تاریخی دوره سلجوقی در شهر کرمان است. این بنا با تزئینات آجری و عناصر معماری سنتی، از آثار ارزشمند تاریخی شهر به شمار می‌رود.',
        TRUE, 30.2989, 57.079735,
        'کرمان، محدوده بازار تاریخی، آرامگاه خواجه اتابک',
        'کرمان', 'آثار تاریخی'
    ),
    (
        'keshit-village',
        'روستای کشیت',
        'روستای کشیت در منطقه گلباف استان کرمان قرار دارد و به دلیل چشم‌اندازهای طبیعی، بافت روستایی و جاذبه‌های اطراف آن شناخته می‌شود. در نزدیکی روستا دره و آبشار کشیت نیز قرار گرفته‌اند.',
        TRUE, 29.85197, 58.14165,
        'استان کرمان، شهرستان کرمان، بخش گلباف، روستای کشیت',
        'کشیت', 'روستا'
    ),
    (
        'sirch-village',
        'روستای سیرچ',
        'سیرچ روستایی کوهستانی در محدوده شهرستان کرمان و بخش شهداد است. این منطقه به دلیل آب‌وهوای متفاوت با نواحی کویری اطراف، باغ‌ها، چشم‌انداز کوهستانی و طبیعت سرسبز شناخته می‌شود.',
        TRUE, 30.19802, 57.55985,
        'استان کرمان، بخش شهداد، روستای سیرچ',
        'سیرچ', 'روستا'
    )
) AS d(
    slug, name, description, inside_city,
    latitude, longitude, address, city_name, category_name
)
JOIN cities c ON c.name = d.city_name
JOIN place_categories pc ON pc.name = d.category_name
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = NULL,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = NOW();


-- 2) ثبت تصاویر
WITH image_data(slug, image_url, alt_text, sort_order, is_cover) AS (
    VALUES
    (
        'fathabad-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/010215-Kerman-IMG%200681-2.jpg?width=1280',
        'نمای باغ فتح‌آباد',
        0, TRUE
    ),
    (
        'fathabad-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/010215-Kerman-IMG%200692-2.jpg?width=1280',
        'عمارت و فضای باغ فتح‌آباد',
        1, FALSE
    ),

    (
        'harandi-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Harandi%20Garden.jpg?width=1280',
        'نمای باغ هرندی',
        0, TRUE
    ),
    (
        'harandi-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Harandi%20Museum%201.jpg?width=1280',
        'عمارت و موزه باغ هرندی',
        1, FALSE
    ),

    (
        'ibrahim-khan-complex',
        'https://commons.wikimedia.org/wiki/Special:FilePath/مجموعه%20ابراهیم%20خان1.jpg?width=1280',
        'نمای مجموعه ابراهیم‌خان',
        0, TRUE
    ),
    (
        'ibrahim-khan-complex',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Hamam%20Ebrahim%20khan%20.%20Kerman.png?width=1280',
        'حمام ابراهیم‌خان',
        1, FALSE
    ),

    (
        'khajeh-atabak-tomb',
        'https://commons.wikimedia.org/wiki/Special:FilePath/20180406%20183734Tomb%20of%20Khajeh%20Atabak%20-%20Kerman.jpg?width=1280',
        'آرامگاه خواجه اتابک',
        0, TRUE
    ),
    (
        'khajeh-atabak-tomb',
        'https://commons.wikimedia.org/wiki/Special:FilePath/آرامگاه%20خواجه%20اتابک%201.jpg?width=1280',
        'جزئیات معماری آرامگاه خواجه اتابک',
        1, FALSE
    ),

    (
        'keshit-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Keshit%20Village%2C%20Kerman%20provine%2C%20Iran.png?width=1280',
        'نمای هوایی روستای کشیت',
        0, TRUE
    ),
    (
        'keshit-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/۲۰۱۸۰۴۱۴%201۷۴۷۵۲%20چشمه%20کشیت.jpg?width=1280',
        'چشمه و طبیعت اطراف کشیت',
        1, FALSE
    ),

    (
        'sirch-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/منطقه%20گردشگری%20سیرچ%20ازجاده%20آبگرم%20و%20گلباف،%20ص1%20Sirch%20Tourism%20Village%20zone،%20Shahdad،%20Kerman%20-%20panoramio.jpg?width=1280',
        'منطقه گردشگری سیرچ',
        0, TRUE
    ),
    (
        'sirch-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Sirch%20mountains%20کوه‌های%20سیرچ%20-%20panoramio.jpg?width=1280',
        'کوهستان‌های سیرچ',
        1, FALSE
    )
)
INSERT INTO place_images (
    place_id, image_url, alt_text,
    sort_order, is_cover, created_at
)
SELECT
    p.place_id,
    d.image_url,
    d.alt_text,
    d.sort_order,
    d.is_cover,
    NOW()
FROM image_data d
JOIN places p ON p.slug = d.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images old
    WHERE old.place_id = p.place_id
      AND old.image_url = d.image_url
);


-- 3) ثبت امکانات
WITH amenity_data(name) AS (
    VALUES
    ('عمارت تاریخی'),
    ('باغ ایرانی'),
    ('فضای سبز'),
    ('موزه'),
    ('معماری قاجاری'),
    ('کاشی‌کاری سنتی'),
    ('حمام تاریخی'),
    ('مدرسه تاریخی'),
    ('بازار سنتی'),
    ('آب‌انبار تاریخی'),
    ('معماری سلجوقی'),
    ('تزئینات آجری'),
    ('بافت روستایی'),
    ('چشم‌انداز کوهستانی'),
    ('طبیعت‌گردی'),
    ('آبشار و چشمه')
)
INSERT INTO amenities (name)
SELECT d.name
FROM amenity_data d
WHERE NOT EXISTS (
    SELECT 1 FROM amenities a WHERE a.name = d.name
);


-- 4) اتصال امکانات به مکان‌ها
WITH link_data(slug, amenity_name, description) AS (
    VALUES
    ('fathabad-garden', 'عمارت تاریخی', 'عمارت اصلی باغ فتح‌آباد'),
    ('fathabad-garden', 'باغ ایرانی', 'طراحی باغ و مسیرهای محوری'),
    ('fathabad-garden', 'فضای سبز', 'فضای سبز و درختان باغ'),
    ('fathabad-garden', 'مناسب عکاسی', 'چشم‌انداز معماری باغ'),

    ('harandi-garden', 'عمارت تاریخی', 'عمارت تاریخی باغ هرندی'),
    ('harandi-garden', 'باغ ایرانی', 'محوطه باغ تاریخی'),
    ('harandi-garden', 'موزه', 'موزه‌های فرهنگی مجموعه'),

    ('ibrahim-khan-complex', 'حمام تاریخی', 'حمام تاریخی ابراهیم‌خان'),
    ('ibrahim-khan-complex', 'مدرسه تاریخی', 'مدرسه ابراهیم‌خان'),
    ('ibrahim-khan-complex', 'بازار سنتی', 'بازار و قیصریه مجموعه'),
    ('ibrahim-khan-complex', 'آب‌انبار تاریخی', 'آب‌انبار مجموعه'),

    ('khajeh-atabak-tomb', 'معماری سلجوقی', 'ساختار معماری دوره سلجوقی'),
    ('khajeh-atabak-tomb', 'تزئینات آجری', 'تزئینات آجری بنا'),

    ('keshit-village', 'بافت روستایی', 'بافت و سکونتگاه روستایی'),
    ('keshit-village', 'آبشار و چشمه', 'جاذبه‌های طبیعی اطراف روستا'),
    ('keshit-village', 'طبیعت‌گردی', 'دره و طبیعت اطراف کشیت'),

    ('sirch-village', 'بافت روستایی', 'بافت روستای سیرچ'),
    ('sirch-village', 'چشم‌انداز کوهستانی', 'چشم‌انداز ارتفاعات اطراف'),
    ('sirch-village', 'فضای سبز', 'باغ‌ها و فضای طبیعی منطقه')
)
INSERT INTO place_amenities (place_id, amenity_id, description)
SELECT p.place_id, a.amenity_id, d.description
FROM link_data d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities old
    WHERE old.place_id = p.place_id
      AND old.amenity_id = a.amenity_id
);

COMMIT;


-- 5) بررسی ثبت مکان‌ها و تصاویر
SELECT
    p.name,
    c.name AS city,
    pc.name AS category,
    p.budget_level,
    COUNT(DISTINCT pi.image_id) AS image_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
WHERE p.slug IN (
    'fathabad-garden',
    'harandi-garden',
    'ibrahim-khan-complex',
    'khajeh-atabak-tomb',
    'keshit-village',
    'sirch-village'
)
GROUP BY p.place_id, p.name, c.name, pc.name, p.budget_level
ORDER BY p.name;
