
CREATE TABLE places (
    place_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    name VARCHAR(150) NOT NULL,
    inside_city BOOLEAN NOT NULL,
    description TEXT,
    budget_level VARCHAR(30),
    latitude DECIMAL(10, 7),
    longitude DECIMAL(10, 7),
    address TEXT,
    city_id BIGINT NOT NULL,

    CONSTRAINT fk_places_city
        FOREIGN KEY (city_id)
        REFERENCES cities(city_id),

    CONSTRAINT chk_places_budget
        CHECK (budget_level IN ('luxury', 'normal', 'economical')
               OR budget_level IS NULL),

    CONSTRAINT chk_places_latitude
        CHECK (latitude BETWEEN -90 AND 90 OR latitude IS NULL),

    CONSTRAINT chk_places_longitude
        CHECK (longitude BETWEEN -180 AND 180 OR longitude IS NULL)
);


CREATE TABLE travelogues (
    travelogue_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    summary TEXT,
    cover_image VARCHAR(500),
    status VARCHAR(30) NOT NULL DEFAULT 'draft',
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    published_at TIMESTAMP,
    user_id BIGINT NOT NULL,

    CONSTRAINT fk_travelogues_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
);


CREATE TABLE reviews (
    review_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    rating SMALLINT NOT NULL,
    review_text TEXT,
    user_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,

    CONSTRAINT fk_reviews_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id),

    CONSTRAINT fk_reviews_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id),

    CONSTRAINT chk_reviews_rating
        CHECK (rating BETWEEN 1 AND 5)
);


CREATE TABLE plan_cards (
    plan_card_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(200) NOT NULL,
    cover_image VARCHAR(500),
    budget_level VARCHAR(30),
    travel_type VARCHAR(50),
    day_count INTEGER NOT NULL,
    can_leave_city BOOLEAN NOT NULL DEFAULT FALSE,
    description TEXT,
    city_id BIGINT NOT NULL,

    CONSTRAINT fk_plan_cards_city
        FOREIGN KEY (city_id)
        REFERENCES cities(city_id),

    CONSTRAINT chk_plan_cards_budget
        CHECK (budget_level IN ('luxury', 'normal', 'economical')
               OR budget_level IS NULL),

    CONSTRAINT chk_plan_cards_days
        CHECK (day_count > 0)
);
