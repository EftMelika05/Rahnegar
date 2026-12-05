# TBD

# Rahnegar frontend integration

# ره‌نگار | Rahnegar
فرانت‌اند فارسی و راست‌چین سامانه گردشگری، با Next.js App Router و TypeScript.

## اجرا
```bash
npm ci
npm run dev
```
نشانی: http://localhost:3000
برای ساخت نسخه تولید: `npm run build` و سپس `npm start`.
نسخه Node.js 22 پیشنهاد می‌شود. نصب وابستگی‌ها به اینترنت نیاز دارد.

## ساختار
- `app/`: هر مسیر دارای `page.tsx` مستقل است؛ مسیرهای جزئیات با `[id]`.
- `components/home`, `places`, `plans`, `travelogues`, `trips`, `auth`: کامپوننت صفحه‌ها.
- `components/layout/Shell.tsx`: هدر، منو، فوتر و ساختار مشترک.
- `components/cards/Cards.tsx`: کارت‌های مکان، پلن و سفرنامه.
- `components/ui`: عناصر پایه، نظرات، لایک و ذخیره.
- `lib/data.ts`: داده‌های نمونه؛ `lib/state.tsx`: وضعیت و ذخیره‌سازی محلی.
- `styles/globals.css`: رنگ‌ها و استایل مشترک.
- `public/images`: تصاویر محلی نسخه قبلی.

## مسیرها
`/` خانه؛ `/places` و `/places/[id]` مکان‌ها؛ `/plans` و `/plans/[id]` پلن‌ها؛ `/explore` اکسپلور؛ `/travelogues/[id]` جزئیات؛ `/travelogues/new` و `/travelogues/edit` ویرایشگر؛ `/builder` ساخت پلن؛ `/active-trip` اجرا؛ `/history` سوابق؛ `/profile` پروفایل؛ `/auth` ورود و ثبت‌نام.

## پالت
Ivory #F3F1EC · Sand #C8B9A6 · Smoke #9FA3AD · Linen #E6DED0 · Midnight #3C3E4A.

این نسخه صرفاً فرانت‌اند است. ورود، اطلاعات سفر و تعاملات به صورت نمونه و محلی هستند. نقشه از OpenStreetMap استفاده می‌کند و اینترنت لازم دارد. تصاویر نمونه قبلی حفظ شده‌اند. بررسی نحوی انجام شده، اما نصب وابستگی و اجرای کامل Build در محیط فعلی به دلیل نبود بسته‌ها در کش انجام نشده است.

## نسخه چهارم
- ساخت برنامه ۱ تا ۱۴ روزه بر اساس ترجیحات، سطح مالی کیفی و فاصله مستقیم بین مکان‌های نمونه؛ انتخاب غذاها عمومی است و مسیریابی واقعی نیست.
- ثبت مخارج، خاطرات و تصاویر کوچک، چک‌لیست سفر، محدودیت ویرایش روزهای آینده و تبدیل اجرا به پیش‌نویس خصوصی.
- انتشار سفرنامه و استفاده مجدد از برنامه آن، پروفایل عمومی آزمایشی و دنبال‌کردن محلی.
- تمام داده‌ها در مرورگر همان دستگاه ذخیره می‌شوند. اشتراک واقعی میان کاربران، احراز هویت، آپلود رسانه، اطلاعات قیمت و نقشه به بک‌اند نیاز دارد. عکس‌ها محدود به ۳۰۰ کیلوبایت هستند و ظرفیت localStorage محدود است.

تصاویر مکان‌های افزوده‌شده نمونه و جایگزین موقت هستند؛ مختصات و امتیازها داده نمایشی‌اند و نباید به عنوان داده تأییدشده گردشگری استفاده شوند.


### نسخه ۴
سطح مالی صرفاً یک ترجیح کیفی است؛ هیچ بودجه یا برآورد عددی در برنامه‌ساز وجود ندارد. دفتر مالی فقط هزینه واقعی ثبت‌شده توسط کاربر را نگه می‌دارد. دسته و روز و فعالیت مرتبط قابل انتخاب است.

### ارتباط با مدل ۱۶ موجودیتی پروژه
این نسخه نمایشی است و مدل دادهٔ ذخیره‌شده در مرورگر یک مدل رابطه‌ای نرمال‌شده نیست. تطبیق مفهومی: `Story` سفرنامه؛ `places.features` امکانات؛ `Comment` نظر (امتیاز و تاریخ)؛ `places` مکان؛ `User` کاربر؛ `Plan` پلن کارت؛ `Plan.themes` و `Plan.dayThemes` ترجیحات پلن روزانه؛ `Activity` فعالیت؛ `Trip` اجرا؛ `Trip.done` وضعیت آیتم اجرا؛ شماره روزهای فعالیت‌ها روز اجرا؛ `Trip.expenses` هزینه و دسته؛ `Trip.memories` خاطره؛ `places.city` شهر؛ `themes` تم گردشگری. `Plan.wanted` مکان‌های منتخب را نگه می‌دارد. اتصال هزینه به آیتم اجرا اختیاری است تا مخارج عمومی هم قابل ثبت باشند. کلیدها و روابط کامل باید در بک‌اند رابطه‌ای پیاده شوند. درخواست پلن موجودیت جدا ندارد. سطح مالی مکان‌ها دادهٔ نمونه است، نه قیمت واقعی.


## Integration notes
- Source files use `src/app`, `src/components`, `src/lib`, `src/styles`. Original `src/types/index.ts`, `src/proxy.ts` (empty), API utility stubs, `.env.example`, ESLint/PostCSS and Next image settings preserved.
- Existing public homepage and root layout replaced with V4; missing providers import removed. Existing route groups preserved; old route names mapped to corresponding pages, unimplemented routes show a placeholder. No real API/auth in supplied TBD archive.
- Kept TBD locked Next/React versions; added V4 Vazirmatn package and its lock entry. `strict: false` matches V4; future strict migration recommended.
- Demo authentication and data are browser-local, not production authentication. No budget or predicted expenses; user-entered actual expenses only.
- Run `npm ci`, `npm run dev`, `npm run typecheck`, `npm run build`. Full dependency-backed tests require npm registry access.
