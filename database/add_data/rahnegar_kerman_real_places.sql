-- Rahnegar: realistic seed data for the Places section
-- PostgreSQL / pgAdmin Query Tool
-- Safe to run again: province/cities/categories/places are upserted;
-- images, amenities and theme links are inserted only when missing.
-- No users, reviews, plans, or fake ratings are created.

BEGIN;

-- 1) Province
INSERT INTO provinces (name)
VALUES ('کرمان')
ON CONFLICT (name) DO NOTHING;

-- 2) Cities used by the sample destinations
INSERT INTO cities (province_id, name, is_provincial_capital)
SELECT p.province_id, v.name, v.is_provincial_capital
FROM provinces p
CROSS JOIN (
    VALUES
        ('کرمان', TRUE),
        ('ماهان', FALSE),
        ('بم', FALSE),
        ('راین', FALSE),
        ('شهداد', FALSE)
) AS v(name, is_provincial_capital)
WHERE p.name = 'کرمان'
ON CONFLICT (province_id, name)
DO UPDATE SET is_provincial_capital = EXCLUDED.is_provincial_capital;

-- 3) Categories
INSERT INTO place_categories (name)
VALUES
    ('آثار تاریخی'),
    ('باغ و بوستان'),
    ('طبیعت‌گردی')
ON CONFLICT (name) DO NOTHING;

-- 4) Places
-- These destinations have no budget-level classification in this seed data.
-- NULL means no visit-cost level is assigned; in the API, such places are
-- included for every selected budget filter (economical/normal/luxury).
-- Do not infer or fabricate ticket prices from this field.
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
    CURRENT_TIMESTAMP,
    CURRENT_TIMESTAMP
FROM (
    VALUES
    (
        'ganjali-khan-complex',
        'مجموعه گنجعلی‌خان',
        'مجموعه گنجعلی‌خان در مرکز تاریخی کرمان و در دوره صفوی به فرمان گنجعلی‌خان شکل گرفت. این مجموعه شامل میدان، بازار، مسجد، مدرسه، آب‌انبار، ضرابخانه و حمام تاریخی است. حمام گنجعلی‌خان امروزه به موزه مردم‌شناسی تبدیل شده است.',
        'کرمان',
        'آثار تاریخی',
        TRUE,
        NULL,
        30.290303,
        57.077856,
        'کرمان، مرکز تاریخی شهر، میدان گنجعلی‌خان و بازار بزرگ، ایران'
    ),
    (
        'gonbad-jabaliyeh',
        'گنبد جبلیه',
        'گنبد جبلیه بنایی تاریخی در شرق کرمان است که با پلان هشت‌ضلعی و دیوارهای سنگی شناخته می‌شود. گنبد آجری بر فراز بدنه سنگی قرار گرفته و این بنا امروزه به‌عنوان موزه سنگ نیز شناخته می‌شود.',
        'کرمان',
        'آثار تاریخی',
        TRUE,
        NULL,
        30.292339,
        57.116800,
        'کرمان، شرق شهر، محدوده گنبد جبلیه، ایران'
    ),
    (
        'shazdeh-garden-mahan',
        'باغ شاهزاده ماهان',
        'باغ شاهزاده ماهان نمونه‌ای شاخص از باغ ایرانی در دوره قاجار است. مسیر طولی باغ با حوض‌ها و آب‌نماهای پلکانی در امتداد شیب زمین شکل گرفته و عمارت باغ در بخش بالایی آن قرار دارد. این باغ بخشی از پرونده ثبت جهانی «باغ ایرانی» در فهرست میراث جهانی یونسکو است.',
        'ماهان',
        'باغ و بوستان',
        FALSE,
        NULL,
        30.025000,
        57.283056,
        'استان کرمان، نزدیک ماهان، جاده کرمان به بم، باغ شاهزاده، ایران'
    ),
    (
        'arg-e-bam',
        'ارگ بم',
        'ارگ بم نمونه برجسته‌ای از یک شهر استحکامی تاریخی در حاشیه فلات ایران است. ساخت‌وساز آن با خشت خام، آجرهای آفتاب‌خشک و روش چینه انجام شده و شکل‌گیری واحه تاریخی بم با سامانه‌های سنتی قنات پیوند داشته است. ارگ بم کانون اصلی منظر فرهنگی بم و میراث جهانی یونسکو است.',
        'بم',
        'آثار تاریخی',
        TRUE,
        NULL,
        29.116833,
        58.368472,
        'استان کرمان، شهر بم، ارگ تاریخی بم، ایران'
    ),
    (
        'rayen-citadel',
        'ارگ راین',
        'ارگ راین دژی تاریخی و خشتی در شهر راین، در جنوب استان کرمان است. حصار بلند، برج‌های دیده‌بانی و بقایای فضاهای درونی آن نمونه‌ای از معماری دفاعی و سکونتگاه‌های خشتی منطقه را نشان می‌دهد.',
        'راین',
        'آثار تاریخی',
        TRUE,
        NULL,
        29.593378,
        57.438261,
        'استان کرمان، شهر راین، ارگ تاریخی راین، ایران'
    ),
    (
        'shahdad-kaluts',
        'کلوت‌های شهداد',
        'کلوت‌های شهداد از چشم‌اندازهای شاخص بیابان لوت در استان کرمان هستند. این پشته‌ها و دیواره‌های طبیعی بر اثر فرسایش بادی شکل گرفته‌اند و در امتداد دشت لوت، راهروها و برجستگی‌های گسترده‌ای ایجاد می‌کنند. این محدوده بخشی از چشم‌انداز طبیعی بیابان لوت است که در سال ۲۰۱۶ در فهرست میراث جهانی یونسکو ثبت شد.',
        'شهداد',
        'طبیعت‌گردی',
        FALSE,
        NULL,
        30.530000,
        58.221944,
        'استان کرمان، شمال‌غرب پهنه کلوت‌های شهداد، بیابان لوت، ایران'
    )
) AS d(
    slug, name, description, city_name, category_name,
    inside_city, budget_level, latitude, longitude, address
)
JOIN provinces pr
    ON pr.name = 'کرمان'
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
    updated_at = CURRENT_TIMESTAMP;

-- 5) Images: two images for each place (cover + gallery image)
WITH image_data(slug, image_url, alt_text, sort_order, is_cover) AS (
    VALUES
    ('ganjali-khan-complex', 'https://commons.wikimedia.org/wiki/Special:FilePath/Ganjali%20Khan%20Complex%2C%20Kerman.jpg?width=1280', 'نمایی از مجموعه گنجعلی‌خان در کرمان', 0, TRUE),
    ('ganjali-khan-complex', 'https://commons.wikimedia.org/wiki/Special:FilePath/Ganjali%20Khan%20Complex%2C%20Kerman%2001.jpg?width=1280', 'بخش دیگری از معماری مجموعه گنجعلی‌خان', 1, FALSE),

    ('gonbad-jabaliyeh', 'https://commons.wikimedia.org/wiki/Special:FilePath/Jabaliyeh%20Dome.jpg?width=1280', 'نمای بیرونی گنبد جبلیه در کرمان', 0, TRUE),
    ('gonbad-jabaliyeh', 'https://commons.wikimedia.org/wiki/Special:FilePath/Jabalieh%20-%20Gabri%20Dome.jpg?width=1280', 'نمای دیگری از بنای سنگی گنبد جبلیه', 1, FALSE),

    ('shazdeh-garden-mahan', 'https://commons.wikimedia.org/wiki/Special:FilePath/Shazdeh%20Garden.jpg?width=1280', 'آب‌نماها و محور مرکزی باغ شاهزاده ماهان', 0, TRUE),
    ('shazdeh-garden-mahan', 'https://commons.wikimedia.org/wiki/Special:FilePath/Shazdeh%20Mahan%20Garden%2C%20Kerman%2C%20Iran%20%2841041072610%29.jpg?width=1280', 'نمایی از باغ ایرانی شاهزاده ماهان', 1, FALSE),

    ('arg-e-bam', 'https://commons.wikimedia.org/wiki/Special:FilePath/Arg-e%20Bam%20Spring%202025%2001.jpg?width=1280', 'نمایی از ارگ بم پس از مرمت', 0, TRUE),
    ('arg-e-bam', 'https://commons.wikimedia.org/wiki/Special:FilePath/Arg-e%20Bam%20Spring%202025%2002.jpg?width=1280', 'بخش دیگری از بافت خشتی ارگ بم', 1, FALSE),

    ('rayen-citadel', 'https://commons.wikimedia.org/wiki/Special:FilePath/Rayen%20Citadel.jpg?width=1280', 'نمایی از ارگ تاریخی راین', 0, TRUE),
    ('rayen-citadel', 'https://commons.wikimedia.org/wiki/Special:FilePath/Rayen%20Castle%20Kerman%20Province%2002.jpg?width=1280', 'حصار و برج‌های ارگ راین', 1, FALSE),

    ('shahdad-kaluts', 'https://commons.wikimedia.org/wiki/Special:FilePath/Kaluts%20of%20Shahdad.jpg?width=1280', 'چشم‌انداز کلوت‌های شهداد در بیابان لوت', 0, TRUE),
    ('shahdad-kaluts', 'https://commons.wikimedia.org/wiki/Special:FilePath/2020-01-02%20Iran%2C%20Kerman%2C%20Dasht-e%20Lut%20DSC%209973%20DxO.jpg?width=1280', 'سازندهای فرسایشی کلوت در دشت لوت', 1, FALSE)
)
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover, created_at
)
SELECT
    p.place_id,
    d.image_url,
    d.alt_text,
    d.sort_order,
    d.is_cover,
    CURRENT_TIMESTAMP
FROM image_data d
JOIN places p ON p.slug = d.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images existing_image
    WHERE existing_image.place_id = p.place_id
      AND existing_image.image_url = d.image_url
);

-- 6) Amenities / features shown on the place detail page
WITH amenity_data(name) AS (
    VALUES
        ('میدان تاریخی'),
        ('بازار سنتی'),
        ('حمام تاریخی و موزه مردم‌شناسی'),
        ('معماری و کاشی‌کاری صفوی'),
        ('بنای هشت‌ضلعی سنگی'),
        ('گنبد آجری'),
        ('موزه سنگ'),
        ('باغ ایرانی پلکانی'),
        ('آب‌نماها و حوض‌های پلکانی'),
        ('عمارت و سردر تاریخی'),
        ('درختان سرو و فضای سبز'),
        ('حصار و برج‌های دفاعی'),
        ('بافت خشتی و چینه‌ای'),
        ('بخش حکومتی ارگ'),
        ('سامانه قنات تاریخی'),
        ('دژ خشتی'),
        ('برج‌های دیده‌بانی'),
        ('بافت تاریخی درون ارگ'),
        ('کلوت‌ها و یاردانگ‌های فرسایشی'),
        ('راهروهای طبیعی میان کلوت‌ها'),
        ('چشم‌انداز بیابان لوت'),
        ('مناسب برای عکاسی منظره')
)
INSERT INTO amenities (name)
SELECT d.name
FROM amenity_data d
WHERE NOT EXISTS (
    SELECT 1 FROM amenities a WHERE a.name = d.name
);

WITH place_amenity_data(slug, amenity_name, description) AS (
    VALUES
    ('ganjali-khan-complex', 'میدان تاریخی', 'میدان مرکزی مجموعه صفوی که بناهای اصلی پیرامون آن قرار گرفته‌اند.'),
    ('ganjali-khan-complex', 'بازار سنتی', 'مجموعه در قلب بازار تاریخی کرمان قرار دارد.'),
    ('ganjali-khan-complex', 'حمام تاریخی و موزه مردم‌شناسی', 'حمام گنجعلی‌خان امروزه به موزه مردم‌شناسی تبدیل شده است.'),
    ('ganjali-khan-complex', 'معماری و کاشی‌کاری صفوی', 'تزئینات کاشی‌کاری و معماری دوره صفوی از ویژگی‌های مجموعه است.'),

    ('gonbad-jabaliyeh', 'بنای هشت‌ضلعی سنگی', 'بدنه اصلی بنا از سنگ ساخته شده و پلان آن هشت‌ضلعی است.'),
    ('gonbad-jabaliyeh', 'گنبد آجری', 'گنبد آجری بر فراز بدنه سنگی بنا قرار گرفته است.'),
    ('gonbad-jabaliyeh', 'موزه سنگ', 'درون بنا به نمایش سنگ‌نوشته‌ها و آثار سنگی اختصاص دارد.'),

    ('shazdeh-garden-mahan', 'باغ ایرانی پلکانی', 'محور طولی باغ در امتداد شیب طبیعی زمین طراحی شده است.'),
    ('shazdeh-garden-mahan', 'آب‌نماها و حوض‌های پلکانی', 'آب در امتداد محور مرکزی باغ از حوض‌ها و آب‌نماهای پلکانی عبور می‌کند.'),
    ('shazdeh-garden-mahan', 'عمارت و سردر تاریخی', 'ساختمان ورودی و عمارت انتهایی از عناصر اصلی ساختار باغ هستند.'),
    ('shazdeh-garden-mahan', 'درختان سرو و فضای سبز', 'ردیف درختان بلند در امتداد محور اصلی باغ قرار گرفته‌اند.'),

    ('arg-e-bam', 'حصار و برج‌های دفاعی', 'ساختار ارگ شامل حصار پیرامونی و برج‌های دیده‌بانی است.'),
    ('arg-e-bam', 'بافت خشتی و چینه‌ای', 'در ساخت بناها از خشت خام، آجر آفتاب‌خشک و روش چینه استفاده شده است.'),
    ('arg-e-bam', 'بخش حکومتی ارگ', 'بخش حکومتی در قسمت مرتفع‌تر مجموعه قرار دارد.'),
    ('arg-e-bam', 'سامانه قنات تاریخی', 'قنات‌ها بخشی از منظر فرهنگی و تاریخ شکل‌گیری واحه بم هستند.'),

    ('rayen-citadel', 'دژ خشتی', 'ارگ راین نمونه‌ای از دژهای تاریخی ساخته‌شده با مصالح خشتی است.'),
    ('rayen-citadel', 'برج‌های دیده‌بانی', 'برج‌ها و حصار پیرامونی در ساختار دفاعی ارگ دیده می‌شوند.'),
    ('rayen-citadel', 'بافت تاریخی درون ارگ', 'درون حصار، بقایای فضاهای سکونتی و بخش‌های مختلف ارگ قرار دارند.'),

    ('shahdad-kaluts', 'کلوت‌ها و یاردانگ‌های فرسایشی', 'این پشته‌ها و ردیف‌های برجسته بر اثر فرسایش بادی شکل گرفته‌اند.'),
    ('shahdad-kaluts', 'راهروهای طبیعی میان کلوت‌ها', 'فرسایش، گذرگاه‌ها و راهروهایی میان برجستگی‌های طبیعی ایجاد کرده است.'),
    ('shahdad-kaluts', 'چشم‌انداز بیابان لوت', 'کلوت‌ها بخشی از چشم‌انداز طبیعی بیابان لوت هستند.'),
    ('shahdad-kaluts', 'مناسب برای عکاسی منظره', 'فرم‌های زمین‌شناختی و چشم‌انداز باز منطقه سوژه مناسبی برای عکاسی طبیعت هستند.')
)
INSERT INTO place_amenities (place_id, amenity_id, description)
SELECT p.place_id, a.amenity_id, d.description
FROM place_amenity_data d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities existing_link
    WHERE existing_link.place_id = p.place_id
      AND existing_link.amenity_id = a.amenity_id
);

-- 7) Theme categories and place-theme links
WITH theme_data(title) AS (
    VALUES
        ('تاریخ و معماری'),
        ('بازار و فرهنگ'),
        ('موزه و فرهنگ'),
        ('باغ ایرانی'),
        ('میراث جهانی'),
        ('قلعه و ارگ'),
        ('طبیعت و کویر'),
        ('عکاسی منظره')
)
INSERT INTO theme_categories (title)
SELECT d.title
FROM theme_data d
WHERE NOT EXISTS (
    SELECT 1 FROM theme_categories t WHERE t.title = d.title
);

WITH place_theme_data(slug, theme_title) AS (
    VALUES
        ('ganjali-khan-complex', 'تاریخ و معماری'),
        ('ganjali-khan-complex', 'بازار و فرهنگ'),
        ('gonbad-jabaliyeh', 'تاریخ و معماری'),
        ('gonbad-jabaliyeh', 'موزه و فرهنگ'),
        ('shazdeh-garden-mahan', 'باغ ایرانی'),
        ('shazdeh-garden-mahan', 'میراث جهانی'),
        ('arg-e-bam', 'تاریخ و معماری'),
        ('arg-e-bam', 'میراث جهانی'),
        ('arg-e-bam', 'قلعه و ارگ'),
        ('rayen-citadel', 'تاریخ و معماری'),
        ('rayen-citadel', 'قلعه و ارگ'),
        ('shahdad-kaluts', 'طبیعت و کویر'),
        ('shahdad-kaluts', 'میراث جهانی'),
        ('shahdad-kaluts', 'عکاسی منظره')
)
INSERT INTO place_theme_categories (place_id, theme_id)
SELECT p.place_id, t.theme_id
FROM place_theme_data d
JOIN places p ON p.slug = d.slug
JOIN theme_categories t ON t.title = d.theme_title
WHERE NOT EXISTS (
    SELECT 1
    FROM place_theme_categories existing_link
    WHERE existing_link.place_id = p.place_id
      AND existing_link.theme_id = t.theme_id
);

-- 8) Verification summary before commit
SELECT
    p.place_id,
    p.slug,
    p.name,
    c.name AS city_name,
    pc.name AS category_name,
    p.inside_city,
    p.budget_level,
    p.latitude,
    p.longitude,
    COUNT(DISTINCT pi.image_id) AS image_count,
    COUNT(DISTINCT pa.amenity_id) AS feature_count,
    COUNT(DISTINCT pt.theme_id) AS theme_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
LEFT JOIN place_amenities pa ON pa.place_id = p.place_id
LEFT JOIN place_theme_categories pt ON pt.place_id = p.place_id
WHERE p.slug IN (
    'ganjali-khan-complex',
    'gonbad-jabaliyeh',
    'shazdeh-garden-mahan',
    'arg-e-bam',
    'rayen-citadel',
    'shahdad-kaluts'
)
GROUP BY p.place_id, p.slug, p.name, c.name, pc.name,
         p.inside_city, p.budget_level, p.latitude, p.longitude
ORDER BY p.name;

COMMIT;

-- The old test record 'rahnegar-test-place' is intentionally NOT deleted here.
-- After confirming the new records work, it can be removed separately if desired.
