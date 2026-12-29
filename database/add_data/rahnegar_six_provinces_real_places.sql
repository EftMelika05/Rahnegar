-- Rahnegar: real, named visitor attractions for six Iranian provinces
-- PostgreSQL / pgAdmin Query Tool. Additive and re-runnable seed.
-- This file adds places only; it does NOT create sample users, plans, reviews,
-- ratings, ticket prices, meal venues, or invented visit-cost classifications.
-- Coordinates are approximate map pins (not surveyed entrance coordinates).
-- Verify access/opening hours and routing before using for a real trip.

BEGIN;
-- Provinces
INSERT INTO provinces(name) VALUES
('اصفهان'),
('تهران'),
('خراسان رضوی'),
('فارس'),
('کرمان'),
('گیلان')
ON CONFLICT(name) DO NOTHING;
-- Cities and provincial capitals
INSERT INTO cities(province_id,name,is_provincial_capital)
SELECT p.province_id,v.name,v.is_capital FROM provinces p JOIN (VALUES
('اصفهان','اصفهان',TRUE),
('اصفهان','نطنز',FALSE),
('اصفهان','کاشان',FALSE),
('تهران','تهران',TRUE),
('خراسان رضوی','توس',FALSE),
('خراسان رضوی','مشهد',TRUE),
('خراسان رضوی','نیشابور',FALSE),
('فارس','شیراز',TRUE),
('فارس','مرودشت',FALSE),
('فارس','پاسارگاد',FALSE),
('فارس','کازرون',FALSE),
('کرمان','بم',FALSE),
('کرمان','راین',FALSE),
('کرمان','شهداد',FALSE),
('کرمان','شهر بابک',FALSE),
('کرمان','ماهان',FALSE),
('کرمان','کرمان',TRUE),
('گیلان','آستانه اشرفیه',FALSE),
('گیلان','بندر انزلی',FALSE),
('گیلان','رشت',TRUE),
('گیلان','فومن',FALSE),
('گیلان','لاهیجان',FALSE)
) AS v(province_name,name,is_capital) ON p.name=v.province_name
ON CONFLICT(province_id,name) DO UPDATE SET is_provincial_capital=EXCLUDED.is_provincial_capital;
-- Categories exactly match the planner's visit-duration keys / food-kind handling
INSERT INTO place_categories(name) VALUES
('تاریخی'),
('تفریحی'),
('خرید'),
('روستا'),
('طبیعت'),
('مذهبی'),
('موزه')
ON CONFLICT(name) DO NOTHING;
-- Themes used by the planner's theme scoring
INSERT INTO theme_categories(title) VALUES
('تاریخی'),
('تفریحی'),
('خرید'),
('روستا'),
('طبیعت'),
('مذهبی'),
('موزه')
ON CONFLICT(title) DO NOTHING;
-- Places. budget_level is NULL because reliable current ticket/visit-cost tiers
-- are not supplied by the source data; NULL avoids inventing affordability.
INSERT INTO places(slug,name,description,inside_city,budget_level,latitude,longitude,address,city_id,category_id,created_at,updated_at)
SELECT d.slug,d.name,d.description,d.inside_city,NULL,d.latitude,d.longitude,d.address,c.city_id,pc.category_id,CURRENT_TIMESTAMP,CURRENT_TIMESTAMP
FROM (VALUES
('kerman-ganjali-khan', 'مجموعه گنجعلی‌خان', 'مجموعه صفوی شامل میدان، بازار، حمام، مسجد و ضرابخانه؛ حمام آن به موزه مردم‌شناسی تبدیل شده است.', TRUE, 30.2903, 57.0779, 'کرمان، میدان گنجعلی‌خان', 'کرمان', 'کرمان', 'تاریخی', 'تاریخی,خرید,موزه'),
('kerman-jabaliyeh', 'گنبد جبلیه', 'بنای هشت‌ضلعی سنگی با گنبد آجری که به موزه سنگ شناخته می‌شود.', TRUE, 30.2923, 57.1168, 'کرمان، شرق شهر', 'کرمان', 'کرمان', 'موزه', 'موزه,تاریخی'),
('kerman-shazdeh-garden', 'باغ شاهزاده ماهان', 'باغ ایرانی دوره قاجار با محور طولی، آب‌نماها و عمارت؛ از مجموعه باغ‌های ایرانی ثبت‌شده در یونسکو.', FALSE, 30.025, 57.2831, 'استان کرمان، نزدیک ماهان', 'کرمان', 'ماهان', 'طبیعت', 'طبیعت,تاریخی'),
('kerman-arg-e-bam', 'ارگ بم', 'محوطه شهر خشتی تاریخی و منظر فرهنگی بم، متکی بر سامانه‌های سنتی قنات.', FALSE, 29.1168, 58.3685, 'استان کرمان، شهر بم', 'کرمان', 'بم', 'تاریخی', 'تاریخی,موزه'),
('kerman-rayen-citadel', 'ارگ راین', 'دژ خشتی تاریخی با حصار و برج‌های دیده‌بانی در دامنه ارتفاعات هزار.', FALSE, 29.5934, 57.4383, 'استان کرمان، شهر راین', 'کرمان', 'راین', 'تاریخی', 'تاریخی'),
('kerman-shahdad-kaluts', 'کلوت‌های شهداد', 'سازندهای فرسایشی شاخص بیابان لوت؛ مقصد طبیعت‌گردی و عکاسی منظره.', FALSE, 30.53, 58.2219, 'استان کرمان، شهداد، بیابان لوت', 'کرمان', 'شهداد', 'طبیعت', 'طبیعت'),
('kerman-shahnematollah-vali', 'آرامگاه شاه نعمت‌الله ولی', 'مجموعه آرامگاهی و زیارتی مرتبط با شاه نعمت‌الله ولی در شهر ماهان.', FALSE, 30.058, 57.289, 'ماهان، مجموعه آرامگاه شاه نعمت‌الله ولی', 'کرمان', 'ماهان', 'مذهبی', 'مذهبی,تاریخی'),
('kerman-meymand-village', 'روستای صخره‌ای میمند', 'سکونتگاه تاریخی دست‌کند در دل سنگ با معماری سازگار با شیوه زندگی محلی.', FALSE, 30.224, 55.382, 'استان کرمان، شهرستان شهربابک، میمند', 'کرمان', 'شهر بابک', 'روستا', 'روستا,تاریخی'),
('fars-persepolis', 'تخت جمشید', 'محوطه باستانی هخامنشی با صفه، کاخ‌ها و نقش‌برجسته‌های تشریفاتی.', FALSE, 29.9344, 52.8913, 'استان فارس، مرودشت، تخت جمشید', 'فارس', 'مرودشت', 'تاریخی', 'تاریخی,موزه'),
('fars-pasargadae', 'پاسارگاد و آرامگاه کوروش', 'مجموعه باستانی هخامنشی شامل آرامگاه کوروش و بقایای مجموعه سلطنتی.', FALSE, 30.2, 53.1794, 'استان فارس، شهرستان پاسارگاد', 'فارس', 'پاسارگاد', 'تاریخی', 'تاریخی,موزه'),
('fars-naqsh-e-rostam', 'نقش رستم', 'محوطه تاریخی با آرامگاه‌های صخره‌ای شاهان هخامنشی و نقش‌برجسته‌های ساسانی.', FALSE, 29.9888, 52.8747, 'استان فارس، مرودشت، نقش رستم', 'فارس', 'مرودشت', 'تاریخی', 'تاریخی'),
('fars-eram-garden', 'باغ ارم', 'باغ تاریخی ایرانی با عمارت مرکزی و پوشش گیاهی متنوع؛ از باغ‌های ثبت‌شده در مجموعه میراث جهانی باغ ایرانی.', TRUE, 29.6358, 52.5252, 'شیراز، باغ ارم', 'فارس', 'شیراز', 'طبیعت', 'طبیعت,تاریخی'),
('fars-hafezieh', 'آرامگاه حافظ', 'آرامگاه شاعر نامدار فارسی در باغی با معماری یادمانی.', TRUE, 29.6167, 52.552, 'شیراز، خیابان حافظیه', 'فارس', 'شیراز', 'تاریخی', 'تاریخی,مذهبی'),
('fars-saadieh', 'آرامگاه سعدی', 'آرامگاه سعدی در مجموعه‌ای باغ‌مانند در شمال‌شرقی شیراز.', TRUE, 29.6269, 52.5847, 'شیراز، سعدیه', 'فارس', 'شیراز', 'تاریخی', 'تاریخی'),
('fars-shahcheragh', 'شاهچراغ', 'آستان زیارتی و مجموعه معماری مذهبی در بافت تاریخی شیراز.', TRUE, 29.6094, 52.5455, 'شیراز، حرم شاهچراغ', 'فارس', 'شیراز', 'مذهبی', 'مذهبی,تاریخی'),
('fars-bishapur', 'شهر باستانی بیشاپور', 'شهر باستانی دوره ساسانی با آثار معماری و نقش‌برجسته‌های تاریخی.', FALSE, 29.7777, 51.5708, 'استان فارس، شهرستان کازرون، بیشاپور', 'فارس', 'کازرون', 'تاریخی', 'تاریخی,موزه'),
('tehran-golestan-palace', 'کاخ گلستان', 'مجموعه کاخ تاریخی دوره قاجار در مرکز تاریخی تهران و میراث جهانی یونسکو.', TRUE, 35.6804, 51.422, 'تهران، میدان ارگ', 'تهران', 'تهران', 'موزه', 'موزه,تاریخی'),
('tehran-national-museum', 'موزه ملی ایران', 'موزه‌ای با مجموعه آثار باستان‌شناسی و تاریخی ایران.', TRUE, 35.6889, 51.3890, 'تهران، خیابان امام خمینی', 'تهران', 'تهران', 'موزه', 'موزه,تاریخی'),
('tehran-saadabad', 'مجموعه فرهنگی تاریخی سعدآباد', 'مجموعه کاخ‌ها و موزه‌ها در پهنه‌ای باغی در شمال تهران.', TRUE, 35.823, 51.421, 'تهران، دربند، مجموعه سعدآباد', 'تهران', 'تهران', 'موزه', 'موزه,تاریخی,طبیعت'),
('tehran-niavaran', 'مجموعه فرهنگی تاریخی نیاوران', 'مجموعه کاخ و موزه‌های تاریخی در شمال تهران.', TRUE, 35.8110, 51.4690, 'تهران، میدان شهید باهنر', 'تهران', 'تهران', 'موزه', 'موزه,تاریخی'),
('tehran-azadi-tower', 'برج آزادی', 'بنای یادمانی معاصر تهران و یکی از شناخته‌شده‌ترین نمادهای شهر.', TRUE, 35.6997, 51.3381, 'تهران، میدان آزادی', 'تهران', 'تهران', 'تاریخی', 'تاریخی'),
('tehran-grand-bazaar', 'بازار بزرگ تهران', 'بازار سرپوشیده تاریخی با راسته‌ها و سراهای متعدد در مرکز تهران.', TRUE, 35.6765, 51.4195, 'تهران، محدوده ۱۵ خرداد', 'تهران', 'تهران', 'خرید', 'خرید,تاریخی'),
('tehran-tochal', 'مجموعه تفریحی توچال', 'مجموعه تفریحی و کوهستانی در دامنه جنوبی البرز؛ فعالیت‌ها و دسترسی تابع شرایط فصلی است.', TRUE, 35.889, 51.389, 'تهران، انتهای ولنجک', 'تهران', 'تهران', 'تفریحی', 'تفریحی,طبیعت'),
('tehran-darband', 'درکه و دربند', 'مسیرهای پیاده‌روی کوهپایه‌ای و فضاهای گردشگری در شمال تهران.', TRUE, 35.805, 51.426, 'تهران، شمال شهر، دربند', 'تهران', 'تهران', 'طبیعت', 'طبیعت,تفریحی'),
('razavi-imam-reza', 'حرم مطهر امام رضا (ع)', 'مجموعه زیارتی و معماری مذهبی در مرکز شهر مشهد.', TRUE, 36.288, 59.615, 'مشهد، حرم مطهر رضوی', 'خراسان رضوی', 'مشهد', 'مذهبی', 'مذهبی,تاریخی,موزه'),
('razavi-nader-shah', 'آرامگاه نادرشاه افشار', 'مجموعه آرامگاهی و موزه مرتبط با نادرشاه افشار.', TRUE, 36.297, 59.606, 'مشهد، چهارراه شهدا', 'خراسان رضوی', 'مشهد', 'موزه', 'موزه,تاریخی'),
('razavi-koohsangi', 'پارک کوهسنگی', 'پارک شهری و فضای تفریحی در مجاورت ارتفاعات سنگی جنوب مشهد.', TRUE, 36.286, 59.566, 'مشهد، پارک کوهسنگی', 'خراسان رضوی', 'مشهد', 'طبیعت', 'طبیعت,تفریحی'),
('razavi-ferdowsi-tomb', 'آرامگاه فردوسی', 'مجموعه آرامگاهی فردوسی و موزه مرتبط با شاهنامه در شهر تاریخی توس.', FALSE, 36.4861, 59.5175, 'استان خراسان رضوی، توس', 'خراسان رضوی', 'توس', 'تاریخی', 'تاریخی,موزه'),
('razavi-haruniyeh', 'گنبد هارونیه', 'بنای آجری تاریخی در محدوده توس؛ تاریخ و کاربری دقیق آن محل بحث پژوهشگران است.', FALSE, 36.491, 59.515, 'استان خراسان رضوی، توس', 'خراسان رضوی', 'توس', 'تاریخی', 'تاریخی'),
('razavi-khayyam-tomb', 'آرامگاه خیام', 'آرامگاه عمر خیام در مجموعه‌ای فرهنگی و باغی در نیشابور.', FALSE, 36.212, 58.795, 'استان خراسان رضوی، نیشابور', 'خراسان رضوی', 'نیشابور', 'تاریخی', 'تاریخی'),
('razavi-attar-tomb', 'آرامگاه عطار نیشابوری', 'آرامگاه شاعر و عارف ایرانی، عطار نیشابوری.', FALSE, 36.214, 58.795, 'استان خراسان رضوی، نیشابور', 'خراسان رضوی', 'نیشابور', 'تاریخی', 'تاریخی,مذهبی'),
('razavi-shadiakh', 'محوطه تاریخی شادیاخ', 'محوطه باستان‌شناختی مرتبط با شهر تاریخی نیشابور.', FALSE, 36.214, 59.59, 'استان خراسان رضوی، نیشابور', 'خراسان رضوی', 'نیشابور', 'تاریخی', 'تاریخی,موزه'),
('isfahan-naqsh-jahan', 'میدان نقش جهان', 'میدان تاریخی صفوی و مجموعه‌ای از بناهای شاخص پیرامون آن؛ ثبت جهانی یونسکو.', TRUE, 32.6575, 51.6778, 'اصفهان، میدان نقش جهان', 'اصفهان', 'اصفهان', 'تاریخی', 'تاریخی,خرید'),
('isfahan-chehel-sotoun', 'کاخ چهل‌ستون', 'کاخ و باغ صفوی از اجزای مجموعه باغ ایرانی ثبت‌شده در یونسکو.', TRUE, 32.6574, 51.6718, 'اصفهان، خیابان استانداری', 'اصفهان', 'اصفهان', 'موزه', 'موزه,تاریخی,طبیعت'),
('isfahan-si-o-se-pol', 'پل سی‌وسه‌پل', 'پل تاریخی صفوی بر زاینده‌رود و یکی از نمادهای معماری شهری اصفهان.', TRUE, 32.6394, 51.677, 'اصفهان، بلوار چهارباغ عباسی', 'اصفهان', 'اصفهان', 'تاریخی', 'تاریخی'),
('isfahan-khaju-bridge', 'پل خواجو', 'پل تاریخی صفوی بر زاینده‌رود با ساختار معماری و فضاهای مکث.', TRUE, 32.637, 51.688, 'اصفهان، پل خواجو', 'اصفهان', 'اصفهان', 'تاریخی', 'تاریخی'),
('isfahan-vank-cathedral', 'کلیسای وانک', 'کلیسای تاریخی ارامنه در محله جلفا با موزه و تزئینات داخلی.', TRUE, 32.6370, 51.6650, 'اصفهان، محله جلفا', 'اصفهان', 'اصفهان', 'مذهبی', 'مذهبی,موزه,تاریخی'),
('isfahan-menaar-jonban', 'منارجنبان', 'بنای تاریخی شناخته‌شده با دو مناره مشهور به حرکت لرزشی.', TRUE, 32.6530, 51.6000, 'اصفهان، محله کارلادان', 'اصفهان', 'اصفهان', 'تاریخی', 'تاریخی'),
('isfahan-fin-garden', 'باغ فین کاشان', 'باغ تاریخی ایرانی با کوشک‌ها و سامانه آب‌رسانی؛ بخشی از مجموعه باغ ایرانی ثبت جهانی.', FALSE, 33.3722, 51.3728, 'استان اصفهان، کاشان، باغ فین', 'اصفهان', 'کاشان', 'طبیعت', 'طبیعت,تاریخی'),
('isfahan-abyanneh-village', 'روستای ابیانه', 'روستای تاریخی کوهستانی با بافت معماری و پوشش سنتی شناخته‌شده.', FALSE, 33.5830, 51.5800, 'استان اصفهان، شهرستان نطنز، ابیانه', 'اصفهان', 'نطنز', 'روستا', 'روستا,تاریخی'),
('gilan-rural-heritage-museum', 'موزه میراث روستایی گیلان', 'موزه فضای باز برای معرفی معماری، فرهنگ و شیوه زندگی روستایی گیلان.', TRUE, 37.25, 49.6, 'استان گیلان، رشت، پارک جنگلی سراوان', 'گیلان', 'رشت', 'موزه', 'موزه,روستا'),
('gilan-rasht-bazaar', 'بازار بزرگ رشت', 'بازار سنتی و پرجنب‌وجوش رشت با راسته‌های مواد غذایی و محصولات محلی.', TRUE, 37.28, 49.583, 'رشت، مرکز شهر', 'گیلان', 'رشت', 'خرید', 'خرید'),
('gilan-rudkhan-castle', 'قلعه رودخان', 'دژ تاریخی کوهستانی در میان جنگل با مسیر دسترسی پلکانی.', FALSE, 37.051, 49.24, 'استان گیلان، شهرستان فومن، قلعه رودخان', 'گیلان', 'فومن', 'تاریخی', 'تاریخی,طبیعت'),
('gilan-masouleh', 'ماسوله', 'بافت تاریخی پلکانی که بام خانه‌ها مسیر عبور و حیاط خانه‌های بالاتر است.', FALSE, 37.156, 48.99, 'استان گیلان، شهرستان فومن، ماسوله', 'گیلان', 'فومن', 'روستا', 'روستا,طبیعت,تاریخی'),
('gilan-anzali-lagoon', 'تالاب انزلی', 'تالاب ساحلی شناخته‌شده با زیستگاه پرندگان مهاجر و پوشش گیاهی آبزی.', FALSE, 37.4700, 49.4600, 'استان گیلان، بندر انزلی، تالاب انزلی', 'گیلان', 'بندر انزلی', 'طبیعت', 'طبیعت'),
('gilan-lahijan-tea-hill', 'شیطان‌کوه و بام سبز لاهیجان', 'ارتفاعات و فضای گردشگری مشرف به شهر و استخر لاهیجان.', FALSE, 37.25, 50.0, 'استان گیلان، لاهیجان', 'گیلان', 'لاهیجان', 'طبیعت', 'طبیعت,تفریحی'),
('gilan-bujagh-national-park', 'پارک ملی بوجاق', 'پارک ملی ساحلی و تالابی با زیستگاه پرندگان و چشم‌اندازهای ساحلی.', FALSE, 37.4200, 49.9200, 'استان گیلان، کیاشهر، پارک ملی بوجاق', 'گیلان', 'آستانه اشرفیه', 'طبیعت', 'طبیعت')
) AS d(slug,name,description,inside_city,latitude,longitude,address,province_name,city_name,category_name,theme_names)
JOIN provinces p ON p.name=d.province_name
JOIN cities c ON c.province_id=p.province_id AND c.name=d.city_name
JOIN place_categories pc ON pc.name=d.category_name
ON CONFLICT(slug) DO UPDATE SET name=EXCLUDED.name,description=EXCLUDED.description,inside_city=EXCLUDED.inside_city,latitude=EXCLUDED.latitude,longitude=EXCLUDED.longitude,address=EXCLUDED.address,city_id=EXCLUDED.city_id,category_id=EXCLUDED.category_id,updated_at=CURRENT_TIMESTAMP;

-- Link each place to its themes.
INSERT INTO place_theme_categories(place_id,theme_id)
SELECT pl.place_id,tc.theme_id
FROM (VALUES
('kerman-ganjali-khan','تاریخی'),
('kerman-ganjali-khan','خرید'),
('kerman-ganjali-khan','موزه'),
('kerman-jabaliyeh','موزه'),
('kerman-jabaliyeh','تاریخی'),
('kerman-shazdeh-garden','طبیعت'),
('kerman-shazdeh-garden','تاریخی'),
('kerman-arg-e-bam','تاریخی'),
('kerman-arg-e-bam','موزه'),
('kerman-rayen-citadel','تاریخی'),
('kerman-shahdad-kaluts','طبیعت'),
('kerman-shahnematollah-vali','مذهبی'),
('kerman-shahnematollah-vali','تاریخی'),
('kerman-meymand-village','روستا'),
('kerman-meymand-village','تاریخی'),
('fars-persepolis','تاریخی'),
('fars-persepolis','موزه'),
('fars-pasargadae','تاریخی'),
('fars-pasargadae','موزه'),
('fars-naqsh-e-rostam','تاریخی'),
('fars-eram-garden','طبیعت'),
('fars-eram-garden','تاریخی'),
('fars-hafezieh','تاریخی'),
('fars-hafezieh','مذهبی'),
('fars-saadieh','تاریخی'),
('fars-shahcheragh','مذهبی'),
('fars-shahcheragh','تاریخی'),
('fars-bishapur','تاریخی'),
('fars-bishapur','موزه'),
('tehran-golestan-palace','موزه'),
('tehran-golestan-palace','تاریخی'),
('tehran-national-museum','موزه'),
('tehran-national-museum','تاریخی'),
('tehran-saadabad','موزه'),
('tehran-saadabad','تاریخی'),
('tehran-saadabad','طبیعت'),
('tehran-niavaran','موزه'),
('tehran-niavaran','تاریخی'),
('tehran-azadi-tower','تاریخی'),
('tehran-grand-bazaar','خرید'),
('tehran-grand-bazaar','تاریخی'),
('tehran-tochal','تفریحی'),
('tehran-tochal','طبیعت'),
('tehran-darband','طبیعت'),
('tehran-darband','تفریحی'),
('razavi-imam-reza','مذهبی'),
('razavi-imam-reza','تاریخی'),
('razavi-imam-reza','موزه'),
('razavi-nader-shah','موزه'),
('razavi-nader-shah','تاریخی'),
('razavi-koohsangi','طبیعت'),
('razavi-koohsangi','تفریحی'),
('razavi-ferdowsi-tomb','تاریخی'),
('razavi-ferdowsi-tomb','موزه'),
('razavi-haruniyeh','تاریخی'),
('razavi-khayyam-tomb','تاریخی'),
('razavi-attar-tomb','تاریخی'),
('razavi-attar-tomb','مذهبی'),
('razavi-shadiakh','تاریخی'),
('razavi-shadiakh','موزه'),
('isfahan-naqsh-jahan','تاریخی'),
('isfahan-naqsh-jahan','خرید'),
('isfahan-chehel-sotoun','موزه'),
('isfahan-chehel-sotoun','تاریخی'),
('isfahan-chehel-sotoun','طبیعت'),
('isfahan-si-o-se-pol','تاریخی'),
('isfahan-khaju-bridge','تاریخی'),
('isfahan-vank-cathedral','مذهبی'),
('isfahan-vank-cathedral','موزه'),
('isfahan-vank-cathedral','تاریخی'),
('isfahan-menaar-jonban','تاریخی'),
('isfahan-fin-garden','طبیعت'),
('isfahan-fin-garden','تاریخی'),
('isfahan-abyanneh-village','روستا'),
('isfahan-abyanneh-village','تاریخی'),
('gilan-rural-heritage-museum','موزه'),
('gilan-rural-heritage-museum','روستا'),
('gilan-rasht-bazaar','خرید'),
('gilan-rudkhan-castle','تاریخی'),
('gilan-rudkhan-castle','طبیعت'),
('gilan-masouleh','روستا'),
('gilan-masouleh','طبیعت'),
('gilan-masouleh','تاریخی'),
('gilan-anzali-lagoon','طبیعت'),
('gilan-lahijan-tea-hill','طبیعت'),
('gilan-lahijan-tea-hill','تفریحی'),
('gilan-bujagh-national-park','طبیعت')
) AS x(slug,theme_title)
JOIN places pl ON pl.slug=x.slug
JOIN theme_categories tc ON tc.title=x.theme_title
ON CONFLICT(place_id,theme_id) DO NOTHING;

-- Verification: counts per province, category and city.
SELECT pr.name AS province, c.name AS city, pc.name AS category, COUNT(*) AS places_count
FROM places pl JOIN cities c ON c.city_id=pl.city_id
JOIN provinces pr ON pr.province_id=c.province_id
JOIN place_categories pc ON pc.category_id=pl.category_id
WHERE pl.slug LIKE 'kerman-%' OR pl.slug LIKE 'fars-%' OR pl.slug LIKE 'tehran-%'
   OR pl.slug LIKE 'razavi-%' OR pl.slug LIKE 'isfahan-%' OR pl.slug LIKE 'gilan-%'
GROUP BY pr.name,c.name,pc.name ORDER BY pr.name,c.name,pc.name;

COMMIT;
