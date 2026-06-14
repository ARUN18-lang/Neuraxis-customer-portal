-- Keep rate-limit table small for faster count queries

CREATE OR REPLACE FUNCTION purge_old_rate_limits()
RETURNS void
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
AS $$
  DELETE FROM submission_rate_limits
  WHERE submitted_at < now() - interval '48 hours';
$$;

-- Optional: run manually in SQL Editor weekly, or schedule via pg_cron on Pro plan
-- SELECT purge_old_rate_limits();
