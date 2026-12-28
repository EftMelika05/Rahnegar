-- تاریخ سفر و مکان هر توقف در سفرنامه.
BEGIN;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS start_date DATE;
ALTER TABLE travelogues ADD COLUMN IF NOT EXISTS end_date DATE;
ALTER TABLE travelogue_entries ADD COLUMN IF NOT EXISTS place_id BIGINT;

DO $$
BEGIN
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'chk_travelogues_trip_dates') THEN
        ALTER TABLE travelogues ADD CONSTRAINT chk_travelogues_trip_dates
            CHECK (end_date IS NULL OR start_date IS NULL OR end_date >= start_date);
    END IF;
    IF NOT EXISTS (SELECT 1 FROM pg_constraint WHERE conname = 'fk_travelogue_entries_place') THEN
        ALTER TABLE travelogue_entries ADD CONSTRAINT fk_travelogue_entries_place
            FOREIGN KEY (place_id) REFERENCES places(place_id) ON DELETE SET NULL;
    END IF;
END $$;
COMMIT;
