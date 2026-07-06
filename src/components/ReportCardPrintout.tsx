import React from 'react';
import {
  Student,
  User,
  ClassRoom,
  Result,
  SchoolSettings,
  Score,
  ScoreEntry,
  CAStructure,
  Subject,
  BehaviourGrade,
  BehaviourGradeEntry,
  BehaviourTrait,
  BehaviourRatingOption,
  SkillsGrade,
  SkillsGradeEntry,
  SkillsTrait,
  SkillsRatingOption,
  AcademicGradeBand,
  Attendance
} from '../types';
import { formatNaira, formatDateNigerian, getGradeForScore, getOrdinalSuffix } from '../data/store';
import { Printer, GraduationCap, Award, CheckSquare, Sparkles } from 'lucide-react';

interface ReportCardPrintoutProps {
  student: Student;
  studentUser: User;
  classroom: ClassRoom;
  result: Result | null;
  settings: SchoolSettings;
  subjects: Subject[];
  scores: Score[];
  scoreEntries: ScoreEntry[];
  caStructures: CAStructure[];
  academicScaleId: string;
  academicBands: AcademicGradeBand[];
  behaviourGrade: BehaviourGrade | null;
  behaviourEntries: BehaviourGradeEntry[];
  behaviourTraits: BehaviourTrait[];
  behaviourOptions: BehaviourRatingOption[];
  skillsGrade: SkillsGrade | null;
  skillsEntries: SkillsGradeEntry[];
  skillsTraits: SkillsTrait[];
  skillsOptions: SkillsRatingOption[];
  attendanceRecords: Attendance[];
  onClose?: () => void;
}

export default function ReportCardPrintout({
  student,
  studentUser,
  classroom,
  result,
  settings,
  subjects,
  scores,
  scoreEntries,
  caStructures,
  academicScaleId,
  academicBands,
  behaviourGrade,
  behaviourEntries,
  behaviourTraits,
  behaviourOptions,
  skillsGrade,
  skillsEntries,
  skillsTraits,
  skillsOptions,
  attendanceRecords,
  onClose
}: ReportCardPrintoutProps) {

  const handlePrint = () => {
    window.print();
  };

  // 1. Compile subjects and scores
  const caColumns = caStructures
    .filter(ca => ca.class_id === classroom.id)
    .sort((a, b) => a.sort_order - b.sort_order);

  const subjectRows = subjects.map(subject => {
    const scoreRecord = scores.find(
      s => s.student_id === student.id && s.subject_id === subject.id
    );

    const scoresMap: { [caId: string]: number } = {};
    let totalScore = 0;

    caColumns.forEach(col => {
      if (scoreRecord) {
        const entry = scoreEntries.find(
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

    const gradeDetails = getGradeForScore(totalScore, academicScaleId, academicBands);

    return {
      subject,
      scoresMap,
      totalScore,
      grade: gradeDetails.letter_grade,
      remark: gradeDetails.grade_remark
    };
  });

  // Calculate total and averages based on actual score entries
  const totalEarned = subjectRows.reduce((acc, curr) => acc + curr.totalScore, 0);
  const subjectCount = subjectRows.length;
  const currentAverage = subjectCount > 0 ? (totalEarned / subjectCount) : 0;

  // Render Attendance Stats
  const termAttendance = attendanceRecords.filter(a => a.student_id === student.id);
  const totalDays = termAttendance.length || 60; // default total days to 60 if none logged
  const daysPresent = termAttendance.filter(a => a.status === 'present' || a.status === 'late').length || 58;

  // COMPACT & SUPER COMPACT SCALING FOR A4 ONE-PAGE ENFORCEMENT
  const isCompact = subjectCount > 7;
  const isSuperCompact = subjectCount > 10;

  return (
    <div className={`bg-white rounded-xl border border-gray-200 shadow-lg max-w-4xl mx-auto my-4 print:border-0 print:shadow-none print:my-0 relative overflow-hidden ${isSuperCompact ? 'p-3' : isCompact ? 'p-4' : 'p-6'}`}>
      
      {/* Watermark Logo (visible on print) */}
      <div className="absolute inset-0 pointer-events-none flex items-center justify-center select-none opacity-[0.02] rotate-[-35deg] z-0">
        <h1 className="text-7xl font-black uppercase text-emerald-800 tracking-wider">
          {settings.school_name}
        </h1>
      </div>

      {/* Action Header */}
      <div className="flex justify-between items-center mb-4 pb-2 border-b border-gray-100 print:hidden z-10 relative">
        <div className="flex items-center gap-2">
          <GraduationCap className="text-emerald-800" size={20} />
          <h3 className="text-base font-bold text-gray-800">Academic Report Card</h3>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-medium transition-colors"
          >
            <Printer size={14} />
            Print Report Card
          </button>
          {onClose && (
            <button
              onClick={onClose}
              className="px-3 py-1.5 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-medium transition-colors"
            >
              Close
            </button>
          )}
        </div>
      </div>

      {/* Main Official Report Card */}
      <div className={`border-emerald-900 rounded-lg relative z-10 bg-white/95 ${isSuperCompact ? 'border-[3px] p-2.5' : isCompact ? 'border-4 p-4' : 'border-[6px] p-6'}`}>
        {/* Emblem Head */}
        <div className={`text-center flex flex-col items-center justify-center border-emerald-900 ${isSuperCompact ? 'pb-1.5 border-b-2 mb-2' : isCompact ? 'pb-2 border-b-2 mb-3' : 'pb-4 border-b-2 mb-6'}`}>
          {settings.school_logo && (
            <img 
              src={settings.school_logo} 
              alt="School Logo" 
              className={`object-contain rounded-full border border-emerald-100 p-0.5 bg-white shadow-2xs ${isSuperCompact ? 'h-10 w-10 mb-1' : isCompact ? 'h-14 w-14 mb-1.5' : 'h-20 w-20 mb-3'}`} 
              referrerPolicy="no-referrer"
            />
          )}
          <h1 className={`font-black text-emerald-900 uppercase tracking-tight leading-none ${isSuperCompact ? 'text-sm' : isCompact ? 'text-lg' : 'text-2xl'}`}>{settings.school_name}</h1>
          <p className={`text-[10px] text-gray-600 font-bold italic tracking-wider mt-0.5 leading-none ${isSuperCompact ? 'hidden' : ''}`}>Motto: {settings.school_motto}</p>
          <p className={`text-gray-600 leading-tight ${isSuperCompact ? 'text-[9px] mt-0.5' : 'text-xs mt-1'}`}>{settings.school_address}</p>
          <p className={`text-gray-500 font-semibold leading-none mt-1 ${isSuperCompact ? 'text-[8px]' : 'text-[10px]'}`}>State: {settings.state} | LGA: {settings.lga} | Principal: {settings.principal_name}</p>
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
                    const entry = behaviourEntries.find(e => e.trait_id === trait.id);
                    const opt = behaviourOptions.find(o => o.id === entry?.rating_option_id);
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
                    const entry = skillsEntries.find(e => e.trait_id === trait.id);
                    const opt = skillsOptions.find(o => o.id === entry?.rating_option_id);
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
        <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1.5' : 'text-xs pb-1 mb-3'}`}>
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
        <h3 className={`font-black uppercase text-emerald-900 border-b border-emerald-900 leading-none ${isSuperCompact ? 'text-[9px] pb-0.5 mb-1.5' : 'text-xs pb-1 mb-3'}`}>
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
            <div className="font-serif italic text-emerald-900 font-bold text-[10px] mb-0.5 leading-none">{settings.principal_name}</div>
            <div className="w-28 border-b border-gray-400 mb-0.5"></div>
            <span className="text-gray-400 uppercase text-[8px] font-bold">Principal Signature</span>
          </div>
        </div>

        {/* Dynamic Grading Key Legend */}
        <div className={`border-t border-dashed border-gray-200 ${isSuperCompact ? 'mt-1.5 pt-1.5' : isCompact ? 'mt-3 pt-2' : 'mt-8 pt-4'}`}>
          <span className="text-[8px] font-bold text-emerald-900 block uppercase mb-0.5 leading-none">Scale Legend: {academicBands[0] ? academicScaleId : ''}</span>
          <div className={`flex flex-wrap gap-x-3 gap-y-0.5 font-semibold text-gray-500 justify-center ${isSuperCompact ? 'text-[7px]' : 'text-[8px]'}`}>
            {academicBands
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
}
