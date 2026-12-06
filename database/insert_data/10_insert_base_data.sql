-- Cities
INSERT INTO cities (name) VALUES
('کرمان'),
('تهران'),
('شیراز');

-- Amenities
INSERT INTO amenities (name, description) VALUES
('پارکینگ', 'پارکینگ طبقاتی با ظرفیت ۲۰۰ خودرو'),
('رستوران', 'دارای غذاهای محلی و سنتی'),
('سرویس بهداشتی', 'دارای سرویس بهداشتی عمومی'),
('فضای سبز', 'دارای محوطه سرسبز و مناسب استراحت'),
('اینترنت رایگان', 'امکان استفاده از اینترنت بی‌سیم رایگان');

-- Theme Categories
INSERT INTO theme_categories (title) VALUES
('طبیعت‌گردی'),
('تاریخی'),
('تفریحی'),
('فرهنگی');

-- Expense Categories
INSERT INTO expense_categories (title) VALUES
('غذا و نوشیدنی'),
('حمل‌ونقل'),
('اقامت'),
('ورودی و بلیت');