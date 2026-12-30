-- 20_places_tehran.sql : مکان‌های تهران
SET client_encoding = 'UTF8';

BEGIN;

-- 1. Temporary table for Tehran places
CREATE TEMP TABLE rn_tehran_places (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    inside_city BOOLEAN NOT NULL,
    budget_level VARCHAR(30),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    address TEXT,
    city_name TEXT NOT NULL,
    category_name TEXT NOT NULL,
    image_url TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO rn_tehran_places VALUES

('golestan-palace',
 'کاخ گلستان',
 'مجموعه‌ای تاریخی در مرکز تهران با بناها، تالارها و تزئینات معماری دوره قاجار.',
 TRUE, NULL, 35.6803, 51.4205,
 'تهران، میدان ارگ، خیابان پانزده خرداد',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Golestan_Palace_Tehran.jpg'),

('niavaran-palace',
 'کاخ نیاوران',
 'مجموعه‌ای فرهنگی و تاریخی شامل کاخ‌ها و فضاهای باغی در شمال تهران.',
 TRUE, NULL, 35.8118, 51.4726,
 'تهران، میدان نیاوران، مجموعه فرهنگی تاریخی نیاوران',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Niavaran_palace.jpg'),

('saadabad-palace',
 'مجموعه سعدآباد',
 'مجموعه‌ای تاریخی شامل کاخ‌موزه‌ها و باغ‌های گسترده در شمال تهران.',
 TRUE, NULL, 35.8160, 51.4230,
 'تهران، دربند، مجموعه سعدآباد',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Saad_abad_garden.jpg'),

('azadi-tower',
 'برج آزادی',
 'بنای شاخص تهران با معماری تلفیقی از عناصر معماری ایرانی و سبک مدرن.',
 TRUE, NULL, 35.6997, 51.3378,
 'تهران، میدان آزادی',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Azadi_Tower%2C_Tehran.jpg'),

('darband-nature',
 'دربند',
 'منطقه‌ای کوهپایه‌ای در شمال تهران با مسیرهای پیاده‌روی و چشم‌انداز طبیعی.',
 TRUE, NULL, 35.8240, 51.4260,
 'تهران، میدان سربند، مسیر دربند',
 'تهران', 'طبیعت‌گردی',
 'https://safarjoore.com/wp-content/uploads/2026/07/15-65.jpg'),

('imamzadeh-saleh',
 'امامزاده صالح',
 'زیارتگاهی شناخته‌شده در میدان تجریش تهران.',
 TRUE, NULL, 35.8047, 51.4324,
 'تهران، میدان تجریش',
 'تهران', 'مذهبی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Imamzadeh_Saleh%2C_Tehran_08.jpg'),

('shah-abdol-azim',
 'حرم شاه عبدالعظیم',
 'مجموعه‌ای زیارتی و تاریخی در شهر ری با صحن‌ها و بناهای مذهبی.',
 TRUE, NULL, 35.5852, 51.4360,
 'شهر ری، میدان حرم',
 'ری', 'مذهبی',
 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSLr8SPx-ooisGCIbymzUuVRkyW1is70jOCErIKY4Wmzu8RJlY-Q0bIgRuS&s=10.jpg'),

('imam-mosque-tehran',
 'مسجد امام تهران',
 'مسجدی تاریخی در محدوده بازار بزرگ تهران با معماری سنتی ایرانی.',
 TRUE, NULL, 35.6759, 51.4215,
 'تهران، بازار بزرگ تهران',
 'تهران', 'مذهبی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Imam_Mosque_Tehran.jpg'),

('tajrish-bazaar',
 'بازار تجریش',
 'بازاری سنتی در شمال تهران با راسته‌های فروش محصولات غذایی، سوغات و کالاهای مختلف.',
 TRUE, NULL, 35.8050, 51.4330,
 'تهران، میدان تجریش',
 'تهران', 'خرید',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Tajrish_Bazaar_52796_07.jpg'),

('iran-mall',
 'ایران مال',
 'مجتمع تجاری و تفریحی بزرگ در غرب تهران با فروشگاه‌ها و فضاهای عمومی.',
 TRUE, 'luxury', 35.7550, 51.1950,
 'تهران، منطقه ۲۲، بزرگراه شهید خرازی',
 'تهران', 'خرید',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Iran_Mall.jpg'),

('milad-tower',
 'برج میلاد',
 'برج مخابراتی و گردشگری تهران با فضاهای بازدید و چشم‌انداز شهر.',
 TRUE, 'normal', 35.7448, 51.3753,
 'تهران، مجموعه برج میلاد',
 'تهران', 'تفریحی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Milad_Tower_Tehran.jpg'),

('tochal-telecabin',
 'تله‌کابین توچال',
 'مجموعه تفریحی و کوهستانی در شمال تهران با مسیر تله‌کابین.',
 TRUE, 'luxury', 35.8240, 51.4010,
 'تهران، ولنجک، مجموعه توچال',
 'تهران', 'تفریحی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Tochal_telecabin.jpg'),

('tabiat-bridge',
 'پل طبیعت',
 'پل پیاده‌روی چندسطحی در محدوده عباس‌آباد که دو پارک شهری را به هم متصل می‌کند.',
 TRUE, NULL, 35.7547, 51.4203,
 'تهران، اراضی عباس‌آباد، میان پارک طالقانی و پارک آب و آتش',
 'تهران', 'تفریحی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Tabiat_bridge_tehran.jpg'),

('naderi-cafe',
 'کافه نادری',
 'کافه‌ای قدیمی در تهران با پیشینه فرهنگی و ادبی.',
 TRUE, 'normal', 35.6950, 51.4140,
 'تهران، خیابان جمهوری، خیابان سی تیر',
 'تهران', 'کافه',
 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT1B1iSdfbRogMgKf2trmCM1MZF_3ktxnS63U4jCkeZWg&s=10.jpg'),

('lamiz-cafe',
 'کافه لمیز',
 'کافه‌ای با تمرکز بر نوشیدنی‌های قهوه و فضای نشستن.',
 TRUE, 'normal', 35.8080, 51.4270,
 'تهران، محدوده تجریش',
 'تهران', 'کافه',
 'https://cafegarditehran.com/wp-content/uploads/2024/04/2022-01-15.jpg'),

('nayeb-restaurant',
 'رستوران نایب',
 'رستورانی ایرانی با غذاهای سنتی و انواع کباب.',
 TRUE, 'luxury', 35.7360, 51.4090,
 'تهران، خیابان ولیعصر',
 'تهران', 'رستوران',
 'https://nayeb.com/Content/images/798/shortcutTab/4432/11.jpg');


-- 2. Validate existing cities and categories
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM rn_tehran_places d
        WHERE NOT EXISTS (
            SELECT 1
            FROM cities c
            JOIN provinces pr ON pr.province_id = c.province_id
            WHERE c.name = d.city_name
              AND pr.name = 'تهران'
        )
        OR NOT EXISTS (
            SELECT 1
            FROM place_categories pc
            WHERE pc.name = d.category_name
        )
    ) THEN
        RAISE EXCEPTION
        'Some cities or categories are missing from the base data';
    END IF;
END $$;


-- 3. Insert or update places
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
    category_id,
    created_at,
    updated_at
)
SELECT
    d.slug,
    d.name,
    d.description,
    d.inside_city,
    d.budget_level,
    d.latitude,
    d.longitude,
    d.address,
    c.city_id,
    pc.category_id,
    NOW(),
    NOW()
FROM rn_tehran_places d
JOIN provinces pr ON pr.name = 'تهران'
JOIN cities c
    ON c.province_id = pr.province_id
   AND c.name = d.city_name
JOIN place_categories pc
    ON pc.name = d.category_name
ON CONFLICT (slug)
DO UPDATE SET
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


-- 4. Insert images without deleting previous images
INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    d.image_url,
    'تصویر ' || p.name,
    COALESCE(
        (SELECT MAX(i.sort_order) + 1
         FROM place_images i
         WHERE i.place_id = p.place_id),
        0
    ),
    NOT EXISTS (
        SELECT 1
        FROM place_images i
        WHERE i.place_id = p.place_id
          AND i.is_cover = TRUE
    )
FROM rn_tehran_places d
JOIN places p ON p.slug = d.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images i
    WHERE i.place_id = p.place_id
      AND i.image_url = d.image_url
);


-- 5. Ensure cover image exists
UPDATE place_images i
SET is_cover = TRUE
FROM places p
JOIN rn_tehran_places d ON d.slug = p.slug
WHERE i.place_id = p.place_id
  AND i.image_url = d.image_url
  AND NOT EXISTS (
      SELECT 1
      FROM place_images x
      WHERE x.place_id = p.place_id
        AND x.is_cover = TRUE
  );


-- 6. Amenities: only names already present in base data
CREATE TEMP TABLE rn_tehran_amenities (
    slug TEXT,
    amenity_name TEXT,
    description TEXT,
    PRIMARY KEY (slug, amenity_name)
) ON COMMIT DROP;

INSERT INTO rn_tehran_amenities VALUES
('golestan-palace', 'معماری تاریخی', 'بناها و تزئینات معماری تاریخی'),
('golestan-palace', 'موزه', 'فضاهای نمایش آثار تاریخی'),

('niavaran-palace', 'معماری تاریخی', 'بناهای تاریخی مجموعه'),
('niavaran-palace', 'فضای سبز', 'باغ مجموعه'),

('saadabad-palace', 'موزه', 'کاخ‌موزه‌های مجموعه'),
('saadabad-palace', 'فضای سبز', 'فضای باغی مجموعه'),

('azadi-tower', 'معماری تاریخی', 'معماری شاخص برج'),
('azadi-tower', 'مناسب عکاسی', 'نمای برج و میدان'),

('darband-nature', 'مسیر پیاده‌روی', 'مسیرهای پیاده‌روی منطقه'),
('darband-nature', 'منطقه کوهستانی', 'قرارگیری در دامنه البرز'),
('darband-nature', 'چشم‌انداز طبیعی', 'چشم‌انداز کوهستانی'),

('imamzadeh-saleh', 'آرامگاه', 'زیارتگاه و آرامگاه'),
('imamzadeh-saleh', 'معماری تاریخی', 'معماری بنای زیارتگاه'),

('shah-abdol-azim', 'آرامگاه', 'مجموعه آرامگاهی'),
('shah-abdol-azim', 'معماری تاریخی', 'معماری بناهای مجموعه'),
('shah-abdol-azim', 'مسجد', 'فضاهای مذهبی مجموعه'),

('imam-mosque-tehran', 'مسجد', 'فضای عبادت'),
('imam-mosque-tehran', 'معماری تاریخی', 'معماری و تزئینات مسجد'),

('tajrish-bazaar', 'بازار سنتی', 'راسته‌ها و حجره‌های بازار'),
('tajrish-bazaar', 'فروشگاه', 'واحدهای فروشگاهی'),

('iran-mall', 'مرکز خرید', 'مجموعه تجاری'),
('iran-mall', 'فروشگاه', 'واحدهای فروشگاهی'),

('milad-tower', 'مناسب عکاسی', 'چشم‌انداز برج و شهر'),
('milad-tower', 'فضای خانوادگی', 'فضاهای بازدید و تفریح'),

('tochal-telecabin', 'منطقه کوهستانی', 'قرارگیری در دامنه توچال'),
('tochal-telecabin', 'چشم‌انداز طبیعی', 'چشم‌انداز ارتفاعات'),

('tabiat-bridge', 'مسیر پیاده‌روی', 'مسیر پیاده‌روی پل'),
('tabiat-bridge', 'مناسب عکاسی', 'نمای معماری و فضای شهری'),

('naderi-cafe', 'قهوه', 'نوشیدنی‌های قهوه'),
('naderi-cafe', 'فضای نشستن', 'فضای نشستن کافه'),

('lamiz-cafe', 'قهوه', 'نوشیدنی‌های قهوه'),
('lamiz-cafe', 'نوشیدنی گرم', 'نوشیدنی‌های گرم'),

('nayeb-restaurant', 'غذای ایرانی', 'غذاهای ایرانی و کباب'),
('nayeb-restaurant', 'فضای نشستن', 'فضای غذاخوری');


-- 7. Link existing amenities to places
INSERT INTO place_amenities (
    place_id,
    amenity_id,
    description
)
SELECT
    p.place_id,
    a.amenity_id,
    d.description
FROM rn_tehran_amenities d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities pa
    WHERE pa.place_id = p.place_id
      AND pa.amenity_id = a.amenity_id
);


-- 8. Update descriptions of existing links
UPDATE place_amenities pa
SET description = d.description
FROM rn_tehran_amenities d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE pa.place_id = p.place_id
  AND pa.amenity_id = a.amenity_id;


-- 9. Verify inserted Tehran places
SELECT
    p.name,
    c.name AS city,
    pc.name AS category,
    p.budget_level,
    p.latitude,
    p.longitude,
    COUNT(DISTINCT pi.image_id) AS image_count,
    COUNT(DISTINCT pa.amenity_id) AS amenity_count
FROM rn_tehran_places d
JOIN places p ON p.slug = d.slug
JOIN cities c ON c.city_id = p.city_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
LEFT JOIN place_amenities pa ON pa.place_id = p.place_id
GROUP BY
    p.place_id,
    p.name,
    c.name,
    pc.name,
    p.budget_level,
    p.latitude,
    p.longitude
ORDER BY pc.name, p.name;

COMMIT;
