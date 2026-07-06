import {
  User,
  ClassRoom,
  Subject,
  SubjectTeacher,
  Student,
  Teacher,
  GradingScale,
  AcademicGradeBand,
  BehaviourRatingOption,
  BehaviourTrait,
  SkillsRatingOption,
  SkillsTrait,
  ClassGradingAssignment,
  CAStructure,
  SessionConfig,
  SchoolSettings,
  FinanceFee,
  FinancePayment,
  FinanceExpense,
  LibraryBook,
  LibraryBorrowing,
  AppNotification
} from '../types';

export const INITIAL_SETTINGS: SchoolSettings = {
  school_name: "Government College, Lagos",
  school_address: "12, Kingsway Road, Ikoyi, Lagos State, Nigeria",
  school_motto: "Knowledge, Discipline and Excellence",
  school_logo: "",
  principal_name: "Dr. Alabi Olanrewaju",
  phone: "+234 803 123 4567",
  email: "info@gclagos.edu.ng",
  state: "Lagos State",
  lga: "Eti-Osa",
  school_type: "Secondary",
  library_fine_per_day: 50,
  student_id_prefix: "SCH",
  student_id_padding: 4,
  teacher_id_prefix: "TCH",
  teacher_id_padding: 3,
  accountant_id_prefix: "ACC",
  accountant_id_padding: 3,
  librarian_id_prefix: "LIB",
  librarian_id_padding: 3,
  principal_signature: "",
  school_stamp: "",
  date_format: "DD/MM/YYYY",
  time_format: "12-hour",
  currency_symbol: "₦",
  school_open_time: "08:00",
  late_threshold_time: "08:30",
  min_attendance_promote: 75,
  school_sections: ['Early Years', 'Nursery', 'Primary', 'Junior Secondary', 'Senior Secondary'],
  bursary_categories: ['Tuition Fee', 'Development Levy', 'Laboratory Fee', 'Examination Fee', 'Sports Levy', 'Hostel Fee', 'Transport Bus'],
  login_title: "GC Lagos",
  login_heading: "Nigerian School Management System",
  login_description: "A high-fidelity academic portal for primary and secondary schools. Design dynamic continuous assessment formulas, generate positioned rankings, accept tuition ledgers, and manage student borrowing schedules.",
  login_side_header: "System Standard",
  login_side_description: "Multi-Role Isolation: Admin, Academic Teacher, Bursar & Accountant, Librarian, and Student profiles.",
  color_primary: "#059669",
  color_secondary: "#0d9488",
  color_gradient_start: "#064e3b",
  color_gradient_end: "#022c22",
  term_configured: false,
  default_onboarding_password: "password",
  paystack_public_key: "pk_test_d6934c9c1b48b11eb1ef23fbb54f3b7b80db268c",
  paystack_secret_key: "sk_test_d6934c9c1b48b11eb1ef23fbb54f3b7b80db268c",
  paystack_enabled: true,
  academic_sessions: [
    { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
    { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
  ],
  academic_terms: [
    { id: "term_1", term_name: "Third Term", is_active: false },
    { id: "term_2", term_name: "First Term", is_active: true },
    { id: "term_3", term_name: "Second Term", is_active: false }
  ]
};

export const INITIAL_SESSIONS: SessionConfig[] = [
  { id: "sess_1", session_year: "2024/2025", current_term: "First Term", is_active: true }
];

export const INITIAL_USERS: User[] = [
  { id: "usr_admin", full_name: "Alhaji Ibrahim Danladi (Admin)", username: "admin", role: "admin", email: "admin@gclagos.edu.ng", phone: "+2348011112222", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_teacher1", full_name: "Mrs. Chioma Adeleke", username: "teacher", role: "teacher", email: "adeleke.c@gclagos.edu.ng", phone: "+2348022223333", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_teacher2", full_name: "Mr. Babatunde Yusuf", username: "teacher2", role: "teacher", email: "yusuf.b@gclagos.edu.ng", phone: "+2348022224444", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_librarian", full_name: "Mrs. Amina Yusuf (Librarian)", username: "librarian", role: "librarian", email: "library@gclagos.edu.ng", phone: "+2348033334444", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_accountant", full_name: "Mr. Chukwuma Obi (Accountant)", username: "accountant", role: "accountant", email: "bursar@gclagos.edu.ng", phone: "+2348044445555", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_student1", full_name: "Emeka Obi", username: "student", role: "student", email: "emeka.obi@student.ng", phone: "+2348055556666", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_student2", full_name: "Aisha Bello", username: "student2", role: "student", email: "aisha.bello@student.ng", phone: "+2348055557777", status: "active", created_at: "2024-09-01T08:00:00Z" },
  { id: "usr_student3", full_name: "Tunde Folawiyo", username: "student3", role: "student", email: "tunde.folawiyo@student.ng", phone: "+2348055558888", status: "active", created_at: "2024-09-01T08:00:00Z" }
];

export const INITIAL_TEACHERS: Teacher[] = [
  { id: "tch_1", user_id: "usr_teacher1", staff_id: "TCH/2024/001", designation: "Class Teacher JSS 1A", qualification: "B.Ed. English, M.Ed. Educational Management", date_employed: "2018-05-15", phone: "+2348022223333", address: "5, Adeniran Ogunsanya St, Surulere, Lagos" },
  { id: "tch_2", user_id: "usr_teacher2", staff_id: "TCH/2024/002", designation: "Subject Teacher", qualification: "B.Sc. Mathematics & Statistics", date_employed: "2020-02-10", phone: "+2348022224444", address: "12, Herbert Macaulay Way, Yaba, Lagos" }
];

export const INITIAL_CLASSES: ClassRoom[] = [
  { id: "cls_jss1a", class_name: "JSS 1A", section: "Junior", class_teacher_id: "usr_teacher1", session_year: "2024/2025", created_at: "2024-09-01T09:00:00Z", sort_order: 1 },
  { id: "cls_jss2a", class_name: "JSS 2A", section: "Junior", class_teacher_id: "usr_teacher1", session_year: "2024/2025", created_at: "2024-09-01T09:00:00Z", sort_order: 2 },
  { id: "cls_ss1a", class_name: "SS 1A", section: "Senior", class_teacher_id: "usr_teacher2", session_year: "2024/2025", created_at: "2024-09-01T09:00:00Z", sort_order: 3 },
  { id: "cls_ss1b", class_name: "SS 1B", section: "Senior", class_teacher_id: "usr_teacher2", session_year: "2024/2025", created_at: "2024-09-01T09:00:00Z", sort_order: 3 }
];

export const INITIAL_STUDENTS: Student[] = [
  { id: "std_1", user_id: "usr_student1", admission_number: "SCH/2024/0001", class_id: "cls_jss1a", date_of_birth: "2012-04-12", gender: "Male", state_of_origin: "Anambra State", lga: "Idemili North", address: "14, Fadeyi Street, Mushin, Lagos", guardian_name: "Mr. Augustine Obi", guardian_phone: "+2348012345678", guardian_relationship: "Father", year_admitted: "2024", status: "active" },
  { id: "std_2", user_id: "usr_student2", admission_number: "SCH/2024/0002", class_id: "cls_jss1a", date_of_birth: "2012-08-22", gender: "Female", state_of_origin: "Kano State", lga: "Fagge", address: "2B, Gbagada Phase II, Lagos", guardian_name: "Alhaji Bello Musa", guardian_phone: "+2348098765432", guardian_relationship: "Father", year_admitted: "2024", status: "active" },
  { id: "std_3", user_id: "usr_student3", admission_number: "SCH/2024/0003", class_id: "cls_ss1a", date_of_birth: "2010-01-15", gender: "Male", state_of_origin: "Lagos State", lga: "Lagos Island", address: "20, Admiralty Way, Lekki, Lagos", guardian_name: "Chief Femi Folawiyo", guardian_phone: "+2348123456789", guardian_relationship: "Father", year_admitted: "2024", status: "active" }
];

export const INITIAL_SUBJECTS: Subject[] = [
  // JSS 1A
  { id: "sbj_eng_jss1a", subject_name: "English Studies", subject_code: "ENG101", class_id: "cls_jss1a" },
  { id: "sbj_math_jss1a", subject_name: "Mathematics", subject_code: "MTH101", class_id: "cls_jss1a" },
  { id: "sbj_basic_sci_jss1a", subject_name: "Basic Science", subject_code: "SCI101", class_id: "cls_jss1a" },
  { id: "sbj_civic_jss1a", subject_name: "Civic Education", subject_code: "CIV101", class_id: "cls_jss1a" },
  // SS 1A
  { id: "sbj_eng_ss1a", subject_name: "English Language", subject_code: "ENG401", class_id: "cls_ss1a" },
  { id: "sbj_math_ss1a", subject_name: "General Mathematics", subject_code: "MTH401", class_id: "cls_ss1a" },
  { id: "sbj_phy_ss1a", subject_name: "Physics", subject_code: "PHY401", class_id: "cls_ss1a" }
];

export const INITIAL_SUBJECT_TEACHERS: SubjectTeacher[] = [
  { id: "st_1", teacher_id: "usr_teacher1", subject_id: "sbj_eng_jss1a", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term" },
  { id: "st_2", teacher_id: "usr_teacher2", subject_id: "sbj_math_jss1a", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term" },
  { id: "st_3", teacher_id: "usr_teacher1", subject_id: "sbj_basic_sci_jss1a", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term" },
  { id: "st_4", teacher_id: "usr_teacher2", subject_id: "sbj_civic_jss1a", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term" },
  // SS 1A
  { id: "st_5", teacher_id: "usr_teacher1", subject_id: "sbj_eng_ss1a", class_id: "cls_ss1a", session_year: "2024/2025", term: "First Term" },
  { id: "st_6", teacher_id: "usr_teacher2", subject_id: "sbj_math_ss1a", class_id: "cls_ss1a", session_year: "2024/2025", term: "First Term" },
  { id: "st_7", teacher_id: "usr_teacher2", subject_id: "sbj_phy_ss1a", class_id: "cls_ss1a", session_year: "2024/2025", term: "First Term" }
];

// Scales
export const INITIAL_GRADING_SCALES: GradingScale[] = [
  { id: "scl_acad_sec", scale_name: "Standard Secondary Scale", scale_type: "academic", description: "Standard West African/Nigerian Secondary School Grading Scale (A1 to F9)", created_by: "usr_admin", created_at: "2024-09-01T08:30:00Z" },
  { id: "scl_behav_std", scale_name: "Standard Behaviour Scale", scale_type: "behaviour", description: "5-Point Behaviour rating option for primary and secondary students", created_by: "usr_admin", created_at: "2024-09-01T08:30:00Z" },
  { id: "scl_skills_std", scale_name: "Standard Psychomotor Skills Scale", scale_type: "skills", description: "5-Point Skills rating option for student psychomotor/physical activities", created_by: "usr_admin", created_at: "2024-09-01T08:30:00Z" }
];

export const INITIAL_ACADEMIC_BANDS: AcademicGradeBand[] = [
  { id: "band_1", scale_id: "scl_acad_sec", min_score: 70, max_score: 100, letter_grade: "A1", grade_remark: "Excellent", grade_point: 4.0, sort_order: 1 },
  { id: "band_2", scale_id: "scl_acad_sec", min_score: 65, max_score: 69, letter_grade: "B2", grade_remark: "Very Good", grade_point: 3.5, sort_order: 2 },
  { id: "band_3", scale_id: "scl_acad_sec", min_score: 60, max_score: 64, letter_grade: "B3", grade_remark: "Good", grade_point: 3.0, sort_order: 3 },
  { id: "band_4", scale_id: "scl_acad_sec", min_score: 55, max_score: 59, letter_grade: "C4", grade_remark: "Credit", grade_point: 2.5, sort_order: 4 },
  { id: "band_5", scale_id: "scl_acad_sec", min_score: 50, max_score: 54, letter_grade: "C5", grade_remark: "Credit", grade_point: 2.0, sort_order: 5 },
  { id: "band_6", scale_id: "scl_acad_sec", min_score: 45, max_score: 49, letter_grade: "C6", grade_remark: "Credit", grade_point: 1.5, sort_order: 6 },
  { id: "band_7", scale_id: "scl_acad_sec", min_score: 40, max_score: 44, letter_grade: "D7", grade_remark: "Pass", grade_point: 1.0, sort_order: 7 },
  { id: "band_8", scale_id: "scl_acad_sec", min_score: 35, max_score: 39, letter_grade: "E8", grade_remark: "Pass", grade_point: 0.5, sort_order: 8 },
  { id: "band_9", scale_id: "scl_acad_sec", min_score: 0, max_score: 34, letter_grade: "F9", grade_remark: "Fail", grade_point: 0.0, sort_order: 9 }
];

export const INITIAL_BEHAVIOUR_RATINGS: BehaviourRatingOption[] = [
  { id: "br_5", scale_id: "scl_behav_std", rating_label: "Excellent", rating_value: 5, sort_order: 1 },
  { id: "br_4", scale_id: "scl_behav_std", rating_label: "Very Good", rating_value: 4, sort_order: 2 },
  { id: "br_3", scale_id: "scl_behav_std", rating_label: "Good", rating_value: 3, sort_order: 3 },
  { id: "br_2", scale_id: "scl_behav_std", rating_label: "Fair", rating_value: 2, sort_order: 4 },
  { id: "br_1", scale_id: "scl_behav_std", rating_label: "Poor", rating_value: 1, sort_order: 5 }
];

export const INITIAL_BEHAVIOUR_TRAITS: BehaviourTrait[] = [
  { id: "bt_punctual", scale_id: "scl_behav_std", trait_name: "Punctuality", sort_order: 1 },
  { id: "bt_neatness", scale_id: "scl_behav_std", trait_name: "Neatness & Decency", sort_order: 2 },
  { id: "bt_honesty", scale_id: "scl_behav_std", trait_name: "Honesty", sort_order: 3 },
  { id: "bt_leadership", scale_id: "scl_behav_std", trait_name: "Leadership Qualities", sort_order: 4 },
  { id: "bt_cooperate", scale_id: "scl_behav_std", trait_name: "Cooperation with others", sort_order: 5 },
  { id: "bt_respect", scale_id: "scl_behav_std", trait_name: "Respect to Authority", sort_order: 6 }
];

export const INITIAL_SKILLS_RATINGS: SkillsRatingOption[] = [
  { id: "sr_5", scale_id: "scl_skills_std", rating_label: "Excellent", rating_value: 5, sort_order: 1 },
  { id: "sr_4", scale_id: "scl_skills_std", rating_label: "Very Good", rating_value: 4, sort_order: 2 },
  { id: "sr_3", scale_id: "scl_skills_std", rating_label: "Good", rating_value: 3, sort_order: 3 },
  { id: "sr_2", scale_id: "scl_skills_std", rating_label: "Fair", rating_value: 2, sort_order: 4 },
  { id: "sr_1", scale_id: "scl_skills_std", rating_label: "Poor", rating_value: 1, sort_order: 5 }
];

export const INITIAL_SKILLS_TRAITS: SkillsTrait[] = [
  { id: "st_writing", scale_id: "scl_skills_std", trait_name: "Handwriting", sort_order: 1 },
  { id: "st_drawing", scale_id: "scl_skills_std", trait_name: "Drawing & Painting", sort_order: 2 },
  { id: "st_sports", scale_id: "scl_skills_std", trait_name: "Sports & Games", sort_order: 3 },
  { id: "st_music", scale_id: "scl_skills_std", trait_name: "Music / Singing", sort_order: 4 },
  { id: "st_ict", scale_id: "scl_skills_std", trait_name: "ICT Skills", sort_order: 5 },
  { id: "st_english", scale_id: "scl_skills_std", trait_name: "Spoken English", sort_order: 6 }
];

export const INITIAL_GRADING_ASSIGNMENTS: ClassGradingAssignment[] = [
  { id: "asg_jss1a", class_id: "cls_jss1a", academic_scale_id: "scl_acad_sec", behaviour_scale_id: "scl_behav_std", skills_scale_id: "scl_skills_std", session_year: "2024/2025", term: "First Term" },
  { id: "asg_jss2a", class_id: "cls_jss2a", academic_scale_id: "scl_acad_sec", behaviour_scale_id: "scl_behav_std", skills_scale_id: "scl_skills_std", session_year: "2024/2025", term: "First Term" },
  { id: "asg_ss1a", class_id: "cls_ss1a", academic_scale_id: "scl_acad_sec", behaviour_scale_id: "scl_behav_std", skills_scale_id: "scl_skills_std", session_year: "2024/2025", term: "First Term" },
  { id: "asg_ss1b", class_id: "cls_ss1b", academic_scale_id: "scl_acad_sec", behaviour_scale_id: "scl_behav_std", skills_scale_id: "scl_skills_std", session_year: "2024/2025", term: "First Term" }
];

export const INITIAL_CA_STRUCTURES: CAStructure[] = [
  { id: "ca_1", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term", ca_label: "First CA Test", max_score: 10, sort_order: 1 },
  { id: "ca_2", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term", ca_label: "Second CA Test", max_score: 10, sort_order: 2 },
  { id: "ca_3", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term", ca_label: "Third CA Test", max_score: 10, sort_order: 3 },
  { id: "ca_exam", class_id: "cls_jss1a", session_year: "2024/2025", term: "First Term", ca_label: "Examination", max_score: 70, sort_order: 4 },

  { id: "ca_ss1", class_id: "cls_ss1a", session_year: "2024/2025", term: "First Term", ca_label: "CA Test 1", max_score: 15, sort_order: 1 },
  { id: "ca_ss2", class_id: "cls_ss1a", session_year: "2024/2025", term: "First Term", ca_label: "CA Test 2", max_score: 15, sort_order: 2 },
  { id: "ca_ssexam", class_id: "cls_ss1a", session_year: "2024/2025", term: "First Term", ca_label: "Examination", max_score: 70, sort_order: 3 }
];

// Finance Seed Data
export const INITIAL_FEES: FinanceFee[] = [
  { id: "fee_tuition_jss", fee_name: "Tuition Fee (JSS)", amount: 45000, class_id: "cls_jss1a", term: "First Term", session_year: "2024/2025", due_date: "2024-10-15", description: "Termly school fee for JSS students", created_at: "2024-09-02T10:00:00Z" },
  { id: "fee_dev_jss", fee_name: "Development Levy", amount: 15000, class_id: "cls_jss1a", term: "First Term", session_year: "2024/2025", due_date: "2024-10-15", description: "Infrastructure maintenance levy", created_at: "2024-09-02T10:00:00Z" },
  { id: "fee_tuition_ss", fee_name: "Tuition Fee (SSS)", amount: 55000, class_id: "cls_ss1a", term: "First Term", session_year: "2024/2025", due_date: "2024-10-15", description: "Termly school fee for SSS students", created_at: "2024-09-02T10:00:00Z" }
];

export const INITIAL_PAYMENTS: FinancePayment[] = [
  { id: "pmt_1", student_id: "std_1", fee_id: "fee_tuition_jss", amount_paid: 45000, payment_date: "2024-09-10", payment_method: "bank_transfer", receipt_number: "RCT/2024/1ST/00001", recorded_by: "usr_accountant", balance: 0, status: "full", created_at: "2024-09-10T11:00:00Z" },
  { id: "pmt_2", student_id: "std_1", fee_id: "fee_dev_jss", amount_paid: 5000, payment_date: "2024-09-10", payment_method: "cash", receipt_number: "RCT/2024/1ST/00002", recorded_by: "usr_accountant", balance: 10000, status: "partial", created_at: "2024-09-10T11:15:00Z" },
  { id: "pmt_3", student_id: "std_2", fee_id: "fee_tuition_jss", amount_paid: 45000, payment_date: "2024-09-12", payment_method: "pos", receipt_number: "RCT/2024/1ST/00003", recorded_by: "usr_accountant", balance: 0, status: "full", created_at: "2024-09-12T14:30:00Z" }
];

export const INITIAL_EXPENSES: FinanceExpense[] = [
  { id: "exp_1", expense_title: "Purchased Stationery & Whiteboard Markers", amount: 12500, category: "Stationery", payment_date: "2024-09-15", description: "Supplies for secondary teachers staffroom", recorded_by: "usr_accountant", created_at: "2024-09-15T09:30:00Z" },
  { id: "exp_2", expense_title: "Generator Diesel Purchase", amount: 85000, category: "Fuel", payment_date: "2024-09-18", description: "100 Litres of diesel for main generator", recorded_by: "usr_accountant", created_at: "2024-09-18T12:00:00Z" }
];

// Library Seed Data
export const INITIAL_BOOKS: LibraryBook[] = [
  { id: "bk_1", title: "New General Mathematics for JSS 1", author: "M.F. Macrae et al", isbn: "9781234567890", publisher: "Pearson Longman", year_published: "2018", category: "Mathematics", quantity: 15, available_quantity: 13, shelf_location: "Math Shelf A3", added_by: "usr_librarian", created_at: "2024-09-02T12:00:00Z" },
  { id: "bk_2", title: "Comprehensive English Language for SSS", author: "C.O. Olatunbosun", isbn: "9780987654321", publisher: "A. Johnson Publishers", year_published: "2020", category: "English Studies", quantity: 10, available_quantity: 9, shelf_location: "English Shelf B1", added_by: "usr_librarian", created_at: "2024-09-02T12:05:00Z" },
  { id: "bk_3", title: "Integrated Science for Junior Secondary", author: "N.A. Benson", isbn: "9781112223334", publisher: "Evans Brothers", year_published: "2019", category: "Basic Science", quantity: 8, available_quantity: 8, shelf_location: "Science Shelf C2", added_by: "usr_librarian", created_at: "2024-09-02T12:10:00Z" }
];

export const INITIAL_BORROWINGS: LibraryBorrowing[] = [
  { id: "bor_1", book_id: "bk_1", borrower_id: "usr_student1", borrower_type: "student", borrow_date: "2024-09-15", due_date: "2024-09-22", status: "returned", return_date: "2024-09-20", fine_per_day: 50, total_fine: 0, issued_by: "usr_librarian" },
  { id: "bor_2", book_id: "bk_1", borrower_id: "usr_student2", borrower_type: "student", borrow_date: "2024-09-18", due_date: "2024-09-25", status: "borrowed", fine_per_day: 50, total_fine: 0, issued_by: "usr_librarian" },
  { id: "bor_3", book_id: "bk_2", borrower_id: "usr_teacher1", borrower_type: "teacher", borrow_date: "2024-09-10", due_date: "2024-09-24", status: "overdue", fine_per_day: 50, total_fine: 0, issued_by: "usr_librarian" }
];

export const INITIAL_NOTIFICATIONS: AppNotification[] = [
  { id: "not_1", from_user: "usr_admin", to_user: "all", message: "Welcome to the 2024/2025 academic session! Please ensure all fee payments are made promptly.", is_read: false, created_at: "2024-09-05T08:00:00Z" },
  { id: "not_2", from_user: "usr_admin", to_user: "usr_teacher1", message: "Please compile and upload your continuous assessments for JSS 1A by the end of next week.", is_read: false, created_at: "2024-09-12T10:00:00Z" }
];
