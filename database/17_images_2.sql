-- 17_images_2.sql : تصاویر
SET client_encoding = 'UTF8';

BEGIN;

-- آپدیت عکس کاور
UPDATE place_images pi
SET
    image_url = v.image_url,
    alt_text = v.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM (
    VALUES
    ('abgoosht-zangiabad',
     'https://bilbooard.ir/storage/businesses/502495/gallery/523277/restaurant-abgoosht-maroof-zangiabad-1.webp',
     'نمای بیرونی آبگوشت زنگی‌آباد'),

    ('dido-italian-restaurant',
     'https://bilbooard.ir/storage/businesses/502510/gallery/523920/restaurant-italiayi-dido-1.webp',
     'نمای بیرونی رستوران دیدو'),

    ('we-lounge-kerman',
     'https://img4.restaurantguru.com/w166/rd9c-We-Lounge-Restaurant-beverage.jpg',
     'غذای رستوران وی لانژ'),

    ('pizza-vita-kerman',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591',
     'پیتزا ویتا'),

    ('pasta-la-vista-kerman',
     'https://images.unsplash.com/photo-1473093295043-cdd812d0e601',
     'پاستا لاویستا'),

    ('alma-pizza-kerman',
     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
     'پیتزا آلما'),

    ('shabdiz-restaurant-sirjan',
     'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/0f/bc/86/b4/restaurant-shabdez.jpg?h=600&s=1&w=600',
     'فضای رستوران در سیرجان'),

    ('paytakht-restaurant-rayen',
     'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
     'فضای رستوران پایتخت')
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE pi.place_id = p.place_id
  AND pi.is_cover = TRUE;


-- اگر مکان کاور نداشت، ایجاد شود
INSERT INTO place_images
(place_id, image_url, alt_text, sort_order, is_cover)
SELECT p.place_id, v.image_url, v.alt_text, 1, TRUE
FROM (
    VALUES
    ('abgoosht-zangiabad',
     'https://bilbooard.ir/storage/businesses/502495/gallery/523277/restaurant-abgoosht-maroof-zangiabad-1.webp',
     'نمای بیرونی آبگوشت زنگی‌آباد'),
    ('dido-italian-restaurant',
     'https://bilbooard.ir/storage/businesses/502510/gallery/523920/restaurant-italiayi-dido-1.webp',
     'نمای بیرونی رستوران دیدو'),
    ('we-lounge-kerman',
     'https://img4.restaurantguru.com/w166/rd9c-We-Lounge-Restaurant-beverage.jpg',
     'غذای رستوران وی لانژ'),
    ('pizza-vita-kerman',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591',
     'پیتزا ویتا'),
    ('pasta-la-vista-kerman',
     'https://images.unsplash.com/photo-1473093295043-cdd812d0e601',
     'پاستا لاویستا'),
    ('alma-pizza-kerman',
     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
     'پیتزا آلما'),
    ('shabdiz-restaurant-sirjan',
     'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/0f/bc/86/b4/restaurant-shabdez.jpg?h=600&s=1&w=600',
     'فضای رستوران در سیرجان'),
    ('paytakht-restaurant-rayen',
     'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
     'فضای رستوران پایتخت')
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1 FROM place_images pi
    WHERE pi.place_id = p.place_id AND pi.is_cover = TRUE
);


-- عکس دوم گالری
INSERT INTO place_images
(place_id, image_url, alt_text, sort_order, is_cover)
SELECT p.place_id, v.image_url, v.alt_text, 2, FALSE
FROM (
    VALUES
    ('abgoosht-zangiabad',
     'https://bilbooard.ir/storage/businesses/502495/gallery/523303/restaurant-abgoosht-maroof-zangiabad-5.webp',
     'آبگوشت سنتی زنگی‌آباد'),

    ('dido-italian-restaurant',
     'https://bilbooard.ir/storage/businesses/502510/gallery/523925/restaurant-italiayi-dido-3.webp',
     'فضای داخلی دیدو'),

    ('we-lounge-kerman',
     'https://img4.restaurantguru.com/w166/ra66-meals-We-Lounge-Restaurant.jpg',
     'غذای رستوران وی لانژ'),

    ('pizza-vita-kerman',
     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
     'پیتزا'),

    ('pasta-la-vista-kerman',
     'https://images.unsplash.com/photo-1551183053-bf91a1d81141',
     'پاستا'),

    ('alma-pizza-kerman',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591',
     'پیتزا'),

    ('shabdiz-restaurant-sirjan',
     'https://images.unsplash.com/photo-1414235077428-338989a2e8c0',
     'فضای غذاخوری'),

    ('paytakht-restaurant-rayen',
     'https://images.unsplash.com/photo-1547592180-85f173990554',
     'غذای ایرانی')
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1 FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.image_url = v.image_url
);

COMMIT;

BEGIN;

WITH target_images(slug, image_url, alt_text) AS (
    VALUES
    (
        'alma-pizza-kerman',
        'https://static.neshanmap.ir/places/images/b46/271476_644071_Thumbnail.jpeg',
        'رستوران پیتزا آلما'
    ),
    (
        'paytakht-restaurant-rayen',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYiIRzhvkd1umB1ORz03HjjJxNDByQB1l0r52j4gImjA&s=10',
        'رستوران پایتخت راین'
    ),
    (
        'we-lounge-kerman',
        'https://static.neshanmap.ir/places/images/88a/1100536_4148150_Thumbnail.jpeg',
        'رستوران وی لانژ'
    ),
    (
        'pasta-la-vista-kerman',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScGQyhQlA08yDmKpWp2YNb1OXh8ZQ7WA6tfUVIjODAWQ&s=10',
        'رستوران پاستا لاویستا'
    )
)

-- حذف وضعیت کاور از عکس‌های قبلی
UPDATE place_images pi
SET is_cover = FALSE
FROM places p, target_images t
WHERE pi.place_id = p.place_id
  AND p.slug = t.slug;

-- جایگزینی اولین عکس موجود
WITH target_images(slug, image_url, alt_text) AS (
    VALUES
    ('alma-pizza-kerman',
     'https://static.neshanmap.ir/places/images/b46/271476_644071_Thumbnail.jpeg',
     'رستوران پیتزا آلما'),

    ('paytakht-restaurant-rayen',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYiIRzhvkd1umB1ORz03HjjJxNDByQB1l0r52j4gImjA&s=10',
     'رستوران پایتخت راین'),

    ('we-lounge-kerman',
     'https://static.neshanmap.ir/places/images/88a/1100536_4148150_Thumbnail.jpeg',
     'رستوران وی لانژ'),

    ('pasta-la-vista-kerman',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScGQyhQlA08yDmKpWp2YNb1OXh8ZQ7WA6tfUVIjODAWQ&s=10',
     'رستوران پاستا لاویستا')
),
first_images AS (
    SELECT DISTINCT ON (p.place_id)
        p.place_id,
        pi.image_id,
        t.image_url,
        t.alt_text
    FROM places p
    JOIN target_images t ON t.slug = p.slug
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

-- افزودن عکس برای مکان‌هایی که هنوز عکس ندارند
WITH target_images(slug, image_url, alt_text) AS (
    VALUES
    ('alma-pizza-kerman',
     'https://static.neshanmap.ir/places/images/b46/271476_644071_Thumbnail.jpeg',
     'رستوران پیتزا آلما'),

    ('paytakht-restaurant-rayen',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYiIRzhvkd1umB1ORz03HjjJxNDByQB1l0r52j4gImjA&s=10',
     'رستوران پایتخت راین'),

    ('we-lounge-kerman',
     'https://static.neshanmap.ir/places/images/88a/1100536_4148150_Thumbnail.jpeg',
     'رستوران وی لانژ'),

    ('pasta-la-vista-kerman',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScGQyhQlA08yDmKpWp2YNb1OXh8ZQ7WA6tfUVIjODAWQ&s=10',
     'رستوران پاستا لاویستا')
)
INSERT INTO place_images
(place_id, image_url, alt_text, sort_order, is_cover)
SELECT
    p.place_id,
    t.image_url,
    t.alt_text,
    1,
    TRUE
FROM places p
JOIN target_images t ON t.slug = p.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);

COMMIT;
