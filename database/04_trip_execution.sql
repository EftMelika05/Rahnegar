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
