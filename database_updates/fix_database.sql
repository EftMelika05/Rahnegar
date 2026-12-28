-- تعمیر دیتابیس: فقط چیزهای «ناموجود» را می‌سازد. هیچ داده‌ای حذف یا بازنویسی نمی‌شود.
-- قابل اجرای چندباره. همه‌چیز در یک تراکنش است: اگر خطا بدهد، هیچ تغییری اعمال نمی‌شود.
SET client_encoding = 'UTF8';
SET client_min_messages = warning;
BEGIN;

DO $$ BEGIN
  IF to_regclass('public.cities') IS NOT NULL THEN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_cities_city_province ON cities (city_id, province_id);
  END IF;
END $$;

-- ۱) جدول‌های ناموجود

CREATE TABLE IF NOT EXISTS provinces (
    province_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS cities (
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

CREATE TABLE IF NOT EXISTS users (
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

CREATE TABLE IF NOT EXISTS place_categories (
    category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS amenities (
    amenity_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS theme_categories (
    theme_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS expense_categories (
    expense_category_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS travel_types (
    travel_type_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

CREATE TABLE IF NOT EXISTS places (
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

CREATE TABLE IF NOT EXISTS place_images (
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

CREATE TABLE IF NOT EXISTS place_amenities (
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

CREATE TABLE IF NOT EXISTS place_theme_categories (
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

CREATE TABLE IF NOT EXISTS reviews (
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
        CHECK (rating BETWEEN 1 AND 5 OR rating IS NULL)
);

CREATE TABLE IF NOT EXISTS plan_cards (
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

CREATE TABLE IF NOT EXISTS daily_plans (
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

CREATE TABLE IF NOT EXISTS daily_activities (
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

CREATE TABLE IF NOT EXISTS plan_card_places (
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

CREATE TABLE IF NOT EXISTS plan_executions (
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

CREATE TABLE IF NOT EXISTS execution_days (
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

CREATE TABLE IF NOT EXISTS daily_execution_items (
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

CREATE TABLE IF NOT EXISTS execution_packing_items (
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

CREATE TABLE IF NOT EXISTS expenses (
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

CREATE TABLE IF NOT EXISTS memories (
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

CREATE TABLE IF NOT EXISTS travelogues (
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
        CHECK (city_id IS NULL OR province_id IS NOT NULL)
);

CREATE TABLE IF NOT EXISTS travelogue_entries (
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
        UNIQUE (travelogue_id, day_number, sort_order)
);

CREATE TABLE IF NOT EXISTS travelogue_photos (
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

CREATE TABLE IF NOT EXISTS travelogue_likes (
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

CREATE TABLE IF NOT EXISTS travelogue_comments (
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

CREATE TABLE IF NOT EXISTS user_saved_places (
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

CREATE TABLE IF NOT EXISTS user_saved_plan_cards (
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

CREATE TABLE IF NOT EXISTS user_saved_travelogues (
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

CREATE TABLE IF NOT EXISTS user_follows (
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

CREATE TABLE IF NOT EXISTS password_reset_tokens (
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

CREATE TABLE IF NOT EXISTS daily_plan_theme_categories (
    daily_plan_id BIGINT NOT NULL REFERENCES daily_plans(daily_plan_id) ON DELETE CASCADE,
    category_id BIGINT NOT NULL REFERENCES place_categories(category_id) ON DELETE CASCADE,
    PRIMARY KEY (daily_plan_id, category_id)
);

CREATE TABLE IF NOT EXISTS category_visit_durations (
    category_id BIGINT PRIMARY KEY REFERENCES place_categories(category_id) ON DELETE CASCADE,
    duration_minutes INTEGER NOT NULL CHECK (duration_minutes > 0)
);


-- ۲) ستون‌های ناموجود در جدول‌های قدیمی

ALTER TABLE amenities ADD COLUMN IF NOT EXISTS name character varying(100);
ALTER TABLE category_visit_durations ADD COLUMN IF NOT EXISTS category_id bigint;
ALTER TABLE category_visit_durations ADD COLUMN IF NOT EXISTS duration_minutes integer;
ALTER TABLE cities ADD COLUMN IF NOT EXISTS province_id bigint;
ALTER TABLE cities ADD COLUMN IF NOT EXISTS name character varying(100);
ALTER TABLE cities ADD COLUMN IF NOT EXISTS is_provincial_capital boolean DEFAULT false NOT NULL;
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS daily_plan_id bigint;
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS title character varying(200);
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS start_time time without time zone;
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS end_time time without time zone;
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS duration_minutes integer;
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS kind character varying(60);
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS distance_km numeric(8,2);
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE daily_activities ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS execution_day_id bigint;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS activity_id bigint;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS title_snapshot character varying(200);
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS start_time time without time zone;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS end_time time without time zone;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS duration_minutes integer;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS kind character varying(60);
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS status character varying(30) DEFAULT 'pending'::character varying NOT NULL;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS rating smallint;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE daily_execution_items ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE daily_plan_theme_categories ADD COLUMN IF NOT EXISTS daily_plan_id bigint;
ALTER TABLE daily_plan_theme_categories ADD COLUMN IF NOT EXISTS category_id bigint;
ALTER TABLE daily_plans ADD COLUMN IF NOT EXISTS plan_card_id bigint;
ALTER TABLE daily_plans ADD COLUMN IF NOT EXISTS day_number smallint;
ALTER TABLE execution_days ADD COLUMN IF NOT EXISTS execution_id bigint;
ALTER TABLE execution_days ADD COLUMN IF NOT EXISTS day_number smallint;
ALTER TABLE execution_days ADD COLUMN IF NOT EXISTS execution_date date;
ALTER TABLE execution_packing_items ADD COLUMN IF NOT EXISTS execution_id bigint;
ALTER TABLE execution_packing_items ADD COLUMN IF NOT EXISTS item_title character varying(200);
ALTER TABLE execution_packing_items ADD COLUMN IF NOT EXISTS is_checked boolean DEFAULT false NOT NULL;
ALTER TABLE execution_packing_items ADD COLUMN IF NOT EXISTS is_custom boolean DEFAULT false NOT NULL;
ALTER TABLE execution_packing_items ADD COLUMN IF NOT EXISTS is_removed boolean DEFAULT false NOT NULL;
ALTER TABLE execution_packing_items ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE expense_categories ADD COLUMN IF NOT EXISTS title character varying(100);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS execution_day_id bigint;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS execution_item_id bigint;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS expense_category_id bigint;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS title character varying(200);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS amount numeric(14,2);
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE expenses ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS execution_item_id bigint;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS memory_text text;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS media_url character varying(1000);
ALTER TABLE memories ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE memories ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS token_hash character(64);
ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS expires_at timestamp with time zone;
ALTER TABLE password_reset_tokens ADD COLUMN IF NOT EXISTS used_at timestamp with time zone;
ALTER TABLE place_amenities ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE place_amenities ADD COLUMN IF NOT EXISTS amenity_id bigint;
ALTER TABLE place_amenities ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE place_categories ADD COLUMN IF NOT EXISTS name character varying(100);
ALTER TABLE place_images ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE place_images ADD COLUMN IF NOT EXISTS image_url character varying(1000);
ALTER TABLE place_images ADD COLUMN IF NOT EXISTS alt_text character varying(250);
ALTER TABLE place_images ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE place_images ADD COLUMN IF NOT EXISTS is_cover boolean DEFAULT false NOT NULL;
ALTER TABLE place_images ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE place_theme_categories ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE place_theme_categories ADD COLUMN IF NOT EXISTS theme_id bigint;
ALTER TABLE places ADD COLUMN IF NOT EXISTS slug character varying(180);
ALTER TABLE places ADD COLUMN IF NOT EXISTS name character varying(150);
ALTER TABLE places ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE places ADD COLUMN IF NOT EXISTS inside_city boolean;
ALTER TABLE places ADD COLUMN IF NOT EXISTS budget_level character varying(30);
ALTER TABLE places ADD COLUMN IF NOT EXISTS latitude numeric(10,7);
ALTER TABLE places ADD COLUMN IF NOT EXISTS longitude numeric(10,7);
ALTER TABLE places ADD COLUMN IF NOT EXISTS address text;
ALTER TABLE places ADD COLUMN IF NOT EXISTS city_id bigint;
ALTER TABLE places ADD COLUMN IF NOT EXISTS category_id bigint;
ALTER TABLE places ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE places ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE plan_card_places ADD COLUMN IF NOT EXISTS plan_card_id bigint;
ALTER TABLE plan_card_places ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE plan_card_places ADD COLUMN IF NOT EXISTS is_wanted boolean DEFAULT true NOT NULL;
ALTER TABLE plan_card_places ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS slug character varying(180);
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS title character varying(200);
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS cover_image_url character varying(1000);
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS budget_level character varying(30);
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS travel_type_id bigint;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS day_count smallint;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS can_leave_city boolean DEFAULT false NOT NULL;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS province_id bigint;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS city_id bigint;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS creator_user_id bigint;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS status character varying(30) DEFAULT 'draft'::character varying NOT NULL;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS visibility character varying(20) DEFAULT 'private'::character varying NOT NULL;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS end_date date;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS is_featured boolean DEFAULT false NOT NULL;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE plan_cards ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS plan_card_id bigint;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS plan_title_snapshot character varying(200);
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS total_days smallint;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS end_date date;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS current_day smallint DEFAULT 1 NOT NULL;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS status character varying(30) DEFAULT 'not_started'::character varying NOT NULL;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE plan_executions ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE provinces ADD COLUMN IF NOT EXISTS name character varying(100);
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS rating smallint;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS review_text text;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE reviews ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE theme_categories ADD COLUMN IF NOT EXISTS title character varying(100);
ALTER TABLE travel_types ADD COLUMN IF NOT EXISTS title character varying(100);
ALTER TABLE travelogue_comments ADD COLUMN IF NOT EXISTS travelogue_id bigint;
ALTER TABLE travelogue_comments ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE travelogue_comments ADD COLUMN IF NOT EXISTS body text;
ALTER TABLE travelogue_comments ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE travelogue_comments ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS travelogue_id bigint;
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS day_number smallint;
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS title character varying(200);
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS body text;
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS photo_url character varying(1000);
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE travelogue_likes ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE travelogue_likes ADD COLUMN IF NOT EXISTS travelogue_id bigint;
ALTER TABLE travelogue_likes ADD COLUMN IF NOT EXISTS liked_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE travelogue_photos ADD COLUMN IF NOT EXISTS travelogue_id bigint;
ALTER TABLE travelogue_photos ADD COLUMN IF NOT EXISTS image_url character varying(1000);
ALTER TABLE travelogue_photos ADD COLUMN IF NOT EXISTS alt_text character varying(250);
ALTER TABLE travelogue_photos ADD COLUMN IF NOT EXISTS sort_order integer DEFAULT 0 NOT NULL;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS slug character varying(200);
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS title character varying(200);
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS summary text;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS body text;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS cover_image_url character varying(1000);
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS status character varying(30) DEFAULT 'draft'::character varying NOT NULL;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS city_id bigint;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS province_id bigint;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS plan_card_id bigint;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS execution_id bigint;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS published_at timestamp with time zone;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS start_date date;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS end_date date;
ALTER TABLE user_follows ADD COLUMN IF NOT EXISTS follower_user_id bigint;
ALTER TABLE user_follows ADD COLUMN IF NOT EXISTS followed_user_id bigint;
ALTER TABLE user_follows ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE user_saved_places ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE user_saved_places ADD COLUMN IF NOT EXISTS place_id bigint;
ALTER TABLE user_saved_places ADD COLUMN IF NOT EXISTS saved_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE user_saved_plan_cards ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE user_saved_plan_cards ADD COLUMN IF NOT EXISTS plan_card_id bigint;
ALTER TABLE user_saved_plan_cards ADD COLUMN IF NOT EXISTS saved_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE user_saved_travelogues ADD COLUMN IF NOT EXISTS user_id bigint;
ALTER TABLE user_saved_travelogues ADD COLUMN IF NOT EXISTS travelogue_id bigint;
ALTER TABLE user_saved_travelogues ADD COLUMN IF NOT EXISTS saved_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS username character varying(50);
ALTER TABLE users ADD COLUMN IF NOT EXISTS first_name character varying(75);
ALTER TABLE users ADD COLUMN IF NOT EXISTS last_name character varying(75);
ALTER TABLE users ADD COLUMN IF NOT EXISTS email character varying(254);
ALTER TABLE users ADD COLUMN IF NOT EXISTS mobile character varying(20);
ALTER TABLE users ADD COLUMN IF NOT EXISTS password_hash character varying(255);
ALTER TABLE users ADD COLUMN IF NOT EXISTS biography text;
ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_image_url character varying(1000);
ALTER TABLE users ADD COLUMN IF NOT EXISTS is_active boolean DEFAULT true NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS joined_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;
ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT CURRENT_TIMESTAMP NOT NULL;

-- ۳) قیدهای سفرنامه
DO $$ BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_travelogues_trip_dates') THEN
        ALTER TABLE travelogues ADD CONSTRAINT chk_travelogues_trip_dates
            CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conrelid = 'travelogue_entries'::regclass
                   AND confrelid = 'places'::regclass) THEN
        ALTER TABLE travelogue_entries ADD CONSTRAINT fk_travelogue_entries_place
            FOREIGN KEY (place_id) REFERENCES places(place_id) ON DELETE SET NULL;
    END IF;
END $$;

-- ۴) ایندکس‌ها (اگر داده‌ی تکراری مانع ایندکس یکتا شود فقط هشدار می‌دهد)
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username_lower ON users (LOWER(username));
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_users_username_lower ساخته نشد: داده تکراری';
END $$;
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_users_email_lower ON users (LOWER(email)) WHERE email IS NOT NULL;
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_users_email_lower ساخته نشد: داده تکراری';
END $$;
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_users_mobile ON users (mobile) WHERE mobile IS NOT NULL;
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_users_mobile ساخته نشد: داده تکراری';
END $$;
CREATE INDEX IF NOT EXISTS idx_users_first_name ON users (first_name);
CREATE INDEX IF NOT EXISTS idx_users_last_name ON users (last_name);
CREATE INDEX IF NOT EXISTS idx_cities_province_id ON cities (province_id);
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_cities_one_capital_per_province ON cities (province_id) WHERE is_provincial_capital = TRUE;
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_cities_one_capital_per_province ساخته نشد: داده تکراری';
END $$;
CREATE INDEX IF NOT EXISTS idx_places_city_id ON places (city_id);
CREATE INDEX IF NOT EXISTS idx_places_category_id ON places (category_id);
CREATE INDEX IF NOT EXISTS idx_places_budget_level ON places (budget_level);
CREATE INDEX IF NOT EXISTS idx_places_name ON places (name);
CREATE INDEX IF NOT EXISTS idx_place_images_place_order ON place_images (place_id, sort_order);
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_place_one_cover_image ON place_images (place_id) WHERE is_cover = TRUE;
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_place_one_cover_image ساخته نشد: داده تکراری';
END $$;
CREATE INDEX IF NOT EXISTS idx_place_amenities_amenity_id ON place_amenities (amenity_id);
CREATE INDEX IF NOT EXISTS idx_place_themes_theme_id ON place_theme_categories (theme_id);
CREATE INDEX IF NOT EXISTS idx_reviews_place_created ON reviews (place_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_reviews_user_id ON reviews (user_id);
CREATE INDEX IF NOT EXISTS idx_plan_cards_province_id ON plan_cards (province_id);
CREATE INDEX IF NOT EXISTS idx_plan_cards_city_id ON plan_cards (city_id);
CREATE INDEX IF NOT EXISTS idx_plan_cards_creator_id ON plan_cards (creator_user_id);
CREATE INDEX IF NOT EXISTS idx_plan_cards_status_visibility ON plan_cards (status, visibility);
CREATE INDEX IF NOT EXISTS idx_plan_cards_type_id ON plan_cards (travel_type_id);
CREATE INDEX IF NOT EXISTS idx_daily_plans_plan_card_id ON daily_plans (plan_card_id);
CREATE INDEX IF NOT EXISTS idx_daily_activities_daily_plan_order ON daily_activities (daily_plan_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_daily_activities_place_id ON daily_activities (place_id);
CREATE INDEX IF NOT EXISTS idx_daily_plan_themes_theme_id ON daily_plan_theme_categories (theme_id);
CREATE INDEX IF NOT EXISTS idx_plan_card_places_place_id ON plan_card_places (place_id);
CREATE INDEX IF NOT EXISTS idx_plan_executions_user_status ON plan_executions (user_id, status);
CREATE INDEX IF NOT EXISTS idx_plan_executions_plan_card_id ON plan_executions (plan_card_id);
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_one_active_execution_per_user ON plan_executions (user_id) WHERE status = 'in_progress';
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_one_active_execution_per_user ساخته نشد: داده تکراری';
END $$;
CREATE INDEX IF NOT EXISTS idx_execution_days_execution_day ON execution_days (execution_id, day_number);
CREATE INDEX IF NOT EXISTS idx_execution_items_day_order ON daily_execution_items (execution_day_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_execution_items_activity_id ON daily_execution_items (activity_id);
CREATE INDEX IF NOT EXISTS idx_execution_items_place_id ON daily_execution_items (place_id);
CREATE INDEX IF NOT EXISTS idx_packing_items_execution_id ON execution_packing_items (execution_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_expenses_execution_day ON expenses (execution_day_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_expenses_execution_item ON expenses (execution_item_id);
CREATE INDEX IF NOT EXISTS idx_expenses_category ON expenses (expense_category_id);
CREATE INDEX IF NOT EXISTS idx_travelogues_user_created ON travelogues (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS idx_travelogues_status_published ON travelogues (status, published_at DESC);
CREATE INDEX IF NOT EXISTS idx_travelogues_city_id ON travelogues (city_id);
CREATE INDEX IF NOT EXISTS idx_travelogues_province_id ON travelogues (province_id);
CREATE INDEX IF NOT EXISTS idx_travelogues_place_id ON travelogues (place_id);
CREATE INDEX IF NOT EXISTS idx_travelogues_plan_card_id ON travelogues (plan_card_id);
CREATE INDEX IF NOT EXISTS idx_travelogue_entries_travelogue_day ON travelogue_entries (travelogue_id, day_number, sort_order);
CREATE INDEX IF NOT EXISTS idx_travelogue_photos_travelogue_order ON travelogue_photos (travelogue_id, sort_order);
CREATE INDEX IF NOT EXISTS idx_travelogue_likes_travelogue ON travelogue_likes (travelogue_id);
CREATE INDEX IF NOT EXISTS idx_travelogue_comments_travelogue ON travelogue_comments (travelogue_id, created_at);
CREATE INDEX IF NOT EXISTS idx_travelogue_comments_user ON travelogue_comments (user_id);
CREATE INDEX IF NOT EXISTS idx_saved_places_place ON user_saved_places (place_id);
CREATE INDEX IF NOT EXISTS idx_saved_plans_plan ON user_saved_plan_cards (plan_card_id);
CREATE INDEX IF NOT EXISTS idx_saved_travelogues_story ON user_saved_travelogues (travelogue_id);
CREATE INDEX IF NOT EXISTS idx_user_follows_followed ON user_follows (followed_user_id);
CREATE INDEX IF NOT EXISTS idx_password_reset_tokens_user_expiry ON password_reset_tokens (user_id, expires_at);
DO $$ BEGIN
    CREATE UNIQUE INDEX IF NOT EXISTS uq_reviews_user_place ON reviews (user_id, place_id);
EXCEPTION WHEN unique_violation THEN RAISE WARNING 'ایندکس uq_reviews_user_place ساخته نشد: داده تکراری';
END $$;
CREATE INDEX IF NOT EXISTS idx_travelogue_entries_place ON travelogue_entries (place_id);
CREATE INDEX IF NOT EXISTS idx_travelogues_published ON travelogues (published_at DESC, travelogue_id DESC) WHERE status = 'published';

-- ۵) داده‌های مرجع (بدون تکرار، مستقل از قید یکتا)
INSERT INTO travel_types (title)
SELECT v.title FROM (VALUES ('دونفره'), ('خانوادگی'), ('دوستانه'), ('تک‌نفره')) AS v(title)
WHERE NOT EXISTS (SELECT 1 FROM travel_types x WHERE x.title = v.title);
INSERT INTO theme_categories (title)
SELECT c.name FROM place_categories c
WHERE c.name NOT IN ('کافه', 'رستوران')
  AND NOT EXISTS (SELECT 1 FROM theme_categories t WHERE t.title = c.name);
INSERT INTO expense_categories (title)
SELECT v.title FROM (VALUES ('خوراک'), ('حمل‌ونقل'), ('اقامت'), ('بلیت و تفریح'), ('خرید'), ('سایر')) AS v(title)
WHERE NOT EXISTS (SELECT 1 FROM expense_categories);

-- تم هر روز = دسته‌بندی مکان (category_id). فقط روی نصب تازه‌ای که هنوز ستون قدیمی theme_id اجباری دارد اجرا می‌شود.
DO $$ BEGIN
    IF EXISTS (SELECT 1 FROM information_schema.columns WHERE table_schema = 'public'
               AND table_name = 'daily_plan_theme_categories' AND column_name = 'theme_id' AND is_nullable = 'NO') THEN
        ALTER TABLE daily_plan_theme_categories ADD COLUMN IF NOT EXISTS category_id BIGINT;
        UPDATE daily_plan_theme_categories d SET category_id = c.category_id
          FROM theme_categories t JOIN place_categories c ON c.name = t.title WHERE t.theme_id = d.theme_id;
        IF EXISTS (SELECT 1 FROM daily_plan_theme_categories WHERE category_id IS NULL) THEN
            RAISE EXCEPTION 'تمی بدون دسته‌بندی هم‌نام وجود دارد؛ چیزی تغییر نکرد';
        END IF;
        ALTER TABLE daily_plan_theme_categories DROP CONSTRAINT IF EXISTS daily_plan_theme_categories_pkey;
        ALTER TABLE daily_plan_theme_categories DROP COLUMN theme_id;
        ALTER TABLE daily_plan_theme_categories ADD PRIMARY KEY (daily_plan_id, category_id);
        ALTER TABLE daily_plan_theme_categories ADD CONSTRAINT fk_daily_plan_categories_category
            FOREIGN KEY (category_id) REFERENCES place_categories(category_id) ON DELETE CASCADE;
    END IF;
END $$;


COMMIT;
