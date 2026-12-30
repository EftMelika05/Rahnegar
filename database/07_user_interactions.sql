-- 07_user_interactions.sql : ذخیره‌ها، دنبال‌کردن، دیدگاه‌ها و لوازم سفر
SET client_encoding = 'UTF8';

-- Likes, saves, follows, comments and password reset requests.

CREATE TABLE travelogue_likes (
    user_id BIGINT NOT NULL,
    travelogue_id BIGINT NOT NULL,
    liked_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, travelogue_id),

    CONSTRAINT fk_travelogue_likes_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_travelogue_likes_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE
);

CREATE TABLE travelogue_comments (
    comment_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    travelogue_id BIGINT NOT NULL,
    user_id BIGINT NOT NULL,
    body TEXT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    CONSTRAINT fk_travelogue_comments_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_travelogue_comments_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE
);

CREATE TABLE user_saved_places (
    user_id BIGINT NOT NULL,
    place_id BIGINT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, place_id),

    CONSTRAINT fk_user_saved_places_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_saved_places_place
        FOREIGN KEY (place_id)
        REFERENCES places(place_id)
        ON DELETE CASCADE
);

CREATE TABLE user_saved_plan_cards (
    user_id BIGINT NOT NULL,
    plan_card_id BIGINT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, plan_card_id),

    CONSTRAINT fk_user_saved_plans_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_saved_plans_plan
        FOREIGN KEY (plan_card_id)
        REFERENCES plan_cards(plan_card_id)
        ON DELETE CASCADE
);

CREATE TABLE user_saved_travelogues (
    user_id BIGINT NOT NULL,
    travelogue_id BIGINT NOT NULL,
    saved_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (user_id, travelogue_id),

    CONSTRAINT fk_user_saved_travelogues_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_saved_travelogues_travelogue
        FOREIGN KEY (travelogue_id)
        REFERENCES travelogues(travelogue_id)
        ON DELETE CASCADE
);

CREATE TABLE user_follows (
    follower_user_id BIGINT NOT NULL,
    followed_user_id BIGINT NOT NULL,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,

    PRIMARY KEY (follower_user_id, followed_user_id),

    CONSTRAINT fk_user_follows_follower
        FOREIGN KEY (follower_user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT fk_user_follows_followed
        FOREIGN KEY (followed_user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_user_follows_not_self
        CHECK (follower_user_id <> followed_user_id)
);

CREATE TABLE password_reset_tokens (
    reset_token_id BIGINT GENERATED ALWAYS AS IDENTITY PRIMARY KEY,
    user_id BIGINT NOT NULL,
    token_hash CHAR(64) NOT NULL UNIQUE,
    created_at TIMESTAMPTZ NOT NULL DEFAULT CURRENT_TIMESTAMP,
    expires_at TIMESTAMPTZ NOT NULL,
    used_at TIMESTAMPTZ,

    CONSTRAINT fk_password_reset_tokens_user
        FOREIGN KEY (user_id)
        REFERENCES users(user_id)
        ON DELETE CASCADE,

    CONSTRAINT chk_password_reset_token_expiry
        CHECK (expires_at > created_at)
);
