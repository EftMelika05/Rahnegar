-- فقط خواندنی: قیدها و ستون‌های اجباری جدول‌های پلن (برای پیدا کردن علت «مغایرت با دیتابیس»).
SELECT conrelid::regclass::text AS table_name, 'constraint: ' || conname AS item, pg_get_constraintdef(oid) AS definition
FROM pg_constraint
WHERE conrelid::regclass::text IN ('plan_cards','daily_plans','daily_activities','plan_card_places','daily_plan_theme_categories')
UNION ALL
SELECT table_name, 'required column: ' || column_name, data_type
FROM information_schema.columns
WHERE table_schema = 'public' AND is_nullable = 'NO' AND column_default IS NULL AND is_identity = 'NO'
  AND table_name IN ('plan_cards','daily_plans','daily_activities','plan_card_places','daily_plan_theme_categories')
UNION ALL
SELECT tablename, 'unique index: ' || indexname, indexdef
FROM pg_indexes
WHERE schemaname = 'public' AND indexdef LIKE 'CREATE UNIQUE%'
  AND tablename IN ('plan_cards','daily_plans','daily_activities','plan_card_places','daily_plan_theme_categories')
ORDER BY 1, 2;
