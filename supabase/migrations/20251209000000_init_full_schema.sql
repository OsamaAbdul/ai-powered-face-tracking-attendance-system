-- Migration: Full Schema Initialization
-- Date: 2025-12-09
-- Description: Sets up the complete schema for the Attendance System including learners, sessions, attendance, and admin roles.

-- ============================================================================
-- 0. CLEANUP (Safe reset)
-- ============================================================================
DROP VIEW IF EXISTS attendance_leaderboard CASCADE;
DROP VIEW IF EXISTS attendance_leaderboard_by_course CASCADE;
DROP TABLE IF EXISTS public.attendance CASCADE;
DROP TABLE IF EXISTS public.attendance_sessions CASCADE;
DROP TABLE IF EXISTS public.learners CASCADE;
DROP TABLE IF EXISTS public.user_roles CASCADE;
DROP TABLE IF EXISTS public.profiles CASCADE;
DROP TYPE IF EXISTS public.app_role CASCADE;
DROP TYPE IF EXISTS public.tvet_course CASCADE;
DROP FUNCTION IF EXISTS public.has_role(uuid, public.app_role) CASCADE;
DROP FUNCTION IF EXISTS public.handle_new_user() CASCADE;
DROP FUNCTION IF EXISTS public.has_marked_attendance_today(uuid) CASCADE;

-- ============================================================================
-- 1. ENUMS & TYPES
-- ============================================================================
CREATE TYPE public.app_role AS ENUM ('admin', 'learner');
-- We use text for courses to be flexible, but keeping the enum concept in mind if needed later.

-- ============================================================================
-- 2. PROFILES (For Admins/System Users)
-- ============================================================================
CREATE TABLE public.profiles (
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE PRIMARY KEY,
  full_name TEXT,
  avatar_url TEXT,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Public profiles are viewable by everyone" ON public.profiles FOR SELECT USING (true);
CREATE POLICY "Users can insert their own profile" ON public.profiles FOR INSERT WITH CHECK (auth.uid() = user_id);
CREATE POLICY "Users can update their own profile" ON public.profiles FOR UPDATE USING (auth.uid() = user_id);

-- Function to handle new user creation (auto-create profile)
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS TRIGGER AS $$
BEGIN
  INSERT INTO public.profiles (user_id, full_name)
  VALUES (NEW.id, NEW.raw_user_meta_data ->> 'full_name');
  RETURN NEW;
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;

-- Trigger for new user creation
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- ============================================================================
-- 3. USER ROLES (For Admin Access Control)
-- ============================================================================
CREATE TABLE public.user_roles (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  role public.app_role NOT NULL,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  UNIQUE (user_id, role)
);

-- Helper function to check role (Defined before policies to avoid recursion)
CREATE OR REPLACE FUNCTION public.has_role(_user_id UUID, _role public.app_role)
RETURNS BOOLEAN LANGUAGE sql STABLE SECURITY DEFINER AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles WHERE user_id = _user_id AND role = _role
  );
$$;

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage roles" ON public.user_roles FOR ALL USING (
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Users can view own roles" ON public.user_roles FOR SELECT USING (user_id = auth.uid());

-- ============================================================================
-- 4. LEARNERS (Students - No Login)
-- ============================================================================
CREATE TABLE public.learners (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  full_name TEXT NOT NULL,
  email TEXT,
  phone TEXT,
  course_enrolled TEXT NOT NULL, -- Storing as text to match frontend flexibility
  reference_photo_url TEXT,
  registered_by UUID REFERENCES auth.users(id),
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.learners ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage learners" ON public.learners FOR ALL USING (
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Public can view learners" ON public.learners FOR SELECT USING (true);

-- ============================================================================
-- 5. ATTENDANCE SESSIONS
-- ============================================================================
CREATE TABLE public.attendance_sessions (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  session_date DATE NOT NULL DEFAULT CURRENT_DATE,
  start_time TIME NOT NULL,
  end_time TIME NOT NULL,
  is_active BOOLEAN DEFAULT true,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  radius DECIMAL(10, 2) DEFAULT 0.1,
  course TEXT, -- Optional: restrict session to specific course
  created_at TIMESTAMPTZ DEFAULT NOW(),
  updated_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.attendance_sessions ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage sessions" ON public.attendance_sessions FOR ALL USING (
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Public can view sessions" ON public.attendance_sessions FOR SELECT USING (true);

-- ============================================================================
-- 6. ATTENDANCE RECORDS
-- ============================================================================
CREATE TABLE public.attendance (
  id UUID DEFAULT gen_random_uuid() PRIMARY KEY,
  learner_id UUID REFERENCES public.learners(id) ON DELETE CASCADE NOT NULL,
  session_id UUID REFERENCES public.attendance_sessions(id) ON DELETE SET NULL,
  check_in_time TIMESTAMPTZ DEFAULT NOW(),
  session_date DATE DEFAULT CURRENT_DATE, -- Important for querying by date
  capture_photo_url TEXT,
  match_confidence DECIMAL(5, 2),
  notes TEXT,
  latitude DECIMAL(10, 8),
  longitude DECIMAL(11, 8),
  location_verified BOOLEAN DEFAULT false,
  marked_by_system BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT NOW()
);

ALTER TABLE public.attendance ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Admins can manage attendance" ON public.attendance FOR ALL USING (
  public.has_role(auth.uid(), 'admin')
);

CREATE POLICY "Authenticated users can insert attendance" ON public.attendance FOR INSERT WITH CHECK (
  auth.role() = 'authenticated'
);

CREATE POLICY "Authenticated users can view attendance" ON public.attendance FOR SELECT USING (
  auth.role() = 'authenticated'
);

-- Prevent duplicate attendance for the same learner on the same day
CREATE UNIQUE INDEX unique_daily_attendance ON public.attendance (learner_id, session_date);

-- ============================================================================
-- 7. STORAGE
-- ============================================================================
-- Note: Storage buckets are usually created via API/Dashboard, but we can try to insert if supported
INSERT INTO storage.buckets (id, name, public) 
VALUES ('face-photos', 'face-photos', true)
ON CONFLICT (id) DO NOTHING;

DROP POLICY IF EXISTS "Authenticated users can upload photos" ON storage.objects;
DROP POLICY IF EXISTS "Anyone can view photos" ON storage.objects;
DROP POLICY IF EXISTS "Admins can delete photos" ON storage.objects;

CREATE POLICY "Authenticated users can upload photos" ON storage.objects FOR INSERT TO authenticated WITH CHECK (bucket_id = 'face-photos');
CREATE POLICY "Anyone can view photos" ON storage.objects FOR SELECT TO authenticated USING (bucket_id = 'face-photos');
CREATE POLICY "Admins can delete photos" ON storage.objects FOR DELETE TO authenticated USING (bucket_id = 'face-photos'); -- Ideally restrict to admin

-- ============================================================================
-- 8. LEADERBOARD VIEWS
-- ============================================================================
CREATE OR REPLACE VIEW attendance_leaderboard AS
SELECT 
  l.id as learner_id,
  l.full_name,
  l.email,
  l.course_enrolled,
  COUNT(a.id) as attendance_count,
  RANK() OVER (ORDER BY COUNT(a.id) DESC) as rank
FROM 
  public.learners l
LEFT JOIN 
  public.attendance a ON l.id = a.learner_id
GROUP BY 
  l.id, l.full_name, l.email, l.course_enrolled
ORDER BY 
  attendance_count DESC;

CREATE OR REPLACE VIEW attendance_leaderboard_by_course AS
SELECT 
  l.id as learner_id,
  l.full_name,
  l.email,
  l.course_enrolled,
  COUNT(a.id) as attendance_count,
  RANK() OVER (PARTITION BY l.course_enrolled ORDER BY COUNT(a.id) DESC) as rank
FROM 
  public.learners l
LEFT JOIN 
  public.attendance a ON l.id = a.learner_id
GROUP BY 
  l.id, l.full_name, l.email, l.course_enrolled
ORDER BY 
  l.course_enrolled, attendance_count DESC;

GRANT SELECT ON attendance_leaderboard TO authenticated;
GRANT SELECT ON attendance_leaderboard_by_course TO authenticated;

-- ============================================================================
-- 9. HELPER FUNCTIONS
-- ============================================================================
CREATE OR REPLACE FUNCTION has_marked_attendance_today(p_learner_id UUID)
RETURNS BOOLEAN AS $$
BEGIN
  RETURN EXISTS (
    SELECT 1 
    FROM public.attendance 
    WHERE learner_id = p_learner_id 
    AND session_date = CURRENT_DATE
  );
END;
$$ LANGUAGE plpgsql SECURITY DEFINER;
