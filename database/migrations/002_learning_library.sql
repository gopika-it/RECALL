CREATE TABLE IF NOT EXISTS learning_subjects (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (user_id, name)
);

CREATE TABLE IF NOT EXISTS learning_topics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES users(id) ON DELETE CASCADE,
  subject_id UUID NOT NULL REFERENCES learning_subjects(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  UNIQUE (subject_id, name)
);

ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS subject_id UUID REFERENCES learning_subjects(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS topic_id UUID REFERENCES learning_topics(id) ON DELETE SET NULL,
  ADD COLUMN IF NOT EXISTS last_accessed_at TIMESTAMPTZ;

CREATE INDEX IF NOT EXISTS idx_learning_subjects_user ON learning_subjects(user_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_learning_topics_subject ON learning_topics(subject_id, updated_at DESC);
CREATE INDEX IF NOT EXISTS idx_materials_library ON materials(user_id, subject_id, topic_id, last_accessed_at DESC);

DROP TABLE IF EXISTS concept_relationships;
