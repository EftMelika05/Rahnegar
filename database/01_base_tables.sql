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
