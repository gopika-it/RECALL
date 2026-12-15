ALTER TABLE conversations
  ALTER COLUMN material_id DROP NOT NULL;

ALTER TABLE conversations
  ADD COLUMN IF NOT EXISTS context TEXT;

CREATE INDEX IF NOT EXISTS idx_conversations_global
  ON conversations(user_id, context, updated_at DESC)
  WHERE material_id IS NULL;
