export interface User {
  id: string;
  email: string;
  full_name: string;
  department: string;
  is_admin: boolean;
  created_at: string;
}

export interface Attendance {
  id: string;
  user_id: string;
  department: string;
  check_in: string;
  check_out: string | null;
  date: string;
}

export interface Permission {
  id: string;
  user_id: string;
  type: string;
  start_date: string;
  end_date: string;
  status: string;
  created_at: string;
}

export interface Schedule {
  id: string;
  user_id: string;
  day_of_week: number;
  start_time: string;
  end_time: string;
}

export interface VerifyResult {
  matched: boolean;
  user_id?: string;
  face_encoding_id?: string;
  distance?: number;
  threshold?: number;
}

export interface CheckResult {
  authentication: VerifyResult;
  attendance: Attendance;
  action: 'check_in' | 'check_out';
  message: string;
}

export interface DatasetResult {
  user_id: string;
  stored_samples: number;
}

export interface NewUser {
  email: string;
  full_name: string;
  department: string;
  is_admin: boolean;
}

export interface HistoryFilters {
  year?: number;
  month?: number;
  week?: number;
}
