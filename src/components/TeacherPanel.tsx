import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian } from '../data/store';
import {
  Score, ScoreEntry, Attendance, BehaviourGrade, BehaviourGradeEntry,
  SkillsGrade, SkillsGradeEntry, ClassRoom, Subject, CAStructure, Student, User, BehaviourLog
} from '../types';
import { Clipboard, CheckSquare, Award, Book, ShieldAlert, CheckCircle, UserCheck, Download, Upload, AlertTriangle, Bell, MessageSquare, Clock, Calendar, LayoutDashboard, Key, Wallet, User as UserIcon, LogOut, Mail, Phone, X } from 'lucide-react';
import { parseCSV, downloadCSV } from '../utils/csv';
import ChatSystem from './ChatSystem';
import { calculateStudentFinancials } from '../utils/finance';
import BroadsheetView from './BroadsheetView';
import ReportCardPrintout from './ReportCardPrintout';
import BatchReportCardPrintout from './BatchReportCardPrintout';

interface TeacherPanelProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  onSwitchRole: (role: any) => void;
  onChangePassword?: () => void;
}

export default function TeacherPanel({ state, updateState, onSwitchRole, onChangePassword }: TeacherPanelProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'scores' | 'grades' | 'attendance' | 'behaviour' | 'chat' | 'timetable' | 'finance_status' | 'broadsheet' | 'report_cards'>('dashboard');

  // Find teacher's assigned classes (where they are class teacher OR subject teacher)
  const teacherUserId = state.currentUser?.id;
  const teacherClasses = state.classes.filter(c => 
    c.class_teacher_id === teacherUserId || 
    state.subjectTeachers.some(st => st.teacher_id === teacherUserId && st.class_id === c.id)
  );

  // Selection states
  const [selectedClassId, setSelectedClassId] = useState(() => {
    const teacherUserIdLocal = state.currentUser?.id;
    const initialClasses = state.classes.filter(c => 
      c.class_teacher_id === teacherUserIdLocal || 
      state.subjectTeachers.some(st => st.teacher_id === teacherUserIdLocal && st.class_id === c.id)
    );
    return initialClasses[0]?.id || '';
  });

  const activeClassId = teacherClasses.some(c => c.id === selectedClassId) 
    ? selectedClassId 
    : (teacherClasses[0]?.id || '');

  const [selectedSubjectId, setSelectedSubjectId] = useState('');
  const [attendanceDate, setAttendanceDate] = useState(new Date().toISOString().split('T')[0]);

  // Scores input state
  const [editingScores, setEditingScores] = useState<{ [studentId: string]: { [caId: string]: number } }>({});
  const [editingBehaviors, setEditingBehaviors] = useState<{ [studentId: string]: { [traitId: string]: string } }>({});
  const [editingSkills, setEditingSkills] = useState<{ [studentId: string]: { [traitId: string]: string } }>({});
  const [editingRemarks, setEditingRemarks] = useState<{ [studentId: string]: string }>({});

  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [isViewingBroadsheet, setIsViewingBroadsheet] = useState(false);
  const [selectedStudentForReportCard, setSelectedStudentForReportCard] = useState<any | null>(null);
  const [batchPrintClassId, setBatchPrintClassId] = useState<string>('');

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

  // NOTIFICATION ACTIONS
  const handleMarkNotificationRead = (notifId: string) => {
    const updated = (state.notifications || []).map(n => n.id === notifId ? { ...n, is_read: true } : n);
    updateState({ ...state, notifications: updated });
  };

  const handleMarkAllNotificationsRead = () => {
    const currentUserId = state.currentUser?.id || '';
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

  // Behaviour Log form states
  const [logStudentId, setLogStudentId] = useState('');
  const [logType, setLogType] = useState<'positive' | 'negative'>('positive');
  const [logCategory, setLogCategory] = useState('Punctuality');
  const [logComment, setLogComment] = useState('');

  const handleSaveBehaviourLog = (e: React.FormEvent) => {
    e.preventDefault();
    if (!logStudentId) {
      showToast("Please select a student!");
      return;
    }
    const activeSession = state.sessions.find(s => s.is_active) || state.sessions[0];
    if (!activeSession) return;
    
    const newLog: BehaviourLog = {
      id: `blog_${Date.now()}`,
      student_id: logStudentId,
      class_id: activeClassId,
      term: activeSession.current_term,
      session_year: activeSession.session_year,
      behavior_type: logType,
      category: logCategory,
      comment: logComment,
      logged_by: state.currentUser?.id || '',
      created_at: new Date().toISOString()
    };

    updateState({
      ...state,
      behaviourLogs: [...(state.behaviourLogs || []), newLog]
    });

    setLogStudentId('');
    setLogComment('');
    showToast("Behaviour report logged successfully!");
  };

  const currentClass = state.classes.find(c => c.id === activeClassId);
  const activeSession = state.sessions.find(s => s.is_active)!;

  // Filter subjects for the selected class - only subjects this teacher teaches in this class
  const classSubjects = state.subjects.filter(s => 
    s.class_id === activeClassId &&
    state.subjectTeachers.some(st => st.teacher_id === teacherUserId && st.class_id === activeClassId && st.subject_id === s.id)
  );
  
  const classStudents = state.students.filter(s => s.class_id === activeClassId && s.status === 'active');
  const classCas = state.caStructures.filter(ca => ca.class_id === activeClassId && ca.term === activeSession.current_term && ca.session_year === activeSession.session_year);

  // Is the logged-in teacher the Class Teacher of the active class?
  const isClassTeacher = currentClass?.class_teacher_id === teacherUserId;
  const classTeacherUser = isClassTeacher ? state.currentUser : state.users.find(u => u.id === currentClass?.class_teacher_id);

  // Load scales assigned to this class
  const assignment = state.gradingAssignments.find(
    a => a.class_id === activeClassId &&
         a.term === activeSession.current_term &&
         a.session_year === activeSession.session_year
  );

  const bhTraits = assignment ? state.behaviourTraits.filter(t => t.scale_id === assignment.behaviour_scale_id) : [];
  const bhOptions = assignment ? state.behaviourRatings.filter(o => o.scale_id === assignment.behaviour_scale_id) : [];

  const skTraits = assignment ? state.skillsTraits.filter(t => t.scale_id === assignment.skills_scale_id) : [];
  const skOptions = assignment ? state.skillsRatings.filter(o => o.scale_id === assignment.skills_scale_id) : [];

  // ==================== CSV BULK UPLOADS FOR TEACHER ====================

  // 1. Download Scores Template
  const handleDownloadScoresTemplate = () => {
    if (!selectedSubjectId || !currentClass) {
      alert("Please select a subject first.");
      return;
    }
    const headers = ['Admission Number', 'Student Name', ...classCas.map(ca => `${ca.ca_label} (Max: ${ca.max_score})`)];
    const rows = classStudents.map(st => {
      const user = state.users.find(u => u.id === st.user_id);
      const row = [st.admission_number, user?.full_name || ''];
      classCas.forEach(ca => {
        const existingScore = state.scores.find(
          s => s.student_id === st.id &&
               s.subject_id === selectedSubjectId &&
               s.term === activeSession.current_term &&
               s.session_year === activeSession.session_year
        );
        const entry = existingScore ? state.scoreEntries.find(e => e.score_id === existingScore.id && e.ca_structure_id === ca.id) : null;
        row.push(entry ? String(entry.score_value) : '0');
      });
      return row;
    });
    const subject = state.subjects.find(s => s.id === selectedSubjectId);
    downloadCSV(`${currentClass.class_name}_${subject?.subject_name}_Scores_Sheet.csv`, headers, rows);
  };

  // 2. Upload Scores CSV
  const handleUploadScoresCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = parseCSV(text);
        if (lines.length < 2) {
          alert("CSV file is empty or invalid.");
          return;
        }

        const headers = lines[0];
        const dataRows = lines.slice(1);

        // Match CA structures based on headers
        const caIndices = classCas.map(ca => {
          const index = headers.findIndex(h => h.toLowerCase().includes(ca.ca_label.toLowerCase()));
          return { ca, index };
        });

        const admIndex = headers.findIndex(h => h.toLowerCase().includes('admission'));
        if (admIndex === -1) {
          alert("Could not find 'Admission Number' column in the uploaded CSV.");
          return;
        }

        const newEditingScores = { ...editingScores };

        dataRows.forEach(row => {
          const admNo = row[admIndex]?.trim();
          if (!admNo) return;

          const student = classStudents.find(st => st.admission_number.toLowerCase() === admNo.toLowerCase());
          if (!student) return;

          if (!newEditingScores[student.id]) {
            newEditingScores[student.id] = {};
          }

          caIndices.forEach(({ ca, index }) => {
            if (index !== -1 && row[index] !== undefined) {
              const val = Number(row[index]);
              if (!isNaN(val) && val >= 0 && val <= ca.max_score) {
                newEditingScores[student.id][ca.id] = val;
              }
            }
          });
        });

        setEditingScores(newEditingScores);
        showToast("Scores imported successfully! Review values and click 'Save & Submit Marks' below.");
      } catch (err) {
        alert("Error parsing CSV: " + (err as Error).message);
      }
    };
    reader.readAsText(file);
    e.target.value = ''; // Reset input
  };

  // 3. Download Behaviour & Skills Template
  const handleDownloadGradesTemplate = () => {
    if (!currentClass) return;
    const headers = ['Admission Number', 'Student Name', 'Class Teacher Remark'];
    bhTraits.forEach(t => headers.push(`Behaviour: ${t.trait_name}`));
    skTraits.forEach(t => headers.push(`Skill: ${t.trait_name}`));

    const rows = classStudents.map(st => {
      const user = state.users.find(u => u.id === st.user_id);
      const row = [st.admission_number, user?.full_name || '', editingRemarks[st.id] || ''];
      
      bhTraits.forEach(t => {
        const val = editingBehaviors[st.id]?.[t.id] || '';
        const opt = bhOptions.find(o => o.id === val);
        row.push(opt ? opt.rating_label : '');
      });

      skTraits.forEach(t => {
        const val = editingSkills[st.id]?.[t.id] || '';
        const opt = skOptions.find(o => o.id === val);
        row.push(opt ? opt.rating_label : '');
      });

      return row;
    });

    downloadCSV(`${currentClass.class_name}_Behaviour_Skills_Template.csv`, headers, rows);
  };

  // 4. Upload Behaviour & Skills CSV
  const handleUploadGradesCSV = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (event) => {
      try {
        const text = event.target?.result as string;
        const lines = parseCSV(text);
        if (lines.length < 2) {
          alert("CSV file is empty or invalid.");
          return;
        }

        const headers = lines[0];
        const dataRows = lines.slice(1);

        const admIndex = headers.findIndex(h => h.toLowerCase().includes('admission'));
        const remarkIndex = headers.findIndex(h => h.toLowerCase().includes('remark'));

        if (admIndex === -1) {
          alert("Could not find 'Admission Number' column in the CSV.");
          return;
        }

        const newEditingRemarks = { ...editingRemarks };
        const newEditingBehaviors = { ...editingBehaviors };
        const newEditingSkills = { ...editingSkills };

        dataRows.forEach(row => {
          const admNo = row[admIndex]?.trim();
          if (!admNo) return;

          const student = classStudents.find(st => st.admission_number.toLowerCase() === admNo.toLowerCase());
          if (!student) return;

          if (remarkIndex !== -1 && row[remarkIndex] !== undefined) {
            newEditingRemarks[student.id] = row[remarkIndex];
          }

          // Match Behavior columns
          bhTraits.forEach(t => {
            const colIdx = headers.findIndex(h => h.toLowerCase().includes(`behaviour: ${t.trait_name}`.toLowerCase()) || h.toLowerCase() === t.trait_name.toLowerCase());
            if (colIdx !== -1 && row[colIdx] !== undefined) {
              const val = row[colIdx].trim();
              const opt = bhOptions.find(o => o.rating_label.toLowerCase() === val.toLowerCase() || String(o.rating_value) === val);
              if (opt) {
                if (!newEditingBehaviors[student.id]) newEditingBehaviors[student.id] = {};
                newEditingBehaviors[student.id][t.id] = opt.id;
              }
            }
          });

          // Match Skills columns
          skTraits.forEach(t => {
            const colIdx = headers.findIndex(h => h.toLowerCase().includes(`skill: ${t.trait_name}`.toLowerCase()) || h.toLowerCase() === t.trait_name.toLowerCase());
            if (colIdx !== -1 && row[colIdx] !== undefined) {
              const val = row[colIdx].trim();
              const opt = skOptions.find(o => o.rating_label.toLowerCase() === val.toLowerCase() || String(o.rating_value) === val);
              if (opt) {
                if (!newEditingSkills[student.id]) newEditingSkills[student.id] = {};
                newEditingSkills[student.id][t.id] = opt.id;
              }
            }
          });
        });

        setEditingRemarks(newEditingRemarks);
        setEditingBehaviors(newEditingBehaviors);
        setEditingSkills(newEditingSkills);
        showToast("Behaviour and psychomotor grades imported successfully! Click Save Changes to commit.");
      } catch (err) {
        alert("Error parsing CSV: " + (err as Error).message);
      }
    };
    reader.readAsText(file);
    e.target.value = '';
  };

  // LOAD SCORES FOR ENTERING
  const handleLoadScoresForm = (subjId: string) => {
    setSelectedSubjectId(subjId);
    const initialScores: typeof editingScores = {};

    classStudents.forEach(st => {
      initialScores[st.id] = {};
      const existingScore = state.scores.find(
        s => s.student_id === st.id &&
             s.subject_id === subjId &&
             s.term === activeSession.current_term &&
             s.session_year === activeSession.session_year
      );

      classCas.forEach(ca => {
        if (existingScore) {
          const entry = state.scoreEntries.find(
            e => e.score_id === existingScore.id && e.ca_structure_id === ca.id
          );
          initialScores[st.id][ca.id] = entry ? entry.score_value : 0;
        } else {
          initialScores[st.id][ca.id] = 0;
        }
      });
    });

    setEditingScores(initialScores);
  };

  // SAVE SCORES
  const handleSaveScores = (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedSubjectId) return;

    // Remove existing scores for this subject/class/term/session to overwrite cleanly
    let updatedScores = [...state.scores].filter(
      s => !(s.subject_id === selectedSubjectId && s.class_id === selectedClassId && s.term === activeSession.current_term && s.session_year === activeSession.session_year)
    );
    let updatedScoreEntries = [...state.scoreEntries];

    // Remove stale subentries
    const scoresToRemove = state.scores.filter(
      s => s.subject_id === selectedSubjectId && s.class_id === selectedClassId && s.term === activeSession.current_term && s.session_year === activeSession.session_year
    );
    const scoreIdsToRemove = scoresToRemove.map(s => s.id);
    updatedScoreEntries = updatedScoreEntries.filter(se => !scoreIdsToRemove.includes(se.score_id));

    classStudents.forEach(st => {
      const scoreId = `sc_${selectedClassId}_${st.id}_${selectedSubjectId}_${Date.now()}`;

      const newScore: Score = {
        id: scoreId,
        student_id: st.id,
        subject_id: selectedSubjectId,
        class_id: selectedClassId,
        teacher_id: state.currentUser?.id || 'usr_teacher1',
        term: activeSession.current_term,
        session_year: activeSession.session_year,
        created_at: new Date().toISOString()
      };

      updatedScores.push(newScore);

      classCas.forEach(ca => {
        const val = editingScores[st.id]?.[ca.id] || 0;
        const newEntry: ScoreEntry = {
          id: `se_${Date.now()}_${st.id}_${ca.id}`,
          score_id: scoreId,
          ca_structure_id: ca.id,
          score_value: Number(val)
        };
        updatedScoreEntries.push(newEntry);
      });
    });

    updateState({
      ...state,
      scores: updatedScores,
      scoreEntries: updatedScoreEntries
    });
    showToast("Continuous Assessment marks uploaded successfully!");
  };

  // LOAD CHARACTER GRADES
  const handleLoadGradesForm = () => {
    const initialBehaviors: typeof editingBehaviors = {};
    const initialSkills: typeof editingSkills = {};
    const initialRemarks: typeof editingRemarks = {};

    classStudents.forEach(st => {
      initialBehaviors[st.id] = {};
      initialSkills[st.id] = {};

      const existingBhGrade = state.behaviourGrades.find(
        bg => bg.student_id === st.id && bg.term === activeSession.current_term && bg.session_year === activeSession.session_year
      );

      bhTraits.forEach(trait => {
        if (existingBhGrade) {
          const entry = state.behaviourGradeEntries.find(
            e => e.behaviour_grade_id === existingBhGrade.id && e.trait_id === trait.id
          );
          initialBehaviors[st.id][trait.id] = entry ? entry.rating_option_id : '';
        } else {
          initialBehaviors[st.id][trait.id] = '';
        }
      });

      const existingSkGrade = state.skillsGrades.find(
        sg => sg.student_id === st.id && sg.term === activeSession.current_term && sg.session_year === activeSession.session_year
      );

      skTraits.forEach(trait => {
        if (existingSkGrade) {
          const entry = state.skillsGradeEntries.find(
            e => e.skills_grade_id === existingSkGrade.id && e.trait_id === trait.id
          );
          initialSkills[st.id][trait.id] = entry ? entry.rating_option_id : '';
        } else {
          initialSkills[st.id][trait.id] = '';
        }
      });

      const existingResult = state.results.find(
        r => r.student_id === st.id && r.class_id === selectedClassId && r.term === activeSession.current_term && r.session_year === activeSession.session_year
      );
      initialRemarks[st.id] = existingResult ? existingResult.class_teacher_remark : '';
    });

    setEditingBehaviors(initialBehaviors);
    setEditingSkills(initialSkills);
    setEditingRemarks(initialRemarks);
  };

  // SAVE CHARACTER GRADES
  const handleSaveGrades = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignment) return;

    let updatedBhGrades = [...state.behaviourGrades].filter(
      bg => !(bg.student_id && bg.term === activeSession.current_term && bg.session_year === activeSession.session_year)
    );
    let updatedBhEntries = [...state.behaviourGradeEntries];

    let updatedSkGrades = [...state.skillsGrades].filter(
      sg => !(sg.student_id && sg.term === activeSession.current_term && sg.session_year === activeSession.session_year)
    );
    let updatedSkEntries = [...state.skillsGradeEntries];

    classStudents.forEach(st => {
      // Save behavior
      const bhId = `bhg_${st.id}_${Date.now()}`;
      const newBhGrade: BehaviourGrade = {
        id: bhId,
        student_id: st.id,
        class_id: selectedClassId,
        class_teacher_id: state.currentUser?.id || 'usr_teacher1',
        term: activeSession.current_term,
        session_year: activeSession.session_year
      };
      updatedBhGrades.push(newBhGrade);

      bhTraits.forEach(trait => {
        const optId = editingBehaviors[st.id]?.[trait.id];
        if (optId) {
          updatedBhEntries.push({
            id: `bhe_${Date.now()}_${st.id}_${trait.id}`,
            behaviour_grade_id: bhId,
            trait_id: trait.id,
            rating_option_id: optId
          });
        }
      });

      // Save skills
      const skId = `skg_${st.id}_${Date.now()}`;
      const newSkGrade: SkillsGrade = {
        id: skId,
        student_id: st.id,
        class_id: selectedClassId,
        class_teacher_id: state.currentUser?.id || 'usr_teacher1',
        term: activeSession.current_term,
        session_year: activeSession.session_year
      };
      updatedSkGrades.push(newSkGrade);

      skTraits.forEach(trait => {
        const optId = editingSkills[st.id]?.[trait.id];
        if (optId) {
          updatedSkEntries.push({
            id: `ske_${Date.now()}_${st.id}_${trait.id}`,
            skills_grade_id: skId,
            trait_id: trait.id,
            rating_option_id: optId
          });
        }
      });

      // Save remarks inside results database cleanly
      const resIndex = state.results.findIndex(
        r => r.student_id === st.id && r.class_id === selectedClassId && r.term === activeSession.current_term && r.session_year === activeSession.session_year
      );
      if (resIndex !== -1 && editingRemarks[st.id]) {
        state.results[resIndex].class_teacher_remark = editingRemarks[st.id];
      }
    });

    updateState({
      ...state,
      behaviourGrades: updatedBhGrades,
      behaviourGradeEntries: updatedBhEntries,
      skillsGrades: updatedSkGrades,
      skillsGradeEntries: updatedSkEntries
    });
    showToast("Behaviour assessments and psychomotor grades saved successfully!");
  };

  // MARK ATTENDANCE
  const handleSaveAttendance = (stId: string, status: 'present' | 'absent' | 'late') => {
    const updated = state.attendance.filter(
      a => !(a.student_id === stId && a.date === attendanceDate && a.term === activeSession.current_term && a.session_year === activeSession.session_year)
    );

    const newRecord: Attendance = {
      id: `att_${stId}_${Date.now()}`,
      student_id: stId,
      class_id: selectedClassId,
      date: attendanceDate,
      status,
      term: activeSession.current_term,
      session_year: activeSession.session_year
    };

    updateState({ ...state, attendance: [...updated, newRecord] });
    showToast("Attendance updated for student!");
  };

  if (isViewingBroadsheet) {
    const myClass = state.classes.find(c => c.class_teacher_id === teacherUserId);
    if (myClass) {
      const activeSession = state.sessions.find(s => s.is_active)!;
      return (
        <BroadsheetView
          classId={myClass.id}
          term={activeSession.current_term}
          sessionYear={activeSession.session_year}
          state={state}
          onClose={() => setIsViewingBroadsheet(false)}
          isAdmin={false}
        />
      );
    }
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

    const classScores = state.scores.filter(
      s => s.student_id === student.id && s.class_id === classroom.id
    );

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

    const assignment = state.gradingAssignments.find(
      a => a.class_id === classroom.id &&
           a.term === activeSession.current_term &&
           a.session_year === activeSession.session_year
    );

    const academicScaleId = assignment?.academic_scale_id || 'scl_acad_sec';

    return (
      <div className="fixed inset-0 bg-slate-100 z-50 overflow-y-auto p-4 md:p-8 print:p-0 print:bg-white print:absolute print:inset-0">
        <div className="max-w-4xl mx-auto bg-white rounded-xl shadow-lg p-6 relative print:shadow-none print:p-0 print:border-0">
          <div className="absolute top-4 right-4 flex items-center gap-2 print:hidden z-50">
            <button
              onClick={() => window.print()}
              className="px-3 py-1.5 bg-emerald-700 hover:bg-emerald-800 text-white rounded text-xs font-bold flex items-center gap-1.5 cursor-pointer shadow"
            >
              Print Card
            </button>
            <button
              onClick={() => setSelectedStudentForReportCard(null)}
              className="px-3 py-1.5 bg-slate-200 hover:bg-slate-300 text-slate-800 rounded text-xs font-bold cursor-pointer"
            >
              Close
            </button>
          </div>
          <ReportCardPrintout
            student={student}
            studentUser={studentUser}
            classroom={classroom}
            result={result}
            settings={state.settings}
            subjects={state.subjects.filter(s => s.class_id === classroom.id)}
            scores={classScores}
            scoreEntries={state.scoreEntries}
            caStructures={state.caStructures.filter(ca => ca.class_id === classroom.id)}
            academicScaleId={academicScaleId}
            academicBands={state.academicBands}
            behaviourGrade={bhGrade}
            behaviourEntries={bhEntries}
            behaviourTraits={state.behaviourTraits}
            behaviourOptions={state.behaviourRatings}
            skillsGrade={skGrade}
            skillsEntries={skEntries}
            skillsTraits={state.skillsTraits}
            skillsOptions={state.skillsRatings}
            attendanceRecords={state.attendance.filter(a => a.student_id === student.id)}
          />
        </div>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-slate-100 flex">
      {/* Sidebar Navigation */}
      <aside className="w-64 bg-emerald-950 text-white flex flex-col justify-between">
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
                {state.settings?.school_name?.substring(0, 2).toUpperCase() || 'T'}
              </div>
            )}
            <div>
              <h2 className="text-xs font-black leading-none uppercase tracking-wider">Teacher portal</h2>
              <p className="text-[10px] text-emerald-300 font-bold mt-1.5 max-w-[140px] truncate leading-tight">
                {state.settings?.school_name || "Government College"}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard Home', icon: LayoutDashboard },
            { id: 'scores', label: 'Continuous Assessment', icon: Clipboard },
            { id: 'grades', label: 'Behaviour Ratings', icon: Award },
            { id: 'attendance', label: 'Student Attendance', icon: CheckSquare },
            { id: 'behaviour', label: 'Behaviour Logs', icon: AlertTriangle },
            { id: 'timetable', label: 'My Timetable', icon: Clock },
            { id: 'chat', label: 'Internal Messages', icon: MessageSquare },
            { id: 'finance_status', label: 'Fees Status Check', icon: Wallet },
            ...(state.classes.some(c => c.class_teacher_id === teacherUserId) ? [
              { id: 'broadsheet', label: 'Class Broadsheet', icon: Award },
              { id: 'report_cards', label: 'Class Report Cards', icon: Book }
            ] : [])
          ].map(tab => {
            const Icon = tab.icon;
            const isChat = tab.id === 'chat';
            const unreadCount = isChat 
              ? (state.chatMessages || []).filter(m => m.recipient_id === state.currentUser?.id && !m.is_read).length 
              : 0;

            return (
              <button
                key={tab.id}
                onClick={() => {
                  setActiveTab(tab.id as any);
                  if (tab.id === 'grades') handleLoadGradesForm();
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
          <div className="flex items-center gap-2">
            <span className="text-xs font-bold text-slate-700">Class Selection:</span>
            <select value={activeClassId} onChange={e => setSelectedClassId(e.target.value)} className="border border-slate-200 p-1.5 rounded text-xs font-bold bg-white">
              {teacherClasses.map(c => (
                <option key={c.id} value={c.id}>{c.class_name}</option>
              ))}
              {teacherClasses.length === 0 && (
                <option value="">No classes assigned</option>
              )}
            </select>
          </div>
          <div className="flex items-center gap-4">
            {/* Notification Bell */}
            {(() => {
              const currentUserId = state.currentUser?.id || '';
              const myNotifications = (state.notifications || []).filter(n => n.to_user === 'all' || n.to_user === currentUserId);
              const unreadCount = myNotifications.filter(n => !n.is_read).length;
              return (
                <div className="relative">
                  <button
                    onClick={() => setShowNotifications(!showNotifications)}
                    className="p-2 text-slate-500 hover:text-slate-800 hover:bg-slate-50 rounded-full transition-all relative"
                    title="Notifications"
                    type="button"
                  >
                    <Bell size={18} />
                    {unreadCount > 0 && (
                      <span className="absolute top-1.5 right-1.5 h-4 w-4 bg-red-600 text-white rounded-full flex items-center justify-center text-[8px] font-black animate-pulse">
                        {unreadCount}
                      </span>
                    )}
                  </button>

                  {showNotifications && (
                    <div className="absolute right-0 mt-2 w-80 bg-white border border-slate-200 rounded-xl shadow-2xl z-50 p-4 space-y-3 animate-fade-in text-slate-800">
                      <div className="flex justify-between items-center pb-2 border-b border-slate-100">
                        <span className="text-[11px] font-black uppercase text-slate-800">My Notifications</span>
                        <button
                          onClick={handleMarkAllNotificationsRead}
                          className="text-[9px] font-bold text-slate-500 hover:underline"
                          type="button"
                        >
                          Mark all Read
                        </button>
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
              );
            })()}

            <div className="text-right">
              <span className="text-xs font-black block text-slate-800">{state.currentUser?.full_name}</span>
              <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Faculty Teacher</span>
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
        </header>

        <div className="p-6 flex-1 overflow-y-auto">
          {toastMessage && (
            <div className="mb-4 bg-emerald-850 text-white text-xs font-bold p-3 rounded-lg flex items-center gap-2 shadow-md">
              <CheckCircle size={16} />
              <span>{toastMessage}</span>
            </div>
          )}

          {activeTab === 'dashboard' ? (
            <div className="space-y-6 animate-fade-in text-slate-800">
              {/* Welcome banner greeting card */}
              <div 
                className="p-6 rounded-2xl text-white shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                style={{ background: `linear-gradient(135deg, ${state.settings?.color_gradient_start || '#064e3b'}, ${state.settings?.color_gradient_end || '#022c22'})` }}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-white/20 text-emerald-100 font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                      Academic Faculty
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-200 font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {activeSession.session_year} Session
                    </span>
                  </div>
                  <h2 className="text-xl font-black tracking-tight pt-1">
                    Welcome back, {state.currentUser?.full_name}!
                  </h2>
                  <p className="text-xs text-emerald-100 font-medium max-w-lg leading-relaxed">
                    This is your workspace command center. Track your teaching lessons schedule for today, input continuous assessment test scores, and manage student behavior metrics.
                  </p>
                </div>
                <div className="bg-white/10 p-4 rounded-xl border border-white/10 text-right min-w-[150px] self-stretch md:self-auto flex flex-col justify-center">
                  <span className="text-[9px] uppercase font-black tracking-wider text-emerald-300 font-mono">Teaching Focus</span>
                  <span className="text-lg font-black block text-white">{teacherClasses.length} Classes</span>
                  <span className="text-[10px] text-emerald-100 font-semibold block mt-1 italic">
                    Term: {activeSession.current_term}
                  </span>
                </div>
              </div>

              {/* Grid: Timetable schedule on left, stats and notices on right */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* Left: Today's Teaching Timetable Schedule Map */}
                <div className="xl:col-span-2 space-y-6">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                    {(() => {
                      const rawDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });
                      const currentDay = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(rawDay) ? rawDay : 'Monday';
                      
                      const periods = state.timetablePeriods || [];
                      const entries = state.timetableEntries || [];
                      const dayPeriods = periods.filter(p => p.day === currentDay).sort((a,b) => a.period_number - b.period_number);
                      const teacherUserId = state.currentUser?.id;

                      return (
                        <>
                          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                              <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                                <Clock size={14} className="text-emerald-700" />
                                Today's Teaching Schedule ({currentDay})
                              </h3>
                              <p className="text-[10px] text-slate-400 font-medium">Your assigned lecture blocks and classroom bookings for today</p>
                            </div>
                            <button 
                              onClick={() => setActiveTab('timetable')}
                              className="text-[10px] text-emerald-800 hover:underline font-extrabold uppercase tracking-wide bg-emerald-50 px-2.5 py-1 rounded-md"
                            >
                              View Full Week
                            </button>
                          </div>

                          <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                            {dayPeriods.map(p => {
                              const slot = entries.find(
                                e => e.day === currentDay && e.period_id === p.id && e.teacher_id === teacherUserId
                              );

                              const subject = slot ? state.subjects.find(sub => sub.id === slot.subject_id) : null;
                              const classRoom = slot ? state.classes.find(c => c.id === slot.class_id) : null;

                              return (
                                <div 
                                  key={p.id} 
                                  className={`p-3 rounded-lg border text-xs flex justify-between items-center transition-all ${
                                    p.period_type === 'break' || p.period_type === 'lunch'
                                      ? 'bg-amber-50/40 border-amber-100 text-amber-950'
                                      : p.period_type === 'closing'
                                      ? 'bg-rose-50/40 border-rose-100 text-rose-950'
                                      : slot
                                      ? 'bg-emerald-50/30 border-emerald-100 text-slate-850 shadow-2xs'
                                      : 'bg-slate-50/50 border-slate-100 text-slate-400'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={`h-8 w-8 rounded-md flex items-center justify-center font-black text-xs ${
                                      p.period_type === 'break' || p.period_type === 'lunch'
                                        ? 'bg-amber-100 text-amber-850'
                                        : p.period_type === 'closing'
                                        ? 'bg-rose-100 text-rose-850'
                                        : slot
                                        ? 'bg-emerald-100 text-emerald-850'
                                        : 'bg-slate-100 text-slate-400'
                                    }`}>
                                      {p.period_type === 'period' ? `#${p.period_number}` : p.period_type.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      {p.period_type === 'break' || p.period_type === 'lunch' ? (
                                        <span className="font-extrabold text-[11px] uppercase tracking-wide">{p.custom_label || 'Break Interval'}</span>
                                      ) : p.period_type === 'closing' ? (
                                        <span className="font-extrabold text-[11px] uppercase tracking-wide">{p.custom_label || 'Closing'}</span>
                                      ) : slot && subject ? (
                                        <div>
                                          <span className="font-black text-xs text-slate-900 block leading-tight">{subject.subject_name}</span>
                                          <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                                            Assigned Class: <strong className="text-emerald-900 font-black">{classRoom?.class_name || 'N/A'}</strong>
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="italic text-[10px] text-slate-400 font-semibold">Free Period / Self-directed Assessment Preparation</span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="text-right">
                                    <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded block">
                                      {p.period_time}
                                    </span>
                                    {slot && (
                                      <span className="text-[9px] font-mono uppercase bg-emerald-100 text-emerald-950 font-black px-1.5 py-0.2 rounded mt-1 inline-block">
                                        Room: {slot.room || 'General Classroom'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}

                            {dayPeriods.length === 0 && (
                              <p className="text-[11px] text-slate-400 italic text-center py-6">No lecture periods defined for today.</p>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* Classrooms List Card */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Book size={14} className="text-indigo-700" />
                      Assigned Classrooms & Subjects Overview
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
                      {teacherClasses.map(c => {
                        const isMainTeacher = c.class_teacher_id === state.currentUser?.id;
                        return (
                          <div key={c.id} className="p-3.5 border border-slate-100 rounded-lg bg-slate-50/40 hover:bg-slate-50 transition-all flex justify-between items-center">
                            <div>
                              <span className="text-xs font-black text-slate-800 block leading-none">{c.class_name}</span>
                              <span className="text-[10px] text-slate-400 font-bold block mt-1.5 font-mono">
                                Type: {c.section} Section
                              </span>
                            </div>
                            <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                              isMainTeacher ? 'bg-emerald-100 text-emerald-900' : 'bg-slate-200/80 text-slate-600'
                            }`}>
                              {isMainTeacher ? 'Form Master' : 'Subject Tutor'}
                            </span>
                          </div>
                        );
                      })}
                      {teacherClasses.length === 0 && (
                        <p className="text-[11px] text-slate-400 italic col-span-2 text-center py-4">No specific classrooms linked yet.</p>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Column: Broadcasts & Action Desk */}
                <div className="space-y-6">
                  
                  {/* Quick Action Desk shortcuts */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                    <h3 className="text-xs font-black uppercase text-slate-700">Quick Faculty Actions</h3>
                    <div className="grid grid-cols-1 gap-2 text-xs">
                      <button 
                        onClick={() => setActiveTab('scores')}
                        className="w-full flex items-center gap-2 p-2.5 border border-slate-150 hover:bg-slate-50 rounded-lg text-[11px] font-bold text-slate-700 transition-all"
                      >
                        <Clipboard size={14} className="text-emerald-700" />
                        Record Continuous Assessments
                      </button>
                      <button 
                        onClick={() => setActiveTab('attendance')}
                        className="w-full flex items-center gap-2 p-2.5 border border-slate-150 hover:bg-slate-50 rounded-lg text-[11px] font-bold text-slate-700 transition-all"
                      >
                        <CheckSquare size={14} className="text-indigo-700" />
                        Log Student Daily Attendance
                      </button>
                      <button 
                        onClick={() => setActiveTab('behaviour')}
                        className="w-full flex items-center gap-2 p-2.5 border border-slate-150 hover:bg-slate-50 rounded-lg text-[11px] font-bold text-slate-700 transition-all"
                      >
                        <AlertTriangle size={14} className="text-amber-700" />
                        Log Behaviour Disciplinary Incidents
                      </button>
                    </div>
                  </div>

                  {/* Administrative notice board */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Bell size={14} className="text-indigo-700" />
                      Administration Notice Board
                    </h3>
                    <div className="space-y-3">
                      {(state.notifications || [])
                        .filter(n => n.to_user === 'all' || n.to_user === 'teacher')
                        .slice(0, 3)
                        .map(notif => (
                          <div key={notif.id} className="p-3 bg-indigo-50/30 border border-indigo-50 rounded-lg text-xs leading-relaxed font-semibold">
                            <p className="text-slate-800 text-[11px]">{notif.message}</p>
                            <div className="flex justify-between items-center mt-2 text-[8px] font-bold text-slate-400 uppercase font-mono">
                              <span>Admin Broadcast</span>
                              <span>{new Date(notif.created_at).toLocaleDateString()}</span>
                            </div>
                          </div>
                        ))}
                      {(state.notifications || []).filter(n => n.to_user === 'all' || n.to_user === 'teacher').length === 0 && (
                        <p className="text-[10px] text-slate-400 italic text-center py-4">No active broadcasts published at this time.</p>
                      )}
                    </div>
                  </div>

                </div>

              </div>
            </div>
          ) : activeTab === 'chat' ? (
            <ChatSystem state={state} updateState={updateState} />
          ) : activeTab === 'timetable' ? (
            <div className="space-y-6 animate-fade-in">
              {/* Header */}
              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row justify-between md:items-center gap-4">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">My Assigned Teaching Timetable</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-1">View your weekly class lessons, teaching blocks, and assigned class subjects</p>
                </div>
                <span className="text-[10px] self-start bg-emerald-50 text-emerald-800 font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                  Academic Term: {activeSession.current_term} ({activeSession.session_year})
                </span>
              </div>

              {/* Weekly Timetable Grid */}
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <h4 className="text-xs font-black uppercase text-slate-700">Weekly Teaching Blocks Map</h4>
                  <span className="text-[10px] text-slate-400 font-bold uppercase font-mono">
                    Total classes: {teacherClasses.length}
                  </span>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                  {['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].map(day => {
                    const periods = state.timetablePeriods || [];
                    const dayPeriods = periods.filter(p => p.day === day).sort((a, b) => a.period_number - b.period_number);
                    const teacherUserId = state.currentUser?.id;

                    return (
                      <div key={day} className="border border-slate-100 rounded-lg bg-slate-50/20 p-3 space-y-2.5">
                        <div className="border-b border-slate-200/60 pb-1.5 flex justify-between items-center">
                          <span className="text-xs font-black text-slate-800 uppercase tracking-wide">{day}</span>
                          <span className="text-[9px] font-mono text-slate-400 uppercase font-bold">
                            {dayPeriods.filter(p => (state.timetableEntries || []).some(e => e.day === day && e.period_id === p.id && e.teacher_id === teacherUserId)).length} Lessons
                          </span>
                        </div>

                        <div className="space-y-2 max-h-[450px] overflow-y-auto">
                          {dayPeriods.map(p => {
                            // Find if this teacher is scheduled in ANY class for this day & period
                            const slot = (state.timetableEntries || []).find(
                              e => e.day === day && e.period_id === p.id && e.teacher_id === teacherUserId
                            );

                            const subject = slot ? state.subjects.find(sub => sub.id === slot.subject_id) : null;
                            const classRoom = slot ? state.classes.find(c => c.id === slot.class_id) : null;

                            return (
                              <div 
                                key={p.id} 
                                className={`p-2.5 rounded border text-[11px] relative transition-all ${
                                  p.period_type === 'break' || p.period_type === 'lunch'
                                    ? 'bg-amber-50/40 border-amber-100/60 text-amber-800'
                                    : p.period_type === 'closing'
                                    ? 'bg-rose-50/40 border-rose-100/60 text-rose-800'
                                    : slot
                                    ? 'bg-emerald-50/30 border-emerald-100 text-slate-800 shadow-sm'
                                    : 'bg-slate-50/20 border-slate-100 text-slate-400'
                                }`}
                              >
                                <div className="flex justify-between items-center mb-1">
                                  <span className="text-[8px] font-mono uppercase font-bold text-slate-400">
                                    P.{p.period_number} &bull; {p.period_time}
                                  </span>
                                  {p.period_type !== 'period' && (
                                    <span className="text-[8px] bg-slate-100 text-slate-500 font-extrabold px-1 rounded uppercase">
                                      {p.custom_label || p.period_type}
                                    </span>
                                  )}
                                </div>

                                {slot ? (
                                  <div className="space-y-1">
                                    <div className="font-extrabold text-slate-800 leading-tight">
                                      {subject?.subject_name}
                                    </div>
                                    <div className="flex justify-between items-center text-[9px] text-slate-500 font-bold mt-1">
                                      <span className="bg-emerald-100 text-emerald-800 px-1 py-0.2 rounded font-black uppercase">
                                        Class: {classRoom?.class_name || 'N/A'}
                                      </span>
                                      {slot.room && (
                                        <span className="text-slate-400 font-mono">
                                          Rm: {slot.room}
                                        </span>
                                      )}
                                    </div>
                                  </div>
                                ) : p.period_type === 'period' ? (
                                  <span className="text-[9px] font-semibold text-slate-300 italic">Free Period</span>
                                ) : (
                                  <span className="text-[9px] font-bold text-slate-400/80">{p.custom_label || p.period_type}</span>
                                )}
                              </div>
                            );
                          })}

                          {dayPeriods.length === 0 && (
                            <p className="text-[10px] text-slate-400 italic text-center py-4">No periods defined.</p>
                          )}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            </div>
          ) : teacherClasses.length === 0 ? (
            <div className="bg-white p-8 rounded-xl border border-slate-200 shadow-sm text-center max-w-lg mx-auto mt-12">
              <ShieldAlert className="mx-auto mb-4 text-amber-500" size={48} />
              <h3 className="text-sm font-black uppercase text-slate-800 mb-2">No Active Class Assignment Found</h3>
              <p className="text-xs text-slate-500 font-medium leading-relaxed">
                You are currently not assigned to any classrooms either as a **Class Teacher** or a **Subject Teacher**. Please contact the School Administrator to register your subject assignments.
              </p>
            </div>
          ) : (
            <>
              {/* TAB 1: SCORESContinuous Assessment */}
              {activeTab === 'scores' && (
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <div className="mb-6">
                    <h3 className="text-xs font-black uppercase text-slate-700">Continuous Assessment (CA) Score upload</h3>
                    <p className="text-xs text-slate-400 font-medium mt-1">Select a subject below to log continuous assessment scores. Forms adjust to class configurations automatically.</p>
                  </div>

                  <div className="flex flex-wrap gap-2 mb-6 border-b border-slate-100 pb-4">
                    {classSubjects.map(subj => {
                      const subjClass = state.classes.find(c => c.id === subj.class_id);
                      return (
                        <button
                          key={subj.id}
                          type="button"
                          onClick={() => handleLoadScoresForm(subj.id)}
                          className={`px-4 py-2 rounded-lg text-xs font-bold border transition-all ${
                            selectedSubjectId === subj.id ? 'bg-emerald-850 text-white border-emerald-850 shadow-md' : 'bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100'
                          }`}
                        >
                          {subj.subject_code ? `${subj.subject_code} ` : ''}{subj.subject_name} - {subjClass ? subjClass.class_name : 'Unknown Class'}
                        </button>
                      );
                    })}
                    {classSubjects.length === 0 && (
                      <div className="text-xs text-slate-400 italic">No subjects configured for this class under your assignment.</div>
                    )}
                  </div>

                  {selectedSubjectId && classCas.length > 0 && (
                    <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg mb-6 animate-fade-in">
                      <div>
                        <h4 className="text-[11px] font-black uppercase text-slate-700">Bulk Upload Scores Sheets</h4>
                        <p className="text-[10px] text-slate-400 font-medium mt-0.5">Download pre-populated template spreadsheet, enter marks, and re-upload here.</p>
                      </div>
                      <div className="flex gap-2 items-center">
                        <button
                          type="button"
                          onClick={handleDownloadScoresTemplate}
                          className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded text-xs font-bold transition-all shadow-sm"
                        >
                          <Download size={13} />
                          Download Template
                        </button>
                        <label className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm cursor-pointer hover:shadow-md">
                          <Upload size={13} />
                          Upload CSV Sheet
                          <input
                            type="file"
                            accept=".csv"
                            onChange={handleUploadScoresCSV}
                            className="hidden"
                          />
                        </label>
                      </div>
                    </div>
                  )}

                  {selectedSubjectId && classCas.length > 0 ? (
                    <form onSubmit={handleSaveScores} className="space-y-4">
                      {(() => {
                        const activeSubj = state.subjects.find(s => s.id === selectedSubjectId);
                        const activeCls = activeSubj ? state.classes.find(c => c.id === activeSubj.class_id) : null;
                        return (
                          <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-100 flex items-center justify-between">
                            <span className="text-xs font-bold text-emerald-900">
                              Active Scorecard: {activeSubj?.subject_code ? `${activeSubj.subject_code} ` : ''}{activeSubj?.subject_name} - {activeCls ? activeCls.class_name : 'General'}
                            </span>
                            <span className="text-[10px] font-bold text-emerald-850 uppercase bg-emerald-100/50 px-2 py-0.5 rounded">
                              {activeCls?.section || 'Section'}
                            </span>
                          </div>
                        );
                      })()}

                      <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                        <th className="p-3">Student Name</th>
                        <th className="p-3">Admission No</th>
                        {classCas.map(ca => (
                          <th key={ca.id} className="p-3 text-center">{ca.ca_label} (Max: {ca.max_score}%)</th>
                        ))}
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map(st => {
                        const user = state.users.find(u => u.id === st.user_id);
                        return (
                          <tr key={st.id} className="border-b border-slate-100 font-semibold">
                            <td className="p-3 text-slate-900 font-bold">{user?.full_name}</td>
                            <td className="p-3 font-mono text-slate-500">{st.admission_number}</td>
                            {classCas.map(ca => {
                              const max = ca.max_score;
                              return (
                                <td key={ca.id} className="p-3 text-center">
                                  <input
                                    required
                                    type="number"
                                    min="0"
                                    max={max}
                                    value={editingScores[st.id]?.[ca.id] ?? 0}
                                    onChange={e => {
                                      const val = Number(e.target.value);
                                      if (val > max) return; // Enforce hard cap limit constraint
                                      setEditingScores({
                                        ...editingScores,
                                        [st.id]: {
                                          ...editingScores[st.id],
                                          [ca.id]: val
                                        }
                                      });
                                    }}
                                    className="w-16 border border-slate-200 p-1 rounded text-center font-mono font-bold"
                                  />
                                </td>
                              );
                            })}
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>

                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button type="submit" className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow">
                      Save & Submit Marks
                    </button>
                  </div>
                </form>
              ) : selectedSubjectId ? (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400 font-semibold text-xs">
                  <ShieldAlert className="mx-auto mb-2 text-slate-400" size={24} />
                  <span>Class CA Assessment structure has not been set by Admin yet. Please configure the structures first.</span>
                </div>
              ) : null}
            </div>
          )}

          {/* TAB 2: BEHAVIOUR ASSESSMENT GRADES */}
          {activeTab === 'grades' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="mb-6">
                <h3 className="text-xs font-black uppercase text-slate-700">Behaviour & Psychomotor Grading</h3>
                <p className="text-xs text-slate-400 font-medium mt-1">Assign conduct assessments and practical skill ratings loaded from active class grading scales.</p>
              </div>

              {!isClassTeacher ? (
                <div className="p-8 text-center border border-amber-200 bg-amber-50/50 rounded-xl max-w-xl mx-auto my-6 animate-fade-in">
                  <ShieldAlert className="mx-auto mb-3 text-amber-500 animate-pulse" size={32} />
                  <h4 className="text-xs font-black uppercase text-amber-950 mb-1">Class Teacher Assignment Required</h4>
                  <p className="text-xs text-amber-800 font-medium leading-relaxed">
                    You are not assigned as the designated **Class Teacher** of {currentClass?.class_name}.
                    Only the assigned class teacher ({classTeacherUser?.full_name || 'None assigned'}) can record character traits, psychomotor skills, and teacher comments.
                  </p>
                </div>
              ) : assignment ? (
                <>
                  {/* Bulk Upload Behaviour & Skills */}
                  <div className="flex flex-wrap items-center justify-between gap-4 p-4 bg-slate-50 border border-slate-200 rounded-lg mb-6 animate-fade-in">
                    <div>
                      <h4 className="text-[11px] font-black uppercase text-slate-700">Bulk Upload Behaviour & Skills Sheets</h4>
                      <p className="text-[10px] text-slate-400 font-medium mt-0.5">Download template spreadsheet, enter character ratings and remarks, and upload here.</p>
                    </div>
                    <div className="flex gap-2 items-center">
                      <button
                        type="button"
                        onClick={handleDownloadGradesTemplate}
                        className="flex items-center gap-1.5 px-3 py-1.5 bg-white border border-slate-200 hover:bg-slate-50 text-slate-700 rounded text-xs font-bold transition-all shadow-sm"
                      >
                        <Download size={13} />
                        Download Template
                      </button>
                      <label className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow-sm cursor-pointer hover:shadow-md">
                        <Upload size={13} />
                        Upload CSV Sheet
                        <input
                          type="file"
                          accept=".csv"
                          onChange={handleUploadGradesCSV}
                          className="hidden"
                        />
                      </label>
                    </div>
                  </div>

                  <form onSubmit={handleSaveGrades} className="space-y-6">
                  {/* Traits assignment tables */}
                  <div className="space-y-6">
                    {classStudents.map(st => {
                      const user = state.users.find(u => u.id === st.user_id);
                      return (
                        <div key={st.id} className="border border-slate-200 rounded-lg p-4 bg-slate-50/50 space-y-4">
                          <div className="flex justify-between items-center border-b border-slate-200 pb-2">
                            <span className="font-bold text-emerald-950 text-xs uppercase">{user?.full_name} ({st.admission_number})</span>
                            <div className="w-1/2">
                              <input
                                type="text"
                                placeholder="Class Teacher's Remark..."
                                value={editingRemarks[st.id] ?? ''}
                                onChange={e => setEditingRemarks({ ...editingRemarks, [st.id]: e.target.value })}
                                className="w-full border border-slate-200 p-1.5 rounded text-xs bg-white font-medium"
                              />
                            </div>
                          </div>

                          <div className="grid grid-cols-2 gap-6">
                            {/* Behaviors */}
                            <div>
                              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-2">Character Rating</span>
                              <div className="space-y-1.5">
                                {bhTraits.map(trait => (
                                  <div key={trait.id} className="flex justify-between items-center bg-white p-2 rounded border border-slate-100 text-xs">
                                    <span className="text-slate-600 font-semibold">{trait.trait_name}</span>
                                    <select
                                      value={editingBehaviors[st.id]?.[trait.id] ?? ''}
                                      onChange={e => setEditingBehaviors({
                                        ...editingBehaviors,
                                        [st.id]: {
                                          ...editingBehaviors[st.id],
                                          [trait.id]: e.target.value
                                        }
                                      })}
                                      className="border border-slate-200 p-1 rounded font-bold text-slate-800"
                                    >
                                      <option value="">Grade</option>
                                      {bhOptions.map(opt => (
                                        <option key={opt.id} value={opt.id}>{opt.rating_label} ({opt.rating_value})</option>
                                      ))}
                                    </select>
                                  </div>
                                ))}
                              </div>
                            </div>

                            {/* Skills */}
                            <div>
                              <span className="text-[10px] uppercase font-black tracking-wider text-slate-400 block mb-2">Psychomotor Skills</span>
                              <div className="space-y-1.5">
                                {skTraits.map(trait => (
                                  <div key={trait.id} className="flex justify-between items-center bg-white p-2 rounded border border-slate-100 text-xs">
                                    <span className="text-slate-600 font-semibold">{trait.trait_name}</span>
                                    <select
                                      value={editingSkills[st.id]?.[trait.id] ?? ''}
                                      onChange={e => setEditingSkills({
                                        ...editingSkills,
                                        [st.id]: {
                                          ...editingSkills[st.id],
                                          [trait.id]: e.target.value
                                        }
                                      })}
                                      className="border border-slate-200 p-1 rounded font-bold text-slate-800"
                                    >
                                      <option value="">Grade</option>
                                      {skOptions.map(opt => (
                                        <option key={opt.id} value={opt.id}>{opt.rating_label} ({opt.rating_value})</option>
                                      ))}
                                    </select>
                                  </div>
                                ))}
                              </div>
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>

                  <div className="flex justify-end pt-4 border-t border-slate-100">
                    <button type="submit" className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all shadow">
                      Save Dynamic Ratings
                    </button>
                  </div>
                </form>
              </>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400 font-semibold text-xs">
                  <ShieldAlert className="mx-auto mb-2 text-slate-400" size={24} />
                  <span>No grading scale assigned to this class for the current term. Please notify the School Admin first.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 3: DAILY ATTENDANCE */}
          {activeTab === 'attendance' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <div className="flex justify-between items-center mb-6">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Daily Attendance Logbook</h3>
                  <p className="text-xs text-slate-400 font-medium">Log Present, Absent, or Late flags for pupils in your class.</p>
                </div>
                {isClassTeacher && (
                  <div className="flex items-center gap-2 text-xs">
                    <span className="font-bold text-slate-500">Log Date:</span>
                    <input type="date" value={attendanceDate} onChange={e => setAttendanceDate(e.target.value)} className="border border-slate-200 p-1.5 rounded text-xs font-bold bg-white" />
                  </div>
                )}
              </div>

              {!isClassTeacher ? (
                <div className="p-8 text-center border border-amber-200 bg-amber-50/50 rounded-xl max-w-xl mx-auto my-6 animate-fade-in">
                  <ShieldAlert className="mx-auto mb-3 text-amber-500 animate-pulse" size={32} />
                  <h4 className="text-xs font-black uppercase text-amber-950 mb-1">Class Teacher Assignment Required</h4>
                  <p className="text-xs text-amber-800 font-medium leading-relaxed">
                    You are not assigned as the designated **Class Teacher** of {currentClass?.class_name}.
                    Only the assigned class teacher ({classTeacherUser?.full_name || 'None assigned'}) can record and submit daily attendance logs for this classroom.
                  </p>
                </div>
              ) : (
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                      <th className="p-3">Student Name</th>
                      <th className="p-3">Admission Number</th>
                      <th className="p-3">Logged Status</th>
                      <th className="p-3 text-right">Actions / Change</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.map(st => {
                      const user = state.users.find(u => u.id === st.user_id);
                      const record = state.attendance.find(a => a.student_id === st.id && a.date === attendanceDate);

                      return (
                        <tr key={st.id} className="border-b border-slate-100 font-semibold">
                          <td className="p-3 text-slate-900 font-bold">{user?.full_name}</td>
                          <td className="p-3 font-mono text-slate-500">{st.admission_number}</td>
                          <td className="p-3">
                            {record ? (
                              <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                record.status === 'present' ? 'bg-emerald-100 text-emerald-850' :
                                record.status === 'late' ? 'bg-amber-100 text-amber-800' : 'bg-red-100 text-red-800'
                              }`}>
                                {record.status}
                              </span>
                            ) : (
                              <span className="text-[9px] font-black uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-400">Not Logged</span>
                            )}
                          </td>
                          <td className="p-3 text-right space-x-1.5">
                            <button onClick={() => handleSaveAttendance(st.id, 'present')} className="text-[10px] font-bold text-emerald-850 bg-emerald-50 hover:bg-emerald-100 px-2.5 py-1 rounded transition-colors">Present</button>
                            <button onClick={() => handleSaveAttendance(st.id, 'late')} className="text-[10px] font-bold text-amber-800 bg-amber-50 hover:bg-amber-100 px-2.5 py-1 rounded transition-colors">Late</button>
                            <button onClick={() => handleSaveAttendance(st.id, 'absent')} className="text-[10px] font-bold text-red-800 bg-red-50 hover:bg-red-100 px-2.5 py-1 rounded transition-colors">Absent</button>
                          </td>
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              )}
            </div>
          )}

          {activeTab === 'behaviour' && (
            <div className="space-y-6 animate-fade-in">
              <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
                {/* LOG FORM */}
                <div className="lg:col-span-1 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Log Behavior Incident</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-1">Submit a positive or negative student report to the admin portal.</p>
                  </div>

                  <form onSubmit={handleSaveBehaviourLog} className="space-y-4 pt-2">
                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Student</label>
                      <select
                        required
                        value={logStudentId}
                        onChange={e => setLogStudentId(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                      >
                        <option value="">Select Student</option>
                        {classStudents.map(st => {
                          const u = state.users.find(usr => usr.id === st.user_id);
                          return (
                            <option key={st.id} value={st.id}>
                              {u?.full_name} ({st.admission_number})
                            </option>
                          );
                        })}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Behavior Nature</label>
                      <div className="flex gap-3">
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name="logType"
                            checked={logType === 'positive'}
                            onChange={() => { setLogType('positive'); setLogCategory('Academic Excellence'); }}
                            className="accent-emerald-700"
                          />
                          <span className="text-emerald-800 bg-emerald-50 px-2 py-0.5 rounded">Positive ✔</span>
                        </label>
                        <label className="flex items-center gap-1.5 text-xs font-bold text-slate-700 cursor-pointer">
                          <input
                            type="radio"
                            name="logType"
                            checked={logType === 'negative'}
                            onChange={() => { setLogType('negative'); setLogCategory('Classroom Disruption'); }}
                            className="accent-red-700"
                          />
                          <span className="text-red-800 bg-red-50 px-2 py-0.5 rounded">Negative ✖</span>
                        </label>
                      </div>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Behavior Category</label>
                      <select
                        value={logCategory}
                        onChange={e => setLogCategory(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white"
                      >
                        {logType === 'positive' ? (
                          <>
                            <option value="Academic Excellence">Academic Excellence</option>
                            <option value="Helping Others">Helping Others</option>
                            <option value="Punctuality">Punctuality</option>
                            <option value="Neatness">Neatness</option>
                            <option value="Honesty">Honesty</option>
                            <option value="Excellent Leadership">Excellent Leadership</option>
                            <option value="Other Positive Act">Other Positive Act</option>
                          </>
                        ) : (
                          <>
                            <option value="Classroom Disruption">Classroom Disruption</option>
                            <option value="Chronic Lateness">Chronic Lateness</option>
                            <option value="Bullying / Harassment">Bullying / Harassment</option>
                            <option value="Fighting / Assault">Fighting / Assault</option>
                            <option value="Insubordination / Disrespect">Insubordination / Disrespect</option>
                            <option value="Property Damage">Property Damage</option>
                            <option value="Academic Dishonesty">Academic Dishonesty</option>
                            <option value="Other Negative Act">Other Negative Act</option>
                          </>
                        )}
                      </select>
                    </div>

                    <div>
                      <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Specific Comments & Details</label>
                      <textarea
                        required
                        rows={3}
                        value={logComment}
                        onChange={e => setLogComment(e.target.value)}
                        placeholder="Enter precise details of the incident..."
                        className="w-full border border-slate-200 p-2 rounded text-xs"
                      />
                    </div>

                    <button
                      type="submit"
                      className="w-full py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-black uppercase tracking-wider transition-all shadow-sm"
                    >
                      Log Behavior Report
                    </button>
                  </form>
                </div>

                {/* LOGS HISTORY */}
                <div className="lg:col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Logged Incidents History</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-1">Behavior records for pupils in {currentClass?.class_name}.</p>
                  </div>

                  <div className="space-y-3 max-h-[500px] overflow-y-auto pr-1">
                    {!(state.behaviourLogs || []).some(log => log.class_id === activeClassId) ? (
                      <p className="text-xs text-slate-400 font-medium italic text-center py-8">No behavior reports logged for this class yet.</p>
                    ) : (
                      (state.behaviourLogs || [])
                        .filter(log => log.class_id === activeClassId)
                        .map(log => {
                          const s = state.students.find(stu => stu.id === log.student_id);
                          const su = state.users.find(u => u.id === s?.user_id);
                          const tu = state.users.find(u => u.id === log.logged_by);
                          const isPositive = log.behavior_type === 'positive';

                          return (
                            <div key={log.id} className="p-3 rounded-lg border border-slate-100 bg-slate-50/50 flex flex-col md:flex-row justify-between gap-3 animate-fade-in text-xs">
                              <div className="space-y-1">
                                <div className="flex items-center gap-2 flex-wrap">
                                  <span className="font-bold text-slate-900">{su?.full_name || 'Unknown Student'}</span>
                                  <span className="text-[10px] text-slate-400 font-mono">({s?.admission_number})</span>
                                  <span className={`text-[9px] font-black uppercase px-2 py-0.5 rounded ${
                                    isPositive ? 'bg-emerald-100 text-emerald-850' : 'bg-red-100 text-red-800'
                                  }`}>
                                    {log.category}
                                  </span>
                                </div>
                                <p className="text-slate-600 font-medium italic">"{log.comment}"</p>
                                <div className="text-[10px] text-slate-400 font-semibold">
                                  Term: {log.term} ({log.session_year}) &bull; Logged by: {tu?.full_name || 'Teacher'}
                                </div>
                              </div>
                              <div className="text-right flex flex-col justify-between items-end">
                                <span className="text-[9px] text-slate-400 font-mono font-bold">
                                  {formatDateNigerian(log.created_at)}
                                </span>
                              </div>
                            </div>
                          );
                        })
                    )}
                  </div>
                </div>
              </div>
            </div>
          )}
          {activeTab === 'finance_status' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-fade-in text-slate-800">
              <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Classroom Tuition Payment Status</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">Verify if students in {currentClass?.class_name} have cleared their term tuition fees</p>
                </div>
                <span className="text-[10px] bg-slate-100 text-slate-600 font-extrabold px-3 py-1 rounded-full uppercase tracking-wider">
                  Only Fee Status Exposed &bull; No Financial Ledger Exposes
                </span>
              </div>

              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                      <th className="p-3">Student Name</th>
                      <th className="p-3">Admission Number</th>
                      <th className="p-3 text-center">Tuition Payment Status Badge</th>
                    </tr>
                  </thead>
                  <tbody>
                    {classStudents.map(st => {
                      const u = state.users.find(usr => usr.id === st.user_id);
                      // Calculate financial profile safely using central utility
                      const financials = calculateStudentFinancials(st.id, state);
                      const status = financials.overallStatus; // 'Paid' | 'Part Payment' | 'Unpaid'

                      return (
                        <tr key={st.id} className="border-b border-slate-100 hover:bg-slate-50/40 font-semibold text-slate-800">
                          <td className="p-3 text-slate-800 font-bold">{u?.full_name || 'N/A'}</td>
                          <td className="p-3 text-slate-500 font-mono font-bold">{st.admission_number}</td>
                          <td className="p-3 text-center">
                            <span className={`inline-block text-[10px] font-black uppercase px-3 py-1 rounded-full text-center min-w-[120px] tracking-wide ${
                              status === 'Paid' ? 'bg-emerald-100 text-emerald-850 border border-emerald-200' :
                              status === 'Part Payment' ? 'bg-amber-100 text-amber-800 border border-amber-200' :
                              'bg-red-100 text-red-800 border border-red-200'
                            }`}>
                              {status}
                            </span>
                          </td>
                        </tr>
                      );
                    })}
                    {classStudents.length === 0 && (
                      <tr>
                        <td colSpan={3} className="p-6 text-center text-slate-400 italic">No students registered in this class.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeTab === 'broadsheet' && (() => {
            const myClass = state.classes.find(c => c.class_teacher_id === teacherUserId);
            if (!myClass) return null;

            const activeSession = state.sessions.find(s => s.is_active)!;
            const term = activeSession.current_term;
            const sessionYear = activeSession.session_year;
            const broadsheetId = `${myClass.id}_${term}_${sessionYear}`;
            const isGenerated = state.generated_broadsheets?.includes(broadsheetId);

            return (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6 animate-fade-in text-slate-800">
                <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Class Broadsheet Manager</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">Terminal academic broadsheet for {myClass.class_name}</p>
                  </div>
                  <span className={`text-[10px] font-black px-3 py-1 rounded-full uppercase tracking-wider border ${
                    isGenerated ? 'bg-emerald-100 text-emerald-800 border-emerald-200' : 'bg-amber-100 text-amber-800 border-amber-200'
                  }`}>
                    {isGenerated ? '✅ Approved & Published' : '⚠️ Pending Admin Approval'}
                  </span>
                </div>

                {!isGenerated ? (
                  <div className="text-center p-12 bg-slate-50 border border-slate-200 rounded-xl space-y-4 max-w-lg mx-auto">
                    <div className="h-12 w-12 bg-amber-50 text-amber-500 rounded-full flex items-center justify-center mx-auto text-xl font-bold">
                      ⚠️
                    </div>
                    <h4 className="text-sm font-black text-slate-800 uppercase">Broadsheet Not Approved</h4>
                    <p className="text-xs text-slate-500 leading-relaxed font-semibold">
                      The academic broadsheet for <span className="text-emerald-850 font-bold">{myClass.class_name}</span> has not yet been approved and published by the school admin. Please contact the administration once they have computed the continuous assessment results.
                    </p>
                  </div>
                ) : (
                  <div className="grid grid-cols-1 md:grid-cols-2 gap-6 items-center">
                    <div className="space-y-3">
                      <h4 className="text-sm font-black text-slate-800">Access Class Broadsheet</h4>
                      <p className="text-xs text-slate-500 leading-relaxed font-medium">
                        Your broadsheet is approved and finalized. You can view the comprehensive continuous assessment summary, student final positions, grade distributions, and total averages.
                      </p>
                      <div className="bg-slate-50 p-4 border border-slate-200 rounded-lg space-y-1 text-xs">
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-bold">Classroom:</span>
                          <span className="font-black text-slate-700">{myClass.class_name}</span>
                        </div>
                        <div className="flex justify-between">
                          <span className="text-slate-400 font-bold">Session / Term:</span>
                          <span className="font-black text-slate-700">{sessionYear} &bull; {term}</span>
                        </div>
                      </div>
                      <button
                        type="button"
                        onClick={() => setIsViewingBroadsheet(true)}
                        className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow shadow-emerald-950/25"
                      >
                        <Award size={14} />
                        View, Download & Print Broadsheet
                      </button>
                    </div>
                    <div className="border border-slate-200 rounded-xl p-5 bg-gradient-to-br from-emerald-50/50 to-slate-50 text-center space-y-4">
                      <div className="h-10 w-10 bg-emerald-100 text-emerald-800 rounded-full flex items-center justify-center mx-auto">
                        <Award size={20} />
                      </div>
                      <div>
                        <h5 className="text-xs font-black uppercase text-slate-800">A4 Landscape Fitting Guaranteed</h5>
                        <p className="text-[10px] text-slate-400 font-semibold mt-1 max-w-xs mx-auto">
                          Our dynamic sizing engine automatically fits your entire classroom data perfectly into exactly 1 page of A4 landscape layout.
                        </p>
                      </div>
                    </div>
                  </div>
                )}
              </div>
            );
          })()}

          {activeTab === 'report_cards' && (() => {
            const myClass = state.classes.find(c => c.class_teacher_id === teacherUserId);
            if (!myClass) {
              return (
                <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm text-center py-12 text-slate-400 font-bold italic animate-fade-in">
                  You are not designated as the Class Teacher for any classroom. Only class teachers can view and print terminal report cards.
                </div>
              );
            }

            const classStudents = state.students.filter(s => s.class_id === myClass.id && s.status === 'active');
            const classResults = state.results.filter(r => r.class_id === myClass.id);

            return (
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm space-y-6 animate-fade-in text-slate-800">
                <div className="flex justify-between items-center border-b border-slate-100 pb-4">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Class Report Cards Compiler</h3>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">
                      Terminal report sheets for assigned class: <span className="text-emerald-850 font-bold">{myClass.class_name}</span>
                    </p>
                  </div>
                  
                  {classResults.length > 0 && (
                    <button
                      type="button"
                      onClick={() => setBatchPrintClassId(myClass.id)}
                      className="flex items-center gap-1.5 px-4 py-2 bg-indigo-950 hover:bg-indigo-900 text-white rounded-lg text-xs font-black uppercase tracking-wider transition-all shadow cursor-pointer"
                    >
                      <Printer size={13} />
                      Batch Print All Class Cards
                    </button>
                  )}
                </div>

                <div className="border border-slate-200 rounded-xl overflow-hidden bg-white shadow-sm">
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-500 uppercase tracking-wider font-extrabold border-b border-slate-200 text-left">
                        <th className="p-3">Admission No</th>
                        <th className="p-3">Student Name</th>
                        <th className="p-3">Status</th>
                        <th className="p-3 text-center">Result Status</th>
                        <th className="p-3 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody>
                      {classStudents.map(student => {
                        const studentUser = state.users.find(u => u.id === student.user_id);
                        if (!studentUser) return null;

                        const hasResult = classResults.some(r => r.student_id === student.id);

                        return (
                          <tr key={student.id} className="border-b border-slate-100 hover:bg-slate-50/50 transition-colors">
                            <td className="p-3 font-mono font-bold text-slate-600">{student.admission_number}</td>
                            <td className="p-3 font-bold text-slate-800 uppercase">{studentUser.full_name}</td>
                            <td className="p-3">
                              <span className="px-2 py-0.5 rounded text-[9px] font-bold uppercase bg-emerald-50 text-emerald-700 border border-emerald-100">
                                {student.status}
                              </span>
                            </td>
                            <td className="p-3 text-center">
                              {hasResult ? (
                                <span className="text-emerald-600 font-semibold">✅ Calculated</span>
                              ) : (
                                <span className="text-amber-600 font-semibold">⚠️ Pending</span>
                              )}
                            </td>
                            <td className="p-3 text-right">
                              {hasResult ? (
                                <button
                                  type="button"
                                  onClick={() => setSelectedStudentForReportCard(student)}
                                  className="px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded font-bold text-[10px] uppercase tracking-wide transition-all cursor-pointer"
                                >
                                  View / Print Card
                                </button>
                              ) : (
                                <span className="text-slate-400 font-medium italic text-[10px]">No scores compiled</span>
                              )}
                            </td>
                          </tr>
                        );
                      })}
                      {classStudents.length === 0 && (
                        <tr>
                          <td colSpan={5} className="p-8 text-center text-slate-400 font-bold italic">
                            No students registered in this class.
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
