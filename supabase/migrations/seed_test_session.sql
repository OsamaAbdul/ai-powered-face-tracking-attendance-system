-- Insert a test attendance session for today
INSERT INTO public.attendance_sessions (
  session_date,
  start_time,
  end_time,
  is_active,
  course,
  latitude,
  longitude,
  radius
) VALUES (
  CURRENT_DATE,
  '08:00:00',
  '20:00:00',
  true,
  'software_development',
  8.4833, -- Example Lat
  8.5167, -- Example Lng
  0.5     -- 500m radius
);
