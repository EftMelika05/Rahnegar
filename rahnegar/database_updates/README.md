# به‌روزرسانی دیتابیس ره‌نگار

## اگر خطای «relation/column does not exist» می‌گیرید یا دیتابیس شما ناقص است
به‌جای فایل‌های 00 تا 06، در pgAdmin روی دیتابیس `rahnegar_db` (Query Tool):
1. `check_database.sql` — فهرست جدول‌ها و ستون‌های ناموجود را نشان می‌دهد (چیزی را تغییر نمی‌دهد).
2. `fix_database.sql` — فقط ناموجودها را می‌سازد؛ داده‌ای حذف نمی‌شود.
3. دوباره `check_database.sql` — باید صفر ردیف برگرداند.

پیش از هر کاری بکاپ بگیرید: `pg_dump -U postgres -Fc rahnegar_db -f backup.dump`

## ترتیب اجرا (دستی، از ریشه‌ی پروژه)
```
psql -U postgres -d rahnegar_db -v ON_ERROR_STOP=1 -f database_updates/00_database_audit.sql
psql -U postgres -d rahnegar_db -v ON_ERROR_STOP=1 -f database_updates/01_required_schema_changes.sql
... 02 ، 03 ، 04 ، 05 ، 06 به همین ترتیب
cd backend && python manage.py migrate   # فقط جدول‌های خود جنگو (از جمله django_session که ورود به آن نیاز دارد)
```
در pgAdmin هم می‌توانید همین فایل‌ها را به ترتیب در Query Tool اجرا کنید. پایه باید از قبل اجرا شده باشد (database/01 تا 08).

| فایل | کار |
|---|---|
| 00 | فقط خواندنی: ستون‌ها، قیدها، ایندکس‌ها، نظرهای تکراری، تعداد داده‌های مرجع |
| 01 | جدول category_visit_durations (فقط اگر نباشد) و ردیف‌های مرجع |
| 02 | ایندکس یکتای «یک نظر برای هر کاربر و مکان» |
| 03 | ستون‌ها و قیدهای سفرنامه |
| 04 | **بدون تغییر**؛ Explore از جدول‌های موجود می‌خواند |
| 05 | دو ایندکس |
| 06 | بررسی نتیجه |

## تغییرات
- جدول جدید: `category_visit_durations(category_id PK→place_categories, duration_minutes>0)`. کد موجود آن را می‌خواند ولی در SQLهای پروژه نبود. داده‌ای در آن نمی‌ریزیم.
- ستون‌های جدید: `travelogues.start_date`، `travelogues.end_date`، `travelogue_entries.place_id`.
- رابطه‌ی جدید: `travelogue_entries.place_id → places` با ON DELETE SET NULL.
- قید: `chk_travelogues_trip_dates` (پایان قبل از شروع نباشد).
- ایندکس‌ها: `uq_reviews_user_place`، `idx_travelogue_entries_place`، `idx_travelogues_published`.
- داده‌ی مرجع (ON CONFLICT DO NOTHING): ۴ نوع سفر، تم‌ها از روی نام دسته‌بندی‌ها، و دسته‌های هزینه فقط اگر جدولش خالی باشد. در seedهای پروژه این سه جدول خالی بودند.
- جدول `reviews` و جدول‌های سفرنامه از قبل وجود داشتند و دوباره ساخته نشدند. عمومی/خصوصی همان `travelogues.status` است (published / draft).
- هیچ داده‌ای حذف یا بازنویسی نمی‌شود. همه‌ی فایل‌ها قابل اجرای مجدد هستند.

## خروجی مورد انتظار 06
به ترتیب: ۳ ردیف ستون، ۳ ایندکس، ۲ قید، و سه عدد بزرگ‌تر از صفر. اگر به‌جای ۳ ایندکس ۲ تا دیدید، نظر تکراری دارید (هشدار 02). خروجی کوئری تکراری‌ها در 00 را ببینید، خودتان تصمیم بگیرید کدام نظر بماند و 02 را دوباره اجرا کنید.
