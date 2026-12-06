CREATE TABLE daily_plans (
    daily_plan_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    day_number INTEGER NOT NULL,
    plan_card_id BIGINT NOT NULL,

    CONSTRAINT fk_daily_plans_plan_card
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id),

    CONSTRAINT chk_daily_plans_day
        CHECK (day_number > 0),

    CONSTRAINT uq_daily_plans_day
        UNIQUE (plan_card_id, day_number)
);


CREATE TABLE daily_activities (
    activity_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    daily_plan_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,

    CONSTRAINT fk_daily_activities_daily_plan
        FOREIGN KEY (daily_plan_id)
        REFERENCES daily_plans(daily_plan_id),

    CONSTRAINT fk_daily_activities_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id),

    CONSTRAINT chk_daily_activities_time
        CHECK (end_time > start_time)
);
