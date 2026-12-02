-- Platform-wide Admin Analytics with dual-layer verification:
--   1. Supabase Auth user must have app_metadata.role = 'admin' (immutable by client)
--   2. Confirmed email must exist in public.admin_allowlist (manageable only via service_role / SQL editor)

-- ============================================
-- 1. Admin email allowlist (locked down via RLS)
-- ============================================
CREATE TABLE IF NOT EXISTS public.admin_allowlist (
  email TEXT PRIMARY KEY
    CHECK (email = lower(btrim(email)) AND char_length(email) BETWEEN 3 AND 320),
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

ALTER TABLE public.admin_allowlist ENABLE ROW LEVEL SECURITY;

REVOKE ALL ON TABLE public.admin_allowlist FROM PUBLIC, anon, authenticated;
GRANT ALL ON TABLE public.admin_allowlist TO service_role;

-- ============================================
-- 2. Strict admin verification helper
-- ============================================
CREATE OR REPLACE FUNCTION public.is_platform_admin()
RETURNS BOOLEAN
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_uid UUID := auth.uid();
  v_jwt_role TEXT := COALESCE(auth.jwt() -> 'app_metadata' ->> 'role', '');
  v_jwt_email TEXT := lower(btrim(COALESCE(auth.jwt() ->> 'email', '')));
  v_verified BOOLEAN := FALSE;
BEGIN
  IF v_uid IS NULL OR auth.role() <> 'authenticated' THEN
    RETURN FALSE;
  END IF;

  IF v_jwt_role <> 'admin' OR v_jwt_email = '' THEN
    RETURN FALSE;
  END IF;

  -- Re-verify against auth.users & admin_allowlist so demotion/removal takes effect immediately
  SELECT EXISTS (
    SELECT 1
    FROM auth.users u
    INNER JOIN public.admin_allowlist a
      ON lower(btrim(u.email)) = a.email
    WHERE u.id = v_uid
      AND u.deleted_at IS NULL
      AND u.email_confirmed_at IS NOT NULL
      AND lower(btrim(u.email)) = v_jwt_email
      AND COALESCE(u.raw_app_meta_data ->> 'role', '') = 'admin'
  ) INTO v_verified;

  RETURN COALESCE(v_verified, FALSE);
END;
$$;

REVOKE ALL ON FUNCTION public.is_platform_admin() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.is_platform_admin() TO authenticated;

-- ============================================
-- 3. Platform-wide analytics RPC
-- ============================================
CREATE OR REPLACE FUNCTION public.get_admin_platform_analytics(
  p_days INT DEFAULT 30,
  p_include_demo BOOLEAN DEFAULT FALSE
)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_demo_id CONSTANT UUID := '00000000-0000-4000-8000-000000000001';
  v_since TIMESTAMPTZ;
  v_series_days INT;
  v_result JSONB;
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  IF p_days IS NOT NULL AND p_days NOT IN (7, 30, 90) THEN
    RAISE EXCEPTION 'Invalid p_days: must be 7, 30, 90, or NULL' USING ERRCODE = '22023';
  END IF;

  v_since := CASE
    WHEN p_days IS NULL THEN NULL
    ELSE NOW() - make_interval(days => p_days)
  END;

  v_series_days := COALESCE(p_days, 90);

  WITH scoped_businesses AS (
    SELECT id, created_at
    FROM public.businesses
    WHERE p_include_demo OR id <> v_demo_id
  ),
  scoped_reviews AS (
    SELECT r.business_id, r.sentiment, r.sentiment_score, r.star_rating, r.created_at
    FROM public.reviews r
    INNER JOIN scoped_businesses b ON b.id = r.business_id
  ),
  period_reviews AS (
    SELECT *
    FROM scoped_reviews
    WHERE v_since IS NULL OR created_at >= v_since
  ),
  demo_stats AS (
    SELECT
      COUNT(*)::BIGINT AS total_demo_reviews,
      COUNT(*) FILTER (WHERE v_since IS NULL OR created_at >= v_since)::BIGINT AS period_demo_reviews
    FROM public.reviews
    WHERE business_id = v_demo_id
  ),
  days AS (
    SELECT generate_series(
      date_trunc('day', NOW()) - make_interval(days => v_series_days - 1),
      date_trunc('day', NOW()),
      INTERVAL '1 day'
    )::date AS day_date
  ),
  daily_reviews AS (
    SELECT date_trunc('day', created_at)::date AS day_date, COUNT(*)::BIGINT AS cnt
    FROM scoped_reviews
    WHERE created_at >= (date_trunc('day', NOW()) - make_interval(days => v_series_days - 1))
    GROUP BY 1
  ),
  daily_signups AS (
    SELECT date_trunc('day', created_at)::date AS day_date, COUNT(*)::BIGINT AS cnt
    FROM scoped_businesses
    WHERE created_at >= (date_trunc('day', NOW()) - make_interval(days => v_series_days - 1))
    GROUP BY 1
  ),
  series AS (
    SELECT
      d.day_date,
      to_char(d.day_date, 'Mon DD') AS label,
      COALESCE(dr.cnt, 0) AS reviews,
      COALESCE(ds.cnt, 0) AS signups
    FROM days d
    LEFT JOIN daily_reviews dr ON dr.day_date = d.day_date
    LEFT JOIN daily_signups ds ON ds.day_date = d.day_date
    ORDER BY d.day_date ASC
  ),
  ratings AS (
    SELECT
      gs.rating,
      COALESCE(COUNT(pr.star_rating), 0)::BIGINT AS count
    FROM generate_series(1, 5) AS gs(rating)
    LEFT JOIN period_reviews pr ON pr.star_rating = gs.rating
    GROUP BY gs.rating
    ORDER BY gs.rating ASC
  )
  SELECT jsonb_build_object(
    'totals', jsonb_build_object(
      'total_businesses', (SELECT COUNT(*)::BIGINT FROM scoped_businesses),
      'new_businesses', (
        SELECT COUNT(*)::BIGINT
        FROM scoped_businesses
        WHERE v_since IS NULL OR created_at >= v_since
      ),
      'active_businesses', (
        SELECT COUNT(DISTINCT business_id)::BIGINT
        FROM period_reviews
      ),
      'total_reviews', (SELECT COUNT(*)::BIGINT FROM scoped_reviews),
      'period_reviews', (SELECT COUNT(*)::BIGINT FROM period_reviews),
      'average_star_rating', COALESCE(
        (SELECT ROUND(AVG(star_rating)::NUMERIC, 2) FROM period_reviews),
        0
      ),
      'average_sentiment_score', COALESCE(
        (SELECT ROUND(AVG(sentiment_score)::NUMERIC, 3) FROM period_reviews),
        0
      ),
      'positive_count', COALESCE(
        (SELECT COUNT(*) FILTER (WHERE sentiment = 'positive')::BIGINT FROM period_reviews),
        0
      ),
      'neutral_count', COALESCE(
        (SELECT COUNT(*) FILTER (WHERE sentiment = 'neutral')::BIGINT FROM period_reviews),
        0
      ),
      'negative_count', COALESCE(
        (SELECT COUNT(*) FILTER (WHERE sentiment = 'negative')::BIGINT FROM period_reviews),
        0
      ),
      'demo_reviews_total', (SELECT total_demo_reviews FROM demo_stats),
      'demo_reviews_period', (SELECT period_demo_reviews FROM demo_stats),
      'rate_limit_buckets_24h', (
        SELECT COUNT(*)::BIGINT
        FROM public.rate_limit_buckets
        WHERE window_started_at >= NOW() - INTERVAL '24 hours'
      )
    ),
    'daily_series', COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'date', s.day_date,
        'label', s.label,
        'reviews', s.reviews,
        'signups', s.signups
      ) ORDER BY s.day_date ASC) FROM series s),
      '[]'::jsonb
    ),
    'rating_distribution', COALESCE(
      (SELECT jsonb_agg(jsonb_build_object(
        'rating', r.rating,
        'count', r.count
      ) ORDER BY r.rating ASC) FROM ratings r),
      '[]'::jsonb
    )
  ) INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_platform_analytics(INT, BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_platform_analytics(INT, BOOLEAN) TO authenticated;

-- ============================================
-- 4. Read-only Businesses Summary RPC (no review drill-down)
-- ============================================
CREATE OR REPLACE FUNCTION public.get_admin_businesses_summary(
  p_include_demo BOOLEAN DEFAULT FALSE
)
RETURNS TABLE (
  id UUID,
  name TEXT,
  owner_email TEXT,
  created_at TIMESTAMPTZ,
  is_demo BOOLEAN,
  has_logo BOOLEAN,
  has_custom_prompt BOOLEAN,
  review_length_seconds INT,
  total_reviews BIGINT,
  average_star_rating NUMERIC,
  positive_pct NUMERIC,
  last_review_at TIMESTAMPTZ
)
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_demo_id CONSTANT UUID := '00000000-0000-4000-8000-000000000001';
BEGIN
  IF NOT public.is_platform_admin() THEN
    RAISE EXCEPTION 'Forbidden' USING ERRCODE = '42501';
  END IF;

  RETURN QUERY
  SELECT
    b.id,
    b.name,
    b.owner_email,
    b.created_at,
    (b.id = v_demo_id) AS is_demo,
    (b.logo_url IS NOT NULL) AS has_logo,
    (b.custom_prompt IS NOT NULL AND btrim(b.custom_prompt) <> '') AS has_custom_prompt,
    b.review_length_seconds,
    COUNT(r.id)::BIGINT AS total_reviews,
    COALESCE(ROUND(AVG(r.star_rating)::NUMERIC, 2), 0) AS average_star_rating,
    CASE
      WHEN COUNT(r.id) = 0 THEN 0
      ELSE ROUND((COUNT(*) FILTER (WHERE r.sentiment = 'positive')::NUMERIC / COUNT(r.id)::NUMERIC) * 100, 1)
    END AS positive_pct,
    MAX(r.created_at) AS last_review_at
  FROM public.businesses b
  LEFT JOIN public.reviews r ON r.business_id = b.id
  WHERE p_include_demo OR b.id <> v_demo_id
  GROUP BY b.id, b.name, b.owner_email, b.created_at, b.logo_url, b.custom_prompt, b.review_length_seconds
  ORDER BY b.created_at DESC;
END;
$$;

REVOKE ALL ON FUNCTION public.get_admin_businesses_summary(BOOLEAN) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_admin_businesses_summary(BOOLEAN) TO authenticated;
