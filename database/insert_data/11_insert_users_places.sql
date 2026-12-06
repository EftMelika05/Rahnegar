-- Users
INSERT INTO users (name, email, mobile, password, biography)
VALUES
('علی رضایی', 'ali@example.com', '09120000001', 'test_password_1', 'علاقه‌مند به طبیعت‌گردی'),
('سارا احمدی', 'sara@example.com', '09120000002', 'test_password_2', 'علاقه‌مند به سفر و عکاسی'),
('محمد کریمی', 'mohammad@example.com', '09120000003', 'test_password_3', 'علاقه‌مند به مکان‌های تاریخی');


-- Places
INSERT INTO places
(name, inside_city, description, budget_level, latitude, longitude, address, city_id)
VALUES
(
    'باغ شاهزاده ماهان',
    FALSE,
    'باغ تاریخی و زیبای ایرانی با معماری چشم‌نواز',
    'normal',
    30.0667,
    57.2897,
    'ماهان، استان کرمان',
    (SELECT city_id FROM cities WHERE name = 'کرمان')
),
(
    'ارگ بم',
    FALSE,
    'بزرگ‌ترین سازه خشتی جهان و یکی از آثار تاریخی ایران',
    'economical',
    29.1020,
    58.3560,
    'شهر بم، استان کرمان',
    (SELECT city_id FROM cities WHERE name = 'کرمان')
),
(
    'باغ ارم',
    TRUE,
    'باغ تاریخی با درختان سرسبز و عمارت زیبا',
    'normal',
    29.6370,
    52.5310,
    'شیراز، خیابان ارم',
    (SELECT city_id FROM cities WHERE name = 'شیراز')
),
(
    'برج میلاد',
    TRUE,
    'مجموعه تفریحی و گردشگری با چشم‌انداز شهر تهران',
    'luxury',
    35.7448,
    51.3753,
    'تهران، برج میلاد',
    (SELECT city_id FROM cities WHERE name = 'تهران')
);