import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian, amountInWords } from '../data/store';
import { FinancePayment, FinanceExpense, User } from '../types';
import { DollarSign, Plus, ArrowRight, Clipboard, Printer, CheckCircle, Bell, MessageSquare, Key, User as UserIcon, LogOut, Mail, Phone, Calendar, ShieldAlert, X, Users, Award, Percent } from 'lucide-react';
import ReceiptPrintout from './ReceiptPrintout';
import ChatSystem from './ChatSystem';
import FeeConfigView from './FeeConfigView';
import ScholarshipsView from './ScholarshipsView';
import DebtorsView from './DebtorsView';

interface AccountantPanelProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  onSwitchRole: (role: any) => void;
  onChangePassword?: () => void;
}

export default function AccountantPanel({ state, updateState, onSwitchRole, onChangePassword }: AccountantPanelProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'ledger' | 'fee_config' | 'scholarships' | 'debtors' | 'chat'>('ledger');
  const [showPaymentModal, setShowPaymentModal] = useState(false);
  const [paymentForm, setPaymentForm] = useState({ student_id: '', fee_id: '', amount_paid: 0, payment_method: 'bank_transfer' as 'cash' | 'bank_transfer' | 'pos' });

  const [showExpenseModal, setShowExpenseModal] = useState(false);
  const [expenseForm, setExpenseForm] = useState({ expense_title: '', amount: 0, category: 'Stationery', description: '' });

  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<FinancePayment | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };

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

  const handleSavePayment = (e: React.FormEvent) => {
    e.preventDefault();
    const targetFee = state.fees.find(f => f.id === paymentForm.fee_id);
    if (!targetFee) return;

    const previousPaymentsSum = state.payments
      .filter(p => p.student_id === paymentForm.student_id && p.fee_id === paymentForm.fee_id)
      .reduce((sum, p) => sum + p.amount_paid, 0);

    const outstanding = targetFee.amount - previousPaymentsSum;
    const currentPaid = Number(paymentForm.amount_paid);

    if (currentPaid > outstanding) {
      alert(`Overpayment warning: Remaining outstanding is ${formatNaira(outstanding)}.`);
      return;
    }

    const balance = outstanding - currentPaid;
    const status = balance <= 0 ? 'full' : 'partial';

    const count = String(state.payments.length + 1).padStart(5, '0');
    const activeSession = state.sessions.find(s => s.is_active)!;
    const receiptNum = `RCT/${activeSession.session_year.split('/')[0]}/${activeSession.current_term === 'First Term' ? '1ST' : activeSession.current_term === 'Second Term' ? '2ND' : '3RD'}/${count}`;

    const newPayment: FinancePayment = {
      id: `pmt_${Date.now()}`,
      student_id: paymentForm.student_id,
      fee_id: paymentForm.fee_id,
      amount_paid: currentPaid,
      payment_date: new Date().toISOString().split('T')[0],
      payment_method: paymentForm.payment_method,
      receipt_number: receiptNum,
      recorded_by: state.currentUser?.id || 'usr_accountant',
      balance: balance,
      status: status,
      created_at: new Date().toISOString()
    };

    updateState({ ...state, payments: [...state.payments, newPayment] });
    showToast(`Payment recorded. Receipt No: ${receiptNum}`);
    setShowPaymentModal(false);
    setSelectedPaymentForReceipt(newPayment);
  };

  const handleSaveExpense = (e: React.FormEvent) => {
    e.preventDefault();
    const newExpense: FinanceExpense = {
      id: `exp_${Date.now()}`,
      expense_title: expenseForm.expense_title,
      amount: Number(expenseForm.amount),
      category: expenseForm.category,
      payment_date: new Date().toISOString().split('T')[0],
      description: expenseForm.description,
      recorded_by: state.currentUser?.id || 'usr_accountant',
      created_at: new Date().toISOString()
    };
    updateState({ ...state, expenses: [...state.expenses, newExpense] });
    showToast("School expense logged successfully.");
    setShowExpenseModal(false);
  };

  const totalCollectedFees = state.payments.reduce((acc, curr) => acc + curr.amount_paid, 0);
  const totalExpenses = state.expenses.reduce((acc, curr) => acc + curr.amount, 0);

  if (selectedPaymentForReceipt) {
    const student = state.students.find(s => s.id === selectedPaymentForReceipt.student_id)!;
    const studentUser = state.users.find(u => u.id === student.user_id)!;
    const classroom = state.classes.find(c => c.id === student.class_id)!;
    const fee = state.fees.find(f => f.id === selectedPaymentForReceipt.fee_id)!;
    const recorder = state.users.find(u => u.id === selectedPaymentForReceipt.recorded_by) || state.users[0];

    return (
      <ReceiptPrintout
        payment={selectedPaymentForReceipt}
        student={student}
        studentUser={studentUser}
        classroom={classroom}
        fee={fee}
        settings={state.settings}
        recorder={recorder}
        onClose={() => setSelectedPaymentForReceipt(null)}
      />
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
                ₦
              </div>
            )}
            <div>
              <h2 className="text-xs font-black leading-none uppercase tracking-wider">Bursar desk</h2>
              <p className="text-[10px] text-emerald-300 font-bold mt-1.5 max-w-[140px] truncate leading-tight">
                {state.settings?.school_name || "Government College"}
              </p>
            </div>
          </div>
        </div>

         <nav className="flex-1 p-3 space-y-1">
          <div className="px-3 mb-1 text-[9px] font-black uppercase tracking-wider text-emerald-300/80">Bursary Management</div>
          <button
            onClick={() => setActiveTab('ledger')}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'ledger' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <DollarSign size={16} />
            <span>Financial Ledger</span>
          </button>
          <button
            onClick={() => setActiveTab('fee_config')}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'fee_config' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <Clipboard size={16} />
            <span>Fee Schedules</span>
          </button>
          <button
            onClick={() => setActiveTab('scholarships')}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'scholarships' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <Award size={16} />
            <span>Scholarships</span>
          </button>
          <button
            onClick={() => setActiveTab('debtors')}
            className={`w-full flex items-center gap-2 px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'debtors' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <Users size={16} />
            <span>Student Finances</span>
          </button>

          <div className="pt-2 px-3 mb-1 text-[9px] font-black uppercase tracking-wider text-emerald-300/80">Communications</div>
          <button
            onClick={() => setActiveTab('chat')}
            className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
              activeTab === 'chat' ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
            }`}
          >
            <div className="flex items-center gap-2">
              <MessageSquare size={16} />
              <span>Internal Messages</span>
            </div>
            {(() => {
              const unreadCount = (state.chatMessages || []).filter(m => m.recipient_id === state.currentUser?.id && !m.is_read).length;
              return unreadCount > 0 ? (
                <span className="bg-rose-500 text-white font-extrabold text-[9px] px-1.5 py-0.2 rounded-full">{unreadCount}</span>
              ) : null;
            })()}
          </button>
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
          <h2 className="text-xs font-black uppercase text-slate-500">School Bursary Control</h2>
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
              <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Bursar / Accountant</span>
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

          {activeTab === 'chat' && (
            <ChatSystem state={state} updateState={updateState} />
          )}

          {activeTab === 'ledger' && (
            <div className="space-y-6">
              <div className="grid grid-cols-3 gap-6 text-center">
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[9px] uppercase font-black text-slate-400 block">Total Fees Received</span>
                  <span className="text-xl font-bold text-emerald-800 block mt-1">{formatNaira(totalCollectedFees)}</span>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[9px] uppercase font-black text-slate-400 block">Total Expenses Logged</span>
                  <span className="text-xl font-bold text-red-600 block mt-1">{formatNaira(totalExpenses)}</span>
                </div>
                <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                  <span className="text-[9px] uppercase font-black text-slate-400 block">Current Operating Surplus</span>
                  <span className={`text-xl font-bold block mt-1 ${totalCollectedFees - totalExpenses >= 0 ? 'text-emerald-800' : 'text-red-600'}`}>
                    {formatNaira(totalCollectedFees - totalExpenses)}
                  </span>
                </div>
              </div>

              <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
                <div className="flex justify-between items-center mb-6">
                  <div>
                    <h3 className="text-xs font-black uppercase text-slate-700">Student Tuition Collections</h3>
                    <p className="text-xs text-slate-400 font-medium">Record tuition payments and issue official receipts</p>
                  </div>
                  <div className="flex gap-2">
                    <button onClick={() => setShowPaymentModal(true)} className="flex items-center gap-1 px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow-md">
                      <Plus size={14} /> Record Student Fee
                    </button>
                    <button onClick={() => setShowExpenseModal(true)} className="flex items-center gap-1 px-4 py-2 bg-red-800 hover:bg-red-900 text-white rounded-lg text-xs font-bold transition-all shadow-md">
                      <ArrowRight size={14} /> Record Expense
                    </button>
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  {/* Payments log */}
                  <div>
                    <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">Student Cash Collections</h4>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                          <th className="p-3">Receipt No</th>
                          <th className="p-3">Student Name</th>
                          <th className="p-3 text-right">Amount Paid</th>
                          <th className="p-3 text-center">Receipt</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.payments.map(pmt => {
                          const student = state.students.find(s => s.id === pmt.student_id);
                          const user = state.users.find(u => u.id === student?.user_id);
                          return (
                            <tr key={pmt.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                              <td className="p-3 font-mono font-bold text-slate-850">{pmt.receipt_number}</td>
                              <td className="p-3 text-slate-800">{user?.full_name}</td>
                              <td className="p-3 text-right text-emerald-800 font-mono">{formatNaira(pmt.amount_paid)}</td>
                              <td className="p-3 text-center">
                                <button
                                  onClick={() => setSelectedPaymentForReceipt(pmt)}
                                  className="text-emerald-800 hover:underline inline-flex items-center gap-1 text-[10px] font-bold"
                                >
                                  <Printer size={12} />
                                  Print Receipt
                                </button>
                              </td>
                            </tr>
                          );
                        })}
                      </tbody>
                    </table>
                  </div>

                  {/* Expenses logs */}
                  <div>
                    <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">Logged Expenditure</h4>
                    <table className="w-full text-left text-xs border-collapse">
                      <thead>
                        <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                          <th className="p-3">Expense Title</th>
                          <th className="p-3 text-right">Amount</th>
                          <th className="p-3">Category</th>
                          <th className="p-3 text-center">Date</th>
                        </tr>
                      </thead>
                      <tbody>
                        {state.expenses.map(exp => (
                          <tr key={exp.id} className="border-b border-slate-100 hover:bg-slate-5/20 font-semibold">
                            <td className="p-3 text-slate-700">{exp.expense_title}</td>
                            <td className="p-3 text-right text-red-600 font-mono">{formatNaira(exp.amount)}</td>
                            <td className="p-3"><span className="bg-slate-100 text-slate-700 px-2 py-0.5 rounded text-[10px] font-bold">{exp.category}</span></td>
                            <td className="p-3 text-center text-slate-500 font-medium">{formatDateNigerian(exp.payment_date)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>
              </div>
            </div>
          )}

          {activeTab === 'fee_config' && (
            <FeeConfigView state={state} updateState={updateState} showToast={showToast} />
          )}

          {activeTab === 'scholarships' && (
            <ScholarshipsView state={state} updateState={updateState} showToast={showToast} />
          )}

          {activeTab === 'debtors' && (
            <DebtorsView state={state} updateState={updateState} showToast={showToast} />
          )}

          {/* MODALS */}
          {showPaymentModal && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Record Cash Payment</h3>
                <form onSubmit={handleSavePayment} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Student Account</label>
                    <select value={paymentForm.student_id} onChange={e => setPaymentForm({ ...paymentForm, student_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option value="">Choose Student</option>
                      {state.students.map(s => {
                        const u = state.users.find(usr => usr.id === s.user_id);
                        return <option key={s.id} value={s.id}>{u?.full_name} ({s.admission_number})</option>;
                      })}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Tuition Bill / Fee</label>
                    <select value={paymentForm.fee_id} onChange={e => setPaymentForm({ ...paymentForm, fee_id: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option value="">Choose Fee</option>
                      {state.fees.map(f => (
                        <option key={f.id} value={f.id}>{f.fee_name} ({formatNaira(f.amount)})</option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Amount Paid (₦)</label>
                    <input required type="number" value={paymentForm.amount_paid} onChange={e => setPaymentForm({ ...paymentForm, amount_paid: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Payment Method</label>
                    <select value={paymentForm.payment_method} onChange={e => setPaymentForm({ ...paymentForm, payment_method: e.target.value as any })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option value="bank_transfer">Bank Transfer</option>
                      <option value="cash">Cash Payment</option>
                      <option value="pos">POS Terminal</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <button type="button" onClick={() => setShowPaymentModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                    <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Log Payment</button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {showExpenseModal && (
            <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
              <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
                <h3 className="text-sm font-black uppercase text-slate-800 mb-4">Log Expense Cost</h3>
                <form onSubmit={handleSaveExpense} className="space-y-4">
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Expense Title</label>
                    <input required type="text" value={expenseForm.expense_title} onChange={e => setExpenseForm({ ...expenseForm, expense_title: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Amount (₦)</label>
                    <input required type="number" value={expenseForm.amount} onChange={e => setExpenseForm({ ...expenseForm, amount: Number(e.target.value) })} className="w-full border border-slate-200 p-2 rounded text-xs" />
                  </div>
                  <div>
                    <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Category</label>
                    <select value={expenseForm.category} onChange={e => setExpenseForm({ ...expenseForm, category: e.target.value })} className="w-full border border-slate-200 p-2 rounded text-xs">
                      <option>Stationery</option>
                      <option>Fuel & Power</option>
                      <option>Repairs & Maintenance</option>
                      <option>Salaries & Allowances</option>
                    </select>
                  </div>
                  <div className="flex justify-end gap-2 pt-4">
                    <button type="button" onClick={() => setShowExpenseModal(false)} className="px-3 py-1.5 bg-slate-100 rounded text-xs">Cancel</button>
                    <button type="submit" className="px-3 py-1.5 bg-emerald-850 text-white rounded text-xs font-bold">Log Expense</button>
                  </div>
                </form>
              </div>
            </div>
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
