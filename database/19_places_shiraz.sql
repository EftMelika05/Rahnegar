-- 19_places_shiraz.sql : باغ ارم شیراز
SET client_encoding = 'UTF8';

DO $$
DECLARE
    v_place_id BIGINT;
    v_city_id BIGINT;
    v_category_id BIGINT;
    v_cover_url TEXT := 'https://commons.wikimedia.org/wiki/Special:FilePath/DJI_0021%280%29.jpg';
BEGIN
    -- Find Shiraz in Fars province
    SELECT c.city_id
    INTO v_city_id
    FROM cities c
    JOIN provinces p ON p.province_id = c.province_id
    WHERE p.name = 'فارس'
      AND c.name = 'شیراز';

    IF v_city_id IS NULL THEN
        RAISE EXCEPTION 'شهر شیراز در استان فارس در جدول cities پیدا نشد.';
    END IF;

    -- Find historical category
    SELECT category_id
    INTO v_category_id
    FROM place_categories
    WHERE name = 'آثار تاریخی';

    IF v_category_id IS NULL THEN
        RAISE EXCEPTION 'دسته‌بندی آثار تاریخی در جدول place_categories پیدا نشد.';
    END IF;

    -- Insert amenities if they do not exist
    INSERT INTO amenities (name)
    VALUES
        ('فضای سبز'),
        ('مسیر پیاده‌روی'),
        ('آب‌نما و حوض'),
        ('عمارت تاریخی'),
        ('باغ گیاه‌شناسی')
    ON CONFLICT (name) DO NOTHING;

    -- Insert or update the place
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
    VALUES (
        'eram-garden-shiraz',
        'باغ ارم',
        'باغ ارم یکی از باغ‌های تاریخی و مشهور شیراز و از نمونه‌های برجسته باغ ایرانی است. این مجموعه با عمارت تاریخی قاجاری، حوض و آب‌نما، مسیرهای منظم، درختان بلند سرو و مجموعه متنوعی از گل‌ها و گیاهان شناخته می‌شود. باغ ارم بخشی از پرونده ثبت جهانی باغ ایرانی در یونسکو است و امروزه کارکرد باغ گیاه‌شناسی نیز دارد. وجود عمارت مرکزی، محورهای باغ‌آرایی و پوشش گیاهی متنوع، این مکان را به یکی از جاذبه‌های مهم فرهنگی و گردشگری شیراز تبدیل کرده است.',
        TRUE,
        'economical',
        29.63583,
        52.52528,
        'استان فارس، شیراز، بلوار ارم، نزدیک دانشگاه شیراز',
        v_city_id,
        v_category_id
    )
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
        updated_at = CURRENT_TIMESTAMP
    RETURNING place_id INTO v_place_id;

    -- Insert three images if they are not already registered
    INSERT INTO place_images (
        place_id, image_url, alt_text, sort_order, is_cover
    )
    SELECT
        v_place_id,
        img.image_url,
        img.alt_text,
        img.sort_order,
        img.sort_order = 1
    FROM (
        VALUES
        (
            'https://commons.wikimedia.org/wiki/Special:FilePath/DJI_0021%280%29.jpg',
            'نمای عمارت باغ ارم شیراز',
            1
        ),
        (
            'https://commons.wikimedia.org/wiki/Special:FilePath/0A1A7639_Panorama_%282%29.jpg',
            'نمای باغ و فضای سبز باغ ارم',
            2
        ),
        (
            'https://commons.wikimedia.org/wiki/Special:FilePath/%28%28%28%D8%A8%D8%A7%D8%BA%20%D8%A7%D8%B1%D9%85%20%D8%B4%DB%8C%D8%B1%D8%A7%D8%B2%29%29%29%20-%20panoramio.jpg',
            'نمای دیگر از باغ ارم',
            3
        )
    ) AS img(image_url, alt_text, sort_order)
    WHERE NOT EXISTS (
        SELECT 1
        FROM place_images pi
        WHERE pi.place_id = v_place_id
          AND pi.image_url = img.image_url
    );

    -- Set exactly one cover image
    UPDATE place_images
    SET
        is_cover = (image_url = v_cover_url),
        sort_order = CASE
            WHEN image_url = v_cover_url THEN 1
            ELSE sort_order
        END
    WHERE place_id = v_place_id;

    -- Connect amenities to the place
    INSERT INTO place_amenities (place_id, amenity_id, description)
    SELECT
        v_place_id,
        a.amenity_id,
        CASE a.name
            WHEN 'فضای سبز' THEN 'فضای سبز و پوشش گیاهی متنوع در محوطه باغ'
            WHEN 'مسیر پیاده‌روی' THEN 'مسیرهای پیاده‌روی در امتداد محورهای باغ'
            WHEN 'آب‌نما و حوض' THEN 'حوض و آب‌نما در محوطه مرکزی باغ'
            WHEN 'عمارت تاریخی' THEN 'عمارت تاریخی با معماری دوره قاجار'
            WHEN 'باغ گیاه‌شناسی' THEN 'مجموعه متنوعی از درختان، گل‌ها و گیاهان'
        END
    FROM amenities a
    WHERE a.name IN (
        'فضای سبز',
        'مسیر پیاده‌روی',
        'آب‌نما و حوض',
        'عمارت تاریخی',
        'باغ گیاه‌شناسی'
    )
    ON CONFLICT (place_id, amenity_id)
    DO UPDATE SET description = EXCLUDED.description;

    RAISE NOTICE 'Eram Garden inserted/updated. place_id = %', v_place_id;
END $$;

-- Verify inserted data
SELECT
    p.name,
    p.description,
    p.address,
    p.latitude,
    p.longitude,
    p.budget_level,
    pc.name AS category,
    c.name AS city,
    pr.name AS province,
    COUNT(DISTINCT pi.image_id) AS image_count,
    COUNT(DISTINCT pa.amenity_id) AS amenity_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
JOIN provinces pr ON pr.province_id = c.province_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
LEFT JOIN place_amenities pa ON pa.place_id = p.place_id
WHERE p.slug = 'eram-garden-shiraz'
GROUP BY p.place_id, pc.name, c.name, pr.name;
