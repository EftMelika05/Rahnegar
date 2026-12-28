-- 10_places_base.sql : استان‌ها، شهرها، دسته‌بندی‌ها، امکانات
SET client_encoding = 'UTF8';

-- Rahnegar | 01 - Base Seed Data
-- PostgreSQL / pgAdmin Query Tool

BEGIN;

-- =====================================================
-- 1. PROVINCES
-- =====================================================

INSERT INTO provinces (name)
VALUES
    ('کرمان'),
    ('تهران'),
    ('اصفهان'),
    ('خراسان رضوی'),
    ('فارس'),
    ('آذربایجان شرقی'),
    ('یزد'),
    ('گیلان')
ON CONFLICT (name) DO NOTHING;


-- =====================================================
-- 2. CITIES
-- =====================================================

INSERT INTO cities (province_id, name, is_provincial_capital)
SELECT
    p.province_id,
    v.city_name,
    v.is_provincial_capital
FROM (
    VALUES

    -- Kerman
    ('کرمان', 'کرمان', TRUE),
    ('کرمان', 'ماهان', FALSE),
    ('کرمان', 'بم', FALSE),
    ('کرمان', 'راین', FALSE),
    ('کرمان', 'شهداد', FALSE),
    ('کرمان', 'سیرجان', FALSE),
    ('کرمان', 'رفسنجان', FALSE),
    ('کرمان', 'شهربابک', FALSE),
    ('کرمان', 'راور', FALSE),
    ('کرمان', 'جوپار', FALSE),
    ('کرمان', 'سیرچ', FALSE),
    ('کرمان', 'کشیت', FALSE),
    ('کرمان', 'دهبکری', FALSE),
    ('کرمان', 'اختیارآباد', FALSE),
    ('کرمان', 'شفیع‌آباد', FALSE),
    ('کرمان', 'میمند', FALSE),
    ('کرمان', 'جیرفت', FALSE),
    ('کرمان', 'زرند', FALSE),
    ('کرمان', 'بردسیر', FALSE),
    ('کرمان', 'بافت', FALSE),

    -- Tehran
    ('تهران', 'تهران', TRUE),
    ('تهران', 'ری', FALSE),
    ('تهران', 'اسلامشهر', FALSE),
    ('تهران', 'شهریار', FALSE),
    ('تهران', 'ورامین', FALSE),
    ('تهران', 'دماوند', FALSE),
    ('تهران', 'پردیس', FALSE),
    ('تهران', 'پاکدشت', FALSE),

    -- Isfahan
    ('اصفهان', 'اصفهان', TRUE),
    ('اصفهان', 'کاشان', FALSE),
    ('اصفهان', 'نجف‌آباد', FALSE),
    ('اصفهان', 'خمینی‌شهر', FALSE),
    ('اصفهان', 'شهرضا', FALSE),
    ('اصفهان', 'نایین', FALSE),
    ('اصفهان', 'نطنز', FALSE),
    ('اصفهان', 'گلپایگان', FALSE),
    ('اصفهان', 'خوانسار', FALSE),
    ('اصفهان', 'سمیرم', FALSE),
    ('اصفهان', 'اردستان', FALSE),

    -- Razavi Khorasan
    ('خراسان رضوی', 'مشهد', TRUE),
    ('خراسان رضوی', 'نیشابور', FALSE),
    ('خراسان رضوی', 'سبزوار', FALSE),
    ('خراسان رضوی', 'تربت حیدریه', FALSE),
    ('خراسان رضوی', 'تربت جام', FALSE),
    ('خراسان رضوی', 'قوچان', FALSE),
    ('خراسان رضوی', 'کاشمر', FALSE),
    ('خراسان رضوی', 'گناباد', FALSE),
    ('خراسان رضوی', 'تایباد', FALSE),
    ('خراسان رضوی', 'خواف', FALSE),
    ('خراسان رضوی', 'سرخس', FALSE),

    -- Fars
    ('فارس', 'شیراز', TRUE),
    ('فارس', 'مرودشت', FALSE),
    ('فارس', 'کازرون', FALSE),
    ('فارس', 'جهرم', FALSE),
    ('فارس', 'فسا', FALSE),
    ('فارس', 'داراب', FALSE),
    ('فارس', 'لار', FALSE),
    ('فارس', 'آباده', FALSE),
    ('فارس', 'فیروزآباد', FALSE),
    ('فارس', 'نی‌ریز', FALSE),
    ('فارس', 'استهبان', FALSE),

    -- East Azerbaijan
    ('آذربایجان شرقی', 'تبریز', TRUE),
    ('آذربایجان شرقی', 'مراغه', FALSE),
    ('آذربایجان شرقی', 'مرند', FALSE),
    ('آذربایجان شرقی', 'اهر', FALSE),
    ('آذربایجان شرقی', 'میانه', FALSE),
    ('آذربایجان شرقی', 'شبستر', FALSE),
    ('آذربایجان شرقی', 'بناب', FALSE),
    ('آذربایجان شرقی', 'سراب', FALSE),
    ('آذربایجان شرقی', 'جلفا', FALSE),

    -- Yazd
    ('یزد', 'یزد', TRUE),
    ('یزد', 'میبد', FALSE),
    ('یزد', 'اردکان', FALSE),
    ('یزد', 'مهریز', FALSE),
    ('یزد', 'تفت', FALSE),
    ('یزد', 'بافق', FALSE),
    ('یزد', 'ابرکوه', FALSE),
    ('یزد', 'اشکذر', FALSE),

    -- Gilan
    ('گیلان', 'رشت', TRUE),
    ('گیلان', 'بندرانزلی', FALSE),
    ('گیلان', 'لاهیجان', FALSE),
    ('گیلان', 'آستارا', FALSE),
    ('گیلان', 'تالش', FALSE),
    ('گیلان', 'لنگرود', FALSE),
    ('گیلان', 'رودسر', FALSE),
    ('گیلان', 'رودبار', FALSE),
    ('گیلان', 'فومن', FALSE),
    ('گیلان', 'صومعه‌سرا', FALSE),
    ('گیلان', 'آستانه اشرفیه', FALSE),
    ('گیلان', 'ماسال', FALSE)

) AS v(province_name, city_name, is_provincial_capital)

JOIN provinces p
    ON p.name = v.province_name

ON CONFLICT (province_id, name)
DO UPDATE SET
    is_provincial_capital = EXCLUDED.is_provincial_capital;


-- =====================================================
-- 3. PLACE CATEGORIES
-- These categories are also used as daily trip themes.
-- =====================================================

INSERT INTO place_categories (name)
VALUES
    ('آثار تاریخی'),
    ('طبیعت‌گردی'),
    ('رستوران'),
    ('کافه'),
    ('خرید'),
    ('تفریحی'),
    ('مذهبی'),
    ('روستا')
ON CONFLICT (name) DO NOTHING;


-- =====================================================
-- 4. AMENITIES
-- =====================================================

INSERT INTO amenities (name)
SELECT v.name
FROM (VALUES
    ('معماری تاریخی'),
    ('موزه'),
    ('بازار سنتی'),
    ('حمام تاریخی'),
    ('کاروانسرا'),
    ('مسجد'),
    ('آرامگاه'),
    ('آتشکده'),
    ('باغ ایرانی'),
    ('آب‌نما'),
    ('فضای سبز'),
    ('چشم‌انداز طبیعی'),
    ('آبشار'),
    ('چشمه آب گرم'),
    ('مسیر پیاده‌روی'),
    ('مناسب عکاسی'),
    ('امکانات پیک‌نیک'),
    ('منطقه کوهستانی'),
    ('کویر'),
    ('روستای تاریخی'),
    ('خانه‌های صخره‌ای'),
    ('غذای ایرانی'),
    ('غذای محلی'),
    ('نوشیدنی گرم'),
    ('قهوه'),
    ('فضای نشستن'),
    ('فروشگاه'),
    ('مرکز خرید'),
    ('پارک شهری'),
    ('فضای خانوادگی')
) AS v(name)

WHERE NOT EXISTS (
    SELECT 1
    FROM amenities a
    WHERE a.name = v.name
);

COMMIT;


-- =====================================================
-- 5. VERIFICATION
-- =====================================================

-- Provinces and city counts
SELECT
    p.name AS province,
    COUNT(c.city_id) AS city_count
FROM provinces p
LEFT JOIN cities c
    ON c.province_id = p.province_id
GROUP BY p.province_id, p.name
ORDER BY p.name;


-- Place categories
SELECT category_id, name
FROM place_categories
ORDER BY category_id;


-- Amenities
SELECT *
FROM amenities
ORDER BY name;


-- Daily plan categories relationship
SELECT
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS referenced_table,
    ccu.column_name AS referenced_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'daily_plan_theme_categories'
  AND tc.constraint_type = 'FOREIGN KEY';
