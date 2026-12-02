INSERT INTO outcome_patterns (id, trigger_type, result_type, presentation_key, weight, enabled)
VALUES
  ('hacked', 'unsafe_opened', 'game_over', 'hacked', 1, TRUE),
  ('neurotic', 'safe_flagged', 'game_over', 'neurotic', 1, TRUE),
  ('acquitted', 'safe_flagged', 'game_over', 'acquitted', 1, TRUE)
ON DUPLICATE KEY UPDATE
  trigger_type = VALUES(trigger_type),
  result_type = VALUES(result_type),
  presentation_key = VALUES(presentation_key),
  weight = VALUES(weight),
  enabled = VALUES(enabled);
