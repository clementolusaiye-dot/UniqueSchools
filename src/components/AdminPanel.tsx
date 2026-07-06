import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian, getOrdinalSuffix, generateClassResults } from '../data/store';
import {
  User, Student, Teacher, ClassRoom, Subject, GradingScale, AcademicGradeBand,
  BehaviourTrait, BehaviourRatingOption, SkillsTrait, SkillsRatingOption,
  CAStructure, FinanceFee, FinancePayment, FinanceExpense, LibraryBook, LibraryBorrowing,
  ClassGradingAssignment, Result, Scholarship, StudentScholarship
} from '../types';
import { calculateStudentFinancials } from '../utils/finance';
import {
  Users, BookOpen, GraduationCap, DollarSign, Book, Settings, Bell,
  Plus, Edit, Trash2, Shield, Calendar, ArrowRight, Clipboard, Eye, Percent, CheckCircle,
  Layers, Download, Upload, Printer, MessageSquare, Award, Key, CreditCard, User as UserIcon, LogOut, Mail, Phone, ShieldAlert, X, Globe
} from 'lucide-react';
import ReceiptPrintout from './ReceiptPrintout';
import ReportCardPrintout from './ReportCardPrintout';
import ChatSystem from './ChatSystem';
import PromotionManager from './PromotionManager';
import AdmissionsManager from './AdmissionsManager';
import TimetableManager from './TimetableManager';
import ExamTimetableManager from './ExamTimetableManager';
import AdvancedSettingsManager from './AdvancedSettingsManager';
import SchoolWebsiteSettings from './SchoolWebsiteSettings';
import PaystackManager from './PaystackManager';
import FinancialReportsView from './FinancialReportsView';
import LibraryReportsView from './LibraryReportsView';
import FeeConfigView from './FeeConfigView';
import ScholarshipsView from './ScholarshipsView';
import DebtorsView from './DebtorsView';
import { parseCSV, downloadCSV } from '../utils/csv';
import BroadsheetView from './BroadsheetView';
import BatchReportCardPrintout from './BatchReportCardPrintout';

interface AdminPanelProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  onSwitchRole: (role: any) => void;
  onChangePassword?: () => void;
}

const isSectionMatch = (classSection: string, subjectSection: string) => {
  if (!classSection || !subjectSection) return false;
  const clsSec = classSection.toLowerCase();
  const subSec = subjectSection.toLowerCase();
  if (clsSec.includes('junior') && subSec.includes('junior')) return true;
  if (clsSec.includes('senior') && subSec.includes('senior')) return true;
  if (clsSec.includes('primary') && subSec.includes('primary')) return true;
  if (clsSec.includes('nursery') && subSec.includes('nursery')) return true;
  if (clsSec.includes('early') && subSec.includes('early')) return true;
  return clsSec === subSec;
};

export default function AdminPanel({ state, updateState, onSwitchRole, onChangePassword }: AdminPanelProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'students' | 'teachers' | 'classes' | 'subjects' | 'grading' | 'ca' | 'results' | 'finance' | 'library' | 'settings' | 'chat' | 'promotions' | 'timetables' | 'exams' | 'paystack' | 'admissions' | 'web_settings'>('dashboard');
  const [studentSubTab, setStudentSubTab] = useState<'directory' | 'behaviour' | 'bulk-import'>('directory');
  const [teacherSubTab, setTeacherSubTab] = useState<'directory' | 'bulk-import'>('directory');
  const [resultsSubTab, setResultsSubTab] = useState<'report-cards' | 'broadsheets'>('report-cards');
  const [selectedBroadsheetClassId, setSelectedBroadsheetClassId] = useState<string>('');

  // Bulk Import States
  const [studentBulkFile, setStudentBulkFile] = useState<string | null>(null);
  const [studentBulkRows, setStudentBulkRows] = useState<string[][]>([]);
  const [studentBulkHeaders, setStudentBulkHeaders] = useState<string[]>([]);
  const [studentBulkClassMapping, setStudentBulkClassMapping] = useState<{ [csvClass: string]: string }>({});

  const [teacherBulkFile, setTeacherBulkFile] = useState<string | null>(null);
  const [teacherBulkRows, setTeacherBulkRows] = useState<string[][]>([]);
  const [teacherBulkHeaders, setTeacherBulkHeaders] = useState<string[]>([]);

  const [studentColumnMap, setStudentColumnMap] = useState({
    full_name: -1,
    gender: -1,
    date_of_birth: -1,
    class_name: -1,
    parent_name: -1,
    parent_phone: -1,
    parent_relationship: -1,
    state_of_origin: -1,
    lga: -1,
    email: -1,
    phone: -1
  });

  const [teacherColumnMap, setTeacherColumnMap] = useState({
    full_name: -1,
    gender: -1,
    email: -1,
    phone: -1,
    qualification: -1,
    designation: -1,
    address: -1
  });

  const [subjectSubTab, setSubjectSubTab] = useState<'directory' | 'bulk-import' | 'assign-classes' | 'teacher-assignments'>('directory');
  const [subjectBulkFile, setSubjectBulkFile] = useState<string | null>(null);
  const [subjectBulkRows, setSubjectBulkRows] = useState<string[][]>([]);
  const [subjectBulkHeaders, setSubjectBulkHeaders] = useState<string[]>([]);
  const [subjectColumnMap, setSubjectColumnMap] = useState({
    subject_name: -1,
    subject_code: -1,
    section: -1,
    is_compulsory: -1
  });

  const [classAssignSubjectId, setClassAssignSubjectId] = useState('');
  const [classAssignSelectedClasses, setClassAssignSelectedClasses] = useState<string[]>([]);

  const [teacherAssignClassId_Main, setTeacherAssignClassId_Main] = useState('');
  const [teacherAssignSubjectId_Main, setTeacherAssignSubjectId_Main] = useState('');
  const [teacherAssignTeacherId_Main, setTeacherAssignTeacherId_Main] = useState('');

  const autoDetectStudentColumns = (headers: string[]) => {
    const map = {
      full_name: -1,
      gender: -1,
      date_of_birth: -1,
      class_name: -1,
      parent_name: -1,
      parent_phone: -1,
      parent_relationship: -1,
      state_of_origin: -1,
      lga: -1,
      email: -1,
      phone: -1
    };
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().trim();
      if (lower === 'full name' || lower === 'full_name' || lower === 'name' || lower === 'student name' || lower === 'student_name') {
        map.full_name = idx;
      } else if (lower === 'gender' || lower === 'sex') {
        map.gender = idx;
      } else if (lower === 'date of birth' || lower === 'date_of_birth' || lower === 'dob' || lower === 'birth_date') {
        map.date_of_birth = idx;
      } else if (lower === 'class name' || lower === 'class_name' || lower === 'class' || lower === 'classroom') {
        map.class_name = idx;
      } else if (lower === 'parent guardian name' || lower === 'guardian name' || lower === 'parent_name' || lower === 'guardian_name' || lower === 'parent') {
        map.parent_name = idx;
      } else if (lower === 'parent guardian phone' || lower === 'guardian phone' || lower === 'parent_phone' || lower === 'guardian_phone') {
        map.parent_phone = idx;
      } else if (lower === 'parent guardian relationship' || lower === 'guardian relationship' || lower === 'parent_relationship' || lower === 'guardian_relationship' || lower === 'relationship') {
        map.parent_relationship = idx;
      } else if (lower === 'state of origin' || lower === 'state_of_origin' || lower === 'state' || lower === 'origin') {
        map.state_of_origin = idx;
      } else if (lower === 'lga' || lower === 'local government' || lower === 'local government area') {
        map.lga = idx;
      } else if (lower === 'contact email' || lower === 'email' || lower === 'parent_email' || lower === 'student_email') {
        map.email = idx;
      } else if (lower === 'contact phone' || lower === 'phone' || lower === 'mobile' || lower === 'contact_phone') {
        map.phone = idx;
      }
    });

    // Fallbacks if exact match fails
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().trim();
      if (map.full_name === -1 && lower.includes('name')) map.full_name = idx;
      if (map.gender === -1 && lower.includes('gen')) map.gender = idx;
      if (map.date_of_birth === -1 && (lower.includes('birth') || lower.includes('dob'))) map.date_of_birth = idx;
      if (map.class_name === -1 && lower.includes('class')) map.class_name = idx;
      if (map.parent_name === -1 && (lower.includes('parent') || lower.includes('guardian'))) map.parent_name = idx;
    });

    setStudentColumnMap(map);
  };

  const autoDetectTeacherColumns = (headers: string[]) => {
    const map = {
      full_name: -1,
      gender: -1,
      email: -1,
      phone: -1,
      qualification: -1,
      designation: -1,
      address: -1
    };
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().trim();
      if (lower === 'full name' || lower === 'full_name' || lower === 'name' || lower === 'teacher name' || lower === 'teacher_name') {
        map.full_name = idx;
      } else if (lower === 'gender' || lower === 'sex') {
        map.gender = idx;
      } else if (lower === 'contact email' || lower === 'email' || lower === 'teacher_email') {
        map.email = idx;
      } else if (lower === 'contact phone' || lower === 'phone' || lower === 'mobile' || lower === 'teacher_phone') {
        map.phone = idx;
      } else if (lower === 'qualification' || lower === 'qualifications' || lower === 'degree') {
        map.qualification = idx;
      } else if (lower === 'designation' || lower === 'role' || lower === 'job title' || lower === 'duty') {
        map.designation = idx;
      } else if (lower === 'residential address' || lower === 'address' || lower === 'residence') {
        map.address = idx;
      }
    });

    // Fallbacks if exact match fails
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().trim();
      if (map.full_name === -1 && lower.includes('name')) map.full_name = idx;
      if (map.gender === -1 && lower.includes('gen')) map.gender = idx;
      if (map.email === -1 && lower.includes('email')) map.email = idx;
      if (map.phone === -1 && lower.includes('phone')) map.phone = idx;
    });

    setTeacherColumnMap(map);
  };

  const autoDetectSubjectColumns = (headers: string[]) => {
    const map = {
      subject_name: -1,
      subject_code: -1,
      section: -1,
      is_compulsory: -1
    };
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().trim();
      if (lower === 'subject name' || lower === 'subject_name' || lower === 'subject' || lower === 'title') {
        map.subject_name = idx;
      } else if (lower === 'subject code' || lower === 'subject_code' || lower === 'code') {
        map.subject_code = idx;
      } else if (lower === 'section' || lower === 'educational section' || lower === 'educational_section') {
        map.section = idx;
      } else if (lower === 'is compulsory' || lower === 'is_compulsory' || lower === 'compulsory') {
        map.is_compulsory = idx;
      }
    });

    // Fallbacks
    headers.forEach((h, idx) => {
      const lower = h.toLowerCase().trim();
      if (map.subject_name === -1 && lower.includes('name')) map.subject_name = idx;
      if (map.subject_code === -1 && lower.includes('code')) map.subject_code = idx;
      if (map.section === -1 && lower.includes('sect')) map.section = idx;
    });

    setSubjectColumnMap(map);
  };

  // Modal / Form state management
  const [showStudentModal, setShowStudentModal] = useState(false);
  const [editingStudent, setEditingStudent] = useState<Student | null>(null);
  const [studentForm, setStudentForm] = useState({
    full_name: '', username: '', email: '', phone: '', class_id: '',
    gender: 'Male' as 'Male' | 'Female', date_of_birth: '', state_of_origin: '', lga: '',
    guardian_name: '', guardian_phone: '', guardian_relationship: '',
    password: '', photo: ''
  });

  const [showClassModal, setShowClassModal] = useState(false);
  const [editingClass, setEditingClass] = useState<ClassRoom | null>(null);
  const [classForm, setClassForm] = useState({ class_name: '', section: 'Junior', class_teacher_id: '', sort_order: 1 });

  const [showSubjectModal, setShowSubjectModal] = useState(false);
  const [editingSubject, setEditingSubject] = useState<Subject | null>(null);
  const [subjectForm, setSubjectForm] = useState({ subject_name: '', subject_code: '', class_id: '', section: 'Junior Secondary' });

  const [showGradingModal, setShowGradingModal] = useState(false);
  const [editingGradingScale, setEditingGradingScale] = useState<GradingScale | null>(null);
  const [gradingScaleForm, setGradingScaleForm] = useState({ scale_name: '', scale_type: 'academic' as 'academic' | 'behaviour' | 'skills', description: '' });
  const [selectedScaleForConfig, setSelectedScaleForConfig] = useState<GradingScale | null>(null);
  const [showAssignScaleModal, setShowAssignScaleModal] = useState(false);
  const [assignForm, setAssignForm] = useState({ class_id: '', academic_scale_id: '', behaviour_scale_id: '', skills_scale_id: '' });

  const [showCaModal, setShowCaModal] = useState(false);
  const [editingCa, setEditingCa] = useState<CAStructure | null>(null);
  const [caForm, setCaForm] = useState({ class_id: '', ca_label: '', max_score: 10 });

  const [showFeeModal, setShowFeeModal] = useState(false);
  const [feeForm, setFeeForm] = useState({ fee_name: '', amount: 0, class_id: '', due_date: '' });

  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ student_id: '', fee_id: '', amount_paid: 0, payment_method: 'bank_transfer' as 'cash' | 'bank_transfer' | 'pos' });

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ expense_title: '', amount: 0, category: 'Stationery', description: '' });

  const [showBookModal, setShowBookModal] = useState(false);
  const [editingBook, setEditingBook] = useState<LibraryBook | null>(null);
  const [bookForm, setBookForm] = useState({ title: '', author: '', isbn: '', category: '', quantity: 1, shelf_location: '' });

  const [showBorrowModal, setShowBorrowModal] = useState(false);
  const [borrowForm, setBorrowForm] = useState({ book_id: '', borrower_id: '', borrower_type: 'student' as 'student' | 'teacher' });

  // Teacher modal / form states
  const [showTeacherModal, setShowTeacherModal] = useState(false);
  const [editingTeacher, setEditingTeacher] = useState<Teacher | null>(null);
  const [teacherForm, setTeacherForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    qualification: '',
    designation: '',
    date_employed: '',
    address: '',
    password: '',
    photo: ''
  });
  const [teacherAssignClassId, setTeacherAssignClassId] = useState('');
  const [teacherAssignSubjectId, setTeacherAssignSubjectId] = useState('');

  // Nersapp Teacher Assign States
  const [assignedClassesForTeacher, setAssignedClassesForTeacher] = useState<string[]>([]);
  const [selectedClassSubjectsForTeacher, setSelectedClassSubjectsForTeacher] = useState<{ [classId: string]: string[] }>({});
  const [classTeacherRolesForTeacher, setClassTeacherRolesForTeacher] = useState<{ [classId: string]: boolean }>({});

  // Nersapp drag and drop classes
  const [activeClassForSubjects, setActiveClassForSubjects] = useState<ClassRoom | null>(null);

  // Accountant modal / form states
  const [showAccountantModal, setShowAccountantModal] = useState(false);
  const [editingAccountant, setEditingAccountant] = useState<User | null>(null);
  const [accountantForm, setAccountantForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    username: ''
  });

  // Librarian modal / form states
  const [showLibrarianModal, setShowLibrarianModal] = useState(false);
  const [editingLibrarian, setEditingLibrarian] = useState<User | null>(null);
  const [librarianForm, setLibrarianForm] = useState({
    full_name: '',
    email: '',
    phone: '',
    password: '',
    username: ''
  });

  // Sub Tab states
  const [financeSubTab, setFinanceSubTab] = useState<'ledger' | 'accountants' | 'reports' | 'fee_config' | 'scholarships' | 'debtors'>('ledger');
  const [librarySubTab, setLibrarySubTab] = useState<'catalog' | 'librarians' | 'reports'>('catalog');

  // Print states
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<FinancePayment | null>(null);
  const [selectedStudentForReportCard, setSelectedStudentForReportCard] = useState<Student | null>(null);
  const [selectedResultsClassId, setSelectedResultsClassId] = useState<string>('');
  const [batchPrintClassId, setBatchPrintClassId] = useState<string>('');

  // Success message toast
  const [toastMessage, setToastMessage] = useState<string | null>(null);

  // Notifications states
  const [showNotifications, setShowNotifications] = useState(false);
  const [newNotificationMsg, setNewNotificationMsg] = useState('');
  const [newNotificationTo, setNewNotificationTo] = useState('all');
  const [showBroadcastModal, setShowBroadcastModal] = useState(false);

  // Session / Term states
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [editingSession, setEditingSession] = useState<any | null>(null);
  const [sessionForm, setSessionForm] = useState({
    session_year: '',
    current_term: 'First Term' as 'First Term' | 'Second Term' | 'Third Term',
    is_active: false
  });

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  const logAdminAction = (action: string, module: string, details: string) => {
    const newLog = {
      id: 'log-' + Math.random().toString(36).substring(2, 9),
      user_id: state.currentUser?.id || 'admin',
      username: state.currentUser?.username || 'admin',
      user_role: state.currentUser?.role || 'admin',
      action,
      module,
      details,
      timestamp: new Date().toISOString()
    };
    updateState({
      ...state,
      auditLogs: [newLog, ...(state.auditLogs || [])]
    });
  };

  // STUDENT CRUD
  const handleSaveStudent = (e: React.FormEvent) => {
    e.preventDefault();
    const activeSession = state.sessions.find(s => s.is_active)?.session_year || '2024/2025';

    if (editingStudent) {
      // Edit mode
      const updatedStudents = state.students.map(s => s.id === editingStudent.id ? { ...s, ...studentForm } : s);
      const updatedUsers = state.users.map(u => u.id === editingStudent.user_id ? { ...u, full_name: studentForm.full_name, email: studentForm.email, phone: studentForm.phone, username: studentForm.username, password: studentForm.password || u.password } : u);
      updateState({ ...state, students: updatedStudents, users: updatedUsers });
      showToast("Student profile updated successfully!");
    } else {
      // Add mode
      const userId = `usr_std_${Date.now()}`;
      const studentId = `std_${Date.now()}`;
      const year = new Date().getFullYear();
      const padding = state.settings.student_id_padding || 4;
      const count = String(state.students.length + 1).padStart(padding, '0');
      const prefix = state.settings.student_id_prefix || 'SCH';
      const format = state.settings.student_id_format || 'PREFIX/YEAR/SEQ';
      let admNum = `${prefix}/${year}/${count}`;
      if (format === 'PREFIX/YEAR/SEQ') {
        admNum = `${prefix}/${year}/${count}`;
      } else if (format === 'PREFIX/SEQ') {
        admNum = `${prefix}/${count}`;
      } else if (format === 'YEAR/SEQ') {
        admNum = `${year}/${count}`;
      }

      const newUser: User = {
        id: userId,
        full_name: studentForm.full_name,
        username: studentForm.username || `std${count}`,
        role: 'student',
        email: studentForm.email,
        phone: studentForm.phone,
        status: 'active',
        created_at: new Date().toISOString(),
        password: studentForm.password || 'Student@123'
      };

      const newStudent: Student = {
        id: studentId,
        user_id: userId,
        admission_number: admNum,
        class_id: studentForm.class_id,
        date_of_birth: studentForm.date_of_birth,
        gender: studentForm.gender,
        state_of_origin: studentForm.state_of_origin,
        lga: studentForm.lga,
        address: '',
        guardian_name: studentForm.guardian_name,
        guardian_phone: studentForm.guardian_phone,
        guardian_relationship: studentForm.guardian_relationship,
        year_admitted: year.toString(),
        status: 'active',
        photo: studentForm.photo || ''
      };

      updateState({
        ...state,
        users: [...state.users, newUser],
        students: [...state.students, newStudent]
      });
      showToast(`Student created successfully! Admission No: ${admNum}`);
    }
    setShowStudentModal(false);
    setEditingStudent(null);
  };

  // CLASS CRUD
  const handleSaveClass = (e: React.FormEvent) => {
    e.preventDefault();
    const sortVal = Number(classForm.sort_order) || 1;
    if (editingClass) {
      const updatedClasses = state.classes.map(c => c.id === editingClass.id ? { 
        ...c, 
        class_name: classForm.class_name,
        section: classForm.section,
        class_teacher_id: classForm.class_teacher_id,
        sort_order: sortVal
      } : c);
      updateState({ ...state, classes: updatedClasses });
      showToast(`Class ${classForm.class_name} updated successfully!`);
    } else {
      const newClass: ClassRoom = {
        id: `cls_${Date.now()}`,
        class_name: classForm.class_name,
        section: classForm.section,
        class_teacher_id: classForm.class_teacher_id,
        session_year: state.sessions.find(s => s.is_active)?.session_year || '2024/2025',
        created_at: new Date().toISOString(),
        sort_order: sortVal
      };
      updateState({ ...state, classes: [...state.classes, newClass] });
      showToast(`Class ${classForm.class_name} added successfully!`);
    }
    setShowClassModal(false);
    setEditingClass(null);
  };

  const handleDeleteClass = (classId: string) => {
    if (!confirm("Are you sure you want to delete this class? This will also remove any subjects, CAs, and student class associations.")) return;
    const updatedClasses = state.classes.filter(c => c.id !== classId);
    const updatedSubjects = state.subjects.filter(s => s.class_id !== classId);
    const updatedCa = state.caStructures.filter(ca => ca.class_id !== classId);
    updateState({ ...state, classes: updatedClasses, subjects: updatedSubjects, caStructures: updatedCa });
    showToast("Class deleted successfully.");
  };

  // SUBJECT CRUD
  const handleSaveSubject = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingSubject) {
      if (subjectForm.class_id) {
        const alreadyExists = state.subjects.some(s => 
          s.id !== editingSubject.id &&
          s.class_id === subjectForm.class_id && 
          (s.subject_name.toLowerCase() === subjectForm.subject_name.toLowerCase() || 
           (s.subject_code && subjectForm.subject_code && s.subject_code.toLowerCase() === subjectForm.subject_code.toLowerCase()))
        );
        if (alreadyExists) {
          alert("Validation Error: This subject name or code is already assigned to this class!");
          return;
        }
      }
      const updatedSubjects = state.subjects.map(s => s.id === editingSubject.id ? { ...s, ...subjectForm } : s);
      updateState({ ...state, subjects: updatedSubjects });
      showToast(`Subject ${subjectForm.subject_name} updated successfully!`);
    } else {
      if (subjectForm.class_id) {
        const alreadyExists = state.subjects.some(s => 
          s.class_id === subjectForm.class_id && 
          (s.subject_name.toLowerCase() === subjectForm.subject_name.toLowerCase() || 
           (s.subject_code && subjectForm.subject_code && s.subject_code.toLowerCase() === subjectForm.subject_code.toLowerCase()))
        );
        if (alreadyExists) {
          alert("Validation Error: This subject name or code is already assigned to this class!");
          return;
        }
      }
      const newSubject: Subject = {
        id: `sbj_${Date.now()}`,
        subject_name: subjectForm.subject_name,
        subject_code: subjectForm.subject_code,
        class_id: subjectForm.class_id,
        section: subjectForm.section
      };
      updateState({ ...state, subjects: [...state.subjects, newSubject] });
      showToast(`Subject ${subjectForm.subject_name} added successfully!`);
    }
    setShowSubjectModal(false);
    setEditingSubject(null);
  };

  const handleDeleteSubject = (subjectId: string) => {
    if (!confirm("Are you sure you want to delete this subject?")) return;
    const updatedSubjects = state.subjects.filter(s => s.id !== subjectId);
    updateState({ ...state, subjects: updatedSubjects });
    showToast("Subject deleted successfully.");
  };

  // CA STRUCTURE CRUD
  const handleSaveCa = (e: React.FormEvent) => {
    e.preventDefault();
    const activeSession = state.sessions.find(s => s.is_active);
    const classCas = state.caStructures.filter(c => c.class_id === caForm.class_id && c.id !== editingCa?.id);
    const currentSum = classCas.reduce((sum, item) => sum + item.max_score, 0);

    if (currentSum + Number(caForm.max_score) > 100) {
      alert(`Error: Cumulative CA scores cannot exceed 100%. Currently at ${currentSum}%. Adding ${caForm.max_score}% would make it ${currentSum + Number(caForm.max_score)}%.`);
      return;
    }

    if (editingCa) {
      const updatedCa = state.caStructures.map(c => c.id === editingCa.id ? { ...c, ca_label: caForm.ca_label, max_score: Number(caForm.max_score) } : c);
      updateState({ ...state, caStructures: updatedCa });
      showToast(`CA Component updated!`);
    } else {
      const newCa: CAStructure = {
        id: `ca_${Date.now()}`,
        class_id: caForm.class_id,
        session_year: activeSession?.session_year || '2024/2025',
        term: activeSession?.current_term || 'First Term',
        ca_label: caForm.ca_label,
        max_score: Number(caForm.max_score),
        sort_order: classCas.length + 1
      };
      updateState({ ...state, caStructures: [...state.caStructures, newCa] });
      showToast(`CA Component "${caForm.ca_label}" configured!`);
    }
    setShowCaModal(false);
    setEditingCa(null);
  };

  const handleDeleteCa = (caId: string) => {
    if (!confirm("Are you sure you want to delete this CA component?")) return;
    const updatedCa = state.caStructures.filter(ca => ca.id !== caId);
    updateState({ ...state, caStructures: updatedCa });
    showToast("CA component removed.");
  };

  const handleApplyPreset = (classId: string, presetType: '30-70' | '40-60' | '20-20-60') => {
    const activeSession = state.sessions.find(s => s.is_active);
    const session_year = activeSession?.session_year || '2024/2025';
    const term = activeSession?.current_term || 'First Term';

    let updatedCa = state.caStructures.filter(ca => ca.class_id !== classId);

    let presets: { ca_label: string; max_score: number }[] = [];
    if (presetType === '30-70') {
      presets = [
        { ca_label: 'First CA', max_score: 15 },
        { ca_label: 'Second CA', max_score: 15 },
        { ca_label: 'Examination', max_score: 70 }
      ];
    } else if (presetType === '40-60') {
      presets = [
        { ca_label: 'First CA', max_score: 20 },
        { ca_label: 'Second CA', max_score: 20 },
        { ca_label: 'Examination', max_score: 60 }
      ];
    } else if (presetType === '20-20-60') {
      presets = [
        { ca_label: 'First CA', max_score: 10 },
        { ca_label: 'Second CA', max_score: 10 },
        { ca_label: 'Examination', max_score: 80 }
      ];
    }

    const newCas: CAStructure[] = presets.map((p, i) => ({
      id: `ca_${Date.now()}_${i}`,
      class_id: classId,
      session_year,
      term,
      ca_label: p.ca_label,
      max_score: p.max_score,
      sort_order: i + 1
    }));

    updateState({ ...state, caStructures: [...updatedCa, ...newCas] });
    showToast(`Applied ${presetType} layout preset to class!`);
  };

  // FFS SCHEDULE CRUD
  const handleSaveFee = (e: React.FormEvent) => {
    e.preventDefault();
    const activeSession = state.sessions.find(s => s.is_active);
    const newFee: FinanceFee = {
      id: `fee_${Date.now()}`,
      fee_name: feeForm.fee_name,
      amount: Number(feeForm.amount),
      class_id: feeForm.class_id,
      term: activeSession?.current_term || 'First Term',
      session_year: activeSession?.session_year || '2024/2025',
      due_date: feeForm.due_date,
      description: '',
      created_at: new Date().toISOString()
    };
    updateState({ ...state, fees: [...state.fees, newFee] });
    showToast("Fee schedule defined successfully!");
    setShowFeeModal(false);
  };

  // RECORD PAYMENTS
  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const targetFee = state.fees.find(f => f.id === paymentForm.fee_id);
    if (!targetFee) return;

    const previousPaymentsSum = state.payments
      .filter(p => p.student_id === paymentForm.student_id && p.fee_id === paymentForm.fee_id)
      .reduce((sum, p) => sum + p.amount_paid, 0);

    const outstanding = targetFee.amount - previousPaymentsSum;
    const currentPaid = Number(paymentForm.amount_paid);

    if (currentPaid > outstanding) {
      alert(`Overpayment warning: Remaining amount is ${formatNaira(outstanding)}. You are paying ${formatNaira(currentPaid)}.`);
      return;
    }

    const balance = outstanding - currentPaid;
    const status = balance <= 0 ? 'full' : 'partial';

    const count = String(state.payments.length + 1).padStart(5, '0');
    const activeSession = state.sessions.find(s => s.is_active);
    const receiptNum = `RCT/${activeSession?.session_year.split('/')[0]}/${activeSession?.current_term === 'First Term' ? '1ST' : activeSession?.current_term === 'Second Term' ? '2ND' : '3RD'}/${count}`;

    const newPayment: FinancePayment = {
      id: `pmt_${Date.now()}`,
      student_id: paymentForm.student_id,
      fee_id: paymentForm.fee_id,
      amount_paid: currentPaid,
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: paymentForm.payment_method,
      receipt_number: receiptNum,
      recorded_by: state.currentUser?.id || 'usr_accountant',
      balance: balance,
      status: status,
      created_at: new Date().toISOString()
    };

    updateState({ ...state, payments: [...state.payments, newPayment] });
    showToast(`Payment recorded. Receipt: ${receiptNum}`);
    setShowPaymentModal(false);
    setSelectedPaymentForReceipt(newPayment);
  };

  // RECORD EXPENSES
  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const newExpense: FinanceExpense = {
      id: `exp_${Date.now()}`,
      expense_title: expenseForm.expense_title,
      amount: Number(expenseForm.amount),
      category: expenseForm.category,
      payment_date: new Date().toISOString().split('T')[0],
      description: expenseForm.description,
      recorded_by: state.currentUser?.id || 'usr_accountant',
      created_at: new Date().toISOString()
    };
    updateState({ ...state, expenses: [...state.expenses, newExpense] });
    showToast("School expense logged successfully.");
    setShowExpenseModal(false);
  };

  // BULK IMPORT DOWNLOADS AND HANDLERS
  const handleDownloadStudentTemplate = () => {
    const headers = [
      "Full Name",
      "Gender",
      "Date of Birth",
      "Class Name",
      "Parent Guardian Name",
      "Parent Guardian Phone",
      "Parent Guardian Relationship",
      "State of Origin",
      "LGA",
      "Contact Email",
      "Contact Phone"
    ];
    const rows = [
      ["Abubakar Alao", "Male", "2012-05-14", "JSS 1", "Bamidele Alao", "08012345678", "Father", "Kano", "Dala", "abubakar@example.com", "08012345678"],
      ["Chidi Egwu", "Female", "2011-09-25", "JSS 2", "Emeka Egwu", "08031234567", "Father", "Anambra", "Idemili", "chidi@example.com", "08031234567"]
    ];
    downloadCSV("students_bulk_import_template.csv", headers, rows);
    showToast("Downloaded Student CSV Template!");
  };

  const handleDownloadTeacherTemplate = () => {
    const headers = [
      "Full Name",
      "Gender",
      "Contact Email",
      "Contact Phone",
      "Qualification",
      "Designation",
      "Residential Address"
    ];
    const rows = [
      ["Mr. Babatunde Yusuf", "Male", "babatunde@school.com", "08021112233", "B.Sc. Mathematics", "Senior Mathematics Teacher", "12 Gbagada Road, Lagos"],
      ["Mrs. Chioma Adeleke", "Female", "chioma@school.com", "08024445566", "M.Ed. English Literature", "Class Tutor / English Teacher", "5 Lekki Phase 1, Lagos"]
    ];
    downloadCSV("teachers_bulk_import_template.csv", headers, rows);
    showToast("Downloaded Teacher CSV Template!");
  };

  const handleDownloadSubjectTemplate = () => {
    const headers = [
      "Subject Name",
      "Subject Code",
      "Educational Section",
      "Is Compulsory"
    ];
    const rows = [
      ["Mathematics", "MTH101", "Junior Secondary", "Yes"],
      ["English Language", "ENG101", "Junior Secondary", "Yes"],
      ["Basic Technology", "BST101", "Junior Secondary", "No"],
      ["Further Mathematics", "FTH201", "Senior Secondary", "No"]
    ];
    downloadCSV("subjects_bulk_import_template.csv", headers, rows);
    showToast("Downloaded Subject CSV Template!");
  };

  const [subjectDuplicateMode, setSubjectDuplicateMode] = useState<'update' | 'skip'>('update');

  const handleProcessSubjectImport = () => {
    if (subjectBulkRows.length === 0) {
      alert("No data found in the uploaded file.");
      return;
    }

    const m = subjectColumnMap;
    if (m.subject_name === -1) {
      alert("Please map the 'Subject Name' column to proceed.");
      return;
    }

    let successCount = 0;
    let duplicateCount = 0;
    const currentSubjects = [...state.subjects];

    subjectBulkRows.forEach((row, idx) => {
      const name = row[m.subject_name]?.trim();
      if (!name) return;

      const code = m.subject_code !== -1 ? row[m.subject_code]?.trim() : '';
      const section = m.section !== -1 ? row[m.section]?.trim() : 'Junior Secondary';
      const compulsoryVal = m.is_compulsory !== -1 ? row[m.is_compulsory]?.trim()?.toLowerCase() : 'no';
      const isCompulsory = compulsoryVal === 'yes' || compulsoryVal === 'y' || compulsoryVal === 'true';

      // Check duplicate
      const existingIdx = currentSubjects.findIndex(s => 
        s.subject_name.toLowerCase() === name.toLowerCase() && 
        (s.section || '').toLowerCase() === section.toLowerCase()
      );

      if (existingIdx !== -1) {
        duplicateCount++;
        if (subjectDuplicateMode === 'update') {
          currentSubjects[existingIdx] = {
            ...currentSubjects[existingIdx],
            subject_code: code || currentSubjects[existingIdx].subject_code,
            is_compulsory: isCompulsory
          };
          successCount++;
        }
      } else {
        const newSub: any = {
          id: `sub_${Date.now()}_${idx}`,
          subject_name: name,
          subject_code: code,
          section: section,
          is_compulsory: isCompulsory,
          class_id: ''
        };
        currentSubjects.push(newSub);
        successCount++;
      }
    });

    updateState({
      ...state,
      subjects: currentSubjects
    });

    showToast(`Bulk subject import processed: ${successCount} subjects saved (${duplicateCount} duplicates handled).`);
    setSubjectBulkFile(null);
    setSubjectBulkRows([]);
    setSubjectSubTab('directory');
  };

  const handleSaveSubjectClassAssignments = () => {
    if (!classAssignSubjectId) {
      alert("Please select a subject.");
      return;
    }

    const selectedSubject = state.subjects.find(s => s.id === classAssignSubjectId);
    if (!selectedSubject) return;

    let createdCount = 0;
    const currentSubjects = [...state.subjects];

    classAssignSelectedClasses.forEach(classId => {
      const cls = state.classes.find(c => c.id === classId);
      if (!cls) return;

      const exists = currentSubjects.some(s => 
        s.subject_name.toLowerCase() === selectedSubject.subject_name.toLowerCase() && 
        s.class_id === classId
      );

      if (!exists) {
        const newSub: Subject = {
          id: `sub_${Date.now()}_${classId}`,
          subject_name: selectedSubject.subject_name,
          subject_code: selectedSubject.subject_code,
          class_id: classId,
          section: selectedSubject.section || cls.section,
          is_compulsory: selectedSubject.is_compulsory
        };
        currentSubjects.push(newSub);
        createdCount++;
      }
    });

    updateState({
      ...state,
      subjects: currentSubjects
    });

    showToast(`Assigned subject "${selectedSubject.subject_name}" to ${classAssignSelectedClasses.length} classes successfully (${createdCount} new subject class-bounds created).`);
    setClassAssignSubjectId('');
    setClassAssignSelectedClasses([]);
    setSubjectSubTab('directory');
  };

  const handleSaveTeacherSubjectClassAssignment_Main = () => {
    if (!teacherAssignTeacherId_Main || !teacherAssignSubjectId_Main || !teacherAssignClassId_Main) {
      alert("Please select a teacher, class, and subject.");
      return;
    }

    const year = state.sessions.find(s => s.is_active)?.session_year || '2024/2025';
    const term = state.sessions.find(s => s.is_active)?.current_term || 'First Term';

    const exists = state.subjectTeachers.some(
      asg => asg.teacher_id === teacherAssignTeacherId_Main &&
             asg.class_id === teacherAssignClassId_Main &&
             asg.subject_id === teacherAssignSubjectId_Main &&
             asg.session_year === year &&
             asg.term === term
    );

    if (exists) {
      alert("This subject and class combination is already assigned to this teacher.");
      return;
    }

    const newAsg: any = {
      id: `st_${Date.now()}`,
      teacher_id: teacherAssignTeacherId_Main,
      subject_id: teacherAssignSubjectId_Main,
      class_id: teacherAssignClassId_Main,
      session_year: year,
      term: term
    };

    updateState({ ...state, subjectTeachers: [...state.subjectTeachers, newAsg] });
    showToast("Teacher assignment created successfully!");
    setTeacherAssignTeacherId_Main('');
    setTeacherAssignClassId_Main('');
    setTeacherAssignSubjectId_Main('');
    setSubjectSubTab('directory');
  };

  const handleProcessStudentImport = () => {
    if (studentBulkRows.length === 0) {
      alert("No data found in the uploaded file.");
      return;
    }

    const m = studentColumnMap;
    if (m.full_name === -1) {
      alert("Please map the 'Full Name' column to proceed.");
      return;
    }

    const newUsers: User[] = [];
    const newStudents: Student[] = [];
    const year = new Date().getFullYear().toString();
    const activeSession = state.sessions.find(s => s.is_active)?.session_year || '2024/2025';

    // Copy classes so we can add new ones
    const tempClasses = [...state.classes];

    let successCount = 0;
    let classesCreatedCount = 0;

    studentBulkRows.forEach((row, rowIndex) => {
      const fullName = row[m.full_name]?.trim();
      if (!fullName) return; // skip empty rows

      const genderVal = m.gender !== -1 ? row[m.gender]?.trim() : 'Male';
      const gender: 'Male' | 'Female' = (genderVal && (genderVal.toLowerCase().startsWith('f') || genderVal.toLowerCase() === 'female')) ? 'Female' : 'Male';
      const dob = m.date_of_birth !== -1 ? row[m.date_of_birth]?.trim() : '';
      const rawClassName = m.class_name !== -1 ? row[m.class_name]?.trim() : '';

      // Resolve class id
      let classId = '';
      if (rawClassName) {
        let matchedClass = tempClasses.find(c => c.class_name.trim().toLowerCase() === rawClassName.trim().toLowerCase());
        if (!matchedClass) {
          // Auto create classroom
          const newClassId = `cls_${Date.now()}_${rowIndex}`;
          matchedClass = {
            id: newClassId,
            class_name: rawClassName,
            section: rawClassName.toLowerCase().includes('senior') || rawClassName.toLowerCase().includes('ss') ? 'Senior' : 'Junior',
            class_teacher_id: '',
            session_year: activeSession,
            created_at: new Date().toISOString()
          };
          tempClasses.push(matchedClass);
          classesCreatedCount++;
        }
        classId = matchedClass.id;
      } else {
        // Unassigned
        let unassignedClass = tempClasses.find(c => c.class_name === 'Unassigned');
        if (!unassignedClass) {
          unassignedClass = {
            id: `cls_unassigned`,
            class_name: 'Unassigned',
            section: 'Junior',
            class_teacher_id: '',
            session_year: activeSession,
            created_at: new Date().toISOString()
          };
          tempClasses.push(unassignedClass);
          classesCreatedCount++;
        }
        classId = unassignedClass.id;
      }

      const guardianName = m.parent_name !== -1 ? row[m.parent_name]?.trim() : '';
      const guardianPhone = m.parent_phone !== -1 ? row[m.parent_phone]?.trim() : '';
      const guardianRel = m.parent_relationship !== -1 ? row[m.parent_relationship]?.trim() : 'Parent';
      const stateOrigin = m.state_of_origin !== -1 ? row[m.state_of_origin]?.trim() : '';
      const lgaVal = m.lga !== -1 ? row[m.lga]?.trim() : '';
      const emailVal = m.email !== -1 ? row[m.email]?.trim() : '';
      const phoneVal = m.phone !== -1 ? row[m.phone]?.trim() : '';

      // IDs
      const userId = `usr_std_${Date.now()}_${rowIndex}`;
      const studentId = `std_${Date.now()}_${rowIndex}`;
      
      const padding = state.settings.student_id_padding || 4;
      const totalStudentsCount = state.students.length + newStudents.length + 1;
      const countStr = String(totalStudentsCount).padStart(padding, '0');
      const prefix = state.settings.student_id_prefix || 'SCH';
      const format = state.settings.student_id_format || 'PREFIX/YEAR/SEQ';
      let admNum = `${prefix}/${year}/${countStr}`;
      if (format === 'PREFIX/YEAR/SEQ') {
        admNum = `${prefix}/${year}/${countStr}`;
      } else if (format === 'PREFIX/SEQ') {
        admNum = `${prefix}/${countStr}`;
      } else if (format === 'YEAR/SEQ') {
        admNum = `${year}/${countStr}`;
      }

      // Username
      const baseUser = fullName.toLowerCase().replace(/[^a-z0-9]/g, '').substring(0, 8) || 'student';
      let uniqueUsername = baseUser;
      let userCounter = 1;
      while (
        state.users.some(u => u.username === uniqueUsername) ||
        newUsers.some(u => u.username === uniqueUsername)
      ) {
        uniqueUsername = `${baseUser}${userCounter}`;
        userCounter++;
      }

      const newUser: User = {
        id: userId,
        full_name: fullName,
        username: uniqueUsername,
        role: 'student',
        email: emailVal,
        phone: phoneVal,
        status: 'active',
        created_at: new Date().toISOString()
      };

      const newStudent: Student = {
        id: studentId,
        user_id: userId,
        admission_number: admNum,
        class_id: classId,
        date_of_birth: dob,
        gender: gender,
        state_of_origin: stateOrigin,
        lga: lgaVal,
        address: '',
        guardian_name: guardianName,
        guardian_phone: guardianPhone,
        guardian_relationship: guardianRel,
        year_admitted: year,
        status: 'active'
      };

      newUsers.push(newUser);
      newStudents.push(newStudent);
      successCount++;
    });

    updateState({
      ...state,
      classes: tempClasses,
      users: [...state.users, ...newUsers],
      students: [...state.students, ...newStudents]
    });

    showToast(`Successfully imported ${successCount} student profiles! ${classesCreatedCount > 0 ? `Created ${classesCreatedCount} new classes.` : ''}`);
    
    // Clear state
    setStudentBulkFile(null);
    setStudentBulkRows([]);
    setStudentBulkHeaders([]);
    setStudentSubTab('directory');
  };

  const handleProcessTeacherImport = () => {
    if (teacherBulkRows.length === 0) {
      alert("No data found in the uploaded file.");
      return;
    }

    const m = teacherColumnMap;
    if (m.full_name === -1) {
      alert("Please map the 'Full Name' column to proceed.");
      return;
    }

    const newUsers: User[] = [];
    const newTeachers: Teacher[] = [];
    const year = new Date().getFullYear().toString();

    let successCount = 0;

    teacherBulkRows.forEach((row, rowIndex) => {
      const fullName = row[m.full_name]?.trim();
      if (!fullName) return; // Skip empty rows

      const genderVal = m.gender !== -1 ? row[m.gender]?.trim() : 'Male';
      const gender: 'Male' | 'Female' = (genderVal && (genderVal.toLowerCase().startsWith('f') || genderVal.toLowerCase() === 'female')) ? 'Female' : 'Male';
      
      const emailVal = m.email !== -1 ? row[m.email]?.trim() : `tch.${fullName.toLowerCase().replace(/[^a-z]/g, '')}@school.com`;
      const phoneVal = m.phone !== -1 ? row[m.phone]?.trim() : '';
      const qual = m.qualification !== -1 ? row[m.qualification]?.trim() : 'N/A';
      const desig = m.designation !== -1 ? row[m.designation]?.trim() : 'Subject Teacher';
      const addr = m.address !== -1 ? row[m.address]?.trim() : '';

      // Generate staff credentials & id
      const userId = `usr_tch_${Date.now()}_${rowIndex}`;
      const teacherId = `tch_${Date.now()}_${rowIndex}`;
      
      const prefix = state.settings.teacher_id_prefix || 'TCH';
      const padding = state.settings.teacher_id_padding || 3;
      const totalTeachersCount = state.teachers.length + newTeachers.length + 1;
      const staff_id = `${prefix}/${year}/${String(totalTeachersCount).padStart(padding, '0')}`;

      // Generate staff username using existing logic
      const baseUsername = generateTeacherUsername(fullName);
      let uniqueUsername = baseUsername;
      let userCounter = 1;
      while (
        state.users.some(u => u.username === uniqueUsername) ||
        newUsers.some(u => u.username === uniqueUsername)
      ) {
        uniqueUsername = `${baseUsername}${userCounter}`;
        userCounter++;
      }

      const newUser: User = {
        id: userId,
        full_name: fullName,
        username: uniqueUsername,
        role: 'teacher',
        email: emailVal,
        phone: phoneVal,
        status: 'active',
        created_at: new Date().toISOString()
      };

      const newTeacher: Teacher = {
        id: teacherId,
        user_id: userId,
        staff_id,
        designation: desig,
        qualification: qual,
        date_employed: new Date().toISOString().split('T')[0],
        phone: phoneVal,
        address: addr
      };

      newUsers.push(newUser);
      newTeachers.push(newTeacher);
      successCount++;
    });

    updateState({
      ...state,
      users: [...state.users, ...newUsers],
      teachers: [...state.teachers, ...newTeachers]
    });

    showToast(`Successfully imported ${successCount} teacher profiles!`);
    
    // Clear state
    setTeacherBulkFile(null);
    setTeacherBulkRows([]);
    setTeacherBulkHeaders([]);
    setTeacherSubTab('directory');
  };

  // ADD & EDIT LIBRARY BOOKS
  const handleSaveBook = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingBook) {
      const updatedBooks = state.books.map(b => b.id === editingBook.id ? { ...b, ...bookForm, available_quantity: b.available_quantity + (Number(bookForm.quantity) - b.quantity), quantity: Number(bookForm.quantity) } : b);
      updateState({ ...state, books: updatedBooks });
      showToast(`Book "${bookForm.title}" updated successfully!`);
    } else {
      const newBook: LibraryBook = {
        id: `bk_${Date.now()}`,
        title: bookForm.title,
        author: bookForm.author,
        isbn: bookForm.isbn,
        publisher: 'Nigerian Educational Press',
        year_published: '2022',
        category: bookForm.category,
        quantity: Number(bookForm.quantity),
        available_quantity: Number(bookForm.quantity),
        shelf_location: bookForm.shelf_location,
        added_by: state.currentUser?.id || 'usr_librarian',
        created_at: new Date().toISOString()
      };
      updateState({ ...state, books: [...state.books, newBook] });
      showToast(`Book "${bookForm.title}" cataloged!`);
    }
    setShowBookModal(false);
    setEditingBook(null);
  };

  const handleDeleteBook = (bookId: string) => {
    if (!confirm("Are you sure you want to delete this book from the catalog?")) return;
    const updatedBooks = state.books.filter(b => b.id !== bookId);
    updateState({ ...state, books: updatedBooks });
    showToast("Book removed from catalog.");
  };

  // TEACHER CRUD
  const generateTeacherUsername = (fullName: string): string => {
    const cleaned = fullName
      .replace(/^(mr|mrs|ms|dr|prof|alhaji|chief)\.?\s+/i, '')
      .trim()
      .toLowerCase();
    const parts = cleaned.split(/\s+/);
    if (parts.length >= 2) {
      return `${parts[0]}_${parts[1]}`;
    } else if (parts.length === 1) {
      return `${parts[0]}_teacher`;
    }
    return "teacher_username";
  };

  const handleSaveTeacher = (e: React.FormEvent) => {
    e.preventDefault();
    
    // Fallback default password from school settings
    const defaultPassword = state.settings.default_onboarding_password || 'Teacher@123';

    if (editingTeacher) {
      const targetUserId = editingTeacher.user_id;

      // 1. Update basic profile
      const updatedTeachers = state.teachers.map(t => 
        t.id === editingTeacher.id 
          ? { ...t, phone: teacherForm.phone, address: teacherForm.address, qualification: teacherForm.qualification, designation: teacherForm.designation, photo: teacherForm.photo || '' } 
          : t
      );
      const updatedUsers = state.users.map(u => 
        u.id === targetUserId 
          ? { ...u, full_name: teacherForm.full_name, email: teacherForm.email, phone: teacherForm.phone, password: teacherForm.password || u.password } 
          : u
      );

      // 2. Build new subject teachers assignments list (Nersapp exact workflow)
      let updatedSubjectTeachers = state.subjectTeachers.filter(st => st.teacher_id !== targetUserId);
      assignedClassesForTeacher.forEach(cid => {
        const subIds = selectedClassSubjectsForTeacher[cid] || [];
        subIds.forEach(sid => {
          updatedSubjectTeachers.push({
            id: `st_${targetUserId}_${cid}_${sid}`,
            teacher_id: targetUserId,
            class_id: cid,
            subject_id: sid,
            session_year: state.sessions.find(s => s.is_active)?.session_year || '2026/2027',
            term: state.sessions.find(s => s.is_active)?.current_term || 'First Term'
          });
        });
      });

      // 3. Build updated classes for class teacher roles
      const updatedClasses = state.classes.map(c => {
        if (assignedClassesForTeacher.includes(c.id)) {
          if (classTeacherRolesForTeacher[c.id]) {
            return { ...c, class_teacher_id: targetUserId };
          } else if (c.class_teacher_id === targetUserId) {
            return { ...c, class_teacher_id: '' };
          }
        } else if (c.class_teacher_id === targetUserId) {
          return { ...c, class_teacher_id: '' };
        }
        return c;
      });

      updateState({ 
        ...state, 
        teachers: updatedTeachers, 
        users: updatedUsers, 
        subjectTeachers: updatedSubjectTeachers,
        classes: updatedClasses
      });
      showToast("Teacher profile and academic assignments updated!");
    } else {
      const userId = `usr_tch_${Date.now()}`;
      const teacherId = `tch_${Date.now()}`;
      const prefix = state.settings.teacher_id_prefix || 'TCH';
      const padding = state.settings.teacher_id_padding || 3;
      const staff_id = `${prefix}/${new Date().getFullYear()}/${String(state.teachers.length + 1).padStart(padding, '0')}`;
      const username = generateTeacherUsername(teacherForm.full_name);

      const newUser: User = {
        id: userId,
        full_name: teacherForm.full_name,
        username,
        role: 'teacher',
        email: teacherForm.email,
        phone: teacherForm.phone,
        status: 'active',
        created_at: new Date().toISOString(),
        password: teacherForm.password || defaultPassword
      };

      const newTeacher: any = {
        id: teacherId,
        user_id: userId,
        staff_id,
        designation: teacherForm.designation,
        qualification: teacherForm.qualification,
        date_employed: teacherForm.date_employed || new Date().toISOString().split('T')[0],
        phone: teacherForm.phone,
        address: teacherForm.address,
        status: 'active',
        photo: teacherForm.photo || ''
      };

      // Handle assignments for new teacher
      let updatedSubjectTeachers = [...state.subjectTeachers];
      assignedClassesForTeacher.forEach(cid => {
        const subIds = selectedClassSubjectsForTeacher[cid] || [];
        subIds.forEach(sid => {
          updatedSubjectTeachers.push({
            id: `st_${userId}_${cid}_${sid}`,
            teacher_id: userId,
            class_id: cid,
            subject_id: sid,
            session_year: state.sessions.find(s => s.is_active)?.session_year || '2026/2027',
            term: state.sessions.find(s => s.is_active)?.current_term || 'First Term'
          });
        });
      });

      const updatedClasses = state.classes.map(c => {
        if (assignedClassesForTeacher.includes(c.id) && classTeacherRolesForTeacher[c.id]) {
          return { ...c, class_teacher_id: userId };
        }
        return c;
      });

      updateState({ 
        ...state, 
        users: [...state.users, newUser], 
        teachers: [...state.teachers, newTeacher],
        subjectTeachers: updatedSubjectTeachers,
        classes: updatedClasses
      });
      showToast(`Teacher registered successfully! Username: ${username}`);
    }
    setShowTeacherModal(false);
    setEditingTeacher(null);
  };

  // Accountant Onboarding Save Handlers
  const handleSaveAccountant = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultPassword = state.settings.default_onboarding_password || 'password';
    
    if (editingAccountant) {
      const updatedUsers = state.users.map(u => 
        u.id === editingAccountant.id 
          ? { ...u, full_name: accountantForm.full_name, email: accountantForm.email, phone: accountantForm.phone, password: accountantForm.password || u.password } 
          : u
      );
      updateState({ ...state, users: updatedUsers });
      showToast("Accountant profile updated!");
    } else {
      const userId = `usr_acc_${Date.now()}`;
      const prefix = state.settings.accountant_id_prefix || 'ACC';
      const padding = state.settings.accountant_id_padding || 3;
      
      const accountantsCount = state.users.filter(u => u.role === 'accountant').length;
      const staff_id = `${prefix}/${new Date().getFullYear()}/${String(accountantsCount + 1).padStart(padding, '0')}`;
      
      const slug = accountantForm.full_name.toLowerCase().replace(/\s+/g, '');
      const username = accountantForm.username || `${slug}_acc`;

      const newUser: User = {
        id: userId,
        full_name: accountantForm.full_name,
        username,
        role: 'accountant',
        email: accountantForm.email,
        phone: accountantForm.phone,
        status: 'active',
        created_at: new Date().toISOString(),
        password: accountantForm.password || defaultPassword
      };

      updateState({ ...state, users: [...state.users, newUser] });
      showToast(`Accountant registered successfully! Username: ${username}`);
    }
    setShowAccountantModal(false);
    setEditingAccountant(null);
  };

  const handleDeleteAccountant = (userId: string) => {
    if (!confirm("Are you sure you want to delete this accountant account?")) return;
    const updatedUsers = state.users.filter(u => u.id !== userId);
    updateState({ ...state, users: updatedUsers });
    showToast("Accountant account deleted.");
  };

  // Librarian Onboarding Save Handlers
  const handleSaveLibrarian = (e: React.FormEvent) => {
    e.preventDefault();
    const defaultPassword = state.settings.default_onboarding_password || 'password';
    
    if (editingLibrarian) {
      const updatedUsers = state.users.map(u => 
        u.id === editingLibrarian.id 
          ? { ...u, full_name: librarianForm.full_name, email: librarianForm.email, phone: librarianForm.phone, password: librarianForm.password || u.password } 
          : u
      );
      updateState({ ...state, users: updatedUsers });
      showToast("Librarian profile updated!");
    } else {
      const userId = `usr_lib_${Date.now()}`;
      const prefix = state.settings.librarian_id_prefix || 'LIB';
      const padding = state.settings.librarian_id_padding || 3;
      
      const librariansCount = state.users.filter(u => u.role === 'librarian').length;
      const staff_id = `${prefix}/${new Date().getFullYear()}/${String(librariansCount + 1).padStart(padding, '0')}`;
      
      const slug = librarianForm.full_name.toLowerCase().replace(/\s+/g, '');
      const username = librarianForm.username || `${slug}_lib`;

      const newUser: User = {
        id: userId,
        full_name: librarianForm.full_name,
        username,
        role: 'librarian',
        email: librarianForm.email,
        phone: librarianForm.phone,
        status: 'active',
        created_at: new Date().toISOString(),
        password: librarianForm.password || defaultPassword
      };

      updateState({ ...state, users: [...state.users, newUser] });
      showToast(`Librarian registered successfully! Username: ${username}`);
    }
    setShowLibrarianModal(false);
    setEditingLibrarian(null);
  };

  const handleDeleteLibrarian = (userId: string) => {
    if (!confirm("Are you sure you want to delete this librarian account?")) return;
    const updatedUsers = state.users.filter(u => u.id !== userId);
    updateState({ ...state, users: updatedUsers });
    showToast("Librarian account deleted.");
  };

  // Nersapp Assign Subject Drag Handlers
  const handleAssignSubject = (masterSubject: Subject) => {
    if (!activeClassForSubjects) return;
    
    // Check if already assigned
    const exists = state.subjects.some(
      s => s.class_id === activeClassForSubjects.id && 
           s.subject_name.toLowerCase() === masterSubject.subject_name.toLowerCase()
    );

    if (exists) {
      showToast(`Subject "${masterSubject.subject_name}" is already assigned to this class.`);
      return;
    }

    const clonedSubject: Subject = {
      id: `sub_assigned_${Date.now()}_${Math.random().toString(36).substring(2, 5)}`,
      subject_name: masterSubject.subject_name,
      subject_code: masterSubject.subject_code,
      class_id: activeClassForSubjects.id,
      section: masterSubject.section
    };

    updateState({
      ...state,
      subjects: [...state.subjects, clonedSubject]
    });
    showToast(`Assigned ${masterSubject.subject_name} to ${activeClassForSubjects.class_name}!`);
  };

  const handleUnassignSubject = (assignedSubjectId: string) => {
    const updatedSubjects = state.subjects.filter(s => s.id !== assignedSubjectId);
    
    // Also clean up any teacher assignments for this cloned subject
    const updatedSubjectTeachers = state.subjectTeachers.filter(st => st.subject_id !== assignedSubjectId);

    updateState({
      ...state,
      subjects: updatedSubjects,
      subjectTeachers: updatedSubjectTeachers
    });
    showToast("Subject removed from class.");
  };

  const handleDeleteTeacher = (teacherId: string) => {
    if (!confirm("Are you sure you want to delete this teacher? This will delete their staff profile and user account.")) return;
    const target = state.teachers.find(t => t.id === teacherId);
    if (!target) return;

    const updatedTeachers = state.teachers.filter(t => t.id !== teacherId);
    const updatedUsers = state.users.filter(u => u.id !== target.user_id);
    const updatedAssignments = state.subjectTeachers.filter(st => st.teacher_id !== target.user_id);

    updateState({ ...state, teachers: updatedTeachers, users: updatedUsers, subjectTeachers: updatedAssignments });
    showToast("Teacher deleted successfully.");
  };

  const handleDeleteStudent = (studentId: string) => {
    if (!confirm("Are you sure you want to delete this student? This will permanently delete their student profile, user login account, and all associated grade/attendance histories.")) return;
    const target = state.students.find(s => s.id === studentId);
    if (!target) return;

    const updatedStudents = state.students.filter(s => s.id !== studentId);
    const updatedUsers = state.users.filter(u => u.id !== target.user_id);
    
    // Clean up grades, attendance, and results
    const updatedAttendance = (state.attendance || []).filter(a => a.student_id !== studentId);
    const updatedScores = (state.scores || []).filter(s => s.student_id !== studentId);
    const updatedResults = (state.results || []).filter(r => r.student_id !== studentId);
    const updatedPayments = (state.payments || []).filter(p => p.student_id !== studentId);

    updateState({
      ...state,
      students: updatedStudents,
      users: updatedUsers,
      attendance: updatedAttendance,
      scores: updatedScores,
      results: updatedResults,
      payments: updatedPayments
    });
    showToast("Student deleted successfully.");
  };

  // SESSION / TERM MANAGEMENT
  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionForm.session_year) {
      showToast("Please enter session year!");
      return;
    }

    let updatedSessions = [...state.sessions];

    if (editingSession) {
      // Edit
      updatedSessions = state.sessions.map(s => s.id === editingSession.id ? { ...s, ...sessionForm } : s);
      // If we activated this edited one, deactivate others
      if (sessionForm.is_active) {
        updatedSessions = updatedSessions.map(s => s.id === editingSession.id ? { ...s, is_active: true } : { ...s, is_active: false });
      }
      showToast("Academic session updated successfully!");
    } else {
      // Create
      const newSession: any = {
        id: `sess_${Date.now()}`,
        session_year: sessionForm.session_year,
        current_term: sessionForm.current_term,
        is_active: sessionForm.is_active
      };
      if (newSession.is_active) {
        updatedSessions = updatedSessions.map(s => ({ ...s, is_active: false }));
      }
      // If there are no active sessions, make this one active
      if (!updatedSessions.some(s => s.is_active)) {
        newSession.is_active = true;
      }
      updatedSessions.push(newSession);
      showToast("Academic session created successfully!");
    }

    updateState({ ...state, sessions: updatedSessions });
    setShowSessionModal(false);
    setEditingSession(null);
    setSessionForm({ session_year: '', current_term: 'First Term', is_active: false });
  };

  const handleSetSessionActive = (sessionId: string) => {
    const updatedSessions = state.sessions.map(s => s.id === sessionId ? { ...s, is_active: true } : { ...s, is_active: false });
    updateState({ ...state, sessions: updatedSessions });
    const target = state.sessions.find(s => s.id === sessionId);
    showToast(`Active term assigned to: ${target?.session_year} — ${target?.current_term}`);
  };

  const handleDeleteSession = (sessionId: string) => {
    const target = state.sessions.find(s => s.id === sessionId);
    if (!target) return;
    if (state.sessions.length <= 1) {
      showToast("Cannot delete the only session configuration!");
      return;
    }
    if (target.is_active) {
      showToast("Cannot delete the active academic session! Activate another session first.");
      return;
    }
    if (!confirm(`Are you sure you want to delete session "${target.session_year}"?`)) return;

    const updatedSessions = state.sessions.filter(s => s.id !== sessionId);
    updateState({ ...state, sessions: updatedSessions });
    showToast("Academic session deleted successfully.");
  };

  // NOTIFICATION MANAGEMENT
  const handleMarkNotificationRead = (notifId: string) => {
    const updated = (state.notifications || []).map(n => n.id === notifId ? { ...n, is_read: true } : n);
    updateState({ ...state, notifications: updated });
  };

  const handleMarkAllNotificationsRead = () => {
    const currentUserId = state.currentUser?.id || 'usr_admin';
    const updated = (state.notifications || []).map(n => {
      const isForMe = n.to_user === 'all' || n.to_user === currentUserId;
      if (isForMe) {
        return { ...n, is_read: true };
      }
      return n;
    });
    updateState({ ...state, notifications: updated });
    showToast("All notifications marked as read.");
  };

  const handleBroadcastNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newNotificationMsg.trim()) {
      showToast("Please enter a message!");
      return;
    }
    const newNotif: any = {
      id: `not_${Date.now()}`,
      from_user: state.currentUser?.id || 'usr_admin',
      to_user: newNotificationTo,
      message: newNotificationMsg.trim(),
      is_read: false,
      created_at: new Date().toISOString()
    };
    updateState({
      ...state,
      notifications: [newNotif, ...(state.notifications || [])]
    });
    showToast("Notification dispatched successfully!");
    setNewNotificationMsg('');
    setShowBroadcastModal(false);
  };

  const handleAddTeacherAssignment = (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!editingTeacher || !teacherAssignClassId || !teacherAssignSubjectId) {
      alert("Please select both a class and a subject.");
      return;
    }

    const activeSession = state.sessions.find(s => s.is_active);
    const year = activeSession?.session_year || '2024/2025';
    const term = activeSession?.current_term || 'First Term';

    const exists = state.subjectTeachers.some(
      asg => asg.teacher_id === editingTeacher.user_id &&
             asg.class_id === teacherAssignClassId &&
             asg.subject_id === teacherAssignSubjectId &&
             asg.session_year === year &&
             asg.term === term
    );

    if (exists) {
      alert("This subject and class combination is already assigned to this teacher.");
      return;
    }

    const newAsg: any = {
      id: `st_${Date.now()}`,
      teacher_id: editingTeacher.user_id,
      subject_id: teacherAssignSubjectId,
      class_id: teacherAssignClassId,
      session_year: year,
      term: term
    };

    updateState({ ...state, subjectTeachers: [...state.subjectTeachers, newAsg] });
    showToast("Subject & class assigned to teacher successfully!");
    setTeacherAssignClassId('');
    setTeacherAssignSubjectId('');
  };

  const handleRemoveTeacherAssignment = (asgId: string) => {
    const updated = state.subjectTeachers.filter(st => st.id !== asgId);
    updateState({ ...state, subjectTeachers: updated });
    showToast("Subject assignment removed.");
  };

  // GRADING SCALE CRUD
  const handleSaveGradingScale = (e: React.FormEvent) => {
    e.preventDefault();
    if (editingGradingScale) {
      const updatedScales = state.gradingScales.map(s => s.id === editingGradingScale.id ? { ...s, scale_name: gradingScaleForm.scale_name, description: gradingScaleForm.description } : s);
      updateState({ ...state, gradingScales: updatedScales });
      showToast("Grading scale updated successfully!");
    } else {
      const newScale: GradingScale = {
        id: `scl_${Date.now()}`,
        scale_name: gradingScaleForm.scale_name,
        scale_type: gradingScaleForm.scale_type,
        description: gradingScaleForm.description,
        created_by: state.currentUser?.id || 'usr_admin',
        created_at: new Date().toISOString()
      };
      updateState({ ...state, gradingScales: [...state.gradingScales, newScale] });
      showToast("Grading scale created successfully!");
    }
    setShowGradingModal(false);
    setEditingGradingScale(null);
  };

  const handleDeleteGradingScale = (scaleId: string) => {
    if (!confirm("Are you sure you want to delete this grading scale? All associated grade bands/traits and class assignments will be deleted.")) return;
    const updatedScales = state.gradingScales.filter(s => s.id !== scaleId);
    const updatedBands = state.academicBands.filter(b => b.scale_id !== scaleId);
    const updatedBhRatings = state.behaviourRatings.filter(r => r.scale_id !== scaleId);
    const updatedBhTraits = state.behaviourTraits.filter(t => t.scale_id !== scaleId);
    const updatedSkRatings = state.skillsRatings.filter(r => r.scale_id !== scaleId);
    const updatedSkTraits = state.skillsTraits.filter(t => t.scale_id !== scaleId);
    const updatedAssignments = state.gradingAssignments.filter(a => a.academic_scale_id !== scaleId && a.behaviour_scale_id !== scaleId && a.skills_scale_id !== scaleId);

    updateState({
      ...state,
      gradingScales: updatedScales,
      academicBands: updatedBands,
      behaviourRatings: updatedBhRatings,
      behaviourTraits: updatedBhTraits,
      skillsRatings: updatedSkRatings,
      skillsTraits: updatedSkTraits,
      gradingAssignments: updatedAssignments
    });
    showToast("Grading scale deleted successfully.");
  };

  const handleSaveScaleAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    const existingIndex = state.gradingAssignments.findIndex(
      a => a.class_id === assignForm.class_id &&
           a.session_year === (state.sessions.find(s => s.is_active)?.session_year || '2024/2025') &&
           a.term === (state.sessions.find(s => s.is_active)?.current_term || 'First Term')
    );

    const newAsg: ClassGradingAssignment = {
      id: existingIndex >= 0 ? state.gradingAssignments[existingIndex].id : `asg_${Date.now()}`,
      class_id: assignForm.class_id,
      academic_scale_id: assignForm.academic_scale_id,
      behaviour_scale_id: assignForm.behaviour_scale_id,
      skills_scale_id: assignForm.skills_scale_id,
      session_year: state.sessions.find(s => s.is_active)?.session_year || '2024/2025',
      term: state.sessions.find(s => s.is_active)?.current_term || 'First Term'
    };

    let updatedAssignments = [...state.gradingAssignments];
    if (existingIndex >= 0) {
      updatedAssignments[existingIndex] = newAsg;
    } else {
      updatedAssignments.push(newAsg);
    }

    updateState({ ...state, gradingAssignments: updatedAssignments });
    showToast("Grading scale assignment saved!");
    setShowAssignScaleModal(false);
  };

  // GRADE BAND ACTIONS
  const handleAddGradeBand = (scaleId: string) => {
    const defaultBand: AcademicGradeBand = {
      id: `band_${Date.now()}`,
      scale_id: scaleId,
      min_score: 0,
      max_score: 100,
      letter_grade: "C6",
      grade_remark: "Credit",
      grade_point: 2.0,
      sort_order: state.academicBands.filter(b => b.scale_id === scaleId).length + 1
    };
    updateState({ ...state, academicBands: [...state.academicBands, defaultBand] });
    showToast("New grade band row added!");
  };

  const handleUpdateGradeBand = (bandId: string, updatedFields: Partial<AcademicGradeBand>) => {
    const updated = state.academicBands.map(b => b.id === bandId ? { ...b, ...updatedFields } : b);
    updateState({ ...state, academicBands: updated });
  };

  const handleDeleteGradeBand = (bandId: string) => {
    const updated = state.academicBands.filter(b => b.id !== bandId);
    updateState({ ...state, academicBands: updated });
    showToast("Grade band deleted.");
  };

  // BEHAVIOUR & SKILLS TRAIT ACTIONS
  const handleAddBehaviourTrait = (scaleId: string, traitName: string) => {
    if (!traitName) return;
    const newTrait: BehaviourTrait = {
      id: `bt_${Date.now()}`,
      scale_id: scaleId,
      trait_name: traitName,
      sort_order: state.behaviourTraits.filter(t => t.scale_id === scaleId).length + 1
    };
    updateState({ ...state, behaviourTraits: [...state.behaviourTraits, newTrait] });
    showToast("Behaviour trait added!");
  };

  const handleDeleteBehaviourTrait = (traitId: string) => {
    const updated = state.behaviourTraits.filter(t => t.id !== traitId);
    updateState({ ...state, behaviourTraits: updated });
    showToast("Behaviour trait removed.");
  };

  const handleAddSkillsTrait = (scaleId: string, traitName: string) => {
    if (!traitName) return;
    const newTrait: SkillsTrait = {
      id: `st_${Date.now()}`,
      scale_id: scaleId,
      trait_name: traitName,
      sort_order: state.skillsTraits.filter(t => t.scale_id === scaleId).length + 1
    };
    updateState({ ...state, skillsTraits: [...state.skillsTraits, newTrait] });
    showToast("Psychomotor trait added!");
  };

  const handleDeleteSkillsTrait = (traitId: string) => {
    const updated = state.skillsTraits.filter(t => t.id !== traitId);
    updateState({ ...state, skillsTraits: updated });
    showToast("Psychomotor trait removed.");
  };

  // ISSUE BORROW
  const handleSaveBorrow = (e: React.FormEvent) => {
    e.preventDefault();
    const targetBook = state.books.find(b => b.id === borrowForm.book_id);
    if (!targetBook || targetBook.available_quantity <= 0) {
      alert("Book is currently unavailable in library shelf!");
      return;
    }

    const today = new Date();
    const due = new Date();
    due.setDate(today.getDate() + 14); // 2 weeks due

    const newBorrow: LibraryBorrowing = {
      id: `bor_${Date.now()}`,
      book_id: borrowForm.book_id,
      borrower_id: borrowForm.borrower_id,
      borrower_type: borrowForm.borrower_type as any,
      borrow_date: today.toISOString().split('T')[0],
      due_date: due.toISOString().split('T')[0],
      fine_per_day: state.settings.library_fine_per_day,
      total_fine: 0,
      status: 'borrowed',
      issued_by: state.currentUser?.id || 'usr_librarian'
    };

    const updatedBooks = state.books.map(b => b.id === borrowForm.book_id ? { ...b, available_quantity: b.available_quantity - 1 } : b);

    updateState({ ...state, borrowings: [...state.borrowings, newBorrow], books: updatedBooks });
    showToast("Library book checked out!");
    setShowBorrowModal(false);
  };

  const handleReturnBook = (borId: string) => {
    const borrow = state.borrowings.find(b => b.id === borId);
    if (!borrow) return;

    const todayStr = new Date().toISOString().split('T')[0];
    const due = new Date(borrow.due_date);
    const today = new Date(todayStr);

    let fine = 0;
    if (today > due) {
      const diffTime = Math.abs(today.getTime() - due.getTime());
      const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
      fine = diffDays * borrow.fine_per_day;
    }

    const updatedBorrowings = state.borrowings.map(b => b.id === borId ? { ...b, status: 'returned' as const, return_date: todayStr, total_fine: fine } : b);
    const updatedBooks = state.books.map(b => b.id === borrow.book_id ? { ...b, available_quantity: b.available_quantity + 1 } : b);

    updateState({ ...state, borrowings: updatedBorrowings, books: updatedBooks });
    showToast(`Book returned successfully! ${fine > 0 ? `Late Fine: ₦${fine}` : 'No fine'}`);
  };

  // TRIGGER POSITION RESULT GENERATION
  const handleTriggerResults = (classId: string) => {
    const activeSession = state.sessions.find(s => s.is_active);
    if (!activeSession) return;

    try {
      const updatedState = generateClassResults(classId, activeSession.current_term, activeSession.session_year, state);
      updateState(updatedState);
      showToast(`Results generated, averages computed, and rankings assigned for class!`);
    } catch (e: any) {
      alert(e.message);
    }
  };

  const handleUpdateSingleRemark = (resultId: string, type: 'class_teacher_remark' | 'principal_remark', value: string) => {
    const updatedResults = state.results.map(r => r.id === resultId ? { ...r, [type]: value } : r);
    updateState({ ...state, results: updatedResults });
  };

  const handleDownloadRemarksTemplate = (classId: string) => {
    const cls = state.classes.find(c => c.id === classId);
    if (!cls) return;

    const headers = ['Admission Number', 'Student Name', 'Class Teacher Remark', 'Principal Remark'];
    const classResults = state.results.filter(r => r.class_id === classId);
    const studentsList = state.students.filter(s => s.class_id === classId && s.status === 'active');

    const rows = studentsList.map(st => {
      const user = state.users.find(u => u.id === st.user_id);
      const res = classResults.find(r => r.student_id === st.id);
      return [
        st.admission_number,
        user?.full_name || '',
        res?.class_teacher_remark || '',
        res?.principal_remark || ''
      ];
    });

    downloadCSV(`${cls.class_name}_Remarks_Template.csv`, headers, rows);
  };

  const handleUploadRemarksCSV = (e: React.ChangeEvent<HTMLInputElement>, classId: string) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = parseCSV(text);
        if (lines.length < 2) {
          alert("CSV is empty or invalid.");
          return;
        }

        const headers = lines[0];
        const dataRows = lines.slice(1);

        const admIndex = headers.findIndex(h => h.toLowerCase().includes('admission'));
        const teacherRemarkIndex = headers.findIndex(h => h.toLowerCase().includes('teacher'));
        const principalRemarkIndex = headers.findIndex(h => h.toLowerCase().includes('principal'));

        if (admIndex === -1) {
          alert("Could not find 'Admission Number' column in the uploaded CSV.");
          return;
        }

        const updatedResults = [...state.results];

        dataRows.forEach(row => {
          const admNo = row[admIndex]?.trim();
          if (!admNo) return;

          const student = state.students.find(s => s.admission_number.toLowerCase() === admNo.toLowerCase());
          if (!student) return;

          let res = updatedResults.find(r => r.student_id === student.id && r.class_id === classId);
          if (!res) {
            const activeSession = state.sessions.find(s => s.is_active);
            if (!activeSession) return;
            const resId = `res_${classId}_${student.id}_${Date.now()}`;
            const draftResult: Result = {
              id: resId,
              student_id: student.id,
              class_id: classId,
              term: activeSession.current_term,
              session_year: activeSession.session_year,
              total_score: 0,
              average: 0,
              position: 0,
              class_teacher_remark: '',
              principal_remark: '',
              next_term_begins: '12/09/2026',
              date_generated: formatDateNigerian(new Date().toISOString()),
              is_published: true
            };
            updatedResults.push(draftResult);
            res = draftResult;
          }

          if (teacherRemarkIndex !== -1 && row[teacherRemarkIndex] !== undefined) {
            res.class_teacher_remark = row[teacherRemarkIndex];
          }
          if (principalRemarkIndex !== -1 && row[principalRemarkIndex] !== undefined) {
            res.principal_remark = row[principalRemarkIndex];
          }
        });

        updateState({ ...state, results: updatedResults });
        showToast("Remarks (Teacher and Principal) imported successfully for the selected class!");
      } catch (err) {
        alert("Error parsing CSV: " + (err as Error).message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // Calculations for dashboard counters
  const totalStudents = state.students.length;
  const totalTeachers = state.teachers.length;
  const totalClasses = state.classes.length;
  const totalBooks = state.books.reduce((acc, curr) => acc + curr.quantity, 0);

  const totalCollectedFees = state.payments.reduce((acc, curr) => acc + curr.amount_paid, 0);
  const totalExpenses = state.expenses.reduce((acc, curr) => acc + curr.amount, 0);

  // Print Preview Handlers
  if (selectedPaymentForReceipt) {
    const student = state.students.find(s => s.id === selectedPaymentForReceipt.student_id)!;
    const studentUser = state.users.find(u => u.id === student.user_id)!;
    const classroom = state.classes.find(c => c.id === student.class_id)!;
    const fee = state.fees.find(f => f.id === selectedPaymentForReceipt.fee_id)!;
    const recorder = state.users.find(u => u.id === selectedPaymentForReceipt.recorded_by) || state.users[0];

    return (
      <ReceiptPrintout
        payment={selectedPaymentForReceipt}
        student={student}
        studentUser={studentUser}
        classroom={classroom}
        fee={fee}
        settings={state.settings}
        recorder={recorder}
        onClose={() => setSelectedPaymentForReceipt(null)}
      />
    );
  }

  if (selectedBroadsheetClassId) {
    const activeSession = state.sessions.find(s => s.is_active)!;
    return (
      <BroadsheetView
        classId={selectedBroadsheetClassId}
        term={activeSession.current_term}
        sessionYear={activeSession.session_year}
        state={state}
        onClose={() => setSelectedBroadsheetClassId('')}
        isAdmin={true}
      />
    );
  }

  if (batchPrintClassId) {
    return (
      <BatchReportCardPrintout
        classId={batchPrintClassId}
        state={state}
        onClose={() => setBatchPrintClassId('')}
      />
    );
  }

  if (selectedStudentForReportCard) {
    const student = selectedStudentForReportCard;
    const studentUser = state.users.find(u => u.id === student.user_id)!;
    const classroom = state.classes.find(c => c.id === student.class_id)!;
    const activeSession = state.sessions.find(s => s.is_active)!;

    const result = state.results.find(
      r => r.student_id === student.id &&
           r.class_id === classroom.id &&
           r.term === activeSession.current_term &&
           r.session_year === activeSession.session_year
    ) || null;

    const classSubjects = state.subjects.filter(s => s.class_id === classroom.id);
    const classScores = state.scores.filter(s => s.student_id === student.id && s.class_id === classroom.id);
    const classCaStructures = state.caStructures.filter(ca => ca.class_id === classroom.id);

    const assignment = state.gradingAssignments.find(
      a => a.class_id === classroom.id &&
           a.term === activeSession.current_term &&
           a.session_year === activeSession.session_year
    );

    const academicScaleId = assignment?.academic_scale_id || 'scl_acad_sec';

    const bhGrade = state.behaviourGrades.find(
      bg => bg.student_id === student.id &&
            bg.term === activeSession.current_term &&
            bg.session_year === activeSession.session_year
    ) || null;

    const bhEntries = bhGrade ? state.behaviourGradeEntries.filter(e => e.behaviour_grade_id === bhGrade.id) : [];

    const skGrade = state.skillsGrades.find(
      sg => sg.student_id === student.id &&
            sg.term === activeSession.current_term &&
            sg.session_year === activeSession.session_year
    ) || null;

    const skEntries = skGrade ? state.skillsGradeEntries.filter(e => e.skills_grade_id === skGrade.id) : [];

    return (
      <ReportCardPrintout
        student={student}
        studentUser={studentUser}
        classroom={classroom}
        result={result}
        settings={state.settings}
        subjects={classSubjects}
        scores={classScores}
        scoreEntries={state.scoreEntries}
        caStructures={classCaStructures}
        academicScaleId={academicScaleId}
        academicBands={state.academicBands}
        behaviourGrade={bhGrade}
        behaviourEntries={bhEntries}
        behaviourTraits={state.behaviourTraits.filter(t => t.scale_id === assignment?.behaviour_scale_id)}
        behaviourOptions={state.behaviourRatings}
        skillsGrade={skGrade}
        skillsEntries={skEntries}
        skillsTraits={state.skillsTraits.filter(t => t.scale_id === assignment?.skills_scale_id)}
        skillsOptions={state.skillsRatings}
        attendanceRecords={state.attendance}
        onClose={() => setSelectedStudentForReportCard(null)}
      />
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-emerald-950 text-white flex flex-col justify-between h-screen sticky top-0 overflow-y-auto shrink-0 scrollbar-none">
        <div className="p-4 border-b border-emerald-900">
          <div className="flex items-center gap-2.5">
            {state.settings?.school_logo ? (
              <img 
                src={state.settings.school_logo} 
                alt="School Logo" 
                className="h-10 w-10 object-contain rounded-lg shadow-md bg-white p-0.5" 
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-10 w-10 bg-white rounded-lg flex items-center justify-center text-emerald-950 font-black text-lg shadow-md font-mono">
                {state.settings?.school_name?.substring(0, 2).toUpperCase() || 'NG'}
              </div>
            )}
            <div>
              <h2 className="text-xs font-black leading-none uppercase tracking-wider">Admin Central</h2>
              <p className="text-[10px] text-emerald-300 font-bold mt-1.5 max-w-[140px] truncate leading-tight">
                {state.settings?.school_name || "Government College"}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard', icon: Shield },
            { id: 'students', label: 'Students', icon: Users },
            { id: 'teachers', label: 'Teachers', icon: BookOpen },
            { id: 'classes', label: 'School Classes', icon: GraduationCap },
            { id: 'subjects', label: 'Manage Subjects', icon: Layers },
            { id: 'promotions', label: 'Promotions & Grad', icon: Award },
            { id: 'timetables', label: 'School Timetable', icon: Calendar },
            { id: 'exams', label: 'Exam Timetable', icon: Layers },
            { id: 'grading', label: 'Grading Scales', icon: Percent },
            { id: 'ca', label: 'CA Structures', icon: Clipboard },
            { id: 'results', label: 'Generate Results', icon: CheckCircle },
            { id: 'admissions', label: 'Admission Applications', icon: Clipboard },
            { id: 'finance', label: 'Finance Bursary', icon: DollarSign },
            { id: 'library', label: 'School Library', icon: Book },
            { id: 'settings', label: 'System Settings', icon: Settings },
            { id: 'web_settings', label: 'School Website Settings', icon: Globe },
            { id: 'paystack', label: 'Paystack Gateway', icon: CreditCard },
            { id: 'chat', label: 'Internal Messages', icon: MessageSquare }
          ].map(tab => {
            const Icon = tab.icon;
            const isChat = tab.id === 'chat';
            const isAdmissions = tab.id === 'admissions';
            const unreadCount = isChat 
              ? (state.chatMessages || []).filter(m => m.recipient_id === state.currentUser?.id && !m.is_read).length 
              : isAdmissions
              ? (state.notifications || []).filter(n => n.type === 'admission' && !n.read).length
              : 0;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'admissions') {
                    // Mark admissions notifications as read
                    const hasUnread = (state.notifications || []).some((n: any) => n.type === 'admission' && !n.read);
                    if (hasUnread) {
                      const updatedNotifications = (state.notifications || []).map((n: any) => 
                        n.type === 'admission' ? { ...n, read: true } : n
                      );
                      updateState({
                        ...state,
                        notifications: updatedNotifications
                      });
                    }
                  }
                }}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  activeTab === tab.id ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </div>
                {unreadCount > 0 && (
                  <span className="bg-rose-500 text-white font-extrabold text-[9px] px-1.5 py-0.2 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
        </nav>

        {/* User Profile Footer */}
        <div className="p-4 border-t border-emerald-900 bg-emerald-950/40">
          <div className="flex items-center gap-3 mb-3">
            <div className="h-9 w-9 rounded-full bg-emerald-800 border border-emerald-700 flex items-center justify-center text-emerald-100 font-bold uppercase text-sm shrink-0">
              {state.currentUser?.full_name?.substring(0, 2) || 'US'}
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-xs font-black text-white truncate">{state.currentUser?.full_name}</p>
              <p className="text-[10px] text-emerald-300 font-medium capitalize">
                {state.currentUser?.role === 'accountant' ? 'Bursar' : state.currentUser?.role}
              </p>
            </div>
          </div>
          <div className="flex gap-2 text-[10px]">
            <button 
              onClick={() => setShowProfileModal(true)} 
              className="flex-1 bg-emerald-800 hover:bg-emerald-700 text-white font-bold py-1.5 px-2 rounded text-center transition-all flex items-center justify-center gap-1"
            >
              <UserIcon size={12} />
              <span>View Profile</span>
            </button>
            <button 
              onClick={() => onSwitchRole('login')} 
              className="flex-1 bg-rose-900 hover:bg-rose-800 text-rose-100 font-bold py-1.5 px-2 rounded text-center transition-all flex items-center justify-center gap-1"
            >
              <LogOut size={12} />
              <span>Logout</span>
            </button>
          </div>
        </div>
      </aside>

      {/* Main Workspace */}
      <main className="flex-1 flex flex-col min-h-screen">
        {/* Top Header */}
        <header className="h-16 bg-white border-b border-slate-200 flex items-center justify-between px-6 shadow-sm">
          <div className="flex items-center gap-3">
            <Calendar size={18} className="text-slate-400" />
            <span className="text-xs font-bold text-slate-700">
              Active Academic Term: <span className="text-emerald-800 bg-emerald-50 px-2.5 py-1 rounded-full">{(state.sessions.find(s => s.is_active) || state.sessions[0]).session_year} — {(state.sessions.find(s => s.is_active) || state.sessions[0]).current_term}</span>
            </span>
          </div>
          {(() => {
            const currentUserId = state.currentUser?.id || 'usr_admin';
            const myNotifications = (state.notifications || []).filter(n => n.to_user === 'all' || n.to_user === currentUserId);
            const unreadCount = myNotifications.filter(n => !n.is_read).length;
            return (
              <div className="flex items-center gap-4">
                {/* Notification Bell */}
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-all relative"
                    title="Notifications"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[8px] font-black animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 p-4 space-y-3 animate-fade-in">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                        <span className="text-[11px] font-black uppercase text-slate-800">My Notifications</span>
                        <div className="flex gap-2">
                          <button
                            onClick={() => setShowBroadcastModal(true)}
                            className="text-[9px] font-bold text-emerald-800 hover:underline"
                          >
                            Broadcast
                          </button>
                          <button
                            onClick={handleMarkAllNotificationsRead}
                            className="text-[9px] font-bold text-slate-500 hover:underline"
                          >
                            Mark all Read
                          </button>
                        </div>
                      </div>

                      <div className="max-h-60 overflow-y-auto space-y-2.5">
                        {myNotifications.length === 0 ? (
                          <div className="text-center py-6 text-[10px] text-slate-400 font-bold italic">
                            No notifications found.
                          </div>
                        ) : (
                          myNotifications.map(n => (
                            <div
                              key={n.id}
                              onClick={() => handleMarkNotificationRead(n.id)}
                              className={`p-2.5 rounded-lg border text-left cursor-pointer transition-colors ${
                                n.is_read
                                  ? 'bg-slate-50/50 border-slate-100 text-slate-500'
                                  : 'bg-emerald-50/30 border-emerald-100 text-slate-800 font-medium'
                              }`}
                            >
                              <p className="text-[11px] leading-relaxed">{n.message}</p>
                              <div className="flex justify-between items-center mt-1.5 text-[8px] text-slate-400 font-bold">
                                <span>{new Date(n.created_at).toLocaleDateString()}</span>
                                {!n.is_read && <span className="text-emerald-700 uppercase">New</span>}
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    </div>
                  )}
                </div>

                <div className="text-right">
                  <span className="text-xs font-black block text-slate-800">{state.currentUser?.full_name}</span>
                  <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Administrator</span>
                </div>
                {onChangePassword && (
                  <button 
                    onClick={onChangePassword} 
                    className="text-xs font-bold text-slate-600 hover:bg-slate-50 px-2.5 py-1.5 rounded-lg transition-all border border-slate-200 flex items-center gap-1.5"
                    title="Change Password"
                  >
                    <Key size={12} className="text-emerald-600" />
                    <span>Password</span>
                  </button>
                )}
                <button onClick={() => onSwitchRole('login')} className="text-xs font-bold text-red-600 hover:bg-red-50 px-3 py-1.5 rounded-lg transition-all border border-red-100">
                  Logout
                </button>
              </div>
            );
          })()}
        </header>

        {/* Workspace Panels */}
        <div className="p-6 flex-1 overflow-y-auto">
          {toastMessage && (
            <div className="mb-4 bg-emerald-850 text-white text-xs font-bold p-3 rounded-lg flex items-center gap-2 shadow-md animate-fade-in">
              <CheckCircle size={16} />
              <span>{toastMessage}</span>
            </div>
          )}

          {/* TAB 1: DASHBOARD */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6">
              {/* Stat Boxes */}
              <div className="grid grid-cols-4 gap-6">
                {[
                  { title: "Total Students", count: totalStudents, desc: "Enrolled active pupils", icon: Users, color: "border-l-indigo-600" },
                  { title: "Staff Teachers", count: totalTeachers, desc: "Academic staff", icon: BookOpen, color: "border-l-emerald-600" },
                  { title: "Total Classes", count: totalClasses, desc: "Rooms & Arm sets", icon: GraduationCap, color: "border-l-amber-600" },
                  { title: "Library Catalog", count: totalBooks, desc: "Catalog books", icon: Book, color: "border-l-teal-600" }
                ].map((stat, i) => {
                  const Icon = stat.icon;
                  return (
                    <div key={i} className={`bg-white p-5 rounded-xl border border-slate-200 shadow-sm border-l-4 ${stat.color}`}>
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block">{stat.title}</span>
                          <span className="text-2xl font-black text-slate-800 mt-1 block">{stat.count}</span>
                        </div>
                        <div className="p-2.5 bg-slate-50 rounded-lg text-slate-500">
                          <Icon size={18} />
                        </div>
                      </div>
                      <span className="text-[10px] font-semibold text-slate-500 block mt-2">{stat.desc}</span>
                    </div>
                  );
                })}
              </div>

              {/* Income Overview Widget */}
              <div className="grid grid-cols-3 gap-6">
                <div className="col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <h3 className="text-xs font-black uppercase text-slate-700 mb-4 tracking-wider">Term Bursary Accounts Overview</h3>
                  <div className="grid grid-cols-3 gap-4 text-center mb-6">
                    <div className="bg-emerald-50/50 p-4 rounded-lg border border-emerald-100">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Termly Fees Received</span>
                      <span className="text-lg font-bold text-emerald-800 block mt-1">{formatNaira(totalCollectedFees)}</span>
                    </div>
                    <div className="bg-red-50/50 p-4 rounded-lg border border-red-100">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Termly Expenses Paid</span>
                      <span className="text-lg font-bold text-red-700 block mt-1">{formatNaira(totalExpenses)}</span>
                    </div>
                    <div className="bg-slate-50 p-4 rounded-lg border border-slate-200">
                      <span className="text-[10px] text-slate-500 font-bold uppercase block">Bursary Running Surplus</span>
                      <span className={`text-lg font-bold block mt-1 ${totalCollectedFees - totalExpenses >= 0 ? 'text-emerald-800' : 'text-red-700'}`}>
                        {formatNaira(totalCollectedFees - totalExpenses)}
                      </span>
                    </div>
                  </div>

                  <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">Recent School Expenses</h4>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                        <th className="p-2">Title</th>
                        <th className="p-2 text-right">Amount</th>
                        <th className="p-2">Category</th>
                        <th className="p-2">Date Logged</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.expenses.slice(0, 3).map(exp => (
                        <tr key={exp.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                          <td className="p-2 text-slate-700">{exp.expense_title}</td>
                          <td className="p-2 text-right text-red-600 font-mono">{formatNaira(exp.amount)}</td>
                          <td className="p-2"><span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">{exp.category}</span></td>
                          <td className="p-2 text-slate-500 font-medium">{formatDateNigerian(exp.payment_date)}</td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col justify-between">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700 mb-4 tracking-wider">Librarian Desk</h3>
                    <div className="space-y-3">
                      <div className="flex justify-between text-xs font-semibold py-2 border-b border-slate-100">
                        <span className="text-slate-500">Catalogued Books</span>
                        <span className="text-slate-800 font-bold">{state.books.length} categories</span>
                      </div>
                      <div className="flex justify-between text-xs font-semibold py-2 border-b border-slate-100">
                        <span className="text-slate-500">Currently On Loan</span>
                        <span className="text-slate-800 font-bold">
                          {state.borrowings.filter(b => b.status === 'borrowed').length} books
                        </span>
                      </div>
                      <div className="flex justify-between text-xs font-semibold py-2">
                        <span className="text-slate-500">Overdue Reminders</span>
                        <span className="text-red-600 font-bold">
                          {state.borrowings.filter(b => b.status === 'overdue').length} violations
                        </span>
                      </div>
                    </div>
                  </div>
                  <div className="bg-emerald-50 p-4 rounded-lg border border-emerald-100 text-xs">
                    <span className="font-bold text-emerald-950 block">Late Returns Policy</span>
                    <p className="text-gray-600 mt-1 leading-relaxed">Late returns attract an automatic fine of <strong>{formatNaira(state.settings.library_fine_per_day)}/day</strong>.</p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: STUDENTS */}
          {activeTab === 'students' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              {/* SUB-TABS SELECTOR */}
              <div className="flex gap-4 border-b border-slate-100 pb-3 mb-4">
                <button
                  type="button"
                  onClick={() => setStudentSubTab('directory')}
                  className={`text-xs font-black uppercase pb-1.5 transition-all border-b-2 ${
                    studentSubTab === 'directory' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Students Directory
                </button>
                <button
                  type="button"
                  onClick={() => setStudentSubTab('behaviour')}
                  className={`text-xs font-black uppercase pb-1.5 transition-all border-b-2 ${
                    studentSubTab === 'behaviour' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Behavior Incident Logs ({ (state.behaviourLogs || []).length })
                </button>
                <button
                  type="button"
                  onClick={() => setStudentSubTab('bulk-import')}
                  className={`text-xs font-black uppercase pb-1.5 transition-all border-b-2 ${
                    studentSubTab === 'bulk-import' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Bulk Import Students
                </button>
              </div>

              {studentSubTab === 'behaviour' ? (
                <div className="space-y-4 animate-fade-in">
                  <div className="flex justify-between items-center bg-slate-50 p-4 rounded-lg border border-slate-200">
                    <div>
                      <h4 className="text-xs font-black uppercase text-slate-700">School-Wide Behaviour Logs</h4>
                      <p className="text-xs text-slate-400 font-semibold mt-1">Review student performance and behavior reports logged by teachers</p>
                    </div>
                  </div>

                  <div className="space-y-3">
                    {!(state.behaviourLogs || []).length ? (
                      <div className="p-8 text-center text-slate-400 font-medium italic bg-slate-50/50 rounded-lg border border-slate-100">
                        No behaviour incidents or achievements logged in the system yet.
                      </div>
                    ) : (
                      (state.behaviourLogs || []).map(log => {
                        const s = state.students.find(stu => stu.id === log.student_id);
                        const su = state.users.find(u => u.id === s?.user_id);
                        const c = state.classes.find(cls => cls.id === log.class_id);
                        const tu = state.users.find(u => u.id === log.logged_by);
                        const isPositive = log.behavior_type === 'positive';

                        return (
                          <div key={log.id} className="p-3 bg-white border border-slate-200 rounded-lg flex justify-between items-start gap-4 hover:border-slate-300 transition-all text-xs font-semibold">
                            <div className="space-y-1">
                              <div className="flex items-center gap-2 flex-wrap">
                                <span className="font-extrabold text-slate-900">{su?.full_name || 'Student'}</span>
                                <span className="text-[10px] text-slate-400 font-mono">({s?.admission_number})</span>
                                <span className="text-slate-500 bg-slate-100 px-1.5 py-0.5 rounded text-[10px]">{c?.class_name}</span>
                                <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                  isPositive ? 'bg-emerald-100 text-emerald-850' : 'bg-red-100 text-red-800'
                                }`}>
                                  {log.category}
                                </span>
                              </div>
                              <p className="text-slate-600 italic">"{log.comment}"</p>
                              <div className="text-[10px] text-slate-400 font-semibold">
                                Term: {log.term} ({log.session_year}) &bull; Logged by: {tu?.full_name || 'Teacher'}
                              </div>
                            </div>
                            <div className="text-right flex flex-col justify-between items-end">
                              <span className="text-[9px] text-slate-400 font-mono font-bold block mb-2">{formatDateNigerian(log.created_at)}</span>
                              <button
                                type="button"
                                onClick={() => {
                                  if (confirm("Are you sure you want to delete this behaviour report?")) {
                                    updateState({
                                      ...state,
                                      behaviourLogs: (state.behaviourLogs || []).filter(l => l.id !== log.id)
                                    });
                                    showToast("Behaviour report deleted.");
                                  }
                                }}
                                className="text-red-600 hover:text-red-850 text-[10px] font-bold"
                              >
                                Delete Log
                              </button>
                            </div>
                          </div>
                        );
                      })
                    )}
                  </div>
                </div>
              ) : studentSubTab === 'bulk-import' ? (
                <div className="space-y-6 animate-fade-in text-xs font-semibold">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <h4 className="text-xs font-black uppercase text-slate-700">Student Profiles Bulk Import</h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Download the CSV template, add your student rows column-by-column, and upload it below. 
                        If classrooms specified do not exist, they will be automatically created!
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadStudentTemplate}
                      className="flex items-center gap-1.5 px-3 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded font-bold text-xs transition-all shadow-sm"
                    >
                      <Download size={14} /> Download CSV Template
                    </button>
                  </div>

                  {/* UPLOADER */}
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center bg-white hover:border-emerald-500 hover:bg-emerald-50/10 transition-all relative">
                    <input
                      type="file"
                      accept=".csv"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const text = event.target?.result as string;
                            if (text) {
                              const parsed = parseCSV(text);
                              if (parsed.length > 0) {
                                const [headers, ...rows] = parsed;
                                setStudentBulkFile(file.name);
                                setStudentBulkHeaders(headers);
                                setStudentBulkRows(rows);
                                autoDetectStudentColumns(headers);
                              } else {
                                alert("The uploaded file appears to be empty.");
                              }
                            }
                          };
                          reader.readAsText(file);
                        }
                      }}
                    />
                    <div className="flex flex-col items-center gap-2">
                      <Upload size={32} className="text-slate-400" />
                      <div>
                        {studentBulkFile ? (
                          <span className="font-extrabold text-emerald-800 text-xs">Selected: {studentBulkFile}</span>
                        ) : (
                          <>
                            <span className="font-extrabold text-slate-700 text-xs">Click to browse</span> or drag and drop your spreadsheet
                          </>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">Only standard CSV files are supported</span>
                    </div>
                  </div>

                  {/* PREVIEW & COLUMN MAPPING SECTION */}
                  {studentBulkRows.length > 0 && (
                    <div className="space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-200 animate-fade-in">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h5 className="text-[11px] font-black uppercase text-slate-700">Map CSV Columns & Preview</h5>
                        <span className="bg-emerald-100 text-emerald-850 px-2 py-0.5 rounded font-bold text-[10px]">
                          {studentBulkRows.length} Row(s) Detected
                        </span>
                      </div>

                      {/* Column Selector Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.keys(studentColumnMap).map((fieldKey) => {
                          const value = studentColumnMap[fieldKey as keyof typeof studentColumnMap];
                          const label = fieldKey.replace(/_/g, ' ').toUpperCase();
                          return (
                            <div key={fieldKey} className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase">{label}</label>
                              <select
                                value={value}
                                onChange={(e) => {
                                  setStudentColumnMap({
                                    ...studentColumnMap,
                                    [fieldKey]: Number(e.target.value)
                                  });
                                }}
                                className="w-full border border-slate-200 p-1.5 rounded bg-white text-[11px] font-semibold"
                              >
                                <option value={-1}>-- Not Provided / Skip --</option>
                                {studentBulkHeaders.map((header, idx) => (
                                  <option key={idx} value={idx}>{header}</option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>

                      {/* DATA PREVIEW TABLE */}
                      <div className="overflow-x-auto max-h-60 border border-slate-200 rounded-lg bg-white">
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 text-[9px] uppercase">
                              <th className="p-2">Row</th>
                              <th className="p-2">Full Name</th>
                              <th className="p-2">Gender</th>
                              <th className="p-2">Classroom</th>
                              <th className="p-2">Guardian</th>
                              <th className="p-2">Contact Info</th>
                              <th className="p-2">Status / Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {studentBulkRows.map((row, idx) => {
                              const m = studentColumnMap;
                              const fullName = m.full_name !== -1 ? row[m.full_name] : '';
                              const gender = m.gender !== -1 ? row[m.gender] : '';
                              const className = m.class_name !== -1 ? row[m.class_name] : '';
                              const parent = m.parent_name !== -1 ? row[m.parent_name] : '';
                              const email = m.email !== -1 ? row[m.email] : '';

                              // Class status
                              const matchedClass = state.classes.find(c => c.class_name.trim().toLowerCase() === (className || '').trim().toLowerCase());
                              const classStatus = className
                                ? matchedClass
                                  ? `Matches ${matchedClass.class_name}`
                                  : `Will Auto-Create Class "${className}"`
                                : "Will place in Unassigned Class";

                              return (
                                <tr key={idx} className="border-b border-slate-100 font-semibold text-slate-700">
                                  <td className="p-2 text-slate-400">#{idx + 1}</td>
                                  <td className="p-2 font-extrabold text-slate-900">{fullName || <span className="text-red-500 italic">Missing!</span>}</td>
                                  <td className="p-2">{gender || 'Male'}</td>
                                  <td className="p-2 text-emerald-850 font-bold">{className || 'Unassigned'}</td>
                                  <td className="p-2 text-slate-500">{parent || 'None'}</td>
                                  <td className="p-2 font-mono text-[10px] text-slate-500">{email || 'None'}</td>
                                  <td className="p-2">
                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                                      !fullName 
                                        ? 'bg-red-100 text-red-850' 
                                        : !className 
                                          ? 'bg-amber-100 text-amber-850' 
                                          : matchedClass 
                                            ? 'bg-emerald-100 text-emerald-850' 
                                            : 'bg-blue-100 text-blue-850'
                                    }`}>
                                      {!fullName ? "Skip (Empty Name)" : classStatus}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* ACTION BUTTON */}
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setStudentBulkRows([]);
                            setStudentBulkHeaders([]);
                            setStudentBulkFile(null);
                          }}
                          className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded font-bold"
                        >
                          Clear Selection
                        </button>
                        <button
                          type="button"
                          onClick={handleProcessStudentImport}
                          className="px-5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded font-bold shadow-md"
                        >
                          Confirm & Import {studentBulkRows.filter(r => r[studentColumnMap.full_name]?.trim()).length} Students
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <>
                  <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Enrolled Students Ledger</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">Add, edit and monitor student profiles</p>
                </div>
                <button
                  onClick={() => {
                    setEditingStudent(null);
                    setStudentForm({
                      full_name: '', username: '', email: '', phone: '', class_id: state.classes[0]?.id || '',
                      gender: 'Male', date_of_birth: '', state_of_origin: 'Lagos State', lga: 'Lagos Island',
                      guardian_name: '', guardian_phone: '', guardian_relationship: 'Father',
                      password: '', photo: ''
                    });
                    setShowStudentModal(true);
                  }}
                  className="flex items-center gap-1 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow-sm"
                >
                  <Plus size={14} />
                  Add New Student
                </button>
              </div>

              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                    <th className="p-3">Adm No</th>
                    <th className="p-3">Name</th>
                    <th className="p-3">Class Assigned</th>
                    <th className="p-3">Guardian Info</th>
                    <th className="p-3">LGA / Origin</th>
                    <th className="p-3 text-center">Result Sheet</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {state.students.map(student => {
                    const user = state.users.find(u => u.id === student.user_id);
                    const classroom = state.classes.find(c => c.id === student.class_id);
                    return (
                      <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                        <td className="p-3 font-mono font-bold text-slate-800">{student.admission_number}</td>
                        <td className="p-3 text-emerald-950 font-bold">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                              {student.photo ? (
                                <img src={student.photo} alt={user?.full_name} className="h-full w-full object-cover" />
                              ) : (
                                <UserIcon size={14} className="text-slate-400" />
                              )}
                            </div>
                            <span>{user?.full_name}</span>
                          </div>
                        </td>
                        <td className="p-3 text-slate-600"><span className="bg-slate-100 px-2.5 py-1 rounded text-[10px] font-bold">{classroom?.class_name || 'Unassigned'}</span></td>
                        <td className="p-3 text-slate-600">
                          <div>{student.guardian_name} ({student.guardian_relationship})</div>
                          <div className="text-[10px] text-slate-400 font-mono">{student.guardian_phone}</div>
                        </td>
                        <td className="p-3 text-slate-500 font-medium">{student.lga}, {student.state_of_origin}</td>
                        <td className="p-3 text-center">
                          <button
                            onClick={() => setSelectedStudentForReportCard(student)}
                            className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-100 rounded text-[10px] font-bold transition-colors"
                          >
                            <Eye size={12} />
                            View Report Card
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => {
                              setEditingStudent(student);
                              setStudentForm({
                                full_name: user?.full_name || '',
                                username: user?.username || '',
                                email: user?.email || '',
                                phone: user?.phone || '',
                                class_id: student.class_id,
                                gender: student.gender,
                                date_of_birth: student.date_of_birth,
                                state_of_origin: student.state_of_origin,
                                lga: student.lga,
                                guardian_name: student.guardian_name,
                                guardian_phone: student.guardian_phone,
                                guardian_relationship: student.guardian_relationship,
                                password: user?.password || '',
                                photo: student.photo || ''
                              });
                              setShowStudentModal(true);
                            }}
                            className="p-1 text-slate-500 hover:text-emerald-700 rounded transition-colors"
                          >
                            <Edit size={14} />
                          </button>
                          <button
                            onClick={() => handleDeleteStudent(student.id)}
                            className="p-1 text-slate-500 hover:text-rose-700 rounded transition-colors ml-1"
                            title="Delete Student"
                          >
                            <Trash2 size={14} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
              </>
              )}

              {/* MODAL FOR STUDENT CRUD */}
              {showStudentModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-xl w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">{editingStudent ? 'Edit Student Details' : 'Register New Student'}</h3>
                    <form onSubmit={handleSaveStudent} className="space-y-4">
                      {/* Photo upload section */}
                      <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-150">
                        <div className="relative h-14 w-14 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden shrink-0">
                          {studentForm.photo ? (
                            <img src={studentForm.photo} alt="Student Preview" className="h-full w-full object-cover" />
                          ) : (
                            <UserIcon size={24} className="text-slate-400" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-500 uppercase block">Student Passport Photo</label>
                          <p className="text-[10px] text-slate-400 font-medium">Upload passport-sized image file (max 2MB).</p>
                          <div className="flex items-center gap-2">
                            <label className="cursor-pointer bg-emerald-850 hover:bg-emerald-900 text-white px-2.5 py-1 rounded text-[9px] font-bold uppercase transition-all shadow-2xs">
                              Upload File
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    if (file.size > 2 * 1024 * 1024) {
                                      showToast("Image too large. Please select a photo under 2MB.");
                                      return;
                                    }
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                      if (typeof reader.result === 'string') {
                                        setStudentForm({ ...studentForm, photo: reader.result });
                                        showToast("Photo uploaded successfully!");
                                      }
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }} 
                              />
                            </label>
                            {studentForm.photo && (
                              <button 
                                type="button" 
                                onClick={() => setStudentForm({ ...studentForm, photo: '' })}
                                className="text-red-650 hover:text-red-800 text-[9px] font-bold uppercase transition-all"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Full Student Name</label>
                          <input required type="text" value={studentForm.full_name} onChange={e => setStudentForm({ ...studentForm, full_name: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Username</label>
                          <input type="text" value={studentForm.username} onChange={e => setStudentForm({ ...studentForm, username: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" placeholder="Leave empty for auto" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Gender</label>
                          <select value={studentForm.gender} onChange={e => setStudentForm({ ...studentForm, gender: e.target.value as any })} className="w-full border border-slate-200 p-2 rounded text-xs">
                            <option>Male</option>
                            <option>Female</option>
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Classroom Set</label>
                          <select value={studentForm.class_id} onChange={e => setStudentForm({ ...studentForm, class_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                            {state.classes.map(c => (
                              <option key={c.id} value={c.id}>{c.class_name}</option>
                            ))}
                          </select>
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">State of Origin</label>
                          <input type="text" value={studentForm.state_of_origin} onChange={e => setStudentForm({ ...studentForm, state_of_origin: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Local Government Area (LGA)</label>
                          <input type="text" value={studentForm.lga} onChange={e => setStudentForm({ ...studentForm, lga: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Set Account Password</label>
                          <input type="text" value={studentForm.password} onChange={e => setStudentForm({ ...studentForm, password: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" placeholder="Default: Student@123" />
                        </div>
                      </div>

                      <div className="border-t border-slate-100 pt-4">
                        <span className="text-[10px] font-black uppercase text-emerald-800 block mb-2">Guardian / Parent Details</span>
                        <div className="grid grid-cols-3 gap-3">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Guardian Name</label>
                            <input required type="text" value={studentForm.guardian_name} onChange={e => setStudentForm({ ...studentForm, guardian_name: e.target.value })} className="w-full border border-slate-200 p-1.5 rounded text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Phone</label>
                            <input required type="text" value={studentForm.guardian_phone} onChange={e => setStudentForm({ ...studentForm, guardian_phone: e.target.value })} className="w-full border border-slate-200 p-1.5 rounded text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Relationship</label>
                            <input type="text" value={studentForm.guardian_relationship} onChange={e => setStudentForm({ ...studentForm, guardian_relationship: e.target.value })} className="w-full border border-slate-200 p-1.5 rounded text-xs" />
                          </div>
                        </div>
                      </div>

                      <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                        <button type="button" onClick={() => setShowStudentModal(false)} className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold">Cancel</button>
                        <button type="submit" className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold">Save Student</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: TEACHERS */}
          {activeTab === 'teachers' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              {/* SUB-TABS SELECTOR */}
              <div className="flex gap-4 border-b border-slate-100 pb-3 mb-4">
                <button
                  type="button"
                  onClick={() => setTeacherSubTab('directory')}
                  className={`text-xs font-black uppercase pb-1.5 transition-all border-b-2 ${
                    teacherSubTab === 'directory' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Teachers Directory
                </button>
                <button
                  type="button"
                  onClick={() => setTeacherSubTab('bulk-import')}
                  className={`text-xs font-black uppercase pb-1.5 transition-all border-b-2 ${
                    teacherSubTab === 'bulk-import' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Bulk Import Teachers
                </button>
              </div>

              {teacherSubTab === 'directory' ? (
                <>
                  <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700 mb-1">Academic Teachers Registry</h3>
                  <p className="text-xs text-slate-400 font-medium">Academic and class tutors registry</p>
                </div>
                <button
                  onClick={() => {
                    setEditingTeacher(null);
                    setTeacherForm({
                      full_name: '', email: '', phone: '', qualification: '', designation: 'Subject Teacher',
                      date_employed: new Date().toISOString().split('T')[0], address: '', password: '', photo: ''
                    });
                    setAssignedClassesForTeacher([]);
                    setSelectedClassSubjectsForTeacher({});
                    setClassTeacherRolesForTeacher({});
                    setShowTeacherModal(true);
                  }}
                  className="flex items-center gap-1 px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all"
                >
                  <Plus size={14} /> Add Teacher
                </button>
              </div>

              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                    <th className="p-3">Staff ID</th>
                    <th className="p-3">Full Name</th>
                    <th className="p-3">Username</th>
                    <th className="p-3">Qualification</th>
                    <th className="p-3">Duty Assignment</th>
                    <th className="p-3">Contact Email</th>
                    <th className="p-3">Assignments</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {state.teachers.map(teacher => {
                    const user = state.users.find(u => u.id === teacher.user_id);
                    const teacherAssignments = state.subjectTeachers.filter(st => st.teacher_id === teacher.user_id);
                    return (
                      <tr key={teacher.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                        <td className="p-3 font-mono font-bold text-slate-800">{teacher.staff_id}</td>
                        <td className="p-3 text-slate-900 font-bold">
                          <div className="flex items-center gap-2">
                            <div className="h-7 w-7 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                              {teacher.photo ? (
                                <img src={teacher.photo} alt={user?.full_name} className="h-full w-full object-cover" />
                              ) : (
                                <UserIcon size={14} className="text-slate-400" />
                              )}
                            </div>
                            <span>{user?.full_name}</span>
                          </div>
                        </td>
                        <td className="p-3 text-slate-500 font-mono">{user?.username}</td>
                        <td className="p-3 text-slate-600">{teacher.qualification}</td>
                        <td className="p-3 text-slate-500 font-medium">{teacher.designation}</td>
                        <td className="p-3 text-slate-500 font-mono font-medium">{user?.email}</td>
                        <td className="p-3 text-slate-500">
                          <div className="flex flex-wrap gap-1 max-w-xs">
                            {teacherAssignments.map(asg => {
                              const cls = state.classes.find(c => c.id === asg.class_id);
                              const sub = state.subjects.find(s => s.id === asg.subject_id);
                              return (
                                <span key={asg.id} className="bg-slate-100 text-slate-700 px-1.5 py-0.5 rounded text-[10px]">
                                  {cls?.class_name}: {sub?.subject_name}
                                </span>
                              );
                            })}
                            {teacherAssignments.length === 0 && (
                              <span className="text-slate-400 italic">None</span>
                            )}
                          </div>
                        </td>
                        <td className="p-3 text-right">
                          <div className="flex justify-end gap-2">
                            <button
                              onClick={() => {
                                setEditingTeacher(teacher);
                                setTeacherForm({
                                  full_name: user?.full_name || '',
                                  email: user?.email || '',
                                  phone: user?.phone || '',
                                  qualification: teacher.qualification || '',
                                  designation: teacher.designation || '',
                                  date_employed: teacher.date_employed || '',
                                  address: teacher.address || '',
                                  password: user?.password || '',
                                  photo: teacher.photo || ''
                                });
                                // Populate Nersapp states for editing
                                const teacherUserId = teacher.user_id;
                                const assignments = state.subjectTeachers.filter(st => st.teacher_id === teacherUserId);
                                const classIds = Array.from(new Set(assignments.map(st => st.class_id)));
                                setAssignedClassesForTeacher(classIds);

                                const subMap: { [classId: string]: string[] } = {};
                                const rolesMap: { [classId: string]: boolean } = {};
                                classIds.forEach(cid => {
                                  subMap[cid] = assignments.filter(st => st.class_id === cid).map(st => st.subject_id);
                                  const clsObj = state.classes.find(c => c.id === cid);
                                  rolesMap[cid] = clsObj?.class_teacher_id === teacherUserId;
                                });
                                setSelectedClassSubjectsForTeacher(subMap);
                                setClassTeacherRolesForTeacher(rolesMap);

                                setShowTeacherModal(true);
                              }}
                              className="px-2 py-1 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded text-[10px] font-bold"
                            >
                              Profile & Assign
                            </button>
                            <button
                              onClick={() => handleDeleteTeacher(teacher.id)}
                              className="px-2 py-1 bg-red-50 text-red-700 hover:bg-red-100 rounded text-[10px] font-bold"
                            >
                              Delete
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>

              {/* TEACHER MODAL */}
              {showTeacherModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-lg w-full max-h-[90vh] overflow-y-auto">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4 animate-fade-in">
                      {editingTeacher ? 'Teacher Profile & Assignments' : 'Register New Teacher'}
                    </h3>
                    <form onSubmit={handleSaveTeacher} className="space-y-4">
                      {/* Photo upload section */}
                      <div className="flex items-center gap-4 bg-slate-50 p-3 rounded-lg border border-slate-150">
                        <div className="relative h-14 w-14 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden shrink-0">
                          {teacherForm.photo ? (
                            <img src={teacherForm.photo} alt="Teacher Preview" className="h-full w-full object-cover" />
                          ) : (
                            <UserIcon size={24} className="text-slate-400" />
                          )}
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black text-slate-500 uppercase block">Teacher Passport Photo</label>
                          <p className="text-[10px] text-slate-400 font-medium">Upload passport-sized image file (max 2MB).</p>
                          <div className="flex items-center gap-2">
                            <label className="cursor-pointer bg-emerald-850 hover:bg-emerald-900 text-white px-2.5 py-1 rounded text-[9px] font-bold uppercase transition-all shadow-2xs">
                              Upload File
                              <input 
                                type="file" 
                                accept="image/*" 
                                className="hidden" 
                                onChange={(e) => {
                                  const file = e.target.files?.[0];
                                  if (file) {
                                    if (file.size > 2 * 1024 * 1024) {
                                      showToast("Image too large. Please select a photo under 2MB.");
                                      return;
                                    }
                                    const reader = new FileReader();
                                    reader.onload = () => {
                                      if (typeof reader.result === 'string') {
                                        setTeacherForm({ ...teacherForm, photo: reader.result });
                                        showToast("Photo uploaded successfully!");
                                      }
                                    };
                                    reader.readAsDataURL(file);
                                  }
                                }} 
                              />
                            </label>
                            {teacherForm.photo && (
                              <button 
                                type="button" 
                                onClick={() => setTeacherForm({ ...teacherForm, photo: '' })}
                                className="text-red-650 hover:text-red-800 text-[9px] font-bold uppercase transition-all"
                              >
                                Remove
                              </button>
                            )}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Full Name</label>
                          <input
                            required
                            type="text"
                            value={teacherForm.full_name}
                            onChange={e => setTeacherForm({ ...teacherForm, full_name: e.target.value })}
                            className="w-full border border-slate-200 p-2 rounded text-xs"
                            placeholder="e.g. Mr. Babatunde Yusuf"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Contact Email</label>
                          <input
                            required
                            type="email"
                            value={teacherForm.email}
                            onChange={e => setTeacherForm({ ...teacherForm, email: e.target.value })}
                            className="w-full border border-slate-200 p-2 rounded text-xs"
                            placeholder="e.g. babatunde@school.com"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Phone Number</label>
                          <input
                            type="text"
                            value={teacherForm.phone}
                            onChange={e => setTeacherForm({ ...teacherForm, phone: e.target.value })}
                            className="w-full border border-slate-200 p-2 rounded text-xs"
                            placeholder="e.g. +234..."
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Qualification</label>
                          <input
                            type="text"
                            value={teacherForm.qualification}
                            onChange={e => setTeacherForm({ ...teacherForm, qualification: e.target.value })}
                            className="w-full border border-slate-200 p-2 rounded text-xs"
                            placeholder="e.g. B.Ed, M.Sc"
                          />
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Duty Assignment / Designation</label>
                          <input
                            type="text"
                            value={teacherForm.designation}
                            onChange={e => setTeacherForm({ ...teacherForm, designation: e.target.value })}
                            className="w-full border border-slate-200 p-2 rounded text-xs"
                            placeholder="e.g. Subject Teacher"
                          />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Date Employed</label>
                          <input
                            type="date"
                            value={teacherForm.date_employed}
                            onChange={e => setTeacherForm({ ...teacherForm, date_employed: e.target.value })}
                            className="w-full border border-slate-200 p-2 rounded text-xs"
                          />
                        </div>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Home Address</label>
                        <textarea
                          value={teacherForm.address}
                          onChange={e => setTeacherForm({ ...teacherForm, address: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs h-16 resize-none"
                          placeholder="Home address details..."
                        />
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Set Account Password</label>
                        <input
                          type="text"
                          value={teacherForm.password}
                          onChange={e => setTeacherForm({ ...teacherForm, password: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs"
                          placeholder="Default: Teacher@123"
                        />
                      </div>

                      <div className="flex justify-end gap-2 pt-4 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => { setShowTeacherModal(false); setEditingTeacher(null); }}
                          className="px-3 py-1.5 bg-slate-100 rounded text-xs font-semibold hover:bg-slate-200 transition-colors"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm"
                        >
                          {editingTeacher ? 'Update Profile' : 'Register Teacher'}
                        </button>
                      </div>
                    </form>

                    {/* SUBJECTS & CLASSES ASSIGNMENT SECTION (Shown both for adding and editing to allow initial assignments) */}
                    <div className="mt-6 pt-6 border-t border-slate-200 text-left">
                      <h4 className="text-xs font-black uppercase text-slate-750 mb-2 text-slate-800">Subject Course & Classroom Assignments (Nersapp Style)</h4>
                      <p className="text-[10px] text-slate-400 font-medium mb-4">
                        Assign multiple classes and choose which subjects this teacher will instruct in each class box. You can also assign them as Class Teacher here.
                      </p>

                      <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                        <div>
                          <label className="text-[10px] font-black text-slate-500 uppercase block mb-1.5">Add Class to Teacher's Profile</label>
                          <div className="flex gap-2">
                            <select
                              value={teacherAssignClassId}
                              onChange={e => setTeacherAssignClassId(e.target.value)}
                              className="flex-1 border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                            >
                              <option value="">-- Select Class --</option>
                              {state.classes
                                .filter(c => !assignedClassesForTeacher.includes(c.id))
                                .map(c => (
                                  <option key={c.id} value={c.id}>{c.class_name} ({c.section} Section)</option>
                                ))}
                            </select>
                            <button
                              type="button"
                              onClick={() => {
                                if (!teacherAssignClassId) return;
                                setAssignedClassesForTeacher([...assignedClassesForTeacher, teacherAssignClassId]);
                                setSelectedClassSubjectsForTeacher({
                                  ...selectedClassSubjectsForTeacher,
                                  [teacherAssignClassId]: []
                                });
                                setClassTeacherRolesForTeacher({
                                  ...classTeacherRolesForTeacher,
                                  [teacherAssignClassId]: false
                                });
                                setTeacherAssignClassId('');
                              }}
                              className="px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all"
                            >
                              + Add Class Box
                            </button>
                          </div>
                        </div>

                        {/* Class Boxes */}
                        <div className="space-y-4">
                          {assignedClassesForTeacher.map(cid => {
                            const cls = state.classes.find(c => c.id === cid);
                            if (!cls) return null;

                            const classSubjects = state.subjects.filter(s => s.class_id === cid);
                            const selectedSubs = selectedClassSubjectsForTeacher[cid] || [];
                            const isClassTeacher = classTeacherRolesForTeacher[cid] || false;

                            return (
                              <div key={cid} className="bg-white p-4 rounded-lg border border-slate-200 shadow-2xs space-y-3 relative">
                                <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                                  <div>
                                    <h5 className="text-xs font-black text-slate-800 uppercase flex items-center gap-1.5">
                                      <span className="w-2.5 h-2.5 bg-emerald-700 rounded-full"></span>
                                      {cls.class_name} ({cls.section})
                                    </h5>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => {
                                      setAssignedClassesForTeacher(assignedClassesForTeacher.filter(id => id !== cid));
                                      const { [cid]: removedSub, ...restSubs } = selectedClassSubjectsForTeacher;
                                      setSelectedClassSubjectsForTeacher(restSubs);
                                      const { [cid]: removedRole, ...restRoles } = classTeacherRolesForTeacher;
                                      setClassTeacherRolesForTeacher(restRoles);
                                    }}
                                    className="text-[10px] text-red-600 hover:text-red-800 font-bold uppercase hover:underline"
                                  >
                                    ✕ Remove Box
                                  </button>
                                </div>

                                {/* Class Teacher Assignment */}
                                <div className="flex items-center gap-2 bg-slate-50 p-2 rounded border border-slate-100">
                                  <input
                                    type="checkbox"
                                    id={`ct_${cid}`}
                                    checked={isClassTeacher}
                                    onChange={e => {
                                      setClassTeacherRolesForTeacher({
                                        ...classTeacherRolesForTeacher,
                                        [cid]: e.target.checked
                                      });
                                    }}
                                    className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 h-3.5 w-3.5"
                                  />
                                  <label htmlFor={`ct_${cid}`} className="text-[11px] font-bold text-slate-700 cursor-pointer select-none">
                                    Assign as Class Teacher of {cls.class_name}
                                  </label>
                                </div>

                                {/* Subject selection checkboxes */}
                                <div>
                                  <span className="text-[9px] uppercase font-bold text-slate-400 block mb-2">Subjects Handled in Class</span>
                                  {classSubjects.length > 0 ? (
                                    <div className="grid grid-cols-2 gap-2 text-[11px]">
                                      {classSubjects.map(s => {
                                        const isChecked = selectedSubs.includes(s.id);
                                        return (
                                          <label key={s.id} className="flex items-center gap-2 p-1.5 rounded border border-slate-100 hover:bg-slate-50 cursor-pointer select-none font-semibold">
                                            <input
                                              type="checkbox"
                                              checked={isChecked}
                                              onChange={e => {
                                                if (e.target.checked) {
                                                  setSelectedClassSubjectsForTeacher({
                                                    ...selectedClassSubjectsForTeacher,
                                                    [cid]: [...selectedSubs, s.id]
                                                  });
                                                } else {
                                                  setSelectedClassSubjectsForTeacher({
                                                    ...selectedClassSubjectsForTeacher,
                                                    [cid]: selectedSubs.filter(id => id !== s.id)
                                                  });
                                                }
                                              }}
                                              className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-500 h-3.5 w-3.5"
                                            />
                                            <span className="text-slate-800 font-bold">{s.subject_name} ({s.subject_code})</span>
                                          </label>
                                        );
                                      })}
                                    </div>
                                  ) : (
                                    <p className="text-[10px] text-slate-400 italic">
                                      No subjects exist in this class yet. Go to Classes & Subjects to assign subjects to this class.
                                    </p>
                                  )}
                                </div>
                              </div>
                            );
                          })}

                          {assignedClassesForTeacher.length === 0 && (
                            <div className="text-slate-400 italic text-center py-6 text-[11px] bg-white border border-dashed border-slate-200 rounded-lg">
                              No classes added to teacher's profile yet. Use the selector above to add one or more class boxes.
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              )}
            </>
          ) : teacherSubTab === 'bulk-import' ? (
                <div className="space-y-6 animate-fade-in text-xs font-semibold">
                  <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                    <div>
                      <h4 className="text-xs font-black uppercase text-slate-700">Teacher Profiles Bulk Import</h4>
                      <p className="text-[11px] text-slate-500 mt-1">
                        Download the CSV template, add your teacher rows column-by-column, and upload it below.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleDownloadTeacherTemplate}
                      className="flex items-center gap-1.5 px-3 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded font-bold text-xs transition-all shadow-sm"
                    >
                      <Download size={14} /> Download CSV Template
                    </button>
                  </div>

                  {/* UPLOADER */}
                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center bg-white hover:border-emerald-500 hover:bg-emerald-50/10 transition-all relative">
                    <input
                      type="file"
                      accept=".csv"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const text = event.target?.result as string;
                            if (text) {
                              const parsed = parseCSV(text);
                              if (parsed.length > 0) {
                                const [headers, ...rows] = parsed;
                                setTeacherBulkFile(file.name);
                                setTeacherBulkHeaders(headers);
                                setTeacherBulkRows(rows);
                                autoDetectTeacherColumns(headers);
                              } else {
                                alert("The uploaded file appears to be empty.");
                              }
                            }
                          };
                          reader.readAsText(file);
                        }
                      }}
                    />
                    <div className="flex flex-col items-center gap-2">
                      <Upload size={32} className="text-slate-400" />
                      <div>
                        {teacherBulkFile ? (
                          <span className="font-extrabold text-emerald-800 text-xs">Selected: {teacherBulkFile}</span>
                        ) : (
                          <>
                            <span className="font-extrabold text-slate-700 text-xs">Click to browse</span> or drag and drop your spreadsheet
                          </>
                        )}
                      </div>
                      <span className="text-[10px] text-slate-400">Only standard CSV files are supported</span>
                    </div>
                  </div>

                  {/* PREVIEW & COLUMN MAPPING SECTION */}
                  {teacherBulkRows.length > 0 && (
                    <div className="space-y-4 bg-slate-50/50 p-4 rounded-xl border border-slate-200 animate-fade-in">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-200">
                        <h5 className="text-[11px] font-black uppercase text-slate-700">Map CSV Columns & Preview</h5>
                        <span className="bg-emerald-100 text-emerald-850 px-2 py-0.5 rounded font-bold text-[10px]">
                          {teacherBulkRows.length} Row(s) Detected
                        </span>
                      </div>

                      {/* Column Selector Grid */}
                      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
                        {Object.keys(teacherColumnMap).map((fieldKey) => {
                          const value = teacherColumnMap[fieldKey as keyof typeof teacherColumnMap];
                          const label = fieldKey.replace(/_/g, ' ').toUpperCase();
                          return (
                            <div key={fieldKey} className="space-y-1">
                              <label className="text-[9px] font-black text-slate-400 uppercase">{label}</label>
                              <select
                                value={value}
                                onChange={(e) => {
                                  setTeacherColumnMap({
                                    ...teacherColumnMap,
                                    [fieldKey]: Number(e.target.value)
                                  });
                                }}
                                className="w-full border border-slate-200 p-1.5 rounded bg-white text-[11px] font-semibold"
                              >
                                <option value={-1}>-- Not Provided / Skip --</option>
                                {teacherBulkHeaders.map((header, idx) => (
                                  <option key={idx} value={idx}>{header}</option>
                                ))}
                              </select>
                            </div>
                          );
                        })}
                      </div>

                      {/* DATA PREVIEW TABLE */}
                      <div className="overflow-x-auto max-h-60 border border-slate-200 rounded-lg bg-white">
                        <table className="w-full text-left text-[11px] border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-slate-500 font-bold border-b border-slate-200 text-[9px] uppercase">
                              <th className="p-2">Row</th>
                              <th className="p-2">Full Name</th>
                              <th className="p-2">Gender</th>
                              <th className="p-2">Email</th>
                              <th className="p-2">Phone</th>
                              <th className="p-2">Qualification</th>
                              <th className="p-2">Designation</th>
                              <th className="p-2">Status / Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {teacherBulkRows.map((row, idx) => {
                              const m = teacherColumnMap;
                              const fullName = m.full_name !== -1 ? row[m.full_name] : '';
                              const gender = m.gender !== -1 ? row[m.gender] : '';
                              const email = m.email !== -1 ? row[m.email] : '';
                              const phone = m.phone !== -1 ? row[m.phone] : '';
                              const qual = m.qualification !== -1 ? row[m.qualification] : '';
                              const desig = m.designation !== -1 ? row[m.designation] : '';

                              return (
                                <tr key={idx} className="border-b border-slate-100 font-semibold text-slate-700">
                                  <td className="p-2 text-slate-400">#{idx + 1}</td>
                                  <td className="p-2 font-extrabold text-slate-900">{fullName || <span className="text-red-500 italic">Missing!</span>}</td>
                                  <td className="p-2">{gender || 'Male'}</td>
                                  <td className="p-2 text-indigo-950 font-bold">{email || 'tch.auto-generated'}</td>
                                  <td className="p-2 text-slate-500">{phone || 'N/A'}</td>
                                  <td className="p-2 text-slate-500">{qual || 'N/A'}</td>
                                  <td className="p-2 text-slate-500">{desig || 'N/A'}</td>
                                  <td className="p-2">
                                    <span className={`text-[9px] font-black px-1.5 py-0.5 rounded ${
                                      !fullName 
                                        ? 'bg-red-100 text-red-850' 
                                        : 'bg-emerald-100 text-emerald-850'
                                    }`}>
                                      {!fullName ? "Skip (Empty Name)" : "Ready to Import"}
                                    </span>
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      </div>

                      {/* ACTION BUTTON */}
                      <div className="flex justify-end gap-2 pt-2">
                        <button
                          type="button"
                          onClick={() => {
                            setTeacherBulkRows([]);
                            setTeacherBulkHeaders([]);
                            setTeacherBulkFile(null);
                          }}
                          className="px-4 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded font-bold"
                        >
                          Clear Selection
                        </button>
                        <button
                          type="button"
                          onClick={handleProcessTeacherImport}
                          className="px-5 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded font-bold shadow-md"
                        >
                          Confirm & Import {teacherBulkRows.filter(r => r[teacherColumnMap.full_name]?.trim()).length} Teachers
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 4: CLASSES & SUBJECTS */}
          {(activeTab === 'classes' || activeTab === 'subjects') && (
            <div className="space-y-6">
              {/* Sub tabs */}
              {activeTab === 'subjects' && (
                <div className="flex gap-4 border-b border-slate-200 pb-2">
                  <button
                    onClick={() => setSubjectSubTab('directory')}
                    className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                      subjectSubTab === 'directory' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                    }`}
                  >
                    Subjects Directory
                  </button>
                  <button
                    onClick={() => {
                      setSubjectSubTab('bulk-import');
                      setSubjectBulkFile(null);
                      setSubjectBulkRows([]);
                    }}
                    className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                      subjectSubTab === 'bulk-import' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                    }`}
                  >
                    Bulk Subject Upload
                  </button>
                  <button
                    onClick={() => {
                      setSubjectSubTab('assign-classes');
                      setClassAssignSubjectId('');
                      setClassAssignSelectedClasses([]);
                    }}
                    className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                      subjectSubTab === 'assign-classes' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                    }`}
                  >
                    Assign Subjects to Classes
                  </button>
                  <button
                    onClick={() => {
                      setSubjectSubTab('teacher-assignments');
                      setTeacherAssignTeacherId_Main('');
                      setTeacherAssignClassId_Main('');
                      setTeacherAssignSubjectId_Main('');
                    }}
                    className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                      subjectSubTab === 'teacher-assignments' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                    }`}
                  >
                    Teacher Subject Assignments
                  </button>
                </div>
              )}

              {subjectSubTab === 'directory' && (
                activeClassForSubjects ? (
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6 text-left">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                      <div>
                        <div className="flex items-center gap-2">
                          <button
                            onClick={() => setActiveClassForSubjects(null)}
                            className="text-[11px] font-black uppercase text-slate-500 hover:text-slate-800 transition-colors flex items-center gap-1 bg-slate-100 px-2 py-1 rounded border border-slate-200"
                          >
                            &larr; Back to Classes List
                          </button>
                          <span className="text-slate-300">/</span>
                          <h3 className="text-sm font-black uppercase text-slate-800">
                            Class Curriculum Builder: <span className="text-emerald-850">{activeClassForSubjects.class_name}</span>
                          </h3>
                        </div>
                        <p className="text-xs text-slate-400 font-medium mt-1">
                          Drag subjects from the Left (Available curriculum) and drop them into the Right (Class active subjects), or click the arrow button next to each subject.
                        </p>
                      </div>
                      <div className="bg-emerald-50 text-emerald-800 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-wider">
                        {activeClassForSubjects.section} Section
                      </div>
                    </div>

                    <div className="grid grid-cols-12 gap-6">
                      {/* Left Column: Master curriculum subjects available for this section */}
                      <div className="col-span-5 bg-slate-50 p-4 rounded-xl border border-slate-200 flex flex-col h-[500px]">
                        <div className="mb-3">
                          <h4 className="text-xs font-black uppercase text-slate-700">
                            Available {activeClassForSubjects.section} Subjects
                          </h4>
                          <p className="text-[10px] text-slate-400 font-medium">
                            Subjects registered in this section that are not yet assigned to this class.
                          </p>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                          {state.subjects
                            .filter(s => !s.class_id && isSectionMatch(activeClassForSubjects.section, s.section))
                            .map(s => {
                              const isAssigned = state.subjects.some(
                                as => as.class_id === activeClassForSubjects.id && as.subject_name.toLowerCase() === s.subject_name.toLowerCase()
                              );
                              if (isAssigned) return null;

                              return (
                                <div
                                  key={s.id}
                                  draggable
                                  onDragStart={e => {
                                    e.dataTransfer.setData('text/plain', JSON.stringify(s));
                                    e.dataTransfer.effectAllowed = 'copy';
                                  }}
                                  className="bg-white p-3 rounded-lg border border-slate-200 hover:border-slate-300 hover:shadow-2xs cursor-grab active:cursor-grabbing transition-all flex justify-between items-center group"
                                >
                                  <div>
                                    <span className="font-mono text-[9px] font-bold text-slate-400 block uppercase">
                                      {s.subject_code}
                                    </span>
                                    <span className="text-xs font-black text-slate-800">
                                      {s.subject_name}
                                    </span>
                                  </div>
                                  <button
                                    type="button"
                                    onClick={() => handleAssignSubject(s)}
                                    className="px-2 py-1 bg-emerald-50 text-emerald-800 font-bold rounded text-[10px] opacity-100 hover:bg-emerald-100 transition-all flex items-center gap-1"
                                  >
                                    Assign &rarr;
                                  </button>
                                </div>
                              );
                            })}

                          {state.subjects.filter(s => !s.class_id && isSectionMatch(activeClassForSubjects.section, s.section)).length === 0 && (
                            <div className="text-center py-12 text-slate-400 italic text-[11px] bg-white border border-dashed border-slate-200 rounded-lg">
                              No unassigned Master Subjects found for this section. Create some using the "Add Subject" button first!
                            </div>
                          )}
                        </div>
                      </div>

                      {/* Center column indicator */}
                      <div className="col-span-1 flex flex-col justify-center items-center gap-2">
                        <div className="w-8 h-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center text-slate-400 font-bold">
                          &rarr;
                        </div>
                      </div>

                      {/* Right Column: Class specific assigned subjects - Drag Drop Target Zone */}
                      <div
                        onDragOver={e => {
                          e.preventDefault();
                          e.dataTransfer.dropEffect = 'copy';
                        }}
                        onDrop={e => {
                          e.preventDefault();
                          try {
                            const rawData = e.dataTransfer.getData('text/plain');
                            if (!rawData) return;
                            const subject = JSON.parse(rawData);
                            handleAssignSubject(subject);
                          } catch (err) {
                            console.error(err);
                          }
                        }}
                        className="col-span-6 bg-emerald-50/10 p-5 rounded-xl border-2 border-dashed border-slate-300 hover:border-emerald-500/50 hover:bg-emerald-50/20 transition-all flex flex-col h-[500px]"
                      >
                        <div className="mb-4">
                          <h4 className="text-xs font-black uppercase text-emerald-950 flex items-center gap-1.5">
                            <span className="w-2.5 h-2.5 bg-emerald-850 rounded-full animate-pulse"></span>
                            Drag & Drop Zone (Class Subjects)
                          </h4>
                          <p className="text-[10px] text-slate-400 font-medium">
                            Drop subjects here or click assign on the left to include them in {activeClassForSubjects.class_name}'s curriculum.
                          </p>
                        </div>

                        <div className="flex-1 overflow-y-auto space-y-2 pr-1">
                          {state.subjects
                            .filter(s => s.class_id === activeClassForSubjects.id)
                            .map(s => (
                              <div
                                key={s.id}
                                className="bg-white p-3 rounded-lg border border-emerald-150 shadow-2xs flex justify-between items-center animate-fade-in text-left"
                              >
                                <div>
                                  <span className="font-mono text-[9px] font-bold text-emerald-850 block uppercase">
                                    {s.subject_code}
                                  </span>
                                  <span className="text-xs font-black text-slate-800">
                                    {s.subject_name}
                                  </span>
                                </div>
                                <button
                                  type="button"
                                  onClick={() => handleUnassignSubject(s.id)}
                                  className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 font-bold rounded text-[10px] transition-all"
                                >
                                  ✕ Unassign
                                </button>
                              </div>
                            ))}

                          {state.subjects.filter(s => s.class_id === activeClassForSubjects.id).length === 0 && (
                            <div className="flex-1 flex flex-col justify-center items-center text-center p-8 text-slate-400 border border-dashed border-slate-200 bg-white rounded-lg">
                              <Layers size={24} className="text-slate-300 mb-2 animate-bounce" />
                              <span className="text-xs font-bold text-slate-500">Class Curriculum is Empty</span>
                              <span className="text-[10px] text-slate-400 max-w-[200px] mt-1">
                                Drag subjects here from the left menu to build this class's active subjects.
                              </span>
                            </div>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div className={activeTab === 'classes' || activeTab === 'subjects' ? "space-y-6" : "grid grid-cols-2 gap-6"}>
                    {/* Classes block */}
                    {activeTab === 'classes' && (
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm animate-fade-in">
                      <div className="flex justify-between items-center mb-4">
                        <h3 className="text-xs font-black uppercase text-slate-700">School Classes</h3>
                        <button
                          onClick={() => {
                            setEditingClass(null);
                            setClassForm({ class_name: '', section: 'Junior', class_teacher_id: '', sort_order: state.classes.length + 1 });
                            setShowClassModal(true);
                          }}
                          className="flex items-center gap-1 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-[10px] font-bold"
                        >
                          <Plus size={12} /> Add Class
                        </button>
                      </div>

                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                          <th className="p-2">Class Name</th>
                          <th className="p-2">Sort Order</th>
                          <th className="p-2">Section</th>
                          <th className="p-2">Class Teacher</th>
                          <th className="p-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {[...state.classes]
                          .sort((a, b) => (a.sort_order || 0) - (b.sort_order || 0) || a.class_name.localeCompare(b.class_name))
                          .map(c => {
                            const teacherUser = state.users.find(u => u.id === c.class_teacher_id);
                            return (
                              <tr key={c.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                                <td className="p-2 font-bold text-slate-800">{c.class_name}</td>
                                <td className="p-2 font-mono text-indigo-900 font-black">{c.sort_order || 0}</td>
                                <td className="p-2 text-slate-500">{c.section}</td>
                                <td className="p-2 text-emerald-900 font-bold">{teacherUser?.full_name || 'Unassigned'}</td>
                                <td className="p-2 text-right">
                                  <div className="flex justify-end gap-1">
                                    <button
                                      onClick={() => setActiveClassForSubjects(c)}
                                      className="px-1.5 py-0.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-800 rounded text-[10px] font-bold"
                                    >
                                      🔍 Enter Class
                                    </button>
                                    <button
                                      onClick={() => {
                                        setEditingClass(c);
                                        setClassForm({
                                          class_name: c.class_name,
                                          section: c.section,
                                          class_teacher_id: c.class_teacher_id || '',
                                          sort_order: c.sort_order || 1
                                        });
                                        setShowClassModal(true);
                                      }}
                                      className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => handleDeleteClass(c.id)}
                                      className="px-1.5 py-0.5 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-bold"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            );
                          })}
                      </tbody>
                    </table>
                      </div>
                    )}
 
                    {/* Subjects block */}
                    {activeTab === 'subjects' && (
                      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm animate-fade-in">
                    <div className="flex justify-between items-center mb-4">
                      <h3 className="text-xs font-black uppercase text-slate-700">Course Subjects List</h3>
                      <button
                        onClick={() => {
                          setEditingSubject(null);
                          setSubjectForm({ subject_name: '', subject_code: '', class_id: '', section: 'Junior Secondary' });
                          setShowSubjectModal(true);
                        }}
                        className="flex items-center gap-1 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-[10px] font-bold"
                      >
                        <Plus size={12} /> Add Subject
                      </button>
                    </div>

                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                          <th className="p-2">Code</th>
                          <th className="p-2">Subject Title</th>
                          <th className="p-2">Class Bound</th>
                          <th className="p-2">Section</th>
                          <th className="p-2 text-right">Actions</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.subjects.map(s => {
                          const cls = state.classes.find(c => c.id === s.class_id);
                          return (
                            <tr key={s.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                              <td className="p-2 font-mono text-slate-500">{s.subject_code}</td>
                              <td className="p-2 text-slate-800">{s.subject_name}</td>
                              <td className="p-2 text-slate-500 font-bold">{cls?.class_name || 'Unassigned'}</td>
                              <td className="p-2 text-slate-500 font-medium">
                                {s.section || 'Unassigned'}
                              </td>
                              <td className="p-2 text-right">
                                <div className="flex justify-end gap-1">
                                  <button
                                    onClick={() => {
                                      setEditingSubject(s);
                                      setSubjectForm({
                                        subject_name: s.subject_name,
                                        subject_code: s.subject_code,
                                        class_id: s.class_id || '',
                                        section: s.section || 'Junior Secondary'
                                      });
                                      setShowSubjectModal(true);
                                    }}
                                    className="px-1.5 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[10px] font-bold"
                                  >
                                    Edit
                                  </button>
                                  <button
                                    onClick={() => handleDeleteSubject(s.id)}
                                    className="px-1.5 py-0.5 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-bold"
                                  >
                                    Delete
                                  </button>
                                </div>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                      </div>
                    )}

                  {/* MODALS */}
                  {showClassModal && (
                    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                        <h3 className="text-sm font-black uppercase text-slate-800 mb-4">{editingClass ? 'Edit Class' : 'Add Class'}</h3>
                        <form onSubmit={handleSaveClass} className="space-y-4">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Class Name (e.g. JSS 1B)</label>
                            <input required type="text" value={classForm.class_name} onChange={e => setClassForm({ ...classForm, class_name: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Class Section</label>
                            <select value={classForm.section} onChange={e => setClassForm({ ...classForm, section: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                              <option value="Senior">Senior</option>
                              <option value="Junior">Junior</option>
                              <option value="Primary">Primary</option>
                              <option value="Nursery">Nursery</option>
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Sort Order (Number)</label>
                            <input 
                              required 
                              type="number" 
                              min="1" 
                              value={classForm.sort_order} 
                              onChange={e => setClassForm({ ...classForm, sort_order: parseInt(e.target.value) || 1 })} 
                              className="w-full border border-slate-200 p-2 rounded text-xs font-mono" 
                            />
                            <p className="text-[9px] text-slate-400 mt-0.5">Classes with the same Sort Order are arms of the same class (e.g. SS 1A & SS 1B).</p>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Class Teacher</label>
                            <select value={classForm.class_teacher_id} onChange={e => setClassForm({ ...classForm, class_teacher_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                              <option value="">Select Class Teacher</option>
                              {state.teachers.map(t => {
                                const u = state.users.find(usr => usr.id === t.user_id);
                                return <option key={t.id} value={t.user_id}>{u?.full_name}</option>;
                              })}
                            </select>
                          </div>
                          <div className="flex justify-end gap-2 pt-4">
                            <button type="button" onClick={() => { setShowClassModal(false); setEditingClass(null); }} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                            <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">{editingClass ? 'Update Class' : 'Create Class'}</button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}

                  {showSubjectModal && (
                    <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                        <h3 className="text-sm font-black uppercase text-slate-800 mb-4">{editingSubject ? 'Edit Subject' : 'Add Subject Course'}</h3>
                        <form onSubmit={handleSaveSubject} className="space-y-4">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Subject Name (e.g. Mathematics)</label>
                            <input required type="text" value={subjectForm.subject_name} onChange={e => setSubjectForm({ ...subjectForm, subject_name: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Subject Code (e.g. MTH101)</label>
                            <input required type="text" value={subjectForm.subject_code} onChange={e => setSubjectForm({ ...subjectForm, subject_code: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Classroom Bound (Optional)</label>
                            <select value={subjectForm.class_id} onChange={e => setSubjectForm({ ...subjectForm, class_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold">
                              <option value="">Unassigned (Master Subject / Assign via Drag & Drop)</option>
                              {state.classes.map(c => (
                                <option key={c.id} value={c.id}>{c.class_name}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Educational Section Selection</label>
                            <select required value={subjectForm.section} onChange={e => setSubjectForm({ ...subjectForm, section: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs bg-white">
                              <option value="Senior Secondary">Senior Secondary</option>
                              <option value="Junior Secondary">Junior Secondary</option>
                              <option value="Primary">Primary</option>
                              <option value="Nursery">Nursery</option>
                              <option value="Pre-Nursery">Pre-Nursery</option>
                            </select>
                          </div>
                          <div className="flex justify-end gap-2 pt-4">
                            <button type="button" onClick={() => { setShowSubjectModal(false); setEditingSubject(null); }} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                            <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">{editingSubject ? 'Update Subject' : 'Add Subject'}</button>
                          </div>
                        </form>
                      </div>
                    </div>
                  )}
                </div>
              )
            )}

              {subjectSubTab === 'bulk-import' && (
                <div className="space-y-6">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex justify-between items-center">
                    <div>
                      <h3 className="text-xs font-black uppercase text-slate-700">CSV Subject Import Engine</h3>
                      <p className="text-xs text-slate-400 font-medium mt-1">Download the pre-formatted Excel/CSV template, configure your master curriculum, and upload.</p>
                    </div>
                    <button
                      onClick={handleDownloadSubjectTemplate}
                      className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-black uppercase border border-slate-200 transition-colors"
                    >
                      Download CSV Template
                    </button>
                  </div>

                  <div className="border-2 border-dashed border-slate-200 rounded-xl p-8 text-center bg-white hover:border-emerald-500 hover:bg-emerald-50/10 transition-all relative">
                    <input
                      type="file"
                      accept=".csv"
                      className="absolute inset-0 opacity-0 cursor-pointer"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (file) {
                          const reader = new FileReader();
                          reader.onload = (event) => {
                            const text = event.target?.result as string;
                            if (text) {
                              const parsed = parseCSV(text);
                              if (parsed.length > 0) {
                                const [headers, ...rows] = parsed;
                                setSubjectBulkFile(file.name);
                                setSubjectBulkHeaders(headers);
                                setSubjectBulkRows(rows);
                                autoDetectSubjectColumns(headers);
                              } else {
                                alert("The uploaded file appears to be empty.");
                              }
                            }
                          };
                          reader.readAsText(file);
                        }
                      }}
                    />
                    <div className="flex flex-col items-center gap-2">
                      <Upload size={32} className="text-slate-400" />
                      <div>
                        <span className="text-xs font-bold text-slate-800">Drag and drop your subjects CSV template here, or </span>
                        <span className="text-xs font-bold text-emerald-850 underline cursor-pointer">browse file</span>
                      </div>
                      <p className="text-[10px] text-slate-400">Supported formats: CSV only. Download template first.</p>
                    </div>
                  </div>

                  {subjectBulkFile && (
                    <div className="bg-slate-50 p-4 rounded-xl border border-slate-200 space-y-4">
                      <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                        <span className="text-xs font-black uppercase text-slate-700">Active File: {subjectBulkFile}</span>
                        <button onClick={() => { setSubjectBulkFile(null); setSubjectBulkRows([]); }} className="text-[10px] text-red-600 font-bold hover:underline">Remove file</button>
                      </div>

                      <div>
                        <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">Map CSV Columns to Subject Attributes</h4>
                        <div className="grid grid-cols-2 gap-4">
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Subject Name *</label>
                            <select
                              value={subjectColumnMap.subject_name}
                              onChange={e => setSubjectColumnMap({ ...subjectColumnMap, subject_name: Number(e.target.value) })}
                              className="w-full border border-slate-200 p-1.5 rounded text-xs bg-white"
                            >
                              <option value={-1}>-- Ignore / Skip --</option>
                              {subjectBulkHeaders.map((h, idx) => (
                                <option key={idx} value={idx}>{h}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Subject Code</label>
                            <select
                              value={subjectColumnMap.subject_code}
                              onChange={e => setSubjectColumnMap({ ...subjectColumnMap, subject_code: Number(e.target.value) })}
                              className="w-full border border-slate-200 p-1.5 rounded text-xs bg-white"
                            >
                              <option value={-1}>-- Ignore / Skip --</option>
                              {subjectBulkHeaders.map((h, idx) => (
                                <option key={idx} value={idx}>{h}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Educational Section</label>
                            <select
                              value={subjectColumnMap.section}
                              onChange={e => setSubjectColumnMap({ ...subjectColumnMap, section: Number(e.target.value) })}
                              className="w-full border border-slate-200 p-1.5 rounded text-xs bg-white"
                            >
                              <option value={-1}>-- Ignore / Default to Junior Secondary --</option>
                              {subjectBulkHeaders.map((h, idx) => (
                                <option key={idx} value={idx}>{h}</option>
                              ))}
                            </select>
                          </div>
                          <div>
                            <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Is Compulsory</label>
                            <select
                              value={subjectColumnMap.is_compulsory}
                              onChange={e => setSubjectColumnMap({ ...subjectColumnMap, is_compulsory: Number(e.target.value) })}
                              className="w-full border border-slate-200 p-1.5 rounded text-xs bg-white"
                            >
                              <option value={-1}>-- Ignore / Default to No --</option>
                              {subjectBulkHeaders.map((h, idx) => (
                                <option key={idx} value={idx}>{h}</option>
                              ))}
                            </select>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-200 flex justify-between items-center">
                        <div className="flex items-center gap-4">
                          <span className="text-xs font-black uppercase text-slate-600">On Duplicates:</span>
                          <label className="flex items-center gap-1 text-xs font-semibold cursor-pointer text-slate-800">
                            <input
                              type="radio"
                              name="subj_dup"
                              checked={subjectDuplicateMode === 'update'}
                              onChange={() => setSubjectDuplicateMode('update')}
                            />
                            <span>Update Existing</span>
                          </label>
                          <label className="flex items-center gap-1 text-xs font-semibold cursor-pointer text-slate-800">
                            <input
                              type="radio"
                              name="subj_dup"
                              checked={subjectDuplicateMode === 'skip'}
                              onChange={() => setSubjectDuplicateMode('skip')}
                            />
                            <span>Skip / Ignore</span>
                          </label>
                        </div>
                        <button
                          onClick={handleProcessSubjectImport}
                          className="px-4 py-2 bg-emerald-850 text-white text-xs font-black uppercase rounded shadow hover:bg-emerald-900 transition-all"
                        >
                          Confirm & Process Import ({subjectBulkRows.length} Rows)
                        </button>
                      </div>

                      {/* Import Previews */}
                      <div className="mt-4 border-t border-slate-200 pt-4">
                        <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">Data Preview & Duplicate Validation</h4>
                        <div className="max-h-60 overflow-y-auto border border-slate-200 rounded-lg">
                          <table className="w-full text-left text-xs border-collapse bg-white">
                            <thead>
                              <tr className="bg-slate-100 text-slate-500 font-bold uppercase text-[9px] border-b border-slate-200">
                                <th className="p-2">Name</th>
                                <th className="p-2">Code</th>
                                <th className="p-2">Section</th>
                                <th className="p-2">Compulsory</th>
                                <th className="p-2">Status</th>
                              </tr>
                            </thead>
                            <tbody>
                              {subjectBulkRows.map((row, idx) => {
                                const name = subjectColumnMap.subject_name !== -1 ? row[subjectColumnMap.subject_name]?.trim() : '';
                                const code = subjectColumnMap.subject_code !== -1 ? row[subjectColumnMap.subject_code]?.trim() : '';
                                const section = subjectColumnMap.section !== -1 ? row[subjectColumnMap.section]?.trim() : 'Junior Secondary';
                                const compulsory = subjectColumnMap.is_compulsory !== -1 ? row[subjectColumnMap.is_compulsory]?.trim() : 'No';

                                if (!name) return null;

                                const isDuplicate = state.subjects.some(s => 
                                  s.subject_name.toLowerCase() === name.toLowerCase() && 
                                  (s.section || '').toLowerCase() === section.toLowerCase()
                                );

                                return (
                                  <tr key={idx} className="border-b border-slate-100 text-[11px] hover:bg-slate-50">
                                    <td className="p-2 font-bold text-slate-850">{name}</td>
                                    <td className="p-2 font-mono text-slate-500">{code || '-'}</td>
                                    <td className="p-2 text-slate-600">{section}</td>
                                    <td className="p-2 text-slate-600">{compulsory}</td>
                                    <td className="p-2 font-bold">
                                      {isDuplicate ? (
                                        <span className="text-amber-700 bg-amber-50 px-1.5 py-0.5 rounded uppercase text-[8px]">Duplicate {subjectDuplicateMode === 'update' ? '(Will Update)' : '(Will Skip)'}</span>
                                      ) : (
                                        <span className="text-green-700 bg-green-50 px-1.5 py-0.5 rounded uppercase text-[8px]">New Subject</span>
                                      )}
                                    </td>
                                  </tr>
                                );
                              })}
                            </tbody>
                          </table>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {subjectSubTab === 'assign-classes' && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm max-w-xl mx-auto space-y-4">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700 mb-1">Assign Uploaded Subjects to Classes</h3>
                    <p className="text-xs text-slate-400 font-medium">Map an uploaded master subject to one or multiple school classes simultaneously.</p>
                  </div>

                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">1. Select Master Subject</label>
                    <select
                      value={classAssignSubjectId}
                      onChange={e => {
                        const subId = e.target.value;
                        setClassAssignSubjectId(subId);
                        const sub = state.subjects.find(s => s.id === subId);
                        if (sub) {
                          const associatedClassIds = state.subjects
                            .filter(s => s.subject_name.toLowerCase() === sub.subject_name.toLowerCase() && s.class_id)
                            .map(s => s.class_id);
                          setClassAssignSelectedClasses(associatedClassIds);
                        } else {
                          setClassAssignSelectedClasses([]);
                        }
                      }}
                      className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold text-slate-800"
                    >
                      <option value="">-- Choose master subject --</option>
                      {state.subjects.reduce((unique: Subject[], item) => {
                        const exists = unique.some(u => u.subject_name.toLowerCase() === item.subject_name.toLowerCase() && u.section === item.section);
                        if (!exists) unique.push(item);
                        return unique;
                      }, []).map(s => (
                        <option key={s.id} value={s.id}>{s.subject_name} ({s.section || 'General'})</option>
                      ))}
                    </select>
                  </div>

                  {classAssignSubjectId && (
                    <div className="space-y-3 pt-2">
                      <div className="flex justify-between items-center">
                        <label className="text-[10px] font-bold text-slate-400 uppercase block">2. Assign to Classes</label>
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => setClassAssignSelectedClasses(state.classes.map(c => c.id))}
                            className="text-[9px] uppercase font-bold text-emerald-850 hover:underline"
                          >
                            Check All
                          </button>
                          <span className="text-slate-300 text-[9px]">|</span>
                          <button
                            type="button"
                            onClick={() => setClassAssignSelectedClasses([])}
                            className="text-[9px] uppercase font-bold text-slate-400 hover:underline"
                          >
                            Uncheck All
                          </button>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border border-slate-200 p-4 rounded-lg bg-slate-50 max-h-48 overflow-y-auto">
                        {state.classes.map(c => {
                          const isChecked = classAssignSelectedClasses.includes(c.id);
                          return (
                            <label key={c.id} className="flex items-center gap-2 text-xs font-semibold p-1.5 rounded bg-white border border-slate-100 shadow-sm cursor-pointer hover:bg-slate-50 transition-colors">
                              <input
                                type="checkbox"
                                checked={isChecked}
                                onChange={() => {
                                  if (isChecked) {
                                    setClassAssignSelectedClasses(classAssignSelectedClasses.filter(id => id !== c.id));
                                  } else {
                                    setClassAssignSelectedClasses([...classAssignSelectedClasses, c.id]);
                                  }
                                }}
                                className="rounded text-emerald-850 focus:ring-emerald-800"
                              />
                              <span className="text-slate-700">{c.class_name}</span>
                            </label>
                          );
                        })}
                      </div>

                      <div className="pt-4 flex justify-end gap-2">
                        <button
                          type="button"
                          onClick={() => { setClassAssignSubjectId(''); setClassAssignSelectedClasses([]); setSubjectSubTab('directory'); }}
                          className="px-4 py-2 bg-slate-100 rounded text-xs font-semibold"
                        >
                          Cancel
                        </button>
                        <button
                          type="button"
                          onClick={handleSaveSubjectClassAssignments}
                          className="px-4 py-2 bg-emerald-850 text-white rounded text-xs font-bold transition-all shadow-md hover:bg-emerald-900"
                        >
                          Save Class Assignments ({classAssignSelectedClasses.length} Selected)
                        </button>
                      </div>
                    </div>
                  )}
                </div>
              )}

              {subjectSubTab === 'teacher-assignments' && (
                <div className="grid grid-cols-3 gap-6">
                  {/* Left Column: Create assignment */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 h-fit">
                    <div>
                      <h3 className="text-xs font-black uppercase text-slate-700 mb-1">New Subject Teacher Assignment</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Assign a registered teacher to teach a subject in a specific class.</p>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">1. Select Teacher</label>
                      <select
                        value={teacherAssignTeacherId_Main}
                        onChange={e => setTeacherAssignTeacherId_Main(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold text-slate-800"
                      >
                        <option value="">-- Choose Teacher --</option>
                        {state.teachers.map(t => {
                          const u = state.users.find(usr => usr.id === t.user_id);
                          return <option key={t.id} value={t.user_id}>{u?.full_name}</option>;
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">2. Select Class Room</label>
                      <select
                        value={teacherAssignClassId_Main}
                        onChange={e => {
                          setTeacherAssignClassId_Main(e.target.value);
                          setTeacherAssignSubjectId_Main('');
                        }}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold text-slate-800"
                      >
                        <option value="">-- Choose Class Room --</option>
                        {state.classes.map(c => (
                          <option key={c.id} value={c.id}>{c.class_name} ({c.section})</option>
                        ))}
                      </select>
                    </div>

                    {teacherAssignClassId_Main && (
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">3. Select Subject</label>
                        <select
                          value={teacherAssignSubjectId_Main}
                          onChange={e => setTeacherAssignSubjectId_Main(e.target.value)}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold text-slate-800"
                        >
                          <option value="">-- Choose Subject --</option>
                          {state.subjects
                            .filter(s => s.class_id === teacherAssignClassId_Main)
                            .map(s => (
                              <option key={s.id} value={s.id}>{s.subject_name} ({s.subject_code})</option>
                            ))}
                        </select>
                      </div>
                    )}

                    <button
                      type="button"
                      onClick={handleSaveTeacherSubjectClassAssignment_Main}
                      className="w-full py-2 bg-emerald-850 text-white rounded text-xs font-bold hover:bg-emerald-900 transition-all shadow-md animate-fade-in"
                    >
                      Create Assignment Connection
                    </button>
                  </div>

                  {/* Right Column: Active Assignments List */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm col-span-2 space-y-4">
                    <div>
                      <h3 className="text-xs font-black uppercase text-slate-700 mb-1">Active Subject Teacher Assignments</h3>
                      <p className="text-[10px] text-slate-400 font-medium">Verify or delete the existing class-subject-teacher mappings.</p>
                    </div>

                    <div className="max-h-[500px] overflow-y-auto border border-slate-100 rounded-lg">
                      <table className="w-full text-left text-xs border-collapse bg-white">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                            <th className="p-2">Teacher Name</th>
                            <th className="p-2">Class Room</th>
                            <th className="p-2">Subject Course</th>
                            <th className="p-2 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {state.subjectTeachers.length === 0 ? (
                            <tr>
                              <td colSpan={4} className="p-4 text-center text-slate-400 italic">No subject-teacher assignments recorded yet.</td>
                            </tr>
                          ) : (
                            state.subjectTeachers.map(st => {
                              const tUser = state.users.find(u => u.id === st.teacher_id);
                              const cls = state.classes.find(c => c.id === st.class_id);
                              const sub = state.subjects.find(s => s.id === st.subject_id);

                              return (
                                <tr key={st.id} className="border-b border-slate-100 hover:bg-slate-5/20 text-[11px] font-medium text-slate-700">
                                  <td className="p-2 font-bold text-slate-800">{tUser?.full_name || 'Unknown Teacher'}</td>
                                  <td className="p-2 text-slate-500 font-bold">{cls?.class_name || 'Unknown Class'}</td>
                                  <td className="p-2 text-emerald-900 font-bold">{sub?.subject_name || 'Unknown Subject'} ({sub?.subject_code || '-'})</td>
                                  <td className="p-2 text-right">
                                    <button
                                      onClick={() => handleRemoveTeacherAssignment(st.id)}
                                      className="px-2 py-0.5 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-bold"
                                    >
                                      Remove Connection
                                    </button>
                                  </td>
                                </tr>
                              );
                            })
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 5: GRADING SCALES */}
          {activeTab === 'grading' && (
            <div className="space-y-6">
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Dynamic Grading Scales</h3>
                    <p className="text-xs text-slate-400 font-medium mt-1">Define custom scoring scales, letter grades, character metrics, and assign them to classes</p>
                  </div>
                  <div className="flex gap-2">
                    <button
                      onClick={() => {
                        setEditingGradingScale(null);
                        setGradingScaleForm({ scale_name: '', scale_type: 'academic', description: '' });
                        setShowGradingModal(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm"
                    >
                      <Plus size={14} /> Create Scale
                    </button>
                    <button
                      onClick={() => {
                        setAssignForm({ class_id: '', academic_scale_id: '', behaviour_scale_id: '', skills_scale_id: '' });
                        setShowAssignScaleModal(true);
                      }}
                      className="flex items-center gap-1 px-3 py-1.5 bg-blue-800 hover:bg-blue-900 text-white rounded text-xs font-bold transition-all shadow-sm"
                    >
                      <Layers size={14} /> Assign to Class
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {state.gradingScales.map(scale => {
                    const classAssignments = state.gradingAssignments.filter(
                      a => a.academic_scale_id === scale.id || a.behaviour_scale_id === scale.id || a.skills_scale_id === scale.id
                    );

                    return (
                      <div key={scale.id} className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 flex flex-col justify-between hover:border-slate-300 transition-all">
                        <div>
                          <div className="flex justify-between items-start">
                            <span className="text-[9px] uppercase font-black px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-mono tracking-wider">
                              {scale.scale_type} Scale
                            </span>
                            <div className="flex gap-1">
                              <button
                                onClick={() => {
                                  setEditingGradingScale(scale);
                                  setGradingScaleForm({
                                    scale_name: scale.scale_name,
                                    scale_type: scale.scale_type,
                                    description: scale.description || ''
                                  });
                                  setShowGradingModal(true);
                                }}
                                className="text-blue-700 hover:text-blue-900 font-bold text-[10px]"
                              >
                                Rename
                              </button>
                              <span className="text-slate-300">|</span>
                              <button
                                onClick={() => handleDeleteGradingScale(scale.id)}
                                className="text-red-700 hover:text-red-900 font-bold text-[10px]"
                              >
                                Delete
                              </button>
                            </div>
                          </div>
                          <h4 className="text-xs font-black text-slate-800 mt-2">{scale.scale_name}</h4>
                          <p className="text-[11px] text-slate-500 mt-1 leading-relaxed">{scale.description || 'No description provided.'}</p>

                          {/* Assigned Classes */}
                          <div className="mt-3">
                            <span className="text-[9px] font-bold text-slate-400 uppercase block">Active Class Assignments:</span>
                            <div className="flex flex-wrap gap-1 mt-1">
                              {classAssignments.map(asg => {
                                const cls = state.classes.find(c => c.id === asg.class_id);
                                return (
                                  <span key={asg.id} className="bg-slate-200 text-slate-700 px-1.5 py-0.5 rounded text-[9px] font-bold">
                                    {cls?.class_name || 'Class'}
                                  </span>
                                );
                              })}
                              {classAssignments.length === 0 && (
                                <span className="text-slate-400 text-[10px] italic font-medium">Not assigned to any class yet</span>
                              )}
                            </div>
                          </div>
                        </div>

                        <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center">
                          <span className="text-[10px] text-slate-500 font-medium">
                            {scale.scale_type === 'academic' && `${state.academicBands.filter(b => b.scale_id === scale.id).length} Grading Bands`}
                            {scale.scale_type === 'behaviour' && `${state.behaviourTraits.filter(t => t.scale_id === scale.id).length} Tracked Traits`}
                            {scale.scale_type === 'skills' && `${state.skillsTraits.filter(t => t.scale_id === scale.id).length} Psychomotor Metrics`}
                          </span>
                          <button
                            onClick={() => setSelectedScaleForConfig(scale)}
                            className="px-2.5 py-1 bg-slate-900 hover:bg-slate-800 text-white rounded text-[10px] font-bold transition-all"
                          >
                            Configure Rules →
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>

              {/* DYNAMIC SCALE DETAILS CONFIGURATION PANEL */}
              {selectedScaleForConfig && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-md">
                  <div className="flex justify-between items-center pb-3 border-b border-slate-100 mb-5">
                    <div>
                      <span className="text-[9px] uppercase font-black px-2 py-0.5 rounded bg-slate-900 text-white font-mono tracking-wider">
                        Configuring {selectedScaleForConfig.scale_type} Scale
                      </span>
                      <h3 className="text-sm font-black text-slate-800 mt-1">{selectedScaleForConfig.scale_name} Configuration</h3>
                    </div>
                    <button
                      onClick={() => setSelectedScaleForConfig(null)}
                      className="px-2 py-1 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold transition-colors"
                    >
                      Close Config Panel
                    </button>
                  </div>

                  {/* Academic Band Configuration */}
                  {selectedScaleForConfig.scale_type === 'academic' && (
                    <div className="space-y-4">
                      <div className="flex justify-between items-center">
                        <h4 className="text-xs font-black uppercase text-slate-600">Letter Grade Scale Ranges</h4>
                        <button
                          onClick={() => handleAddGradeBand(selectedScaleForConfig.id)}
                          className="flex items-center gap-1 px-2.5 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-[10px] font-bold"
                        >
                          <Plus size={12} /> Add Grade Row
                        </button>
                      </div>

                      <div className="border border-slate-200 rounded-lg overflow-hidden">
                        <table className="w-full text-left text-xs border-collapse">
                          <thead>
                            <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                              <th className="p-3">Letter Grade</th>
                              <th className="p-3">Min Score</th>
                              <th className="p-3">Max Score</th>
                              <th className="p-3">Teacher Remark</th>
                              <th className="p-3">Grade Points</th>
                              <th className="p-3 text-right">Action</th>
                            </tr>
                          </thead>
                          <tbody>
                            {state.academicBands
                              .filter(b => b.scale_id === selectedScaleForConfig.id)
                              .sort((a, b) => b.min_score - a.min_score)
                              .map(band => (
                                <tr key={band.id} className="border-b border-slate-100 font-semibold">
                                  <td className="p-2">
                                    <input
                                      type="text"
                                      value={band.letter_grade}
                                      onChange={e => handleUpdateGradeBand(band.id, { letter_grade: e.target.value })}
                                      className="border border-slate-200 rounded p-1 w-16 text-center font-bold text-slate-900"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      value={band.min_score}
                                      onChange={e => handleUpdateGradeBand(band.id, { min_score: Number(e.target.value) })}
                                      className="border border-slate-200 rounded p-1 w-20 text-center font-mono text-slate-800"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      value={band.max_score}
                                      onChange={e => handleUpdateGradeBand(band.id, { max_score: Number(e.target.value) })}
                                      className="border border-slate-200 rounded p-1 w-20 text-center font-mono text-slate-800"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="text"
                                      value={band.grade_remark}
                                      onChange={e => handleUpdateGradeBand(band.id, { grade_remark: e.target.value })}
                                      className="border border-slate-200 rounded p-1 w-full text-slate-700 font-medium"
                                    />
                                  </td>
                                  <td className="p-2">
                                    <input
                                      type="number"
                                      step="0.1"
                                      value={band.grade_point}
                                      onChange={e => handleUpdateGradeBand(band.id, { grade_point: Number(e.target.value) })}
                                      className="border border-slate-200 rounded p-1 w-20 text-center font-mono text-slate-800"
                                    />
                                  </td>
                                  <td className="p-2 text-right">
                                    <button
                                      onClick={() => handleDeleteGradeBand(band.id)}
                                      className="p-1 text-red-600 hover:bg-red-50 rounded"
                                    >
                                      Remove
                                    </button>
                                  </td>
                                </tr>
                              ))}
                          </tbody>
                        </table>
                      </div>
                    </div>
                  )}

                  {/* Behaviour Traits Configuration */}
                  {selectedScaleForConfig.scale_type === 'behaviour' && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase text-slate-600">Behavioral Character Traits Configuration</h4>
                      <p className="text-[11px] text-slate-400">Add or edit behavior parameters that class teachers rate from 1 to 5.</p>

                      <div className="flex flex-wrap gap-2 p-4 bg-slate-50 border border-slate-150 rounded-lg">
                        {state.behaviourTraits
                          .filter(t => t.scale_id === selectedScaleForConfig.id)
                          .map(trait => (
                            <span key={trait.id} className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm">
                              {trait.trait_name}
                              <button
                                onClick={() => handleDeleteBehaviourTrait(trait.id)}
                                className="text-red-500 hover:text-red-700 font-bold ml-1"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        {state.behaviourTraits.filter(t => t.scale_id === selectedScaleForConfig.id).length === 0 && (
                          <span className="text-slate-400 italic text-xs">No behavioral traits defined. Create some below!</span>
                        )}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const input = (e.target as any).traitNameInput;
                          handleAddBehaviourTrait(selectedScaleForConfig.id, input.value);
                          input.value = '';
                        }}
                        className="flex gap-2 max-w-md"
                      >
                        <input
                          required
                          name="traitNameInput"
                          placeholder="e.g. Punctuality, Neatness, Attentiveness"
                          className="border border-slate-200 rounded p-2 text-xs flex-1"
                        />
                        <button type="submit" className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded">
                          Add Character Metric
                        </button>
                      </form>
                    </div>
                  )}

                  {/* Psychomotor Skills Configuration */}
                  {selectedScaleForConfig.scale_type === 'skills' && (
                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase text-slate-600">Psychomotor / Physical Skills Configuration</h4>
                      <p className="text-[11px] text-slate-400">Add or edit skills/dexterity traits rated from 1 to 5 (e.g., Sports, Arts, Crafts).</p>

                      <div className="flex flex-wrap gap-2 p-4 bg-slate-50 border border-slate-150 rounded-lg">
                        {state.skillsTraits
                          .filter(t => t.scale_id === selectedScaleForConfig.id)
                          .map(trait => (
                            <span key={trait.id} className="inline-flex items-center gap-1 bg-white border border-slate-200 rounded px-2.5 py-1 text-xs font-bold text-slate-700 shadow-sm">
                              {trait.trait_name}
                              <button
                                onClick={() => handleDeleteSkillsTrait(trait.id)}
                                className="text-red-500 hover:text-red-700 font-bold ml-1"
                              >
                                ×
                              </button>
                            </span>
                          ))}
                        {state.skillsTraits.filter(t => t.scale_id === selectedScaleForConfig.id).length === 0 && (
                          <span className="text-slate-400 italic text-xs">No psychomotor traits defined. Create some below!</span>
                        )}
                      </div>

                      <form
                        onSubmit={(e) => {
                          e.preventDefault();
                          const input = (e.target as any).skillNameInput;
                          handleAddSkillsTrait(selectedScaleForConfig.id, input.value);
                          input.value = '';
                        }}
                        className="flex gap-2 max-w-md"
                      >
                        <input
                          required
                          name="skillNameInput"
                          placeholder="e.g. Handwriting, Sports, Musical Skills"
                          className="border border-slate-200 rounded p-2 text-xs flex-1"
                        />
                        <button type="submit" className="px-4 py-2 bg-slate-900 text-white text-xs font-bold rounded">
                          Add Physical Metric
                        </button>
                      </form>
                    </div>
                  )}
                </div>
              )}

              {/* MODAL: CREATE OR EDIT GRADING SCALE */}
              {showGradingModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">
                      {editingGradingScale ? 'Edit Scale Information' : 'Create Grading Scale'}
                    </h3>
                    <form onSubmit={handleSaveGradingScale} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Grading Scale Name</label>
                        <input
                          required
                          type="text"
                          value={gradingScaleForm.scale_name}
                          onChange={e => setGradingScaleForm({ ...gradingScaleForm, scale_name: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-bold text-slate-800"
                          placeholder="e.g. Senior WAEC Standard, Junior Basic Standard"
                        />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Scale Dimension Type</label>
                        <select
                          disabled={!!editingGradingScale}
                          value={gradingScaleForm.scale_type}
                          onChange={e => setGradingScaleForm({ ...gradingScaleForm, scale_type: e.target.value as any })}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white disabled:bg-slate-50 disabled:text-slate-500 font-medium"
                        >
                          <option value="academic">Academic Grade Bands (A to F)</option>
                          <option value="behaviour">Behavioral Ratings (1 to 5)</option>
                          <option value="skills">Psychomotor Ratings (1 to 5)</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Scale Description</label>
                        <textarea
                          value={gradingScaleForm.description}
                          onChange={e => setGradingScaleForm({ ...gradingScaleForm, description: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs h-20"
                          placeholder="Provide descriptive purpose..."
                        />
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button
                          type="button"
                          onClick={() => { setShowGradingModal(false); setEditingGradingScale(null); }}
                          className="px-3 py-1.5 bg-slate-100 rounded text-xs"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">
                          {editingGradingScale ? 'Save Changes' : 'Create Scale'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {/* MODAL: ASSIGN GRADING SCALES TO CLASSROOMS */}
              {showAssignScaleModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Assign Scales to Class</h3>
                    <form onSubmit={handleSaveScaleAssignment} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Select Target Class</label>
                        <select
                          required
                          value={assignForm.class_id}
                          onChange={e => setAssignForm({ ...assignForm, class_id: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold"
                        >
                          <option value="">Select Classroom</option>
                          {state.classes.map(c => (
                            <option key={c.id} value={c.id}>{c.class_name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Academic Grade Scale</label>
                        <select
                          required
                          value={assignForm.academic_scale_id}
                          onChange={e => setAssignForm({ ...assignForm, academic_scale_id: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white"
                        >
                          <option value="">Select Academic Scale</option>
                          {state.gradingScales.filter(s => s.scale_type === 'academic').map(s => (
                            <option key={s.id} value={s.id}>{s.scale_name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Behaviour Scale</label>
                        <select
                          required
                          value={assignForm.behaviour_scale_id}
                          onChange={e => setAssignForm({ ...assignForm, behaviour_scale_id: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white"
                        >
                          <option value="">Select Behaviour Scale</option>
                          {state.gradingScales.filter(s => s.scale_type === 'behaviour').map(s => (
                            <option key={s.id} value={s.id}>{s.scale_name}</option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Psychomotor Skills Scale</label>
                        <select
                          required
                          value={assignForm.skills_scale_id}
                          onChange={e => setAssignForm({ ...assignForm, skills_scale_id: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white"
                        >
                          <option value="">Select Psychomotor Scale</option>
                          {state.gradingScales.filter(s => s.scale_type === 'skills').map(s => (
                            <option key={s.id} value={s.id}>{s.scale_name}</option>
                          ))}
                        </select>
                      </div>

                      <div className="flex justify-end gap-2 pt-4">
                        <button
                          type="button"
                          onClick={() => setShowAssignScaleModal(false)}
                          className="px-3 py-1.5 bg-slate-100 rounded text-xs"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">
                          Save Assignment
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 6: CA STRUCTURES */}
          {activeTab === 'ca' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Continuous Assessment (CA) Layouts</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">Configure CA component proportions per class. All components MUST sum to exactly 100%.</p>
                </div>
                <button
                  onClick={() => {
                    setEditingCa(null);
                    setCaForm({ class_id: '', ca_label: '', max_score: 15 });
                    setShowCaModal(true);
                  }}
                  className="flex items-center gap-1 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all"
                >
                  <Plus size={14} /> Add CA Part
                </button>
              </div>

              <div className="grid grid-cols-2 gap-6">
                {state.classes.map(c => {
                  const classCas = state.caStructures.filter(ca => ca.class_id === c.id);
                  const totalPercent = classCas.reduce((sum, item) => sum + item.max_score, 0);

                  return (
                    <div key={c.id} className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 flex flex-col justify-between">
                      <div>
                        <div className="flex justify-between items-center pb-2 border-b border-slate-100 mb-3">
                          <div>
                            <span className="font-bold text-slate-800 text-xs uppercase">{c.class_name}</span>
                          </div>
                          <span className={`text-[10px] font-black uppercase px-2 py-0.5 rounded ${totalPercent === 100 ? 'bg-emerald-100 text-emerald-800' : 'bg-red-100 text-red-800'}`}>
                            {totalPercent}% {totalPercent === 100 ? '✅ Ready' : '⚠️ Unbalanced'}
                          </span>
                        </div>

                        {/* Quick Presets row */}
                        <div className="flex items-center gap-1.5 mb-4 bg-white p-2 rounded border border-slate-150">
                          <span className="text-[9px] font-black uppercase text-slate-400">Layout Presets:</span>
                          <button
                            onClick={() => handleApplyPreset(c.id, '30-70')}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[9px] font-bold"
                          >
                            15/15/70
                          </button>
                          <button
                            onClick={() => handleApplyPreset(c.id, '40-60')}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[9px] font-bold"
                          >
                            20/20/60
                          </button>
                          <button
                            onClick={() => handleApplyPreset(c.id, '20-20-60')}
                            className="px-2 py-0.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-[9px] font-bold"
                          >
                            10/10/80
                          </button>
                        </div>

                        <div className="space-y-2">
                          {classCas.map(ca => (
                            <div key={ca.id} className="flex justify-between items-center bg-white p-2.5 rounded border border-slate-100 text-xs font-semibold">
                              <div className="flex flex-col">
                                <span className="text-slate-700">{ca.ca_label}</span>
                                <span className="text-[10px] font-mono text-emerald-800 font-bold">Cap: {ca.max_score}%</span>
                              </div>
                              <div className="flex gap-2">
                                <button
                                  onClick={() => {
                                    setEditingCa(ca);
                                    setCaForm({
                                      class_id: ca.class_id,
                                      ca_label: ca.ca_label,
                                      max_score: ca.max_score
                                    });
                                    setShowCaModal(true);
                                  }}
                                  className="text-blue-700 hover:underline text-[10px] font-bold"
                                >
                                  Edit
                                </button>
                                <button
                                  onClick={() => handleDeleteCa(ca.id)}
                                  className="text-red-600 hover:underline text-[10px] font-bold"
                                >
                                  Remove
                                </button>
                              </div>
                            </div>
                          ))}
                          {classCas.length === 0 && (
                            <p className="text-xs text-slate-400 italic text-center p-3">No assessment components defined.</p>
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })}
              </div>

              {showCaModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">
                      {editingCa ? 'Edit CA Part' : 'Define CA Component'}
                    </h3>
                    <form onSubmit={handleSaveCa} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Class</label>
                        <select
                          disabled={!!editingCa}
                          value={caForm.class_id}
                          onChange={e => setCaForm({ ...caForm, class_id: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white disabled:bg-slate-50 disabled:text-slate-500"
                        >
                          <option value="">Select Class</option>
                          {state.classes.map(c => (
                            <option key={c.id} value={c.id}>{c.class_name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Component Label (e.g. First Test)</label>
                        <input required type="text" value={caForm.ca_label} onChange={e => setCaForm({ ...caForm, ca_label: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Maximum Score Percentage (e.g. 15)</label>
                        <input required type="number" value={caForm.max_score} onChange={e => setCaForm({ ...caForm, max_score: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button
                          type="button"
                          onClick={() => { setShowCaModal(false); setEditingCa(null); }}
                          className="px-3 py-1.5 bg-slate-100 rounded text-xs"
                        >
                          Cancel
                        </button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">
                          {editingCa ? 'Update Part' : 'Add Component'}
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 7: GENERATE RESULTS */}
          {activeTab === 'results' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Academics Results Compiler</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">Summate continuous assessments, determine rank placements, and generate printable report cards or broadsheets.</p>
                </div>
              </div>

              {/* Subtabs Bar */}
              <div className="flex flex-wrap gap-4 border-b border-slate-200 pb-2 mb-4 text-left">
                <button
                  type="button"
                  onClick={() => setResultsSubTab('report-cards')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    resultsSubTab === 'report-cards' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Report Cards Compiler
                </button>
                <button
                  type="button"
                  onClick={() => setResultsSubTab('broadsheets')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    resultsSubTab === 'broadsheets' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Class Broadsheets
                </button>
              </div>

              {resultsSubTab === 'report-cards' ? (
                <>
                  <div className="grid grid-cols-2 gap-6">
                    {state.classes.map(c => {
                      const classResults = state.results.filter(r => r.class_id === c.id);
                  return (
                    <div key={c.id} className="border border-slate-200 rounded-lg p-5 bg-slate-50 flex items-center justify-between">
                      <div>
                        <h4 className="text-sm font-black text-slate-800">{c.class_name} Results Box</h4>
                        <span className="text-[10px] text-slate-500 font-semibold block mt-1">
                          {classResults.length > 0 ? `✅ Results available for ${classResults.length} students` : '⚠️ Calculations pending'}
                        </span>
                      </div>
                      <div className="flex flex-col gap-2 w-48">
                        <button
                          onClick={() => handleTriggerResults(c.id)}
                          className="flex items-center justify-center gap-1 px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow w-full"
                        >
                          Compute Results
                        </button>
                        <button
                          onClick={() => setSelectedResultsClassId(c.id === selectedResultsClassId ? '' : c.id)}
                          className={`flex items-center justify-center gap-1 px-4 py-2 rounded-lg text-xs font-bold transition-all border w-full ${
                            selectedResultsClassId === c.id
                              ? 'bg-emerald-50 text-emerald-800 border-emerald-200'
                              : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                          }`}
                        >
                          Manage Remarks & Cards
                        </button>
                        {classResults.length > 0 && (
                          <button
                            onClick={() => setBatchPrintClassId(c.id)}
                            className="flex items-center justify-center gap-1.5 px-4 py-2 bg-indigo-950 hover:bg-indigo-900 text-white rounded-lg text-xs font-black uppercase tracking-wider transition-all shadow w-full cursor-pointer"
                          >
                            <Printer size={13} />
                            Batch Print Cards
                          </button>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>

              {selectedResultsClassId && (() => {
                const selectedClass = state.classes.find(cls => cls.id === selectedResultsClassId);
                if (!selectedClass) return null;

                const classResults = state.results.filter(r => r.class_id === selectedResultsClassId);
                const classStudents = state.students.filter(s => s.class_id === selectedResultsClassId && s.status === 'active');

                return (
                  <div className="mt-8 border-t border-slate-200 pt-6 space-y-6 animate-fade-in">
                    <div className="flex items-center justify-between bg-emerald-50/50 p-4 rounded-lg border border-emerald-100">
                      <div>
                        <h4 className="text-xs font-black uppercase text-emerald-950">
                          Remarks & Report Cards: {selectedClass.class_name}
                        </h4>
                        <p className="text-[11px] text-slate-500 font-medium mt-0.5">
                          Update teacher comments and principal comments in bulk or individually. View or print student cards.
                        </p>
                      </div>

                      <div className="flex gap-2 items-center">
                        <button
                          type="button"
                          onClick={() => handleDownloadRemarksTemplate(selectedResultsClassId)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded text-xs font-bold transition-all shadow-sm"
                        >
                          <Download size={13} />
                          Download Template
                        </button>
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm cursor-pointer hover:shadow-md">
                          <Upload size={13} />
                          Upload Remarks CSV
                          <input
                            type="file"
                            accept=".csv"
                            onChange={(e) => handleUploadRemarksCSV(e, selectedResultsClassId)}
                            className="hidden"
                          />
                        </label>
                        <button
                          type="button"
                          onClick={() => setBatchPrintClassId(selectedResultsClassId)}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-950 hover:bg-indigo-900 text-white rounded text-xs font-bold transition-all shadow-sm hover:shadow cursor-pointer"
                        >
                          <Printer size={13} />
                          Batch Print Cards
                        </button>
                      </div>
                    </div>

                    <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                            <th className="p-3">Admission No</th>
                            <th className="p-3">Student Name</th>
                            <th className="p-3">Rank / Avg</th>
                            <th className="p-3 w-1/3">Class Teacher Remark</th>
                            <th className="p-3 w-1/3">Principal Remark</th>
                            <th className="p-3 text-center">Action</th>
                          </tr>
                        </thead>
                        <tbody>
                          {classStudents.map(st => {
                            const user = state.users.find(u => u.id === st.user_id);
                            const res = classResults.find(r => r.student_id === st.id);

                            return (
                              <tr key={st.id} className="border-b border-slate-100 font-semibold text-slate-800">
                                <td className="p-3 font-mono text-slate-500">{st.admission_number}</td>
                                <td className="p-3 font-bold text-slate-900">{user?.full_name}</td>
                                <td className="p-3">
                                  {res ? (
                                    <div className="flex flex-col">
                                      <span className="font-extrabold text-emerald-850">Avg: {res.average.toFixed(1)}%</span>
                                      <span className="text-[9px] text-slate-400 font-black">Rank: {res.position}{getOrdinalSuffix(res.position)}</span>
                                    </div>
                                  ) : (
                                    <span className="text-amber-600 bg-amber-50 px-1.5 py-0.5 rounded text-[9px]">Draft (No Computation)</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  {res ? (
                                    <textarea
                                      rows={2}
                                      value={res.class_teacher_remark || ''}
                                      onChange={(e) => handleUpdateSingleRemark(res.id, 'class_teacher_remark', e.target.value)}
                                      placeholder="Teacher's comments..."
                                      className="w-full border border-slate-200 p-1.5 rounded text-[11px] font-medium bg-slate-50/50 focus:bg-white transition-all resize-none"
                                    />
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">Compute results first</span>
                                  )}
                                </td>
                                <td className="p-3">
                                  {res ? (
                                    <textarea
                                      rows={2}
                                      value={res.principal_remark || ''}
                                      onChange={(e) => handleUpdateSingleRemark(res.id, 'principal_remark', e.target.value)}
                                      placeholder="Principal's comments..."
                                      className="w-full border border-slate-200 p-1.5 rounded text-[11px] font-medium bg-slate-50/50 focus:bg-white transition-all resize-none"
                                    />
                                  ) : (
                                    <span className="text-slate-400 italic text-[11px]">Compute results first</span>
                                  )}
                                </td>
                                <td className="p-3 text-center">
                                  <button
                                    onClick={() => setSelectedStudentForReportCard(st)}
                                    className="inline-flex items-center gap-1 px-3 py-1.5 bg-emerald-50 hover:bg-emerald-100 text-emerald-850 rounded-lg text-[11px] font-black transition-all border border-emerald-100"
                                  >
                                    <Printer size={12} />
                                    Print Card
                                  </button>
                                </td>
                              </tr>
                            );
                          })}
                          {classStudents.length === 0 && (
                            <tr>
                              <td colSpan={6} className="p-8 text-center text-slate-400 italic font-semibold">
                                No active students found in this classroom.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                );
              })()}
              </>
              ) : (
                // BROADSHEETS SUBTAB
                <div className="space-y-6">
                  <div className="bg-slate-50 border border-slate-200 rounded-xl p-5 space-y-4">
                    <h4 className="text-xs font-black uppercase text-slate-700">Class Broadsheets Directory</h4>
                    <p className="text-xs text-slate-400 font-semibold leading-tight">
                      Review, generate, and publish terminal broadsheets for each classroom. Generated broadsheets are instantly accessible to their respective class teachers.
                    </p>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    {state.classes.map(c => {
                      const activeSession = state.sessions.find(s => s.is_active)!;
                      const term = activeSession.current_term;
                      const sessionYear = activeSession.session_year;
                      
                      const classStudents = state.students.filter(s => s.class_id === c.id && s.status === 'active');
                      const classResults = state.results.filter(r => r.class_id === c.id && r.term === term && r.session_year === sessionYear);
                      
                      const broadsheetId = `${c.id}_${term}_${sessionYear}`;
                      const isGenerated = state.generated_broadsheets?.includes(broadsheetId);
                      const hasComputed = classResults.length > 0;

                      // Find teacher name
                      const classTeacherUser = state.users.find(u => u.id === c.class_teacher_id);
                      const teacherName = classTeacherUser ? classTeacherUser.full_name : 'N/A';

                      return (
                        <div key={c.id} className="border border-slate-200 rounded-xl p-5 bg-white shadow-sm flex flex-col justify-between space-y-4 hover:shadow-md transition-all">
                          <div className="flex justify-between items-start">
                            <div>
                              <h4 className="text-sm font-black text-slate-800">{c.class_name}</h4>
                              <p className="text-[11px] text-slate-500 font-semibold mt-1">
                                Class Teacher: <span className="text-slate-800 font-bold">{teacherName}</span>
                              </p>
                              <p className="text-[10px] text-slate-400 font-semibold mt-0.5">
                                Students: <span className="text-slate-700 font-bold">{classStudents.length}</span> &bull; 
                                Section: <span className="text-slate-700 font-bold">{c.section}</span>
                              </p>
                            </div>
                            <div>
                              <span className={`inline-block text-[10px] font-black uppercase px-2.5 py-1 rounded-full border ${
                                isGenerated
                                  ? 'bg-emerald-100 text-emerald-800 border-emerald-200'
                                  : 'bg-amber-100 text-amber-800 border-amber-200'
                              }`}>
                                {isGenerated ? '✅ Generated & Published' : '⚠️ Pending Generation'}
                              </span>
                            </div>
                          </div>

                          <div className="flex gap-2">
                            {isGenerated ? (
                              <>
                                <button
                                  type="button"
                                  onClick={() => setSelectedBroadsheetClassId(c.id)}
                                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow shadow-emerald-900/10"
                                >
                                  <Eye size={13} />
                                  View / Print
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    try {
                                      const updatedState = generateClassResults(c.id, term, sessionYear, state);
                                      updateState({
                                        ...updatedState,
                                        generated_broadsheets: state.generated_broadsheets // Keep it generated
                                      });
                                      showToast(`Broadsheet results successfully re-compiled and updated for ${c.class_name}!`);
                                    } catch (e: any) {
                                      alert(e.message || "Failed to update class results.");
                                    }
                                  }}
                                  className="px-2 py-2 border border-amber-300 bg-amber-50 hover:bg-amber-100 text-amber-800 rounded-lg text-xs font-bold transition-all"
                                  title="Re-compile student results for any updated grades"
                                >
                                  Update
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    const updated = (state.generated_broadsheets || []).filter(id => id !== broadsheetId);
                                    updateState({ ...state, generated_broadsheets: updated });
                                  }}
                                  className="px-3 py-2 border border-red-200 hover:bg-red-50 text-red-600 rounded-lg text-xs font-bold transition-all"
                                  title="Revoke publishing to class teacher"
                                >
                                  Revoke
                                </button>
                              </>
                            ) : (
                              <>
                                <button
                                  type="button"
                                  onClick={() => {
                                    try {
                                      let currentState = state;
                                      // If not computed, automatically compute results on the fly
                                      if (!hasComputed) {
                                        currentState = generateClassResults(c.id, term, sessionYear, state);
                                      }
                                      const updated = [...(currentState.generated_broadsheets || []), broadsheetId];
                                      updateState({ ...currentState, generated_broadsheets: updated });
                                      showToast(`Broadsheet successfully generated and published for ${c.class_name}!`);
                                    } catch (e: any) {
                                      alert(e.message || "Failed to generate broadsheet results.");
                                    }
                                  }}
                                  className="flex-1 flex items-center justify-center gap-1 px-3 py-2 bg-amber-600 hover:bg-amber-700 text-white rounded-lg text-xs font-bold transition-all shadow shadow-amber-900/10"
                                >
                                  Generate Broadsheet
                                </button>
                                <button
                                  type="button"
                                  onClick={() => {
                                    try {
                                      if (!hasComputed) {
                                        const updatedState = generateClassResults(c.id, term, sessionYear, state);
                                        updateState(updatedState);
                                      }
                                      setSelectedBroadsheetClassId(c.id);
                                    } catch (e: any) {
                                      alert(e.message || "Failed to compile preview results.");
                                    }
                                  }}
                                  className="px-3 py-2 border border-slate-200 hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition-all"
                                >
                                  Preview Draft
                                </button>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 8: FINANCE / BURSARY */}
          {activeTab === 'finance' && (
            <div className="space-y-6">
              {/* Sub tabs */}
              <div className="flex flex-wrap gap-4 border-b border-slate-200 pb-2 text-left">
                <button
                  onClick={() => setFinanceSubTab('ledger')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    financeSubTab === 'ledger' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Financial Ledger
                </button>
                <button
                  onClick={() => setFinanceSubTab('fee_config')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    financeSubTab === 'fee_config' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Fee Schedules (Config)
                </button>
                <button
                  onClick={() => setFinanceSubTab('scholarships')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    financeSubTab === 'scholarships' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Scholarships & Discounts
                </button>
                <button
                  onClick={() => setFinanceSubTab('debtors')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    financeSubTab === 'debtors' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  All Students Finances (Debtors)
                </button>
                <button
                  onClick={() => {
                    setFinanceSubTab('accountants');
                    setEditingAccountant(null);
                    setAccountantForm({ full_name: '', email: '', phone: '', password: '', username: '' });
                  }}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    financeSubTab === 'accountants' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Onboard Accountants
                </button>
                <button
                  onClick={() => setFinanceSubTab('reports')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    financeSubTab === 'reports' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Financial Reports & Analytics
                </button>
              </div>

              {financeSubTab === 'ledger' && (
                <>
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Financial Bursary ledger</h3>
                    <p className="text-xs text-slate-400 font-medium">Fee schedules, payments collections, and school expenditure logs</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setShowFeeModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold border border-slate-200 transition-colors">
                      <Plus size={12} /> Fee Schedule
                    </button>
                    <button onClick={() => setShowPaymentModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-colors shadow">
                      <DollarSign size={12} /> Record Payment
                    </button>
                    <button onClick={() => setShowExpenseModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-red-800 hover:bg-red-900 text-white rounded text-xs font-bold transition-colors shadow">
                      <ArrowRight size={12} /> Log Expense
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Payments list */}
                  <div>
                    <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">Recent Student Payments</h4>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                          <th className="p-2">Receipt</th>
                          <th className="p-2">Student</th>
                          <th className="p-2 text-right">Paid</th>
                          <th className="p-2 text-center">Receipt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.payments.slice(0, 5).map(pmt => {
                          const student = state.students.find(s => s.id === pmt.student_id);
                          const user = state.users.find(u => u.id === student?.user_id);
                          return (
                            <tr key={pmt.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                              <td className="p-2 font-mono text-slate-500">{pmt.receipt_number}</td>
                              <td className="p-2 text-slate-800">{user?.full_name}</td>
                              <td className="p-2 text-right text-emerald-800 font-mono">{formatNaira(pmt.amount_paid)}</td>
                              <td className="p-2 text-center">
                                <button
                                  onClick={() => setSelectedPaymentForReceipt(pmt)}
                                  className="text-[10px] font-bold text-emerald-800 hover:underline"
                                >
                                  Print Receipt
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Expenses List */}
                  <div>
                    <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">School Expenditure Log</h4>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-100">
                          <th className="p-2">Title</th>
                          <th className="p-2 text-right">Amount</th>
                          <th className="p-2">Category</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.expenses.slice(0, 5).map(exp => (
                          <tr key={exp.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                            <td className="p-2 text-slate-700">{exp.expense_title}</td>
                            <td className="p-2 text-right text-red-600 font-mono">{formatNaira(exp.amount)}</td>
                            <td className="p-2"><span className="bg-slate-100 px-2 py-0.5 rounded text-[9px] font-bold">{exp.category}</span></td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>

              {/* MODALS */}
              {showFeeModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Define Fee Schedule</h3>
                    <form onSubmit={handleSaveFee} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Fee Label (e.g. Tuition Fee)</label>
                        <input required type="text" value={feeForm.fee_name} onChange={e => setFeeForm({ ...feeForm, fee_name: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Amount in Naira (₦)</label>
                        <input required type="number" value={feeForm.amount} onChange={e => setFeeForm({ ...feeForm, amount: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Classroom</label>
                        <select value={feeForm.class_id} onChange={e => setFeeForm({ ...feeForm, class_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="">All Classes</option>
                          {state.classes.map(c => (
                            <option key={c.id} value={c.id}>{c.class_name}</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Due Date</label>
                        <input required type="date" value={feeForm.due_date} onChange={e => setFeeForm({ ...feeForm, due_date: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => setShowFeeModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Define Fee</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {showPaymentModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Record Fee Collection</h3>
                    <form onSubmit={handleSavePayment} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Student</label>
                        <select value={paymentForm.student_id} onChange={e => setPaymentForm({ ...paymentForm, student_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="">Select Student</option>
                          {state.students.map(s => {
                            const u = state.users.find(usr => usr.id === s.user_id);
                            return <option key={s.id} value={s.id}>{u?.full_name} ({s.admission_number})</option>;
                          })}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Fee Obligation</label>
                        <select value={paymentForm.fee_id} onChange={e => setPaymentForm({ ...paymentForm, fee_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="">Select Fee Schedule</option>
                          {state.fees.map(f => (
                            <option key={f.id} value={f.id}>{f.fee_name} ({formatNaira(f.amount)})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Amount Paid (₦)</label>
                        <input required type="number" value={paymentForm.amount_paid} onChange={e => setPaymentForm({ ...paymentForm, amount_paid: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Payment Method</label>
                        <select value={paymentForm.payment_method} onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value as any })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="bank_transfer">Bank Transfer</option>
                          <option value="cash">Cash Payment</option>
                          <option value="pos">POS Terminal</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => setShowPaymentModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Record Cash</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {showExpenseModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Log School Expense</h3>
                    <form onSubmit={handleSaveExpense} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Expenditure Title</label>
                        <input required type="text" value={expenseForm.expense_title} onChange={e => setExpenseForm({ ...expenseForm, expense_title: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Amount (₦)</label>
                        <input required type="number" value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Category</label>
                        <select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option>Stationery</option>
                          <option>Fuel & Power</option>
                          <option>Repairs & Maintenance</option>
                          <option>Salaries & Allowances</option>
                        </select>
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => setShowExpenseModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Log Cost</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}

          {financeSubTab === 'accountants' && (
            <div className="grid grid-cols-12 gap-6 text-left">
                  {/* Left Column - Onboard Form */}
                  <div className="col-span-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm h-fit">
                    <h3 className="text-xs font-black uppercase text-slate-700 mb-1">
                      {editingAccountant ? 'Edit Accountant Profile' : 'Onboard Accountant Staff'}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium mb-4">
                      Fill in credentials to provision system-wide financial access.
                    </p>

                    <form onSubmit={handleSaveAccountant} className="space-y-4">
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Full Name</label>
                        <input
                          required
                          type="text"
                          placeholder="e.g. John Doe"
                          value={accountantForm.full_name}
                          onChange={e => setAccountantForm({ ...accountantForm, full_name: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Email Address</label>
                        <input
                          required
                          type="email"
                          placeholder="johndoe@school.com"
                          value={accountantForm.email}
                          onChange={e => setAccountantForm({ ...accountantForm, email: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Phone Number</label>
                        <input
                          required
                          type="text"
                          placeholder="08012345678"
                          value={accountantForm.phone}
                          onChange={e => setAccountantForm({ ...accountantForm, phone: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Username (Optional)</label>
                        <input
                          type="text"
                          placeholder="Auto-generated if blank"
                          value={accountantForm.username}
                          onChange={e => setAccountantForm({ ...accountantForm, username: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Password</label>
                        <input
                          type="password"
                          placeholder={editingAccountant ? "Leave blank to keep current" : `Default: ${state.settings.default_onboarding_password || 'password'}`}
                          value={accountantForm.password}
                          onChange={e => setAccountantForm({ ...accountantForm, password: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                        <p className="text-[9px] text-slate-400 font-medium mt-1">
                          You can customize default passwords under System Settings.
                        </p>
                      </div>

                      <div className="flex gap-2 pt-2">
                        {editingAccountant && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingAccountant(null);
                              setAccountantForm({ full_name: '', email: '', phone: '', password: '', username: '' });
                            }}
                            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs font-bold"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          className="flex-1 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm"
                        >
                          {editingAccountant ? 'Update Profile' : 'Register Accountant'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right Column - Directory Table */}
                  <div className="col-span-8 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-xs font-black uppercase text-slate-700 mb-1">Financial Staff Registry</h3>
                    <p className="text-[10px] text-slate-400 font-medium mb-4">
                      Active bursars and accounting staff with billing privileges.
                    </p>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                            <th className="p-3">Staff Member</th>
                            <th className="p-3">Username</th>
                            <th className="p-3">Email & Phone</th>
                            <th className="p-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {state.users
                            .filter(u => u.role === 'accountant')
                            .map(u => (
                              <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-5/10 font-medium">
                                <td className="p-3">
                                  <div className="font-bold text-slate-800">{u.full_name}</div>
                                  <div className="text-[10px] text-slate-400">ID: {u.id}</div>
                                </td>
                                <td className="p-3 font-mono text-[11px] font-bold text-slate-600">
                                  {u.username}
                                </td>
                                <td className="p-3">
                                  <div className="text-slate-700 font-bold">{u.email}</div>
                                  <div className="text-[10px] text-slate-400 font-bold">{u.phone}</div>
                                </td>
                                <td className="p-3 text-right">
                                  <div className="flex justify-end gap-1">
                                    <button
                                      onClick={() => {
                                        setEditingAccountant(u);
                                        setAccountantForm({
                                          full_name: u.full_name,
                                          email: u.email || '',
                                          phone: u.phone || '',
                                          username: u.username,
                                          password: ''
                                        });
                                      }}
                                      className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded text-[10px] font-bold"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => handleDeleteAccountant(u.id)}
                                      className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-bold"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}

                          {state.users.filter(u => u.role === 'accountant').length === 0 && (
                            <tr>
                              <td colSpan={4} className="text-center py-8 text-slate-400 italic">
                                No accountants registered. Onboard your first financial officer on the left!
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {financeSubTab === 'fee_config' && (
                <FeeConfigView state={state} updateState={updateState} showToast={showToast} />
              )}

              {financeSubTab === 'scholarships' && (
                <ScholarshipsView state={state} updateState={updateState} showToast={showToast} />
              )}

              {financeSubTab === 'debtors' && (
                <DebtorsView state={state} updateState={updateState} showToast={showToast} />
              )}

              {financeSubTab === 'reports' && (
                <FinancialReportsView state={state} showToast={showToast} />
              )}
            </div>
          )}

          {/* TAB 9: LIBRARY */}
          {activeTab === 'library' && (
            <div className="space-y-6">
              {/* Sub tabs */}
              <div className="flex gap-4 border-b border-slate-200 pb-2 text-left">
                <button
                  onClick={() => setLibrarySubTab('catalog')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    librarySubTab === 'catalog' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Books Catalog
                </button>
                <button
                  onClick={() => {
                    setLibrarySubTab('librarians');
                    setEditingLibrarian(null);
                    setLibrarianForm({ full_name: '', email: '', phone: '', password: '', username: '' });
                  }}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    librarySubTab === 'librarians' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Onboard Librarians
                </button>
                <button
                  onClick={() => setLibrarySubTab('reports')}
                  className={`text-xs font-black uppercase pb-1.5 border-b-2 px-1 transition-all ${
                    librarySubTab === 'reports' ? 'text-emerald-850 border-emerald-850' : 'text-slate-400 border-transparent hover:text-slate-600'
                  }`}
                >
                  Library Reports & Analytics
                </button>
              </div>

              {librarySubTab === 'catalog' && (
                <>
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Library Books Catalog</h3>
                    <p className="text-xs text-slate-400 font-medium">Add books, manage borrowings, and check return statuses</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setShowBookModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold border border-slate-200 transition-colors">
                      <Plus size={12} /> Catalog Book
                    </button>
                    <button onClick={() => setShowBorrowModal(true)} className="flex items-center gap-1 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-colors shadow">
                      <BookOpen size={12} /> Issue Book Loan
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-3 gap-6">
                  {state.books.map(bk => (
                    <div key={bk.id} className="border border-slate-200 p-4 rounded-lg bg-slate-50 flex flex-col justify-between hover:border-slate-300 transition-all">
                      <div>
                        <div className="flex justify-between items-start">
                          <span className="bg-emerald-50 text-emerald-800 font-bold px-2 py-0.5 rounded text-[9px] uppercase font-mono">{bk.category}</span>
                          <div className="flex gap-1.5 text-[10px] font-bold text-slate-400">
                            <button
                              onClick={() => {
                                setEditingBook(bk);
                                setBookForm({
                                  title: bk.title,
                                  author: bk.author,
                                  isbn: bk.isbn || '',
                                  category: bk.category,
                                  quantity: bk.quantity,
                                  shelf_location: bk.shelf_location
                                });
                                setShowBookModal(true);
                              }}
                              className="text-blue-700 hover:text-blue-900"
                            >
                              Edit
                            </button>
                            <span>|</span>
                            <button
                              onClick={() => handleDeleteBook(bk.id)}
                              className="text-red-700 hover:text-red-900"
                            >
                              Delete
                            </button>
                          </div>
                        </div>
                        <h4 className="text-xs font-black text-slate-800 mt-2 leading-tight">{bk.title}</h4>
                        <span className="text-[10px] text-slate-400 font-semibold block mt-1">Author: {bk.author}</span>
                      </div>
                      <div className="mt-4 pt-3 border-t border-slate-200 flex justify-between items-center text-xs">
                        <span className="text-slate-500">Available: <strong className="text-slate-800 font-bold">{bk.available_quantity} / {bk.quantity}</strong></span>
                        <span className="bg-slate-200 text-slate-700 font-mono px-2 py-0.5 rounded text-[10px] font-bold">{bk.shelf_location}</span>
                      </div>
                    </div>
                  ))}
                </div>

                <div className="mt-8">
                  <h4 className="text-xs font-black uppercase text-slate-700 mb-4">Active Book Loans Ledger</h4>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                        <th className="p-3">Book Title</th>
                        <th className="p-3">Borrower Name</th>
                        <th className="p-3">Borrow Date</th>
                        <th className="p-3">Due Date</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-right">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {state.borrowings.map(bor => {
                        const bk = state.books.find(b => b.id === bor.book_id);
                        const user = state.users.find(u => u.id === bor.borrower_id);
                        return (
                          <tr key={bor.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                            <td className="p-3 text-slate-800 font-bold">{bk?.title}</td>
                            <td className="p-3 text-emerald-950 font-bold">{user?.full_name} <span className="bg-slate-100 text-[9px] px-1.5 py-0.5 rounded uppercase">{bor.borrower_type}</span></td>
                            <td className="p-3 text-slate-500">{formatDateNigerian(bor.borrow_date)}</td>
                            <td className="p-3 text-slate-500 font-medium">{formatDateNigerian(bor.due_date)}</td>
                            <td className="p-3">
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                bor.status === 'returned' ? 'bg-emerald-100 text-emerald-850' :
                                bor.status === 'overdue' ? 'bg-red-100 text-red-800' : 'bg-amber-100 text-amber-800'
                              }`}>
                                {bor.status}
                              </span>
                            </td>
                            <td className="p-3 text-right">
                              {bor.status !== 'returned' && (
                                <button
                                  onClick={() => handleReturnBook(bor.id)}
                                  className="text-[10px] font-black bg-emerald-50 hover:bg-emerald-100 text-emerald-800 border border-emerald-100 px-2.5 py-1 rounded"
                                >
                                  Mark Returned
                                </button>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>

              {/* MODALS */}
              {showBookModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">{editingBook ? 'Edit Cataloged Book' : 'Catalog New Book'}</h3>
                    <form onSubmit={handleSaveBook} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Book Title</label>
                        <input required type="text" value={bookForm.title} onChange={e => setBookForm({ ...bookForm, title: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Author</label>
                        <input required type="text" value={bookForm.author} onChange={e => setBookForm({ ...bookForm, author: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Category / Genre</label>
                        <select value={bookForm.category} onChange={e => setBookForm({ ...bookForm, category: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs bg-white">
                          <option value="">Select Category</option>
                          <option>Mathematics</option>
                          <option>English Studies</option>
                          <option>Basic Science</option>
                          <option>Social Studies</option>
                        </select>
                      </div>
                      <div className="grid grid-cols-2 gap-2">
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Quantity</label>
                          <input required type="number" value={bookForm.quantity} onChange={e => setBookForm({ ...bookForm, quantity: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                        </div>
                        <div>
                          <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Shelf / Location</label>
                          <input required type="text" value={bookForm.shelf_location} onChange={e => setBookForm({ ...bookForm, shelf_location: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                        </div>
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => { setShowBookModal(false); setEditingBook(null); }} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">{editingBook ? 'Update Book' : 'Catalog Book'}</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}

              {showBorrowModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Issue Book Loan</h3>
                    <form onSubmit={handleSaveBorrow} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Select Catalogued Book</label>
                        <select value={borrowForm.book_id} onChange={e => setBorrowForm({ ...borrowForm, book_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="">Choose Book</option>
                          {state.books.map(b => (
                            <option key={b.id} value={b.id}>{b.title} (Qty: {b.available_quantity})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Borrower Category</label>
                        <select value={borrowForm.borrower_type} onChange={e => setBorrowForm({ ...borrowForm, borrower_type: e.target.value as any })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="student">Student</option>
                          <option value="teacher">Teacher</option>
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Borrower Account</label>
                        <select value={borrowForm.borrower_id} onChange={e => setBorrowForm({ ...borrowForm, borrower_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                          <option value="">Select Borrower</option>
                          {borrowForm.borrower_type === 'student' ? (
                            state.students.map(s => {
                              const u = state.users.find(usr => usr.id === s.user_id);
                              return <option key={s.id} value={s.user_id}>{u?.full_name} ({s.admission_number})</option>;
                            })
                          ) : (
                            state.teachers.map(t => {
                              const u = state.users.find(usr => usr.id === t.user_id);
                              return <option key={t.id} value={t.user_id}>{u?.full_name}</option>;
                            })
                          )}
                        </select>
                      </div>
                      <div className="flex justify-end gap-2 pt-4">
                        <button type="button" onClick={() => setShowBorrowModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                        <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Issue Loan</button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </>
          )}

          {librarySubTab === 'librarians' && (
            <div className="grid grid-cols-12 gap-6 text-left">
                  {/* Left Column - Onboard Form */}
                  <div className="col-span-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm h-fit">
                    <h3 className="text-xs font-black uppercase text-slate-700 mb-1">
                      {editingLibrarian ? 'Edit Librarian Profile' : 'Onboard Librarian Staff'}
                    </h3>
                    <p className="text-[10px] text-slate-400 font-medium mb-4">
                      Fill in credentials to provision system-wide library curation access.
                    </p>

                    <form onSubmit={handleSaveLibrarian} className="space-y-4">
                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Full Name</label>
                        <input
                          required
                          type="text"
                          placeholder="e.g. Jane Smith"
                          value={librarianForm.full_name}
                          onChange={e => setLibrarianForm({ ...librarianForm, full_name: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Email Address</label>
                        <input
                          required
                          type="email"
                          placeholder="janesmith@school.com"
                          value={librarianForm.email}
                          onChange={e => setLibrarianForm({ ...librarianForm, email: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Phone Number</label>
                        <input
                          required
                          type="text"
                          placeholder="08087654321"
                          value={librarianForm.phone}
                          onChange={e => setLibrarianForm({ ...librarianForm, phone: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Username (Optional)</label>
                        <input
                          type="text"
                          placeholder="Auto-generated if blank"
                          value={librarianForm.username}
                          onChange={e => setLibrarianForm({ ...librarianForm, username: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                      </div>

                      <div>
                        <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Password</label>
                        <input
                          type="password"
                          placeholder={editingLibrarian ? "Leave blank to keep current" : `Default: ${state.settings.default_onboarding_password || 'password'}`}
                          value={librarianForm.password}
                          onChange={e => setLibrarianForm({ ...librarianForm, password: e.target.value })}
                          className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                        />
                        <p className="text-[9px] text-slate-400 font-medium mt-1">
                          You can customize default passwords under System Settings.
                        </p>
                      </div>

                      <div className="flex gap-2 pt-2">
                        {editingLibrarian && (
                          <button
                            type="button"
                            onClick={() => {
                              setEditingLibrarian(null);
                              setLibrarianForm({ full_name: '', email: '', phone: '', password: '', username: '' });
                            }}
                            className="px-3 py-1.5 bg-slate-100 text-slate-700 rounded text-xs font-bold"
                          >
                            Cancel
                          </button>
                        )}
                        <button
                          type="submit"
                          className="flex-1 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm"
                        >
                          {editingLibrarian ? 'Update Profile' : 'Register Librarian'}
                        </button>
                      </div>
                    </form>
                  </div>

                  {/* Right Column - Directory Table */}
                  <div className="col-span-8 bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                    <h3 className="text-xs font-black uppercase text-slate-700 mb-1">Library Staff Registry</h3>
                    <p className="text-[10px] text-slate-400 font-medium mb-4">
                      Active librarians and catalog curators with borrowing privileges management.
                    </p>

                    <div className="overflow-x-auto">
                      <table className="w-full text-left text-xs border-collapse">
                        <thead>
                          <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                            <th className="p-3">Staff Member</th>
                            <th className="p-3">Username</th>
                            <th className="p-3">Email & Phone</th>
                            <th className="p-3 text-right">Actions</th>
                          </tr>
                        </thead>
                        <tbody>
                          {state.users
                            .filter(u => u.role === 'librarian')
                            .map(u => (
                              <tr key={u.id} className="border-b border-slate-100 hover:bg-slate-5/10 font-medium">
                                <td className="p-3">
                                  <div className="font-bold text-slate-800">{u.full_name}</div>
                                  <div className="text-[10px] text-slate-400">ID: {u.id}</div>
                                </td>
                                <td className="p-3 font-mono text-[11px] font-bold text-slate-600">
                                  {u.username}
                                </td>
                                <td className="p-3">
                                  <div className="text-slate-700 font-bold">{u.email}</div>
                                  <div className="text-[10px] text-slate-400 font-bold">{u.phone}</div>
                                </td>
                                <td className="p-3 text-right">
                                  <div className="flex justify-end gap-1">
                                    <button
                                      onClick={() => {
                                        setEditingLibrarian(u);
                                        setLibrarianForm({
                                          full_name: u.full_name,
                                          email: u.email || '',
                                          phone: u.phone || '',
                                          username: u.username,
                                          password: ''
                                        });
                                      }}
                                      className="px-2 py-1 bg-slate-50 hover:bg-slate-100 text-slate-700 rounded text-[10px] font-bold"
                                    >
                                      Edit
                                    </button>
                                    <button
                                      onClick={() => handleDeleteLibrarian(u.id)}
                                      className="px-2 py-1 bg-red-50 hover:bg-red-100 text-red-700 rounded text-[10px] font-bold"
                                    >
                                      Delete
                                    </button>
                                  </div>
                                </td>
                              </tr>
                            ))}

                          {state.users.filter(u => u.role === 'librarian').length === 0 && (
                            <tr>
                              <td colSpan={4} className="text-center py-8 text-slate-400 italic">
                                No librarians registered. Onboard your first library curator on the left!
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              )}

              {librarySubTab === 'reports' && (
                <LibraryReportsView state={state} showToast={showToast} />
              )}
            </div>
          )}

          {/* NEW MODULE 1: PROMOTIONS & GRADUATION */}
          {activeTab === 'promotions' && (
            <PromotionManager 
              state={state} 
              updateState={updateState} 
              showToast={showToast} 
              logAdminAction={logAdminAction} 
            />
          )}

          {/* NEW MODULE 2: SCHOOL TIMETABLE */}
          {activeTab === 'timetables' && (
            <TimetableManager 
              state={state} 
              updateState={updateState} 
              showToast={showToast} 
              logAdminAction={logAdminAction} 
            />
          )}

          {/* NEW MODULE 3: EXAMINATION TIMETABLE */}
          {activeTab === 'exams' && (
            <ExamTimetableManager 
              state={state} 
              updateState={updateState} 
              showToast={showToast} 
              logAdminAction={logAdminAction} 
            />
          )}

          {/* TAB 10: ADVANCED SYSTEM SETTINGS */}
          {activeTab === 'settings' && (
            <div className="space-y-6">
              <AdvancedSettingsManager 
                state={state} 
                updateState={updateState} 
                showToast={showToast} 
                logAdminAction={logAdminAction} 
              />

              {/* MODAL FOR BROADCAST */}
              {showBroadcastModal && (
                <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
                  <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full animate-fade-in">
                    <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Send Broadcast Notification</h3>
                    <form onSubmit={handleBroadcastNotification} className="space-y-4">
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">To Audience</label>
                        <select
                          value={newNotificationTo}
                          onChange={e => setNewNotificationTo(e.target.value)}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                        >
                          <option value="all">All Users (Broadcast)</option>
                          {state.users.map(u => (
                            <option key={u.id} value={u.id}>{u.full_name} ({u.role})</option>
                          ))}
                        </select>
                      </div>
                      <div>
                        <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Message</label>
                        <textarea
                          required
                          rows={3}
                          placeholder="Type notice message..."
                          value={newNotificationMsg}
                          onChange={e => setNewNotificationMsg(e.target.value)}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white"
                        />
                      </div>

                      <div className="flex justify-end gap-2 pt-2 border-t border-slate-100">
                        <button
                          type="button"
                          onClick={() => { setShowBroadcastModal(false); }}
                          className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold"
                        >
                          Cancel
                        </button>
                        <button
                          type="submit"
                          className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold"
                        >
                          Send Notification
                        </button>
                      </div>
                    </form>
                  </div>
                </div>
              )}
            </div>
          )}

          {/* TAB 10.5: SCHOOL WEBSITE SETTINGS */}
          {activeTab === 'web_settings' && (
            <SchoolWebsiteSettings 
              state={state} 
              updateState={updateState} 
              showToast={showToast} 
              logAdminAction={logAdminAction} 
            />
          )}

          {/* TAB 11: PAYSTACK GATEWAY SETTINGS */}
          {activeTab === 'paystack' && (
            <PaystackManager 
              state={state} 
              updateState={updateState} 
              showToast={showToast} 
              logAdminAction={logAdminAction} 
            />
          )}

          {/* TAB 12: CHAT SYSTEM */}
          {activeTab === 'chat' && (
            <ChatSystem state={state} updateState={updateState} />
          )}

          {/* TAB 13: ADMISSION APPLICATIONS */}
          {activeTab === 'admissions' && (
            <AdmissionsManager
              state={state}
              updateState={updateState}
              showToast={showToast}
              logAdminAction={logAdminAction}
            />
          )}
        </div>
      </main>

      {showProfileModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-md w-full overflow-hidden">
            <div className="bg-slate-950 p-4 text-white flex justify-between items-center">
              <div className="flex items-center gap-2">
                <UserIcon size={16} className="text-emerald-400" />
                <h3 className="text-xs font-black uppercase tracking-wider">My User Profile</h3>
              </div>
              <button onClick={() => setShowProfileModal(false)} className="text-slate-400 hover:text-white transition-all">
                <X size={16} />
              </button>
            </div>
            <div className="p-6 space-y-4">
              <div className="flex items-center gap-4 border-b border-slate-100 pb-4">
                <div className="h-12 w-12 rounded-full bg-emerald-100 text-emerald-800 font-black flex items-center justify-center text-lg uppercase shadow-inner">
                  {state.currentUser?.full_name?.substring(0, 2) || 'US'}
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800">{state.currentUser?.full_name}</h4>
                  <p className="text-xs text-slate-400 font-medium capitalize">{state.currentUser?.role === 'accountant' ? 'Bursar' : state.currentUser?.role}</p>
                </div>
              </div>
              
              <div className="space-y-3 text-xs">
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><ShieldAlert size={12} /> Username</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.username}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Mail size={12} /> Email</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.email || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Phone size={12} /> Phone</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.phone || 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1 border-b border-slate-50/50">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><Calendar size={12} /> Joined On</span>
                  <span className="font-bold text-slate-700">{state.currentUser?.created_at ? new Date(state.currentUser.created_at).toLocaleDateString() : 'N/A'}</span>
                </div>
                <div className="flex items-center justify-between py-1">
                  <span className="text-slate-400 font-medium flex items-center gap-1.5"><CheckCircle size={12} className="text-emerald-500" /> Account Status</span>
                  <span className="bg-emerald-50 text-emerald-700 font-black px-2 py-0.5 rounded text-[10px] uppercase">{state.currentUser?.status}</span>
                </div>
              </div>

              <div className="pt-4 border-t border-slate-100 flex gap-2">
                {onChangePassword && (
                  <button 
                    onClick={() => {
                      setShowProfileModal(false);
                      onChangePassword();
                    }}
                    className="flex-1 border border-slate-200 hover:bg-slate-50 text-slate-700 font-bold py-2 rounded text-xs transition-all flex items-center justify-center gap-1.5"
                  >
                    <Key size={12} className="text-emerald-600" />
                    <span>Change Password</span>
                  </button>
                )}
                <button 
                  onClick={() => {
                    setShowProfileModal(false);
                    onSwitchRole('login');
                  }}
                  className="flex-1 bg-red-600 hover:bg-red-700 text-white font-bold py-2 rounded text-xs transition-all flex items-center justify-center gap-1.5"
                >
                  <LogOut size={12} />
                  <span>Logout</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
