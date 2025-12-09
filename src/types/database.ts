export type TvetCourse = 
  | 'software_development'
  | 'data_analysis'
  | 'graphic_design'
  | 'no_code_development';

export type AppRole = 'admin' | 'learner';

export interface Learner {
  id: string;
  full_name: string;
  email: string | null;
  phone: string | null;
  course_enrolled: TvetCourse;
  reference_photo_url: string | null;
  registered_at: string;
  registered_by: string | null;
  is_active: boolean;
  created_at: string;
  updated_at: string;
}

export interface Attendance {
  id: string;
  learner_id: string;
  check_in_time: string;
  capture_photo_url: string | null;
  match_confidence: number | null;
  marked_by_system: boolean;
  session_date: string;
  notes: string | null;
  created_at: string;
}

export interface AttendanceWithLearner extends Attendance {
  learner?: Learner;
}

export interface UserRole {
  id: string;
  user_id: string;
  role: AppRole;
  created_at: string;
}

export interface Profile {
  id: string;
  user_id: string;
  full_name: string | null;
  avatar_url: string | null;
  created_at: string;
  updated_at: string;
}

export const COURSE_LABELS: Record<TvetCourse, string> = {
  software_development: 'Software Development',
  data_analysis: 'Data Analysis',
  graphic_design: 'Graphic Design',
  no_code_development: 'No-Code Development',
};

export const COURSE_OPTIONS: { value: TvetCourse; label: string }[] = [
  { value: 'software_development', label: 'Software Development' },
  { value: 'data_analysis', label: 'Data Analysis' },
  { value: 'graphic_design', label: 'Graphic Design' },
  { value: 'no_code_development', label: 'No-Code Development' },
];
