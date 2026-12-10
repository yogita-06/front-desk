-- ============================================================================
-- HomeServe AI — PostgreSQL Constraints, Atomic Functions, RLS & App Role
-- Executed after Drizzle's 0000_initial_schema.sql
-- ============================================================================

CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "btree_gist";

-- ----------------------------------------------------------------------------
-- 1. updated_at trigger helper
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = NOW();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DO $$
DECLARE
  tbl TEXT;
BEGIN
  FOREACH tbl IN ARRAY ARRAY[
    'businesses', 'profiles', 'business_members', 'customers', 'services',
    'leads', 'business_hours', 'staff_availability', 'appointments',
    'conversations', 'messages', 'knowledge_base', 'notifications',
    'integrations', 'follow_ups', 'audit_logs'
  ]
  LOOP
    EXECUTE format('DROP TRIGGER IF EXISTS set_updated_at_%I ON public.%I', tbl, tbl);
    EXECUTE format(
      'CREATE TRIGGER set_updated_at_%I BEFORE UPDATE ON public.%I FOR EACH ROW EXECUTE FUNCTION public.set_updated_at()',
      tbl, tbl
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 2. Double-booking & Idempotency Constraints
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'no_overlapping_business_appointments'
  ) THEN
    ALTER TABLE public.appointments
      ADD CONSTRAINT no_overlapping_business_appointments
      EXCLUDE USING gist (
        business_id WITH =,
        tstzrange(start_time, end_time, '[)') WITH &&
      )
      WHERE (status IN ('pending', 'confirmed'));
  END IF;
END $$;

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_idempotency
  ON public.appointments(business_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_notifications_idempotency
  ON public.notifications(business_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

CREATE UNIQUE INDEX IF NOT EXISTS idx_follow_ups_idempotency
  ON public.follow_ups(business_id, idempotency_key)
  WHERE idempotency_key IS NOT NULL;

-- ----------------------------------------------------------------------------
-- 3. Atomic Transactional Appointment Booking Function
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.book_appointment_atomic(
  p_business_id UUID,
  p_service_id UUID,
  p_service_name TEXT,
  p_customer_name TEXT,
  p_customer_email TEXT,
  p_customer_phone TEXT,
  p_address TEXT,
  p_notes TEXT,
  p_start_time TIMESTAMPTZ,
  p_end_time TIMESTAMPTZ,
  p_confirmation_code TEXT,
  p_idempotency_key TEXT DEFAULT NULL
)
RETURNS public.appointments
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_existing public.appointments;
  v_customer_id UUID;
  v_appointment public.appointments;
BEGIN
  IF p_end_time <= p_start_time THEN
    RAISE EXCEPTION 'end_time must be after start_time';
  END IF;

  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.appointments
    WHERE business_id = p_business_id AND idempotency_key = p_idempotency_key
    LIMIT 1;
    IF FOUND THEN
      RETURN v_existing;
    END IF;
  END IF;

  -- Serialize concurrent bookings for the same business
  PERFORM id FROM public.businesses WHERE id = p_business_id FOR UPDATE;

  IF p_customer_email IS NOT NULL AND length(trim(p_customer_email)) > 0 THEN
    SELECT id INTO v_customer_id
    FROM public.customers
    WHERE business_id = p_business_id AND lower(email) = lower(trim(p_customer_email))
    LIMIT 1;
  END IF;

  IF v_customer_id IS NULL THEN
    INSERT INTO public.customers (business_id, full_name, email, phone, address)
    VALUES (
      p_business_id,
      p_customer_name,
      NULLIF(trim(p_customer_email), ''),
      NULLIF(trim(p_customer_phone), ''),
      p_address
    )
    RETURNING id INTO v_customer_id;
  END IF;

  INSERT INTO public.appointments (
    business_id, customer_id, service_id, confirmation_code,
    customer_name, customer_email, customer_phone, service_name,
    address, notes, start_time, end_time, status, idempotency_key
  )
  VALUES (
    p_business_id, v_customer_id, p_service_id, p_confirmation_code,
    p_customer_name, NULLIF(trim(p_customer_email), ''), NULLIF(trim(p_customer_phone), ''), p_service_name,
    p_address, p_notes, p_start_time, p_end_time, 'confirmed', p_idempotency_key
  )
  RETURNING * INTO v_appointment;

  RETURN v_appointment;
END;
$$;

-- ----------------------------------------------------------------------------
-- 4. Multi-Tenant RLS Helpers (PostgreSQL session-variable compatible)
-- ----------------------------------------------------------------------------
CREATE OR REPLACE FUNCTION public.current_app_user_id()
RETURNS UUID
LANGUAGE sql
STABLE
AS $$
  SELECT NULLIF(current_setting('app.current_user_id', true), '')::uuid;
$$;

CREATE OR REPLACE FUNCTION public.is_business_member(target_business_id UUID)
RETURNS BOOLEAN
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = public
AS $$
  SELECT EXISTS (
    SELECT 1
    FROM public.business_members
    WHERE business_id = target_business_id
      AND user_id = public.current_app_user_id()
  );
$$;

-- Enable RLS on tenant tables (owner/migrations bypass RLS; restricted app role enforces it when context is set)
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS tenant_or_demo_businesses ON public.businesses;
CREATE POLICY tenant_or_demo_businesses ON public.businesses
  FOR ALL
  USING (is_demo = TRUE OR public.is_business_member(id) OR current_setting('app.bypass_rls', true) = 'on')
  WITH CHECK (is_demo = TRUE OR public.is_business_member(id) OR current_setting('app.bypass_rls', true) = 'on');

DO $$
DECLARE
  t TEXT;
BEGIN
  FOREACH t IN ARRAY ARRAY[
    'leads', 'appointments', 'customers', 'conversations',
    'messages', 'knowledge_base', 'notifications', 'follow_ups'
  ]
  LOOP
    EXECUTE format('DROP POLICY IF EXISTS tenant_isolation_%I ON public.%I', t, t);
    EXECUTE format(
      'CREATE POLICY tenant_isolation_%I ON public.%I FOR ALL USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.is_demo = TRUE) OR public.is_business_member(business_id) OR current_setting(''app.bypass_rls'', true) = ''on'') WITH CHECK (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.is_demo = TRUE) OR public.is_business_member(business_id) OR current_setting(''app.bypass_rls'', true) = ''on'')',
      t, t
    );
  END LOOP;
END $$;

-- ----------------------------------------------------------------------------
-- 5. Restricted Application Database Role (Least-Privilege)
-- ----------------------------------------------------------------------------
DO $$
BEGIN
  IF NOT EXISTS (SELECT 1 FROM pg_roles WHERE rolname = 'homeserve_app') THEN
    CREATE ROLE homeserve_app NOLOGIN NOSUPERUSER NOCREATEDB NOCREATEROLE NOINHERIT;
  END IF;
  GRANT USAGE ON SCHEMA public TO homeserve_app;
  GRANT SELECT, INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO homeserve_app;
  GRANT USAGE, SELECT ON ALL SEQUENCES IN SCHEMA public TO homeserve_app;
  GRANT EXECUTE ON FUNCTION public.book_appointment_atomic(UUID, UUID, TEXT, TEXT, TEXT, TEXT, TEXT, TEXT, TIMESTAMPTZ, TIMESTAMPTZ, TEXT, TEXT) TO homeserve_app;
EXCEPTION
  WHEN insufficient_privilege THEN
    RAISE NOTICE 'Skipping role creation due to managed DB privileges.';
END $$;
