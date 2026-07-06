import React, { useState } from 'react';
import { AppState, formatNaira } from '../data/store';
import { Scholarship, StudentScholarship } from '../types';
import { calculateStudentFinancials } from '../utils/finance';
import { Award, Plus, Trash2, Users, Sparkles, Check, X } from 'lucide-react';

interface ScholarshipsViewProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (msg: string) => void;
}

export default function ScholarshipsView({ state, updateState, showToast }: ScholarshipsViewProps) {
  const [activeTab, setActiveTab] = useState<'schemes' | 'assignments'>('assignments');

  // Scheme form state
  const [schemeForm, setSchemeForm] = useState({
    name: '',
    fee_category: 'Tuition Fee',
    discount_percentage: 50,
    description: ''
  });

  // Assignment form state
  const [assignForm, setAssignForm] = useState({
    student_id: '',
    scholarship_id: '',
    status: 'active' as 'active' | 'inactive'
  });

  const activeSession = state.sessions.find(s => s.is_active);
  const currentTerm = activeSession?.current_term || 'First Term';
  const currentSessionYear = activeSession?.session_year || '2024/2025';

  // Available fee categories
  const feeCategories = ['All', ...(state.settings.bursary_categories || [])];

  const handleSaveScheme = (e: React.FormEvent) => {
    e.preventDefault();
    if (!schemeForm.name || schemeForm.discount_percentage < 0 || schemeForm.discount_percentage > 100) {
      alert("Please provide a valid scholarship name and discount percentage (0 to 100).");
      return;
    }

    const newScheme: Scholarship = {
      id: `sch_scheme_${Date.now()}`,
      name: schemeForm.name,
      fee_category: schemeForm.fee_category,
      discount_percentage: schemeForm.discount_percentage,
      description: schemeForm.description,
      created_at: new Date().toISOString()
    };

    updateState({
      ...state,
      scholarships: [...(state.scholarships || []), newScheme]
    });

    showToast(`Scholarship scheme "${schemeForm.name}" created successfully!`);
    setSchemeForm({ name: '', fee_category: 'Tuition Fee', discount_percentage: 50, description: '' });
  };

  const handleDeleteScheme = (schemeId: string) => {
    if (window.confirm("Are you sure you want to delete this scholarship scheme? Active student benefits under this scheme will be affected.")) {
      const updatedSchemes = (state.scholarships || []).filter(s => s.id !== schemeId);
      const updatedAssigns = (state.studentScholarships || []).filter(a => a.scholarship_id !== schemeId);
      updateState({
        ...state,
        scholarships: updatedSchemes,
        studentScholarships: updatedAssigns
      });
      showToast("Scholarship scheme deleted.");
    }
  };

  const handleSaveAssignment = (e: React.FormEvent) => {
    e.preventDefault();
    if (!assignForm.student_id || !assignForm.scholarship_id) {
      alert("Please select both a student and a scholarship scheme.");
      return;
    }

    // Check if duplicate active assignment exists for this term
    const exists = (state.studentScholarships || []).some(
      a => a.student_id === assignForm.student_id &&
           a.scholarship_id === assignForm.scholarship_id &&
           a.term === currentTerm &&
           a.session_year === currentSessionYear
    );

    if (exists) {
      alert("This student is already assigned to this scholarship scheme for the current term.");
      return;
    }

    const newAssignment: StudentScholarship = {
      id: `sch_assign_${Date.now()}`,
      student_id: assignForm.student_id,
      scholarship_id: assignForm.scholarship_id,
      term: currentTerm,
      session_year: currentSessionYear,
      status: assignForm.status,
      assigned_at: new Date().toISOString()
    };

    updateState({
      ...state,
      studentScholarships: [...(state.studentScholarships || []), newAssignment]
    });

    const stud = state.students.find(s => s.id === assignForm.student_id);
    const u = state.users.find(usr => usr.id === stud?.user_id);
    showToast(`Scholarship assigned to student ${u?.full_name || ''} for the current term!`);
    setAssignForm({ student_id: '', scholarship_id: '', status: 'active' });
  };

  const handleToggleAssignmentStatus = (assignId: string) => {
    const updated = (state.studentScholarships || []).map(a => 
      a.id === assignId ? { ...a, status: (a.status === 'active' ? 'inactive' : 'active') as 'active' | 'inactive' } : a
    );
    updateState({ ...state, studentScholarships: updated });
    showToast("Scholarship benefit status updated.");
  };

  const handleDeleteAssignment = (assignId: string) => {
    if (window.confirm("Are you sure you want to remove this student scholarship assignment?")) {
      const updated = (state.studentScholarships || []).filter(a => a.id !== assignId);
      updateState({ ...state, studentScholarships: updated });
      showToast("Student scholarship assignment removed.");
    }
  };

  // Prepopulate seed data schemes if empty to make the experience immediately rich!
  React.useEffect(() => {
    if (!state.scholarships || state.scholarships.length === 0) {
      const seedSchemes: Scholarship[] = [
        { id: 'sch_seed_1', name: 'Federal Govt Tuition Waiver', fee_category: 'Tuition Fee', discount_percentage: 100, description: '100% discount on tuition for outstanding academic results.', created_at: new Date().toISOString() },
        { id: 'sch_seed_2', name: 'Principal Merit Discount', fee_category: 'Tuition Fee', discount_percentage: 50, description: '50% discount on tuition fees for stellar leadership profiles.', created_at: new Date().toISOString() },
        { id: 'sch_seed_3', name: 'Alumni Sports Scholarship', fee_category: 'All', discount_percentage: 25, description: '25% discount off all term fees for outstanding athletes.', created_at: new Date().toISOString() }
      ];
      
      // Assign the first few students to make it beneficial immediately
      const activeSess = state.sessions.find(s => s.is_active);
      const year = activeSess?.session_year || '2024/2025';
      const term = activeSess?.current_term || 'First Term';
      
      const seedAssignments: StudentScholarship[] = [];
      if (state.students.length >= 2) {
        seedAssignments.push({
          id: 'sch_assign_seed_1',
          student_id: state.students[0].id,
          scholarship_id: 'sch_seed_2',
          term,
          session_year: year,
          status: 'active',
          assigned_at: new Date().toISOString()
        });
        seedAssignments.push({
          id: 'sch_assign_seed_2',
          student_id: state.students[1].id,
          scholarship_id: 'sch_seed_3',
          term,
          session_year: year,
          status: 'active',
          assigned_at: new Date().toISOString()
        });
      }

      updateState({
        ...state,
        scholarships: seedSchemes,
        studentScholarships: seedAssignments
      });
    }
  }, []);

  const currentTermAssignments = (state.studentScholarships || []).filter(
    a => a.term === currentTerm && a.session_year === currentSessionYear
  );

  return (
    <div className="space-y-6 text-left animate-fade-in">
      <div className="flex justify-between items-center bg-white p-4 rounded-xl border border-slate-200 shadow-sm">
        <div>
          <h2 className="text-sm font-black uppercase text-slate-800 flex items-center gap-1.5">
            <Award size={18} className="text-emerald-700" />
            <span>Scholarship & Waiver Management</span>
          </h2>
          <p className="text-xs text-slate-400 font-medium">
            Define scholarship packages and attach them to specific students for automatic percentage-off term calculations.
          </p>
        </div>

        <div className="flex gap-2">
          <button
            onClick={() => setActiveTab('assignments')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${
              activeTab === 'assignments' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            Student Beneficiaries ({currentTermAssignments.length})
          </button>
          <button
            onClick={() => setActiveTab('schemes')}
            className={`px-3 py-1.5 rounded-lg text-xs font-black uppercase transition-all ${
              activeTab === 'schemes' ? 'bg-emerald-800 text-white shadow' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
            }`}
          >
            Scholarship Schemes ({(state.scholarships || []).length})
          </button>
        </div>
      </div>

      {activeTab === 'schemes' && (
        <div className="grid grid-cols-12 gap-6">
          {/* Create Scheme Form */}
          <div className="col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            <h3 className="text-xs font-black uppercase text-slate-800 mb-4 flex items-center gap-1.5">
              <Plus size={14} className="text-emerald-700" />
              <span>Define Scholarship Scheme</span>
            </h3>

            <form onSubmit={handleSaveScheme} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Scholarship Name</label>
                <input
                  required
                  type="text"
                  placeholder="e.g. Gov. Adeleke Tuition Waiver"
                  value={schemeForm.name}
                  onChange={e => setSchemeForm({ ...schemeForm, name: e.target.value })}
                  className="w-full border border-slate-200 p-2.5 rounded text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-700"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Affected Fee category</label>
                  <select
                    value={schemeForm.fee_category}
                    onChange={e => setSchemeForm({ ...schemeForm, fee_category: e.target.value })}
                    className="w-full border border-slate-200 p-2.5 rounded text-xs bg-slate-50 font-semibold focus:outline-none"
                  >
                    {feeCategories.map(cat => (
                      <option key={cat} value={cat}>{cat}</option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Percentage Taken Off (%)</label>
                  <input
                    required
                    type="number"
                    min="1"
                    max="100"
                    placeholder="e.g. 50"
                    value={schemeForm.discount_percentage}
                    onChange={e => setSchemeForm({ ...schemeForm, discount_percentage: Number(e.target.value) })}
                    className="w-full border border-slate-200 p-2.5 rounded text-xs font-semibold focus:outline-none"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Short Description</label>
                <textarea
                  placeholder="Summarize rules or terms of this waiver scheme..."
                  rows={3}
                  value={schemeForm.description}
                  onChange={e => setSchemeForm({ ...schemeForm, description: e.target.value })}
                  className="w-full border border-slate-200 p-2.5 rounded text-xs font-medium focus:outline-none"
                />
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg text-xs font-black uppercase transition-all shadow-md"
              >
                Create Waiver Scheme
              </button>
            </form>
          </div>

          {/* Scheme List */}
          <div className="col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-xs font-black uppercase text-slate-800 mb-4">Active Scholarship Schemes</h3>

            <div className="space-y-3 max-h-96 overflow-y-auto">
              {(state.scholarships || []).map(scheme => (
                <div key={scheme.id} className="p-4 rounded-xl border border-slate-100 hover:border-slate-200 bg-slate-50/50 flex justify-between items-start transition-all">
                  <div>
                    <span className="bg-emerald-50 text-emerald-850 font-black text-[9px] px-2 py-0.5 rounded-full uppercase">
                      {scheme.discount_percentage}% OFF • {scheme.fee_category}
                    </span>
                    <h4 className="text-xs font-black text-slate-800 mt-1.5">{scheme.name}</h4>
                    <p className="text-[11px] text-slate-400 mt-1 font-semibold">{scheme.description || 'No description provided.'}</p>
                  </div>
                  <button
                    onClick={() => handleDeleteScheme(scheme.id)}
                    className="p-1.5 text-red-600 hover:bg-red-50 rounded transition-all"
                  >
                    <Trash2 size={14} />
                  </button>
                </div>
              ))}

              {(state.scholarships || []).length === 0 && (
                <div className="text-center py-10 text-slate-400 italic font-medium">
                  No scholarship waiver packages defined yet.
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {activeTab === 'assignments' && (
        <div className="grid grid-cols-12 gap-6">
          {/* Assign Beneficiary Form */}
          <div className="col-span-4 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
            <h3 className="text-xs font-black uppercase text-slate-800 mb-4 flex items-center gap-1.5">
              <Users size={14} className="text-emerald-700" />
              <span>Assign Waiver to Student</span>
            </h3>

            <form onSubmit={handleSaveAssignment} className="space-y-4">
              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Select Student</label>
                <select
                  required
                  value={assignForm.student_id}
                  onChange={e => setAssignForm({ ...assignForm, student_id: e.target.value })}
                  className="w-full border border-slate-200 p-2.5 rounded text-xs bg-slate-50 font-semibold focus:outline-none"
                >
                  <option value="">Choose Student Beneficiary</option>
                  {state.students.map(s => {
                    const u = state.users.find(usr => usr.id === s.user_id);
                    const cls = state.classes.find(c => c.id === s.class_id);
                    return (
                      <option key={s.id} value={s.id}>
                        {u?.full_name} ({s.admission_number} - {cls?.class_name || 'No Class'})
                      </option>
                    );
                  })}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Scholarship Package</label>
                <select
                  required
                  value={assignForm.scholarship_id}
                  onChange={e => setAssignForm({ ...assignForm, scholarship_id: e.target.value })}
                  className="w-full border border-slate-200 p-2.5 rounded text-xs bg-slate-50 font-semibold focus:outline-none"
                >
                  <option value="">Select Scholarship Scheme</option>
                  {(state.scholarships || []).map(sch => (
                    <option key={sch.id} value={sch.id}>
                      {sch.name} ({sch.discount_percentage}% off {sch.fee_category})
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Initial Status</label>
                <div className="flex gap-4">
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={assignForm.status === 'active'}
                      onChange={() => setAssignForm({ ...assignForm, status: 'active' })}
                      className="text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Active Benefit</span>
                  </label>
                  <label className="flex items-center gap-1.5 text-xs font-semibold text-slate-700 cursor-pointer">
                    <input
                      type="radio"
                      checked={assignForm.status === 'inactive'}
                      onChange={() => setAssignForm({ ...assignForm, status: 'inactive' })}
                      className="text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>Suspended</span>
                  </label>
                </div>
              </div>

              <div className="bg-emerald-50/50 p-3 rounded-lg border border-emerald-100 text-[11px] text-emerald-850 font-semibold space-y-1">
                <span className="uppercase font-black block">Auto-Calculation active:</span>
                <p>Upon submission, the discount will be applied automatically, and remaining due amounts adjusted.</p>
              </div>

              <button
                type="submit"
                className="w-full py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg text-xs font-black uppercase transition-all shadow-md"
              >
                Enroll Beneficiary
              </button>
            </form>
          </div>

          {/* Beneficiaries List */}
          <div className="col-span-8 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
            <h3 className="text-xs font-black uppercase text-slate-800 mb-4">
              Current Term Enrolled Beneficiaries ({currentTermAssignments.length})
            </h3>

            <div className="overflow-x-auto">
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                    <th className="p-3">Student Name</th>
                    <th className="p-3">Class</th>
                    <th className="p-3">Waiver Scheme</th>
                    <th className="p-3 text-right">Saved Discount</th>
                    <th className="p-3 text-center">Remaining Owing</th>
                    <th className="p-3 text-center">Status</th>
                    <th className="p-3 text-right">Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {currentTermAssignments.map(assign => {
                    const student = state.students.find(s => s.id === assign.student_id);
                    const user = state.users.find(u => u.id === student?.user_id);
                    const cls = state.classes.find(c => c.id === student?.class_id);
                    const scheme = (state.scholarships || []).find(s => s.id === assign.scholarship_id);

                    // Compute saved waiver and remaining using our finance utility!
                    const fin = student ? calculateStudentFinancials(student.id, state) : null;

                    return (
                      <tr key={assign.id} className="border-b border-slate-100 hover:bg-slate-50 font-semibold text-slate-700">
                        <td className="p-3">
                          <p className="text-slate-900 font-black leading-tight">{user?.full_name}</p>
                          <span className="text-[10px] text-slate-400 font-bold">{student?.admission_number}</span>
                        </td>
                        <td className="p-3 text-slate-600">{cls?.class_name || 'No Class'}</td>
                        <td className="p-3">
                          <p className="text-slate-800 text-[11px] font-black">{scheme?.name || 'Unknown Scheme'}</p>
                          <span className="text-[9px] text-emerald-800 font-extrabold bg-emerald-50 px-1.5 py-0.2 rounded uppercase">
                            {scheme?.discount_percentage}% Off {scheme?.fee_category}
                          </span>
                        </td>
                        <td className="p-3 text-right text-indigo-700 font-mono font-bold">
                          {fin ? formatNaira(fin.totalDiscount) : '₦0.00'}
                        </td>
                        <td className="p-3 text-center text-red-600 font-mono font-bold">
                          {fin ? formatNaira(fin.totalOwing) : '₦0.00'}
                        </td>
                        <td className="p-3 text-center">
                          <button
                            type="button"
                            onClick={() => handleToggleAssignmentStatus(assign.id)}
                            className={`px-2 py-0.5 rounded-full text-[9px] font-black uppercase transition-all flex items-center gap-0.5 mx-auto border ${
                              assign.status === 'active'
                                ? 'bg-emerald-50 border-emerald-200 text-emerald-850'
                                : 'bg-red-50 border-red-200 text-red-650'
                            }`}
                          >
                            {assign.status === 'active' ? (
                              <>
                                <Check size={10} />
                                <span>Active</span>
                              </>
                            ) : (
                              <>
                                <X size={10} />
                                <span>Suspended</span>
                              </>
                            )}
                          </button>
                        </td>
                        <td className="p-3 text-right">
                          <button
                            onClick={() => handleDeleteAssignment(assign.id)}
                            className="text-red-500 hover:text-red-700 p-1"
                            title="Remove Waiver Assignment"
                          >
                            <Trash2 size={13} />
                          </button>
                        </td>
                      </tr>
                    );
                  })}

                  {currentTermAssignments.length === 0 && (
                    <tr>
                      <td colSpan={7} className="p-8 text-center text-slate-400 italic font-medium">
                        No student is assigned a scholarship for the current term.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
