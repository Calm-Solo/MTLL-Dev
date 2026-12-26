CREATE TABLE IF NOT EXISTS settings (
  key text PRIMARY KEY,
  value text NOT NULL
);

INSERT INTO settings (key, value)
VALUES ('signup_cap', '100')
ON CONFLICT (key) DO NOTHING;

CREATE TABLE IF NOT EXISTS players (
  id uuid PRIMARY KEY,
  display_name text NOT NULL,
  last_score_at timestamptz,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE TABLE IF NOT EXISTS scores (
  player_id uuid NOT NULL REFERENCES players(id) ON DELETE CASCADE,
  mode text NOT NULL,
  difficulty text NOT NULL,
  columns integer NOT NULL,
  best_score integer NOT NULL,
  level integer NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (player_id, mode, difficulty, columns)
);

CREATE INDEX IF NOT EXISTS scores_board_rank_idx
  ON scores (mode, difficulty, columns, best_score DESC, updated_at ASC);
