-- 15_images_1.sql : تصاویر
SET client_encoding = 'UTF8';

BEGIN;

-- 1) به‌روزرسانی تصاویر موجود
WITH targets(slug, image_url, alt_text) AS (
    VALUES
    (
        'atlas-shopping-center-bam',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFzKZs3AR0ep6PK1AOYXtAqHzPdW7Nj5_5IYB7P29ewA&s=10',
        'تصویر مرکز خرید اطلس بم'
    ),
    (
        'kerman-mall',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROFxnduvBhNn41pMYRPCkJ6i1z4AeTI--7Szi1krjd7Q&s=10',
        'تصویر کرمان مال'
    ),
    (
        'kerman-amusement-park',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsk0JjssiF5UGLe11F6JjBRlrt4RchFDIa1MVxC1I--w&s=10',
        'تصویر شهربازی کرمان'
    ),
    (
        'sirch-village',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSBMoOe_D70w7jCjjphq5AOWoAOnseQCxoXf8qQ7ojpVg&s=10',
        'تصویر روستای سیرچ'
    )
),
selected AS (
    SELECT
        p.place_id,
        t.image_url,
        t.alt_text,
        (
            SELECT pi.image_id
            FROM place_images pi
            WHERE pi.place_id = p.place_id
            ORDER BY COALESCE(pi.is_cover, FALSE) DESC,
                     pi.sort_order,
                     pi.image_id
            LIMIT 1
        ) AS image_id
    FROM targets t
    JOIN places p ON p.slug = t.slug
)
UPDATE place_images pi
SET
    image_url = s.image_url,
    alt_text = s.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM selected s
WHERE pi.image_id = s.image_id;


-- 2) افزودن تصویر برای مکان‌هایی که تصویر ندارند
WITH targets(slug, image_url, alt_text) AS (
    VALUES
    (
        'atlas-shopping-center-bam',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFzKZs3AR0ep6PK1AOYXtAqHzPdW7Nj5_5IYB7P29ewA&s=10',
        'تصویر مرکز خرید اطلس بم'
    ),
    (
        'kerman-mall',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROFxnduvBhNn41pMYRPCkJ6i1z4AeTI--7Szi1krjd7Q&s=10',
        'تصویر کرمان مال'
    ),
    (
        'kerman-amusement-park',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsk0JjssiF5UGLe11F6JjBRlrt4RchFDIa1MVxC1I--w&s=10',
        'تصویر شهربازی کرمان'
    ),
    (
        'sirch-village',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSBMoOe_D70w7jCjjphq5AOWoAOnseQCxoXf8qQ7ojpVg&s=10',
        'تصویر روستای سیرچ'
    )
)
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    t.image_url,
    t.alt_text,
    1,
    TRUE
FROM targets t
JOIN places p ON p.slug = t.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);

COMMIT;


-- 3) بررسی تصاویر نهایی
SELECT
    p.name,
    pi.image_url,
    pi.is_cover
FROM places p
JOIN place_images pi ON pi.place_id = p.place_id
WHERE p.slug IN (
    'atlas-shopping-center-bam',
    'kerman-mall',
    'kerman-amusement-park',
    'sirch-village'
)
ORDER BY p.name, pi.sort_order;
