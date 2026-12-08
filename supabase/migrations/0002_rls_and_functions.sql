-- ============================================================================
-- HomeServe AI — Row-Level Security (RLS) & Transactional Functions
-- ============================================================================

-- Helper: Check if the authenticated user belongs to a given business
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
      AND user_id = auth.uid()
  );
$$;

-- Helper: Check if the authenticated user is an owner or admin of a given business
CREATE OR REPLACE FUNCTION public.is_business_admin(target_business_id UUID)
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
      AND user_id = auth.uid()
      AND role IN ('owner', 'admin')
  );
$$;

-- Auto-create profile when a new Supabase auth user signs up
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  INSERT INTO public.profiles (id, full_name, email, avatar_url)
  VALUES (
    NEW.id,
    COALESCE(NEW.raw_user_meta_data->>'full_name', split_part(NEW.email, '@', 1)),
    NEW.email,
    NEW.raw_user_meta_data->>'avatar_url'
  )
  ON CONFLICT (id) DO NOTHING;
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ----------------------------------------------------------------------------
-- Enable RLS on all tables
-- ----------------------------------------------------------------------------
ALTER TABLE public.businesses ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_members ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.customers ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.services ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.leads ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.business_hours ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.staff_availability ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.conversations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.messages ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.knowledge_base ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.notifications ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.integrations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.follow_ups ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.audit_logs ENABLE ROW LEVEL SECURITY;

-- ----------------------------------------------------------------------------
-- Profiles policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Users can view own profile"
  ON public.profiles FOR SELECT
  USING (auth.uid() = id);

CREATE POLICY "Users can update own profile"
  ON public.profiles FOR UPDATE
  USING (auth.uid() = id)
  WITH CHECK (auth.uid() = id);

-- ----------------------------------------------------------------------------
-- Businesses policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Members can view their businesses"
  ON public.businesses FOR SELECT
  USING (public.is_business_member(id));

CREATE POLICY "Public can view demo business basic info"
  ON public.businesses FOR SELECT
  USING (is_demo = TRUE);

CREATE POLICY "Admins can update their businesses"
  ON public.businesses FOR UPDATE
  USING (public.is_business_admin(id))
  WITH CHECK (public.is_business_admin(id));

-- ----------------------------------------------------------------------------
-- Business Members policies
-- ----------------------------------------------------------------------------
CREATE POLICY "Members can view team members of their business"
  ON public.business_members FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY "Admins can manage team members"
  ON public.business_members FOR ALL
  USING (public.is_business_admin(business_id))
  WITH CHECK (public.is_business_admin(business_id));

-- ----------------------------------------------------------------------------
-- Standard Business-Isolated Policies for Tenant Tables
-- ----------------------------------------------------------------------------
-- Services (public can read demo services; members can read/write own)
CREATE POLICY "Members can manage services"
  ON public.services FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Public can read demo services"
  ON public.services FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.is_demo = TRUE));

-- Business Hours
CREATE POLICY "Members can manage business hours"
  ON public.business_hours FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Public can read demo business hours"
  ON public.business_hours FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.is_demo = TRUE));

-- Staff Availability
CREATE POLICY "Members can manage staff availability"
  ON public.staff_availability FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Customers
CREATE POLICY "Members can manage customers"
  ON public.customers FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Leads
CREATE POLICY "Members can manage leads"
  ON public.leads FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Appointments
CREATE POLICY "Members can manage appointments"
  ON public.appointments FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Conversations
CREATE POLICY "Members can manage conversations"
  ON public.conversations FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Messages
CREATE POLICY "Members can manage messages"
  ON public.messages FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Knowledge Base
CREATE POLICY "Members can manage knowledge base"
  ON public.knowledge_base FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

CREATE POLICY "Public can read demo knowledge base"
  ON public.knowledge_base FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.businesses b WHERE b.id = business_id AND b.is_demo = TRUE));

-- Notifications
CREATE POLICY "Members can manage notifications"
  ON public.notifications FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Integrations (admins only for write)
CREATE POLICY "Members can view integrations"
  ON public.integrations FOR SELECT
  USING (public.is_business_member(business_id));

CREATE POLICY "Admins can manage integrations"
  ON public.integrations FOR ALL
  USING (public.is_business_admin(business_id))
  WITH CHECK (public.is_business_admin(business_id));

-- Follow-ups
CREATE POLICY "Members can manage follow_ups"
  ON public.follow_ups FOR ALL
  USING (public.is_business_member(business_id))
  WITH CHECK (public.is_business_member(business_id));

-- Audit Logs (append-only via service role or members read)
CREATE POLICY "Members can view audit logs"
  ON public.audit_logs FOR SELECT
  USING (public.is_business_member(business_id));

-- ----------------------------------------------------------------------------
-- Atomic Transactional Appointment Booking RPC
-- Prevents race conditions & double bookings at the database level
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
  -- Idempotency check
  IF p_idempotency_key IS NOT NULL THEN
    SELECT * INTO v_existing
    FROM public.appointments
    WHERE business_id = p_business_id AND idempotency_key = p_idempotency_key
    LIMIT 1;
    IF FOUND THEN
      RETURN v_existing;
    END IF;
  END IF;

  -- Lock business row to serialize concurrent booking requests for the same business
  PERFORM id FROM public.businesses WHERE id = p_business_id FOR UPDATE;

  -- Upsert or find customer
  IF p_customer_email IS NOT NULL AND length(trim(p_customer_email)) > 0 THEN
    SELECT id INTO v_customer_id
    FROM public.customers
    WHERE business_id = p_business_id AND lower(email) = lower(trim(p_customer_email))
    LIMIT 1;
  END IF;

  IF v_customer_id IS NULL THEN
    INSERT INTO public.customers (business_id, full_name, email, phone, address)
    VALUES (p_business_id, p_customer_name, NULLIF(trim(p_customer_email), ''), NULLIF(trim(p_customer_phone), ''), p_address)
    RETURNING id INTO v_customer_id;
  END IF;

  -- Insert appointment (protected by EXCLUDE USING gist constraint)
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
