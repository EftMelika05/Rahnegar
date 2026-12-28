-- 08_indexes.sql : ایندکس‌ها
SET client_encoding = 'UTF8';

-- Indexes for common filters, joins, account lookups and timelines.

-- Users.
-- Case-insensitive uniqueness for usernames and emails.
CREATE UNIQUE INDEX uq_users_username_lower
    ON users (LOWER(username));

CREATE UNIQUE INDEX uq_users_email_lower
    ON users (LOWER(email))
    WHERE email IS NOT NULL;

-- Unique mobile numbers.
CREATE UNIQUE INDEX uq_users_mobile
    ON users (mobile)
    WHERE mobile IS NOT NULL;

CREATE INDEX idx_users_first_name ON users (first_name);
CREATE INDEX idx_users_last_name ON users (last_name);


-- Geography.
CREATE INDEX idx_cities_province_id ON cities (province_id);

CREATE UNIQUE INDEX uq_cities_one_capital_per_province
    ON cities (province_id)
    WHERE is_provincial_capital = TRUE;


-- Places.
CREATE INDEX idx_places_city_id ON places (city_id);
CREATE INDEX idx_places_category_id ON places (category_id);
CREATE INDEX idx_places_budget_level ON places (budget_level);
CREATE INDEX idx_places_name ON places (name);

CREATE INDEX idx_place_images_place_order
    ON place_images (place_id, sort_order);

CREATE UNIQUE INDEX uq_place_one_cover_image
    ON place_images (place_id)
    WHERE is_cover = TRUE;

CREATE INDEX idx_place_amenities_amenity_id
    ON place_amenities (amenity_id);

CREATE INDEX idx_place_themes_theme_id
    ON place_theme_categories (theme_id);

CREATE INDEX idx_reviews_place_created
    ON reviews (place_id, created_at DESC);

CREATE INDEX idx_reviews_user_id ON reviews (user_id);


-- Plans.
CREATE INDEX idx_plan_cards_province_id ON plan_cards (province_id);
CREATE INDEX idx_plan_cards_city_id ON plan_cards (city_id);
CREATE INDEX idx_plan_cards_creator_id ON plan_cards (creator_user_id);
CREATE INDEX idx_plan_cards_status_visibility
    ON plan_cards (status, visibility);

CREATE INDEX idx_plan_cards_type_id ON plan_cards (travel_type_id);
CREATE INDEX idx_daily_plans_plan_card_id ON daily_plans (plan_card_id);

CREATE INDEX idx_daily_activities_daily_plan_order
    ON daily_activities (daily_plan_id, sort_order);

CREATE INDEX idx_daily_activities_place_id ON daily_activities (place_id);
CREATE INDEX idx_daily_plan_themes_category
    ON daily_plan_theme_categories (category_id);

CREATE INDEX idx_plan_card_places_place_id
    ON plan_card_places (place_id);


-- Trip execution.
CREATE INDEX idx_plan_executions_user_status
    ON plan_executions (user_id, status);

CREATE INDEX idx_plan_executions_plan_card_id
    ON plan_executions (plan_card_id);

CREATE UNIQUE INDEX uq_one_active_execution_per_user
    ON plan_executions (user_id)
    WHERE status = 'in_progress';

CREATE INDEX idx_execution_days_execution_day
    ON execution_days (execution_id, day_number);

CREATE INDEX idx_execution_items_day_order
    ON daily_execution_items (execution_day_id, sort_order);

CREATE INDEX idx_execution_items_activity_id
    ON daily_execution_items (activity_id);

CREATE INDEX idx_execution_items_place_id
    ON daily_execution_items (place_id);

CREATE INDEX idx_packing_items_execution_id
    ON execution_packing_items (execution_id, sort_order);


-- Expenses and memories.
CREATE INDEX idx_expenses_execution_day
    ON expenses (execution_day_id, created_at DESC);

CREATE INDEX idx_expenses_execution_item
    ON expenses (execution_item_id);

CREATE INDEX idx_expenses_category
    ON expenses (expense_category_id);


-- Travelogues.
CREATE INDEX idx_travelogues_user_created
    ON travelogues (user_id, created_at DESC);

CREATE INDEX idx_travelogues_status_published
    ON travelogues (status, published_at DESC);

CREATE INDEX idx_travelogues_city_id ON travelogues (city_id);
CREATE INDEX idx_travelogues_province_id ON travelogues (province_id);
CREATE INDEX idx_travelogues_place_id ON travelogues (place_id);
CREATE INDEX idx_travelogues_plan_card_id ON travelogues (plan_card_id);

CREATE INDEX idx_travelogue_entries_travelogue_day
    ON travelogue_entries (travelogue_id, day_number, sort_order);

CREATE INDEX idx_travelogue_photos_travelogue_order
    ON travelogue_photos (travelogue_id, sort_order);


-- Social interactions.
CREATE INDEX idx_travelogue_likes_travelogue
    ON travelogue_likes (travelogue_id);

CREATE INDEX idx_travelogue_comments_travelogue
    ON travelogue_comments (travelogue_id, created_at);

CREATE INDEX idx_travelogue_comments_user
    ON travelogue_comments (user_id);

CREATE INDEX idx_saved_places_place
    ON user_saved_places (place_id);

CREATE INDEX idx_saved_plans_plan
    ON user_saved_plan_cards (plan_card_id);

CREATE INDEX idx_saved_travelogues_story
    ON user_saved_travelogues (travelogue_id);

CREATE INDEX idx_user_follows_followed
    ON user_follows (followed_user_id);

CREATE INDEX idx_password_reset_tokens_user_expiry
    ON password_reset_tokens (user_id, expires_at);

CREATE INDEX idx_travelogue_entries_place ON travelogue_entries (place_id);
CREATE INDEX idx_travelogues_published
    ON travelogues (published_at DESC, travelogue_id DESC) WHERE status = 'published';
