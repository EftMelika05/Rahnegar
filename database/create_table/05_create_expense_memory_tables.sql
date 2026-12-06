CREATE TABLE expenses (
    expense_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    amount NUMERIC(12, 2) NOT NULL,
    description TEXT,
    created_at TIMESTAMP NOT NULL DEFAULT CURRENT_TIMESTAMP,
    execution_item_id BIGINT NOT NULL,
    expense_category_id BIGINT NOT NULL,

    CONSTRAINT fk_expenses_execution_item
        FOREIGN KEY (execution_item_id)
        REFERENCES daily_execution_items(execution_item_id),

    CONSTRAINT fk_expenses_category
        FOREIGN KEY (expense_category_id)
        REFERENCES expense_categories(expense_category_id),

    CONSTRAINT chk_expenses_amount
        CHECK (amount >= 0)
);

CREATE TABLE memories (
    memory_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    memory_text TEXT,
    media VARCHAR(500),
    execution_item_id BIGINT NOT NULL,

    CONSTRAINT fk_memories_execution_item
        FOREIGN KEY (execution_item_id)
        REFERENCES daily_execution_items(execution_item_id)
);