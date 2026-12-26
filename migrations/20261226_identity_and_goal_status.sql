-- Duplicate usernames must be resolved with the owners before adding this index.
CREATE UNIQUE INDEX IF NOT EXISTS uq_users_username ON users (username);
UPDATE savings_goals
SET status = CASE WHEN current_amount >= target_amount THEN 'achieved' ELSE 'active' END
WHERE status IS NULL OR status <> CASE WHEN current_amount >= target_amount THEN 'achieved' ELSE 'active' END;
UPDATE users u LEFT JOIN savings_goals g ON g.id = u.selected_goal AND g.user_id = u.id
SET u.selected_goal = NULL WHERE u.selected_goal IS NOT NULL AND g.id IS NULL;
CREATE INDEX IF NOT EXISTS idx_transactions_user_date ON transactions (user_id, created_at);
