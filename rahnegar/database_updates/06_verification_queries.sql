-- ۳ ردیف
SELECT table_name, column_name FROM information_schema.columns
WHERE (table_name = 'travelogues' AND column_name IN ('start_date','end_date'))
   OR (table_name = 'travelogue_entries' AND column_name = 'place_id') ORDER BY 1, 2;
-- ۳ ردیف
SELECT indexname FROM pg_indexes
WHERE indexname IN ('uq_reviews_user_place','idx_travelogue_entries_place','idx_travelogues_published') ORDER BY 1;
-- ۲ ردیف
SELECT conname FROM pg_constraint
WHERE conname IN ('chk_travelogues_trip_dates','fk_travelogue_entries_place') ORDER BY 1;
-- همه بزرگ‌تر از صفر
SELECT (SELECT COUNT(*) FROM travel_types) AS travel_types,
       (SELECT COUNT(*) FROM theme_categories) AS themes,
       (SELECT COUNT(*) FROM expense_categories) AS expense_categories;
