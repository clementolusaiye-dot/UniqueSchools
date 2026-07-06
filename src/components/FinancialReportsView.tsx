import React from 'react';
import { AppState } from '../data/store';
import { Printer, Download, DollarSign, ArrowUpRight, ArrowDownRight, TrendingUp, Users } from 'lucide-react';

interface FinancialReportsViewProps {
  state: AppState;
  showToast: (msg: string) => void;
}

export default function FinancialReportsView({ state, showToast }: FinancialReportsViewProps) {
  // Calculations
  const totalRevenue = state.payments.reduce((sum, p) => sum + p.amount_paid, 0);
  const totalExpenses = state.expenses.reduce((sum, e) => sum + e.amount, 0);
  const netBalance = totalRevenue - totalExpenses;

  // Class-wise breakdown
  const classBreakdown = state.classes.map(c => {
    // Fees for this class
    const classFees = state.fees.filter(f => !f.class_id || f.class_id === c.id);
    const studentsInClass = state.students.filter(s => s.class_id === c.id && s.status === 'active');
    
    let totalExpected = 0;
    let totalPaid = 0;

    studentsInClass.forEach(st => {
      classFees.forEach(fee => {
        totalExpected += fee.amount;
      });
      // Sum payments by this student
      const stPayments = state.payments.filter(p => p.student_id === st.id);
      totalPaid += stPayments.reduce((sum, p) => sum + p.amount_paid, 0);
    });

    const outstanding = Math.max(0, totalExpected - totalPaid);
    const complianceRate = totalExpected > 0 ? (totalPaid / totalExpected) * 100 : 100;

    return {
      class_name: c.class_name,
      expected: totalExpected,
      paid: totalPaid,
      outstanding,
      compliance: complianceRate
    };
  });

  const overallExpected = classBreakdown.reduce((sum, item) => sum + item.expected, 0);
  const overallPaid = classBreakdown.reduce((sum, item) => sum + item.paid, 0);
  const overallOutstanding = Math.max(0, overallExpected - overallPaid);
  const overallCompliance = overallExpected > 0 ? (overallPaid / overallExpected) * 100 : 100;

  const formatNaira = (amt: number) => {
    return '₦' + amt.toLocaleString('en-NG', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
  };

  const handlePrint = () => {
    showToast("Launching browser print system...");
    setTimeout(() => {
      window.print();
    }, 250);
  };

  return (
    <div className="space-y-6">
      {/* Print Style Injector */}
      <style dangerouslySetInnerHTML={{__html: `
        @media print {
          body * {
            visibility: hidden !important;
          }
          #printable-financial-report, #printable-financial-report * {
            visibility: visible !important;
          }
          #printable-financial-report {
            position: absolute !important;
            left: 0 !important;
            top: 0 !important;
            width: 100% !important;
            color: #000 !important;
            background: #fff !important;
            padding: 1.5cm !important;
          }
          .no-print {
            display: none !important;
          }
        }
      `}} />

      {/* Header and Download Buttons */}
      <div className="flex justify-between items-center bg-white p-5 rounded-xl border border-slate-200 shadow-sm text-left">
        <div>
          <h3 className="text-sm font-black uppercase text-slate-800 tracking-tight">Academic Financial Reporting Center</h3>
          <p className="text-xs text-slate-400 font-medium mt-1">Generate comprehensive trial balance sheets, tuition compliance tables, and cash flow reports for audits.</p>
        </div>
        <div className="flex gap-2">
          <button
            onClick={handlePrint}
            className="flex items-center gap-1.5 px-3 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-black uppercase tracking-wider transition-all shadow-sm cursor-pointer"
          >
            <Printer size={13} />
            <span>Print Report Sheet</span>
          </button>
          <button
            onClick={() => {
              showToast("Starting PDF compilation... Report cards and financial statements compiled into local client print queue.");
              window.print();
            }}
            className="flex items-center gap-1.5 px-3 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 border border-slate-200 rounded text-xs font-bold uppercase transition-all shadow-sm"
          >
            <Download size={13} />
            <span>Export PDF</span>
          </button>
        </div>
      </div>

      {/* REPORT SHEET SHEET (What gets printed) */}
      <div id="printable-financial-report" className="space-y-6 text-left">
        
        {/* Printable Header only visible during print/screen layout */}
        <div className="hidden print:block border-b-2 border-slate-900 pb-4 mb-4">
          <div className="flex justify-between items-center">
            <div>
              <h1 className="text-xl font-black uppercase text-slate-900 tracking-tight">{state.settings.school_name || 'FEDERAL COOPERATIVE COLLEGE'}</h1>
              <p className="text-xs font-bold text-slate-600 uppercase tracking-wide italic">{state.settings.school_motto || 'Excellence in Service and Devotion'}</p>
              <p className="text-[10px] text-slate-500 font-semibold mt-1">{state.settings.school_address || 'Lagos State, Nigeria'}</p>
            </div>
            <div className="text-right">
              <span className="text-[9px] font-black uppercase text-slate-400 block">Report Class</span>
              <span className="text-xs font-black uppercase text-emerald-900 bg-emerald-50 px-2 py-1 rounded">Annual Financial Statement</span>
              <span className="text-[10px] text-slate-500 block mt-1">Generated: {new Date().toLocaleDateString('en-NG')}</span>
            </div>
          </div>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-4 gap-4">
          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Gross Collections</span>
                <span className="text-lg font-black text-slate-800 block mt-1 font-mono">{formatNaira(totalRevenue)}</span>
              </div>
              <div className="bg-emerald-50 p-2 rounded-lg text-emerald-800">
                <ArrowUpRight size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold flex items-center gap-1">
              <TrendingUp size={12} className="text-emerald-600" />
              <span>Cash Flow Inflows recorded</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Gross Expenditures</span>
                <span className="text-lg font-black text-slate-800 block mt-1 font-mono">{formatNaira(totalExpenses)}</span>
              </div>
              <div className="bg-rose-50 p-2 rounded-lg text-rose-800">
                <ArrowDownRight size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold">
              <span>Operational costs registered</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Net Cash Reserve</span>
                <span className={`text-lg font-black block mt-1 font-mono ${netBalance >= 0 ? 'text-emerald-850' : 'text-rose-700'}`}>
                  {formatNaira(netBalance)}
                </span>
              </div>
              <div className="bg-blue-50 p-2 rounded-lg text-blue-800">
                <DollarSign size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold">
              <span>Current treasury liquid status</span>
            </div>
          </div>

          <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs">
            <div className="flex justify-between items-start">
              <div>
                <span className="text-[9px] font-black uppercase text-slate-400 block tracking-wider">Compliance Rate</span>
                <span className="text-lg font-black text-slate-800 block mt-1 font-mono">{overallCompliance.toFixed(1)}%</span>
              </div>
              <div className="bg-amber-50 p-2 rounded-lg text-amber-800">
                <Users size={16} />
              </div>
            </div>
            <div className="mt-3 text-[10px] text-slate-400 font-bold flex items-center gap-1.5">
              <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                <div className="bg-amber-500 h-full" style={{ width: `${overallCompliance}%` }}></div>
              </div>
            </div>
          </div>
        </div>

        {/* Breakdown details */}
        <div className="grid grid-cols-12 gap-6">
          
          {/* Left Block: Tuition collection & compliance breakdown by Class */}
          <div className="col-span-8 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h4 className="text-xs font-black uppercase text-slate-700">Classroom Tuition Ledger Compliance</h4>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Summary of outstanding receivables and payments categorized by active class divisions.</p>
            </div>

            <table className="w-full text-left text-xs border-collapse">
              <thead>
                <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                  <th className="p-2.5">Class Name</th>
                  <th className="p-2.5 text-right">Expected Fees</th>
                  <th className="p-2.5 text-right">Collected Fees</th>
                  <th className="p-2.5 text-right">Outstanding (Debts)</th>
                  <th className="p-2.5 text-right">Compliance</th>
                </tr>
              </thead>
              <tbody>
                {classBreakdown.map((item, idx) => (
                  <tr key={idx} className="border-b border-slate-100 hover:bg-slate-5/10 font-semibold text-slate-700 text-[11px]">
                    <td className="p-2.5 text-slate-900 font-bold">{item.class_name}</td>
                    <td className="p-2.5 text-right font-mono text-slate-500">{formatNaira(item.expected)}</td>
                    <td className="p-2.5 text-right font-mono text-emerald-800">{formatNaira(item.paid)}</td>
                    <td className="p-2.5 text-right font-mono text-rose-600">{formatNaira(item.outstanding)}</td>
                    <td className="p-2.5 text-right">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        item.compliance >= 90 ? 'bg-green-50 text-green-700' :
                        item.compliance >= 50 ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {item.compliance.toFixed(0)}%
                      </span>
                    </td>
                  </tr>
                ))}
                
                {/* Total Row */}
                <tr className="bg-slate-50/50 font-black text-slate-800 text-xs border-t-2 border-slate-200">
                  <td className="p-3 uppercase">Grand Total Receivables</td>
                  <td className="p-3 text-right font-mono">{formatNaira(overallExpected)}</td>
                  <td className="p-3 text-right font-mono text-emerald-900">{formatNaira(overallPaid)}</td>
                  <td className="p-3 text-right font-mono text-rose-700">{formatNaira(overallOutstanding)}</td>
                  <td className="p-3 text-right">
                    <span className="bg-slate-200 px-2 py-0.5 rounded text-[10px] font-bold">
                      {overallCompliance.toFixed(1)}%
                    </span>
                  </td>
                </tr>
              </tbody>
            </table>
          </div>

          {/* Right Block: Categorized expenditures ledger */}
          <div className="col-span-4 bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
            <div>
              <h4 className="text-xs font-black uppercase text-slate-700">Operational Expense Distribution</h4>
              <p className="text-[10px] text-slate-400 font-medium mt-0.5">Breakdown of operational expenditures logged by system accountants.</p>
            </div>

            <div className="space-y-3">
              {['Stationery', 'Fuel & Power', 'Repairs & Maintenance', 'Salaries & Allowances', 'Miscellaneous'].map((cat, idx) => {
                const totalCat = state.expenses
                  .filter(e => e.category?.toLowerCase() === cat.toLowerCase() || (!e.category && cat === 'Miscellaneous'))
                  .reduce((sum, e) => sum + e.amount, 0);

                const percent = totalExpenses > 0 ? (totalCat / totalExpenses) * 100 : 0;

                return (
                  <div key={idx} className="space-y-1">
                    <div className="flex justify-between text-[11px] font-bold">
                      <span className="text-slate-600">{cat}</span>
                      <span className="text-slate-800 font-mono">{formatNaira(totalCat)}</span>
                    </div>
                    <div className="w-full bg-slate-100 h-1.5 rounded-full overflow-hidden">
                      <div className="bg-rose-500 h-full" style={{ width: `${percent}%` }}></div>
                    </div>
                  </div>
                );
              })}
              
              <div className="pt-2 border-t border-slate-100 flex justify-between items-center text-xs font-black">
                <span className="text-slate-800 uppercase">Gross Expenditure</span>
                <span className="text-rose-700 font-mono">{formatNaira(totalExpenses)}</span>
              </div>
            </div>
          </div>
        </div>

        {/* Student Balances Ledger */}
        <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4">
          <div>
            <h4 className="text-xs font-black uppercase text-slate-700">Student Outstanding Debts Index (Auditable)</h4>
            <p className="text-[10px] text-slate-400 font-medium mt-0.5">List of students currently carrying payment deficits on compiled term tuition fees.</p>
          </div>

          <table className="w-full text-left text-xs border-collapse">
            <thead>
              <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                <th className="p-2">Admission No</th>
                <th className="p-2">Full Name</th>
                <th className="p-2">Classroom</th>
                <th className="p-2 text-right">Total Expected</th>
                <th className="p-2 text-right">Total Deposited</th>
                <th className="p-2 text-right">Outstanding Balances</th>
                <th className="p-2 text-center">Status</th>
              </tr>
            </thead>
            <tbody>
              {state.students.map(st => {
                const classFees = state.fees.filter(f => !f.class_id || f.class_id === st.class_id);
                const expected = classFees.reduce((sum, f) => sum + f.amount, 0);
                const paid = state.payments.filter(p => p.student_id === st.id).reduce((sum, p) => sum + p.amount_paid, 0);
                const outstanding = Math.max(0, expected - paid);

                const u = state.users.find(usr => usr.id === st.user_id);
                const cls = state.classes.find(c => c.id === st.class_id);

                if (expected === 0) return null;

                const complianceRatio = expected > 0 ? (paid / expected) : 1;
                const statusLabel = complianceRatio >= 1 ? 'Paid' : complianceRatio > 0 ? 'Part Payment' : 'Unpaid';

                return (
                  <tr key={st.id} className="border-b border-slate-100 hover:bg-slate-5/10 font-semibold text-[11px] text-slate-700">
                    <td className="p-2 font-mono text-slate-500">{st.admission_number}</td>
                    <td className="p-2 font-bold text-slate-900">{u?.full_name}</td>
                    <td className="p-2 font-bold text-slate-500">{cls?.class_name || 'N/A'}</td>
                    <td className="p-2 text-right font-mono text-slate-500">{formatNaira(expected)}</td>
                    <td className="p-2 text-right font-mono text-emerald-800">{formatNaira(paid)}</td>
                    <td className="p-2 text-right font-mono text-rose-600">{formatNaira(outstanding)}</td>
                    <td className="p-2 text-center">
                      <span className={`px-1.5 py-0.5 rounded text-[9px] font-black uppercase ${
                        statusLabel === 'Paid' ? 'bg-emerald-50 text-emerald-800' :
                        statusLabel === 'Part Payment' ? 'bg-amber-50 text-amber-700' : 'bg-red-50 text-red-700'
                      }`}>
                        {statusLabel}
                      </span>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {/* Verification and Audit Statement footer */}
        <div className="hidden print:block mt-12 pt-8 border-t border-dashed border-slate-300">
          <div className="grid grid-cols-2 gap-12 text-center text-xs">
            <div className="space-y-4">
              <div className="h-12 border-b border-slate-300"></div>
              <p className="font-bold text-slate-700 uppercase tracking-wider">Bursar / School Accountant Signature</p>
              <p className="text-[10px] text-slate-400">Sign & Date</p>
            </div>
            <div className="space-y-4">
              <div className="h-12 border-b border-slate-300"></div>
              <p className="font-bold text-slate-700 uppercase tracking-wider">School Principal / Audit Committee Signature</p>
              <p className="text-[10px] text-slate-400">Sign & Date</p>
            </div>
          </div>
        </div>

      </div>
    </div>
  );
}
