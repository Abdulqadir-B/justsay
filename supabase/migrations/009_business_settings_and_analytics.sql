-- Phase 2: Business profile settings, storage bucket for logos,
-- and server-side review analytics / pagination support.

-- ============================================
-- 1. Extend public.businesses with settings
-- ============================================
ALTER TABLE public.businesses
  ADD COLUMN IF NOT EXISTS logo_url TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS custom_prompt TEXT DEFAULT NULL,
  ADD COLUMN IF NOT EXISTS review_length_seconds INT NOT NULL DEFAULT 15;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'businesses_logo_url_check'
      AND conrelid = 'public.businesses'::regclass
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_logo_url_check
      CHECK (
        logo_url IS NULL
        OR (char_length(logo_url) <= 500 AND logo_url ~ '^https?://')
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'businesses_custom_prompt_length'
      AND conrelid = 'public.businesses'::regclass
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_custom_prompt_length
      CHECK (
        custom_prompt IS NULL
        OR char_length(btrim(custom_prompt)) BETWEEN 1 AND 200
      ) NOT VALID;
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint
    WHERE conname = 'businesses_review_length_allowed'
      AND conrelid = 'public.businesses'::regclass
  ) THEN
    ALTER TABLE public.businesses
      ADD CONSTRAINT businesses_review_length_allowed
      CHECK (review_length_seconds IN (10, 15, 20, 30)) NOT VALID;
  END IF;
END
$$;

-- ============================================
-- 2. Owner UPDATE policy on public.businesses
-- ============================================
DROP POLICY IF EXISTS "Authenticated users can update their own business" ON public.businesses;

CREATE POLICY "Authenticated users can update their own business"
  ON public.businesses
  FOR UPDATE
  TO authenticated
  USING (owner_email = (SELECT auth.jwt() ->> 'email'))
  WITH CHECK (owner_email = (SELECT auth.jwt() ->> 'email'));

-- ============================================
-- 3. Update public_businesses view & anon grants
-- ============================================
CREATE OR REPLACE VIEW public.public_businesses
WITH (security_invoker = true)
AS
SELECT id, name, logo_url, custom_prompt, review_length_seconds
FROM public.businesses;

REVOKE SELECT ON public.businesses FROM anon;
GRANT SELECT (id, name, logo_url, custom_prompt, review_length_seconds) ON public.businesses TO anon;
GRANT SELECT ON public.public_businesses TO anon, authenticated;

-- ============================================
-- 4. Composite index for paginated & date-ranged review queries
-- ============================================
CREATE INDEX IF NOT EXISTS idx_reviews_business_created_at
  ON public.reviews (business_id, created_at DESC);

-- ============================================
-- 5. Server-side analytics RPCs (SECURITY INVOKER respects RLS)
-- ============================================
CREATE OR REPLACE FUNCTION public.get_business_review_stats(
  p_business_id UUID,
  p_since TIMESTAMPTZ DEFAULT NULL
)
RETURNS TABLE (
  total_reviews BIGINT,
  average_star_rating NUMERIC,
  average_sentiment_score NUMERIC,
  positive_count BIGINT,
  neutral_count BIGINT,
  negative_count BIGINT,
  weekly_count BIGINT,
  daily_counts JSONB
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  WITH scoped AS (
    SELECT sentiment, sentiment_score, star_rating, created_at
    FROM public.reviews
    WHERE business_id = p_business_id
      AND (p_since IS NULL OR created_at >= p_since)
  ),
  days AS (
    SELECT generate_series(
      date_trunc('day', NOW()) - INTERVAL '6 days',
      date_trunc('day', NOW()),
      INTERVAL '1 day'
    )::date AS day_date
  ),
  day_agg AS (
    SELECT
      d.day_date,
      to_char(d.day_date, 'Dy') AS day_label,
      COUNT(r.created_at) AS review_count
    FROM days d
    LEFT JOIN public.reviews r
      ON r.business_id = p_business_id
      AND r.created_at >= d.day_date
      AND r.created_at < d.day_date + INTERVAL '1 day'
    GROUP BY d.day_date
    ORDER BY d.day_date
  )
  SELECT
    COUNT(*)::BIGINT AS total_reviews,
    COALESCE(ROUND(AVG(star_rating)::NUMERIC, 2), 0) AS average_star_rating,
    COALESCE(ROUND(AVG(sentiment_score)::NUMERIC, 4), 0) AS average_sentiment_score,
    COUNT(*) FILTER (WHERE sentiment = 'positive')::BIGINT AS positive_count,
    COUNT(*) FILTER (WHERE sentiment = 'neutral')::BIGINT AS neutral_count,
    COUNT(*) FILTER (WHERE sentiment = 'negative')::BIGINT AS negative_count,
    (
      SELECT COUNT(*)::BIGINT
      FROM public.reviews
      WHERE business_id = p_business_id
        AND created_at >= date_trunc('day', NOW()) - INTERVAL '6 days'
    ) AS weekly_count,
    COALESCE(
      (
        SELECT jsonb_agg(
          jsonb_build_object('day', day_label, 'reviews', review_count)
          ORDER BY day_date
        )
        FROM day_agg
      ),
      '[]'::jsonb
    ) AS daily_counts
  FROM scoped;
$$;

CREATE OR REPLACE FUNCTION public.get_business_top_keywords(
  p_business_id UUID,
  p_since TIMESTAMPTZ DEFAULT NULL,
  p_limit INT DEFAULT 8
)
RETURNS TABLE (
  keyword TEXT,
  count BIGINT
)
LANGUAGE sql
STABLE
SECURITY INVOKER
SET search_path = public
AS $$
  SELECT
    lower(btrim(kw)) AS keyword,
    COUNT(*)::BIGINT AS count
  FROM public.reviews r,
       LATERAL unnest(r.keywords) AS kw
  WHERE r.business_id = p_business_id
    AND (p_since IS NULL OR r.created_at >= p_since)
    AND char_length(btrim(kw)) > 0
  GROUP BY lower(btrim(kw))
  ORDER BY count DESC, keyword ASC
  LIMIT GREATEST(1, LEAST(COALESCE(p_limit, 8), 25));
$$;

GRANT EXECUTE ON FUNCTION public.get_business_review_stats(UUID, TIMESTAMPTZ) TO authenticated;
GRANT EXECUTE ON FUNCTION public.get_business_top_keywords(UUID, TIMESTAMPTZ, INT) TO authenticated;

-- ============================================
-- 6. Storage bucket & RLS policies for optional business logos
-- ============================================
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
  'business-logos',
  'business-logos',
  true,
  1048576,
  ARRAY['image/png', 'image/jpeg', 'image/webp']
)
ON CONFLICT (id) DO UPDATE SET
  public = EXCLUDED.public,
  file_size_limit = EXCLUDED.file_size_limit,
  allowed_mime_types = EXCLUDED.allowed_mime_types;

DROP POLICY IF EXISTS "Public can view business logos" ON storage.objects;
CREATE POLICY "Public can view business logos"
  ON storage.objects
  FOR SELECT
  TO anon, authenticated
  USING (bucket_id = 'business-logos');

DROP POLICY IF EXISTS "Owners can upload their business logo" ON storage.objects;
CREATE POLICY "Owners can upload their business logo"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.businesses
      WHERE owner_email = (SELECT auth.jwt() ->> 'email')
    )
  );

DROP POLICY IF EXISTS "Owners can update their business logo" ON storage.objects;
CREATE POLICY "Owners can update their business logo"
  ON storage.objects
  FOR UPDATE
  TO authenticated
  USING (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.businesses
      WHERE owner_email = (SELECT auth.jwt() ->> 'email')
    )
  )
  WITH CHECK (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.businesses
      WHERE owner_email = (SELECT auth.jwt() ->> 'email')
    )
  );

DROP POLICY IF EXISTS "Owners can delete their business logo" ON storage.objects;
CREATE POLICY "Owners can delete their business logo"
  ON storage.objects
  FOR DELETE
  TO authenticated
  USING (
    bucket_id = 'business-logos'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.businesses
      WHERE owner_email = (SELECT auth.jwt() ->> 'email')
    )
  );
