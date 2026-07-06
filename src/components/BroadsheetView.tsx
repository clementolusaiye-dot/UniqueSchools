import React from 'react';
import { AppState, getGradeForScore, getOrdinalSuffix } from '../data/store';
import { ClassRoom, Student, User, Subject, Result } from '../types';
import { Printer, Download, X, Award, Grid, ShieldCheck } from 'lucide-react';

interface BroadsheetViewProps {
  classId: string;
  term: string;
  sessionYear: string;
  state: AppState;
  onClose?: () => void;
  isAdmin?: boolean;
}

export default function BroadsheetView({
  classId,
  term,
  sessionYear,
  state,
  onClose,
  isAdmin = false
}: BroadsheetViewProps) {
  const settings = state.settings;
  const classroom = state.classes.find(c => c.id === classId);
  if (!classroom) return null;

  // Get teacher name
  const classTeacherUser = state.users.find(u => u.id === classroom.class_teacher_id);
  const teacherName = classTeacherUser ? classTeacherUser.full_name : 'N/A';

  // 1. Get students in this class
  const classStudents = state.students
    .filter(s => s.class_id === classId && s.status === 'active')
    .map(student => {
      const user = state.users.find(u => u.id === student.user_id);
      return {
        ...student,
        full_name: user?.full_name || 'Unknown Student',
        email: user?.email || '',
      };
    })
    .sort((a, b) => a.full_name.localeCompare(b.full_name));

  // 2. Get subjects for this class
  const classSubjects = state.subjects.filter(sub => sub.class_id === classId);

  // 3. Get results computed for this class, term, session
  const classResults = state.results.filter(
    r => r.class_id === classId && r.term === term && r.session_year === sessionYear
  );

  // 4. Load grading scale details safely
  const gradingAssignment = state.gradingAssignments.find(
    a => a.class_id === classId && a.term === term && a.session_year === sessionYear
  );
  const academicScaleId = gradingAssignment?.academic_scale_id || '';
  const academicBands = state.academicBands.filter(b => b.scale_id === academicScaleId);

  // Calculate scores mapping for easy cell render
  // Format: { [studentId]: { [subjectId]: totalScore } }
  const studentScoresMap: { [studentId: string]: { [subjectId: string]: number } } = {};
  
  classStudents.forEach(st => {
    studentScoresMap[st.id] = {};
    classSubjects.forEach(sub => {
      // Find score record
      const scoreRecord = state.scores.find(
        sc => sc.student_id === st.id &&
              sc.subject_id === sub.id &&
              sc.class_id === classId &&
              sc.term === term &&
              sc.session_year === sessionYear
      );
      if (scoreRecord) {
        // Sum the ca structure entries
        const entries = state.scoreEntries.filter(se => se.score_id === scoreRecord.id);
        const total = entries.reduce((acc, curr) => acc + (curr.score_value || 0), 0);
        studentScoresMap[st.id][sub.id] = Number(total.toFixed(1));
      } else {
        studentScoresMap[st.id][sub.id] = 0;
      }
    });
  });

  const studentCount = classStudents.length;
  const subjectCount = classSubjects.length;

  // Dynamic compactness based on student and subject counts to ensure A4Landscape single-page fit.
  let tableFontSize = 'text-[9px]';
  let cellPadding = 'py-1 px-1';
  let containerPadding = 'p-6';
  let spacingClass = 'space-y-4';
  let rowHeight = 'h-6';

  if (studentCount > 30 || subjectCount > 12) {
    tableFontSize = 'text-[7px]';
    cellPadding = 'py-0.5 px-0.5';
    containerPadding = 'p-2';
    spacingClass = 'space-y-1';
    rowHeight = 'h-4';
  } else if (studentCount > 20 || subjectCount > 9) {
    tableFontSize = 'text-[8px]';
    cellPadding = 'py-0.5 px-1';
    containerPadding = 'p-3';
    spacingClass = 'space-y-2';
    rowHeight = 'h-5';
  } else if (studentCount > 10) {
    tableFontSize = 'text-[9px]';
    cellPadding = 'py-1 px-1.5';
    containerPadding = 'p-4';
    spacingClass = 'space-y-3';
    rowHeight = 'h-6';
  }

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="fixed inset-0 bg-slate-900/65 flex items-center justify-center z-50 p-4 no-print overflow-y-auto">
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          @page {
            size: A4 landscape;
            margin: 4mm 4mm 4mm 4mm;
          }
          body {
            background-color: white !important;
            color: black !important;
            padding: 0 !important;
            margin: 0 !important;
          }
          /* Hide all non-printable elements */
          .no-print, header, nav, sidebar, .sidebar, button, .modal-close {
            display: none !important;
          }
          /* Lock into exactly A4 landscape page and prevent spillover */
          .print-container {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 289mm !important; /* Strict printable landscape width */
            height: 202mm !important; /* Strict printable landscape height */
            box-sizing: border-box !important;
            overflow: hidden !important;
            display: flex !important;
            flex-direction: column !important;
            justify-content: space-between !important;
            padding: 3mm !important;
            background: white !important;
            border: none !important;
            box-shadow: none !important;
            margin: 0 !important;
          }
          /* Force small font sizing & border collapse */
          table {
            width: 100% !important;
            table-layout: fixed !important;
            border-collapse: collapse !important;
          }
          th, td {
            font-size: inherit !important;
            padding: inherit !important;
            line-height: 1.1 !important;
            border: 1px solid #94a3b8 !important; /* slate-400 for clear printed lines */
          }
        }
      `}} />

      <div className="bg-white rounded-xl shadow-2xl max-w-7xl w-full flex flex-col max-h-[95vh] border border-slate-200">
        {/* Modal Controls */}
        <div className="flex justify-between items-center bg-slate-50 border-b border-slate-200 px-6 py-4 no-print">
          <div className="flex items-center gap-2">
            <Award className="text-emerald-800" size={20} />
            <div>
              <h3 className="text-sm font-black uppercase text-slate-800">
                Official Classroom Broadsheet
              </h3>
              <p className="text-xs text-slate-400 font-medium">
                {classroom.class_name} &bull; {term} &bull; {sessionYear} Academic Session
              </p>
            </div>
          </div>
          <div className="flex gap-2">
            <button
              onClick={handlePrint}
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow shadow-emerald-900/10"
            >
              <Printer size={14} />
              Print / Save PDF
            </button>
            <button
              onClick={onClose}
              className="p-2 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition-all"
            >
              <X size={18} />
            </button>
          </div>
        </div>

        {/* Scrollable container on screen */}
        <div className="p-6 overflow-x-auto flex-1 bg-slate-100/50 flex justify-center">
          {/* Printable page layout container */}
          <div className={`print-container bg-white w-[1123px] h-[794px] min-w-[1123px] min-h-[794px] border border-slate-300 shadow-lg rounded-sm ${containerPadding} ${spacingClass} flex flex-col justify-between box-border text-slate-850 font-sans`}>
            
            {/* Header section */}
            <div className="flex justify-between items-center border-b-2 border-emerald-900 pb-2">
              <div className="flex items-center gap-3">
                <div className="w-12 h-12 rounded-full bg-emerald-850 flex items-center justify-center text-white text-lg font-black tracking-tight border border-emerald-900">
                  {settings.school_name.charAt(0)}
                </div>
                <div>
                  <h1 className="text-sm font-black uppercase text-emerald-950 tracking-tight leading-none">
                    {settings.school_name}
                  </h1>
                  <p className="text-[9px] text-slate-500 font-bold leading-none mt-1">
                    {settings.school_address || 'Secondary Education Secretariat, Nigeria'}
                  </p>
                  <p className="text-[9px] text-emerald-800 font-extrabold leading-none mt-0.5 uppercase tracking-wide">
                    {settings.school_motto || 'Education for Excellence'}
                  </p>
                </div>
              </div>

              <div className="text-right">
                <span className="text-[10px] bg-emerald-900 text-white font-extrabold px-3 py-1 rounded-full uppercase tracking-wider block">
                  CLASS ACADEMIC BROADSHEET
                </span>
                <p className="text-[10px] text-slate-700 font-bold mt-1">
                  Classroom: <span className="text-emerald-950 font-black">{classroom.class_name}</span> &bull; 
                  Teacher: <span className="text-emerald-950 font-black">{teacherName}</span>
                </p>
                <p className="text-[9px] text-slate-400 font-semibold leading-none mt-0.5">
                  Session: {sessionYear} &bull; Term: {term}
                </p>
              </div>
            </div>

            {/* Central Table */}
            <div className="flex-1 overflow-hidden my-2 flex flex-col justify-center">
              <table className="w-full text-left border-collapse border border-slate-300">
                <thead>
                  <tr className="bg-emerald-850 text-white font-bold uppercase text-[8px] border border-slate-400">
                    <th className={`${cellPadding} text-center w-8 border border-slate-400`}>S/N</th>
                    <th className={`${cellPadding} text-left w-36 border border-slate-400`}>Student Name</th>
                    <th className={`${cellPadding} text-left w-24 border border-slate-400`}>Admission No</th>
                    {classSubjects.map(sub => (
                      <th key={sub.id} className={`${cellPadding} text-center border border-slate-400 font-black`} title={sub.subject_name}>
                        <div className="truncate max-w-[65px] mx-auto uppercase text-[7px] text-center">
                          {sub.subject_code || sub.subject_name.substring(0, 5)}
                        </div>
                      </th>
                    ))}
                    <th className={`${cellPadding} text-center w-14 border border-slate-400 font-black text-emerald-100`}>Total</th>
                    <th className={`${cellPadding} text-center w-14 border border-slate-400 font-black text-emerald-100`}>Average</th>
                    <th className={`${cellPadding} text-center w-12 border border-slate-400 font-black text-emerald-100`}>Pos</th>
                    <th className={`${cellPadding} text-center w-24 border border-slate-400 font-black text-emerald-100`}>Decision</th>
                  </tr>
                </thead>
                <tbody className={tableFontSize}>
                  {classStudents.map((st, idx) => {
                    const res = classResults.find(r => r.student_id === st.id);
                    
                    // Sum up scores on-the-fly for displaying if results calculations exist
                    let studentTotal = 0;
                    let subjectCountScored = 0;
                    classSubjects.forEach(sub => {
                      const sc = studentScoresMap[st.id][sub.id] || 0;
                      studentTotal += sc;
                      if (sc > 0) subjectCountScored++;
                    });
                    
                    const calculatedAvg = subjectCountScored > 0 ? studentTotal / subjectCountScored : 0;
                    const finalAvg = res ? res.average : calculatedAvg;
                    const finalTotal = res ? res.total_score : studentTotal;
                    const position = res ? `${res.position}${getOrdinalSuffix(res.position)}` : '-';
                    
                    // Decision remark
                    let decision = 'N/A';
                    if (finalAvg >= 50) {
                      decision = 'PASS';
                    } else if (finalAvg > 0) {
                      decision = 'FAIL';
                    }

                    return (
                      <tr key={st.id} className={`${rowHeight} border border-slate-300 hover:bg-slate-50 font-semibold text-slate-800`}>
                        <td className={`${cellPadding} text-center border border-slate-300 text-slate-400 font-bold`}>{idx + 1}</td>
                        <td className={`${cellPadding} border border-slate-300 truncate font-black text-slate-900 max-w-[150px]`}>{st.full_name}</td>
                        <td className={`${cellPadding} border border-slate-300 font-mono text-slate-500 font-bold`}>{st.admission_number}</td>
                        {classSubjects.map(sub => {
                          const score = studentScoresMap[st.id][sub.id];
                          const hasScore = score > 0;
                          const gradeObj = hasScore ? getGradeForScore(score, academicScaleId, academicBands) : null;
                          const gradeLetter = gradeObj ? gradeObj.letter_grade : '';

                          // Dynamic coloring for highlight
                          let scoreColor = 'text-slate-800';
                          if (hasScore) {
                            if (score >= 70) scoreColor = 'text-emerald-700 font-black';
                            else if (score < 40) scoreColor = 'text-red-600 font-black';
                          }

                          return (
                            <td key={sub.id} className={`${cellPadding} text-center border border-slate-300 ${scoreColor}`}>
                              {hasScore ? (
                                <div className="flex items-center justify-center gap-0.5">
                                  <span>{Math.round(score)}</span>
                                  {gradeLetter && <span className="text-[6px] opacity-65 font-bold">({gradeLetter})</span>}
                                </div>
                              ) : (
                                <span className="text-slate-300 font-bold">-</span>
                              )}
                            </td>
                          );
                        })}
                        <td className={`${cellPadding} text-center border border-slate-300 font-extrabold text-emerald-950 bg-slate-50/50`}>
                          {Math.round(finalTotal)}
                        </td>
                        <td className={`${cellPadding} text-center border border-slate-300 font-extrabold text-emerald-800 bg-slate-50/50`}>
                          {finalAvg.toFixed(1)}%
                        </td>
                        <td className={`${cellPadding} text-center border border-slate-300 font-black text-slate-900`}>
                          {position}
                        </td>
                        <td className={`${cellPadding} text-center border border-slate-300 font-black text-[8px] uppercase`}>
                          <span className={`px-1.5 py-0.5 rounded ${
                            decision === 'PASS' ? 'bg-emerald-50 text-emerald-800 border border-emerald-100' :
                            decision === 'FAIL' ? 'bg-red-50 text-red-800 border border-red-100' :
                            'text-slate-400 bg-slate-50'
                          }`}>
                            {decision}
                          </span>
                        </td>
                      </tr>
                    );
                  })}
                  {classStudents.length === 0 && (
                    <tr>
                      <td colSpan={subjectCount + 7} className="p-6 text-center text-slate-400 italic">No registered students found in this class.</td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>

            {/* Bottom Info: Signatures and Legend */}
            <div className="flex justify-between items-end border-t border-slate-200 pt-2 text-[8px]">
              {/* Grading scale legend */}
              <div className="w-1/2">
                <span className="font-extrabold text-emerald-900 uppercase block mb-1">Grading Scale Legend</span>
                <div className="flex flex-wrap gap-2 text-[7px] text-slate-500 font-medium">
                  {academicBands
                    .sort((a, b) => a.sort_order - b.sort_order)
                    .map(band => (
                      <span key={band.id} className="bg-slate-50 px-1 py-0.5 rounded border border-slate-100">
                        {band.letter_grade}: {band.min_score}-{band.max_score}% ({band.grade_remark})
                      </span>
                    ))}
                  {academicBands.length === 0 && (
                    <span className="text-slate-400 italic">No grading bands configured.</span>
                  )}
                </div>
              </div>

              {/* Signatures */}
              <div className="flex gap-12 text-center text-slate-600 font-semibold pr-4">
                <div className="flex flex-col items-center">
                  <div className="w-24 border-b border-slate-300 h-6"></div>
                  <span className="text-[7px] uppercase mt-1">Class Teacher Signature</span>
                </div>
                <div className="flex flex-col items-center">
                  <div className="w-24 border-b border-slate-300 h-6 flex items-center justify-center font-serif italic text-slate-800 text-[8px]">{settings.principal_name}</div>
                  <span className="text-[7px] uppercase mt-1">Principal Signature & Stamp</span>
                </div>
              </div>
            </div>

          </div>
        </div>
      </div>
    </div>
  );
}
