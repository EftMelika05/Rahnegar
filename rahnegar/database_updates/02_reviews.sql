-- یک نظر برای هر کاربر و هر مکان. اگر داده تکراری وجود داشته باشد چیزی حذف نمی‌شود.
DO $$
BEGIN
    IF EXISTS (SELECT 1 FROM reviews GROUP BY user_id, place_id HAVING COUNT(*) > 1) THEN
        RAISE WARNING 'نظر تکراری وجود دارد؛ ایندکس uq_reviews_user_place ساخته نشد. خروجی 00 را بررسی کنید.';
    ELSE
        CREATE UNIQUE INDEX IF NOT EXISTS uq_reviews_user_place ON reviews (user_id, place_id);
    END IF;
END $$;
