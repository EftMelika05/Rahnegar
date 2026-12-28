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
