ALTER TABLE travelogues
ADD COLUMN execution_id BIGINT UNIQUE;

ALTER TABLE travelogues
ADD CONSTRAINT fk_travelogues_execution
FOREIGN KEY (execution_id)
REFERENCES plan_executions(execution_id);