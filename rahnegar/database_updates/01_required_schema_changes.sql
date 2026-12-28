-- داده‌های مرجع لازم (هیچ ردیف موجودی تغییر نمی‌کند).
-- بدون این ردیف‌ها «ذخیره پلن» و «ثبت هزینه» کار نمی‌کند.
BEGIN;
-- کد تولید پلن (plan_builder.py) این جدول را می‌خواند ولی در فایل‌های SQL پروژه نبود.
-- خالی ماندن آن مجاز است (مدت پیش‌فرض کد استفاده می‌شود).
CREATE TABLE IF NOT EXISTS category_visit_durations (
    category_id BIGINT PRIMARY KEY REFERENCES place_categories(category_id) ON DELETE CASCADE,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0)
);

INSERT INTO travel_types (title)
VALUES ('دونفره'), ('خانوادگی'), ('دوستانه'), ('تک‌نفره')
ON CONFLICT (title) DO NOTHING;

-- فرم ساخت پلن، نام دسته‌بندی مکان‌ها (جز کافه و رستوران) را به‌عنوان تم می‌فرستد.
INSERT INTO theme_categories (title)
SELECT name FROM place_categories WHERE name NOT IN ('کافه', 'رستوران')
ON CONFLICT (title) DO NOTHING;

INSERT INTO expense_categories (title)
SELECT v.title FROM (VALUES ('خوراک'), ('حمل‌ونقل'), ('اقامت'), ('بلیت و تفریح'), ('خرید'), ('سایر')) AS v(title)
WHERE NOT EXISTS (SELECT 1 FROM expense_categories)
ON CONFLICT (title) DO NOTHING;
COMMIT;
