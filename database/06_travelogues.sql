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
