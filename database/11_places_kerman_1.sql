-- 11_places_kerman_1.sql : مکان‌های کرمان ۱
SET client_encoding = 'UTF8';

BEGIN;

-- 1) ثبت یا به‌روزرسانی ۱۰ مکان تاریخی استان کرمان
INSERT INTO places (
    slug, name, description, inside_city,
    budget_level, latitude, longitude,
    address, city_id, category_id,
    created_at, updated_at
)
VALUES
(
    'ganjali-khan-complex',
    'مجموعه گنجعلی‌خان',
    'مجموعه‌ای تاریخی از دوره صفوی در مرکز شهر کرمان که شامل میدان، مدرسه، کاروان‌سرا، حمام، آب‌انبار، ضرابخانه، مسجد و بازار است. این مجموعه نمونه‌ای ارزشمند از معماری و شهرسازی دوره صفوی به شمار می‌رود.',
    TRUE, NULL, 30.2914635415, 57.0787422003,
    'کرمان، میدان گنجعلی‌خان، بازار تاریخی',
    20, 1, NOW(), NOW()
),
(
    'kerman-grand-bazaar',
    'بازار بزرگ تاریخی کرمان',
    'بازار بزرگ کرمان یکی از طولانی‌ترین مجموعه‌های بازار سنتی ایران است که در بافت قدیمی شهر قرار دارد. این بازار با راسته‌ها، سراها و معماری سنتی خود، مرکز مهمی برای تجارت و صنایع‌دستی کرمان بوده است.',
    TRUE, NULL, 30.2910407563, 57.0798597382,
    'کرمان، بافت تاریخی شهر، بازار بزرگ',
    20, 1, NOW(), NOW()
),
(
    'jabalieh-dome',
    'گنبد جبلیه',
    'بنایی تاریخی و سنگی در شرق شهر کرمان که به دلیل معماری متفاوت و مصالح سنگی خود شهرت دارد. قدمت دقیق بنا مشخص نیست و درباره زمان ساخت آن دیدگاه‌های مختلفی وجود دارد.',
    TRUE, NULL, 30.292386, 57.1167947,
    'کرمان، شرق شهر، نزدیکی گورستان صاحب‌الزمان',
    20, 1, NOW(), NOW()
),
(
    'moshtaghieh-complex',
    'مجموعه مشتاقیه (سه‌گنبدان)',
    'مجموعه‌ای آرامگاهی در شهر کرمان که به نام مشتاقیه نیز شناخته می‌شود. این بنا دارای سه گنبد و تزئینات معماری سنتی است و از آثار تاریخی شاخص شهر کرمان به شمار می‌رود.',
    TRUE, NULL, 30.2937384199, 57.0866435229,
    'کرمان، میدان شهدا، خیابان مشتاقیه',
    20, 1, NOW(), NOW()
),
(
    'moayedi-icehouse',
    'یخدان مویدی',
    'یخدانی تاریخی در شهر کرمان که برای تولید و نگهداری یخ در گذشته استفاده می‌شده است. این بنا نمونه‌ای از معماری هوشمندانه مناطق گرم و خشک ایران و شیوه‌های سنتی ذخیره‌سازی یخ است.',
    TRUE, NULL, 30.2955361211, 57.0666202943,
    'کرمان، خیابان کامیاب، یخدان مویدی',
    20, 1, NOW(), NOW()
),
(
    'shazdeh-garden',
    'باغ شاهزاده ماهان',
    'باغی تاریخی از دوره قاجار در نزدیکی شهر ماهان که به دلیل طراحی پلکانی، عمارت مرکزی، حوض‌ها و جریان آب در محور اصلی باغ شهرت دارد. این باغ از نمونه‌های برجسته باغ ایرانی و ثبت‌شده در فهرست میراث جهانی یونسکو است.',
    TRUE, NULL, 30.0249105807, 57.2824565503,
    'استان کرمان، ماهان، نزدیکی کوه‌های تیگران',
    19, 1, NOW(), NOW()
),
(
    'shah-nematollah-vali-shrine',
    'آرامگاه شاه نعمت‌الله ولی',
    'مجموعه‌ای تاریخی و مذهبی در شهر ماهان که آرامگاه شاه نعمت‌الله ولی را در خود جای داده است. این مجموعه در دوره‌های مختلف تاریخی گسترش یافته و دارای صحن‌ها، گنبدها، مناره‌ها و تزئینات معماری ارزشمند است.',
    TRUE, NULL, 30.0607373872, 57.2896195509,
    'ماهان، خیابان ولیعصر، مجموعه آرامگاه شاه نعمت‌الله ولی',
    19, 1, NOW(), NOW()
),
(
    'rayen-citadel',
    'ارگ تاریخی راین',
    'ارگی بزرگ و خشتی در شهر راین که از آثار مهم معماری دفاعی و سکونتگاهی مناطق کویری ایران محسوب می‌شود. این مجموعه دارای برج‌ها، حصارها، ورودی‌ها و بخش‌های مسکونی و اداری است.',
    TRUE, NULL, 29.5935210977, 57.4381362220,
    'راین، بخش جنوب شرقی شهر، ارگ تاریخی راین',
    17, 1, NOW(), NOW()
),
(
    'bam-citadel',
    'ارگ بم',
    'ارگ تاریخی بم یکی از بزرگ‌ترین سازه‌های خشتی جهان است که در حاشیه واحه بم قرار دارد. این مجموعه شامل حصارها، برج‌ها، دروازه‌ها و بخش‌های مسکونی و حکومتی است و در فهرست میراث جهانی یونسکو ثبت شده است.',
    TRUE, NULL, 29.0366822378, 58.4744871000,
    'بم، محدوده تاریخی ارگ بم',
    18, 1, NOW(), NOW()
),
(
    'meymand-historical-village',
    'روستای تاریخی میمند',
    'روستایی تاریخی با خانه‌های دست‌کند در دل صخره‌ها که شیوه زندگی سنتی و سازگاری انسان با محیط طبیعی را به نمایش می‌گذارد. میمند به عنوان یک منظر فرهنگی ارزشمند در فهرست میراث جهانی یونسکو ثبت شده است.',
    FALSE, NULL, 30.2298893482, 55.3763576295,
    'استان کرمان، شهرستان شهربابک، روستای میمند',
    13, 1, NOW(), NOW()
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


-- 2) حذف تصاویر قبلی همین ۱۰ مکان
DELETE FROM place_images
WHERE place_id IN (
    SELECT place_id
    FROM places
    WHERE slug IN (
        'ganjali-khan-complex',
        'kerman-grand-bazaar',
        'jabalieh-dome',
        'moshtaghieh-complex',
        'moayedi-icehouse',
        'shazdeh-garden',
        'shah-nematollah-vali-shrine',
        'rayen-citadel',
        'bam-citadel',
        'meymand-historical-village'
    )
);


-- 3) ثبت تصاویر مکان‌ها
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    v.image_url,
    p.name,
    v.sort_order,
    v.sort_order = 1
FROM (
    VALUES
    ('ganjali-khan-complex', 'https://lh3.googleusercontent.com/grass-cs/AABkmLeWtTqvXOQYnxhTvuLzdUrtsb4wk9fKdEDUU_z_BydN9KqNDs6D-mMpxnVc3v2NfSwfDsID-g5CxjhSfRaWT-73I3bQ-MD4K2XF8dCCWWfSpyTJhz59xjM9sjWo-k24gFOuDvXmBmWebgs=w426-h240-k-no', 1),

    ('kerman-grand-bazaar', 'https://lh3.googleusercontent.com/grass-cs/AABkmLeG2QCD9iDFVkDr2h6XESUMi2sfrdIshNLm18_8a8HSl0gM2PBzolDF6JZ2RHu-Pn00iDelQfPUs-sZ_OCWgpPYt-6dNBXywv31xSZDggBVBWSkBZxBucLLPQPt4uuyIHIng3i6=w152-h86-k-no', 1),

    ('jabalieh-dome', 'https://images.openai.com/static-rsc-4/7IWI2OjurLqBWw9A7_e5THg5IQMP5SEQ5l3zTCFpcO3Fqmx-pfGR31i43a3V1aG8Mj-0z5g3tcgNI3Y6tfUOW1t-jd51qzrOcYMMdROHR2UBaVbfllOR-w3OzSDQmGRNdPRNyAsxto9XltUjCir4SbraBCNvxaMPDXDPI2x8WF4?purpose=inline', 1),

    ('moshtaghieh-complex', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFespsVnPoPxCCwpriNKuXhBXXfr_l4QZCtxiT6zu9yg&s=10', 1),
    ('moshtaghieh-complex', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1wEWg2KC4cL0D4t0orc77PskIrkErn1QzNcA43uW1ow&s=10', 2),

    ('moayedi-icehouse', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT6afG5i6Jb6smHhxRHmAnPYZwGLd7nNGkyxa6KsR6cyQ&s=10', 1),

    ('shazdeh-garden', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSREsgonyoQzP6gwUwMDsAKsisDul2ONWv2EMN-TvCoKQ&s=10', 1),

    ('shah-nematollah-vali-shrine', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAIevOU2-78lhZYa2ArKgbklXk0X6yd57twbBZowOjyA&s=10', 1),

    ('rayen-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRwd5k0APwb0Zewl7Ism0JVdv3kJavOA5k7euwA5WwcOw&s=10', 1),

    ('bam-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFPFeSxqMC_7CUPuutoHtgHqvAm5FCpnb-1zuVKIJZZQ&s=10', 1),
    ('bam-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQuP-fDIKfjKM6M1XgdarybhPUt3DRjNzq_HYTXRiJgVw&s=10', 2),
    ('bam-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRh2daXZDNFQiyH7GrMen3uB3iGBtvr-rUHPvdvS7Q2YQ&s=10', 3),

    ('meymand-historical-village', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRF6tBfSM4cA--fZLiUk__IZsQ7FPRVD7ASWEDCEJpISg&s=10', 1),
    ('meymand-historical-village', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjB4xvm0cKoOaregEHFGWxgNw17DksKhHcActCjmD-vA&s=10', 2)
) AS v(slug, image_url, sort_order)
JOIN places p ON p.slug = v.slug;


-- 4) افزودن امکانات در صورت نبودن
INSERT INTO amenities (name)
SELECT DISTINCT v.name
FROM (
    VALUES
    ('معماری تاریخی'),
    ('بازار سنتی'),
    ('حمام تاریخی'),
    ('کاروانسرا'),
    ('مسجد'),
    ('آرامگاه'),
    ('باغ ایرانی'),
    ('آب‌نما'),
    ('مناسب عکاسی'),
    ('روستای تاریخی'),
    ('خانه‌های صخره‌ای')
) AS v(name)
WHERE NOT EXISTS (
    SELECT 1 FROM amenities a WHERE a.name = v.name
);


-- 5) اتصال امکانات به مکان‌ها
INSERT INTO place_amenities (place_id, amenity_id, description)
SELECT
    p.place_id,
    a.amenity_id,
    NULL
FROM (
    VALUES
    ('ganjali-khan-complex', 'معماری تاریخی'),
    ('ganjali-khan-complex', 'بازار سنتی'),
    ('ganjali-khan-complex', 'حمام تاریخی'),
    ('ganjali-khan-complex', 'کاروانسرا'),
    ('ganjali-khan-complex', 'مسجد'),

    ('kerman-grand-bazaar', 'معماری تاریخی'),
    ('kerman-grand-bazaar', 'بازار سنتی'),

    ('jabalieh-dome', 'معماری تاریخی'),
    ('jabalieh-dome', 'مناسب عکاسی'),

    ('moshtaghieh-complex', 'معماری تاریخی'),
    ('moshtaghieh-complex', 'آرامگاه'),

    ('moayedi-icehouse', 'معماری تاریخی'),
    ('moayedi-icehouse', 'مناسب عکاسی'),

    ('shazdeh-garden', 'باغ ایرانی'),
    ('shazdeh-garden', 'آب‌نما'),
    ('shazdeh-garden', 'مناسب عکاسی'),

    ('shah-nematollah-vali-shrine', 'معماری تاریخی'),
    ('shah-nematollah-vali-shrine', 'آرامگاه'),
    ('shah-nematollah-vali-shrine', 'مسجد'),

    ('rayen-citadel', 'معماری تاریخی'),
    ('rayen-citadel', 'مناسب عکاسی'),

    ('bam-citadel', 'معماری تاریخی'),
    ('bam-citadel', 'مناسب عکاسی'),

    ('meymand-historical-village', 'روستای تاریخی'),
    ('meymand-historical-village', 'خانه‌های صخره‌ای'),
    ('meymand-historical-village', 'مناسب عکاسی')
) AS v(slug, amenity_name)
JOIN places p ON p.slug = v.slug
JOIN amenities a ON a.name = v.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities pa
    WHERE pa.place_id = p.place_id
      AND pa.amenity_id = a.amenity_id
);

COMMIT;


-- 6) بررسی نتیجه
SELECT
    p.place_id,
    p.name,
    c.name AS city,
    p.budget_level,
    COUNT(DISTINCT pi.image_id) AS image_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
WHERE p.slug IN (
    'ganjali-khan-complex',
    'kerman-grand-bazaar',
    'jabalieh-dome',
    'moshtaghieh-complex',
    'moayedi-icehouse',
    'shazdeh-garden',
    'shah-nematollah-vali-shrine',
    'rayen-citadel',
    'bam-citadel',
    'meymand-historical-village'
)
GROUP BY p.place_id, p.name, c.name, p.budget_level
ORDER BY p.place_id;
