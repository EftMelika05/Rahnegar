CREATE TABLE plan_executions (
    execution_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    start_date DATE NOT NULL,
    end_date DATE,
    progress NUMERIC(5, 2) NOT NULL DEFAULT 0,
    spent_amount NUMERIC(12, 2) NOT NULL DEFAULT 0,
    status VARCHAR(30) NOT NULL DEFAULT 'not_started',
    user_id BIGINT NOT NULL,
    plan_card_id BIGINT NOT NULL,

    CONSTRAINT fk_plan_executions_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id),

    CONSTRAINT fk_plan_executions_plan_card
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id),

    CONSTRAINT chk_plan_executions_progress
        CHECK (progress BETWEEN 0 AND 100),

    CONSTRAINT chk_plan_executions_spent
        CHECK (spent_amount >= 0),

    CONSTRAINT chk_plan_executions_dates
        CHECK (end_date IS NULL OR end_date >= start_date),

    CONSTRAINT chk_plan_executions_status
        CHECK (status IN ('not_started', 'in_progress', 'completed', 'cancelled'))
);


CREATE TABLE execution_days (
    execution_day_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_date DATE NOT NULL,
    execution_id BIGINT NOT NULL,

    CONSTRAINT fk_execution_days_execution
        FOREIGN KEY (execution_id)
        REFERENCES plan_executions(execution_id),

    CONSTRAINT uq_execution_days_date
        UNIQUE (execution_id, execution_date)
);


CREATE TABLE daily_execution_items (
    execution_item_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    status VARCHAR(30) NOT NULL DEFAULT 'pending',
    execution_day_id BIGINT NOT NULL,
    activity_id BIGINT NOT NULL,

    CONSTRAINT fk_execution_items_execution_day
        FOREIGN KEY (execution_day_id)
        REFERENCES execution_days(execution_day_id),

    CONSTRAINT fk_execution_items_activity
        FOREIGN KEY (activity_id)
        REFERENCES daily_activities(activity_id),

    CONSTRAINT chk_execution_items_status
        CHECK (status IN ('pending', 'in_progress', 'completed', 'skipped')),

    CONSTRAINT uq_execution_items_activity
        UNIQUE (execution_day_id, activity_id)
);
