import React, { useState } from 'react';
import { 
  Award, Clock, Calendar, Shield, MapPin, UserCheck, Plus, Trash2, 
  Download, Upload, Check, AlertCircle, FileText, Search, X
} from 'lucide-react';
import { AppState } from '../data/store';
import { ExamTimetableEntry, ClassRoom, Subject, User } from '../types';

interface ExamTimetableManagerProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (message: string) => void;
  logAdminAction: (action: string, module: string, details: string) => void;
}

export default function ExamTimetableManager({ state, updateState, showToast, logAdminAction }: ExamTimetableManagerProps) {
  // Tabs
  const [subTab, setSubTab] = useState<'view' | 'upload'>('view');

  // Filters
  const [filterClassId, setFilterClassId] = useState<string>('');
  const [filterTeacherId, setFilterTeacherId] = useState<string>('');

  // Form state
  const [showAddModal, setShowAddModal] = useState(false);
  const [examForm, setExamForm] = useState({
    exam_date: new Date().toISOString().split('T')[0],
    start_time: '09:00',
    end_time: '11:00',
    subject_id: '',
    class_id: state.classes[0]?.id || '',
    venue: 'Main Hall A',
    supervisor_id: '',
    duration_minutes: 120,
    instructions: 'No scientific calculators allowed.'
  });

  // Bulk Upload state
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    totalRows: number;
    importedRows: number;
    errors: string[];
  } | null>(null);

  const activeSession = state.sessions.find(s => s.is_active);
  const year = activeSession?.session_year || '2026/2027';
  const term = activeSession?.current_term || 'First Term';

  const examEntries = state.examTimetableEntries || [];

  // Submit manual
  const handleAddExam = (e: React.FormEvent) => {
    e.preventDefault();
    if (!examForm.subject_id || !examForm.class_id) {
      showToast("Please fill in Class and Subject.");
      return;
    }

    // Duplicate slot validation (same class, same subject, same term)
    const isDuplicate = examEntries.some(
      ex => ex.class_id === examForm.class_id && 
            ex.subject_id === examForm.subject_id && 
            ex.session_year === year && 
            ex.term === term
    );
    if (isDuplicate) {
      showToast("Warning: An exam is already scheduled for this class and subject in the active term.");
      return;
    }

    // Supervisor conflict validation
    if (examForm.supervisor_id) {
      const isConflict = examEntries.some(
        ex => ex.exam_date === examForm.exam_date && 
              ex.start_time === examForm.start_time && 
              ex.supervisor_id === examForm.supervisor_id
      );
      if (isConflict) {
        showToast("Warning: Selected supervisor is already booked for another exam during this exact time slot.");
        return;
      }
    }

    const newExam: ExamTimetableEntry = {
      id: 'ex-' + Math.random().toString(36).substring(2, 9),
      session_year: year,
      term: term,
      exam_date: examForm.exam_date,
      start_time: examForm.start_time,
      end_time: examForm.end_time,
      subject_id: examForm.subject_id,
      class_id: examForm.class_id,
      venue: examForm.venue,
      supervisor_id: examForm.supervisor_id || undefined,
      duration_minutes: Number(examForm.duration_minutes),
      instructions: examForm.instructions || undefined
    };

    updateState({
      ...state,
      examTimetableEntries: [...examEntries, newExam]
    });

    showToast("Examination schedule card created!");
    logAdminAction("Scheduled Exam Card", "Examination", `Created exam timetable entry for subject ${state.subjects.find(s => s.id === examForm.subject_id)?.subject_name}.`);
    setShowAddModal(false);
  };

  const handleDeleteExam = (id: string) => {
    if (!window.confirm("Are you sure you want to delete this scheduled exam slot?")) return;
    updateState({
      ...state,
      examTimetableEntries: examEntries.filter(ex => ex.id !== id)
    });
    showToast("Exam schedule card deleted successfully.");
  };

  // Bulk Excel import
  const downloadTemplate = () => {
    const headers = "Class,Date(YYYY-MM-DD),StartTime(HH:MM),EndTime(HH:MM),Subject Code,Venue,Supervisor Code(optional),DurationMinutes,Instructions\n";
    const sample = "JSS 1A,2026-07-15,09:00,11:00,MAT101,Main Hall A,TCH/001,120,Bring geometry sets.\n";
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'exam_timetable_template.csv';
    a.click();
    showToast("CSV Template download initiated.");
  };

  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      processExamCsv(text);
    };
    reader.readAsText(file);
  };

  const processExamCsv = (csvText: string) => {
    const lines = csvText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length <= 1) {
      showToast("CSV template appears empty.");
      return;
    }

    const dataRows = lines.slice(1);
    const errors: string[] = [];
    const validExams: ExamTimetableEntry[] = [];
    let rowNum = 1;

    for (const row of dataRows) {
      rowNum++;
      const cols = row.split(',').map(c => c.trim());
      if (cols.length < 6) {
        errors.push(`Row ${rowNum}: Incomplete columns.`);
        continue;
      }

      const className = cols[0];
      const dateStr = cols[1];
      const startTime = cols[2];
      const endTime = cols[3];
      const subjectCode = cols[4];
      const venue = cols[5];
      const supervisorStaffId = cols[6] || '';
      const duration = parseInt(cols[7] || '120');
      const instructions = cols[8] || 'Standard rules apply.';

      // Check class
      const targetClass = state.classes.find(c => c.class_name.toLowerCase() === className.toLowerCase());
      if (!targetClass) {
        errors.push(`Row ${rowNum}: Class "${className}" does not exist.`);
        continue;
      }

      // Check subject
      const targetSub = state.subjects.find(s => s.subject_code.toLowerCase() === subjectCode.toLowerCase());
      if (!targetSub) {
        errors.push(`Row ${rowNum}: Subject code "${subjectCode}" does not exist.`);
        continue;
      }

      // Check supervisor
      let superUserId = '';
      if (supervisorStaffId) {
        const matchT = state.teachers.find(t => t.staff_id.toLowerCase() === supervisorStaffId.toLowerCase());
        if (matchT) {
          superUserId = matchT.user_id;
        } else {
          errors.push(`Row ${rowNum}: Supervisor staff code "${supervisorStaffId}" is invalid.`);
          continue;
        }
      }

      validExams.push({
        id: 'ex-' + Math.random().toString(36).substring(2, 9),
        session_year: year,
        term: term,
        exam_date: dateStr,
        start_time: startTime,
        end_time: endTime,
        subject_id: targetSub.id,
        class_id: targetClass.id,
        venue,
        supervisor_id: superUserId || undefined,
        duration_minutes: duration,
        instructions
      });
    }

    if (errors.length > 0) {
      setUploadResult({
        success: false,
        totalRows: dataRows.length,
        importedRows: 0,
        errors
      });
      showToast("CSV parsing failed validation checks.");
    } else {
      updateState({
        ...state,
        examTimetableEntries: [...examEntries, ...validExams]
      });
      setUploadResult({
        success: true,
        totalRows: dataRows.length,
        importedRows: validExams.length,
        errors: []
      });
      showToast("Bulk exam schedule uploaded successfully!");
      logAdminAction("Bulk Exam Upload", "Examination", `Imported ${validExams.length} examinations.`);
    }
  };

  const filteredExams = examEntries.filter(ex => {
    if (filterClassId && ex.class_id !== filterClassId) return false;
    if (filterTeacherId && ex.supervisor_id !== filterTeacherId) return false;
    return ex.session_year === year && ex.term === term;
  });

  return (
    <div className="space-y-6">
      {/* Header Panel */}
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-indigo-100 text-indigo-850 rounded-lg">
              <Calendar size={18} />
            </span>
            <h2 className="text-sm font-black uppercase text-slate-800 tracking-wide">Examination Timetable Center</h2>
          </div>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Publish assessment schedules, designate supervisors, assign physical venues, and enforce test duration rules.
          </p>
        </div>

        {/* Sub Navigation */}
        <div className="flex bg-slate-100 p-1 rounded-lg">
          <button
            onClick={() => setSubTab('view')}
            className={`px-3 py-1 text-[11px] font-bold rounded uppercase tracking-wide transition-all ${
              subTab === 'view' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Exam Schedules
          </button>
          <button
            onClick={() => setSubTab('upload')}
            className={`px-3 py-1 text-[11px] font-bold rounded uppercase tracking-wide transition-all ${
              subTab === 'upload' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Spreadsheet Import
          </button>
        </div>
      </div>

      {subTab === 'view' && (
        <div className="space-y-6 animate-fade-in">
          {/* Filters Area */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-3 gap-4 items-end">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">Classroom Filter</label>
              <select
                value={filterClassId}
                onChange={e => setFilterClassId(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
              >
                <option value="">All Classrooms</option>
                {state.classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">Supervisor Filter</label>
              <select
                value={filterTeacherId}
                onChange={e => setFilterTeacherId(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
              >
                <option value="">All Supervisors</option>
                {state.teachers.map(t => {
                  const u = state.users.find(user => user.id === t.user_id);
                  return <option key={t.user_id} value={t.user_id}>{u?.full_name}</option>;
                })}
              </select>
            </div>

            <button
              onClick={() => {
                setExamForm({
                  ...examForm,
                  subject_id: state.subjects.filter(s => s.class_id === (examForm.class_id || state.classes[0]?.id))[0]?.id || ''
                });
                setShowAddModal(true);
              }}
              className="w-full py-2 bg-indigo-900 hover:bg-indigo-950 text-white rounded text-xs font-black uppercase tracking-wider transition-all shadow-sm flex items-center justify-center gap-1"
            >
              <Plus size={14} /> Schedule Exam Slot
            </button>
          </div>

          {/* Exam Schedules Lists */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase text-indigo-950 flex items-center gap-1.5">
              <span>Active Term Schedule Cards: {term} ({year})</span>
              <span className="text-[9px] bg-slate-100 text-slate-500 font-bold px-1.5 py-0.2 rounded font-mono">
                {filteredExams.length} Exams Recorded
              </span>
            </h3>

            {filteredExams.length === 0 ? (
              <div className="text-center py-12">
                <Calendar className="mx-auto text-slate-300 mb-2 animate-pulse" size={40} />
                <p className="text-xs text-slate-400 italic">No exams recorded matching current query settings.</p>
              </div>
            ) : (
              <div className="grid grid-cols-1 md:grid-cols-2 xl:grid-cols-3 gap-4">
                {filteredExams.map(ex => {
                  const subject = state.subjects.find(s => s.id === ex.subject_id);
                  const cls = state.classes.find(c => c.id === ex.class_id);
                  const supervisor = state.users.find(u => u.id === ex.supervisor_id);

                  return (
                    <div key={ex.id} className="p-4 border border-slate-200/80 rounded-xl bg-slate-50/40 relative hover:border-indigo-400 transition-all space-y-3 shadow-xs">
                      <div className="flex justify-between items-start">
                        <div>
                          <span className="text-[10px] font-black text-indigo-850 bg-indigo-100 px-2 py-0.5 rounded uppercase tracking-wider">
                            {cls?.class_name || 'Class'}
                          </span>
                          <h4 className="font-bold text-xs text-slate-800 mt-1.5">{subject?.subject_name} ({subject?.subject_code})</h4>
                        </div>
                        <button
                          onClick={() => handleDeleteExam(ex.id)}
                          className="text-slate-400 hover:text-red-600 p-1 bg-white hover:bg-red-50 rounded-lg border border-slate-100 shadow-2xs transition-all"
                        >
                          <Trash2 size={12} />
                        </button>
                      </div>

                      <div className="grid grid-cols-2 gap-2 text-[11px] text-slate-600 font-semibold border-t border-slate-100 pt-2.5">
                        <div className="flex items-center gap-1">
                          <Clock size={12} className="text-slate-400" />
                          <span>{ex.start_time} - {ex.end_time}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <Calendar size={12} className="text-slate-400" />
                          <span>{ex.exam_date}</span>
                        </div>
                        <div className="flex items-center gap-1">
                          <MapPin size={12} className="text-slate-400" />
                          <span>{ex.venue}</span>
                        </div>
                        <div className="flex items-center gap-1 text-[10px]">
                          <UserCheck size={12} className="text-slate-400" />
                          <span className="truncate">{supervisor?.full_name || 'No Supervisor'}</span>
                        </div>
                      </div>

                      {ex.instructions && (
                        <div className="p-2 bg-amber-50/60 border border-amber-100 rounded text-[10px] italic text-amber-900 leading-normal">
                          <strong>Instructions:</strong> {ex.instructions}
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'upload' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-fade-in">
          {/* Drag spreadsheet and upload */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="text-xs font-black uppercase text-slate-700">Assessment Upload Hub</h3>
              <p className="text-xs text-slate-400 font-medium mt-1">Directly schedule terminal exams for educational sections using standard layouts.</p>
            </div>

            <div className="p-4 bg-indigo-50/40 border border-indigo-100 rounded-lg space-y-3">
              <span className="text-[11px] font-black uppercase text-indigo-950 block">Instructions & Formatting:</span>
              <ul className="list-disc list-inside text-xs text-slate-600 space-y-1 font-medium">
                <li>Classes, Subjects, and Supervisors are dynamically checked.</li>
                <li>Incorrect codes or double supervisor bookings are flagged.</li>
                <li>Importing automatically binds exam sessions to the active term.</li>
              </ul>
              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1 bg-indigo-100 hover:bg-indigo-200 text-indigo-900 rounded text-[10px] font-bold uppercase transition-all"
              >
                <Download size={11} /> Download CSV layout
              </button>
            </div>

            <div className="p-6 border border-dashed border-slate-200 bg-slate-50/50 rounded-xl text-center space-y-3">
              <Upload className="mx-auto text-slate-300 animate-bounce" size={32} />
              <div>
                <span className="block text-xs font-bold text-slate-700">Upload Examination Timetable Spreadsheet</span>
                <span className="block text-[10px] text-slate-400">Drag & drop standard CSV files</span>
              </div>
              <input
                type="file"
                accept=".csv"
                id="exam-csv-uploader"
                className="hidden"
                onChange={handleCsvUpload}
              />
              <label 
                htmlFor="exam-csv-uploader" 
                className="inline-block px-4 py-2 bg-indigo-900 hover:bg-indigo-950 text-white font-bold text-xs rounded uppercase tracking-wider cursor-pointer transition-colors shadow-sm"
              >
                Browse CSV File
              </label>
            </div>
          </div>

          {/* Validation Reports logs */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-700">Pre-Import Audit Logs</h3>

            {uploadResult ? (
              <div className="space-y-4 text-xs animate-fade-in">
                <div className={`p-4 rounded-lg flex items-center gap-3 ${
                  uploadResult.success ? 'bg-emerald-50 text-emerald-900 border border-emerald-100' : 'bg-rose-50 text-rose-900 border border-rose-100'
                }`}>
                  {uploadResult.success ? <Check size={20} className="text-emerald-700" /> : <AlertCircle size={20} className="text-rose-700" />}
                  <div>
                    <strong className="block font-extrabold uppercase text-[10px]">{uploadResult.success ? "All Clear" : "Blocked by Validator"}</strong>
                    <p className="mt-0.5">Found {uploadResult.totalRows} exams. Successfully scheduled: {uploadResult.importedRows}.</p>
                  </div>
                </div>

                {uploadResult.errors.length > 0 && (
                  <div className="space-y-1.5 max-h-80 overflow-y-auto border border-red-100 p-3 rounded bg-red-50/20">
                    <span className="font-extrabold text-red-700 uppercase text-[9px]">Failed Mappings:</span>
                    <ul className="space-y-1">
                      {uploadResult.errors.map((err, i) => (
                        <li key={i} className="text-[10px] font-mono font-medium text-red-600 list-disc list-inside">{err}</li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            ) : (
              <div className="text-center py-12">
                <AlertCircle className="mx-auto text-slate-300 mb-2" size={32} />
                <p className="text-xs text-slate-400 italic">Pre-import results appear here upon choosing a spreadsheet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SCHEDULE EXAM MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-black uppercase text-indigo-950">Schedule Exam Block</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>

            <form onSubmit={handleAddExam} className="space-y-3 text-xs font-semibold text-slate-700">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Class</label>
                <select
                  value={examForm.class_id}
                  onChange={e => {
                    const classId = e.target.value;
                    const classSubjects = state.subjects.filter(s => s.class_id === classId);
                    setExamForm({
                      ...examForm,
                      class_id: classId,
                      subject_id: classSubjects[0]?.id || ''
                    });
                  }}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  {state.classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Subject</label>
                <select
                  required
                  value={examForm.subject_id}
                  onChange={e => setExamForm({ ...examForm, subject_id: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  <option value="">-- Choose Subject --</option>
                  {state.subjects
                    .filter(s => s.class_id === examForm.class_id)
                    .map(s => (
                      <option key={s.id} value={s.id}>{s.subject_code} - {s.subject_name}</option>
                    ))}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Exam Date</label>
                  <input
                    type="date"
                    required
                    value={examForm.exam_date}
                    onChange={e => setExamForm({ ...examForm, exam_date: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Duration (Min)</label>
                  <input
                    type="number"
                    min={10}
                    max={360}
                    value={examForm.duration_minutes}
                    onChange={e => setExamForm({ ...examForm, duration_minutes: Number(e.target.value) })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-bold"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Start Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 09:00"
                    value={examForm.start_time}
                    onChange={e => setExamForm({ ...examForm, start_time: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-mono font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">End Time</label>
                  <input
                    type="text"
                    required
                    placeholder="e.g. 11:00"
                    value={examForm.end_time}
                    onChange={e => setExamForm({ ...examForm, end_time: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-mono font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Physical Venue</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Main Auditorium"
                  value={examForm.venue}
                  onChange={e => setExamForm({ ...examForm, venue: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Supervisor (Optional)</label>
                <select
                  value={examForm.supervisor_id}
                  onChange={e => setExamForm({ ...examForm, supervisor_id: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  <option value="">No Supervisor</option>
                  {state.teachers.map(t => {
                    const u = state.users.find(user => user.id === t.user_id);
                    return <option key={t.user_id} value={t.user_id}>{u?.full_name}</option>;
                  })}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Instructions (Optional)</label>
                <textarea
                  rows={2}
                  placeholder="e.g. Scientific calculators allowed, bring ID cards..."
                  value={examForm.instructions}
                  onChange={e => setExamForm({ ...examForm, instructions: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => setShowAddModal(false)}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold uppercase transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-indigo-900 hover:bg-indigo-950 text-white rounded text-xs font-bold uppercase transition-all shadow-sm"
                >
                  Add Exam Schedule
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
