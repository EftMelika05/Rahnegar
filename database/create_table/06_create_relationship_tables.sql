CREATE TABLE travelogue_likes (
    user_id BIGINT NOT NULL,
    travelogue_id BIGINT NOT NULL,
    liked_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, travelogue_id),

    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (travelogue_id) REFERENCES travelogues(travelogue_id)
);


CREATE TABLE place_amenities (
    place_id BIGINT NOT NULL,
    amenity_id BIGINT NOT NULL,

    PRIMARY KEY (place_id, amenity_id),

    FOREIGN KEY (place_id) REFERENCES places(place_id),
    FOREIGN KEY (amenity_id) REFERENCES amenities(amenity_id)
);


CREATE TABLE place_theme_categories (
    place_id BIGINT NOT NULL,
    theme_id BIGINT NOT NULL,

    PRIMARY KEY (place_id, theme_id),

    FOREIGN KEY (place_id) REFERENCES places(place_id),
    FOREIGN KEY (theme_id) REFERENCES theme_categories(theme_id)
);


CREATE TABLE daily_plan_theme_categories (
    daily_plan_id BIGINT NOT NULL,
    theme_id BIGINT NOT NULL,

    PRIMARY KEY (daily_plan_id, theme_id),

    FOREIGN KEY (daily_plan_id) REFERENCES daily_plans(daily_plan_id),
    FOREIGN KEY (theme_id) REFERENCES theme_categories(theme_id)
);


CREATE TABLE user_saved_plan_cards (
    user_id BIGINT NOT NULL,
    plan_card_id BIGINT NOT NULL,
    saved_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, plan_card_id),

    FOREIGN KEY (user_id) REFERENCES users(user_id),
    FOREIGN KEY (plan_card_id) REFERENCES plan_cards(plan_card_id)
);


CREATE TABLE plan_card_places (
    plan_card_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,

    PRIMARY KEY (plan_card_id, place_id),

    FOREIGN KEY (plan_card_id) REFERENCES plan_cards(plan_card_id),
    FOREIGN KEY (place_id) REFERENCES places(place_id)
);