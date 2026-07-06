export type Role = 'admin' | 'teacher' | 'librarian' | 'accountant' | 'student';

export interface User {
  id: string;
  full_name: string;
  username: string;
  role: Role;
  email: string;
  phone: string;
  status: 'active' | 'inactive';
  created_at: string;
  password?: string;
}

export interface ClassRoom {
  id: string;
  class_name: string; // e.g. JSS 1, SS 1A
  section: string; // e.g. Junior, Senior
  class_teacher_id: string; // User ID of Teacher
  session_year: string; // e.g. 2024/2025
  created_at: string;
  sort_order?: number;
}

export interface Subject {
  id: string;
  subject_name: string;
  subject_code: string;
  class_id: string; // ClassRoom ID
  section?: string; // Senior Secondary, Junior Secondary, Primary, Nursery, Pre-Nursery
  is_compulsory?: boolean;
}

export interface SubjectTeacher {
  id: string;
  teacher_id: string; // User ID of Teacher
  subject_id: string; // Subject ID
  class_id: string; // ClassRoom ID
  session_year: string;
  term: string; // 'First Term' | 'Second Term' | 'Third Term'
}

export interface Student {
  id: string;
  user_id: string; // User ID
  admission_number: string; // e.g. SCH/2024/0001
  class_id: string; // ClassRoom ID
  date_of_birth: string;
  gender: 'Male' | 'Female';
  state_of_origin: string;
  lga: string;
  address: string;
  guardian_name: string;
  guardian_phone: string;
  guardian_relationship: string;
  year_admitted: string;
  photo?: string;
  status: 'active' | 'inactive';
}

export interface Teacher {
  id: string;
  user_id: string; // User ID
  staff_id: string; // e.g. TCH/2024/001
  designation: string; // e.g. Subject Teacher, Head of Department
  qualification: string;
  date_employed: string;
  phone: string;
  address: string;
  photo?: string;
}

// Grading Scales System
export interface GradingScale {
  id: string;
  scale_name: string; // e.g. "Standard Secondary Scale"
  scale_type: 'academic' | 'behaviour' | 'skills';
  description: string;
  created_by: string; // User ID
  created_at: string;
}

export interface AcademicGradeBand {
  id: string;
  scale_id: string;
  min_score: number;
  max_score: number;
  letter_grade: string; // e.g. A1, B2, C6, F9
  grade_remark: string; // e.g. Excellent, Very Good, Credit, Fail
  grade_point: number;
  sort_order: number;
}

export interface BehaviourRatingOption {
  id: string;
  scale_id: string;
  rating_label: string; // e.g. Excellent, Very Good, Good, Fair, Poor
  rating_value: number; // e.g. 5, 4, 3, 2, 1
  sort_order: number;
}

export interface BehaviourTrait {
  id: string;
  scale_id: string;
  trait_name: string; // e.g. Punctuality, Neatness, Honesty
  sort_order: number;
}

export interface SkillsRatingOption {
  id: string;
  scale_id: string;
  rating_label: string;
  rating_value: number;
  sort_order: number;
}

export interface SkillsTrait {
  id: string;
  scale_id: string;
  trait_name: string; // e.g. Handwriting, Music, Sports
  sort_order: number;
}

export interface ClassGradingAssignment {
  id: string;
  class_id: string;
  academic_scale_id: string;
  behaviour_scale_id: string;
  skills_scale_id: string;
  session_year: string;
  term: string;
}

export interface CAStructure {
  id: string;
  class_id: string;
  session_year: string;
  term: string;
  ca_label: string; // e.g. CA 1, CA 2, Exam
  max_score: number; // e.g. 10, 20, 70 (Total should equal 100)
  sort_order: number;
}

// Academics Data
export interface Attendance {
  id: string;
  student_id: string; // Student ID (not User ID)
  class_id: string;
  date: string; // YYYY-MM-DD
  status: 'present' | 'absent' | 'late' | 'excused';
  term: string;
  session_year: string;
}

export interface Score {
  id: string;
  student_id: string;
  subject_id: string;
  class_id: string;
  teacher_id: string; // User ID
  term: string;
  session_year: string;
  created_at: string;
}

export interface ScoreEntry {
  id: string;
  score_id: string;
  ca_structure_id: string;
  score_value: number;
}

export interface BehaviourGrade {
  id: string;
  student_id: string;
  class_id: string;
  class_teacher_id: string; // User ID
  term: string;
  session_year: string;
}

export interface BehaviourGradeEntry {
  id: string;
  behaviour_grade_id: string;
  trait_id: string;
  rating_option_id: string;
}

export interface SkillsGrade {
  id: string;
  student_id: string;
  class_id: string;
  class_teacher_id: string;
  term: string;
  session_year: string;
}

export interface SkillsGradeEntry {
  id: string;
  skills_grade_id: string;
  trait_id: string;
  rating_option_id: string;
}

// Results Data
export interface Result {
  id: string;
  student_id: string;
  class_id: string;
  term: string;
  session_year: string;
  total_score: number;
  average: number;
  position: number;
  class_teacher_remark: string;
  principal_remark: string;
  next_term_begins: string; // DD/MM/YYYY
  date_generated: string;
  is_published: boolean;
}

// Financial Data
export interface FinanceFee {
  id: string;
  fee_name: string; // e.g. Tuition Fee, Development Levy
  amount: number; // in Naira (₦)
  class_id: string;
  term: string;
  session_year: string;
  due_date: string;
  description: string;
  created_at: string;
}

export interface FinancePayment {
  id: string;
  student_id: string;
  fee_id: string;
  amount_paid: number;
  payment_date: string;
  payment_method: 'cash' | 'bank_transfer' | 'pos' | 'paystack';
  receipt_number: string; // e.g. RCT/2024/1ST/00001
  recorded_by: string; // User ID
  balance: number;
  status: 'full' | 'partial' | 'pending';
  created_at: string;
}

export interface FinanceExpense {
  id: string;
  expense_title: string;
  amount: number;
  category: string; // e.g. Repairs, Stationery, Salaries, Fuel
  payment_date: string;
  description: string;
  recorded_by: string; // User ID
  created_at: string;
}

// Library Data
export interface LibraryBook {
  id: string;
  title: string;
  author: string;
  isbn: string;
  publisher: string;
  year_published: string;
  category: string;
  quantity: number;
  available_quantity: number;
  shelf_location: string;
  added_by: string; // User ID
  created_at: string;
}

export interface LibraryBorrowing {
  id: string;
  book_id: string;
  borrower_id: string; // User ID of Borrower (Student or Teacher)
  borrower_type: 'student' | 'teacher' | 'staff';
  borrow_date: string;
  due_date: string;
  return_date?: string;
  fine_per_day: number; // default ₦50
  total_fine: number;
  status: 'borrowed' | 'returned' | 'overdue';
  issued_by: string; // User ID
}

// Communication & Settings
export interface AppNotification {
  id: string;
  from_user?: string; // User ID
  to_user?: string; // User ID or 'all' or 'class_XXX'
  message: string;
  is_read?: boolean;
  created_at: string;
  type?: string;
  read?: boolean;
  title?: string;
  user_id?: string;
}

export interface SessionConfig {
  id: string;
  session_year: string; // e.g. "2024/2025"
  current_term: string;
  is_active: boolean;
}

export interface SchoolSettings {
  school_name: string;
  school_address: string;
  school_motto: string;
  school_logo?: string;
  principal_name: string;
  phone: string;
  email: string;
  state: string;
  lga: string;
  school_type: 'Primary' | 'Secondary' | 'Combined';
  library_fine_per_day: number;
  student_id_prefix?: string; // e.g. "SCH"
  student_id_format?: 'PREFIX/YEAR/SEQ' | 'PREFIX/SEQ' | 'YEAR/SEQ'; // format choice
  student_id_padding?: number;
  teacher_id_prefix?: string;
  teacher_id_padding?: number;
  accountant_id_prefix?: string;
  accountant_id_padding?: number;
  librarian_id_prefix?: string;
  librarian_id_padding?: number;
  principal_signature?: string;
  school_stamp?: string;
  date_format?: string;
  time_format?: string;
  currency_symbol?: string;
  school_open_time?: string;
  late_threshold_time?: string;
  min_attendance_promote?: number;
  school_sections?: string[];
  bursary_categories?: string[];
  login_title?: string;
  login_heading?: string;
  login_description?: string;
  login_side_header?: string;
  login_side_description?: string;
  color_primary?: string;
  color_secondary?: string;
  color_gradient_start?: string;
  color_gradient_end?: string;
  term_configured?: boolean;
  default_onboarding_password?: string;
  paystack_public_key?: string;
  paystack_secret_key?: string;
  paystack_enabled?: boolean;
  academic_sessions?: AcademicSession[];
  academic_terms?: AcademicTerm[];
}

export interface AcademicSession {
  id: string;
  session_year: string;
  is_active: boolean;
}

export interface AcademicTerm {
  id: string;
  term_name: string;
  is_active: boolean;
}

export interface BehaviourLog {
  id: string;
  student_id: string;
  class_id: string;
  term: string;
  session_year: string;
  behavior_type: 'positive' | 'negative';
  category: string;
  comment: string;
  logged_by: string;
  created_at: string;
}

export interface ChatAttachment {
  name: string;
  type: string; // 'image' | 'pdf' | 'docx' | 'xlsx' | 'pptx' | 'zip'
  size?: string;
  url: string; // Simulated base64 or attachment data URL
}

export interface ChatMessage {
  id: string;
  sender_id: string;
  sender_name: string;
  sender_role: string;
  recipient_id: string; // individual user_id or 'all_admins' etc.
  recipient_name: string;
  message: string;
  attachments?: ChatAttachment[];
  is_read: boolean;
  created_at: string;
}

export interface PromotionHistory {
  id: string;
  student_id: string;
  student_name: string;
  old_class_id: string;
  new_class_id: string; // 'Graduated' or classroom id
  old_class_name: string;
  new_class_name: string;
  session_year: string;
  promotion_date: string;
  promotion_method: 'automatic' | 'manual';
  action_by: string; // Name of Admin
  reason: string;
}

export interface TimetableTemplate {
  id: string;
  template_name: string; // e.g. "Regular Week", "Friday Schedule"
  days: string[]; // e.g. ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"]
}

export interface TimetablePeriod {
  id: string;
  day: string; // "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday"
  period_number: number; // 1, 2, 3...
  period_time: string; // e.g. "08:10–08:50"
  period_type: 'period' | 'assembly' | 'break' | 'lunch' | 'closing' | 'custom';
  custom_label?: string; // e.g. "Jumu'ah Break"
}

export interface TimetableEntry {
  id: string;
  class_id: string;
  day: string;
  period_id: string; // References TimetablePeriod
  subject_id: string; // Subject ID
  teacher_id?: string; // Teacher User ID (optional)
  room?: string; // Room (optional)
  session_year?: string;
  term?: string;
}

export interface ExamTimetableEntry {
  id: string;
  session_year: string;
  term: string;
  exam_date: string; // YYYY-MM-DD
  start_time: string; // HH:MM
  end_time: string; // HH:MM
  subject_id: string;
  class_id: string;
  venue: string;
  supervisor_id?: string; // Teacher User ID
  duration_minutes: number;
  instructions?: string;
}

export interface AcademicCalendarEvent {
  id: string;
  title: string;
  event_type: 'term_start' | 'term_end' | 'mid_term_break' | 'holiday' | 'exam_period' | 'result_publication' | 'promotion_date' | 'graduation_date' | 'event';
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  session_year: string;
  term: string;
  description?: string;
}

export interface PersonalCalendarEvent {
  id: string;
  user_id: string;
  title: string;
  start_date: string; // YYYY-MM-DD
  end_date: string; // YYYY-MM-DD
  description?: string;
  created_at: string;
}

export interface AuditLog {
  id: string;
  user_id: string;
  username: string;
  user_role: string;
  action: string;
  module: string; // e.g. "Promotion", "Timetable", "Settings"
  details: string;
  timestamp: string;
}

export interface Scholarship {
  id: string;
  name: string;
  fee_category: string; // references bursary_categories, or "All"
  discount_percentage: number; // e.g., 50 for 50%
  description: string;
  created_at: string;
}

export interface StudentScholarship {
  id: string;
  student_id: string; // Student ID
  scholarship_id: string; // Scholarship ID
  session_year: string;
  term: string;
  status: 'active' | 'inactive';
  assigned_at: string;
}



