-- 05_expenses_memories.sql : هزینه‌ها و خاطرات
SET client_encoding = 'UTF8';

-- Expenses belong to a trip day; linking one to a specific activity is optional.

CREATE TABLE expenses (
    expense_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_day_id BIGINT NOT NULL,
    execution_item_id BIGINT,
    expense_category_id BIGINT NOT NULL,
    title VARCHAR(200) NOT NULL,
    amount NUMERIC(14, 2) NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_expenses_execution_day
        FOREIGN KEY (execution_day_id)
        REFERENCES execution_days(execution_day_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_expenses_execution_item
        FOREIGN KEY (execution_item_id)
        REFERENCES daily_execution_items(execution_item_id)
        ON DELETE SET NULL,

    CONSTRAINT fk_expenses_category
        FOREIGN KEY (expense_category_id)
        REFERENCES expense_categories(expense_category_id)
        ON DELETE RESTRICT,

    CONSTRAINT chk_expenses_amount
        CHECK (amount > 0)
);

-- The current frontend keeps one text/photo memory per execution activity.
CREATE TABLE memories (
    memory_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    execution_item_id BIGINT NOT NULL UNIQUE,
    memory_text TEXT,
    media_url VARCHAR(1000),
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_memories_execution_item
        FOREIGN KEY (execution_item_id)
        REFERENCES daily_execution_items(execution_item_id)
        ON DELETE CASCADE
);
