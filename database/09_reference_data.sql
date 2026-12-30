-- 09_reference_data.sql : نوع سفر و دسته‌های هزینه
SET client_encoding = 'UTF8';

BEGIN;
INSERT INTO travel_types (title)
VALUES ('دونفره'), ('خانوادگی'), ('دوستانه'), ('تک‌نفره')
ON CONFLICT (title) DO NOTHING;

INSERT INTO expense_categories (title)
VALUES ('خوراک'), ('حمل‌ونقل'), ('اقامت'), ('بلیت و تفریح'), ('خرید'), ('سایر')
ON CONFLICT (title) DO NOTHING;
COMMIT;
