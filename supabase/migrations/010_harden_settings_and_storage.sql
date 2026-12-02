-- Hardening for Phase 2:
-- 1. Enforce strict logo path & URL prefix so each business stores at most 1 logo file.
-- 2. Rate-limit settings updates (PostgreSQL trigger) and logo uploads (RPC).

-- ============================================
-- 1. Tighten businesses.logo_url constraint
-- ============================================
ALTER TABLE public.businesses
  DROP CONSTRAINT IF EXISTS businesses_logo_url_check;

ALTER TABLE public.businesses
  ADD CONSTRAINT businesses_logo_url_check
  CHECK (
    logo_url IS NULL
    OR (
      char_length(logo_url) <= 500
      AND logo_url ~ '^https://[a-z0-9.-]+/storage/v1/object/public/business-logos/[0-9a-f-]+/logo\.(webp|png|jpg)(\?v=[0-9]+)?$'
    )
  ) NOT VALID;

-- ============================================
-- 2. Restrict Storage paths to <business_id>/logo.(webp|png|jpg)
-- ============================================
DROP POLICY IF EXISTS "Owners can upload their business logo" ON storage.objects;
CREATE POLICY "Owners can upload their business logo"
  ON storage.objects
  FOR INSERT
  TO authenticated
  WITH CHECK (
    bucket_id = 'business-logos'
    AND name ~ '^[0-9a-f-]+/logo\.(webp|png|jpg)$'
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
    AND name ~ '^[0-9a-f-]+/logo\.(webp|png|jpg)$'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.businesses
      WHERE owner_email = (SELECT auth.jwt() ->> 'email')
    )
  )
  WITH CHECK (
    bucket_id = 'business-logos'
    AND name ~ '^[0-9a-f-]+/logo\.(webp|png|jpg)$'
    AND (storage.foldername(name))[1] IN (
      SELECT id::text FROM public.businesses
      WHERE owner_email = (SELECT auth.jwt() ->> 'email')
    )
  );

-- ============================================
-- 3. Rate-limit RPCs for settings & logo uploads
-- ============================================
CREATE OR REPLACE FUNCTION public.consume_business_settings_limit()
RETURNS TABLE (allowed BOOLEAN, retry_after_seconds INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN QUERY SELECT FALSE, 600;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT * FROM public.consume_rate_limit(
    'business-settings:user:' || auth.uid()::TEXT,
    15,
    600
  );
END;
$$;

CREATE OR REPLACE FUNCTION public.consume_logo_upload_limit()
RETURNS TABLE (allowed BOOLEAN, retry_after_seconds INT)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  IF auth.uid() IS NULL THEN
    RETURN QUERY SELECT FALSE, 3600;
    RETURN;
  END IF;

  RETURN QUERY
  SELECT * FROM public.consume_rate_limit(
    'business-logo:user:' || auth.uid()::TEXT,
    5,
    3600
  );
END;
$$;

REVOKE ALL ON FUNCTION public.consume_business_settings_limit() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_business_settings_limit() TO authenticated;

REVOKE ALL ON FUNCTION public.consume_logo_upload_limit() FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.consume_logo_upload_limit() TO authenticated;

-- ============================================
-- 4. Server-side trigger to enforce settings rate limit on UPDATE
-- ============================================
CREATE OR REPLACE FUNCTION public.enforce_business_settings_rate_limit()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  rl RECORD;
BEGIN
  IF auth.role() = 'authenticated' THEN
    SELECT * INTO rl FROM public.consume_business_settings_limit();
    IF NOT rl.allowed THEN
      RAISE EXCEPTION 'Too many settings updates. Please try again in % seconds.', rl.retry_after_seconds
        USING ERRCODE = 'P0001';
    END IF;
  END IF;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trg_businesses_settings_rate_limit ON public.businesses;
CREATE TRIGGER trg_businesses_settings_rate_limit
  BEFORE UPDATE ON public.businesses
  FOR EACH ROW
  EXECUTE FUNCTION public.enforce_business_settings_rate_limit();
