import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian } from '../data/store';
import { Student } from '../types';
import { calculateStudentFinancials, StudentFeeSummary } from '../utils/finance';
import { Search, Filter, BookOpen, AlertTriangle, Printer, Award, X, FileText, CheckCircle } from 'lucide-react';

interface DebtorsViewProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (msg: string) => void;
}

export default function DebtorsView({ state, updateState, showToast }: DebtorsViewProps) {
  const [searchTerm, setSearchTerm] = useState('');
  const [classFilter, setClassFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | 'Paid' | 'Part Payment' | 'Unpaid'>('all');

  // Detailed Ledger Modal state
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);

  const activeSession = state.sessions.find(s => s.is_active);
  const currentTerm = activeSession?.current_term || 'First Term';
  const currentSessionYear = activeSession?.session_year || '2024/2025';

  // Calculate profiles for all students
  const studentProfiles = state.students.map(student => {
    return calculateStudentFinancials(student.id, state);
  });

  // Apply search & filters
  const filteredProfiles = studentProfiles.filter(profile => {
    const matchesSearch = profile.studentName.toLowerCase().includes(searchTerm.toLowerCase()) ||
      profile.admissionNumber.toLowerCase().includes(searchTerm.toLowerCase());

    const matchesClass = classFilter === '' || profile.classId === classFilter;
    const matchesStatus = statusFilter === 'all' || profile.overallStatus === statusFilter;

    return matchesSearch && matchesClass && matchesStatus;
  });

  // Calculate statistics
  const totalDebtors = studentProfiles.filter(p => p.totalOwing > 0).length;
  const totalAmountOwed = studentProfiles.reduce((sum, p) => sum + p.totalOwing, 0);
  const totalWaiversGranted = studentProfiles.reduce((sum, p) => sum + p.totalDiscount, 0);

  // Selected student's details
  const selectedProfile = selectedStudentId ? calculateStudentFinancials(selectedStudentId, state) : null;
  const studentObj = selectedStudentId ? state.students.find(s => s.id === selectedStudentId) : null;
  const activeScholarshipMappings = selectedStudentId
    ? (state.studentScholarships || []).filter(
        ss => ss.student_id === selectedStudentId && ss.status === 'active' && ss.term === currentTerm && ss.session_year === currentSessionYear
      )
    : [];

  const studentScholarshipsList = activeScholarshipMappings.map(ss => 
    (state.scholarships || []).find(s => s.id === ss.scholarship_id)
  ).filter(Boolean);

  const studentPaymentsList = selectedStudentId
    ? state.payments.filter(p => p.student_id === selectedStudentId)
    : [];

  return (
    <div className="space-y-6 text-left animate-fade-in">
      {/* Financial Summary Cards */}
      <div className="grid grid-cols-4 gap-6 text-center">
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[9px] uppercase font-black text-slate-400 block">Total Active Debtors</span>
          <span className="text-xl font-bold text-red-600 block mt-1">{totalDebtors} Students</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm col-span-2">
          <span className="text-[9px] uppercase font-black text-slate-400 block">Outstanding AR (Accounts Receivable)</span>
          <span className="text-xl font-bold text-red-600 block mt-1">{formatNaira(totalAmountOwed)}</span>
        </div>
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
          <span className="text-[9px] uppercase font-black text-slate-400 block">Total Scholarship Savings Granted</span>
          <span className="text-xl font-bold text-indigo-700 block mt-1">{formatNaira(totalWaiversGranted)}</span>
        </div>
      </div>

      {/* Main Table Card */}
      <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-sm">
        <div className="flex flex-wrap justify-between items-center gap-4 mb-6">
          <div>
            <h3 className="text-sm font-black uppercase text-slate-800">Students Financial Ledger Registry</h3>
            <p className="text-xs text-slate-400 font-medium">
              Comprehensive profiles for all students including original fees, scholarship discounts, payments, and unpaid balances.
            </p>
          </div>

          <div className="flex flex-wrap gap-2.5">
            {/* Search Input */}
            <div className="relative">
              <Search size={14} className="absolute left-3 top-3 text-slate-400" />
              <input
                type="text"
                placeholder="Search Student or ID..."
                value={searchTerm}
                onChange={e => setSearchTerm(e.target.value)}
                className="pl-9 pr-4 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold focus:outline-none focus:ring-1 focus:ring-emerald-700 w-48"
              />
            </div>

            {/* Class Filter */}
            <select
              value={classFilter}
              onChange={e => setClassFilter(e.target.value)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold bg-slate-50 focus:outline-none"
            >
              <option value="">All Classes</option>
              {state.classes.map(cls => (
                <option key={cls.id} value={cls.id}>{cls.class_name}</option>
              ))}
            </select>

            {/* Status Filter */}
            <select
              value={statusFilter}
              onChange={e => setStatusFilter(e.target.value as any)}
              className="px-3 py-1.5 border border-slate-200 rounded-lg text-xs font-semibold bg-slate-50 focus:outline-none"
            >
              <option value="all">All Statuses</option>
              <option value="Paid">Fully Paid</option>
              <option value="Part Payment">Part Payment</option>
              <option value="Unpaid">Unpaid</option>
            </select>
          </div>
        </div>

        {/* Profiles Table */}
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                <th className="p-3">Student / Reg No</th>
                <th className="p-3">Class</th>
                <th className="p-3 text-right">Original Term Fees</th>
                <th className="p-3 text-right">Scholarship Waiver</th>
                <th className="p-3 text-right">Net Billable</th>
                <th className="p-3 text-right">Amount Paid</th>
                <th className="p-3 text-right">Unpaid Balance</th>
                <th className="p-3 text-center">Status</th>
                <th className="p-3 text-right">Action</th>
              </tr>
            </thead>
            <tbody>
              {filteredProfiles.map(profile => (
                <tr key={profile.studentId} className="border-b border-slate-100 hover:bg-slate-50 font-semibold text-slate-700">
                  <td className="p-3">
                    <p className="text-slate-900 font-black leading-tight">{profile.studentName}</p>
                    <span className="text-[10px] text-slate-400 font-bold">{profile.admissionNumber}</span>
                  </td>
                  <td className="p-3 text-slate-600">{profile.className}</td>
                  <td className="p-3 text-right text-slate-500 font-mono">{formatNaira(profile.totalOriginal)}</td>
                  <td className="p-3 text-right text-indigo-700 font-mono">
                    {profile.totalDiscount > 0 ? `-${formatNaira(profile.totalDiscount)}` : '—'}
                  </td>
                  <td className="p-3 text-right text-slate-800 font-mono font-bold">{formatNaira(profile.totalNet)}</td>
                  <td className="p-3 text-right text-emerald-800 font-mono">{formatNaira(profile.totalPaid)}</td>
                  <td className={`p-3 text-right font-mono font-bold ${profile.totalOwing > 0 ? 'text-red-650' : 'text-slate-400'}`}>
                    {formatNaira(profile.totalOwing)}
                  </td>
                  <td className="p-3 text-center">
                    <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase inline-block border ${
                      profile.overallStatus === 'Paid'
                        ? 'bg-emerald-50 border-emerald-200 text-emerald-800'
                        : profile.overallStatus === 'Part Payment'
                        ? 'bg-amber-50 border-amber-200 text-amber-800'
                        : 'bg-red-50 border-red-200 text-red-750'
                    }`}>
                      {profile.overallStatus}
                    </span>
                  </td>
                  <td className="p-3 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedStudentId(profile.studentId)}
                      className="px-2.5 py-1 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 rounded text-[10px] font-black uppercase transition-all"
                    >
                      Ledger Profile
                    </button>
                  </td>
                </tr>
              ))}

              {filteredProfiles.length === 0 && (
                <tr>
                  <td colSpan={9} className="p-8 text-center text-slate-400 italic font-medium">
                    No student financial records match your search filters.
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* DETAILED LEDGER MODAL */}
      {selectedStudentId && selectedProfile && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-3xl w-full max-h-[90vh] overflow-y-auto">
            <div className="flex justify-between items-start border-b border-slate-100 pb-4 mb-4">
              <div className="flex items-center gap-3">
                <div className="h-12 w-12 bg-indigo-50 rounded-xl flex items-center justify-center text-indigo-950 font-black text-base border border-indigo-100">
                  {selectedProfile.studentName.split(' ').map(n => n[0]).join('')}
                </div>
                <div>
                  <h3 className="text-sm font-black text-slate-900 leading-tight">{selectedProfile.studentName}</h3>
                  <p className="text-[11px] text-slate-400 font-bold">
                    Reg No: {selectedProfile.admissionNumber} • Class: {selectedProfile.className}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedStudentId(null)}
                className="text-slate-400 hover:text-slate-600 p-1"
              >
                <X size={18} />
              </button>
            </div>

            {/* Scholarships & Waivers Enrolled */}
            {studentScholarshipsList.length > 0 && (
              <div className="mb-6 bg-indigo-50/50 border border-indigo-100 rounded-xl p-4">
                <h4 className="text-[10px] font-black uppercase text-indigo-950 mb-2 flex items-center gap-1">
                  <Award size={13} />
                  <span>Active Scholarship Waivers Enrolled ({currentTerm})</span>
                </h4>
                <div className="grid grid-cols-2 gap-3">
                  {studentScholarshipsList.map((sch, i) => (
                    <div key={i} className="bg-white p-2.5 rounded border border-indigo-100">
                      <p className="text-xs font-black text-indigo-950">{sch?.name}</p>
                      <p className="text-[10px] text-slate-400 font-semibold">{sch?.description || 'No description'}</p>
                      <span className="inline-block mt-1.5 text-[9px] font-black uppercase text-indigo-850 bg-indigo-50 px-1.5 py-0.2 rounded">
                        {sch?.discount_percentage}% OFF • {sch?.fee_category}
                      </span>
                    </div>
                  ))}
                </div>
              </div>
            )}

            {/* Itemized Term Bills Table */}
            <div className="mb-6">
              <h4 className="text-[10px] font-black uppercase text-slate-500 mb-2.5 flex items-center gap-1">
                <FileText size={13} />
                <span>Itemized Tuition & Fees Breakdown ({currentTerm})</span>
              </h4>
              <table className="w-full text-left text-xs border-collapse">
                <thead>
                  <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                    <th className="p-2.5">Fee Category</th>
                    <th className="p-2.5 text-right">Original Amt</th>
                    <th className="p-2.5 text-center">Scholarship Discount</th>
                    <th className="p-2.5 text-right">Net Payable</th>
                    <th className="p-2.5 text-right">Amount Paid</th>
                    <th className="p-2.5 text-right">Outstanding Owed</th>
                    <th className="p-2.5 text-center">Status</th>
                  </tr>
                </thead>
                <tbody>
                  {selectedProfile.summaries.map((summary, idx) => (
                    <tr key={idx} className="border-b border-slate-100 font-semibold text-slate-700">
                      <td className="p-2.5 font-bold text-slate-900">{summary.feeName}</td>
                      <td className="p-2.5 text-right font-mono text-slate-500">{formatNaira(summary.originalAmount)}</td>
                      <td className="p-2.5 text-center text-indigo-700 font-semibold text-[11px]">
                        {summary.discountPercentage > 0 ? (
                          <span className="bg-indigo-50 px-2 py-0.5 rounded">
                            {summary.discountPercentage}% off (-{formatNaira(summary.discountAmount)})
                          </span>
                        ) : (
                          '—'
                        )}
                      </td>
                      <td className="p-2.5 text-right font-mono font-bold text-slate-800">{formatNaira(summary.netAmount)}</td>
                      <td className="p-2.5 text-right font-mono text-emerald-800">{formatNaira(summary.amountPaid)}</td>
                      <td className={`p-2.5 text-right font-mono font-bold ${summary.balanceOwing > 0 ? 'text-red-650' : 'text-slate-400'}`}>
                        {formatNaira(summary.balanceOwing)}
                      </td>
                      <td className="p-2.5 text-center">
                        <span className={`px-1.5 py-0.2 rounded text-[8px] font-black uppercase ${
                          summary.status === 'Paid'
                            ? 'bg-emerald-50 text-emerald-800 border border-emerald-100'
                            : summary.status === 'Part Payment'
                            ? 'bg-amber-50 text-amber-800 border border-amber-100'
                            : 'bg-red-50 text-red-750 border border-red-100'
                        }`}>
                          {summary.status}
                        </span>
                      </td>
                    </tr>
                  ))}
                  <tr className="bg-slate-50 font-black text-slate-900 border-t border-slate-200">
                    <td className="p-2.5">Total Financial Profile</td>
                    <td className="p-2.5 text-right font-mono text-slate-500">{formatNaira(selectedProfile.totalOriginal)}</td>
                    <td className="p-2.5 text-center text-indigo-850 font-mono">-{formatNaira(selectedProfile.totalDiscount)}</td>
                    <td className="p-2.5 text-right font-mono text-slate-900">{formatNaira(selectedProfile.totalNet)}</td>
                    <td className="p-2.5 text-right font-mono text-emerald-800">{formatNaira(selectedProfile.totalPaid)}</td>
                    <td className="p-2.5 text-right font-mono text-red-650">{formatNaira(selectedProfile.totalOwing)}</td>
                    <td className="p-2.5 text-center">
                      <span className={`px-2 py-0.5 rounded text-[8px] font-black uppercase ${
                        selectedProfile.overallStatus === 'Paid'
                          ? 'bg-emerald-50 text-emerald-800 border border-emerald-200'
                          : selectedProfile.overallStatus === 'Part Payment'
                          ? 'bg-amber-50 text-amber-800 border border-amber-200'
                          : 'bg-red-50 text-red-750 border border-red-200'
                      }`}>
                        {selectedProfile.overallStatus}
                      </span>
                    </td>
                  </tr>
                </tbody>
              </table>
            </div>

            {/* Student's Payment Ledger */}
            <div>
              <h4 className="text-[10px] font-black uppercase text-slate-500 mb-2.5 flex items-center gap-1">
                <CheckCircle size={13} className="text-emerald-700" />
                <span>Student Receipt Log</span>
              </h4>
              <div className="overflow-x-auto max-h-48">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                      <th className="p-2">Receipt No</th>
                      <th className="p-2">Date</th>
                      <th className="p-2">Payment Method</th>
                      <th className="p-2 text-right">Amount Paid</th>
                    </tr>
                  </thead>
                  <tbody>
                    {studentPaymentsList.map((pmt, i) => (
                      <tr key={i} className="border-b border-slate-100 text-slate-700 font-semibold">
                        <td className="p-2 font-mono text-slate-900 font-bold">{pmt.receipt_number}</td>
                        <td className="p-2 text-slate-500">{formatDateNigerian(pmt.payment_date)}</td>
                        <td className="p-2 uppercase text-[10px] text-slate-600">{pmt.payment_method.replace('_', ' ')}</td>
                        <td className="p-2 text-right text-emerald-800 font-mono font-bold">{formatNaira(pmt.amount_paid)}</td>
                      </tr>
                    ))}
                    {studentPaymentsList.length === 0 && (
                      <tr>
                        <td colSpan={4} className="p-4 text-center text-slate-400 italic">
                          No cash transactions on file for this student.
                        </td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            <div className="flex justify-end gap-2 pt-6 mt-6 border-t border-slate-100">
              <button
                type="button"
                onClick={() => setSelectedStudentId(null)}
                className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded-lg text-xs font-bold"
              >
                Close Profile
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
