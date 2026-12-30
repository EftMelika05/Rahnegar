-- فقط خواندنی. عدد هر ردیف باید با ستون expected برابر باشد.
SELECT 'tables (without Django)' AS item, COUNT(*) AS actual, 35 AS expected
FROM information_schema.tables
WHERE table_schema = 'public' AND table_name !~ '^(django|auth)_'
UNION ALL SELECT 'provinces', COUNT(*), 8 FROM provinces
UNION ALL SELECT 'cities', COUNT(*), 90 FROM cities
UNION ALL SELECT 'place_categories', COUNT(*), 8 FROM place_categories
UNION ALL SELECT 'places', COUNT(*), 60 FROM places
UNION ALL SELECT 'place_images', COUNT(*), 81 FROM place_images
UNION ALL SELECT 'amenities', COUNT(*), 53 FROM amenities
UNION ALL SELECT 'place_amenities', COUNT(*), 103 FROM place_amenities
UNION ALL SELECT 'travel_types', COUNT(*), 4 FROM travel_types
UNION ALL SELECT 'expense_categories', COUNT(*), 6 FROM expense_categories;
