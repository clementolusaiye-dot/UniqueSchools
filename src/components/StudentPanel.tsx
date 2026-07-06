import React, { useState } from 'react';
import { AppState, formatNaira, formatDateNigerian } from '../data/store';
import { Student, User, FinancePayment, ClassRoom, FinanceFee } from '../types';
import { Award, Book, DollarSign, Calendar, Eye, Printer, ShieldAlert, Bell, MessageSquare, Clock, MapPin, UserCheck, BookOpen, LayoutDashboard, Key, CreditCard, User as UserIcon, LogOut, Mail, Phone, CheckCircle, X } from 'lucide-react';
import ReportCardPrintout from './ReportCardPrintout';
import ReceiptPrintout from './ReceiptPrintout';
import ChatSystem from './ChatSystem';

interface StudentPanelProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  onSwitchRole: (role: any) => void;
  onChangePassword?: () => void;
}

export default function StudentPanel({ state, updateState, onSwitchRole, onChangePassword }: StudentPanelProps) {
  const [showProfileModal, setShowProfileModal] = useState(false);
  const [activeTab, setActiveTab] = useState<'dashboard' | 'results' | 'attendance' | 'fees' | 'library' | 'chat' | 'timetable'>('dashboard');
  const [timetableSubTab, setTimetableSubTab] = useState<'class' | 'exam'>('class');

  // Print states
  const [showReportCardPrint, setShowReportCardPrint] = useState(false);
  const [selectedPaymentForReceipt, setSelectedPaymentForReceipt] = useState<FinancePayment | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);

  // Paystack online payment flow states
  const [showPaystackModal, setShowPaystackModal] = useState(false);
  const [selectedFeeForPayment, setSelectedFeeForPayment] = useState<FinanceFee | null>(null);
  const [paymentAmount, setPaymentAmount] = useState<string>('');
  const [isProcessingPayment, setIsProcessingPayment] = useState(false);

  const handleOpenPaymentModal = (fee: FinanceFee, outstanding: number) => {
    setSelectedFeeForPayment(fee);
    setPaymentAmount(outstanding.toString());
    setShowPaystackModal(true);
  };

  const handleInitiatePayment = () => {
    if (!selectedFeeForPayment) return;
    const amount = parseFloat(paymentAmount);
    if (isNaN(amount) || amount <= 0) {
      alert("Please enter a valid amount to pay.");
      return;
    }

    // Filter payments for this specific student and fee
    const totalPaid = state.payments
      .filter(p => p.student_id === student.id && p.fee_id === selectedFeeForPayment.id)
      .reduce((sum, p) => sum + p.amount_paid, 0);
    const outstanding = selectedFeeForPayment.amount - totalPaid;

    if (amount > outstanding + 0.1) {
      alert(`The entered amount exceeds the outstanding balance of ${formatNaira(outstanding)}.`);
      return;
    }

    setIsProcessingPayment(true);

    const paystackKey = state.settings.paystack_public_key || "pk_test_d6934c9c1b48b11eb1ef23fbb54f3b7b80db268c";
    const studentEmail = studentUser?.email || `${student.admission_number.toLowerCase().replace(/\//g, '_')}@school.edu.ng`;

    if (!(window as any).PaystackPop) {
      alert("Paystack payment SDK is still loading or failed to load. Please check your internet connection.");
      setIsProcessingPayment(false);
      return;
    }

    try {
      const handler = (window as any).PaystackPop.setup({
        key: paystackKey,
        email: studentEmail,
        amount: Math.round(amount * 100), // convert Naira to kobo
        currency: "NGN",
        ref: "RCT_" + Date.now() + "_" + Math.floor(Math.random() * 1000),
        callback: function(response: any) {
          const balance = outstanding - amount;
          const status = balance <= 0 ? 'full' : 'partial';

          const count = String(state.payments.length + 1).padStart(5, '0');
          const activeSess = state.sessions.find(s => s.is_active) || { session_year: '2026/2027', current_term: 'First Term' };
          const sessionYearFirstPart = activeSess.session_year.split('/')[0];
          const termAbbrev = activeSess.current_term === 'First Term' ? '1ST' : activeSess.current_term === 'Second Term' ? '2ND' : '3RD';
          const receiptNum = `RCT/${sessionYearFirstPart}/${termAbbrev}/${count}`;

          const newPayment: FinancePayment = {
            id: `pmt_${Date.now()}`,
            student_id: student.id,
            fee_id: selectedFeeForPayment.id,
            amount_paid: amount,
            payment_date: new Date().toISOString().split('T')[0],
            payment_method: 'paystack',
            receipt_number: receiptNum,
            recorded_by: student.id,
            balance: balance,
            status: status,
            created_at: new Date().toISOString()
          };

          const newNotification = {
            id: 'notif_' + Math.random().toString(36).substring(2, 9),
            from_user: 'sys',
            to_user: state.currentUser?.id || '',
            message: `🎉 Payment Successful! Paid ${formatNaira(amount)} for ${selectedFeeForPayment.fee_name}. Receipt: ${receiptNum}.`,
            is_read: false,
            created_at: new Date().toISOString()
          };

          updateState({
            ...state,
            payments: [...state.payments, newPayment],
            notifications: [newNotification, ...(state.notifications || [])]
          });

          setSelectedPaymentForReceipt(newPayment);
          setShowPaystackModal(false);
          setSelectedFeeForPayment(null);
          setPaymentAmount('');
          setIsProcessingPayment(false);
        },
        onClose: function() {
          setIsProcessingPayment(false);
        }
      });

      handler.openIframe();
    } catch (err) {
      console.error("Paystack popup error:", err);
      alert("An error occurred during Paystack initialization. Please check your internet connection.");
      setIsProcessingPayment(false);
    }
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
  };

  // Find active student profile based on logged in user
  const student = state.students.find(s => s.user_id === state.currentUser?.id) || state.students[0];
  const studentUser = student ? state.users.find(u => u.id === student.user_id) : null;
  const classroom = (student ? state.classes.find(c => c.id === student.class_id) : null) || state.classes[0] || ({ id: '', class_name: 'Unassigned Class', section: 'Primary', class_teacher_id: '', session_year: '', created_at: '' } as ClassRoom);
  const activeSession = state.sessions.find(s => s.is_active) || state.sessions[0];

  // Filter student datasets
  const studentResults = state.results.find(
    r => r.student_id === student.id &&
         r.class_id === classroom.id &&
         r.term === activeSession.current_term &&
         r.session_year === activeSession.session_year
  );

  const studentPayments = state.payments.filter(p => p.student_id === student.id);
  const studentAttendance = state.attendance.filter(a => a.student_id === student.id);
  const studentBorrowings = state.borrowings.filter(b => b.borrower_id === student.user_id && b.status !== 'returned');
  const currentUserId = state.currentUser?.id || '';
  const myNotifications = (state.notifications || []).filter(n => n.to_user === 'all' || n.to_user === currentUserId);

  // Format attendance count
  const presentCount = studentAttendance.filter(a => a.status === 'present' || a.status === 'late').length;
  const totalLogs = studentAttendance.length || 1;

  if (showReportCardPrint) {
    const classSubjects = state.subjects.filter(s => s.class_id === classroom.id);
    const classScores = state.scores.filter(s => s.student_id === student.id && s.class_id === classroom.id);
    const classCaStructures = state.caStructures.filter(ca => ca.class_id === classroom.id);

    const assignment = state.gradingAssignments.find(
      a => a.class_id === classroom.id &&
           a.term === activeSession.current_term &&
           a.session_year === activeSession.session_year
    );

    const academicScaleId = assignment?.academic_scale_id || 'scl_acad_sec';

    const bhGrade = state.behaviourGrades.find(
      bg => bg.student_id === student.id &&
            bg.term === activeSession.current_term &&
            bg.session_year === activeSession.session_year
    ) || null;

    const bhEntries = bhGrade ? state.behaviourGradeEntries.filter(e => e.behaviour_grade_id === bhGrade.id) : [];

    const skGrade = state.skillsGrades.find(
      sg => sg.student_id === student.id &&
            sg.term === activeSession.current_term &&
            sg.session_year === activeSession.session_year
    ) || null;

    const skEntries = skGrade ? state.skillsGradeEntries.filter(e => e.skills_grade_id === skGrade.id) : [];

    return (
      <ReportCardPrintout
        student={student}
        studentUser={studentUser}
        classroom={classroom}
        result={studentResults || null}
        settings={state.settings}
        subjects={classSubjects}
        scores={classScores}
        scoreEntries={state.scoreEntries}
        caStructures={classCaStructures}
        academicScaleId={academicScaleId}
        academicBands={state.academicBands}
        behaviourGrade={bhGrade}
        behaviourEntries={bhEntries}
        behaviourTraits={state.behaviourTraits.filter(t => t.scale_id === assignment?.behaviour_scale_id)}
        behaviourOptions={state.behaviourRatings}
        skillsGrade={skGrade}
        skillsEntries={skEntries}
        skillsTraits={state.skillsTraits.filter(t => t.scale_id === assignment?.skills_scale_id)}
        skillsOptions={state.skillsRatings}
        attendanceRecords={state.attendance}
        onClose={() => setShowReportCardPrint(false)}
      />
    );
  }

  if (selectedPaymentForReceipt) {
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
                S
              </div>
            )}
            <div>
              <h2 className="text-xs font-black leading-none uppercase tracking-wider">Student cockpit</h2>
              <p className="text-[10px] text-emerald-300 font-bold mt-1.5 max-w-[140px] truncate leading-tight">
                Adm No: {student.admission_number}
              </p>
            </div>
          </div>
        </div>

        <nav className="flex-1 p-3 space-y-1">
          {[
            { id: 'dashboard', label: 'Dashboard Home', icon: LayoutDashboard },
            { id: 'results', label: 'My Report Card', icon: Award },
            { id: 'attendance', label: 'My Attendance Logs', icon: Calendar },
            { id: 'timetable', label: 'My Timetable', icon: Clock },
            { id: 'fees', label: 'My Tuition Ledger', icon: DollarSign },
            { id: 'library', label: 'Library Textbooks', icon: Book },
            { id: 'chat', label: 'Internal Messages', icon: MessageSquare }
          ].map(tab => {
            const Icon = tab.icon;
            const isChat = tab.id === 'chat';
            const unreadCount = isChat 
              ? (state.chatMessages || []).filter(m => m.recipient_id === state.currentUser?.id && !m.is_read).length 
              : 0;

            return (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`w-full flex items-center justify-between px-3 py-2.5 rounded-lg text-xs font-semibold tracking-wide transition-all ${
                  activeTab === tab.id ? 'bg-emerald-800 text-white shadow-md' : 'text-emerald-100 hover:bg-emerald-900/40 hover:text-white'
                }`}
              >
                <div className="flex items-center gap-2">
                  <Icon size={16} />
                  <span>{tab.label}</span>
                </div>
                {unreadCount > 0 && (
                  <span className="bg-rose-500 text-white font-extrabold text-[9px] px-1.5 py-0.2 rounded-full">
                    {unreadCount}
                  </span>
                )}
              </button>
            );
          })}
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
          <div>
            <span className="text-xs font-bold text-slate-500">Welcome back, </span>
            <span className="text-xs font-black text-slate-800 uppercase">{studentUser.full_name}</span>
          </div>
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
              <span className="text-xs font-black block text-slate-850">Classroom: {classroom.class_name}</span>
              <span className="text-[9px] uppercase font-bold text-emerald-700 bg-emerald-50 px-2 py-0.5 rounded">Active Student</span>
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

        <div className="p-6 flex-1 overflow-y-auto space-y-6">
          {/* TAB 0: STUDENT DASHBOARD HOME */}
          {activeTab === 'dashboard' && (
            <div className="space-y-6 animate-fade-in text-slate-800">
              {/* Welcome banner greeting card */}
              <div 
                className="p-6 rounded-2xl text-white shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-4"
                style={{ background: `linear-gradient(135deg, ${state.settings?.color_gradient_start || '#064e3b'}, ${state.settings?.color_gradient_end || '#022c22'})` }}
              >
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <span className="text-[10px] bg-white/20 text-emerald-100 font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider font-mono">
                      {classroom.section} Section
                    </span>
                    <span className="text-[10px] bg-emerald-500/20 text-emerald-200 font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                      {activeSession.session_year} Academic Session
                    </span>
                  </div>
                  <h2 className="text-xl font-black tracking-tight pt-1">
                    Good day, {studentUser?.full_name}!
                  </h2>
                  <p className="text-xs text-emerald-100 font-medium max-w-lg leading-relaxed">
                    Welcome to your student cockpit. Monitor your daily lesson timetable, library loans, attendance tracking sheets, and end-of-term continuous assessments below.
                  </p>
                </div>
                <div className="bg-white/10 p-4 rounded-xl border border-white/10 text-right min-w-[150px] self-stretch md:self-auto flex flex-col justify-center">
                  <span className="text-[9px] uppercase font-black tracking-wider text-emerald-300">My Classroom</span>
                  <span className="text-lg font-black block text-white">{classroom.class_name}</span>
                  <span className="text-[10px] text-emerald-100 font-semibold block mt-1 italic">
                    Term: {activeSession.current_term}
                  </span>
                </div>
              </div>

              {/* Grid Layout: Today's Timetable and Stats/Broadcasts */}
              <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
                
                {/* Left Side: Today's Lesson Timetable Map */}
                <div className="xl:col-span-2 space-y-6">
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                    {(() => {
                      // Detect today's weekday name in English
                      const rawDay = new Date().toLocaleDateString('en-US', { weekday: 'long' });
                      // If weekend (Saturday/Sunday), fallback to "Monday" to always show a practical preview
                      const currentDay = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'].includes(rawDay) ? rawDay : 'Monday';
                      
                      const periods = state.timetablePeriods || [];
                      const entries = state.timetableEntries || [];
                      const todayPeriods = periods.filter(p => p.day === currentDay).sort((a,b) => a.period_number - b.period_number);
                      
                      return (
                        <>
                          <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                            <div>
                              <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                                <Clock size={14} className="text-emerald-700" />
                                Today's Lesson Schedule ({currentDay})
                              </h3>
                              <p className="text-[10px] text-slate-400 font-medium">Daily school timetable blocks mapped specifically for your class</p>
                            </div>
                            <button 
                              onClick={() => setActiveTab('timetable')}
                              className="text-[10px] text-emerald-800 hover:underline font-extrabold uppercase tracking-wide bg-emerald-50 px-2.5 py-1 rounded-md"
                            >
                              See Full Week
                            </button>
                          </div>

                          <div className="space-y-2.5 max-h-[400px] overflow-y-auto pr-1">
                            {todayPeriods.map(p => {
                              const slot = entries.find(
                                e => e.class_id === classroom.id && e.day === currentDay && e.period_id === p.id
                              );

                              const subject = slot ? state.subjects.find(sub => sub.id === slot.subject_id) : null;
                              const teacherUser = slot ? state.users.find(u => u.id === slot.teacher_id) : null;

                              return (
                                <div 
                                  key={p.id} 
                                  className={`p-3 rounded-lg border text-xs flex justify-between items-center transition-all ${
                                    p.period_type === 'break' || p.period_type === 'lunch'
                                      ? 'bg-amber-50/40 border-amber-100 text-amber-900'
                                      : p.period_type === 'assembly'
                                      ? 'bg-indigo-50/40 border-indigo-100 text-indigo-900'
                                      : slot
                                      ? 'bg-emerald-50/30 border-emerald-100 text-slate-800 shadow-2xs'
                                      : 'bg-slate-50/50 border-slate-100 text-slate-400'
                                  }`}
                                >
                                  <div className="flex items-center gap-3">
                                    <div className={`h-8 w-8 rounded-md flex items-center justify-center font-black text-xs ${
                                      p.period_type === 'break' || p.period_type === 'lunch'
                                        ? 'bg-amber-100 text-amber-800'
                                        : p.period_type === 'assembly'
                                        ? 'bg-indigo-100 text-indigo-800'
                                        : slot
                                        ? 'bg-emerald-100 text-emerald-800'
                                        : 'bg-slate-100 text-slate-400'
                                    }`}>
                                      {p.period_type === 'period' ? `#${p.period_number}` : p.period_type.charAt(0).toUpperCase()}
                                    </div>
                                    <div>
                                      {p.period_type === 'break' || p.period_type === 'lunch' ? (
                                        <span className="font-extrabold text-[11px] uppercase tracking-wide">{p.custom_label || 'Break Interval'}</span>
                                      ) : p.period_type === 'assembly' ? (
                                        <span className="font-extrabold text-[11px] uppercase tracking-wide">{p.custom_label || 'Morning Assembly'}</span>
                                      ) : slot && subject ? (
                                        <div>
                                          <span className="font-black text-xs text-slate-900 block leading-tight">{subject.subject_name}</span>
                                          <span className="text-[10px] text-slate-500 font-bold block mt-0.5">
                                            Instructor: {teacherUser?.full_name || 'Assigned Tutor'}
                                          </span>
                                        </div>
                                      ) : (
                                        <span className="italic text-[10px] text-slate-400 font-semibold">Free / Guided Private Study Block</span>
                                      )}
                                    </div>
                                  </div>

                                  <div className="text-right">
                                    <span className="text-[10px] font-mono font-bold text-slate-500 bg-slate-100 px-2 py-0.5 rounded block">
                                      {p.period_time}
                                    </span>
                                    {slot && (
                                      <span className="text-[9px] font-mono uppercase bg-emerald-100 text-emerald-950 font-black px-1.5 py-0.2 rounded mt-1 inline-block">
                                        Room: {slot.room || 'General Classroom'}
                                      </span>
                                    )}
                                  </div>
                                </div>
                              );
                            })}

                            {todayPeriods.length === 0 && (
                              <div className="text-center py-8 text-slate-400">
                                <ShieldAlert size={28} className="mx-auto mb-2 opacity-50" />
                                <p className="text-xs font-bold italic">No daily lesson periods mapped yet for today.</p>
                              </div>
                            )}
                          </div>
                        </>
                      );
                    })()}
                  </div>

                  {/* School Event Notifications Timeline */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-4">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Calendar size={14} className="text-indigo-700" />
                      Academic Calendar Dates & Highlights
                    </h3>
                    <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
                      {(state.academicCalendar || []).slice(0, 3).map(evt => (
                        <div key={evt.id} className="p-3 border border-slate-100 rounded-lg bg-slate-50/40 hover:bg-slate-50 transition-all text-xs flex flex-col justify-between">
                          <div>
                            <span className="bg-indigo-50 text-indigo-800 font-extrabold px-1.5 py-0.2 rounded text-[8px] uppercase tracking-wider block w-fit mb-1.5">
                              {evt.event_type.replace('_', ' ')}
                            </span>
                            <span className="font-extrabold text-slate-800 block leading-snug">{evt.title}</span>
                            <p className="text-[10px] text-slate-400 font-semibold mt-1 leading-normal">{evt.description}</p>
                          </div>
                          <span className="text-[9px] text-slate-400 font-bold block mt-3 pt-2 border-t border-slate-100/60 font-mono">
                            📅 {new Date(evt.start_date).toLocaleDateString()}
                          </span>
                        </div>
                      ))}
                      {(state.academicCalendar || []).length === 0 && (
                        <div className="col-span-3 text-center py-6 text-slate-400 italic text-[11px] font-semibold">
                          No upcoming academic events scheduled in the master calendar.
                        </div>
                      )}
                    </div>
                  </div>
                </div>

                {/* Right Side: Quick Stats and Alerts */}
                <div className="space-y-6">
                  
                  {/* Ledger & Bills Summary */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <DollarSign size={14} className="text-emerald-700" />
                      Tuition Bill Summary
                    </h3>
                    {(() => {
                      const classFees = state.fees.filter(f => f.class_id === classroom.id || f.class_id === '');
                      const totalDue = classFees.reduce((sum, f) => sum + f.amount, 0);
                      const totalPaid = studentPayments.reduce((sum, p) => sum + p.amount_paid, 0);
                      const outstanding = Math.max(0, totalDue - totalPaid);
                      const paidRatio = totalDue > 0 ? (totalPaid / totalDue) * 100 : 100;

                      return (
                        <div className="space-y-3 text-xs">
                          <div className="grid grid-cols-2 gap-3 text-center">
                            <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/50">
                              <span className="text-[8px] uppercase tracking-wider text-slate-400 font-black">Total Paid</span>
                              <span className="text-xs font-black block text-emerald-800 font-mono mt-0.5">{formatNaira(totalPaid)}</span>
                            </div>
                            <div className="p-2 border border-slate-100 rounded-lg bg-slate-50/50">
                              <span className="text-[8px] uppercase tracking-wider text-slate-400 font-black">Outstanding</span>
                              <span className="text-xs font-black block text-red-600 font-mono mt-0.5">{formatNaira(outstanding)}</span>
                            </div>
                          </div>

                          <div className="space-y-1">
                            <div className="flex justify-between items-center text-[10px] font-bold">
                              <span className="text-slate-500 uppercase">Settlement Rate</span>
                              <span className="text-slate-800">{paidRatio.toFixed(0)}%</span>
                            </div>
                            <div className="h-2 w-full bg-slate-100 rounded-full overflow-hidden">
                              <div 
                                className="h-full bg-emerald-700 transition-all rounded-full" 
                                style={{ width: `${Math.min(100, paidRatio)}%` }}
                              ></div>
                            </div>
                          </div>

                          <button 
                            onClick={() => setActiveTab('fees')}
                            className="w-full text-center py-2 border border-slate-200 hover:bg-slate-50 text-[10px] font-black uppercase tracking-wider rounded-lg text-slate-700 block transition-all"
                          >
                            Access Billing Ledger
                          </button>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Daily Attendance Rate */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <UserCheck size={14} className="text-emerald-700" />
                      Attendance Ledger Summary
                    </h3>
                    {(() => {
                      const totalLogs = studentAttendance.length || 60;
                      const rate = totalLogs > 0 ? ((presentCount / totalLogs) * 100) : 95;

                      return (
                        <div className="flex items-center gap-4 text-xs font-semibold">
                          <div className="relative h-14 w-14 flex items-center justify-center">
                            <svg className="absolute inset-0 h-full w-full -rotate-90" viewBox="0 0 36 36">
                              <path className="text-slate-100" strokeWidth="3" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                              <path className="text-emerald-700" strokeDasharray={`${rate.toFixed(0)}, 100`} strokeWidth="3.2" strokeLinecap="round" stroke="currentColor" fill="none" d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831" />
                            </svg>
                            <span className="text-[11px] font-black font-mono text-emerald-950">{rate.toFixed(0)}%</span>
                          </div>
                          <div>
                            <span className="block font-black text-xs text-slate-800">Regular Presence Rate</span>
                            <span className="block text-[10px] text-slate-400 mt-0.5">Logs recorded: {studentAttendance.length || 60} days total</span>
                          </div>
                        </div>
                      );
                    })()}
                  </div>

                  {/* Broadcasts & Notifications Board */}
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-xs space-y-3.5">
                    <h3 className="text-xs font-black uppercase text-slate-700 flex items-center gap-1.5">
                      <Bell size={14} className="text-indigo-700" />
                      Administration Notice Board
                    </h3>
                    <div className="space-y-3">
                      {myNotifications.slice(0, 3).map(notif => (
                        <div key={notif.id} className="p-3 bg-indigo-50/30 border border-indigo-50 rounded-lg text-xs leading-relaxed font-semibold">
                          <p className="text-slate-800 text-[11px]">{notif.message}</p>
                          <div className="flex justify-between items-center mt-2 text-[8px] font-bold text-slate-400 uppercase font-mono">
                            <span>Admin Broadcast</span>
                            <span>{new Date(notif.created_at).toLocaleDateString()}</span>
                          </div>
                        </div>
                      ))}
                      {myNotifications.length === 0 && (
                        <p className="text-[10px] text-slate-400 italic text-center py-4 font-semibold">No active notices published at this time.</p>
                      )}
                    </div>
                  </div>

                </div>

              </div>
            </div>
          )}

          {/* TAB 1: ACADEMIC RESULTS REPORT CARD */}
          {activeTab === 'results' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm max-w-xl">
              <div className="flex justify-between items-center pb-4 border-b border-slate-100 mb-6">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Term Results Docket</h3>
                  <p className="text-xs text-slate-400 font-medium mt-1">Review end of term academic and psychomotor evaluations</p>
                </div>
              </div>

              {studentResults ? (
                <div className="space-y-4">
                  <div className="bg-emerald-50 border border-emerald-100 rounded-lg p-5 text-center">
                    <span className="text-[9px] uppercase font-black text-slate-400 block">Class Average</span>
                    <span className="text-2xl font-black text-emerald-800 block mt-1">{studentResults.average.toFixed(2)}%</span>
                    <span className="text-[10px] text-emerald-950 font-bold block mt-3 uppercase">Position: {studentResults.position === 1 ? '1st' : studentResults.position === 2 ? '2nd' : '3rd'} Out of {studentResults.position + 2}</span>
                  </div>

                  <div className="flex justify-center pt-4">
                    <button
                      onClick={() => setShowReportCardPrint(true)}
                      className="flex items-center gap-1.5 px-6 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg text-xs font-bold transition-all shadow"
                    >
                      <Eye size={14} />
                      Open Printable Report Card
                    </button>
                  </div>
                </div>
              ) : (
                <div className="p-8 text-center border-2 border-dashed border-slate-200 rounded-lg text-slate-400 font-semibold text-xs">
                  <ShieldAlert className="mx-auto mb-2 text-slate-400" size={24} />
                  <span>Your results for the current active term have not been calculated or published by the Admin yet.</span>
                </div>
              )}
            </div>
          )}

          {/* TAB 2: ATTENDANCE RECORDS */}
          {activeTab === 'attendance' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-700 mb-1">My Daily Attendance Stats</h3>
              <p className="text-xs text-slate-400 font-medium mb-6">Term-end attendance record logbooks</p>

              <div className="grid grid-cols-4 gap-4 text-center max-w-2xl mb-8">
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Term Presence Rate</span>
                  <span className="text-xl font-black text-emerald-800 block mt-1">{((presentCount / totalLogs) * 100).toFixed(0)}%</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Total Days Logged</span>
                  <span className="text-xl font-black text-slate-800 block mt-1">{studentAttendance.length || 60}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Days Present</span>
                  <span className="text-xl font-black text-emerald-700 block mt-1">{presentCount || 58}</span>
                </div>
                <div className="bg-slate-50 border border-slate-200 p-4 rounded-lg">
                  <span className="text-[10px] uppercase font-bold text-slate-400 block">Absence Count</span>
                  <span className="text-xl font-black text-red-600 block mt-1">{studentAttendance.filter(a => a.status === 'absent').length || 2}</span>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: TUITION FEES & PAYMENTS */}
          {activeTab === 'fees' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-700 mb-1">My Tuition Bills & receipts</h3>
              <p className="text-xs text-slate-400 font-medium mb-6">Reprint payments ledger receipts and view outstanding balances</p>

              <div className="grid grid-cols-2 gap-6">
                <div>
                  <h4 className="text-[11px] font-black uppercase text-slate-500 mb-2">My Payments History</h4>
                  <table className="w-full text-left text-xs border-collapse">
                    <thead>
                      <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                        <th className="p-3">Receipt No</th>
                        <th className="p-3">Method</th>
                        <th className="p-3 text-right">Amount Paid</th>
                        <th className="p-3 text-center">Action</th>
                      </tr>
                    </thead>
                    <tbody>
                      {studentPayments.map(pmt => (
                        <tr key={pmt.id} className="border-b border-slate-100 font-semibold">
                          <td className="p-3 font-mono font-bold text-slate-800">{pmt.receipt_number}</td>
                          <td className="p-3 uppercase text-slate-500 text-[10px]">{pmt.payment_method}</td>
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
                      ))}
                      {studentPayments.length === 0 && (
                        <tr>
                          <td colSpan={4} className="p-4 text-center text-slate-400 italic">No payments logged in this term ledger yet.</td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>

                <div className="bg-slate-50 p-5 rounded-lg border border-slate-200">
                  <h4 className="text-xs font-black uppercase text-slate-700 mb-4">Assigned Bills Overview</h4>
                  <div className="space-y-3">
                    {state.fees.filter(f => f.class_id === classroom.id || f.class_id === '').map(fee => {
                      const totalPaid = studentPayments.filter(p => p.fee_id === fee.id).reduce((sum, p) => sum + p.amount_paid, 0);
                      const bal = fee.amount - totalPaid;

                      return (
                        <div key={fee.id} className="flex justify-between items-start bg-white p-3.5 rounded-lg border border-slate-150 text-xs font-semibold shadow-2xs">
                          <div className="space-y-1">
                            <span className="text-slate-800 block font-bold text-xs">{fee.fee_name}</span>
                            <span className="text-slate-400 text-[10px] block font-medium">Due date: {formatDateNigerian(fee.due_date)}</span>
                            <span className="text-[10px] text-slate-400 block font-medium">Bill: {formatNaira(fee.amount)}</span>
                          </div>
                          <div className="text-right flex flex-col items-end space-y-1.5">
                            <span className={`text-[10px] uppercase font-black px-2 py-0.5 rounded-full border ${
                              bal <= 0 
                                ? 'bg-emerald-50 border-emerald-150 text-emerald-800' 
                                : 'bg-red-50 border-red-150 text-red-700'
                            }`}>
                              {bal <= 0 ? 'Fully Settled' : `Outstanding: ${formatNaira(bal)}`}
                            </span>
                            {bal > 0 && state.settings.paystack_enabled !== false && (
                              <button
                                onClick={() => handleOpenPaymentModal(fee, bal)}
                                className="inline-flex items-center gap-1 px-3 py-1 bg-indigo-900 hover:bg-indigo-950 text-white rounded-md text-[10px] font-black uppercase tracking-wider transition-all shadow-2xs cursor-pointer"
                              >
                                <CreditCard size={10} />
                                Pay Now
                              </button>
                            )}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: LIBRARY TEXTBOOKS */}
          {activeTab === 'library' && (
            <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm">
              <h3 className="text-xs font-black uppercase text-slate-700 mb-1">Library Borrowed Textbooks</h3>
              <p className="text-xs text-slate-400 font-medium mb-6">Track textbooks currently on loan from the school library</p>

              <div className="grid grid-cols-3 gap-6">
                {studentBorrowings.map(bor => {
                  const bk = state.books.find(b => b.id === bor.book_id);
                  return (
                    <div key={bor.id} className="border border-red-100 p-4 rounded-lg bg-red-50/20 flex flex-col justify-between">
                      <div>
                        <span className="bg-red-100 text-red-800 font-bold px-2 py-0.5 rounded text-[9px] uppercase font-mono">loan active</span>
                        <h4 className="text-xs font-black text-slate-800 mt-2 leading-tight">{bk?.title}</h4>
                        <span className="text-[10px] text-slate-400 font-semibold block mt-1">Author: {bk?.author}</span>
                      </div>
                      <div className="mt-4 pt-3 border-t border-red-100 flex justify-between items-center text-xs text-slate-600">
                        <span>Due Date: <strong className="text-red-700 font-bold">{formatDateNigerian(bor.due_date)}</strong></span>
                      </div>
                    </div>
                  );
                })}
                {studentBorrowings.length === 0 && (
                  <p className="text-xs text-slate-400 italic">You have no books currently checked out from the school library.</p>
                )}
              </div>
            </div>
          )}

          {/* TAB 6: TIMETABLE */}
          {activeTab === 'timetable' && (
            <div className="space-y-6">
              {/* Sub-header tabs */}
              <div className="bg-white p-4 rounded-xl border border-slate-200 shadow-sm flex flex-col sm:flex-row justify-between sm:items-center gap-4">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-700">Academic & Examination Timetables</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-1">View your weekly class lessons schedule and upcoming term exams</p>
                </div>
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    onClick={() => setTimetableSubTab('class')}
                    className={`px-4 py-1.5 text-[10px] font-black rounded uppercase tracking-wider transition-all ${
                      timetableSubTab === 'class' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Class Lessons
                  </button>
                  <button
                    onClick={() => setTimetableSubTab('exam')}
                    className={`px-4 py-1.5 text-[10px] font-black rounded uppercase tracking-wider transition-all ${
                      timetableSubTab === 'exam' ? 'bg-white text-slate-800 shadow-sm' : 'text-slate-500 hover:text-slate-800'
                    }`}
                  >
                    Exam Schedules
                  </button>
                </div>
              </div>

              {/* RENDER CLASS TIMETABLE */}
              {timetableSubTab === 'class' && (() => {
                const daysOfWeek = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];
                const periods = state.timetablePeriods || [];
                const entries = state.timetableEntries || [];

                return (
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-fade-in">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <h4 className="text-xs font-black uppercase text-slate-700">Weekly Lessons Map • Classroom {classroom.class_name}</h4>
                      <span className="text-[10px] bg-emerald-50 text-emerald-800 font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        {activeSession.session_year} — {activeSession.current_term}
                      </span>
                    </div>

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
                                const slot = entries.find(
                                  e => e.class_id === classroom.id && e.day === day && e.period_id === p.id
                                );

                                const subject = slot ? state.subjects.find(sub => sub.id === slot.subject_id) : null;
                                const teacherUser = slot ? state.users.find(u => u.id === slot.teacher_id) : null;

                                return (
                                  <div 
                                    key={p.id} 
                                    className={`p-2.5 rounded border text-[11px] relative transition-all ${
                                      p.period_type === 'break' || p.period_type === 'lunch'
                                        ? 'bg-amber-50/50 border-amber-100/60 text-amber-900'
                                        : p.period_type === 'assembly'
                                        ? 'bg-indigo-50/50 border-indigo-100/60 text-indigo-900'
                                        : slot
                                        ? 'bg-emerald-50/40 border-emerald-100/80 text-emerald-950 shadow-2xs'
                                        : 'bg-white border-slate-100 text-slate-400'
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
                                        <span className="block text-emerald-900 text-xs tracking-tight">{subject.subject_name}</span>
                                        <div className="flex items-center justify-between text-[9px] text-slate-400 font-mono mt-0.5">
                                          <span>{subject.subject_code}</span>
                                          <span className="bg-slate-100 text-slate-600 px-1 rounded">{slot.room || 'Room'}</span>
                                        </div>
                                        {teacherUser && (
                                          <span className="block text-[9px] text-slate-500 font-semibold italic mt-1 pt-1 border-t border-emerald-100/40">
                                            By: {teacherUser.full_name}
                                          </span>
                                        )}
                                      </div>
                                    ) : (
                                      <div className="text-[10px] text-slate-400 italic mt-1">Free Study</div>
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
                  </div>
                );
              })()}

              {/* RENDER EXAM TIMETABLE */}
              {timetableSubTab === 'exam' && (() => {
                const examEntries = (state.examTimetableEntries || []).filter(
                  ex => ex.class_id === classroom.id &&
                        ex.session_year === activeSession.session_year &&
                        ex.term === activeSession.current_term
                ).sort((a, b) => {
                  const dateCompare = a.exam_date.localeCompare(b.exam_date);
                  if (dateCompare !== 0) return dateCompare;
                  return a.start_time.localeCompare(b.start_time);
                });

                return (
                  <div className="bg-white p-5 rounded-xl border border-slate-200 shadow-sm space-y-4 animate-fade-in">
                    <div className="flex justify-between items-center border-b border-slate-100 pb-3">
                      <h4 className="text-xs font-black uppercase text-slate-700">Upcoming Term Examination Schedule • Classroom {classroom.class_name}</h4>
                      <span className="text-[10px] bg-indigo-50 text-indigo-800 font-extrabold px-2.5 py-0.5 rounded-full uppercase tracking-wider">
                        {examEntries.length} Exams
                      </span>
                    </div>

                    {examEntries.length === 0 ? (
                      <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl bg-slate-50/50">
                        <Calendar className="mx-auto text-slate-300 mb-2 animate-pulse" size={40} />
                        <p className="text-xs text-slate-400 font-semibold italic">No examination dates have been published for your class this term yet.</p>
                      </div>
                    ) : (
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                        {examEntries.map(ex => {
                          const subject = state.subjects.find(s => s.id === ex.subject_id);
                          const supervisor = state.users.find(u => u.id === ex.supervisor_id);

                          return (
                            <div key={ex.id} className="p-4 border border-slate-200 rounded-xl bg-slate-50/30 hover:border-indigo-400 transition-all space-y-3 shadow-2xs">
                              <div>
                                <span className="text-[10px] font-black text-indigo-850 bg-indigo-50 px-2 py-0.5 rounded uppercase tracking-wider">
                                  {subject?.subject_code || 'EXAM'}
                                </span>
                                <h4 className="font-extrabold text-xs text-slate-800 mt-1.5">{subject?.subject_name}</h4>
                              </div>

                              <div className="grid grid-cols-2 gap-2 text-[10px] text-slate-600 font-bold border-t border-slate-100 pt-2.5">
                                <div className="flex items-center gap-1.5">
                                  <Clock size={12} className="text-slate-400" />
                                  <span>{ex.start_time} - {ex.end_time}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <Calendar size={12} className="text-slate-400" />
                                  <span>{formatDateNigerian(ex.exam_date)}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <MapPin size={12} className="text-slate-400" />
                                  <span>{ex.venue}</span>
                                </div>
                                <div className="flex items-center gap-1.5">
                                  <UserCheck size={12} className="text-slate-400" />
                                  <span className="truncate">{supervisor?.full_name || 'No Supervisor'}</span>
                                </div>
                              </div>

                              {ex.instructions && (
                                <div className="p-2.5 bg-amber-50/60 border border-amber-100 rounded text-[10px] italic text-amber-950 leading-normal font-semibold font-sans">
                                  <strong className="font-extrabold text-[10px] uppercase text-amber-900 block not-italic mb-0.5">Instructions:</strong>
                                  {ex.instructions}
                                </div>
                              )}
                            </div>
                          );
                        })}
                      </div>
                    )}
                  </div>
                );
              })()}
            </div>
          )}

          {/* TAB 5: CHAT SYSTEM */}
          {activeTab === 'chat' && (
            <ChatSystem state={state} updateState={updateState} />
          )}
        </div>
      </main>

      {/* PAYSTACK ONLINE CHECKOUT MODAL */}
      {showPaystackModal && selectedFeeForPayment && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-xs flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white rounded-xl border border-slate-200 shadow-xl max-w-md w-full overflow-hidden">
            
            {/* Modal Header */}
            <div className="bg-emerald-950 text-white p-4 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <CreditCard size={18} className="text-teal-400" />
                <span className="font-black text-xs uppercase tracking-wider">Paystack Gateway Checkout</span>
              </div>
              <button 
                onClick={() => {
                  if (!isProcessingPayment) {
                    setShowPaystackModal(false);
                    setSelectedFeeForPayment(null);
                    setPaymentAmount('');
                  }
                }}
                disabled={isProcessingPayment}
                className="text-slate-300 hover:text-white transition-all text-xs font-black disabled:opacity-50 cursor-pointer"
              >
                ✕
              </button>
            </div>

            {/* Modal Body */}
            <div className="p-5 space-y-4 text-slate-800 text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <span className="text-[9px] font-black uppercase text-slate-400 block">Active Tuition Invoice Bill</span>
                <span className="text-sm font-black text-slate-900 block mt-1">{selectedFeeForPayment.fee_name}</span>
                <div className="flex justify-between text-[10px] text-slate-500 font-medium mt-1">
                  <span>Due Date: {formatDateNigerian(selectedFeeForPayment.due_date)}</span>
                  <span>Session Year: {selectedFeeForPayment.session_year}</span>
                </div>
              </div>

              {/* Outstanding Balance Breakdown */}
              {(() => {
                const totalPaid = state.payments
                  .filter(p => p.student_id === student.id && p.fee_id === selectedFeeForPayment.id)
                  .reduce((sum, p) => sum + p.amount_paid, 0);
                const outstanding = selectedFeeForPayment.amount - totalPaid;
                const payAmt = parseFloat(paymentAmount) || 0;
                const balanceAfter = Math.max(0, outstanding - payAmt);

                return (
                  <>
                    <div className="grid grid-cols-2 gap-4 bg-slate-50 p-3 rounded-lg border border-slate-150 text-[10px]">
                      <div>
                        <span className="text-slate-400 font-bold block uppercase">Bill Total</span>
                        <strong className="text-slate-700 text-xs font-mono font-bold">{formatNaira(selectedFeeForPayment.amount)}</strong>
                      </div>
                      <div>
                        <span className="text-slate-400 font-bold block uppercase">Remaining Outstanding</span>
                        <strong className="text-red-600 text-xs font-mono font-bold">{formatNaira(outstanding)}</strong>
                      </div>
                    </div>

                    {/* Amount to Pay Form */}
                    <div className="space-y-1">
                      <label className="text-[9px] font-bold text-slate-500 uppercase block">Amount to Pay (₦)</label>
                      <input 
                        type="number" 
                        max={outstanding}
                        min={1}
                        value={paymentAmount}
                        onChange={(e) => setPaymentAmount(e.target.value)}
                        disabled={isProcessingPayment}
                        placeholder="Enter amount (NGN)"
                        className="w-full border border-slate-200 p-2.5 rounded-lg text-xs font-mono font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500 disabled:bg-slate-50"
                      />
                      <p className="text-[10px] text-slate-400 font-medium mt-1">
                        You can pay the full outstanding balance or enter a custom amount for a partial payment.
                      </p>
                    </div>

                    {/* Ledger Reconciliation Summary */}
                    <div className="bg-emerald-50/50 border border-emerald-150 p-3 rounded-lg flex justify-between items-center text-[10px]">
                      <div className="space-y-0.5">
                        <span className="text-slate-500 font-medium block">Balance After Payment</span>
                        <strong className="text-emerald-800 text-xs font-mono font-bold">{formatNaira(balanceAfter)}</strong>
                      </div>
                      {balanceAfter <= 0 ? (
                        <span className="bg-emerald-100 text-emerald-800 font-black uppercase text-[8px] px-2 py-0.5 rounded-full">Will Be Fully Settled</span>
                      ) : (
                        <span className="bg-indigo-100 text-indigo-900 font-black uppercase text-[8px] px-2 py-0.5 rounded-full">Will Be Partially Settled</span>
                      )}
                    </div>
                  </>
                );
              })()}

              {/* Secure payment powered by Paystack note */}
              <div className="bg-indigo-50/40 border border-indigo-100 p-3.5 rounded-lg text-[10px] text-slate-600 space-y-1 font-medium leading-normal">
                <div className="flex items-center gap-1.5 font-bold text-indigo-950 uppercase text-[9px]">
                  <ShieldAlert size={12} className="text-indigo-600" />
                  <span>Secure Payments Security</span>
                </div>
                <p>
                  Payments are safely routed via standard inline gateways. Your personal payment credentials, bank pins, or credit details are never stored on school servers.
                </p>
              </div>

              {/* Action Buttons */}
              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowPaystackModal(false);
                    setSelectedFeeForPayment(null);
                    setPaymentAmount('');
                  }}
                  disabled={isProcessingPayment}
                  className="flex-1 px-4 py-2.5 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded-lg font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer disabled:opacity-50"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  onClick={handleInitiatePayment}
                  disabled={isProcessingPayment || !paymentAmount || parseFloat(paymentAmount) <= 0}
                  className="flex-1 px-4 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white rounded-lg font-black text-[10px] uppercase tracking-wider transition-all shadow-xs flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50"
                >
                  {isProcessingPayment ? (
                    <>
                      <div className="w-3.5 h-3.5 border-2 border-white border-t-transparent rounded-full animate-spin"></div>
                      <span>Connecting...</span>
                    </>
                  ) : (
                    <>
                      <CreditCard size={12} />
                      <span>Proceed to Pay</span>
                    </>
                  )}
                </button>
              </div>
            </div>

          </div>
        </div>
      )}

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
