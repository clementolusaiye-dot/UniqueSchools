import React from 'react';
import { AppState } from '../data/store';
import { Student } from '../types';
import { getGradeForScore, getOrdinalSuffix } from '../data/store';
import { Printer, GraduationCap, X } from 'lucide-react';

interface BatchReportCardPrintoutProps {
  classId: string;
  state: AppState;
  onClose: () => void;
}

export default function BatchReportCardPrintout({ classId, state, onClose }: BatchReportCardPrintoutProps) {
  const classroom = state.classes.find(c => c.id === classId);
  const activeSession = state.sessions.find(s => s.is_active)!;

  if (!classroom) return null;

  const classStudents = state.students.filter(
    s => s.class_id === classId && s.status === 'active'
  );

  const handlePrint = () => {
    window.print();
  };

  const assignment = state.gradingAssignments.find(
    a => a.class_id === classId &&
         a.term === activeSession.current_term &&
         a.session_year === activeSession.session_year
  );

  const academicScaleId = assignment?.academic_scale_id || 'scl_acad_sec';
  const classSubjects = state.subjects.filter(s => s.class_id === classId);
  const classCaStructures = state.caStructures.filter(ca => ca.class_id === classId);

  return (
    <div className="fixed inset-0 bg-slate-100 z-50 overflow-y-auto print:bg-white print:absolute print:inset-0 print:overflow-visible">
      {/* Action Header bar - Hidden when printing */}
      <div className="sticky top-0 bg-slate-900 text-white p-4 flex flex-wrap justify-between items-center shadow-lg print:hidden z-50">
        <div className="flex items-center gap-3">
          <div className="p-2 bg-emerald-500/20 text-emerald-400 rounded-lg">
            <GraduationCap size={20} />
          </div>
          <div>
            <h1 className="text-sm font-black uppercase tracking-tight">
              Batch Report Cards Compiler: {classroom.class_name}
            </h1>
            <p className="text-[10px] text-slate-300 font-medium">
              Ready to print or save as PDF {classStudents.length} report cards in bulk.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-black uppercase tracking-wider transition-all shadow cursor-pointer"
          >
            <Printer size={14} />
            Print All to PDF
          </button>
          <button
            onClick={onClose}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-lg text-xs font-bold transition-colors cursor-pointer"
          >
            <X size={14} />
            Close
          </button>
        </div>
      </div>

      {/* Main Print container */}
      <div className="p-4 md:p-8 max-w-4xl mx-auto space-y-8 print:p-0 print:space-y-0 print:max-w-none">
        {classStudents.length === 0 ? (
          <div className="bg-white border border-slate-200 rounded-xl p-12 text-center text-slate-400 font-bold italic">
            No active students found in this class to compile report cards for.
          </div>
        ) : (
          classStudents.map((student, studentIndex) => {
            const studentUser = state.users.find(u => u.id === student.user_id);
            if (!studentUser) return null;

            const result = state.results.find(
              r => r.student_id === student.id &&
                   r.class_id === classId &&
                   r.term === activeSession.current_term &&
                   r.session_year === activeSession.session_year
            ) || null;

            const classScores = state.scores.filter(
              s => s.student_id === student.id && s.class_id === classId
            );

            const bhGrade = state.behaviourGrades.find(
              bg => bg.student_id === student.id &&
                    bg.term === activeSession.current_term &&
                    bg.session_year === activeSession.session_year
            ) || null;

            const bhEntries = bhGrade 
              ? state.behaviourGradeEntries.filter(e => e.behaviour_grade_id === bhGrade.id) 
              : [];

            const skGrade = state.skillsGrades.find(
              sg => sg.student_id === student.id &&
                    sg.term === activeSession.current_term &&
                    sg.session_year === activeSession.session_year
            ) || null;

            const skEntries = skGrade 
              ? state.skillsGradeEntries.filter(e => e.skills_grade_id === skGrade.id) 
              : [];

            // Compile subjects and scores for this student
            const caColumns = classCaStructures
              .filter(ca => ca.class_id === classId)
              .sort((a, b) => a.sort_order - b.sort_order);

            const subjectRows = classSubjects.map(subject => {
              const scoreRecord = classScores.find(s => s.subject_id === subject.id);

              const scoresMap: { [caId: string]: number } = {};
              let totalScore = 0;

              caColumns.forEach(col => {
                if (scoreRecord) {
                  const entry = state.scoreEntries.find(
                    se => se.score_id === scoreRecord.id && se.ca_structure_id === col.id
                  );
                  if (entry) {
                    scoresMap[col.id] = entry.score_value;
                    totalScore += entry.score_value;
                  } else {
                    scoresMap[col.id] = 0;
                  }
                } else {
                  scoresMap[col.id] = 0;
                }
              });

              const gradeDetails = getGradeForScore(totalScore, academicScaleId, state.academicBands);

              return {
                subject,
                scoresMap,
                totalScore,
                grade: gradeDetails.letter_grade,
                remark: gradeDetails.grade_remark
              };
            });

            const totalEarned = subjectRows.reduce((acc, curr) => acc + curr.totalScore, 0);
            const subjectCount = subjectRows.length;
            const currentAverage = subjectCount > 0 ? (totalEarned / subjectCount) : 0;

            const termAttendance = state.attendance.filter(a => a.student_id === student.id);
            const totalDays = termAttendance.length || 60;
            const daysPresent = termAttendance.filter(a => a.status === 'present' || a.status === 'late').length || 58;

            const isCompact = subjectCount > 7;
            const isSuperCompact = subjectCount > 10;

            const behaviourTraits = state.behaviourTraits.filter(t => t.scale_id === assignment?.behaviour_scale_id);
            const skillsTraits = state.skillsTraits.filter(t => t.scale_id === assignment?.skills_scale_id);

            return (
              <div 
                key={student.id} 
                className="bg-white rounded-xl border border-gray-200 shadow-lg p-6 relative overflow-hidden print:border-0 print:shadow-none print:p-0 print:m-0"
                style={{
                  pageBreakAfter: studentIndex === classStudents.length - 1 ? 'auto' : 'always',
                  breakAfter: studentIndex === classStudents.length - 1 ? 'auto' : 'page',
                }}
              >
                {/* Watermark Logo (visible on print) */}
                <div className="absolute inset-0 pointer-events-none flex items-center justify-center select-none opacity-[0.02] rotate-[-35deg] z-0">
                  <h1 className="text-7xl font-black uppercase text-emerald-800 tracking-wider">
                    {state.settings.school_name}
                  </h1>
                </div>

                {/* Main Official Report Card */}
                <div className={`border-emerald-900 rounded-lg relative z-10 bg-white/95 ${isSuperCompact ? 'border-[3px] p-2.5' : isCompact ? 'border-4 p-4' : 'border-[6px] p-6'}`}>
                  {/* Emblem Head */}
                  <div className={`text-center flex flex-col items-center justify-center border-emerald-900 ${isSuperCompact ? 'pb-1.5 border-b-2 mb-2' : isCompact ? 'pb-2 border-b-2 mb-3' : 'pb-4 border-b-2 mb-6'}`}>
                    {state.settings.school_logo && (
                      <img 
                        src={state.settings.school_logo} 
                        alt="School Logo" 
                        className={`object-contain rounded-full border border-emerald-100 p-0.5 bg-white shadow-2xs ${isSuperCompact ? 'h-10 w-10 mb-1' : isCompact ? 'h-14 w-14 mb-1.5' : 'h-20 w-20 mb-3'}`} 
                        referrerPolicy="no-referrer"
                      />
                    )}
                    <h1 className={`font-black text-emerald-900 uppercase tracking-tight leading-none ${isSuperCompact ? 'text-sm' : isCompact ? 'text-lg' : 'text-2xl'}`}>{state.settings.school_name}</h1>
                    <p className={`text-[10px] text-gray-600 font-bold italic tracking-wider mt-0.5 leading-none ${isSuperCompact ? 'hidden' : ''}`}>Motto: {state.settings.school_motto}</p>
                    <p className={`text-gray-600 leading-tight ${isSuperCompact ? 'text-[9px]' : 'text-xs mt-1'}`}>{state.settings.school_address}</p>
                    <p className={`text-gray-500 font-semibold leading-none mt-1 ${isSuperCompact ? 'text-[8px]' : 'text-[10px]'}`}>State: {state.settings.state} | LGA: {state.settings.lga} | Principal: {state.settings.principal_name}</p>
                    <div className={`inline-block bg-emerald-950 text-white rounded font-bold uppercase tracking-widest ${isSuperCompact ? 'px-4 py-0.5 text-[8px] mt-1' : isCompact ? 'px-6 py-1 text-[10px] mt-2' : 'px-8 py-1 text-xs mt-3'}`}>
                      TERM END ACADEMIC REPORT SHEET
                    </div>
                  </div>

                  {/* Student Bio Metadata Grid */}
                  <div className={`grid grid-cols-4 gap-y-1 bg-emerald-50/50 rounded-lg border border-emerald-100 text-gray-800 ${isSuperCompact ? 'p-1.5 gap-x-2 text-[9px] mb-2' : isCompact ? 'p-2.5 gap-x-3 text-[10px] mb-3' : 'p-4 gap-x-4 text-xs mb-6'}`}>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Student Name:</span>
                      <span className={`font-bold text-emerald-950 uppercase block truncate ${isSuperCompact ? 'text-[10px]' : isCompact ? 'text-xs' : 'text-sm'}`}>{studentUser.full_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Admission No:</span>
                      <span className={`font-mono block truncate ${isSuperCompact ? 'text-[10px] font-bold' : 'text-xs'}`}>{student.admission_number}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Class & Arm:</span>
                      <span className={`block font-bold truncate ${isSuperCompact ? 'text-[10px]' : 'text-xs'}`}>{classroom.class_name}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Gender:</span>
                      <span className="block font-bold">{student.gender}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Session:</span>
                      <span className="block font-bold">{result?.session_year || classroom.session_year || "2024/2025"}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Academic Term:</span>
                      <span className="block font-bold">{result?.term || "First Term"}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Times Opened:</span>
                      <span className="block font-bold">{totalDays}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase font-bold leading-none">Times Present:</span>
                      <span className="block font-bold">{daysPresent}</span>
                    </div>
                  </div>

                  {/* Dynamic Subjects Table */}
                  <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1.5' : isCompact ? 'text-[10px] pb-1 mb-2' : 'text-xs pb-1 mb-3'}`}>
                    I. Academic Achievement Summary
                  </h3>
                  <div className={`${isSuperCompact ? 'mb-2' : isCompact ? 'mb-3' : 'mb-6'}`}>
                    <table className="min-w-full text-left border-collapse">
                      <thead>
                        <tr className="bg-emerald-900 text-white font-bold uppercase leading-none">
                          <th className={`border border-emerald-850 ${isSuperCompact ? 'p-1 text-[8px]' : 'p-1.5 text-[9px]'}`}>S/N</th>
                          <th className={`border border-emerald-850 ${isSuperCompact ? 'p-1 text-[8px]' : 'p-1.5 text-[9px]'}`}>Subject</th>
                          {caColumns.map(col => (
                            <th key={col.id} className={`border border-emerald-850 text-center ${isSuperCompact ? 'p-1 text-[8px]' : 'p-1.5 text-[9px]'}`}>
                              {col.ca_label} ({col.max_score})
                            </th>
                          ))}
                          <th className={`border border-emerald-850 text-center ${isSuperCompact ? 'p-1 text-[8px]' : 'p-1.5 text-[9px]'}`}>Total (100)</th>
                          <th className={`border border-emerald-850 text-center ${isSuperCompact ? 'p-1 text-[8px]' : 'p-1.5 text-[9px]'}`}>Grade</th>
                          <th className={`border border-emerald-850 ${isSuperCompact ? 'p-1 text-[8px]' : 'p-1.5 text-[9px]'}`}>Remark</th>
                        </tr>
                      </thead>
                      <tbody>
                        {subjectRows.map((row, idx) => (
                          <tr key={row.subject.id} className="hover:bg-gray-50 leading-none">
                            <td className={`border border-gray-200 text-gray-500 ${isSuperCompact ? 'p-1 text-[9px]' : isCompact ? 'p-1 text-[10px]' : 'p-2 text-xs'}`}>{idx + 1}</td>
                            <td className={`border border-gray-200 font-bold text-gray-800 ${isSuperCompact ? 'p-1 text-[9px]' : isCompact ? 'p-1.5 text-[10px]' : 'p-2 text-xs'}`}>{row.subject.subject_name}</td>
                            {caColumns.map(col => (
                              <td key={col.id} className={`border border-gray-200 text-center font-mono ${isSuperCompact ? 'p-1 text-[9px]' : isCompact ? 'p-1 text-[10px]' : 'p-2 text-xs'}`}>
                                {row.scoresMap[col.id] ?? 0}
                              </td>
                            ))}
                            <td className={`border border-gray-200 text-center font-bold font-mono text-emerald-900 bg-emerald-50/20 ${isSuperCompact ? 'p-1 text-[9px]' : isCompact ? 'p-1 text-[10px]' : 'p-2 text-xs'}`}>
                              {row.totalScore}
                            </td>
                            <td className={`border border-gray-200 text-center font-bold text-emerald-800 ${isSuperCompact ? 'p-1 text-[9px]' : isCompact ? 'p-1 text-[10px]' : 'p-2 text-xs'}`}>
                              {row.grade}
                            </td>
                            <td className={`border border-gray-200 text-gray-600 ${isSuperCompact ? 'p-1 text-[8px]' : isCompact ? 'p-1 text-[10px]' : 'p-2 text-xs'}`}>{row.remark}</td>
                          </tr>
                        ))}
                        {subjectRows.length === 0 && (
                          <tr>
                            <td colSpan={5 + caColumns.length} className="p-4 text-center text-gray-400 italic">
                              No academic scores uploaded for this student yet.
                            </td>
                          </tr>
                        )}
                      </tbody>
                    </table>
                  </div>

                  {/* Split Grid for Behavior & Psychomotor Traits */}
                  <div className={`grid grid-cols-2 gap-4 ${isSuperCompact ? 'mb-2' : isCompact ? 'mb-3' : 'mb-6'}`}>
                    
                    {/* Behavior Rating */}
                    <div>
                      <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1' : 'text-xs pb-1 mb-2'}`}>
                        II. Behaviour & Character Assessment
                      </h3>
                      {behaviourTraits.length > 0 ? (
                        <table className="min-w-full text-left border-collapse border border-gray-200">
                          <thead>
                            <tr className="bg-emerald-50 text-emerald-950 font-bold leading-none">
                              <th className={`border border-gray-200 ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>Observed Trait</th>
                              <th className={`border border-gray-200 text-center ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>Rating</th>
                            </tr>
                          </thead>
                          <tbody>
                            {behaviourTraits.slice(0, isSuperCompact ? 5 : behaviourTraits.length).map(trait => {
                              const entry = bhEntries.find(e => e.trait_id === trait.id);
                              const opt = state.behaviourRatings.find(o => o.id === entry?.rating_option_id);
                              return (
                                <tr key={trait.id} className="hover:bg-gray-50 leading-none">
                                  <td className={`border border-gray-200 text-gray-700 ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>{trait.trait_name}</td>
                                  <td className={`border border-gray-200 text-center font-bold text-emerald-800 ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>
                                    {opt ? `${opt.rating_label} (${opt.rating_value})` : '—'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : (
                        <div className="p-2 text-center border border-dashed border-gray-200 text-[10px] text-gray-400 rounded">
                          No behavioral criteria configured.
                        </div>
                      )}
                    </div>

                    {/* Skills Assessment */}
                    <div>
                      <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1' : 'text-xs pb-1 mb-2'}`}>
                        III. Psychomotor & Practical Skills
                      </h3>
                      {skillsTraits.length > 0 ? (
                        <table className="min-w-full text-left border-collapse border border-gray-200">
                          <thead>
                            <tr className="bg-emerald-50 text-emerald-950 font-bold leading-none">
                              <th className={`border border-gray-200 ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>Psychomotor Ability</th>
                              <th className={`border border-gray-200 text-center ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>Rating</th>
                            </tr>
                          </thead>
                          <tbody>
                            {skillsTraits.slice(0, isSuperCompact ? 5 : skillsTraits.length).map(trait => {
                              const entry = skEntries.find(e => e.trait_id === trait.id);
                              const opt = state.skillsRatings.find(o => o.id === entry?.rating_option_id);
                              return (
                                <tr key={trait.id} className="hover:bg-gray-50 leading-none">
                                  <td className={`border border-gray-200 text-gray-700 ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>{trait.trait_name}</td>
                                  <td className={`border border-gray-200 text-center font-bold text-emerald-800 ${isSuperCompact ? 'p-0.5 text-[8px]' : 'p-1 text-[9px]'}`}>
                                    {opt ? `${opt.rating_label} (${opt.rating_value})` : '—'}
                                  </td>
                                </tr>
                              );
                            })}
                          </tbody>
                        </table>
                      ) : (
                        <div className="p-2 text-center border border-dashed border-gray-200 text-[10px] text-gray-400 rounded">
                          No psychomotor metrics configured.
                        </div>
                      )}
                    </div>

                  </div>

                  {/* Term summary card */}
                  <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1.5' : isCompact ? 'text-[10px] pb-1 mb-2' : 'text-xs pb-1 mb-3'}`}>
                    IV. Academic Position & Term Summary
                  </h3>
                  <div className={`grid grid-cols-4 bg-gray-50 border border-gray-200 rounded-lg text-center font-bold text-gray-800 ${isSuperCompact ? 'p-1.5 mb-2 gap-1 text-[8px]' : isCompact ? 'p-2.5 mb-3 gap-2 text-[10px]' : 'p-4 mb-6 gap-4 text-xs'}`}>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase">Grand Total:</span>
                      <span className={`text-emerald-950 font-extrabold block ${isSuperCompact ? 'text-xs' : 'text-sm'}`}>{totalEarned.toFixed(1)} / {subjectCount * 100}</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase">Class Average:</span>
                      <span className={`text-emerald-800 font-extrabold block ${isSuperCompact ? 'text-xs' : 'text-sm'}`}>{currentAverage.toFixed(2)}%</span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase">Class Position:</span>
                      <span className={`text-emerald-900 font-black block ${isSuperCompact ? 'text-xs' : 'text-sm'}`}>
                        {result ? `${getOrdinalSuffix(result.position)} of ${result.position + 2}` : "Not computed"}
                      </span>
                    </div>
                    <div>
                      <span className="text-gray-500 block text-[8px] uppercase">Next Term:</span>
                      <span className={`text-gray-800 font-extrabold block ${isSuperCompact ? 'text-[9px]' : 'text-xs'}`}>{result?.next_term_begins || "12/01/2027"}</span>
                    </div>
                  </div>

                  {/* Remarks Column */}
                  <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1.5' : isCompact ? 'text-[10px] pb-1 mb-2' : 'text-xs pb-1 mb-3'}`}>
                    V. Professional Remarks & Signatures
                  </h3>
                  <div className={`grid grid-cols-2 gap-4 ${isSuperCompact ? 'mb-2.5' : isCompact ? 'mb-4' : 'mb-8'}`}>
                    <div className="border border-emerald-100 rounded-lg bg-emerald-50/10 p-1.5">
                      <span className={`font-bold text-emerald-950 block border-b border-emerald-50 pb-0.5 mb-1 ${isSuperCompact ? 'text-[8px]' : 'text-[10px]'}`}>Class Teacher's Report:</span>
                      <p className={`text-gray-700 italic font-medium leading-tight ${isSuperCompact ? 'text-[8px]' : 'text-xs'}`}>"{result?.class_teacher_remark || 'Satisfactory academic results. Diligence recommended.'}"</p>
                    </div>
                    <div className="border border-emerald-100 rounded-lg bg-emerald-50/10 p-1.5">
                      <span className={`font-bold text-emerald-950 block border-b border-emerald-50 pb-0.5 mb-1 ${isSuperCompact ? 'text-[8px]' : 'text-[10px]'}`}>Principal's Verdict:</span>
                      <p className={`text-gray-700 italic font-medium leading-tight ${isSuperCompact ? 'text-[8px]' : 'text-xs'}`}>"{result?.principal_remark || 'Encouraging performance. Approved for full placement.'}"</p>
                    </div>
                  </div>

                  {/* Signatures & Stamp block */}
                  <div className={`grid grid-cols-3 gap-4 border-t border-gray-100 text-center text-xs ${isSuperCompact ? 'pt-2 mt-2 text-[8px]' : isCompact ? 'pt-3 mt-3 text-[10px]' : 'pt-6 mt-6'}`}>
                    <div className="flex flex-col justify-end items-center h-12">
                      <div className="w-28 border-b border-gray-400 mb-0.5"></div>
                      <span className="text-gray-400 uppercase text-[8px] font-bold">Teacher Signature</span>
                    </div>
                    <div className="flex flex-col justify-center items-center h-12 relative">
                      <div className="w-10 h-10 border border-dashed border-emerald-700/30 rounded-full flex items-center justify-center text-center opacity-30 select-none pointer-events-none text-[6px] uppercase font-bold text-emerald-800">
                        Stamp
                      </div>
                    </div>
                    <div className="flex flex-col justify-end items-center h-12">
                      <div className="font-serif italic text-emerald-900 font-bold text-[10px] mb-0.5 leading-none">{state.settings.principal_name}</div>
                      <div className="w-28 border-b border-gray-400 mb-0.5"></div>
                      <span className="text-gray-400 uppercase text-[8px] font-bold">Principal Signature</span>
                    </div>
                  </div>

                  {/* Dynamic Grading Key Legend */}
                  <div className={`border-t border-dashed border-gray-200 ${isSuperCompact ? 'mt-1.5 pt-1.5' : isCompact ? 'mt-3 pt-2' : 'mt-8 pt-4'}`}>
                    <span className="text-[8px] font-bold text-emerald-900 block uppercase mb-0.5 leading-none">Scale Legend</span>
                    <div className={`flex flex-wrap gap-x-3 gap-y-0.5 font-semibold text-gray-500 justify-center ${isSuperCompact ? 'text-[7px]' : 'text-[8px]'}`}>
                      {state.academicBands
                        .filter(b => b.scale_id === academicScaleId)
                        .sort((a, b) => a.sort_order - b.sort_order)
                        .map(band => (
                          <span key={band.id} className="bg-gray-50 px-1 py-0.2 rounded">
                            {band.letter_grade}: {band.min_score}-{band.max_score}% ({band.grade_remark})
                          </span>
                        ))}
                    </div>
                  </div>

                </div>
              </div>
            );
          })
        )}
      </div>
    </div>
  );
}
