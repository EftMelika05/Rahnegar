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
