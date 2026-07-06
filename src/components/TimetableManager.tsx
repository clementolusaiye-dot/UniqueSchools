import React, { useState } from 'react';
import { 
  Calendar, Clock, Plus, Trash2, Copy, FileSpreadsheet, Download, 
  Upload, Check, AlertCircle, Search, HelpCircle, Edit3, Save, X
} from 'lucide-react';
import { AppState } from '../data/store';
import { TimetablePeriod, TimetableEntry, ClassRoom, Subject, User } from '../types';

interface TimetableManagerProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (message: string) => void;
  logAdminAction: (action: string, module: string, details: string) => void;
}

export default function TimetableManager({ state, updateState, showToast, logAdminAction }: TimetableManagerProps) {
  // Tabs
  const [subTab, setSubTab] = useState<'view' | 'periods' | 'upload'>('view');
  const [viewMode, setViewMode] = useState<'matrix' | 'cards'>('matrix');

  // Filters
  const [filterClassId, setFilterClassId] = useState<string>(state.classes[0]?.id || '');
  const [filterTeacherId, setFilterTeacherId] = useState<string>('');
  const [filterDay, setFilterDay] = useState<string>('Monday');

  // Editor states
  const [editingEntryId, setEditingEntryId] = useState<string | null>(null);
  const [showAddModal, setShowAddModal] = useState(false);
  const [selectedDay, setSelectedDay] = useState<string>('Monday');
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>('');
  const [selectedSubjectId, setSelectedSubjectId] = useState<string>('');
  const [selectedTeacherId, setSelectedTeacherId] = useState<string>('');
  const [selectedRoom, setSelectedRoom] = useState<string>('');

  // Bulk Upload state
  const [csvContent, setCsvContent] = useState<string>('');
  const [uploadResult, setUploadResult] = useState<{
    success: boolean;
    totalRows: number;
    importedRows: number;
    errors: string[];
  } | null>(null);

  // Period manager states
  const [newPeriod, setNewPeriod] = useState({
    day: 'Monday',
    period_number: 1,
    period_time: '08:10 - 08:50',
    period_type: 'period' as any,
    custom_label: ''
  });

  // Copier state
  const [copySourceClassId, setCopySourceClassId] = useState<string>('');
  const [copyDestClassId, setCopyDestClassId] = useState<string>('');

  const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
  const periods = state.timetablePeriods || [];
  const entries = state.timetableEntries || [];

  // Manual Add
  const handleAddEntrySubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!filterClassId || !selectedPeriodId || !selectedSubjectId) {
      showToast("Please fill in Class, Period, and Subject.");
      return;
    }

    // Validation: Check duplicate period for this class on this day
    const isDuplicate = entries.some(
      entry => entry.class_id === filterClassId && 
               entry.day === selectedDay && 
               entry.period_id === selectedPeriodId
    );

    if (isDuplicate) {
      showToast("Validation Error: This period is already assigned for this class!");
      return;
    }

    // Validation: Check teacher conflict
    if (selectedTeacherId) {
      const isTeacherConflict = entries.some(
        entry => entry.day === selectedDay && 
                 entry.period_id === selectedPeriodId && 
                 entry.teacher_id === selectedTeacherId
      );
      if (isTeacherConflict) {
        showToast("Validation Error: Selected teacher has a scheduling conflict during this period!");
        return;
      }
    }

    const newEntry: TimetableEntry = {
      id: 'tt-' + Math.random().toString(36).substring(2, 9),
      class_id: filterClassId,
      day: selectedDay,
      period_id: selectedPeriodId,
      subject_id: selectedSubjectId,
      teacher_id: selectedTeacherId || undefined,
      room: selectedRoom || undefined
    };

    updateState({
      ...state,
      timetableEntries: [...entries, newEntry]
    });

    showToast("Timetable slot scheduled successfully!");
    logAdminAction("Scheduled Timetable Slot", "Timetable", `Scheduled subject in class ${state.classes.find(c => c.id === filterClassId)?.class_name}.`);
    setShowAddModal(false);
    
    // reset
    setSelectedSubjectId('');
    setSelectedTeacherId('');
    setSelectedRoom('');
  };

  const handleDeleteEntry = (id: string) => {
    if (!window.confirm("Delete this timetable entry?")) return;
    updateState({
      ...state,
      timetableEntries: entries.filter(e => e.id !== id)
    });
    showToast("Timetable entry deleted.");
  };

  // Copy timetable between classes
  const handleCopyTimetable = () => {
    if (!copySourceClassId || !copyDestClassId) {
      showToast("Please specify source and target classes.");
      return;
    }
    if (copySourceClassId === copyDestClassId) {
      showToast("Source and target classes cannot be the same.");
      return;
    }

    const sourceEntries = entries.filter(e => e.class_id === copySourceClassId);
    if (sourceEntries.length === 0) {
      showToast("Source class has no timetable slots to copy.");
      return;
    }

    // Replace any existing entries in target class
    const cleanEntries = entries.filter(e => e.class_id !== copyDestClassId);
    const copiedEntries = sourceEntries.map(e => ({
      ...e,
      id: 'tt-' + Math.random().toString(36).substring(2, 9),
      class_id: copyDestClassId
    }));

    updateState({
      ...state,
      timetableEntries: [...cleanEntries, ...copiedEntries]
    });

    showToast(`Timetable successfully copied to target class!`);
    logAdminAction("Copied Timetable", "Timetable", "Copied timetable structure from one class to another.");
    setCopySourceClassId('');
    setCopyDestClassId('');
  };

  // CSV template generation
  const downloadTemplate = () => {
    const headers = "Class,Day,Period,Subject Code,Teacher Code(optional),Room(optional)\n";
    const sample = "JSS 1A,Monday,1,MAT101,TCH/001,Room 4\nJSS 1A,Monday,2,ENG101,TCH/002,Room 4\n";
    const blob = new Blob([headers + sample], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'school_timetable_template.csv';
    a.click();
    showToast("Timetable template download started.");
  };

  // Bulk parse
  const handleCsvUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    const reader = new FileReader();
    reader.onload = (evt) => {
      const text = evt.target?.result as string;
      setCsvContent(text);
      processTimetableCsv(text);
    };
    reader.readAsText(file);
  };

  const processTimetableCsv = (csvText: string) => {
    const lines = csvText.split('\n').map(l => l.trim()).filter(l => l.length > 0);
    if (lines.length <= 1) {
      showToast("CSV file appears to be empty.");
      return;
    }

    const headers = lines[0].split(',').map(h => h.trim().toLowerCase());
    const dataRows = lines.slice(1);

    const errors: string[] = [];
    const validEntries: TimetableEntry[] = [];
    let rowNum = 1;

    for (const row of dataRows) {
      rowNum++;
      const cols = row.split(',').map(c => c.trim());
      if (cols.length < 4) {
        errors.push(`Row ${rowNum}: Incomplete data columns.`);
        continue;
      }

      const className = cols[0];
      const day = cols[1];
      const periodNumStr = cols[2];
      const subjectCode = cols[3];
      const teacherStaffId = cols[4] || '';
      const room = cols[5] || '';

      // Check class exists
      const targetClass = state.classes.find(c => c.class_name.toLowerCase() === className.toLowerCase());
      if (!targetClass) {
        errors.push(`Row ${rowNum}: Class "${className}" does not exist.`);
        continue;
      }

      // Check valid day
      if (!daysOfWeek.includes(day)) {
        errors.push(`Row ${rowNum}: Invalid day "${day}". Must be Monday - Friday.`);
        continue;
      }

      // Find period
      const pNum = parseInt(periodNumStr);
      const targetPeriod = periods.find(p => p.day === day && p.period_number === pNum);
      if (!targetPeriod) {
        errors.push(`Row ${rowNum}: Period #${periodNumStr} is not configured in ${day} structure settings.`);
        continue;
      }

      // Check subject exists
      const targetSub = state.subjects.find(s => s.subject_code.toLowerCase() === subjectCode.toLowerCase());
      if (!targetSub) {
        errors.push(`Row ${rowNum}: Subject code "${subjectCode}" does not exist in the course inventory.`);
        continue;
      }

      // Check teacher if provided
      let teacherUserId = '';
      if (teacherStaffId) {
        const matchingTeacher = state.teachers.find(t => t.staff_id.toLowerCase() === teacherStaffId.toLowerCase());
        if (matchingTeacher) {
          teacherUserId = matchingTeacher.user_id;
        } else {
          errors.push(`Row ${rowNum}: Teacher staff code "${teacherStaffId}" is invalid.`);
          continue;
        }
      }

      // All looks good, prepare entry
      validEntries.push({
        id: 'tt-' + Math.random().toString(36).substring(2, 9),
        class_id: targetClass.id,
        day,
        period_id: targetPeriod.id,
        subject_id: targetSub.id,
        teacher_id: teacherUserId || undefined,
        room: room || undefined
      });
    }

    if (errors.length > 0) {
      setUploadResult({
        success: false,
        totalRows: dataRows.length,
        importedRows: 0,
        errors
      });
      showToast("Bulk import failed due to schema validation errors.");
    } else {
      // Success, merge valid entries
      updateState({
        ...state,
        timetableEntries: [...entries, ...validEntries]
      });
      setUploadResult({
        success: true,
        totalRows: dataRows.length,
        importedRows: validEntries.length,
        errors: []
      });
      showToast("All timetable slots imported successfully!");
      logAdminAction("Bulk Uploaded Timetable", "Timetable", `Successfully uploaded ${validEntries.length} timetable slot mappings.`);
    }
  };

  // Add a new structured period
  const handleAddPeriod = (e: React.FormEvent) => {
    e.preventDefault();
    const isDuplicate = periods.some(
      p => p.day === newPeriod.day && p.period_number === newPeriod.period_number
    );
    if (isDuplicate) {
      showToast("Period number already exists for this day!");
      return;
    }

    const createdPeriod: TimetablePeriod = {
      id: 'p-' + Math.random().toString(36).substring(2, 9),
      day: newPeriod.day,
      period_number: newPeriod.period_number,
      period_time: newPeriod.period_time,
      period_type: newPeriod.period_type,
      custom_label: newPeriod.custom_label || undefined
    };

    updateState({
      ...state,
      timetablePeriods: [...periods, createdPeriod]
    });
    showToast("School period configuration created successfully!");
    // Auto-increment period number for faster entries
    setNewPeriod({
      ...newPeriod,
      period_number: newPeriod.period_number + 1,
      custom_label: ''
    });
  };

  const handleDeletePeriod = (id: string) => {
    if (!window.confirm("Deleting a period will also delete any assigned slots. Do you want to proceed?")) return;
    updateState({
      ...state,
      timetablePeriods: periods.filter(p => p.id !== id),
      timetableEntries: entries.filter(e => e.period_id !== id)
    });
    showToast("Period structure deleted.");
  };

  return (
    <div className="space-y-6">
      <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <div className="flex items-center gap-2">
            <span className="p-1.5 bg-emerald-100 text-emerald-850 rounded-lg">
              <Calendar size={18} />
            </span>
            <h2 className="text-sm font-black uppercase text-slate-800 tracking-wide">Official Timetable Scheduler</h2>
          </div>
          <p className="text-xs text-slate-400 font-medium mt-1">
            Build weekly class and exam timetable grids, define breaks/periods, or bulk map from standard CSV files.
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
            Weekly Grid
          </button>
          <button
            onClick={() => setSubTab('periods')}
            className={`px-3 py-1 text-[11px] font-bold rounded uppercase tracking-wide transition-all ${
              subTab === 'periods' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Structure Setup
          </button>
          <button
            onClick={() => setSubTab('upload')}
            className={`px-3 py-1 text-[11px] font-bold rounded uppercase tracking-wide transition-all ${
              subTab === 'upload' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
            }`}
          >
            Bulk Import
          </button>
        </div>
      </div>

      {subTab === 'view' && (
        <div className="space-y-6 animate-fade-in">
          {/* Main Controls Header */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm grid grid-cols-1 md:grid-cols-4 gap-4 items-end">
            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">Focus Class View</label>
              <select
                value={filterClassId}
                onChange={e => setFilterClassId(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
              >
                {state.classes.map(c => (
                  <option key={c.id} value={c.id}>{c.class_name}</option>
                ))}
              </select>
            </div>

            <div>
              <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1.5">Filter by Teacher</label>
              <select
                value={filterTeacherId}
                onChange={e => setFilterTeacherId(e.target.value)}
                className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
              >
                <option value="">All Teachers</option>
                {state.teachers.map(t => {
                  const u = state.users.find(user => user.id === t.user_id);
                  return <option key={t.user_id} value={t.user_id}>{u?.full_name}</option>;
                })}
              </select>
            </div>

            <div className="flex gap-2">
              <button
                type="button"
                onClick={() => {
                  setSelectedDay('Monday');
                  setSelectedPeriodId(periods[0]?.id || '');
                  setShowAddModal(true);
                }}
                className="flex-1 flex items-center justify-center gap-1.5 px-3 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-black uppercase transition-all shadow-sm"
              >
                <Plus size={14} /> Schedule Slot
              </button>
            </div>

            {/* Timetable Cloner Tool */}
            <div className="p-3 bg-slate-50 border border-slate-100 rounded-lg space-y-2 text-[10px]">
              <span className="font-extrabold text-slate-500 uppercase block">Clone Week Configuration</span>
              <div className="grid grid-cols-2 gap-1.5">
                <select
                  value={copySourceClassId}
                  onChange={e => setCopySourceClassId(e.target.value)}
                  className="border border-slate-200 p-1 rounded text-[10px] bg-white font-medium"
                >
                  <option value="">Src Class</option>
                  {state.classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                </select>
                <select
                  value={copyDestClassId}
                  onChange={e => setCopyDestClassId(e.target.value)}
                  className="border border-slate-200 p-1 rounded text-[10px] bg-white font-medium"
                >
                  <option value="">Target Class</option>
                  {state.classes.map(c => <option key={c.id} value={c.id}>{c.class_name}</option>)}
                </select>
              </div>
              <button
                onClick={handleCopyTimetable}
                className="w-full text-center p-1 bg-white hover:bg-slate-100 text-[9px] font-bold text-slate-700 border border-slate-200 rounded block"
              >
                Execute Clone
              </button>
            </div>
          </div>

          {/* Timetable Grid View */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-2 border-b border-slate-100">
              <h3 className="text-xs font-black uppercase text-slate-700">
                Weekly Schedule Map: {state.classes.find(c => c.id === filterClassId)?.class_name || 'Active Class'}
              </h3>
              
              {/* View Mode Toggle */}
              <div className="flex bg-slate-100 p-1 rounded-lg text-[10px] font-bold self-start sm:self-auto">
                <button
                  type="button"
                  onClick={() => setViewMode('matrix')}
                  className={`px-2.5 py-1 rounded transition-all uppercase tracking-wide ${
                    viewMode === 'matrix' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Table Grid View
                </button>
                <button
                  type="button"
                  onClick={() => setViewMode('cards')}
                  className={`px-2.5 py-1 rounded transition-all uppercase tracking-wide ${
                    viewMode === 'cards' ? 'bg-white text-slate-800 shadow-xs' : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  Columns View
                </button>
              </div>
            </div>

            {viewMode === 'matrix' ? (
              /* Matrix Table View */
              <div className="overflow-x-auto rounded-lg border border-slate-200">
                <table className="min-w-full text-xs text-left border-collapse border-spacing-0">
                  <thead>
                    <tr className="bg-slate-100 text-slate-800 text-[10px] font-black uppercase tracking-wider border-b border-slate-200">
                      <th className="p-3 border-r border-slate-200 text-center font-bold bg-slate-50 w-24">Day</th>
                      {Array.from({ length: Math.max(...daysOfWeek.map(day => periods.filter(p => p.day === day).length), 1) }).map((_, idx) => (
                        <th key={idx} className="p-3 text-center font-bold border-r border-slate-200 last:border-r-0">
                          Block {idx + 1}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {daysOfWeek.map(day => {
                      const dayPeriods = periods.filter(p => p.day === day).sort((a,b) => a.period_number - b.period_number);
                      const maxPeriodsCount = Math.max(...daysOfWeek.map(d => periods.filter(p => p.day === d).length), 1);
                      return (
                        <tr key={day} className="border-b border-slate-150 last:border-b-0 hover:bg-slate-50/40">
                          <td className="p-3 bg-slate-50 font-black text-slate-800 uppercase tracking-wide border-r border-slate-200 text-center">
                            {day}
                            <div className="text-[9px] text-slate-400 font-medium normal-case mt-0.5">{dayPeriods.length} Blocks</div>
                          </td>
                          {Array.from({ length: maxPeriodsCount }).map((_, idx) => {
                            const p = dayPeriods[idx];
                            if (!p) {
                              return (
                                <td key={idx} className="p-2 border-r border-slate-200 last:border-r-0 bg-slate-50/20 text-center text-slate-300 italic text-[10px]">
                                  —
                                </td>
                              );
                            }
                            
                            const slot = entries.find(
                              e => e.class_id === filterClassId && e.day === day && e.period_id === p.id
                            );
                            
                            if (filterTeacherId && slot && slot.teacher_id !== filterTeacherId) {
                              return (
                                <td key={idx} className="p-2 border-r border-slate-200 last:border-r-0 bg-slate-50/20 text-center text-slate-300 italic text-[10px]">
                                  Filtered
                                </td>
                              );
                            }

                            const subject = slot ? state.subjects.find(sub => sub.id === slot.subject_id) : null;
                            const teacherUser = slot ? state.users.find(u => u.id === slot.teacher_id) : null;

                            return (
                              <td 
                                key={idx}
                                onClick={() => {
                                  if (!slot && p.period_type === 'period') {
                                    setSelectedDay(day);
                                    setSelectedPeriodId(p.id);
                                    setSelectedSubjectId('');
                                    setSelectedTeacherId('');
                                    setSelectedRoom('');
                                    setShowAddModal(true);
                                  }
                                }}
                                className={`p-2 border-r border-slate-200 last:border-r-0 text-center relative group transition-all text-[11px] ${
                                  p.period_type === 'break' || p.period_type === 'lunch'
                                    ? 'bg-amber-50/40 text-amber-950 cursor-default'
                                    : p.period_type === 'assembly'
                                    ? 'bg-indigo-50/40 text-indigo-950 cursor-default'
                                    : slot
                                    ? 'bg-emerald-50/40 text-emerald-950 cursor-default'
                                    : 'bg-white text-slate-400 hover:bg-emerald-50/10 cursor-pointer'
                                }`}
                              >
                                <div className="text-[9px] font-mono text-slate-400 block mb-1">{p.period_time}</div>
                                
                                {p.period_type === 'break' || p.period_type === 'lunch' ? (
                                  <div className="font-extrabold text-[9px] text-amber-850 uppercase tracking-tight leading-none mt-1">{p.custom_label || 'Break'}</div>
                                ) : p.period_type === 'assembly' ? (
                                  <div className="font-extrabold text-[9px] text-indigo-850 uppercase tracking-tight leading-none mt-1">{p.custom_label || 'Assembly'}</div>
                                ) : slot && subject ? (
                                  <div className="space-y-0.5 leading-tight">
                                    <span className="block font-bold text-emerald-950 truncate">{subject.subject_name}</span>
                                    <span className="block text-[9px] text-slate-500 font-semibold font-mono">
                                      {subject.subject_code} • {slot.room || 'Gen'}
                                    </span>
                                    {teacherUser && (
                                      <span className="block text-[9px] text-slate-400 truncate font-medium">
                                        {teacherUser.full_name}
                                      </span>
                                    )}
                                    
                                    <button
                                      type="button"
                                      onClick={(e) => {
                                        e.stopPropagation();
                                        handleDeleteEntry(slot.id);
                                      }}
                                      className="absolute top-1 right-1 text-red-650 hover:text-red-700 p-0.5 bg-red-50 hover:bg-red-100 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                    >
                                      <Trash2 size={9} />
                                    </button>
                                  </div>
                                ) : (
                                  <div className="text-[9px] text-slate-300 italic">Empty Slot</div>
                                )}
                              </td>
                            );
                          })}
                        </tr>
                      );
                    })}
                  </tbody>
                </table>
              </div>
            ) : (
              /* Column Cards View */
              <div className="grid grid-cols-1 lg:grid-cols-5 gap-4">
                {daysOfWeek.map(day => {
                  const dayPeriods = periods.filter(p => p.day === day).sort((a,b) => a.period_number - b.period_number);
                  
                  return (
                    <div key={day} className="border border-slate-100 rounded-lg bg-slate-50/20 p-3 space-y-2.5">
                      <div className="border-b border-slate-200/60 pb-1.5 flex justify-between items-center">
                        <span className="text-xs font-black text-slate-800 uppercase tracking-wide">{day}</span>
                        <span className="text-[9px] font-mono text-slate-400 uppercase">{dayPeriods.length} Blocks</span>
                      </div>

                      <div className="space-y-2 max-h-[450px] overflow-y-auto">
                        {dayPeriods.map(p => {
                          // Find assigned entries
                          const slot = entries.find(
                            e => e.class_id === filterClassId && e.day === day && e.period_id === p.id
                          );

                          // If filter by teacher is active, hide entries of other teachers
                          if (filterTeacherId && slot && slot.teacher_id !== filterTeacherId) {
                            return null;
                          }

                          const subject = slot ? state.subjects.find(sub => sub.id === slot.subject_id) : null;
                          const teacherUser = slot ? state.users.find(u => u.id === slot.teacher_id) : null;

                          return (
                            <div 
                              key={p.id} 
                              onClick={() => {
                                if (!slot && p.period_type === 'period') {
                                  setSelectedDay(day);
                                  setSelectedPeriodId(p.id);
                                  setSelectedSubjectId('');
                                  setSelectedTeacherId('');
                                  setSelectedRoom('');
                                  setShowAddModal(true);
                                }
                              }}
                              className={`p-2.5 rounded border text-[11px] relative group transition-all ${
                                p.period_type === 'break' || p.period_type === 'lunch'
                                  ? 'bg-amber-50/50 border-amber-100/60 text-amber-900 cursor-default'
                                  : p.period_type === 'assembly'
                                  ? 'bg-indigo-50/50 border-indigo-100/60 text-indigo-900 cursor-default'
                                  : slot
                                  ? 'bg-emerald-50/40 border-emerald-100/80 text-emerald-950 cursor-default'
                                  : 'bg-white border-slate-100 text-slate-500 hover:border-emerald-300 hover:bg-emerald-50/10 cursor-pointer'
                              }`}
                            >
                              <div className="flex justify-between items-start">
                                <span className="text-[10px] font-extrabold font-mono opacity-80">
                                  {p.period_type.toUpperCase() === 'PERIOD' ? `#${p.period_number}` : p.period_type.toUpperCase()}
                                </span>
                                <span className="text-[9px] text-slate-400 font-mono">{p.period_time}</span>
                              </div>

                              {p.period_type === 'break' || p.period_type === 'lunch' ? (
                                <div className="font-bold text-[10px] text-amber-800 mt-1 uppercase">{p.custom_label || 'Break'}</div>
                              ) : p.period_type === 'assembly' ? (
                                <div className="font-bold text-[10px] text-indigo-800 mt-1 uppercase">{p.custom_label || 'Assembly'}</div>
                              ) : slot && subject ? (
                                <div className="mt-1 space-y-0.5 font-bold">
                                  <span className="block text-emerald-900">{subject.subject_name}</span>
                                  <span className="block text-[9px] text-slate-400 font-mono">
                                    {subject.subject_code} • {slot.room || 'General'}
                                  </span>
                                  {teacherUser && (
                                    <span className="block text-[9px] text-slate-500 italic">
                                      By: {teacherUser.full_name}
                                    </span>
                                  )}
                                  
                                  <button
                                    type="button"
                                    onClick={(e) => {
                                      e.stopPropagation();
                                      handleDeleteEntry(slot.id);
                                    }}
                                    className="absolute top-1.5 right-1.5 text-red-650 hover:text-red-700 p-0.5 bg-red-50 hover:bg-red-100 rounded opacity-0 group-hover:opacity-100 transition-opacity"
                                  >
                                    <Trash2 size={10} />
                                  </button>
                                </div>
                              ) : (
                                <div className="text-[10px] text-slate-400 italic mt-1">Free / Study Slot</div>
                              )}
                            </div>
                          );
                        })}

                        {dayPeriods.length === 0 && (
                          <p className="text-[10px] text-slate-400 italic text-center py-4">No structured periods.</p>
                        )}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      )}

      {subTab === 'periods' && (
        <div className="grid grid-cols-1 xl:grid-cols-3 gap-6 animate-fade-in">
          {/* Create period structure form */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h3 className="text-xs font-black uppercase text-slate-700">Define Daily Period Blocks</h3>
              <p className="text-xs text-slate-400 font-medium mt-1">Construct daily time schedules, assemblies, lunches, and closing blocks.</p>
            </div>

            <form onSubmit={handleAddPeriod} className="space-y-4">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Target Day</label>
                <select
                  value={newPeriod.day}
                  onChange={e => setNewPeriod({ ...newPeriod, day: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  {daysOfWeek.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Block Sequence #</label>
                  <input
                    type="number"
                    min={1}
                    required
                    value={newPeriod.period_number}
                    onChange={e => setNewPeriod({ ...newPeriod, period_number: parseInt(e.target.value) })}
                    className="w-full border border-slate-200 p-2 rounded text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Block Type</label>
                  <select
                    value={newPeriod.period_type}
                    onChange={e => setNewPeriod({ ...newPeriod, period_type: e.target.value as any })}
                    className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                  >
                    <option value="period">Academic Lecture</option>
                    <option value="assembly">Morning Assembly</option>
                    <option value="break">Short Break</option>
                    <option value="lunch">Lunch Break</option>
                    <option value="closing">Closing/Dismissal</option>
                  </select>
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Time Schedule Interval</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 08:10 - 08:50"
                  value={newPeriod.period_time}
                  onChange={e => setNewPeriod({ ...newPeriod, period_time: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Custom Label (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Jumu'ah Break, Short Recess"
                  value={newPeriod.custom_label}
                  onChange={e => setNewPeriod({ ...newPeriod, custom_label: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold uppercase transition-all shadow-sm"
              >
                Add Block Config
              </button>
            </form>
          </div>

          {/* Structured list view */}
          <div className="col-span-2 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-700">Structured Period Blocks Setup</h3>
            
            <div className="space-y-4 max-h-[500px] overflow-y-auto pr-1">
              {daysOfWeek.map(day => {
                const dayP = periods.filter(p => p.day === day).sort((a,b) => a.period_number - b.period_number);
                return (
                  <div key={day} className="border border-slate-100 rounded-lg p-3 bg-slate-50/50">
                    <span className="text-xs font-black text-slate-700 uppercase block mb-2">{day}</span>
                    <div className="flex flex-wrap gap-2">
                      {dayP.map(p => (
                        <div key={p.id} className="bg-white border border-slate-200 rounded px-2.5 py-1.5 text-[10px] font-semibold flex items-center gap-2.5 shadow-xs">
                          <span className="font-black text-emerald-850">
                            {p.period_type === 'period' ? `#${p.period_number}` : p.period_type.toUpperCase()}
                          </span>
                          <span className="text-slate-500 font-mono">{p.period_time}</span>
                          {p.custom_label && <span className="bg-amber-100 text-amber-850 px-1 rounded text-[9px] uppercase">{p.custom_label}</span>}
                          
                          <button
                            type="button"
                            onClick={() => handleDeletePeriod(p.id)}
                            className="text-red-600 hover:text-red-700"
                          >
                            <Trash2 size={11} />
                          </button>
                        </div>
                      ))}
                      {dayP.length === 0 && <span className="text-[10px] text-slate-400 italic">No daily blocks declared.</span>}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}

      {subTab === 'upload' && (
        <div className="grid grid-cols-1 xl:grid-cols-2 gap-6 animate-fade-in">
          {/* Download spreadsheet and upload */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-5">
            <div>
              <h3 className="text-xs font-black uppercase text-slate-700">Bulk Spreadsheet Schedule Uploader</h3>
              <p className="text-xs text-slate-400 font-medium mt-1">Map multiple class timetables simultaneously using CSV/Excel imports.</p>
            </div>

            <div className="p-4 bg-indigo-50/30 border border-indigo-100 rounded-lg space-y-3">
              <span className="text-[11px] font-black uppercase text-indigo-900 block">How to bulk import:</span>
              <ol className="list-decimal list-inside text-xs text-slate-600 space-y-1 font-medium">
                <li>Download the official spreadsheet template configuration.</li>
                <li>Ensure subjects, classes, teacher staff codes exist.</li>
                <li>Fill mapping rows (Period columns reference Sequence configuration).</li>
                <li>Upload and run schema validation rules.</li>
              </ol>

              <button
                type="button"
                onClick={downloadTemplate}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-indigo-100 hover:bg-indigo-200 text-indigo-900 rounded text-[10px] font-bold uppercase transition-all"
              >
                <Download size={12} /> Download CSV Template
              </button>
            </div>

            {/* Uploader Input Box */}
            <div className="p-6 border border-dashed border-slate-200 bg-slate-50/50 rounded-xl text-center space-y-3">
              <FileSpreadsheet className="mx-auto text-slate-300" size={36} />
              <div className="space-y-1">
                <span className="block text-xs font-bold text-slate-700">Drag or browse spreadsheet files</span>
                <span className="block text-[10px] text-slate-400">Supports standard CSV file layouts (.csv)</span>
              </div>
              <input
                type="file"
                accept=".csv"
                id="timetable-csv-uploader"
                className="hidden"
                onChange={handleCsvUpload}
              />
              <label 
                htmlFor="timetable-csv-uploader" 
                className="inline-block px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white font-bold text-xs rounded uppercase tracking-wider cursor-pointer transition-colors shadow-sm"
              >
                Choose Local File
              </label>
            </div>
          </div>

          {/* Upload results */}
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <h3 className="text-xs font-black uppercase text-slate-700">Import Validation & Output Log</h3>
            
            {uploadResult ? (
              <div className="space-y-4 animate-fade-in text-xs">
                <div className={`p-4 rounded-lg flex items-center gap-3 ${
                  uploadResult.success ? 'bg-emerald-50 text-emerald-900 border border-emerald-100' : 'bg-rose-50 text-rose-900 border border-rose-100'
                }`}>
                  {uploadResult.success ? <Check size={20} className="text-emerald-700" /> : <AlertCircle size={20} className="text-rose-700" />}
                  <div>
                    <strong className="block font-extrabold uppercase text-[10px]">{uploadResult.success ? "Ready to Commit" : "Import Blocked / Schema Failure"}</strong>
                    <p className="mt-0.5">Processed {uploadResult.totalRows} data entries. Successfully mapped: {uploadResult.importedRows}.</p>
                  </div>
                </div>

                {uploadResult.errors.length > 0 && (
                  <div className="space-y-1.5 max-h-80 overflow-y-auto border border-red-100 p-3 rounded bg-red-50/20">
                    <span className="font-extrabold text-red-700 uppercase text-[9px]">Validation Warnings:</span>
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
                <p className="text-xs text-slate-400 italic">No spreadsheet uploaded yet.</p>
              </div>
            )}
          </div>
        </div>
      )}

      {/* SCHEDULE MANUALLY MODAL */}
      {showAddModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full animate-fade-in">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-black uppercase text-slate-800">Schedule Structured Slot</h3>
              <button onClick={() => setShowAddModal(false)} className="text-slate-400 hover:text-slate-600"><X size={16} /></button>
            </div>

            <form onSubmit={handleAddEntrySubmit} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Weekly Day</label>
                <select
                  value={selectedDay}
                  onChange={e => {
                    setSelectedDay(e.target.value);
                    setSelectedPeriodId('');
                  }}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  {daysOfWeek.map(d => <option key={d} value={d}>{d}</option>)}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Time Block Period</label>
                <select
                  required
                  value={selectedPeriodId}
                  onChange={e => setSelectedPeriodId(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  <option value="">-- Select Period --</option>
                  {periods
                    .filter(p => p.day === selectedDay && p.period_type === 'period')
                    .map(p => (
                      <option key={p.id} value={p.id}>Period #{p.period_number} ({p.period_time})</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Academic Course Subject</label>
                <select
                  required
                  value={selectedSubjectId}
                  onChange={e => setSelectedSubjectId(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  <option value="">-- Select Subject --</option>
                  {state.subjects
                    .filter(s => s.class_id === filterClassId)
                    .map(s => (
                      <option key={s.id} value={s.id}>{s.subject_code} - {s.subject_name}</option>
                    ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Instructor / Teacher (Optional)</label>
                <select
                  value={selectedTeacherId}
                  onChange={e => setSelectedTeacherId(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  <option value="">No teacher assigned</option>
                  {state.teachers.map(t => {
                    const u = state.users.find(user => user.id === t.user_id);
                    return <option key={t.user_id} value={t.user_id}>{u?.full_name}</option>;
                  })}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Assigned Classroom / Room (Optional)</label>
                <input
                  type="text"
                  placeholder="e.g. Science Lab, Room J1"
                  value={selectedRoom}
                  onChange={e => setSelectedRoom(e.target.value)}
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
                  className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold uppercase transition-all shadow-sm"
                >
                  Confirm slot
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
