BEGIN;
CREATE INDEX IF NOT EXISTS idx_travelogue_entries_place ON travelogue_entries (place_id);
CREATE INDEX IF NOT EXISTS idx_travelogues_published
    ON travelogues (published_at DESC, travelogue_id DESC) WHERE status = 'published';
COMMIT;
