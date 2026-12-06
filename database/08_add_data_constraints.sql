ALTER TABLE travelogues
ADD CONSTRAINT chk_travelogues_status
CHECK (status IN ('draft', 'published', 'archived'));

ALTER TABLE travelogues
ADD CONSTRAINT chk_travelogues_publish_date
CHECK (published_at IS NULL OR published_at >= created_at);