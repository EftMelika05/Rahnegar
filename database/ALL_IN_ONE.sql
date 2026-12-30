-- همه‌ی فایل‌های 01 تا 20 در یک تراکنش. فقط روی دیتابیس خالی اجرا شود.
SET client_encoding = 'UTF8';
BEGIN;

-- ===== 01_base_tables.sql =====
-- 01_base_tables.sql : کاربران، استان، شهر، دسته‌بندی، امکانات
SET client_encoding = 'UTF8';

-- Core reference tables, geography and user accounts.

CREATE TABLE provinces (
    province_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE cities (
    city_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    province_id BIGINT NOT NULL,
    name VARCHAR(100) NOT NULL,
    is_provincial_capital BOOLEAN NOT NULL DEFAULT FALSE,

    CONSTRAINT fk_cities_province
        FOREIGN KEY (province_id)
        REFERENCES provinces(province_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT uq_cities_province_name
        UNIQUE (province_id, name),

    -- Supports composite foreign keys that ensure a selected city belongs
    -- to the province stored on a plan or travelogue.
    CONSTRAINT uq_cities_city_province
        UNIQUE (city_id, province_id)
);

CREATE TABLE users (
    user_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    username VARCHAR(50) NOT NULL,
    first_name VARCHAR(75) NOT NULL,
    last_name VARCHAR(75) NOT NULL,
    email VARCHAR(254),
    mobile VARCHAR(20),
    password_hash VARCHAR(255) NOT NULL,
    biography TEXT,
    profile_image_url VARCHAR(1000),
    is_active BOOLEAN NOT NULL DEFAULT TRUE,
    joined_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT chk_users_username_length
        CHECK (char_length(trim(username)) >= 3),

    CONSTRAINT chk_users_exactly_one_contact
        CHECK (
            (email IS NOT NULL AND mobile IS NULL)
            OR
            (email IS NULL AND mobile IS NOT NULL)
        )
);

CREATE TABLE place_categories (
    category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE amenities (
    amenity_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE theme_categories (
    theme_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE expense_categories (
    expense_category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE travel_types (
    travel_type_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

-- ===== 02_places.sql =====
-- 02_places.sql : مکان‌ها، تصاویر، امکانات، تم‌ها، نظرها
SET client_encoding = 'UTF8';

-- Places, their images, facilities, themes and user reviews.

CREATE TABLE places (
    place_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug VARCHAR(180) NOT NULL UNIQUE,
    name VARCHAR(150) NOT NULL,
    description TEXT,
    inside_city BOOLEAN NOT NULL,
    budget_level VARCHAR(30),
    latitude NUMERIC(10, 7),
    longitude NUMERIC(10, 7),
    address TEXT,
    city_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_places_city
        FOREIGN KEY (city_id)
        REFERENCES cities(city_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_places_category
        FOREIGN KEY (category_id)
        REFERENCES place_categories(category_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT chk_places_budget
        CHECK (budget_level IN ('luxury', 'normal', 'economical') OR budget_level IS NULL),

    CONSTRAINT chk_places_latitude
        CHECK (latitude BETWEEN -90 AND 90 OR latitude IS NULL),

    CONSTRAINT chk_places_longitude
        CHECK (longitude BETWEEN -180 AND 180 OR longitude IS NULL)
);

CREATE TABLE place_images (
    image_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    place_id BIGINT NOT NULL,
    image_url VARCHAR(1000) NOT NULL,
    alt_text VARCHAR(250),
    sort_order INTEGER NOT NULL DEFAULT 0,
    is_cover BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_place_images_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_place_images_sort_order
        CHECK (sort_order >= 0)
);

-- Description belongs to the place-amenity relationship, not to the
-- reusable amenity itself. The same amenity can have different details
-- at different places.
CREATE TABLE place_amenities (
    place_id BIGINT NOT NULL,
    amenity_id BIGINT NOT NULL,
    description TEXT,

    PRIMARY KEY (place_id, amenity_id),

    CONSTRAINT fk_place_amenities_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_place_amenities_amenity
        FOREIGN KEY (amenity_id)
        REFERENCES amenities(amenity_id)
        ON DELETE RESTRICT
);

CREATE TABLE place_theme_categories (
    place_id BIGINT NOT NULL,
    theme_id BIGINT NOT NULL,

    PRIMARY KEY (place_id, theme_id),

    CONSTRAINT fk_place_themes_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_place_themes_theme
        FOREIGN KEY (theme_id)
        REFERENCES theme_categories(theme_id)
        ON DELETE RESTRICT
);

CREATE TABLE reviews (
    review_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,
    rating SMALLINT,
    review_text TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_reviews_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_reviews_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_reviews_rating
        CHECK (rating BETWEEN 1 AND 5 OR rating IS NULL),
    CONSTRAINT uq_reviews_user_place UNIQUE (user_id, place_id)
);

-- ===== 03_plans.sql =====
-- 03_plans.sql : پلن‌کارت‌ها و برنامه روزانه
SET client_encoding = 'UTF8';

-- Plan cards and their day-by-day activities.

CREATE TABLE plan_cards (
    plan_card_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug VARCHAR(180) NOT NULL UNIQUE,
    title VARCHAR(200) NOT NULL,
    description TEXT,
    cover_image_url VARCHAR(1000),
    budget_level VARCHAR(30),
    travel_type_id BIGINT NOT NULL,
    day_count SMALLINT NOT NULL,
    can_leave_city BOOLEAN NOT NULL DEFAULT FALSE,
    province_id BIGINT NOT NULL,
    city_id BIGINT,
    creator_user_id BIGINT,
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    visibility VARCHAR(20) NOT NULL DEFAULT 'private',
    start_date DATE,
    end_date DATE,
    is_featured BOOLEAN NOT NULL DEFAULT FALSE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_plan_cards_travel_type
        FOREIGN KEY (travel_type_id)
        REFERENCES travel_types(travel_type_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_plan_cards_province
        FOREIGN KEY (province_id)
        REFERENCES provinces(province_id)
        ON DELETE RESTRICT,

    CONSTRAINT fk_plan_cards_city_province
        FOREIGN KEY (city_id, province_id)
        REFERENCES cities(city_id, province_id)
        ON UPDATE CASCADE
        ON DELETE RESTRICT,

    CONSTRAINT fk_plan_cards_creator
        FOREIGN KEY (creator_user_id)
        REFERENCES users(user_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_plan_cards_budget
        CHECK (budget_level IN ('luxury', 'normal', 'economical') OR budget_level IS NULL),

    CONSTRAINT chk_plan_cards_days
        CHECK (day_count BETWEEN 1 AND 14),

    CONSTRAINT chk_plan_cards_status
        CHECK (status IN ('draft', 'published', 'archived')),

    CONSTRAINT chk_plan_cards_visibility
        CHECK (visibility IN ('private', 'public')),

    CONSTRAINT chk_plan_cards_dates
        CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE daily_plans (
    daily_plan_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    plan_card_id BIGINT NOT NULL,
    day_number SMALLINT NOT NULL,

    CONSTRAINT fk_daily_plans_plan_card
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_daily_plans_day
        CHECK (day_number > 0),

    CONSTRAINT uq_daily_plans_day
        UNIQUE (plan_card_id, day_number)
);

CREATE TABLE daily_activities (
    activity_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    daily_plan_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME,
    duration_minutes INTEGER,
    kind VARCHAR(60),
    distance_km NUMERIC(8, 2),
    place_id BIGINT,
    sort_order INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_daily_activities_daily_plan
        FOREIGN KEY (daily_plan_id)
        REFERENCES daily_plans(daily_plan_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_daily_activities_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_daily_activities_time
        CHECK (end_time IS NULL OR end_time > start_time),

    CONSTRAINT chk_daily_activities_duration
        CHECK (duration_minutes IS NULL OR duration_minutes > 0),

    CONSTRAINT chk_daily_activities_distance
        CHECK (distance_km IS NULL OR distance_km >= 0),

    CONSTRAINT chk_daily_activities_sort_order
        CHECK (sort_order >= 0)
);

CREATE TABLE daily_plan_theme_categories (
    daily_plan_id BIGINT NOT NULL,
    category_id BIGINT NOT NULL,
    PRIMARY KEY (daily_plan_id, category_id),
    CONSTRAINT fk_daily_plan_themes_day FOREIGN KEY (daily_plan_id)
        REFERENCES daily_plans(daily_plan_id) ON DELETE CASCADE,
    CONSTRAINT fk_daily_plan_categories_category FOREIGN KEY (category_id)
        REFERENCES place_categories(category_id) ON DELETE CASCADE
);

-- Places explicitly selected as wanted/important in the plan builder.
-- Actual scheduled visits are stored separately in daily_activities.
CREATE TABLE plan_card_places (
    plan_card_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,
    is_wanted BOOLEAN NOT NULL DEFAULT TRUE,
    sort_order INTEGER NOT NULL DEFAULT 0,

    PRIMARY KEY (plan_card_id, place_id),

    CONSTRAINT fk_plan_card_places_plan
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_plan_card_places_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_plan_card_places_sort_order
        CHECK (sort_order >= 0)
);

CREATE TABLE category_visit_durations (
    category_id BIGINT PRIMARY KEY REFERENCES place_categories(category_id) ON DELETE CASCADE,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0)
);

-- ===== 04_trip_execution.sql =====
-- 04_trip_execution.sql : اجرای سفر
SET client_encoding = 'UTF8';

-- A real trip execution is separate from its reusable plan template.
-- Execution items keep snapshots so later plan edits do not rewrite trip history.

CREATE TABLE plan_executions (
    execution_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    plan_card_id BIGINT NOT NULL,
    plan_title_snapshot VARCHAR(200) NOT NULL,
    total_days SMALLINT NOT NULL,
    start_date DATE NOT NULL,
    end_date DATE,
    current_day SMALLINT NOT NULL DEFAULT 1,
    status VARCHAR(30) NOT NULL DEFAULT 'not_started',
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_plan_executions_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_plan_executions_plan_card
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_plan_executions_total_days
        CHECK (total_days BETWEEN 1 AND 14),

    CONSTRAINT chk_plan_executions_current_day
        CHECK (current_day BETWEEN 1 AND total_days),

    CONSTRAINT chk_plan_executions_dates
        CHECK (end_date IS NULL OR end_date >= start_date),

    CONSTRAINT chk_plan_executions_status
        CHECK (status IN ('not_started', 'in_progress', 'completed', 'cancelled'))
);

CREATE TABLE execution_days (
    execution_day_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_id BIGINT NOT NULL,
    day_number SMALLINT NOT NULL,
    execution_date DATE NOT NULL,

    CONSTRAINT fk_execution_days_execution
        FOREIGN KEY (execution_id)
        REFERENCES plan_executions(execution_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_execution_days_day_number
        CHECK (day_number > 0),

    CONSTRAINT uq_execution_days_number
        UNIQUE (execution_id, day_number),

    CONSTRAINT uq_execution_days_date
        UNIQUE (execution_id, execution_date)
);

CREATE TABLE daily_execution_items (
    execution_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_day_id BIGINT NOT NULL,
    activity_id BIGINT,
    place_id BIGINT,
    title_snapshot VARCHAR(200) NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME,
    duration_minutes INTEGER,
    kind VARCHAR(60),
    sort_order INTEGER NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    rating SMALLINT,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_execution_items_execution_day
        FOREIGN KEY (execution_day_id)
        REFERENCES execution_days(execution_day_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_execution_items_activity
        FOREIGN KEY (activity_id)
        REFERENCES daily_activities(activity_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_execution_items_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_execution_items_time
        CHECK (end_time IS NULL OR end_time > start_time),

    CONSTRAINT chk_execution_items_duration
        CHECK (duration_minutes IS NULL OR duration_minutes > 0),

    CONSTRAINT chk_execution_items_sort_order
        CHECK (sort_order >= 0),

    CONSTRAINT chk_execution_items_status
        CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),

    CONSTRAINT chk_execution_items_rating
        CHECK (rating BETWEEN 1 AND 5 OR rating IS NULL)
);

CREATE TABLE execution_packing_items (
    packing_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_id BIGINT NOT NULL,
    item_title VARCHAR(200) NOT NULL,
    is_checked BOOLEAN NOT NULL DEFAULT FALSE,
    is_custom BOOLEAN NOT NULL DEFAULT FALSE,
    is_removed BOOLEAN NOT NULL DEFAULT FALSE,
    sort_order INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_packing_items_execution
        FOREIGN KEY (execution_id)
        REFERENCES plan_executions(execution_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_packing_items_sort_order
        CHECK (sort_order >= 0)
);

-- ===== 05_expenses_memories.sql =====
-- 05_expenses_memories.sql : هزینه‌ها و خاطرات
SET client_encoding = 'UTF8';

-- Expenses belong to a trip day; linking one to a specific activity is optional.

CREATE TABLE expenses (
    expense_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_day_id BIGINT NOT NULL,
    execution_item_id BIGINT,
    expense_category_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    amount NUMERIC(14, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_expenses_execution_day
        FOREIGN KEY (execution_day_id)
        REFERENCES execution_days(execution_day_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_expenses_execution_item
        FOREIGN KEY (execution_item_id)
        REFERENCES daily_execution_items(execution_item_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_expenses_category
        FOREIGN KEY (expense_category_id)
        REFERENCES expense_categories(expense_category_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_expenses_amount
        CHECK (amount > 0)
);

-- The current frontend keeps one text/photo memory per execution activity.
CREATE TABLE memories (
    memory_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_item_id BIGINT NOT NULL UNIQUE,
    memory_text TEXT,
    media_url VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_memories_execution_item
        FOREIGN KEY (execution_item_id)
        REFERENCES daily_execution_items(execution_item_id)
        ON DELETE CASCADE
);

-- ===== 06_travelogues.sql =====
-- 06_travelogues.sql : سفرنامه‌ها
SET client_encoding = 'UTF8';

-- Travelogues can be drafts created from a completed trip or independently.

CREATE TABLE travelogues (
    travelogue_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    slug VARCHAR(200) NOT NULL UNIQUE,
    user_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    summary TEXT,
    body TEXT,
    cover_image_url VARCHAR(1000),
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    city_id BIGINT,
    province_id BIGINT,
    place_id BIGINT,
    plan_card_id BIGINT,
    execution_id BIGINT UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMPTZ,

    CONSTRAINT fk_travelogues_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_travelogues_city_province
        FOREIGN KEY (city_id, province_id)
        REFERENCES cities(city_id, province_id)
        ON UPDATE CASCADE
        ON DELETE SET NULL,

    CONSTRAINT fk_travelogues_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_travelogues_plan_card
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_travelogues_execution
        FOREIGN KEY (execution_id)
        REFERENCES plan_executions(execution_id)
        ON DELETE SET NULL,

    CONSTRAINT chk_travelogues_status
        CHECK (status IN ('draft', 'published', 'archived')),

    CONSTRAINT chk_travelogues_publish_date
        CHECK (published_at IS NULL OR published_at >= created_at),

    CONSTRAINT chk_travelogues_published_state
        CHECK (status <> 'published' OR published_at IS NOT NULL),

    CONSTRAINT chk_travelogues_city_province_pair
        CHECK (city_id IS NULL OR province_id IS NOT NULL),
    start_date DATE,
    end_date DATE,
    CONSTRAINT chk_travelogues_trip_dates
        CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date)
);

CREATE TABLE travelogue_entries (
    entry_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    travelogue_id BIGINT NOT NULL,
    day_number SMALLINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    body TEXT NOT NULL,
    photo_url VARCHAR(1000),
    sort_order INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_travelogue_entries_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_travelogue_entries_day
        CHECK (day_number > 0),

    CONSTRAINT chk_travelogue_entries_sort_order
        CHECK (sort_order >= 0),

    CONSTRAINT uq_travelogue_entries_order
        UNIQUE (travelogue_id, day_number, sort_order),
    place_id BIGINT REFERENCES places(place_id) ON DELETE SET NULL
);

CREATE TABLE travelogue_photos (
    photo_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    travelogue_id BIGINT NOT NULL,
    image_url VARCHAR(1000) NOT NULL,
    alt_text VARCHAR(250),
    sort_order INTEGER NOT NULL DEFAULT 0,

    CONSTRAINT fk_travelogue_photos_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_travelogue_photos_sort_order
        CHECK (sort_order >= 0)
);

-- ===== 07_user_interactions.sql =====
-- 07_user_interactions.sql : ذخیره‌ها، دنبال‌کردن، دیدگاه‌ها و لوازم سفر
SET client_encoding = 'UTF8';

-- Likes, saves, follows, comments and password reset requests.

CREATE TABLE travelogue_likes (
    user_id BIGINT NOT NULL,
    travelogue_id BIGINT NOT NULL,
    liked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, travelogue_id),

    CONSTRAINT fk_travelogue_likes_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_travelogue_likes_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE
);

CREATE TABLE travelogue_comments (
    comment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    travelogue_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_travelogue_comments_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_travelogue_comments_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);

CREATE TABLE user_saved_places (
    user_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, place_id),

    CONSTRAINT fk_user_saved_places_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_saved_places_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE CASCADE
);

CREATE TABLE user_saved_plan_cards (
    user_id BIGINT NOT NULL,
    plan_card_id BIGINT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, plan_card_id),

    CONSTRAINT fk_user_saved_plans_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_saved_plans_plan
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id)
        ON DELETE CASCADE
);

CREATE TABLE user_saved_travelogues (
    user_id BIGINT NOT NULL,
    travelogue_id BIGINT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, travelogue_id),

    CONSTRAINT fk_user_saved_travelogues_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_saved_travelogues_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE
);

CREATE TABLE user_follows (
    follower_user_id BIGINT NOT NULL,
    followed_user_id BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (follower_user_id, followed_user_id),

    CONSTRAINT fk_user_follows_follower
        FOREIGN KEY (follower_user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_follows_followed
        FOREIGN KEY (followed_user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_user_follows_not_self
        CHECK (follower_user_id <> followed_user_id)
);

CREATE TABLE password_reset_tokens (
    reset_token_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,

    CONSTRAINT fk_password_reset_tokens_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_password_reset_token_expiry
        CHECK (expires_at > created_at)
);

-- ===== 08_indexes.sql =====
-- 08_indexes.sql : ایندکس‌ها
SET client_encoding = 'UTF8';

-- Indexes for common filters, joins, account lookups and timelines.

-- Users.
-- Case-insensitive uniqueness for usernames and emails.
CREATE UNIQUE INDEX uq_users_username_lower
    ON users (LOWER(username));

CREATE UNIQUE INDEX uq_users_email_lower
    ON users (LOWER(email))
    WHERE email IS NOT NULL;

-- Unique mobile numbers.
CREATE UNIQUE INDEX uq_users_mobile
    ON users (mobile)
    WHERE mobile IS NOT NULL;

CREATE INDEX idx_users_first_name ON users (first_name);
CREATE INDEX idx_users_last_name ON users (last_name);


-- Geography.
CREATE INDEX idx_cities_province_id ON cities (province_id);

CREATE UNIQUE INDEX uq_cities_one_capital_per_province
    ON cities (province_id)
    WHERE is_provincial_capital = TRUE;


-- Places.
CREATE INDEX idx_places_city_id ON places (city_id);
CREATE INDEX idx_places_category_id ON places (category_id);
CREATE INDEX idx_places_budget_level ON places (budget_level);
CREATE INDEX idx_places_name ON places (name);

CREATE INDEX idx_place_images_place_order
    ON place_images (place_id, sort_order);

CREATE UNIQUE INDEX uq_place_one_cover_image
    ON place_images (place_id)
    WHERE is_cover = TRUE;

CREATE INDEX idx_place_amenities_amenity_id
    ON place_amenities (amenity_id);

CREATE INDEX idx_place_themes_theme_id
    ON place_theme_categories (theme_id);

CREATE INDEX idx_reviews_place_created
    ON reviews (place_id, created_at DESC);

CREATE INDEX idx_reviews_user_id ON reviews (user_id);


-- Plans.
CREATE INDEX idx_plan_cards_province_id ON plan_cards (province_id);
CREATE INDEX idx_plan_cards_city_id ON plan_cards (city_id);
CREATE INDEX idx_plan_cards_creator_id ON plan_cards (creator_user_id);
CREATE INDEX idx_plan_cards_status_visibility
    ON plan_cards (status, visibility);

CREATE INDEX idx_plan_cards_type_id ON plan_cards (travel_type_id);
CREATE INDEX idx_daily_plans_plan_card_id ON daily_plans (plan_card_id);

CREATE INDEX idx_daily_activities_daily_plan_order
    ON daily_activities (daily_plan_id, sort_order);

CREATE INDEX idx_daily_activities_place_id ON daily_activities (place_id);
CREATE INDEX idx_daily_plan_themes_category
    ON daily_plan_theme_categories (category_id);

CREATE INDEX idx_plan_card_places_place_id
    ON plan_card_places (place_id);


-- Trip execution.
CREATE INDEX idx_plan_executions_user_status
    ON plan_executions (user_id, status);

CREATE INDEX idx_plan_executions_plan_card_id
    ON plan_executions (plan_card_id);

CREATE UNIQUE INDEX uq_one_active_execution_per_user
    ON plan_executions (user_id)
    WHERE status = 'in_progress';

CREATE INDEX idx_execution_days_execution_day
    ON execution_days (execution_id, day_number);

CREATE INDEX idx_execution_items_day_order
    ON daily_execution_items (execution_day_id, sort_order);

CREATE INDEX idx_execution_items_activity_id
    ON daily_execution_items (activity_id);

CREATE INDEX idx_execution_items_place_id
    ON daily_execution_items (place_id);

CREATE INDEX idx_packing_items_execution_id
    ON execution_packing_items (execution_id, sort_order);


-- Expenses and memories.
CREATE INDEX idx_expenses_execution_day
    ON expenses (execution_day_id, created_at DESC);

CREATE INDEX idx_expenses_execution_item
    ON expenses (execution_item_id);

CREATE INDEX idx_expenses_category
    ON expenses (expense_category_id);


-- Travelogues.
CREATE INDEX idx_travelogues_user_created
    ON travelogues (user_id, created_at DESC);

CREATE INDEX idx_travelogues_status_published
    ON travelogues (status, published_at DESC);

CREATE INDEX idx_travelogues_city_id ON travelogues (city_id);
CREATE INDEX idx_travelogues_province_id ON travelogues (province_id);
CREATE INDEX idx_travelogues_place_id ON travelogues (place_id);
CREATE INDEX idx_travelogues_plan_card_id ON travelogues (plan_card_id);

CREATE INDEX idx_travelogue_entries_travelogue_day
    ON travelogue_entries (travelogue_id, day_number, sort_order);

CREATE INDEX idx_travelogue_photos_travelogue_order
    ON travelogue_photos (travelogue_id, sort_order);


-- Social interactions.
CREATE INDEX idx_travelogue_likes_travelogue
    ON travelogue_likes (travelogue_id);

CREATE INDEX idx_travelogue_comments_travelogue
    ON travelogue_comments (travelogue_id, created_at);

CREATE INDEX idx_travelogue_comments_user
    ON travelogue_comments (user_id);

CREATE INDEX idx_saved_places_place
    ON user_saved_places (place_id);

CREATE INDEX idx_saved_plans_plan
    ON user_saved_plan_cards (plan_card_id);

CREATE INDEX idx_saved_travelogues_story
    ON user_saved_travelogues (travelogue_id);

CREATE INDEX idx_user_follows_followed
    ON user_follows (followed_user_id);

CREATE INDEX idx_password_reset_tokens_user_expiry
    ON password_reset_tokens (user_id, expires_at);

CREATE INDEX idx_travelogue_entries_place ON travelogue_entries (place_id);
CREATE INDEX idx_travelogues_published
    ON travelogues (published_at DESC, travelogue_id DESC) WHERE status = 'published';

-- ===== 09_reference_data.sql =====
-- 09_reference_data.sql : نوع سفر و دسته‌های هزینه
SET client_encoding = 'UTF8';


INSERT INTO travel_types (title)
VALUES ('دونفره'), ('خانوادگی'), ('دوستانه'), ('تک‌نفره')
ON CONFLICT (title) DO NOTHING;

INSERT INTO expense_categories (title)
VALUES ('خوراک'), ('حمل‌ونقل'), ('اقامت'), ('بلیت و تفریح'), ('خرید'), ('سایر')
ON CONFLICT (title) DO NOTHING;


-- ===== 10_places_base.sql =====
-- 10_places_base.sql : استان‌ها، شهرها، دسته‌بندی‌ها، امکانات
SET client_encoding = 'UTF8';

-- Rahnegar | 01 - Base Seed Data
-- PostgreSQL / pgAdmin Query Tool



-- =====================================================
-- 1. PROVINCES
-- =====================================================

INSERT INTO provinces (name)
VALUES
    ('کرمان'),
    ('تهران'),
    ('اصفهان'),
    ('خراسان رضوی'),
    ('فارس'),
    ('آذربایجان شرقی'),
    ('یزد'),
    ('گیلان')
ON CONFLICT (name) DO NOTHING;


-- =====================================================
-- 2. CITIES
-- =====================================================

INSERT INTO cities (province_id, name, is_provincial_capital)
SELECT
    p.province_id,
    v.city_name,
    v.is_provincial_capital
FROM (
    VALUES

    -- Kerman
    ('کرمان', 'کرمان', TRUE),
    ('کرمان', 'ماهان', FALSE),
    ('کرمان', 'بم', FALSE),
    ('کرمان', 'راین', FALSE),
    ('کرمان', 'شهداد', FALSE),
    ('کرمان', 'سیرجان', FALSE),
    ('کرمان', 'رفسنجان', FALSE),
    ('کرمان', 'شهربابک', FALSE),
    ('کرمان', 'راور', FALSE),
    ('کرمان', 'جوپار', FALSE),
    ('کرمان', 'سیرچ', FALSE),
    ('کرمان', 'کشیت', FALSE),
    ('کرمان', 'دهبکری', FALSE),
    ('کرمان', 'اختیارآباد', FALSE),
    ('کرمان', 'شفیع‌آباد', FALSE),
    ('کرمان', 'میمند', FALSE),
    ('کرمان', 'جیرفت', FALSE),
    ('کرمان', 'زرند', FALSE),
    ('کرمان', 'بردسیر', FALSE),
    ('کرمان', 'بافت', FALSE),

    -- Tehran
    ('تهران', 'تهران', TRUE),
    ('تهران', 'ری', FALSE),
    ('تهران', 'اسلامشهر', FALSE),
    ('تهران', 'شهریار', FALSE),
    ('تهران', 'ورامین', FALSE),
    ('تهران', 'دماوند', FALSE),
    ('تهران', 'پردیس', FALSE),
    ('تهران', 'پاکدشت', FALSE),

    -- Isfahan
    ('اصفهان', 'اصفهان', TRUE),
    ('اصفهان', 'کاشان', FALSE),
    ('اصفهان', 'نجف‌آباد', FALSE),
    ('اصفهان', 'خمینی‌شهر', FALSE),
    ('اصفهان', 'شهرضا', FALSE),
    ('اصفهان', 'نایین', FALSE),
    ('اصفهان', 'نطنز', FALSE),
    ('اصفهان', 'گلپایگان', FALSE),
    ('اصفهان', 'خوانسار', FALSE),
    ('اصفهان', 'سمیرم', FALSE),
    ('اصفهان', 'اردستان', FALSE),

    -- Razavi Khorasan
    ('خراسان رضوی', 'مشهد', TRUE),
    ('خراسان رضوی', 'نیشابور', FALSE),
    ('خراسان رضوی', 'سبزوار', FALSE),
    ('خراسان رضوی', 'تربت حیدریه', FALSE),
    ('خراسان رضوی', 'تربت جام', FALSE),
    ('خراسان رضوی', 'قوچان', FALSE),
    ('خراسان رضوی', 'کاشمر', FALSE),
    ('خراسان رضوی', 'گناباد', FALSE),
    ('خراسان رضوی', 'تایباد', FALSE),
    ('خراسان رضوی', 'خواف', FALSE),
    ('خراسان رضوی', 'سرخس', FALSE),

    -- Fars
    ('فارس', 'شیراز', TRUE),
    ('فارس', 'مرودشت', FALSE),
    ('فارس', 'کازرون', FALSE),
    ('فارس', 'جهرم', FALSE),
    ('فارس', 'فسا', FALSE),
    ('فارس', 'داراب', FALSE),
    ('فارس', 'لار', FALSE),
    ('فارس', 'آباده', FALSE),
    ('فارس', 'فیروزآباد', FALSE),
    ('فارس', 'نی‌ریز', FALSE),
    ('فارس', 'استهبان', FALSE),

    -- East Azerbaijan
    ('آذربایجان شرقی', 'تبریز', TRUE),
    ('آذربایجان شرقی', 'مراغه', FALSE),
    ('آذربایجان شرقی', 'مرند', FALSE),
    ('آذربایجان شرقی', 'اهر', FALSE),
    ('آذربایجان شرقی', 'میانه', FALSE),
    ('آذربایجان شرقی', 'شبستر', FALSE),
    ('آذربایجان شرقی', 'بناب', FALSE),
    ('آذربایجان شرقی', 'سراب', FALSE),
    ('آذربایجان شرقی', 'جلفا', FALSE),

    -- Yazd
    ('یزد', 'یزد', TRUE),
    ('یزد', 'میبد', FALSE),
    ('یزد', 'اردکان', FALSE),
    ('یزد', 'مهریز', FALSE),
    ('یزد', 'تفت', FALSE),
    ('یزد', 'بافق', FALSE),
    ('یزد', 'ابرکوه', FALSE),
    ('یزد', 'اشکذر', FALSE),

    -- Gilan
    ('گیلان', 'رشت', TRUE),
    ('گیلان', 'بندرانزلی', FALSE),
    ('گیلان', 'لاهیجان', FALSE),
    ('گیلان', 'آستارا', FALSE),
    ('گیلان', 'تالش', FALSE),
    ('گیلان', 'لنگرود', FALSE),
    ('گیلان', 'رودسر', FALSE),
    ('گیلان', 'رودبار', FALSE),
    ('گیلان', 'فومن', FALSE),
    ('گیلان', 'صومعه‌سرا', FALSE),
    ('گیلان', 'آستانه اشرفیه', FALSE),
    ('گیلان', 'ماسال', FALSE)

) AS v(province_name, city_name, is_provincial_capital)

JOIN provinces p
    ON p.name = v.province_name

ON CONFLICT (province_id, name)
DO UPDATE SET
    is_provincial_capital = EXCLUDED.is_provincial_capital;


-- =====================================================
-- 3. PLACE CATEGORIES
-- These categories are also used as daily trip themes.
-- =====================================================

INSERT INTO place_categories (name)
VALUES
    ('آثار تاریخی'),
    ('طبیعت‌گردی'),
    ('رستوران'),
    ('کافه'),
    ('خرید'),
    ('تفریحی'),
    ('مذهبی'),
    ('روستا')
ON CONFLICT (name) DO NOTHING;


-- =====================================================
-- 4. AMENITIES
-- =====================================================

INSERT INTO amenities (name)
SELECT v.name
FROM (VALUES
    ('معماری تاریخی'),
    ('موزه'),
    ('بازار سنتی'),
    ('حمام تاریخی'),
    ('کاروانسرا'),
    ('مسجد'),
    ('آرامگاه'),
    ('آتشکده'),
    ('باغ ایرانی'),
    ('آب‌نما'),
    ('فضای سبز'),
    ('چشم‌انداز طبیعی'),
    ('آبشار'),
    ('چشمه آب گرم'),
    ('مسیر پیاده‌روی'),
    ('مناسب عکاسی'),
    ('امکانات پیک‌نیک'),
    ('منطقه کوهستانی'),
    ('کویر'),
    ('روستای تاریخی'),
    ('خانه‌های صخره‌ای'),
    ('غذای ایرانی'),
    ('غذای محلی'),
    ('نوشیدنی گرم'),
    ('قهوه'),
    ('فضای نشستن'),
    ('فروشگاه'),
    ('مرکز خرید'),
    ('پارک شهری'),
    ('فضای خانوادگی')
) AS v(name)

WHERE NOT EXISTS (
    SELECT 1
    FROM amenities a
    WHERE a.name = v.name
);




-- =====================================================
-- 5. VERIFICATION
-- =====================================================

-- Provinces and city counts
SELECT
    p.name AS province,
    COUNT(c.city_id) AS city_count
FROM provinces p
LEFT JOIN cities c
    ON c.province_id = p.province_id
GROUP BY p.province_id, p.name
ORDER BY p.name;


-- Place categories
SELECT category_id, name
FROM place_categories
ORDER BY category_id;


-- Amenities
SELECT *
FROM amenities
ORDER BY name;


-- Daily plan categories relationship
SELECT
    tc.constraint_name,
    kcu.column_name,
    ccu.table_name AS referenced_table,
    ccu.column_name AS referenced_column
FROM information_schema.table_constraints tc
JOIN information_schema.key_column_usage kcu
    ON tc.constraint_name = kcu.constraint_name
JOIN information_schema.constraint_column_usage ccu
    ON ccu.constraint_name = tc.constraint_name
WHERE tc.table_name = 'daily_plan_theme_categories'
  AND tc.constraint_type = 'FOREIGN KEY';

-- ===== 11_places_kerman_1.sql =====
-- 11_places_kerman_1.sql : مکان‌های کرمان ۱
SET client_encoding = 'UTF8';



-- 1) ثبت یا به‌روزرسانی ۱۰ مکان تاریخی استان کرمان
INSERT INTO places (
    slug, name, description, inside_city,
    budget_level, latitude, longitude,
    address, city_id, category_id,
    created_at, updated_at
)
VALUES
(
    'ganjali-khan-complex',
    'مجموعه گنجعلی‌خان',
    'مجموعه‌ای تاریخی از دوره صفوی در مرکز شهر کرمان که شامل میدان، مدرسه، کاروان‌سرا، حمام، آب‌انبار، ضرابخانه، مسجد و بازار است. این مجموعه نمونه‌ای ارزشمند از معماری و شهرسازی دوره صفوی به شمار می‌رود.',
    TRUE, NULL, 30.2914635415, 57.0787422003,
    'کرمان، میدان گنجعلی‌خان، بازار تاریخی',
    20, 1, NOW(), NOW()
),
(
    'kerman-grand-bazaar',
    'بازار بزرگ تاریخی کرمان',
    'بازار بزرگ کرمان یکی از طولانی‌ترین مجموعه‌های بازار سنتی ایران است که در بافت قدیمی شهر قرار دارد. این بازار با راسته‌ها، سراها و معماری سنتی خود، مرکز مهمی برای تجارت و صنایع‌دستی کرمان بوده است.',
    TRUE, NULL, 30.2910407563, 57.0798597382,
    'کرمان، بافت تاریخی شهر، بازار بزرگ',
    20, 1, NOW(), NOW()
),
(
    'jabalieh-dome',
    'گنبد جبلیه',
    'بنایی تاریخی و سنگی در شرق شهر کرمان که به دلیل معماری متفاوت و مصالح سنگی خود شهرت دارد. قدمت دقیق بنا مشخص نیست و درباره زمان ساخت آن دیدگاه‌های مختلفی وجود دارد.',
    TRUE, NULL, 30.292386, 57.1167947,
    'کرمان، شرق شهر، نزدیکی گورستان صاحب‌الزمان',
    20, 1, NOW(), NOW()
),
(
    'moshtaghieh-complex',
    'مجموعه مشتاقیه (سه‌گنبدان)',
    'مجموعه‌ای آرامگاهی در شهر کرمان که به نام مشتاقیه نیز شناخته می‌شود. این بنا دارای سه گنبد و تزئینات معماری سنتی است و از آثار تاریخی شاخص شهر کرمان به شمار می‌رود.',
    TRUE, NULL, 30.2937384199, 57.0866435229,
    'کرمان، میدان شهدا، خیابان مشتاقیه',
    20, 1, NOW(), NOW()
),
(
    'moayedi-icehouse',
    'یخدان مویدی',
    'یخدانی تاریخی در شهر کرمان که برای تولید و نگهداری یخ در گذشته استفاده می‌شده است. این بنا نمونه‌ای از معماری هوشمندانه مناطق گرم و خشک ایران و شیوه‌های سنتی ذخیره‌سازی یخ است.',
    TRUE, NULL, 30.2955361211, 57.0666202943,
    'کرمان، خیابان کامیاب، یخدان مویدی',
    20, 1, NOW(), NOW()
),
(
    'shazdeh-garden',
    'باغ شاهزاده ماهان',
    'باغی تاریخی از دوره قاجار در نزدیکی شهر ماهان که به دلیل طراحی پلکانی، عمارت مرکزی، حوض‌ها و جریان آب در محور اصلی باغ شهرت دارد. این باغ از نمونه‌های برجسته باغ ایرانی و ثبت‌شده در فهرست میراث جهانی یونسکو است.',
    TRUE, NULL, 30.0249105807, 57.2824565503,
    'استان کرمان، ماهان، نزدیکی کوه‌های تیگران',
    19, 1, NOW(), NOW()
),
(
    'shah-nematollah-vali-shrine',
    'آرامگاه شاه نعمت‌الله ولی',
    'مجموعه‌ای تاریخی و مذهبی در شهر ماهان که آرامگاه شاه نعمت‌الله ولی را در خود جای داده است. این مجموعه در دوره‌های مختلف تاریخی گسترش یافته و دارای صحن‌ها، گنبدها، مناره‌ها و تزئینات معماری ارزشمند است.',
    TRUE, NULL, 30.0607373872, 57.2896195509,
    'ماهان، خیابان ولیعصر، مجموعه آرامگاه شاه نعمت‌الله ولی',
    19, 1, NOW(), NOW()
),
(
    'rayen-citadel',
    'ارگ تاریخی راین',
    'ارگی بزرگ و خشتی در شهر راین که از آثار مهم معماری دفاعی و سکونتگاهی مناطق کویری ایران محسوب می‌شود. این مجموعه دارای برج‌ها، حصارها، ورودی‌ها و بخش‌های مسکونی و اداری است.',
    TRUE, NULL, 29.5935210977, 57.4381362220,
    'راین، بخش جنوب شرقی شهر، ارگ تاریخی راین',
    17, 1, NOW(), NOW()
),
(
    'bam-citadel',
    'ارگ بم',
    'ارگ تاریخی بم یکی از بزرگ‌ترین سازه‌های خشتی جهان است که در حاشیه واحه بم قرار دارد. این مجموعه شامل حصارها، برج‌ها، دروازه‌ها و بخش‌های مسکونی و حکومتی است و در فهرست میراث جهانی یونسکو ثبت شده است.',
    TRUE, NULL, 29.0366822378, 58.4744871000,
    'بم، محدوده تاریخی ارگ بم',
    18, 1, NOW(), NOW()
),
(
    'meymand-historical-village',
    'روستای تاریخی میمند',
    'روستایی تاریخی با خانه‌های دست‌کند در دل صخره‌ها که شیوه زندگی سنتی و سازگاری انسان با محیط طبیعی را به نمایش می‌گذارد. میمند به عنوان یک منظر فرهنگی ارزشمند در فهرست میراث جهانی یونسکو ثبت شده است.',
    FALSE, NULL, 30.2298893482, 55.3763576295,
    'استان کرمان، شهرستان شهربابک، روستای میمند',
    13, 1, NOW(), NOW()
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = EXCLUDED.budget_level,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = NOW();


-- 2) حذف تصاویر قبلی همین ۱۰ مکان
DELETE FROM place_images
WHERE place_id IN (
    SELECT place_id
    FROM places
    WHERE slug IN (
        'ganjali-khan-complex',
        'kerman-grand-bazaar',
        'jabalieh-dome',
        'moshtaghieh-complex',
        'moayedi-icehouse',
        'shazdeh-garden',
        'shah-nematollah-vali-shrine',
        'rayen-citadel',
        'bam-citadel',
        'meymand-historical-village'
    )
);


-- 3) ثبت تصاویر مکان‌ها
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    v.image_url,
    p.name,
    v.sort_order,
    v.sort_order = 1
FROM (
    VALUES
    ('ganjali-khan-complex', 'https://lh3.googleusercontent.com/grass-cs/AABkmLeWtTqvXOQYnxhTvuLzdUrtsb4wk9fKdEDUU_z_BydN9KqNDs6D-mMpxnVc3v2NfSwfDsID-g5CxjhSfRaWT-73I3bQ-MD4K2XF8dCCWWfSpyTJhz59xjM9sjWo-k24gFOuDvXmBmWebgs=w426-h240-k-no', 1),

    ('kerman-grand-bazaar', 'https://lh3.googleusercontent.com/grass-cs/AABkmLeG2QCD9iDFVkDr2h6XESUMi2sfrdIshNLm18_8a8HSl0gM2PBzolDF6JZ2RHu-Pn00iDelQfPUs-sZ_OCWgpPYt-6dNBXywv31xSZDggBVBWSkBZxBucLLPQPt4uuyIHIng3i6=w152-h86-k-no', 1),

    ('jabalieh-dome', 'https://images.openai.com/static-rsc-4/7IWI2OjurLqBWw9A7_e5THg5IQMP5SEQ5l3zTCFpcO3Fqmx-pfGR31i43a3V1aG8Mj-0z5g3tcgNI3Y6tfUOW1t-jd51qzrOcYMMdROHR2UBaVbfllOR-w3OzSDQmGRNdPRNyAsxto9XltUjCir4SbraBCNvxaMPDXDPI2x8WF4?purpose=inline', 1),

    ('moshtaghieh-complex', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFespsVnPoPxCCwpriNKuXhBXXfr_l4QZCtxiT6zu9yg&s=10', 1),
    ('moshtaghieh-complex', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQ1wEWg2KC4cL0D4t0orc77PskIrkErn1QzNcA43uW1ow&s=10', 2),

    ('moayedi-icehouse', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcT6afG5i6Jb6smHhxRHmAnPYZwGLd7nNGkyxa6KsR6cyQ&s=10', 1),

    ('shazdeh-garden', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSREsgonyoQzP6gwUwMDsAKsisDul2ONWv2EMN-TvCoKQ&s=10', 1),

    ('shah-nematollah-vali-shrine', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRAIevOU2-78lhZYa2ArKgbklXk0X6yd57twbBZowOjyA&s=10', 1),

    ('rayen-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRwd5k0APwb0Zewl7Ism0JVdv3kJavOA5k7euwA5WwcOw&s=10', 1),

    ('bam-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFPFeSxqMC_7CUPuutoHtgHqvAm5FCpnb-1zuVKIJZZQ&s=10', 1),
    ('bam-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcQuP-fDIKfjKM6M1XgdarybhPUt3DRjNzq_HYTXRiJgVw&s=10', 2),
    ('bam-citadel', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRh2daXZDNFQiyH7GrMen3uB3iGBtvr-rUHPvdvS7Q2YQ&s=10', 3),

    ('meymand-historical-village', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRF6tBfSM4cA--fZLiUk__IZsQ7FPRVD7ASWEDCEJpISg&s=10', 1),
    ('meymand-historical-village', 'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTjB4xvm0cKoOaregEHFGWxgNw17DksKhHcActCjmD-vA&s=10', 2)
) AS v(slug, image_url, sort_order)
JOIN places p ON p.slug = v.slug;


-- 4) افزودن امکانات در صورت نبودن
INSERT INTO amenities (name)
SELECT DISTINCT v.name
FROM (
    VALUES
    ('معماری تاریخی'),
    ('بازار سنتی'),
    ('حمام تاریخی'),
    ('کاروانسرا'),
    ('مسجد'),
    ('آرامگاه'),
    ('باغ ایرانی'),
    ('آب‌نما'),
    ('مناسب عکاسی'),
    ('روستای تاریخی'),
    ('خانه‌های صخره‌ای')
) AS v(name)
WHERE NOT EXISTS (
    SELECT 1 FROM amenities a WHERE a.name = v.name
);


-- 5) اتصال امکانات به مکان‌ها
INSERT INTO place_amenities (place_id, amenity_id, description)
SELECT
    p.place_id,
    a.amenity_id,
    NULL
FROM (
    VALUES
    ('ganjali-khan-complex', 'معماری تاریخی'),
    ('ganjali-khan-complex', 'بازار سنتی'),
    ('ganjali-khan-complex', 'حمام تاریخی'),
    ('ganjali-khan-complex', 'کاروانسرا'),
    ('ganjali-khan-complex', 'مسجد'),

    ('kerman-grand-bazaar', 'معماری تاریخی'),
    ('kerman-grand-bazaar', 'بازار سنتی'),

    ('jabalieh-dome', 'معماری تاریخی'),
    ('jabalieh-dome', 'مناسب عکاسی'),

    ('moshtaghieh-complex', 'معماری تاریخی'),
    ('moshtaghieh-complex', 'آرامگاه'),

    ('moayedi-icehouse', 'معماری تاریخی'),
    ('moayedi-icehouse', 'مناسب عکاسی'),

    ('shazdeh-garden', 'باغ ایرانی'),
    ('shazdeh-garden', 'آب‌نما'),
    ('shazdeh-garden', 'مناسب عکاسی'),

    ('shah-nematollah-vali-shrine', 'معماری تاریخی'),
    ('shah-nematollah-vali-shrine', 'آرامگاه'),
    ('shah-nematollah-vali-shrine', 'مسجد'),

    ('rayen-citadel', 'معماری تاریخی'),
    ('rayen-citadel', 'مناسب عکاسی'),

    ('bam-citadel', 'معماری تاریخی'),
    ('bam-citadel', 'مناسب عکاسی'),

    ('meymand-historical-village', 'روستای تاریخی'),
    ('meymand-historical-village', 'خانه‌های صخره‌ای'),
    ('meymand-historical-village', 'مناسب عکاسی')
) AS v(slug, amenity_name)
JOIN places p ON p.slug = v.slug
JOIN amenities a ON a.name = v.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities pa
    WHERE pa.place_id = p.place_id
      AND pa.amenity_id = a.amenity_id
);




-- 6) بررسی نتیجه
SELECT
    p.place_id,
    p.name,
    c.name AS city,
    p.budget_level,
    COUNT(DISTINCT pi.image_id) AS image_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
WHERE p.slug IN (
    'ganjali-khan-complex',
    'kerman-grand-bazaar',
    'jabalieh-dome',
    'moshtaghieh-complex',
    'moayedi-icehouse',
    'shazdeh-garden',
    'shah-nematollah-vali-shrine',
    'rayen-citadel',
    'bam-citadel',
    'meymand-historical-village'
)
GROUP BY p.place_id, p.name, c.name, p.budget_level
ORDER BY p.place_id;

-- ===== 12_places_kerman_2.sql =====
-- 12_places_kerman_2.sql : مکان‌های کرمان ۲
SET client_encoding = 'UTF8';



-- 1) ثبت مکان‌ها
INSERT INTO places (
    slug, name, description, inside_city,
    budget_level, latitude, longitude,
    address, city_id, category_id,
    created_at, updated_at
)
SELECT
    d.slug,
    d.name,
    d.description,
    d.inside_city,
    NULL,
    d.latitude,
    d.longitude,
    d.address,
    c.city_id,
    pc.category_id,
    NOW(),
    NOW()
FROM (
    VALUES
    (
        'fathabad-garden',
        'باغ فتح‌آباد',
        'باغ فتح‌آباد یا باغ بیگلربیگی در اختیارآباد کرمان از باغ‌های تاریخی دوره قاجار است. این مجموعه با عمارت مرکزی، حوض‌ها، مسیرهای باغ و فضای سبز، نمونه‌ای از باغ‌سازی ایرانی در منطقه کرمان به شمار می‌رود.',
        TRUE, 30.3457, 56.9194,
        'استان کرمان، اختیارآباد، باغ فتح‌آباد',
        'اختیارآباد', 'آثار تاریخی'
    ),
    (
        'harandi-garden',
        'باغ هرندی',
        'باغ هرندی از باغ‌های تاریخی شهر کرمان است که در دوره قاجار شکل گرفته است. عمارت این باغ امروزه میزبان بخش‌هایی از موزه‌های فرهنگی و تاریخی از جمله موزه سازهای سنتی است.',
        TRUE, 30.287778, 57.060722,
        'کرمان، باغ هرندی، خیابان بهمنیار',
        'کرمان', 'آثار تاریخی'
    ),
    (
        'ibrahim-khan-complex',
        'مجموعه ابراهیم‌خان',
        'مجموعه ابراهیم‌خان از بناهای ارزشمند دوره قاجار در بافت تاریخی کرمان است. این مجموعه شامل مدرسه، حمام، بازار و آب‌انبار بوده و معماری و کاشی‌کاری آن از ویژگی‌های شاخص بنا محسوب می‌شود.',
        TRUE, 30.291389, 57.078333,
        'کرمان، بازار بزرگ، مجموعه ابراهیم‌خان',
        'کرمان', 'آثار تاریخی'
    ),
    (
        'khajeh-atabak-tomb',
        'آرامگاه خواجه اتابک',
        'آرامگاه خواجه اتابک از بناهای تاریخی دوره سلجوقی در شهر کرمان است. این بنا با تزئینات آجری و عناصر معماری سنتی، از آثار ارزشمند تاریخی شهر به شمار می‌رود.',
        TRUE, 30.2989, 57.079735,
        'کرمان، محدوده بازار تاریخی، آرامگاه خواجه اتابک',
        'کرمان', 'آثار تاریخی'
    ),
    (
        'keshit-village',
        'روستای کشیت',
        'روستای کشیت در منطقه گلباف استان کرمان قرار دارد و به دلیل چشم‌اندازهای طبیعی، بافت روستایی و جاذبه‌های اطراف آن شناخته می‌شود. در نزدیکی روستا دره و آبشار کشیت نیز قرار گرفته‌اند.',
        TRUE, 29.85197, 58.14165,
        'استان کرمان، شهرستان کرمان، بخش گلباف، روستای کشیت',
        'کشیت', 'روستا'
    ),
    (
        'sirch-village',
        'روستای سیرچ',
        'سیرچ روستایی کوهستانی در محدوده شهرستان کرمان و بخش شهداد است. این منطقه به دلیل آب‌وهوای متفاوت با نواحی کویری اطراف، باغ‌ها، چشم‌انداز کوهستانی و طبیعت سرسبز شناخته می‌شود.',
        TRUE, 30.19802, 57.55985,
        'استان کرمان، بخش شهداد، روستای سیرچ',
        'سیرچ', 'روستا'
    )
) AS d(
    slug, name, description, inside_city,
    latitude, longitude, address, city_name, category_name
)
JOIN cities c ON c.name = d.city_name
JOIN place_categories pc ON pc.name = d.category_name
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = NULL,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = NOW();


-- 2) ثبت تصاویر
WITH image_data(slug, image_url, alt_text, sort_order, is_cover) AS (
    VALUES
    (
        'fathabad-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/010215-Kerman-IMG%200681-2.jpg?width=1280',
        'نمای باغ فتح‌آباد',
        0, TRUE
    ),
    (
        'fathabad-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/010215-Kerman-IMG%200692-2.jpg?width=1280',
        'عمارت و فضای باغ فتح‌آباد',
        1, FALSE
    ),

    (
        'harandi-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Harandi%20Garden.jpg?width=1280',
        'نمای باغ هرندی',
        0, TRUE
    ),
    (
        'harandi-garden',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Harandi%20Museum%201.jpg?width=1280',
        'عمارت و موزه باغ هرندی',
        1, FALSE
    ),

    (
        'ibrahim-khan-complex',
        'https://commons.wikimedia.org/wiki/Special:FilePath/مجموعه%20ابراهیم%20خان1.jpg?width=1280',
        'نمای مجموعه ابراهیم‌خان',
        0, TRUE
    ),
    (
        'ibrahim-khan-complex',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Hamam%20Ebrahim%20khan%20.%20Kerman.png?width=1280',
        'حمام ابراهیم‌خان',
        1, FALSE
    ),

    (
        'khajeh-atabak-tomb',
        'https://commons.wikimedia.org/wiki/Special:FilePath/20180406%20183734Tomb%20of%20Khajeh%20Atabak%20-%20Kerman.jpg?width=1280',
        'آرامگاه خواجه اتابک',
        0, TRUE
    ),
    (
        'khajeh-atabak-tomb',
        'https://commons.wikimedia.org/wiki/Special:FilePath/آرامگاه%20خواجه%20اتابک%201.jpg?width=1280',
        'جزئیات معماری آرامگاه خواجه اتابک',
        1, FALSE
    ),

    (
        'keshit-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Keshit%20Village%2C%20Kerman%20provine%2C%20Iran.png?width=1280',
        'نمای هوایی روستای کشیت',
        0, TRUE
    ),
    (
        'keshit-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/۲۰۱۸۰۴۱۴%201۷۴۷۵۲%20چشمه%20کشیت.jpg?width=1280',
        'چشمه و طبیعت اطراف کشیت',
        1, FALSE
    ),

    (
        'sirch-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/منطقه%20گردشگری%20سیرچ%20ازجاده%20آبگرم%20و%20گلباف،%20ص1%20Sirch%20Tourism%20Village%20zone،%20Shahdad،%20Kerman%20-%20panoramio.jpg?width=1280',
        'منطقه گردشگری سیرچ',
        0, TRUE
    ),
    (
        'sirch-village',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Sirch%20mountains%20کوه‌های%20سیرچ%20-%20panoramio.jpg?width=1280',
        'کوهستان‌های سیرچ',
        1, FALSE
    )
)
INSERT INTO place_images (
    place_id, image_url, alt_text,
    sort_order, is_cover, created_at
)
SELECT
    p.place_id,
    d.image_url,
    d.alt_text,
    d.sort_order,
    d.is_cover,
    NOW()
FROM image_data d
JOIN places p ON p.slug = d.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images old
    WHERE old.place_id = p.place_id
      AND old.image_url = d.image_url
);


-- 3) ثبت امکانات
WITH amenity_data(name) AS (
    VALUES
    ('عمارت تاریخی'),
    ('باغ ایرانی'),
    ('فضای سبز'),
    ('موزه'),
    ('معماری قاجاری'),
    ('کاشی‌کاری سنتی'),
    ('حمام تاریخی'),
    ('مدرسه تاریخی'),
    ('بازار سنتی'),
    ('آب‌انبار تاریخی'),
    ('معماری سلجوقی'),
    ('تزئینات آجری'),
    ('بافت روستایی'),
    ('چشم‌انداز کوهستانی'),
    ('طبیعت‌گردی'),
    ('آبشار و چشمه')
)
INSERT INTO amenities (name)
SELECT d.name
FROM amenity_data d
WHERE NOT EXISTS (
    SELECT 1 FROM amenities a WHERE a.name = d.name
);


-- 4) اتصال امکانات به مکان‌ها
WITH link_data(slug, amenity_name, description) AS (
    VALUES
    ('fathabad-garden', 'عمارت تاریخی', 'عمارت اصلی باغ فتح‌آباد'),
    ('fathabad-garden', 'باغ ایرانی', 'طراحی باغ و مسیرهای محوری'),
    ('fathabad-garden', 'فضای سبز', 'فضای سبز و درختان باغ'),
    ('fathabad-garden', 'مناسب عکاسی', 'چشم‌انداز معماری باغ'),

    ('harandi-garden', 'عمارت تاریخی', 'عمارت تاریخی باغ هرندی'),
    ('harandi-garden', 'باغ ایرانی', 'محوطه باغ تاریخی'),
    ('harandi-garden', 'موزه', 'موزه‌های فرهنگی مجموعه'),

    ('ibrahim-khan-complex', 'حمام تاریخی', 'حمام تاریخی ابراهیم‌خان'),
    ('ibrahim-khan-complex', 'مدرسه تاریخی', 'مدرسه ابراهیم‌خان'),
    ('ibrahim-khan-complex', 'بازار سنتی', 'بازار و قیصریه مجموعه'),
    ('ibrahim-khan-complex', 'آب‌انبار تاریخی', 'آب‌انبار مجموعه'),

    ('khajeh-atabak-tomb', 'معماری سلجوقی', 'ساختار معماری دوره سلجوقی'),
    ('khajeh-atabak-tomb', 'تزئینات آجری', 'تزئینات آجری بنا'),

    ('keshit-village', 'بافت روستایی', 'بافت و سکونتگاه روستایی'),
    ('keshit-village', 'آبشار و چشمه', 'جاذبه‌های طبیعی اطراف روستا'),
    ('keshit-village', 'طبیعت‌گردی', 'دره و طبیعت اطراف کشیت'),

    ('sirch-village', 'بافت روستایی', 'بافت روستای سیرچ'),
    ('sirch-village', 'چشم‌انداز کوهستانی', 'چشم‌انداز ارتفاعات اطراف'),
    ('sirch-village', 'فضای سبز', 'باغ‌ها و فضای طبیعی منطقه')
)
INSERT INTO place_amenities (place_id, amenity_id, description)
SELECT p.place_id, a.amenity_id, d.description
FROM link_data d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities old
    WHERE old.place_id = p.place_id
      AND old.amenity_id = a.amenity_id
);




-- 5) بررسی ثبت مکان‌ها و تصاویر
SELECT
    p.name,
    c.name AS city,
    pc.name AS category,
    p.budget_level,
    COUNT(DISTINCT pi.image_id) AS image_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
WHERE p.slug IN (
    'fathabad-garden',
    'harandi-garden',
    'ibrahim-khan-complex',
    'khajeh-atabak-tomb',
    'keshit-village',
    'sirch-village'
)
GROUP BY p.place_id, p.name, c.name, pc.name, p.budget_level
ORDER BY p.name;

-- ===== 13_places_kerman_3.sql =====
-- 13_places_kerman_3.sql : مکان‌ها
SET client_encoding = 'UTF8';



-- 1) ثبت یا به‌روزرسانی مکان‌ها
INSERT INTO places (
    slug,
    name,
    description,
    inside_city,
    budget_level,
    latitude,
    longitude,
    address,
    city_id,
    category_id
)
VALUES
(
    'gohar-park',
    'دهکده تفریحی و گردشگری گهرپارک',
    'مجموعه بزرگ تفریحی و گردشگری سیرجان با امکاناتی مانند شهربازی سرپوشیده، پارک آبی، زیپ‌لاین، باغ‌وحش، فضاهای ورزشی، رستوران و اقامتگاه.',
    FALSE,
    'normal',
    29.273521,
    55.554405,
    'استان کرمان، سیرجان، کیلومتر ۲۰ جاده سیرجان به شیراز',
    15,
    6
),
(
    'royal-park-kerman',
    'رویال پارک کرمان',
    'مجموعه تفریحی سرپوشیده در بلوار پرستار کرمان با امکانات سرگرمی و بازی‌های خانوادگی.',
    TRUE,
    'luxury',
    30.2883115,
    57.0253602,
    'کرمان، بلوار پرستار، جنب پارک مادر',
    20,
    6
),
(
    'kerman-amusement-park',
    'شهربازی کرمان',
    'شهربازی کرمان در محدوده میدان پژوهش و بلوار ۲۲ بهمن، دارای وسایل بازی و سرگرمی برای کودکان و بزرگسالان.',
    TRUE,
    'economical',
    30.2625,
    57.1025,
    'کرمان، میدان پژوهش، بلوار ۲۲ بهمن',
    20,
    6
),
(
    'misagh-mellat-cable-car',
    'تله‌کابین میثاق ملل کرمان',
    'مجموعه تفریحی تله‌کابین در پارک پردیسان کرمان با مسیر هوایی، دو ایستگاه و چشم‌انداز کوهستان و شهر.',
    TRUE,
    'normal',
    30.2871,
    57.12236,
    'کرمان، پارک پردیسان، محدوده جنگل قائم',
    20,
    6
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = EXCLUDED.budget_level,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = CURRENT_TIMESTAMP;


-- 2) افزودن تصاویر
INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    v.image_url,
    v.alt_text,
    v.sort_order,
    v.is_cover
FROM (
    VALUES
    (
        'gohar-park',
        'https://commons.wikimedia.org/wiki/Special:FilePath/Goharpark.jpg?width=1280',
        'تصویر مجموعه گهرپارک سیرجان',
        1,
        TRUE
    ),
    (
        'royal-park-kerman',
        'https://eti.adschi.com/public/imports/ir-google/4f4acca7c79d3c240c5d9cc7.jpg',
        'تصویر فضای داخلی رویال پارک کرمان',
        1,
        TRUE
    ),
    (
        'kerman-amusement-park',
        'https://ak-d.tripcdn.com/images/0HJ3g12000i7u4m3l788B.jpg',
        'تصویر وسایل بازی شهربازی کرمان',
        1,
        TRUE
    ),
    (
        'misagh-mellat-cable-car',
        'https://telecabiniran.com/projects/kerman/7.webp',
        'نمای مسیر تله‌کابین میثاق ملل',
        1,
        TRUE
    ),
    (
        'misagh-mellat-cable-car',
        'https://telecabiniran.com/projects/kerman/8.webp',
        'تصویر کابین و ایستگاه تله‌کابین کرمان',
        2,
        FALSE
    )
) AS v(slug, image_url, alt_text, sort_order, is_cover)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.image_url = v.image_url
);


-- 3) افزودن امکانات
INSERT INTO amenities (name)
SELECT DISTINCT v.name
FROM (
    VALUES
        ('پارکینگ'),
        ('رستوران'),
        ('سرویس بهداشتی'),
        ('بازی و سرگرمی'),
        ('فضای خانوادگی'),
        ('امکانات ورزشی'),
        ('اقامتگاه'),
        ('پارک آبی'),
        ('زیپ‌لاین'),
        ('باغ‌وحش'),
        ('کافه'),
        ('چشم‌انداز طبیعی')
) AS v(name)
WHERE NOT EXISTS (
    SELECT 1
    FROM amenities a
    WHERE a.name = v.name
);


-- 4) اتصال امکانات به مکان‌ها
INSERT INTO place_amenities (
    place_id,
    amenity_id,
    description
)
SELECT
    p.place_id,
    a.amenity_id,
    v.description
FROM (
    VALUES
        ('gohar-park', 'پارکینگ', 'پارکینگ مجموعه'),
        ('gohar-park', 'رستوران', 'رستوران‌ها و فضاهای پذیرایی'),
        ('gohar-park', 'سرویس بهداشتی', 'امکانات رفاهی'),
        ('gohar-park', 'بازی و سرگرمی', 'شهربازی و سرگرمی‌های متنوع'),
        ('gohar-park', 'امکانات ورزشی', 'فضاهای ورزشی'),
        ('gohar-park', 'اقامتگاه', 'امکانات اقامتی'),
        ('gohar-park', 'پارک آبی', 'پارک آبی مجموعه'),
        ('gohar-park', 'زیپ‌لاین', 'زیپ‌لاین تفریحی'),
        ('gohar-park', 'باغ‌وحش', 'بخش حیات‌وحش مجموعه'),

        ('royal-park-kerman', 'بازی و سرگرمی', 'بازی‌های تفریحی سرپوشیده'),
        ('royal-park-kerman', 'فضای خانوادگی', 'مناسب تفریح خانوادگی'),
        ('royal-park-kerman', 'کافه', 'امکانات پذیرایی'),

        ('kerman-amusement-park', 'بازی و سرگرمی', 'وسایل بازی شهربازی'),
        ('kerman-amusement-park', 'فضای خانوادگی', 'مناسب تفریح خانوادگی'),
        ('kerman-amusement-park', 'پارکینگ', 'پارکینگ مراجعه‌کنندگان'),

        ('misagh-mellat-cable-car', 'چشم‌انداز طبیعی', 'نمای کوهستان و شهر'),
        ('misagh-mellat-cable-car', 'رستوران', 'امکانات پذیرایی در محدوده مجموعه'),
        ('misagh-mellat-cable-car', 'بازی و سرگرمی', 'تجربه تفریحی تله‌کابین'),
        ('misagh-mellat-cable-car', 'پارکینگ', 'دسترسی به پارک پردیسان')
) AS v(slug, amenity_name, description)
JOIN places p ON p.slug = v.slug
JOIN amenities a ON a.name = v.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities pa
    WHERE pa.place_id = p.place_id
      AND pa.amenity_id = a.amenity_id
);



-- ===== 14_places_shopping.sql =====
-- 14_places_shopping.sql : مراکز خرید
SET client_encoding = 'UTF8';



-- ثبت ۴ مرکز خرید دارای تصویر
INSERT INTO places (
    slug, name, description, inside_city,
    budget_level, latitude, longitude,
    address, city_id, category_id
)
VALUES
(
    'kerman-mall',
    'کرمان مال',
    'مجتمع تجاری و چندمنظوره کرمان با فروشگاه‌ها، هایپرمارکت، رستوران و فضاهای تفریحی.',
    TRUE, 'luxury',
    30.287000, 57.076625,
    'کرمان، محدوده بافت تاریخی شهر',
    20, 5
),
(
    'first-tower-kerman',
    'برج اول کرمان',
    'مجتمع تجاری و اداری چندطبقه در بلوار جمهوری کرمان.',
    TRUE, 'luxury',
    30.269550, 56.994380,
    'کرمان، بلوار جمهوری، برج اول',
    20, 5
),
(
    'ziggurat-shopping-center',
    'مرکز خرید زیگورات',
    'مجتمع تجاری و تفریحی زیگورات سیرجان با فروشگاه‌ها و فضاهای پذیرایی.',
    TRUE, 'normal',
    29.438375, 55.688750,
    'سیرجان، بلوار سید جمال‌الدین اسدآبادی',
    15, 5
),
(
    'atlas-shopping-center-bam',
    'مرکز خرید اطلس بم',
    'مجتمع تجاری اطلس در شهر بم با واحدهای تجاری و فروشگاه‌های متنوع.',
    TRUE, 'economical',
    29.105840, 58.358090,
    'بم، خیابان کاشانی ۷، پلاک ۴۸',
    18, 5
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = EXCLUDED.budget_level,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = CURRENT_TIMESTAMP;


-- ثبت تصاویر
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    v.image_url,
    v.alt_text,
    v.sort_order,
    v.is_cover
FROM (
    VALUES
    (
        'kerman-mall',
        'https://thekermanmall.ir/WEB/wp-content/uploads/2025/11/11-1-2-scaled.webp',
        'نمای ورودی کرمان مال',
        1, TRUE
    ),
    (
        'first-tower-kerman',
        'https://saytal.com/wp-content/uploads/2022/01/19.jpg',
        'نمای برج اول کرمان',
        1, TRUE
    ),
    (
        'ziggurat-shopping-center',
        'https://static.getoccupi.com/uploads/mall/cover_photo/720/1117258cf728d2bb1d74a2335382a9f0%282%29.jpeg',
        'ورودی مرکز خرید زیگورات',
        1, TRUE
    ),
    (
        'atlas-shopping-center-bam',
        'https://iranianatlas.ir/uploads/thumbs/slider/2018/07/1088x556_112746Bc1088-8.jpg',
        'نمای مرکز خرید اطلس بم',
        1, TRUE
    )
) AS v(slug, image_url, alt_text, sort_order, is_cover)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.image_url = v.image_url
);



-- ===== 15_images_1.sql =====
-- 15_images_1.sql : تصاویر
SET client_encoding = 'UTF8';



-- 1) به‌روزرسانی تصاویر موجود
WITH targets(slug, image_url, alt_text) AS (
    VALUES
    (
        'atlas-shopping-center-bam',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFzKZs3AR0ep6PK1AOYXtAqHzPdW7Nj5_5IYB7P29ewA&s=10',
        'تصویر مرکز خرید اطلس بم'
    ),
    (
        'kerman-mall',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROFxnduvBhNn41pMYRPCkJ6i1z4AeTI--7Szi1krjd7Q&s=10',
        'تصویر کرمان مال'
    ),
    (
        'kerman-amusement-park',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsk0JjssiF5UGLe11F6JjBRlrt4RchFDIa1MVxC1I--w&s=10',
        'تصویر شهربازی کرمان'
    ),
    (
        'sirch-village',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSBMoOe_D70w7jCjjphq5AOWoAOnseQCxoXf8qQ7ojpVg&s=10',
        'تصویر روستای سیرچ'
    )
),
selected AS (
    SELECT
        p.place_id,
        t.image_url,
        t.alt_text,
        (
            SELECT pi.image_id
            FROM place_images pi
            WHERE pi.place_id = p.place_id
            ORDER BY COALESCE(pi.is_cover, FALSE) DESC,
                     pi.sort_order,
                     pi.image_id
            LIMIT 1
        ) AS image_id
    FROM targets t
    JOIN places p ON p.slug = t.slug
)
UPDATE place_images pi
SET
    image_url = s.image_url,
    alt_text = s.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM selected s
WHERE pi.image_id = s.image_id;


-- 2) افزودن تصویر برای مکان‌هایی که تصویر ندارند
WITH targets(slug, image_url, alt_text) AS (
    VALUES
    (
        'atlas-shopping-center-bam',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcRFzKZs3AR0ep6PK1AOYXtAqHzPdW7Nj5_5IYB7P29ewA&s=10',
        'تصویر مرکز خرید اطلس بم'
    ),
    (
        'kerman-mall',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcROFxnduvBhNn41pMYRPCkJ6i1z4AeTI--7Szi1krjd7Q&s=10',
        'تصویر کرمان مال'
    ),
    (
        'kerman-amusement-park',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcTsk0JjssiF5UGLe11F6JjBRlrt4RchFDIa1MVxC1I--w&s=10',
        'تصویر شهربازی کرمان'
    ),
    (
        'sirch-village',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSBMoOe_D70w7jCjjphq5AOWoAOnseQCxoXf8qQ7ojpVg&s=10',
        'تصویر روستای سیرچ'
    )
)
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    t.image_url,
    t.alt_text,
    1,
    TRUE
FROM targets t
JOIN places p ON p.slug = t.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);




-- 3) بررسی تصاویر نهایی
SELECT
    p.name,
    pi.image_url,
    pi.is_cover
FROM places p
JOIN place_images pi ON pi.place_id = p.place_id
WHERE p.slug IN (
    'atlas-shopping-center-bam',
    'kerman-mall',
    'kerman-amusement-park',
    'sirch-village'
)
ORDER BY p.name, pi.sort_order;

-- ===== 16_places_food.sql =====
-- 16_places_food.sql : مکان‌ها و تصاویر
SET client_encoding = 'UTF8';



-- 1) ثبت رستوران‌ها
INSERT INTO places (
    slug, name, description, inside_city, budget_level,
    latitude, longitude, address, city_id, category_id
)
VALUES
(
    'pizza-vita-kerman',
    'پیتزا ویتا',
    'رستوران ایتالیایی با انواع پیتزا، برگر، پنینی و سالاد در محوطه هتل ایرانگردی کرمان.',
    TRUE, 'normal',
    30.28483, 57.03424,
    'کرمان، چهارراه شفا، محوطه هتل ایرانگردی',
    20, 3
),
(
    'abgoosht-zangiabad',
    'آبگوشت زنگی‌آباد',
    'رستوران سنتی کرمانی با غذاهای محلی از جمله آبگوشت و بزقورمه.',
    TRUE, 'economical',
    30.29875, 57.03625,
    'کرمان، محدوده زنگی‌آباد، کد مکانی 72XP+VPC',
    20, 3
),
(
    'dido-italian-restaurant',
    'رستوران ایتالیایی دیدو',
    'رستوران با منوی غذاهای ایتالیایی، پیتزا، پاستا و غذاهای فست‌فودی.',
    TRUE, 'normal',
    30.29625, 57.03125,
    'کرمان، کد مکانی 72WJ+626',
    20, 3
),
(
    'we-lounge-kerman',
    'رستوران وی لانژ',
    'رستوران مدرن با منوی غذاهای ایتالیایی و بین‌المللی.',
    TRUE, 'luxury',
    30.30125, 57.03125,
    'کرمان، کد مکانی 822J+2XF',
    20, 3
),
(
    'pasta-la-vista-kerman',
    'پاستا لاویستا',
    'رستوران ایتالیایی با تمرکز بر انواع پاستا و غذاهای دست‌ساز.',
    TRUE, 'normal',
    30.29375, 57.03875,
    'کرمان، کد مکانی 72VQ+CCF',
    20, 3
),
(
    'alma-pizza-kerman',
    'پیتزا آلما',
    'پیتزافروشی با انواع پیتزاهای ایتالیایی و ترکیبی.',
    TRUE, 'normal',
    30.28875, 57.03125,
    'کرمان، خیابان هزار و یک شب، کد مکانی 72QJ+VW4',
    20, 3
),
(
    'shabdiz-restaurant-sirjan',
    'رستوران شبدیز',
    'رستوران با فضای باغی و منوی غذاهای ایرانی و کبابی.',
    TRUE, 'luxury',
    29.51875, 55.62875,
    'سیرجان، کد مکانی GJ9H+6J6',
    15, 3
),
(
    'paytakht-restaurant-rayen',
    'رستوران پایتخت',
    'رستوران ایرانی در شهر راین با انواع غذاهای سنتی و کبابی.',
    TRUE, 'economical',
    29.60125, 57.43625,
    'راین، کد مکانی JC2P+WC3',
    17, 3
)
ON CONFLICT (slug) DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = EXCLUDED.budget_level,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = NOW();


-- 2) افزودن عکس‌ها
INSERT INTO place_images (
    place_id, image_url, alt_text, sort_order, is_cover
)
SELECT
    p.place_id,
    v.image_url,
    v.alt_text,
    1,
    TRUE
FROM (
    VALUES
    (
        'pizza-vita-kerman',
        'https://images.unsplash.com/photo-1513104890138-7c749659a591',
        'تصویر پیتزا'
    ),
    (
        'abgoosht-zangiabad',
        'https://images.unsplash.com/photo-1547592180-85f173990554',
        'تصویر غذای سنتی'
    ),
    (
        'dido-italian-restaurant',
        'https://images.unsplash.com/photo-1555396273-367ea4eb4db5',
        'تصویر فضای رستوران'
    ),
    (
        'we-lounge-kerman',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
        'تصویر فضای رستوران'
    ),
    (
        'pasta-la-vista-kerman',
        'https://images.unsplash.com/photo-1473093295043-cdd812d0e601',
        'تصویر پاستا'
    ),
    (
        'alma-pizza-kerman',
        'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
        'تصویر پیتزا'
    ),
    (
        'shabdiz-restaurant-sirjan',
        'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
        'تصویر فضای رستوران'
    ),
    (
        'paytakht-restaurant-rayen',
        'https://images.unsplash.com/photo-1547592180-85f173990554',
        'تصویر غذای ایرانی'
    )
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.is_cover = TRUE
);



-- ===== 17_images_2.sql =====
-- 17_images_2.sql : تصاویر
SET client_encoding = 'UTF8';



-- آپدیت عکس کاور
UPDATE place_images pi
SET
    image_url = v.image_url,
    alt_text = v.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM (
    VALUES
    ('abgoosht-zangiabad',
     'https://bilbooard.ir/storage/businesses/502495/gallery/523277/restaurant-abgoosht-maroof-zangiabad-1.webp',
     'نمای بیرونی آبگوشت زنگی‌آباد'),

    ('dido-italian-restaurant',
     'https://bilbooard.ir/storage/businesses/502510/gallery/523920/restaurant-italiayi-dido-1.webp',
     'نمای بیرونی رستوران دیدو'),

    ('we-lounge-kerman',
     'https://img4.restaurantguru.com/w166/rd9c-We-Lounge-Restaurant-beverage.jpg',
     'غذای رستوران وی لانژ'),

    ('pizza-vita-kerman',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591',
     'پیتزا ویتا'),

    ('pasta-la-vista-kerman',
     'https://images.unsplash.com/photo-1473093295043-cdd812d0e601',
     'پاستا لاویستا'),

    ('alma-pizza-kerman',
     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
     'پیتزا آلما'),

    ('shabdiz-restaurant-sirjan',
     'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/0f/bc/86/b4/restaurant-shabdez.jpg?h=600&s=1&w=600',
     'فضای رستوران در سیرجان'),

    ('paytakht-restaurant-rayen',
     'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
     'فضای رستوران پایتخت')
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE pi.place_id = p.place_id
  AND pi.is_cover = TRUE;


-- اگر مکان کاور نداشت، ایجاد شود
INSERT INTO place_images
(place_id, image_url, alt_text, sort_order, is_cover)
SELECT p.place_id, v.image_url, v.alt_text, 1, TRUE
FROM (
    VALUES
    ('abgoosht-zangiabad',
     'https://bilbooard.ir/storage/businesses/502495/gallery/523277/restaurant-abgoosht-maroof-zangiabad-1.webp',
     'نمای بیرونی آبگوشت زنگی‌آباد'),
    ('dido-italian-restaurant',
     'https://bilbooard.ir/storage/businesses/502510/gallery/523920/restaurant-italiayi-dido-1.webp',
     'نمای بیرونی رستوران دیدو'),
    ('we-lounge-kerman',
     'https://img4.restaurantguru.com/w166/rd9c-We-Lounge-Restaurant-beverage.jpg',
     'غذای رستوران وی لانژ'),
    ('pizza-vita-kerman',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591',
     'پیتزا ویتا'),
    ('pasta-la-vista-kerman',
     'https://images.unsplash.com/photo-1473093295043-cdd812d0e601',
     'پاستا لاویستا'),
    ('alma-pizza-kerman',
     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
     'پیتزا آلما'),
    ('shabdiz-restaurant-sirjan',
     'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/0f/bc/86/b4/restaurant-shabdez.jpg?h=600&s=1&w=600',
     'فضای رستوران در سیرجان'),
    ('paytakht-restaurant-rayen',
     'https://images.unsplash.com/photo-1517248135467-4c7edcad34c4',
     'فضای رستوران پایتخت')
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1 FROM place_images pi
    WHERE pi.place_id = p.place_id AND pi.is_cover = TRUE
);


-- عکس دوم گالری
INSERT INTO place_images
(place_id, image_url, alt_text, sort_order, is_cover)
SELECT p.place_id, v.image_url, v.alt_text, 2, FALSE
FROM (
    VALUES
    ('abgoosht-zangiabad',
     'https://bilbooard.ir/storage/businesses/502495/gallery/523303/restaurant-abgoosht-maroof-zangiabad-5.webp',
     'آبگوشت سنتی زنگی‌آباد'),

    ('dido-italian-restaurant',
     'https://bilbooard.ir/storage/businesses/502510/gallery/523925/restaurant-italiayi-dido-3.webp',
     'فضای داخلی دیدو'),

    ('we-lounge-kerman',
     'https://img4.restaurantguru.com/w166/ra66-meals-We-Lounge-Restaurant.jpg',
     'غذای رستوران وی لانژ'),

    ('pizza-vita-kerman',
     'https://images.unsplash.com/photo-1565299624946-b28f40a0ae38',
     'پیتزا'),

    ('pasta-la-vista-kerman',
     'https://images.unsplash.com/photo-1551183053-bf91a1d81141',
     'پاستا'),

    ('alma-pizza-kerman',
     'https://images.unsplash.com/photo-1513104890138-7c749659a591',
     'پیتزا'),

    ('shabdiz-restaurant-sirjan',
     'https://images.unsplash.com/photo-1414235077428-338989a2e8c0',
     'فضای غذاخوری'),

    ('paytakht-restaurant-rayen',
     'https://images.unsplash.com/photo-1547592180-85f173990554',
     'غذای ایرانی')
) AS v(slug, image_url, alt_text)
JOIN places p ON p.slug = v.slug
WHERE NOT EXISTS (
    SELECT 1 FROM place_images pi
    WHERE pi.place_id = p.place_id
      AND pi.image_url = v.image_url
);





WITH target_images(slug, image_url, alt_text) AS (
    VALUES
    (
        'alma-pizza-kerman',
        'https://static.neshanmap.ir/places/images/b46/271476_644071_Thumbnail.jpeg',
        'رستوران پیتزا آلما'
    ),
    (
        'paytakht-restaurant-rayen',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYiIRzhvkd1umB1ORz03HjjJxNDByQB1l0r52j4gImjA&s=10',
        'رستوران پایتخت راین'
    ),
    (
        'we-lounge-kerman',
        'https://static.neshanmap.ir/places/images/88a/1100536_4148150_Thumbnail.jpeg',
        'رستوران وی لانژ'
    ),
    (
        'pasta-la-vista-kerman',
        'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScGQyhQlA08yDmKpWp2YNb1OXh8ZQ7WA6tfUVIjODAWQ&s=10',
        'رستوران پاستا لاویستا'
    )
)

-- حذف وضعیت کاور از عکس‌های قبلی
UPDATE place_images pi
SET is_cover = FALSE
FROM places p, target_images t
WHERE pi.place_id = p.place_id
  AND p.slug = t.slug;

-- جایگزینی اولین عکس موجود
WITH target_images(slug, image_url, alt_text) AS (
    VALUES
    ('alma-pizza-kerman',
     'https://static.neshanmap.ir/places/images/b46/271476_644071_Thumbnail.jpeg',
     'رستوران پیتزا آلما'),

    ('paytakht-restaurant-rayen',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYiIRzhvkd1umB1ORz03HjjJxNDByQB1l0r52j4gImjA&s=10',
     'رستوران پایتخت راین'),

    ('we-lounge-kerman',
     'https://static.neshanmap.ir/places/images/88a/1100536_4148150_Thumbnail.jpeg',
     'رستوران وی لانژ'),

    ('pasta-la-vista-kerman',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScGQyhQlA08yDmKpWp2YNb1OXh8ZQ7WA6tfUVIjODAWQ&s=10',
     'رستوران پاستا لاویستا')
),
first_images AS (
    SELECT DISTINCT ON (p.place_id)
        p.place_id,
        pi.image_id,
        t.image_url,
        t.alt_text
    FROM places p
    JOIN target_images t ON t.slug = p.slug
    JOIN place_images pi ON pi.place_id = p.place_id
    ORDER BY p.place_id, pi.sort_order, pi.image_id
)
UPDATE place_images pi
SET
    image_url = f.image_url,
    alt_text = f.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM first_images f
WHERE pi.image_id = f.image_id;

-- افزودن عکس برای مکان‌هایی که هنوز عکس ندارند
WITH target_images(slug, image_url, alt_text) AS (
    VALUES
    ('alma-pizza-kerman',
     'https://static.neshanmap.ir/places/images/b46/271476_644071_Thumbnail.jpeg',
     'رستوران پیتزا آلما'),

    ('paytakht-restaurant-rayen',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcSYiIRzhvkd1umB1ORz03HjjJxNDByQB1l0r52j4gImjA&s=10',
     'رستوران پایتخت راین'),

    ('we-lounge-kerman',
     'https://static.neshanmap.ir/places/images/88a/1100536_4148150_Thumbnail.jpeg',
     'رستوران وی لانژ'),

    ('pasta-la-vista-kerman',
     'https://encrypted-tbn0.gstatic.com/images?q=tbn:ANd9GcScGQyhQlA08yDmKpWp2YNb1OXh8ZQ7WA6tfUVIjODAWQ&s=10',
     'رستوران پاستا لاویستا')
)
INSERT INTO place_images
(place_id, image_url, alt_text, sort_order, is_cover)
SELECT
    p.place_id,
    t.image_url,
    t.alt_text,
    1,
    TRUE
FROM places p
JOIN target_images t ON t.slug = p.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);



-- ===== 18_places_cafes.sql =====
-- 18_places_cafes.sql : مکان‌ها و تصاویر
SET client_encoding = 'UTF8';



-- =========================================
-- 1. اطلاعات 12 مکان جدید
-- =========================================

CREATE TEMP TABLE seed_places (
    slug TEXT,
    name TEXT,
    description TEXT,
    inside_city BOOLEAN,
    budget_level TEXT,
    latitude DOUBLE PRECISION,
    longitude DOUBLE PRECISION,
    address TEXT,
    city_id BIGINT,
    category_id BIGINT
) ON COMMIT DROP;

INSERT INTO seed_places VALUES

-- طبیعت‌گردی | category_id = 2

(
    'shahdad-kaluts',
    'کلوت‌های شهداد',
    'از شگفت‌انگیزترین پدیده‌های طبیعی بیابان لوت؛ مجموعه‌ای از سازه‌های طبیعی فرسایش‌یافته در اثر باد و آب که منظره‌ای منحصربه‌فرد ایجاد کرده‌اند. مناسب کویرگردی و عکاسی طبیعت.',
    FALSE, NULL,
    30.800000, 58.300000,
    'استان کرمان، شرق شهداد، محدوده کلوت‌های بیابان لوت',
    16, 2
),

(
    'keshit-waterfall',
    'آبشار کشیت',
    'آبشاری زیبا در دره کشیت در حاشیه کویر لوت؛ ترکیب آب جاری، نخلستان و دیواره‌های سنگی، این منطقه را به یکی از جاذبه‌های خاص طبیعت‌گردی کرمان تبدیل کرده است.',
    FALSE, NULL,
    29.848000, 58.116000,
    'استان کرمان، شهرستان کرمان، بخش گلباف، روستای کشیت',
    9, 2
),

(
    'simak-valley',
    'دره سیمک',
    'دره‌ای کوهستانی در منطقه کوهپایه کرمان با دیواره‌های سنگی، مسیرهای پیاده‌روی و آبشارهای فصلی؛ مناسب علاقه‌مندان به کوهنوردی و طبیعت‌گردی.',
    FALSE, NULL,
    30.495675, 57.189344,
    'کرمان، منطقه کوهپایه، دره سیمک',
    20, 2
),

(
    'rayen-waterfall',
    'آبشار راین',
    'آبشاری کوهستانی در نزدیکی شهر راین و دامنه‌های کوه هزار. این منطقه به دلیل طبیعت کوهستانی و هوای خنک‌تر، مقصد مناسبی برای طبیعت‌گردی به‌ویژه در فصل بهار است.',
    FALSE, NULL,
    29.550150, 57.298110,
    'استان کرمان، جنوب غربی شهر راین، دامنه کوه هزار',
    17, 2
),

(
    'khabr-national-park',
    'پارک ملی خبر',
    'منطقه‌ای حفاظت‌شده با چشم‌اندازهای کوهستانی، تنوع زیستی و پوشش گیاهی متنوع. زیستگاه گونه‌های مختلف جانوری و گیاهی و مقصدی مناسب برای طبیعت‌گردی مسئولانه.',
    FALSE, NULL,
    28.833000, 56.333000,
    'استان کرمان، شهرستان بافت، محدوده پارک ملی خبر',
    1, 2
),

-- کافه | category_id = 4

(
    'ritoon-cafe-kerman',
    'کافه ریتون',
    'کافه‌ای در شهر کرمان با انواع نوشیدنی‌های گرم و سرد، قهوه، دسر و میان‌وعده؛ مناسب دورهمی و استراحت.',
    TRUE, 'normal',
    30.294425, 57.046594,
    'کرمان، محدوده کد مکانی 72VW+QJP',
    20, 4
),

(
    'cafe-lab-kerman',
    'کافه لاب',
    'کافه‌ای با تمرکز بر قهوه، نوشیدنی‌های بر پایه اسپرسو، قهوه سرد و دسر؛ مناسب علاقه‌مندان به قهوه تخصصی.',
    TRUE, 'luxury',
    30.286025, 57.036969,
    'کرمان، خیابان ویلا، محدوده کد مکانی 72PP+CQG',
    20, 4
),

(
    'wheelie-cafe-kerman',
    'ویلی کافه',
    'کافه‌ای در محدوده بازار تاریخی کرمان و کاروانسرای گنجعلی‌خان؛ مناسب سفارش قهوه و نوشیدنی هنگام بازدید از بافت تاریخی شهر.',
    TRUE, 'economical',
    30.290000, 57.078100,
    'کرمان، بازار تاریخی، محدوده کاروانسرای گنجعلی‌خان',
    20, 4
),

-- مذهبی | category_id = 7

(
    'shah-nematollah-vali-shrine',
    'آرامگاه شاه نعمت‌الله ولی',
    'مجموعه آرامگاهی و زیارتی شاه نعمت‌الله ولی در شهر ماهان؛ از بناهای شاخص معماری ایرانی با گنبد، صحن‌ها، کاشی‌کاری و فضاهای تاریخی و مذهبی.',
    TRUE, NULL,
    30.059720, 57.290000,
    'استان کرمان، شهر ماهان، خیابان ولیعصر',
    19, 7
),

(
    'jameh-mosque-kerman',
    'مسجد جامع کرمان',
    'مسجد تاریخی مظفری کرمان از بناهای شاخص معماری دوره مظفری؛ مشهور به سردر کاشی‌کاری‌شده، ایوان‌ها و تزئینات معماری اسلامی.',
    TRUE, NULL,
    30.292780, 57.084720,
    'کرمان، میدان شهدا، محدوده بازار تاریخی',
    20, 7
),

(
    'malek-mosque-kerman',
    'مسجد ملک کرمان',
    'مسجد تاریخی امام خمینی یا مسجد ملک، از بناهای مهم تاریخی کرمان با صحن بزرگ، ایوان‌ها و معماری آجری.',
    TRUE, NULL,
    30.287780, 57.081670,
    'کرمان، بافت تاریخی شهر، محدوده مسجد ملک',
    20, 7
),

(
    'zoroastrian-fire-temple-kerman',
    'آتشکده زرتشتیان کرمان',
    'از مراکز مهم معرفی فرهنگ و میراث زرتشتی در استان کرمان؛ مجموعه‌ای مرتبط با تاریخ و آیین زرتشتیان.',
    TRUE, NULL,
    30.296175, 57.088906,
    'کرمان، محدوده کد مکانی 73WQ+FHP',
    20, 7
);


-- =========================================
-- 2. به‌روزرسانی مکان‌های موجود
-- =========================================

UPDATE places p
SET
    slug = s.slug,
    name = s.name,
    description = s.description,
    inside_city = s.inside_city,
    budget_level = s.budget_level,
    latitude = s.latitude,
    longitude = s.longitude,
    address = s.address,
    city_id = s.city_id,
    category_id = s.category_id,
    updated_at = NOW()
FROM seed_places s
WHERE p.city_id = s.city_id
  AND (p.slug = s.slug OR p.name = s.name);


-- =========================================
-- 3. درج مکان‌های جدید
-- =========================================

INSERT INTO places (
    slug,
    name,
    description,
    inside_city,
    budget_level,
    latitude,
    longitude,
    address,
    city_id,
    category_id
)
SELECT
    s.slug,
    s.name,
    s.description,
    s.inside_city,
    s.budget_level,
    s.latitude,
    s.longitude,
    s.address,
    s.city_id,
    s.category_id
FROM seed_places s
WHERE NOT EXISTS (
    SELECT 1
    FROM places p
    WHERE p.slug = s.slug
       OR (p.name = s.name AND p.city_id = s.city_id)
);


-- =========================================
-- 4. تعریف عکس کاور
-- =========================================

CREATE TEMP TABLE seed_images (
    slug TEXT,
    image_url TEXT,
    alt_text TEXT
) ON COMMIT DROP;

INSERT INTO seed_images VALUES

(
    'shahdad-kaluts',
    'https://images.unsplash.com/photo-1509316785289-025f5b846b35?auto=format&fit=crop&w=1200&q=85',
    'چشم‌انداز کویر و کلوت‌های طبیعی'
),

(
    'keshit-waterfall',
    'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1200&q=85',
    'تصویر آبشار و طبیعت'
),

(
    'simak-valley',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85',
    'چشم‌انداز کوهستانی دره سیمک'
),

(
    'rayen-waterfall',
    'https://images.unsplash.com/photo-1433086966358-54859d0ed716?auto=format&fit=crop&w=1200&q=85',
    'تصویر آبشار کوهستانی'
),

(
    'khabr-national-park',
    'https://images.unsplash.com/photo-1472396961693-142e6e269027?auto=format&fit=crop&w=1200&q=85',
    'طبیعت و حیات وحش'
),

(
    'ritoon-cafe-kerman',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85',
    'قهوه و نوشیدنی در کافه'
),

(
    'cafe-lab-kerman',
    'https://images.unsplash.com/photo-1501339847302-ac426a4a7cbb?auto=format&fit=crop&w=1200&q=85',
    'فضای داخلی کافه'
),

(
    'wheelie-cafe-kerman',
    'https://images.unsplash.com/photo-1509042239860-f550ce710b93?auto=format&fit=crop&w=1200&q=85',
    'فنجان قهوه'
),

(
    'shah-nematollah-vali-shrine',
    'https://images.unsplash.com/photo-1584551246679-0daf3d275d0f?auto=format&fit=crop&w=1200&q=85',
    'معماری بنای مذهبی'
),

(
    'jameh-mosque-kerman',
    'https://images.unsplash.com/photo-1564769625905-50e93615e769?auto=format&fit=crop&w=1200&q=85',
    'معماری مسجد تاریخی'
),

(
    'malek-mosque-kerman',
    'https://images.unsplash.com/photo-1591604129939-f1efa4d9f7fa?auto=format&fit=crop&w=1200&q=85',
    'معماری مسجد'
),

(
    'zoroastrian-fire-temple-kerman',
    'https://images.unsplash.com/photo-1518709268805-4e9042af9f23?auto=format&fit=crop&w=1200&q=85',
    'تصویر فضای تاریخی و فرهنگی'
);


-- =========================================
-- 5. حذف وضعیت کاور قبلی این مکان‌ها
-- =========================================

UPDATE place_images pi
SET is_cover = FALSE
FROM places p
JOIN seed_images s ON s.slug = p.slug
WHERE pi.place_id = p.place_id;


-- =========================================
-- 6. جایگزینی اولین عکس موجود با عکس جدید
-- =========================================

WITH first_images AS (
    SELECT DISTINCT ON (p.place_id)
        p.place_id,
        pi.image_id,
        s.image_url,
        s.alt_text
    FROM places p
    JOIN seed_images s ON s.slug = p.slug
    JOIN place_images pi ON pi.place_id = p.place_id
    ORDER BY p.place_id, pi.sort_order, pi.image_id
)
UPDATE place_images pi
SET
    image_url = f.image_url,
    alt_text = f.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM first_images f
WHERE pi.image_id = f.image_id;


-- =========================================
-- 7. افزودن عکس برای مکان‌های بدون عکس
-- =========================================

INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    s.image_url,
    s.alt_text,
    1,
    TRUE
FROM places p
JOIN seed_images s ON s.slug = p.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);





-- =========================================
-- 8. بررسی نتیجه نهایی
-- =========================================

SELECT
    p.place_id,
    p.name,
    p.slug,
    p.city_id,
    p.category_id,
    p.budget_level,
    p.latitude,
    p.longitude,
    p.address,
    pi.image_url,
    pi.is_cover
FROM places p
LEFT JOIN place_images pi
    ON pi.place_id = p.place_id
   AND pi.is_cover = TRUE
WHERE p.slug IN (
    'shahdad-kaluts',
    'keshit-waterfall',
    'simak-valley',
    'rayen-waterfall',
    'khabr-national-park',
    'ritoon-cafe-kerman',
    'cafe-lab-kerman',
    'wheelie-cafe-kerman',
    'shah-nematollah-vali-shrine',
    'jameh-mosque-kerman',
    'malek-mosque-kerman',
    'zoroastrian-fire-temple-kerman'
)
ORDER BY p.category_id, p.name;





-- آدرس عکس کاور هر مکان
CREATE TEMP TABLE temp_place_covers (
    slug TEXT,
    image_url TEXT,
    alt_text TEXT
) ON COMMIT DROP;

INSERT INTO temp_place_covers VALUES

-- طبیعت‌گردی
(
    'shahdad-kaluts',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Kaluts%20of%20Shahdad.jpg',
    'کلوت‌های شهداد'
),
(
    'keshit-waterfall',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/1a/64/6b/c4/keshit-waterfall.jpg?h=1400&s=1&w=1400',
    'آبشار کشیت'
),
(
    'simak-valley',
    'https://images.unsplash.com/photo-1464822759023-fed622ff2c3b?auto=format&fit=crop&w=1200&q=85',
    'دره و کوهستان سیمک'
),
(
    'rayen-waterfall',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/1b/47/ff/94/rayen-tour-2018.jpg?h=1100&s=1&w=1100',
    'آبشار راین'
),
(
    'khabr-national-park',
    'https://fa.tripyar.com/uploads/picture/2582/11.jpg',
    'طبیعت پارک ملی خبر'
),

-- کافه‌ها
(
    'ritoon-cafe-kerman',
    'https://images.unsplash.com/photo-1495474472287-4d71bcdd2085?auto=format&fit=crop&w=1200&q=85',
    'کافه ریتون'
),
(
    'cafe-lab-kerman',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/12/ef/bc/46/ta-img-20180513-212148.jpg?h=500&s=1&w=800',
    'کافه لاب کرمان'
),
(
    'wheelie-cafe-kerman',
    'https://dynamic-media-cdn.tripadvisor.com/media/photo-o/19/15/81/1b/wheelie.jpg?h=1200&s=1&w=1200',
    'ویلی کافه کرمان'
),

-- مکان‌های مذهبی
(
    'shah-nematollah-vali-shrine',
    'https://commons.wikimedia.org/wiki/Special:FilePath/2020-01-03%20Iran%2C%20Kerman%2C%20Mahan%2C%20Shah%20Nematollah%20Vali%20Shrine%20DSC%200176%20DxO.jpg',
    'آرامگاه شاه نعمت‌الله ولی ماهان'
),
(
    'jameh-mosque-kerman',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Jameh%20Mosque%20of%20Kerman%2001.jpg',
    'مسجد جامع کرمان'
),
(
    'malek-mosque-kerman',
    'https://commons.wikimedia.org/wiki/Special:FilePath/Malek%20Mosque%20Entrance%20Eivan.jpg',
    'مسجد ملک کرمان'
),
(
    'zoroastrian-fire-temple-kerman',
    'https://irandoostan.com/dostcont/uploads/2024/06/Kerman-Fire-Temple.webp',
    'آتشکده زرتشتیان کرمان'
);


-- 1. حذف وضعیت کاور قبلی برای این مکان‌ها
UPDATE place_images pi
SET is_cover = FALSE
FROM places p
JOIN temp_place_covers t ON t.slug = p.slug
WHERE pi.place_id = p.place_id;


-- 2. جایگزینی اولین عکس موجود هر مکان
WITH first_images AS (
    SELECT DISTINCT ON (p.place_id)
        p.place_id,
        pi.image_id,
        t.image_url,
        t.alt_text
    FROM places p
    JOIN temp_place_covers t ON t.slug = p.slug
    JOIN place_images pi ON pi.place_id = p.place_id
    ORDER BY p.place_id, pi.sort_order, pi.image_id
)
UPDATE place_images pi
SET
    image_url = f.image_url,
    alt_text = f.alt_text,
    sort_order = 1,
    is_cover = TRUE
FROM first_images f
WHERE pi.image_id = f.image_id;


-- 3. افزودن عکس برای مکان‌هایی که هیچ عکسی ندارند
INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    t.image_url,
    t.alt_text,
    1,
    TRUE
FROM places p
JOIN temp_place_covers t ON t.slug = p.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images pi
    WHERE pi.place_id = p.place_id
);





-- 4. بررسی عکس کاور هر 12 مکان
SELECT
    p.name,
    p.slug,
    pi.image_url,
    pi.is_cover
FROM places p
LEFT JOIN place_images pi
    ON pi.place_id = p.place_id
   AND pi.is_cover = TRUE
WHERE p.slug IN (
    'shahdad-kaluts',
    'keshit-waterfall',
    'simak-valley',
    'rayen-waterfall',
    'khabr-national-park',
    'ritoon-cafe-kerman',
    'cafe-lab-kerman',
    'wheelie-cafe-kerman',
    'shah-nematollah-vali-shrine',
    'jameh-mosque-kerman',
    'malek-mosque-kerman',
    'zoroastrian-fire-temple-kerman'
)
ORDER BY p.category_id, p.name;

-- ===== 19_places_shiraz.sql =====
-- 19_places_shiraz.sql : باغ ارم شیراز
SET client_encoding = 'UTF8';

DO $$
DECLARE
    v_place_id BIGINT;
    v_city_id BIGINT;
    v_category_id BIGINT;
    v_cover_url TEXT := 'https://commons.wikimedia.org/wiki/Special:FilePath/DJI_0021%280%29.jpg';
BEGIN
    -- Find Shiraz in Fars province
    SELECT c.city_id
    INTO v_city_id
    FROM cities c
    JOIN provinces p ON p.province_id = c.province_id
    WHERE p.name = 'فارس'
      AND c.name = 'شیراز';

    IF v_city_id IS NULL THEN
        RAISE EXCEPTION 'شهر شیراز در استان فارس در جدول cities پیدا نشد.';
    END IF;

    -- Find historical category
    SELECT category_id
    INTO v_category_id
    FROM place_categories
    WHERE name = 'آثار تاریخی';

    IF v_category_id IS NULL THEN
        RAISE EXCEPTION 'دسته‌بندی آثار تاریخی در جدول place_categories پیدا نشد.';
    END IF;

    -- Insert amenities if they do not exist
    INSERT INTO amenities (name)
    VALUES
        ('فضای سبز'),
        ('مسیر پیاده‌روی'),
        ('آب‌نما و حوض'),
        ('عمارت تاریخی'),
        ('باغ گیاه‌شناسی')
    ON CONFLICT (name) DO NOTHING;

    -- Insert or update the place
    INSERT INTO places (
        slug,
        name,
        description,
        inside_city,
        budget_level,
        latitude,
        longitude,
        address,
        city_id,
        category_id
    )
    VALUES (
        'eram-garden-shiraz',
        'باغ ارم',
        'باغ ارم یکی از باغ‌های تاریخی و مشهور شیراز و از نمونه‌های برجسته باغ ایرانی است. این مجموعه با عمارت تاریخی قاجاری، حوض و آب‌نما، مسیرهای منظم، درختان بلند سرو و مجموعه متنوعی از گل‌ها و گیاهان شناخته می‌شود. باغ ارم بخشی از پرونده ثبت جهانی باغ ایرانی در یونسکو است و امروزه کارکرد باغ گیاه‌شناسی نیز دارد. وجود عمارت مرکزی، محورهای باغ‌آرایی و پوشش گیاهی متنوع، این مکان را به یکی از جاذبه‌های مهم فرهنگی و گردشگری شیراز تبدیل کرده است.',
        TRUE,
        'economical',
        29.63583,
        52.52528,
        'استان فارس، شیراز، بلوار ارم، نزدیک دانشگاه شیراز',
        v_city_id,
        v_category_id
    )
    ON CONFLICT (slug)
    DO UPDATE SET
        name = EXCLUDED.name,
        description = EXCLUDED.description,
        inside_city = EXCLUDED.inside_city,
        budget_level = EXCLUDED.budget_level,
        latitude = EXCLUDED.latitude,
        longitude = EXCLUDED.longitude,
        address = EXCLUDED.address,
        city_id = EXCLUDED.city_id,
        category_id = EXCLUDED.category_id,
        updated_at = CURRENT_TIMESTAMP
    RETURNING place_id INTO v_place_id;

    -- Insert three images if they are not already registered
    INSERT INTO place_images (
        place_id, image_url, alt_text, sort_order, is_cover
    )
    SELECT
        v_place_id,
        img.image_url,
        img.alt_text,
        img.sort_order,
        img.sort_order = 1
    FROM (
        VALUES
        (
            'https://commons.wikimedia.org/wiki/Special:FilePath/DJI_0021%280%29.jpg',
            'نمای عمارت باغ ارم شیراز',
            1
        ),
        (
            'https://commons.wikimedia.org/wiki/Special:FilePath/0A1A7639_Panorama_%282%29.jpg',
            'نمای باغ و فضای سبز باغ ارم',
            2
        ),
        (
            'https://commons.wikimedia.org/wiki/Special:FilePath/%28%28%28%D8%A8%D8%A7%D8%BA%20%D8%A7%D8%B1%D9%85%20%D8%B4%DB%8C%D8%B1%D8%A7%D8%B2%29%29%29%20-%20panoramio.jpg',
            'نمای دیگر از باغ ارم',
            3
        )
    ) AS img(image_url, alt_text, sort_order)
    WHERE NOT EXISTS (
        SELECT 1
        FROM place_images pi
        WHERE pi.place_id = v_place_id
          AND pi.image_url = img.image_url
    );

    -- Set exactly one cover image
    UPDATE place_images
    SET
        is_cover = (image_url = v_cover_url),
        sort_order = CASE
            WHEN image_url = v_cover_url THEN 1
            ELSE sort_order
        END
    WHERE place_id = v_place_id;

    -- Connect amenities to the place
    INSERT INTO place_amenities (place_id, amenity_id, description)
    SELECT
        v_place_id,
        a.amenity_id,
        CASE a.name
            WHEN 'فضای سبز' THEN 'فضای سبز و پوشش گیاهی متنوع در محوطه باغ'
            WHEN 'مسیر پیاده‌روی' THEN 'مسیرهای پیاده‌روی در امتداد محورهای باغ'
            WHEN 'آب‌نما و حوض' THEN 'حوض و آب‌نما در محوطه مرکزی باغ'
            WHEN 'عمارت تاریخی' THEN 'عمارت تاریخی با معماری دوره قاجار'
            WHEN 'باغ گیاه‌شناسی' THEN 'مجموعه متنوعی از درختان، گل‌ها و گیاهان'
        END
    FROM amenities a
    WHERE a.name IN (
        'فضای سبز',
        'مسیر پیاده‌روی',
        'آب‌نما و حوض',
        'عمارت تاریخی',
        'باغ گیاه‌شناسی'
    )
    ON CONFLICT (place_id, amenity_id)
    DO UPDATE SET description = EXCLUDED.description;

    RAISE NOTICE 'Eram Garden inserted/updated. place_id = %', v_place_id;
END $$;

-- Verify inserted data
SELECT
    p.name,
    p.description,
    p.address,
    p.latitude,
    p.longitude,
    p.budget_level,
    pc.name AS category,
    c.name AS city,
    pr.name AS province,
    COUNT(DISTINCT pi.image_id) AS image_count,
    COUNT(DISTINCT pa.amenity_id) AS amenity_count
FROM places p
JOIN cities c ON c.city_id = p.city_id
JOIN provinces pr ON pr.province_id = c.province_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
LEFT JOIN place_amenities pa ON pa.place_id = p.place_id
WHERE p.slug = 'eram-garden-shiraz'
GROUP BY p.place_id, pc.name, c.name, pr.name;

-- ===== 20_places_tehran.sql =====
-- 20_places_tehran.sql : مکان‌های تهران
SET client_encoding = 'UTF8';



-- 1. Temporary table for Tehran places
CREATE TEMP TABLE rn_tehran_places (
    slug TEXT PRIMARY KEY,
    name TEXT NOT NULL,
    description TEXT,
    inside_city BOOLEAN NOT NULL,
    budget_level VARCHAR(30),
    latitude NUMERIC(10,7),
    longitude NUMERIC(10,7),
    address TEXT,
    city_name TEXT NOT NULL,
    category_name TEXT NOT NULL,
    image_url TEXT NOT NULL
) ON COMMIT DROP;

INSERT INTO rn_tehran_places VALUES

('golestan-palace',
 'کاخ گلستان',
 'مجموعه‌ای تاریخی در مرکز تهران با بناها، تالارها و تزئینات معماری دوره قاجار.',
 TRUE, NULL, 35.6803, 51.4205,
 'تهران، میدان ارگ، خیابان پانزده خرداد',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Golestan_Palace_Tehran.jpg'),

('niavaran-palace',
 'کاخ نیاوران',
 'مجموعه‌ای فرهنگی و تاریخی شامل کاخ‌ها و فضاهای باغی در شمال تهران.',
 TRUE, NULL, 35.8118, 51.4726,
 'تهران، میدان نیاوران، مجموعه فرهنگی تاریخی نیاوران',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Niavaran_palace.jpg'),

('saadabad-palace',
 'مجموعه سعدآباد',
 'مجموعه‌ای تاریخی شامل کاخ‌موزه‌ها و باغ‌های گسترده در شمال تهران.',
 TRUE, NULL, 35.8160, 51.4230,
 'تهران، دربند، مجموعه سعدآباد',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Saad_abad_garden.jpg'),

('azadi-tower',
 'برج آزادی',
 'بنای شاخص تهران با معماری تلفیقی از عناصر معماری ایرانی و سبک مدرن.',
 TRUE, NULL, 35.6997, 51.3378,
 'تهران، میدان آزادی',
 'تهران', 'آثار تاریخی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Azadi_Tower%2C_Tehran.jpg'),

('darband-nature',
 'دربند',
 'منطقه‌ای کوهپایه‌ای در شمال تهران با مسیرهای پیاده‌روی و چشم‌انداز طبیعی.',
 TRUE, NULL, 35.8240, 51.4260,
 'تهران، میدان سربند، مسیر دربند',
 'تهران', 'طبیعت‌گردی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Darband01.JPG'),

('imamzadeh-saleh',
 'امامزاده صالح',
 'زیارتگاهی شناخته‌شده در میدان تجریش تهران.',
 TRUE, NULL, 35.8047, 51.4324,
 'تهران، میدان تجریش',
 'تهران', 'مذهبی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Imamzadeh_Saleh%2C_Tehran_08.jpg'),

('shah-abdol-azim',
 'حرم شاه عبدالعظیم',
 'مجموعه‌ای زیارتی و تاریخی در شهر ری با صحن‌ها و بناهای مذهبی.',
 TRUE, NULL, 35.5852, 51.4360,
 'شهر ری، میدان حرم',
 'ری', 'مذهبی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Shah_Abdol_Azim_shrine.jpg'),

('imam-mosque-tehran',
 'مسجد امام تهران',
 'مسجدی تاریخی در محدوده بازار بزرگ تهران با معماری سنتی ایرانی.',
 TRUE, NULL, 35.6759, 51.4215,
 'تهران، بازار بزرگ تهران',
 'تهران', 'مذهبی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Imam_Mosque_Tehran.jpg'),

('tajrish-bazaar',
 'بازار تجریش',
 'بازاری سنتی در شمال تهران با راسته‌های فروش محصولات غذایی، سوغات و کالاهای مختلف.',
 TRUE, NULL, 35.8050, 51.4330,
 'تهران، میدان تجریش',
 'تهران', 'خرید',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Tajrish_Bazaar_52796_07.jpg'),

('iran-mall',
 'ایران مال',
 'مجتمع تجاری و تفریحی بزرگ در غرب تهران با فروشگاه‌ها و فضاهای عمومی.',
 TRUE, 'luxury', 35.7550, 51.1950,
 'تهران، منطقه ۲۲، بزرگراه شهید خرازی',
 'تهران', 'خرید',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Iran_Mall.jpg'),

('milad-tower',
 'برج میلاد',
 'برج مخابراتی و گردشگری تهران با فضاهای بازدید و چشم‌انداز شهر.',
 TRUE, 'normal', 35.7448, 51.3753,
 'تهران، مجموعه برج میلاد',
 'تهران', 'تفریحی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Milad_Tower_Tehran.jpg'),

('tochal-telecabin',
 'تله‌کابین توچال',
 'مجموعه تفریحی و کوهستانی در شمال تهران با مسیر تله‌کابین.',
 TRUE, 'luxury', 35.8240, 51.4010,
 'تهران، ولنجک، مجموعه توچال',
 'تهران', 'تفریحی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Tochal_telecabin.jpg'),

('tabiat-bridge',
 'پل طبیعت',
 'پل پیاده‌روی چندسطحی در محدوده عباس‌آباد که دو پارک شهری را به هم متصل می‌کند.',
 TRUE, NULL, 35.7547, 51.4203,
 'تهران، اراضی عباس‌آباد، میان پارک طالقانی و پارک آب و آتش',
 'تهران', 'تفریحی',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Tabiat_bridge_tehran.jpg'),

('naderi-cafe',
 'کافه نادری',
 'کافه‌ای قدیمی در تهران با پیشینه فرهنگی و ادبی.',
 TRUE, 'normal', 35.6950, 51.4140,
 'تهران، خیابان جمهوری، خیابان سی تیر',
 'تهران', 'کافه',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Naderi_Cafe.jpg'),

('lamiz-cafe',
 'کافه لمیز',
 'کافه‌ای با تمرکز بر نوشیدنی‌های قهوه و فضای نشستن.',
 TRUE, 'normal', 35.8080, 51.4270,
 'تهران، محدوده تجریش',
 'تهران', 'کافه',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Lamiz_Coffee_Tehran.jpg'),

('nayeb-restaurant',
 'رستوران نایب',
 'رستورانی ایرانی با غذاهای سنتی و انواع کباب.',
 TRUE, 'luxury', 35.7360, 51.4090,
 'تهران، خیابان ولیعصر',
 'تهران', 'رستوران',
 'https://commons.wikimedia.org/wiki/Special:FilePath/Nayeb_Restaurant_Tehran.jpg');


-- 2. Validate existing cities and categories
DO $$
BEGIN
    IF EXISTS (
        SELECT 1
        FROM rn_tehran_places d
        WHERE NOT EXISTS (
            SELECT 1
            FROM cities c
            JOIN provinces pr ON pr.province_id = c.province_id
            WHERE c.name = d.city_name
              AND pr.name = 'تهران'
        )
        OR NOT EXISTS (
            SELECT 1
            FROM place_categories pc
            WHERE pc.name = d.category_name
        )
    ) THEN
        RAISE EXCEPTION
        'Some cities or categories are missing from the base data';
    END IF;
END $$;


-- 3. Insert or update places
INSERT INTO places (
    slug,
    name,
    description,
    inside_city,
    budget_level,
    latitude,
    longitude,
    address,
    city_id,
    category_id,
    created_at,
    updated_at
)
SELECT
    d.slug,
    d.name,
    d.description,
    d.inside_city,
    d.budget_level,
    d.latitude,
    d.longitude,
    d.address,
    c.city_id,
    pc.category_id,
    NOW(),
    NOW()
FROM rn_tehran_places d
JOIN provinces pr ON pr.name = 'تهران'
JOIN cities c
    ON c.province_id = pr.province_id
   AND c.name = d.city_name
JOIN place_categories pc
    ON pc.name = d.category_name
ON CONFLICT (slug)
DO UPDATE SET
    name = EXCLUDED.name,
    description = EXCLUDED.description,
    inside_city = EXCLUDED.inside_city,
    budget_level = EXCLUDED.budget_level,
    latitude = EXCLUDED.latitude,
    longitude = EXCLUDED.longitude,
    address = EXCLUDED.address,
    city_id = EXCLUDED.city_id,
    category_id = EXCLUDED.category_id,
    updated_at = NOW();


-- 4. Insert images without deleting previous images
INSERT INTO place_images (
    place_id,
    image_url,
    alt_text,
    sort_order,
    is_cover
)
SELECT
    p.place_id,
    d.image_url,
    'تصویر ' || p.name,
    COALESCE(
        (SELECT MAX(i.sort_order) + 1
         FROM place_images i
         WHERE i.place_id = p.place_id),
        0
    ),
    NOT EXISTS (
        SELECT 1
        FROM place_images i
        WHERE i.place_id = p.place_id
          AND i.is_cover = TRUE
    )
FROM rn_tehran_places d
JOIN places p ON p.slug = d.slug
WHERE NOT EXISTS (
    SELECT 1
    FROM place_images i
    WHERE i.place_id = p.place_id
      AND i.image_url = d.image_url
);


-- 5. Ensure cover image exists
UPDATE place_images i
SET is_cover = TRUE
FROM places p
JOIN rn_tehran_places d ON d.slug = p.slug
WHERE i.place_id = p.place_id
  AND i.image_url = d.image_url
  AND NOT EXISTS (
      SELECT 1
      FROM place_images x
      WHERE x.place_id = p.place_id
        AND x.is_cover = TRUE
  );


-- 6. Amenities: only names already present in base data
CREATE TEMP TABLE rn_tehran_amenities (
    slug TEXT,
    amenity_name TEXT,
    description TEXT,
    PRIMARY KEY (slug, amenity_name)
) ON COMMIT DROP;

INSERT INTO rn_tehran_amenities VALUES
('golestan-palace', 'معماری تاریخی', 'بناها و تزئینات معماری تاریخی'),
('golestan-palace', 'موزه', 'فضاهای نمایش آثار تاریخی'),

('niavaran-palace', 'معماری تاریخی', 'بناهای تاریخی مجموعه'),
('niavaran-palace', 'فضای سبز', 'باغ مجموعه'),

('saadabad-palace', 'موزه', 'کاخ‌موزه‌های مجموعه'),
('saadabad-palace', 'فضای سبز', 'فضای باغی مجموعه'),

('azadi-tower', 'معماری تاریخی', 'معماری شاخص برج'),
('azadi-tower', 'مناسب عکاسی', 'نمای برج و میدان'),

('darband-nature', 'مسیر پیاده‌روی', 'مسیرهای پیاده‌روی منطقه'),
('darband-nature', 'منطقه کوهستانی', 'قرارگیری در دامنه البرز'),
('darband-nature', 'چشم‌انداز طبیعی', 'چشم‌انداز کوهستانی'),

('imamzadeh-saleh', 'آرامگاه', 'زیارتگاه و آرامگاه'),
('imamzadeh-saleh', 'معماری تاریخی', 'معماری بنای زیارتگاه'),

('shah-abdol-azim', 'آرامگاه', 'مجموعه آرامگاهی'),
('shah-abdol-azim', 'معماری تاریخی', 'معماری بناهای مجموعه'),
('shah-abdol-azim', 'مسجد', 'فضاهای مذهبی مجموعه'),

('imam-mosque-tehran', 'مسجد', 'فضای عبادت'),
('imam-mosque-tehran', 'معماری تاریخی', 'معماری و تزئینات مسجد'),

('tajrish-bazaar', 'بازار سنتی', 'راسته‌ها و حجره‌های بازار'),
('tajrish-bazaar', 'فروشگاه', 'واحدهای فروشگاهی'),

('iran-mall', 'مرکز خرید', 'مجموعه تجاری'),
('iran-mall', 'فروشگاه', 'واحدهای فروشگاهی'),

('milad-tower', 'مناسب عکاسی', 'چشم‌انداز برج و شهر'),
('milad-tower', 'فضای خانوادگی', 'فضاهای بازدید و تفریح'),

('tochal-telecabin', 'منطقه کوهستانی', 'قرارگیری در دامنه توچال'),
('tochal-telecabin', 'چشم‌انداز طبیعی', 'چشم‌انداز ارتفاعات'),

('tabiat-bridge', 'مسیر پیاده‌روی', 'مسیر پیاده‌روی پل'),
('tabiat-bridge', 'مناسب عکاسی', 'نمای معماری و فضای شهری'),

('naderi-cafe', 'قهوه', 'نوشیدنی‌های قهوه'),
('naderi-cafe', 'فضای نشستن', 'فضای نشستن کافه'),

('lamiz-cafe', 'قهوه', 'نوشیدنی‌های قهوه'),
('lamiz-cafe', 'نوشیدنی گرم', 'نوشیدنی‌های گرم'),

('nayeb-restaurant', 'غذای ایرانی', 'غذاهای ایرانی و کباب'),
('nayeb-restaurant', 'فضای نشستن', 'فضای غذاخوری');


-- 7. Link existing amenities to places
INSERT INTO place_amenities (
    place_id,
    amenity_id,
    description
)
SELECT
    p.place_id,
    a.amenity_id,
    d.description
FROM rn_tehran_amenities d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE NOT EXISTS (
    SELECT 1
    FROM place_amenities pa
    WHERE pa.place_id = p.place_id
      AND pa.amenity_id = a.amenity_id
);


-- 8. Update descriptions of existing links
UPDATE place_amenities pa
SET description = d.description
FROM rn_tehran_amenities d
JOIN places p ON p.slug = d.slug
JOIN amenities a ON a.name = d.amenity_name
WHERE pa.place_id = p.place_id
  AND pa.amenity_id = a.amenity_id;


-- 9. Verify inserted Tehran places
SELECT
    p.name,
    c.name AS city,
    pc.name AS category,
    p.budget_level,
    p.latitude,
    p.longitude,
    COUNT(DISTINCT pi.image_id) AS image_count,
    COUNT(DISTINCT pa.amenity_id) AS amenity_count
FROM rn_tehran_places d
JOIN places p ON p.slug = d.slug
JOIN cities c ON c.city_id = p.city_id
JOIN place_categories pc ON pc.category_id = p.category_id
LEFT JOIN place_images pi ON pi.place_id = p.place_id
LEFT JOIN place_amenities pa ON pa.place_id = p.place_id
GROUP BY
    p.place_id,
    p.name,
    c.name,
    pc.name,
    p.budget_level,
    p.latitude,
    p.longitude
ORDER BY pc.name, p.name;



COMMIT;
