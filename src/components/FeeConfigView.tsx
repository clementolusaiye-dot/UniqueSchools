import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian } from '../data/store';
import { FinanceFee } from '../types';
import { Plus, Trash2, Calendar, Layers, ShieldCheck } from 'lucide-react';

interface FeeConfigViewProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (msg: string) => void;
}

export default function FeeConfigView({ state, updateState, showToast }: FeeConfigViewProps) {
  const [feeForm, setFeeForm] = useState({
    fee_name: '',
    amount: 0,
    due_date: '',
    assignment_mode: 'all' as 'all' | 'individual',
    selected_classes: [] as string[]
  });

  const activeSession = state.sessions.find(s => s.is_active);
  const currentTerm = activeSession?.current_term || 'First Term';
  const currentSessionYear = activeSession?.session_year || '2024/2025';

  // Toggle class selection for individual mode
  const handleToggleClass = (classId: string) => {
    if (feeForm.selected_classes.includes(classId)) {
      setFeeForm({
        ...feeForm,
        selected_classes: feeForm.selected_classes.filter(id => id !== classId)
      });
    } else {
      setFeeForm({
        ...feeForm,
        selected_classes: [...feeForm.selected_classes, classId]
      });
    }
  };

  const handleSaveFeeConfig = (e: React.FormEvent) => {
    e.preventDefault();
    if (!feeForm.fee_name || feeForm.amount <= 0 || !feeForm.due_date) {
      alert("Please fill in all required fields and specify an amount greater than 0.");
      return;
    }

    // Determine targets
    let targetClassIds: string[] = [];
    if (feeForm.assignment_mode === 'all') {
      targetClassIds = state.classes.map(c => c.id);
    } else {
      targetClassIds = feeForm.selected_classes;
      if (targetClassIds.length === 0) {
        alert("Please select at least one classroom for individual assignment.");
        return;
      }
    }

    const newFees: FinanceFee[] = targetClassIds.map(classId => ({
      id: `fee_${Date.now()}_${classId}_${Math.random().toString(36).substr(2, 5)}`,
      fee_name: feeForm.fee_name,
      amount: feeForm.amount,
      class_id: classId,
      term: currentTerm,
      session_year: currentSessionYear,
      due_date: feeForm.due_date,
      description: `Auto-assigned to class.`,
      created_at: new Date().toISOString()
    }));

    updateState({
      ...state,
      fees: [...state.fees, ...newFees]
    });

    showToast(`Fee item "${feeForm.fee_name}" assigned to ${targetClassIds.length} classes successfully!`);
    setFeeForm({
      fee_name: '',
      amount: 0,
      due_date: '',
      assignment_mode: 'all',
      selected_classes: []
    });
  };

  const handleDeleteFee = (feeId: string) => {
    if (window.confirm("Are you sure you want to remove this fee schedule? Any payments associated with it won't be deleted but will lose reference.")) {
      const updated = state.fees.filter(f => f.id !== feeId);
      updateState({ ...state, fees: updated });
      showToast("Fee schedule removed.");
    }
  };

  // Group fees for easier display or show them listed
  const termFees = state.fees.filter(f => f.term === currentTerm && f.session_year === currentSessionYear);

  return (
    <div className="grid grid-cols-12 gap-6 text-left animate-fade-in">
      {/* Left Column - Define Fee & Assign Form */}
      <div className="col-span-5 bg-white p-6 rounded-xl border border-slate-200 shadow-sm h-fit">
        <h3 className="text-sm font-black uppercase text-slate-800 mb-2 flex items-center gap-1.5">
          <Layers size={16} className="text-emerald-700" />
          <span>Configure & Assign Fee</span>
        </h3>
        <p className="text-[11px] text-slate-400 font-medium mb-5">
          Define school fees (tuition, levy, bus) and mass-assign them to classes altogether or individually.
        </p>

        <form onSubmit={handleSaveFeeConfig} className="space-y-4">
          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Fee Label / Category</label>
            <select
              required
              value={feeForm.fee_name}
              onChange={e => setFeeForm({ ...feeForm, fee_name: e.target.value })}
              className="w-full border border-slate-200 p-2.5 rounded text-xs bg-slate-50 font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-700"
            >
              <option value="">Select Fee Type</option>
              {(state.settings.bursary_categories || []).map(cat => (
                <option key={cat} value={cat}>{cat}</option>
              ))}
              <option value="Tuition Fee">Tuition Fee</option>
              <option value="Development Levy">Development Levy</option>
              <option value="Exam Fee">Exam Fee</option>
              <option value="Bus / Transport Fee">Bus / Transport Fee</option>
            </select>
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Naira Amount (₦)</label>
            <input
              required
              type="number"
              min="1"
              placeholder="e.g. 25000"
              value={feeForm.amount || ''}
              onChange={e => setFeeForm({ ...feeForm, amount: Number(e.target.value) })}
              className="w-full border border-slate-200 p-2.5 rounded text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div>
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-1">Due Date</label>
            <input
              required
              type="date"
              value={feeForm.due_date}
              onChange={e => setFeeForm({ ...feeForm, due_date: e.target.value })}
              className="w-full border border-slate-200 p-2.5 rounded text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-700"
            />
          </div>

          <div className="border-t border-slate-100 pt-3">
            <label className="text-[10px] font-black text-slate-400 uppercase block mb-2">Class Assignment Method</label>
            <div className="grid grid-cols-2 gap-2 mb-3">
              <button
                type="button"
                onClick={() => setFeeForm({ ...feeForm, assignment_mode: 'all', selected_classes: [] })}
                className={`py-2 px-3 rounded text-xs font-black uppercase transition-all border ${
                  feeForm.assignment_mode === 'all'
                    ? 'bg-emerald-50 border-emerald-700 text-emerald-850'
                    : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                }`}
              >
                All Classes (Altogether)
              </button>
              <button
                type="button"
                onClick={() => setFeeForm({ ...feeForm, assignment_mode: 'individual', selected_classes: [] })}
                className={`py-2 px-3 rounded text-xs font-black uppercase transition-all border ${
                  feeForm.assignment_mode === 'individual'
                    ? 'bg-emerald-50 border-emerald-700 text-emerald-850'
                    : 'bg-white border-slate-200 text-slate-400 hover:text-slate-600'
                }`}
              >
                Select Classes (Individual)
              </button>
            </div>

            {feeForm.assignment_mode === 'individual' && (
              <div className="bg-slate-50 p-3 rounded border border-slate-100 max-h-48 overflow-y-auto space-y-1.5">
                <p className="text-[9px] font-black uppercase text-slate-400 mb-1">Check target classrooms:</p>
                {state.classes.map(cls => (
                  <label key={cls.id} className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer hover:bg-slate-100 p-1 rounded transition-colors">
                    <input
                      type="checkbox"
                      checked={feeForm.selected_classes.includes(cls.id)}
                      onChange={() => handleToggleClass(cls.id)}
                      className="rounded border-slate-300 text-emerald-700 focus:ring-emerald-700"
                    />
                    <span>{cls.class_name} ({cls.section})</span>
                  </label>
                ))}
              </div>
            )}
          </div>

          <button
            type="submit"
            className="w-full flex items-center justify-center gap-1.5 py-2.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded-lg text-xs font-black uppercase transition-all shadow-md"
          >
            <Plus size={14} />
            <span>Apply Fee Schedules</span>
          </button>
        </form>
      </div>

      {/* Right Column - Directory of Assigned Fee Schedules */}
      <div className="col-span-7 bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex justify-between items-center mb-4">
          <div>
            <h3 className="text-sm font-black uppercase text-slate-800 flex items-center gap-1.5">
              <Calendar size={16} className="text-emerald-700" />
              <span>Assigned Fee Directory</span>
            </h3>
            <p className="text-[11px] text-slate-400 font-medium">
              List of fee schedule items configured for the {currentTerm} ({currentSessionYear}).
            </p>
          </div>
          <span className="text-[10px] bg-slate-100 font-bold px-2.5 py-1 rounded-full text-slate-500">
            {termFees.length} Fee Entries
          </span>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                <th className="p-3">Fee Item</th>
                <th className="p-3">Classroom</th>
                <th className="p-3 text-right">Amount</th>
                <th className="p-3 text-center">Due Date</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {termFees.map(fee => {
                const cls = state.classes.find(c => c.id === fee.class_id);
                return (
                  <tr key={fee.id} className="border-b border-slate-100 hover:bg-slate-50 font-semibold text-slate-700">
                    <td className="p-3 text-slate-900 font-black">{fee.fee_name}</td>
                    <td className="p-3">
                      {cls ? (
                        <span className="bg-indigo-50 text-indigo-900 px-2 py-0.5 rounded text-[10px]">
                          {cls.class_name}
                        </span>
                      ) : (
                        <span className="bg-amber-50 text-amber-900 px-2 py-0.5 rounded text-[10px]">
                          All Classes
                        </span>
                      )}
                    </td>
                    <td className="p-3 text-right text-emerald-800 font-mono">{formatNaira(fee.amount)}</td>
                    <td className="p-3 text-center text-slate-500 font-medium">{formatDateNigerian(fee.due_date)}</td>
                    <td className="p-3 text-right">
                      <button
                        onClick={() => handleDeleteFee(fee.id)}
                        className="text-red-600 hover:text-red-800 p-1"
                        title="Delete Fee Schedule"
                      >
                        <Trash2 size={14} />
                      </button>
                    </td>
                  </tr>
                );
              })}

              {termFees.length === 0 && (
                <tr>
                  <td colSpan={5} className="p-8 text-center text-slate-400 italic font-medium">
                    No fee schedules configured for the current term yet.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
