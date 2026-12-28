-- فقط خواندنی. قبل از اعمال تغییرات اجرا کنید.
SELECT table_name, column_name, data_type, is_nullable
FROM information_schema.columns WHERE table_schema = 'public'
ORDER BY table_name, ordinal_position;

SELECT conrelid::regclass AS table_name, conname, pg_get_constraintdef(oid)
FROM pg_constraint WHERE connamespace = 'public'::regnamespace ORDER BY 1, 2;

SELECT tablename, indexname FROM pg_indexes WHERE schemaname = 'public' ORDER BY 1, 2;

-- نظرهای تکراری (باید صفر ردیف باشد تا ایندکس یکتا ساخته شود).
SELECT user_id, place_id, COUNT(*), array_agg(review_id ORDER BY created_at) AS review_ids
FROM reviews GROUP BY user_id, place_id HAVING COUNT(*) > 1;

SELECT (SELECT COUNT(*) FROM travel_types) AS travel_types,
       (SELECT COUNT(*) FROM theme_categories) AS themes,
       (SELECT COUNT(*) FROM expense_categories) AS expense_categories;
