CREATE TABLE travel_types (
    travel_type_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    title VARCHAR(100) NOT NULL UNIQUE
);

ALTER TABLE plan_cards
ADD COLUMN travel_type_id BIGINT;

ALTER TABLE plan_cards
ADD CONSTRAINT fk_plan_cards_travel_type
FOREIGN KEY (travel_type_id)
REFERENCES travel_types(travel_type_id);

ALTER TABLE plan_cards
DROP COLUMN travel_type;