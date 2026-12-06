-- Places
CREATE INDEX idx_places_city
ON places(city_id);

-- Travelogues
CREATE INDEX idx_travelogues_user
ON travelogues(user_id);

CREATE INDEX idx_travelogues_status
ON travelogues(status);

-- Reviews
CREATE INDEX idx_reviews_user
ON reviews(user_id);

CREATE INDEX idx_reviews_place
ON reviews(place_id);

-- Plan Cards
CREATE INDEX idx_plan_cards_city
ON plan_cards(city_id);

-- Daily Activities
CREATE INDEX idx_daily_activities_place
ON daily_activities(place_id);

-- Plan Executions
CREATE INDEX idx_plan_executions_user
ON plan_executions(user_id);

CREATE INDEX idx_plan_executions_plan_card
ON plan_executions(plan_card_id);

-- Daily Execution Items
CREATE INDEX idx_execution_items_activity
ON daily_execution_items(activity_id);

-- Expenses
CREATE INDEX idx_expenses_category
ON expenses(expense_category_id);

-- Junction Tables
CREATE INDEX idx_travelogue_likes_travelogue
ON travelogue_likes(travelogue_id);

CREATE INDEX idx_place_amenities_amenity
ON place_amenities(amenity_id);

CREATE INDEX idx_place_themes_theme
ON place_theme_categories(theme_id);

CREATE INDEX idx_daily_plan_themes_theme
ON daily_plan_theme_categories(theme_id);

CREATE INDEX idx_saved_plans_plan_card
ON user_saved_plan_cards(plan_card_id);

CREATE INDEX idx_plan_card_places_place
ON plan_card_places(place_id);