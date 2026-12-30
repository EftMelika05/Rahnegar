# API ره‌نگار

پایه: `http://127.0.0.1:8000/api` (از فرانت‌اند: `/backend-api`). همه‌ی مسیرها با `/` تمام می‌شوند.

**احراز هویت:** Session cookie. هر درخواست POST/PUT/PATCH/DELETE به هدر `X-CSRFToken` نیاز دارد (از `GET /accounts/csrf/`).
سطح‌ها: **عمومی** (بدون ورود) · **کاربر** (واردشده) · **مالک** (فقط صاحب داده؛ برای دیگران 404).
خطاهای مشترک: 400 ورودی نامعتبر · 401 وارد نشده · 403 CSRF · 404 نبود/مالک نیستی · 405 متد · 409 تعارض · 500.
قالب معمول خطا: `{"success":false,"message":"…"}` (APIهای قدیمی مکان‌ها: `{"error":"…"}`).

## حساب کاربری `/accounts`
| متد و مسیر | دسترسی | ورودی / نمونه Request | پاسخ / خطاها |
|---|---|---|---|
| GET csrf/ | عمومی | — | `{"csrfToken":"…"}` |
| POST register/ | عمومی | `{"username":"sara","first_name":"سارا","last_name":"احمدی","mobile":"09120000000","password":"…","confirm_password":"…"}` (دقیقاً یکی از email یا mobile) | موفقیت؛ 400، 409 تکراری |
| POST login/ | عمومی | `{"identifier":"09120000000","password":"…"}` | `{"success":true,"user":{…}}`؛ 400، 401، 403 غیرفعال |
| POST logout/ | عمومی | `{}` | `{"success":true}` |
| GET profile/ | کاربر | — | `{"success":true,"user":{user_id,username,first_name,last_name,email,mobile,biography,profile_image_url,joined_at}}`؛ 401، 404 |
| POST profile/update/ | مالک | `username, first_name, last_name, email|mobile, biography` | کاربر به‌روز؛ 400، 401، 409 |
| POST profile/upload-image/ | مالک | multipart `profile_image` (JPG/PNG/WEBP تا ۵MB) | آدرس تصویر؛ 400، 401 |

## مکان‌ها (عمومی)
| متد و مسیر | پارامترها | نمونه پاسخ |
|---|---|---|
| GET provinces/ | — | `{"provinces":[{"province_id":1,"name":"کرمان"}]}` |
| GET cities/ | `province_id` | `{"cities":[{city_id,name,province_id,province_name,is_provincial_capital}]}` |
| GET categories/ | — | `{"categories":[{category_id,name}]}` |
| GET places/?search=باغ&city_id=1&sort_by=reviews&page=1&page_size=12 | `search, province_id, city_id, category_id, budget_level(economical|normal|luxury), inside_city(true|false), sort_by(newest|rating|reviews|name), page, page_size≤100` | `{"places":[{place_id,name,cover_image,average_rating,review_count,…}],"pagination":{page,page_size,total_count,total_pages}}`؛ 400 |
| GET places/{id}/ و places/by-slug/{slug}/ | — | `{"place":{…,images,amenities,themes,reviews(۲۰ مورد آخر)}}`؛ 404 |

تغییر: `sort_by` دو مقدار جدید، صفحه‌بندی، رفع خطای 500 جزئیات مکان، پر شدن `themes`.

## نظرات (جدید)
| متد و مسیر | دسترسی | Request | پاسخ و خطا |
|---|---|---|---|
| GET places/{id}/reviews/?page=1 | عمومی | — | `{success,reviews:[{review_id,rating,review_text,created_at,updated_at,user_id,username,full_name,is_owner}],my_review,average_rating,review_count,page,total_pages}`؛ 404 |
| POST places/{id}/reviews/ | کاربر | `{"rating":5,"review_text":"عالی بود"}` (امتیاز ۱–۵، متن ۳–۲۰۰۰) | 201 `{success,review,average_rating,review_count}`؛ 400، 401، 404، 409 تکراری |
| PATCH places/{id}/reviews/{rid}/ | مالک | همان بدنه | `{success,message,average_rating,review_count}`؛ 400، 401، 404 |
| DELETE places/{id}/reviews/{rid}/ | مالک | — | همان؛ 401، 404 |

## سفرنامه (جدید) `/travelogues`
| متد و مسیر | دسترسی | ورودی |
|---|---|---|
| GET / | عمومی (فقط منتشرشده) | `search, author, province_id, city_id, category_id, sort_by(latest|popular), page, page_size≤30` → `{travelogues,pagination}` |
| POST / | کاربر | سند کامل (زیر) یا `{"executionId":12}` برای پیش‌نویس از سفر تمام‌شده؛ 201. 400، 401، 404، 409 |
| GET mine/ | کاربر | — (حداکثر ۲۰۰ مورد) |
| GET {slug}/ | منتشرشده: عمومی؛ پیش‌نویس: مالک | — ؛ 404 |
| PUT {slug}/ | مالک | سند کامل (جایگزین کل محتوا) |
| DELETE {slug}/ | مالک | — |
| POST / DELETE {slug}/like/ | کاربر | — → `{success,likes,liked}` |

نمونه Request:
```json
{"title":"دو روز در کرمان","body":"…","cityId":1,"place":"3","startDate":"2026-05-01","endDate":"2026-05-02",
 "status":"published","image":"masal","photos":["data:image/png;base64,…"],
 "journal":[{"day":1,"title":"","text":"صبح زود رسیدیم","placeId":"3","photo":null}]}
```
نمونه پاسخ: `{"success":true,"travelogue":{"id":"story-…","title":"…","city":"کرمان","cityId":1,"author":"سارا احمدی","authorUsername":"sara","image":"masal","status":"published","startDate":"2026-05-01","journal":[…],"photos":["http://…/media/travelogues/….png"],"likes":0,"liked":false,"isOwner":true,"trip":null,"planId":null}}`

محدودیت‌ها: عنوان ۲۰۰، متن ۱۰٬۰۰۰، حداکثر ۶۰ توقف و ۶ عکس آلبوم، هر عکس ۱٫۳MB، کل بدنه ۹MB. انتشار به عنوان، شهر و متن نیاز دارد. `trip` فقط برای مالک پر است؛ ایمیل و موبایل هرگز برنمی‌گردد. لینک اشتراک: `/travelogues/{slug}` در فرانت‌اند.

## پلن‌ها `/plans`
| متد و مسیر | دسترسی | Request | پاسخ و خطا |
|---|---|---|---|
| POST generate/ | عمومی | `{"city":"کرمان","start":"2027-01-10","end":"2027-01-10","days":1,"budget":"معمولی","type":"دوستانه","outside":true,"themes":["ترکیبی"],"wanted":[]}` | `{success,plan,…}`؛ 400، 404 |
| POST save/ | کاربر | `{"plan":{title,city,start,end,days,budget,type,outside,description,wanted,dayThemes,activities}}` | پلن ذخیره‌شده؛ 400، 401، 404 |
| GET my-plans/?page&page_size≤50 | کاربر | — | `{success,plans,pagination}` |
| GET public/?province&budget&type&page | عمومی | — | `{success,plans,pagination}` |
| GET {id}/ | مالک، یا عمومی منتشرشده | — | `{success,plan}`؛ 404 |
| PUT {id}/update/ | مالک | `title,description,start,budget,type,outside,wanted,activities` | 400، 401، 404، **409 اگر پلن قبلاً اجرا شده** (جدید) |
| DELETE {id}/delete/ | مالک | — | 404، 409 اگر اجرا شده |

## اجرای سفر `/executions` (همه کاربر + مالک؛ بدون تغییر)
| متد و مسیر | Request / پارامتر | پاسخ و خطا |
|---|---|---|
| POST start/ | `{"plan_card_id":5,"start_date":"2027-01-10"}` | 201 `{execution_id,current_day,total_days}`؛ 403، 404، 409 سفر فعال |
| GET active/ | — | `{execution}`؛ 404 |
| GET my/ | `status,page,page_size` | فهرست |
| GET {id}/ و {id}/summary/ | — | جزئیات / خلاصه |
| PATCH {id}/items/{itemId}/ | `{"status":"completed","rating":5}` | 409 اگر سفر فعال نیست |
| POST/PUT {id}/memories/{itemId}/ | `{"text":"…","media_url":"…"}` | `{memory}` |
| POST {id}/memories/{itemId}/upload/ | multipart `image` تا ۵MB | `{mediaUrl}` |
| DELETE {id}/memories/{itemId}/delete/ | — | |
| GET expense-categories/ | — | `{categories}` |
| GET {id}/expenses/ | `day_id` | فهرست |
| POST {id}/expenses/create/ | `{"day_id":1,"category_id":1,"amount":50000,"title":"ناهار","execution_item_id":null}` | 201 `{expense}` |
| PATCH {id}/expenses/{eid}/ | هر کدام از فیلدهای بالا | |
| DELETE {id}/expenses/{eid}/delete/ | — | |
| PUT/PATCH {id}/days/{dayId}/update/ | `{"activities":[{title,start_time,end_time,duration_minutes,place_id,kind}]}` | فقط روزهای آینده |
| POST {id}/advance/ ، complete/ ، cancel/ | — | 409 در وضعیت نامعتبر |
