ALTER TABLE learning_subjects
  ADD COLUMN IF NOT EXISTS normalized_name TEXT,
  ADD COLUMN IF NOT EXISTS is_smart BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS pin_order INTEGER NOT NULL DEFAULT 0;

ALTER TABLE learning_topics
  ADD COLUMN IF NOT EXISTS normalized_name TEXT;

ALTER TABLE materials
  ADD COLUMN IF NOT EXISTS is_pinned BOOLEAN NOT NULL DEFAULT FALSE,
  ADD COLUMN IF NOT EXISTS classification_confidence NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS classification_status TEXT NOT NULL DEFAULT 'unclassified',
  ADD COLUMN IF NOT EXISTS suggested_subject_name TEXT,
  ADD COLUMN IF NOT EXISTS suggested_topic_name TEXT;

UPDATE learning_subjects
SET normalized_name = lower(regexp_replace(trim(name), '[^[:alnum:]]+', ' ', 'g'))
WHERE normalized_name IS NULL;

UPDATE learning_topics
SET normalized_name = lower(regexp_replace(trim(name), '[^[:alnum:]]+', ' ', 'g'))
WHERE normalized_name IS NULL;

CREATE UNIQUE INDEX IF NOT EXISTS uq_learning_subjects_user_normalized
  ON learning_subjects(user_id, normalized_name);
CREATE UNIQUE INDEX IF NOT EXISTS uq_learning_topics_subject_normalized
  ON learning_topics(subject_id, normalized_name);
