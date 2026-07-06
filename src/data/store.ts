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
  AppNotification,
  Attendance,
  Score,
  ScoreEntry,
  BehaviourGrade,
  BehaviourGradeEntry,
  SkillsGrade,
  SkillsGradeEntry,
  Result,
  Role,
  BehaviourLog,
  ChatMessage,
  ChatAttachment,
  PromotionHistory,
  TimetableTemplate,
  TimetablePeriod,
  TimetableEntry,
  ExamTimetableEntry,
  AcademicCalendarEvent,
  PersonalCalendarEvent,
  AuditLog,
  Scholarship,
  StudentScholarship
} from '../types';

import {
  INITIAL_SETTINGS,
  INITIAL_SESSIONS,
  INITIAL_USERS,
  INITIAL_TEACHERS,
  INITIAL_CLASSES,
  INITIAL_STUDENTS,
  INITIAL_SUBJECTS,
  INITIAL_SUBJECT_TEACHERS,
  INITIAL_GRADING_SCALES,
  INITIAL_ACADEMIC_BANDS,
  INITIAL_BEHAVIOUR_RATINGS,
  INITIAL_BEHAVIOUR_TRAITS,
  INITIAL_SKILLS_RATINGS,
  INITIAL_SKILLS_TRAITS,
  INITIAL_GRADING_ASSIGNMENTS,
  INITIAL_CA_STRUCTURES,
  INITIAL_FEES,
  INITIAL_PAYMENTS,
  INITIAL_EXPENSES,
  INITIAL_BOOKS,
  INITIAL_BORROWINGS,
  INITIAL_NOTIFICATIONS
} from './seedData';

export interface AppState {
  settings: SchoolSettings;
  sessions: SessionConfig[];
  users: User[];
  teachers: Teacher[];
  classes: ClassRoom[];
  students: Student[];
  subjects: Subject[];
  subjectTeachers: SubjectTeacher[];
  gradingScales: GradingScale[];
  academicBands: AcademicGradeBand[];
  behaviourRatings: BehaviourRatingOption[];
  behaviourTraits: BehaviourTrait[];
  skillsRatings: SkillsRatingOption[];
  skillsTraits: SkillsTrait[];
  viewedSessionYear?: string;
  viewedTerm?: string;
  gradingAssignments: ClassGradingAssignment[];
  caStructures: CAStructure[];
  attendance: Attendance[];
  scores: Score[];
  scoreEntries: ScoreEntry[];
  behaviourGrades: BehaviourGrade[];
  behaviourGradeEntries: BehaviourGradeEntry[];
  skillsGrades: SkillsGrade[];
  skillsGradeEntries: SkillsGradeEntry[];
  results: Result[];
  fees: FinanceFee[];
  payments: FinancePayment[];
  expenses: FinanceExpense[];
  books: LibraryBook[];
  borrowings: LibraryBorrowing[];
  notifications: AppNotification[];
  behaviourLogs: BehaviourLog[];
  chatMessages?: ChatMessage[];
  promotionHistory: PromotionHistory[];
  timetableTemplates: TimetableTemplate[];
  timetablePeriods: TimetablePeriod[];
  timetableEntries: TimetableEntry[];
  examTimetableEntries: ExamTimetableEntry[];
  academicCalendar: AcademicCalendarEvent[];
  personalCalendar: PersonalCalendarEvent[];
  auditLogs: AuditLog[];
  scholarships: Scholarship[];
  studentScholarships: StudentScholarship[];
  generated_broadsheets?: string[];
  admission_applications?: any[];
  currentUser: User | null;
}

const STORAGE_KEY = 'school_management_system_state';

export function generateDefaultPeriods(): TimetablePeriod[] {
  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const basePeriods = [
    { period_number: 1, period_time: '08:10 - 08:50', period_type: 'period' },
    { period_number: 2, period_time: '08:50 - 09:30', period_type: 'period' },
    { period_number: 3, period_time: '09:30 - 09:45', period_type: 'break', custom_label: 'Short Break' },
    { period_number: 4, period_time: '09:45 - 10:25', period_type: 'period' },
    { period_number: 5, period_time: '10:25 - 11:05', period_type: 'period' },
    { period_number: 6, period_time: '11:05 - 11:45', period_type: 'period' },
    { period_number: 7, period_time: '11:45 - 12:25', period_type: 'lunch', custom_label: 'Lunch Break' },
    { period_number: 8, period_time: '12:25 - 01:05', period_type: 'period' },
    { period_number: 9, period_time: '01:05 - 01:45', period_type: 'period' },
    { period_number: 10, period_time: '01:45 - 02:00', period_type: 'closing' }
  ];

  const result: TimetablePeriod[] = [];
  for (const day of days) {
    for (const p of basePeriods) {
      result.push({
        id: `p-${day.toLowerCase().substring(0, 3)}-${p.period_number}`,
        day,
        period_number: p.period_number,
        period_time: p.period_time,
        period_type: p.period_type as any,
        custom_label: p.custom_label
      });
    }
  }
  return result;
}

export function loadState(): AppState {
  try {
    const data = localStorage.getItem(STORAGE_KEY);
    if (data) {
      const parsed = JSON.parse(data);
      // Ensure we have a currentUser (default admin if none)
      if (!parsed.currentUser) {
        parsed.currentUser = parsed.users.find((u: User) => u.username === 'admin') || parsed.users[0];
      }
      if (!parsed.behaviourLogs) {
        parsed.behaviourLogs = [];
      }
      if (!parsed.chatMessages) {
        parsed.chatMessages = [];
      }
      if (!parsed.settings.school_sections) {
        parsed.settings.school_sections = ['Early Years', 'Nursery', 'Primary', 'Junior Secondary', 'Senior Secondary'];
      }
      if (!parsed.settings.bursary_categories) {
        parsed.settings.bursary_categories = ['Tuition Fee', 'Development Levy', 'Laboratory Fee', 'Examination Fee', 'Sports Levy', 'Hostel Fee', 'Transport Bus'];
      }
      if (!parsed.settings.academic_sessions) {
        parsed.settings.academic_sessions = [
          { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
          { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
        ];
      }
      if (!parsed.settings.academic_terms) {
        parsed.settings.academic_terms = [
          { id: "term_1", term_name: "Third Term", is_active: false },
          { id: "term_2", term_name: "First Term", is_active: true },
          { id: "term_3", term_name: "Second Term", is_active: false }
        ];
      }
      const activeSess = parsed.sessions?.find((s: any) => s.is_active);
      if (!parsed.viewedSessionYear && activeSess) {
        parsed.viewedSessionYear = activeSess.session_year;
      }
      if (!parsed.viewedTerm && activeSess) {
        parsed.viewedTerm = activeSess.current_term;
      }
      if (!parsed.promotionHistory) parsed.promotionHistory = [];
      if (!parsed.timetableTemplates) parsed.timetableTemplates = [];
      if (!parsed.timetablePeriods || parsed.timetablePeriods.length <= 10) {
        parsed.timetablePeriods = generateDefaultPeriods();
      }
      if (!parsed.timetableEntries) parsed.timetableEntries = [];
      if (!parsed.examTimetableEntries) parsed.examTimetableEntries = [];
      if (!parsed.academicCalendar) parsed.academicCalendar = [];
      if (!parsed.personalCalendar) parsed.personalCalendar = [];
      if (!parsed.auditLogs) parsed.auditLogs = [];
      if (!parsed.scholarships) parsed.scholarships = [];
      if (!parsed.studentScholarships) parsed.studentScholarships = [];
      if (!parsed.generated_broadsheets) parsed.generated_broadsheets = [];
      if (!parsed.admission_applications) parsed.admission_applications = [];
      return parsed;
    }
  } catch (e) {
    console.error("Failed to load local state", e);
  }

  // Fallback to seed data
  const defaultState: AppState = {
    settings: INITIAL_SETTINGS,
    sessions: INITIAL_SESSIONS,
    users: INITIAL_USERS,
    teachers: INITIAL_TEACHERS,
    classes: INITIAL_CLASSES,
    students: INITIAL_STUDENTS,
    subjects: INITIAL_SUBJECTS,
    subjectTeachers: INITIAL_SUBJECT_TEACHERS,
    gradingScales: INITIAL_GRADING_SCALES,
    academicBands: INITIAL_ACADEMIC_BANDS,
    behaviourRatings: INITIAL_BEHAVIOUR_RATINGS,
    behaviourTraits: INITIAL_BEHAVIOUR_TRAITS,
    skillsRatings: INITIAL_SKILLS_RATINGS,
    skillsTraits: INITIAL_SKILLS_TRAITS,
    gradingAssignments: INITIAL_GRADING_ASSIGNMENTS,
    caStructures: INITIAL_CA_STRUCTURES,
    attendance: [],
    scores: [],
    scoreEntries: [],
    behaviourGrades: [],
    behaviourGradeEntries: [],
    skillsGrades: [],
    skillsGradeEntries: [],
    results: [],
    fees: INITIAL_FEES,
    payments: INITIAL_PAYMENTS,
    expenses: INITIAL_EXPENSES,
    books: INITIAL_BOOKS,
    borrowings: INITIAL_BORROWINGS,
    notifications: INITIAL_NOTIFICATIONS,
    behaviourLogs: [],
    chatMessages: [],
    promotionHistory: [],
    admission_applications: [],
    timetableTemplates: [
      { id: 't1', template_name: 'Regular Week', days: ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'] },
      { id: 't2', template_name: 'Friday Schedule', days: ['Friday'] }
    ],
    timetablePeriods: generateDefaultPeriods(),
    timetableEntries: [],
    examTimetableEntries: [],
    academicCalendar: [
      { id: 'e1', title: 'First Term Begins', event_type: 'term_start', start_date: '2026-09-14', end_date: '2026-09-14', session_year: '2026/2027', term: 'First Term', description: 'Resumption of academic activities' },
      { id: 'e2', title: 'Mid-Term Break', event_type: 'mid_term_break', start_date: '2026-10-29', end_date: '2026-10-30', session_year: '2026/2027', term: 'First Term', description: 'Mid-term break for first term' },
      { id: 'e3', title: 'First Term Exams', event_type: 'exam_period', start_date: '2026-12-07', end_date: '2026-12-11', session_year: '2026/2027', term: 'First Term', description: 'End of term assessments' }
    ],
    personalCalendar: [],
    auditLogs: [],
    scholarships: [],
    studentScholarships: [],
    generated_broadsheets: [],
    currentUser: INITIAL_USERS.find(u => u.username === 'admin') || null
  };

  saveState(defaultState);
  return defaultState;
}

export function saveState(state: AppState) {
  try {
    localStorage.setItem(STORAGE_KEY, JSON.stringify(state));
  } catch (e) {
    console.error("Failed to save local state", e);
  }
}

// Formatters and helper functions
export function getOrdinalSuffix(num: number): string {
  if (num <= 0) return num.toString();
  const j = num % 10;
  const k = num % 100;
  if (j === 1 && k !== 11) {
    return num + "st";
  }
  if (j === 2 && k !== 12) {
    return num + "nd";
  }
  if (j === 3 && k !== 13) {
    return num + "rd";
  }
  return num + "th";
}

export function formatNaira(amount: number): string {
  const symbol = (window as any).__currency_symbol || "₦";
  return symbol + amount.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 });
}

export function formatDateNigerian(dateStr: string): string {
  if (!dateStr) return '';
  const date = new Date(dateStr);
  if (isNaN(date.getTime())) return dateStr;
  const day = String(date.getDate()).padStart(2, '0');
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const year = date.getFullYear();
  return `${day}/${month}/${year}`;
}

export function amountInWords(amount: number): string {
  const ones = ["", "One", "Two", "Three", "Four", "Five", "Six", "Seven", "Eight", "Nine", "Ten", "Eleven", "Twelve", "Thirteen", "Fourteen", "Fifteen", "Sixteen", "Seventeen", "Eighteen", "Nineteen"];
  const tens = ["", "", "Twenty", "Thirty", "Forty", "Fifty", "Sixty", "Seventy", "Eighty", "Ninety"];

  function convertLessThanThousand(num: number): string {
    if (num === 0) return "";
    let res = "";
    if (num >= 100) {
      res += ones[Math.floor(num / 100)] + " Hundred";
      num %= 100;
      if (num > 0) res += " and ";
    }
    if (num >= 20) {
      res += tens[Math.floor(num / 10)];
      num %= 10;
      if (num > 0) res += "-" + ones[num];
    } else if (num > 0) {
      res += ones[num];
    }
    return res;
  }

  if (amount === 0) return "Zero Naira Only";

  const wholeNaira = Math.floor(amount);
  const kobo = Math.round((amount - wholeNaira) * 100);

  let word = "";

  if (wholeNaira > 0) {
    let temp = wholeNaira;
    const million = Math.floor(temp / 1000000);
    temp %= 1000000;
    const thousand = Math.floor(temp / 1000);
    temp %= 1000;

    if (million > 0) {
      word += convertLessThanThousand(million) + " Million ";
    }
    if (thousand > 0) {
      word += convertLessThanThousand(thousand) + " Thousand ";
    }
    if (temp > 0) {
      if (wholeNaira > 1000 && temp < 100) word += "and ";
      word += convertLessThanThousand(temp);
    }
    word += " Naira";
  }

  if (kobo > 0) {
    if (wholeNaira > 0) word += " and ";
    word += convertLessThanThousand(kobo) + " Kobo";
  }

  return word + " Only";
}

// Business Logic: Grade band resolver
export function getGradeForScore(score: number, scaleId: string, bands: AcademicGradeBand[]): { letter_grade: string; grade_remark: string; grade_point: number } {
  const relevantBands = bands.filter(b => b.scale_id === scaleId);
  const found = relevantBands.find(b => score >= b.min_score && score <= b.max_score);
  if (found) {
    return {
      letter_grade: found.letter_grade,
      grade_remark: found.grade_remark,
      grade_point: found.grade_point
    };
  }
  return {
    letter_grade: "F9",
    grade_remark: "Fail",
    grade_point: 0
  };
}

// Generate Results algorithm for a class
export function generateClassResults(
  classId: string,
  term: string,
  sessionYear: string,
  state: AppState
): AppState {
  const { students, subjects, scores, scoreEntries, caStructures, gradingAssignments, academicBands } = state;

  // 1. Get grading scale assigned
  const assignment = gradingAssignments.find(a => a.class_id === classId && a.term === term && a.session_year === sessionYear);
  if (!assignment) {
    throw new Error("No grading scale assigned to this class for the current term.");
  }

  const academicScaleId = assignment.academic_scale_id;

  // 2. Filter students in this class
  const classStudents = students.filter(s => s.class_id === classId && s.status === 'active');
  const classSubjects = subjects.filter(sb => sb.class_id === classId);
  const classCaStructures = caStructures.filter(ca => ca.class_id === classId && ca.term === term && ca.session_year === sessionYear);

  if (classStudents.length === 0) {
    throw new Error("No students found in this class.");
  }
  if (classSubjects.length === 0) {
    throw new Error("No subjects added to this class.");
  }

  // 3. For each student, compute total score and average across all subjects
  const studentResults: Array<{ studentId: string; totalScore: number; average: number }> = [];

  classStudents.forEach(student => {
    let totalScore = 0;
    let subjectCount = 0;

    classSubjects.forEach(subject => {
      // Find the score record
      const scoreRecord = scores.find(
        sc => sc.student_id === student.id &&
              sc.subject_id === subject.id &&
              sc.class_id === classId &&
              sc.term === term &&
              sc.session_year === sessionYear
      );

      if (scoreRecord) {
        // Find entries
        const entries = scoreEntries.filter(se => se.score_id === scoreRecord.id);
        const sum = entries.reduce((acc, curr) => acc + (curr.score_value || 0), 0);
        totalScore += sum;
        subjectCount++;
      }
    });

    const average = subjectCount > 0 ? totalScore / subjectCount : 0;
    studentResults.push({
      studentId: student.id,
      totalScore,
      average
    });
  });

  // 4. Sort students by average descending to compute rank positions
  studentResults.sort((a, b) => b.average - a.average);

  const updatedResults = [...state.results].filter(
    r => !(r.class_id === classId && r.term === term && r.session_year === sessionYear)
  );

  studentResults.forEach((res, index) => {
    // Generate a printable remark based on average
    const gradeDetails = getGradeForScore(res.average, academicScaleId, academicBands);

    const newResult: Result = {
      id: `res_${classId}_${res.studentId}_${term.replace(/\s+/g, '')}`,
      student_id: res.studentId,
      class_id: classId,
      term,
      session_year: sessionYear,
      total_score: Number(res.totalScore.toFixed(2)),
      average: Number(res.average.toFixed(2)),
      position: index + 1,
      class_teacher_remark: `An ${gradeDetails.grade_remark} performance. Keep it up.`,
      principal_remark: res.average >= 50 ? "A satisfactory result. Promising progress." : "Requires serious academic improvement.",
      next_term_begins: "12/01/2027", // Dynamic or fixed
      date_generated: new Date().toISOString().split('T')[0],
      is_published: true
    };

    updatedResults.push(newResult);
  });

  return {
    ...state,
    results: updatedResults
  };
}
