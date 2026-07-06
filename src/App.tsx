import React, { useState, useEffect } from 'react';
import { loadState, saveState, AppState } from './data/store';
import { Shield, BookOpen, DollarSign, Book, Users, Sparkles, Loader2, Key, Lock, CheckCircle, AlertTriangle, HelpCircle } from 'lucide-react';
import AdminPanel from './components/AdminPanel';
import TeacherPanel from './components/TeacherPanel';
import AccountantPanel from './components/AccountantPanel';
import LibrarianPanel from './components/LibrarianPanel';
import StudentPanel from './components/StudentPanel';
import SchoolWebsite from './components/SchoolWebsite';
import { getStateFromSupabase, saveStateToSupabase, subscribeToSupabaseChanges } from './lib/supabase';

export default function App() {
  const [state, setState] = useState<AppState>(loadState);
  const [isSyncing, setIsSyncing] = useState(true);

  if (typeof window !== 'undefined') {
    (window as any).__currency_symbol = state.settings?.currency_symbol || "₦";
  }

  const [currentView, setCurrentView] = useState<'login' | 'admin' | 'teacher' | 'accountant' | 'librarian' | 'student'>('login');
  const [loginForm, setLoginForm] = useState({ username: '', password: '' });
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password change states
  const [showPasswordModal, setShowPasswordModal] = useState(false);
  const [passwordForm, setPasswordForm] = useState({ current: '', new: '', confirm: '' });
  const [passwordError, setPasswordError] = useState<string | null>(null);
  const [passwordSuccess, setPasswordSuccess] = useState<boolean>(false);

  // Term initialization setup states (Admin only)
  const [setupSessionYear, setSetupSessionYear] = useState('2024/2025');
  const [setupCurrentTerm, setSetupCurrentTerm] = useState('First Term');
  const [setupError, setSetupError] = useState<string | null>(null);

  // Subscribe to real-time changes on mount
  useEffect(() => {
    let unsubscribe: (() => void) | null = null;

    const initSupabaseSync = async () => {
      try {
        const cloudState = await getStateFromSupabase();
        if (!cloudState) {
          // First-time bootstrap: write local seed/localStorage state to Supabase
          await saveStateToSupabase(state);
        } else {
          // Load from cloud, preserving active session user if already logged in locally
          setState((prev) => ({
            ...prev,
            ...cloudState,
            currentUser: prev.currentUser
          }));
        }

        // Setup real-time listener
        unsubscribe = subscribeToSupabaseChanges((updatedCloudState) => {
          if (updatedCloudState) {
            setState((prev) => ({
              ...prev,
              ...updatedCloudState,
              currentUser: prev.currentUser
            }));
          }
        });
      } catch (error) {
        console.error("Supabase sync initialization failed:", error);
      } finally {
        setIsSyncing(false);
      }
    };

    initSupabaseSync();

    return () => {
      if (unsubscribe) {
        unsubscribe();
      }
    };
  }, []);

  const updateState = (newState: AppState) => {
    setState(newState);
    saveState(newState);
    saveStateToSupabase(newState);
  };

  const getDefaultPasswordForRole = (role?: string) => {
    if (role === 'admin') return 'password';
    if (role === 'librarian') return 'Lib@123';
    if (role === 'accountant') return 'Acc@123';
    if (role === 'teacher') return 'Teacher@123';
    if (role === 'student') return 'Student@123';
    return '';
  };

  const handleChangePasswordSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPasswordError(null);
    setPasswordSuccess(false);

    if (!passwordForm.current || !passwordForm.new || !passwordForm.confirm) {
      setPasswordError("All fields are required.");
      return;
    }

    if (passwordForm.new !== passwordForm.confirm) {
      setPasswordError("New password and confirm password do not match.");
      return;
    }

    if (passwordForm.new.length < 5) {
      setPasswordError("New password must be at least 5 characters long.");
      return;
    }

    const currentPass = state.currentUser?.password || getDefaultPasswordForRole(state.currentUser?.role);
    if (passwordForm.current !== currentPass) {
      setPasswordError("The current password you entered is incorrect.");
      return;
    }

    // Success: update state
    const updatedUsers = state.users.map(u => u.id === state.currentUser?.id ? { ...u, password: passwordForm.new } : u);
    const updatedCurrentUser = state.currentUser ? { ...state.currentUser, password: passwordForm.new } : null;

    const newState: AppState = {
      ...state,
      users: updatedUsers,
      currentUser: updatedCurrentUser || undefined
    };

    updateState(newState);
    setPasswordSuccess(true);
    setPasswordForm({ current: '', new: '', confirm: '' });
  };

  const handleSetupTermSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setSetupError(null);

    if (!setupSessionYear.trim() || !setupCurrentTerm.trim()) {
      setSetupError("Session year and Term cannot be empty.");
      return;
    }

    // Update active sessions config
    const updatedSessions = [...state.sessions];
    const activeIndex = updatedSessions.findIndex(s => s.is_active);
    if (activeIndex !== -1) {
      updatedSessions[activeIndex] = {
        ...updatedSessions[activeIndex],
        session_year: setupSessionYear.trim(),
        current_term: setupCurrentTerm.trim(),
      };
    } else {
      updatedSessions.push({
        id: 'sess_' + Math.random().toString(36).substring(2, 9),
        session_year: setupSessionYear.trim(),
        current_term: setupCurrentTerm.trim(),
        is_active: true
      });
    }

    // Update settings lists as well so AdvancedSettingsManager starts in sync
    const currentSessions = state.settings?.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];
    let updatedSettingsSessions = [...currentSessions];
    const matchSessIdx = updatedSettingsSessions.findIndex(s => s.session_year.toLowerCase() === setupSessionYear.trim().toLowerCase());
    if (matchSessIdx !== -1) {
      updatedSettingsSessions = updatedSettingsSessions.map((s, idx) => ({
        ...s,
        is_active: idx === matchSessIdx
      }));
    } else {
      updatedSettingsSessions = updatedSettingsSessions.map(s => ({ ...s, is_active: false }));
      updatedSettingsSessions.push({
        id: 'sess_yr_' + Math.random().toString(36).substring(2, 9),
        session_year: setupSessionYear.trim(),
        is_active: true
      });
    }

    const currentTerms = state.settings?.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];
    let updatedSettingsTerms = [...currentTerms];
    const matchTermIdx = updatedSettingsTerms.findIndex(t => t.term_name.toLowerCase() === setupCurrentTerm.trim().toLowerCase());
    if (matchTermIdx !== -1) {
      updatedSettingsTerms = updatedSettingsTerms.map((t, idx) => ({
        ...t,
        is_active: idx === matchTermIdx
      }));
    } else {
      updatedSettingsTerms = updatedSettingsTerms.map(t => ({ ...t, is_active: false }));
      updatedSettingsTerms.push({
        id: 'term_' + Math.random().toString(36).substring(2, 9),
        term_name: setupCurrentTerm.trim(),
        is_active: true
      });
    }

    // Enforce synced active sessions and mark term as configured
    const newState: AppState = {
      ...state,
      sessions: updatedSessions,
      settings: {
        ...state.settings,
        term_configured: true,
        academic_sessions: updatedSettingsSessions,
        academic_terms: updatedSettingsTerms
      }
    };

    updateState(newState);
  };

  const handleLoginSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    // Dynamic credentials authentication logic
    const user = state.users.find(u => u.username.toLowerCase() === loginForm.username.toLowerCase() && u.status === 'active');

    // Validation passwords
    let authenticated = false;
    if (user) {
      if (user.password) {
        if (loginForm.password === user.password) {
          authenticated = true;
        }
      } else {
        // Fallback default passwords for accounts
        if (loginForm.username === 'admin' && loginForm.password === 'password') authenticated = true;
        else if (loginForm.username === 'librarian' && loginForm.password === 'Lib@123') authenticated = true;
        else if (loginForm.username === 'accountant' && loginForm.password === 'Acc@123') authenticated = true;
        else if (loginForm.username === 'teacher' && loginForm.password === 'Teacher@123') authenticated = true;
        else if (loginForm.username === 'student' && loginForm.password === 'Student@123') authenticated = true;
        else if (user.role === 'teacher' && loginForm.password === 'Teacher@123') authenticated = true;
        else if (user.role === 'student' && loginForm.password === 'Student@123') authenticated = true;
      }
    }

    if (authenticated && user) {
      updateState({ ...state, currentUser: user });
      setCurrentView(user.role as any);
    } else {
      setErrorMessage("Invalid username or password. Please contact the administrator if you forgot your credentials.");
    }
  };

  const handleDemoBypass = (role: 'admin' | 'teacher' | 'accountant' | 'librarian' | 'student') => {
    const userMap: { [key: string]: string } = {
      admin: 'admin',
      teacher: 'teacher',
      accountant: 'accountant',
      librarian: 'librarian',
      student: 'student'
    };

    const targetUser = state.users.find(u => u.username === userMap[role]);
    if (targetUser) {
      updateState({ ...state, currentUser: targetUser });
      setCurrentView(role);
    }
  };

  // Safe swapper
  const handleSwitchRole = (view: any) => {
    if (view === 'login') {
      updateState({ ...state, currentUser: null });
      setLoginForm({ username: '', password: '' });
    }
    setCurrentView(view);
  };

  if (isSyncing) {
    return (
      <div className="min-h-screen bg-slate-900 flex flex-col justify-center items-center p-6 relative overflow-hidden text-white font-sans antialiased">
        <div className="text-center space-y-4">
          <Loader2 className="h-10 w-10 animate-spin text-emerald-500 mx-auto" />
          <p className="text-sm font-semibold uppercase tracking-widest text-slate-400 font-mono">Connecting Live Database...</p>
        </div>
      </div>
    );
  }

  return (
    <div className="font-sans antialiased text-slate-800">
      {currentView === 'login' && (
        <SchoolWebsite
          state={state}
          updateState={updateState}
          loginForm={loginForm}
          setLoginForm={setLoginForm}
          handleLoginSubmit={handleLoginSubmit}
          errorMessage={errorMessage}
        />
      )}

      {state.currentUser && !state.settings?.term_configured ? (
        <div className="min-h-screen bg-slate-900 flex items-center justify-center p-4 relative overflow-hidden font-sans">
          {/* Subtle ambient blur */}
          <div className="absolute top-10 left-10 w-64 h-64 rounded-full bg-emerald-700/10 blur-3xl"></div>
          <div className="absolute bottom-10 right-10 w-64 h-64 rounded-full bg-teal-700/10 blur-3xl"></div>
          
          <div className="w-full max-w-md bg-slate-800 border border-slate-700 rounded-2xl shadow-2xl p-6 relative z-10 text-white animate-fade-in">
            <div className="flex items-center gap-3 border-b border-slate-700 pb-4 mb-4">
              <div className="p-2.5 bg-emerald-500/10 text-emerald-400 rounded-xl">
                <Lock size={20} />
              </div>
              <div>
                <h2 className="text-sm font-black uppercase tracking-wider">System Setup Required</h2>
                <p className="text-[10px] text-slate-400">Nigerian School Management System</p>
              </div>
            </div>
            
            {state.currentUser.role === 'admin' ? (
              <form onSubmit={handleSetupTermSubmit} className="space-y-4">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Welcome, <strong>{state.currentUser.full_name}</strong>. Before activating the academic portal, you must configure and save the active session year and academic term.
                </p>
                <div className="bg-emerald-500/5 text-emerald-300 border border-emerald-500/10 p-3 rounded-lg text-[11px] leading-relaxed">
                  <strong>Live Synchronization:</strong> Once activated, all dynamic continuous assessment formulas, student report cards, and financial records will synchronize perfectly.
                </div>
                
                {setupError && (
                  <div className="p-2 bg-red-500/10 border border-red-500/20 text-red-400 rounded text-[11px] font-bold">
                    {setupError}
                  </div>
                )}
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Active Academic Session</label>
                  <input 
                    required 
                    type="text" 
                    value={setupSessionYear} 
                    onChange={e => setSetupSessionYear(e.target.value)} 
                    className="w-full bg-slate-750 border border-slate-700 p-2 rounded text-xs text-white focus:outline-none focus:border-emerald-500" 
                    placeholder="e.g. 2024/2025"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase">Active Term</label>
                  <select 
                    value={setupCurrentTerm} 
                    onChange={e => setSetupCurrentTerm(e.target.value)} 
                    className="w-full bg-slate-750 border border-slate-700 p-2 rounded text-xs text-white focus:outline-none focus:border-emerald-500"
                  >
                    <option>First Term</option>
                    <option>Second Term</option>
                    <option>Third Term</option>
                  </select>
                </div>
                
                <button 
                  type="submit" 
                  className="w-full py-2.5 bg-emerald-600 hover:bg-emerald-500 text-white rounded text-xs font-black uppercase tracking-wider transition-all shadow-lg shadow-emerald-500/10"
                >
                  Activate School Portal & Sync
                </button>
              </form>
            ) : (
              <div className="space-y-4 py-2">
                <p className="text-xs text-slate-300 leading-relaxed">
                  Hello, <strong>{state.currentUser.full_name}</strong> ({state.currentUser.role}). 
                </p>
                <div className="bg-amber-500/5 text-amber-300 border border-amber-500/15 p-4 rounded-lg text-xs leading-relaxed space-y-2">
                  <p className="font-bold text-[11px] uppercase tracking-wider flex items-center gap-1.5"><AlertTriangle size={14} /> Portal Setup Pending</p>
                  <p className="text-[11px]">
                    The school administration has not initialized the active academic session and term for this school portal yet.
                  </p>
                  <p className="text-[11px]">
                    Please contact the principal or Alhaji Ibrahim Danladi (System Administrator) to configure and activate the portal for the current term.
                  </p>
                </div>
                
                <button 
                  onClick={() => updateState({ ...state, currentUser: undefined })} 
                  className="w-full py-2 bg-slate-700 hover:bg-slate-650 text-white rounded text-xs font-bold transition-all uppercase tracking-wider"
                >
                  Back to Login
                </button>
              </div>
            )}
          </div>
        </div>
      ) : (
        <>
          {currentView === 'admin' && (
            <AdminPanel state={state} updateState={updateState} onSwitchRole={handleSwitchRole} onChangePassword={() => setShowPasswordModal(true)} />
          )}

          {currentView === 'teacher' && (
            <TeacherPanel state={state} updateState={updateState} onSwitchRole={handleSwitchRole} onChangePassword={() => setShowPasswordModal(true)} />
          )}

          {currentView === 'accountant' && (
            <AccountantPanel state={state} updateState={updateState} onSwitchRole={handleSwitchRole} onChangePassword={() => setShowPasswordModal(true)} />
          )}

          {currentView === 'librarian' && (
            <LibrarianPanel state={state} updateState={updateState} onSwitchRole={handleSwitchRole} onChangePassword={() => setShowPasswordModal(true)} />
          )}

          {currentView === 'student' && (
            <StudentPanel state={state} updateState={updateState} onSwitchRole={handleSwitchRole} onChangePassword={() => setShowPasswordModal(true)} />
          )}
        </>
      )}

      {/* CHANGE PASSWORD MODAL */}
      {showPasswordModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-[100] p-4">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-md w-full animate-fade-in text-slate-800">
            <div className="flex items-center gap-2 text-emerald-800 mb-3 border-b border-slate-100 pb-3">
              <Key size={18} />
              <h3 className="text-sm font-black uppercase">Change Account Password</h3>
            </div>
            
            {passwordSuccess ? (
              <div className="space-y-4 py-4 text-center">
                <div className="mx-auto w-12 h-12 bg-emerald-50 rounded-full flex items-center justify-center text-emerald-600">
                  <CheckCircle size={24} />
                </div>
                <div>
                  <h4 className="text-xs font-bold uppercase text-slate-700">Password Updated!</h4>
                  <p className="text-[11px] text-slate-400 mt-1">Your secure login credential has been successfully synchronized to your academic profile.</p>
                </div>
                <button 
                  onClick={() => { setShowPasswordModal(false); setPasswordSuccess(false); }} 
                  className="w-full py-2 bg-emerald-800 hover:bg-emerald-950 text-white rounded text-xs font-bold transition-all"
                >
                  Close Settings
                </button>
              </div>
            ) : (
              <form onSubmit={handleChangePasswordSubmit} className="space-y-4">
                {passwordError && (
                  <div className="p-2.5 bg-red-50 text-red-600 border border-red-100 rounded text-[11px] font-bold flex items-center gap-1.5">
                    <AlertTriangle size={14} className="shrink-0" />
                    <span>{passwordError}</span>
                  </div>
                )}
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">Current Password</label>
                  <input 
                    required 
                    type="password" 
                    value={passwordForm.current} 
                    onChange={e => setPasswordForm({ ...passwordForm, current: e.target.value })} 
                    className="w-full border border-slate-200 p-2 rounded text-xs" 
                    placeholder="Enter current password"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">New Password</label>
                  <input 
                    required 
                    type="password" 
                    value={passwordForm.new} 
                    onChange={e => setPasswordForm({ ...passwordForm, new: e.target.value })} 
                    className="w-full border border-slate-200 p-2 rounded text-xs" 
                    placeholder="At least 5 characters"
                  />
                </div>
                
                <div className="space-y-1">
                  <label className="text-[10px] font-bold text-slate-400 uppercase block">Confirm New Password</label>
                  <input 
                    required 
                    type="password" 
                    value={passwordForm.confirm} 
                    onChange={e => setPasswordForm({ ...passwordForm, confirm: e.target.value })} 
                    className="w-full border border-slate-200 p-2 rounded text-xs" 
                    placeholder="Verify new password"
                  />
                </div>
                
                <div className="flex gap-2 pt-2 border-t border-slate-100">
                  <button 
                    type="button" 
                    onClick={() => { setShowPasswordModal(false); setPasswordError(null); }} 
                    className="flex-1 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold transition-all"
                  >
                    Cancel
                  </button>
                  <button 
                    type="submit" 
                    className="flex-1 py-2 bg-emerald-800 hover:bg-emerald-900 text-white rounded text-xs font-bold transition-all"
                  >
                    Update Password
                  </button>
                </div>
              </form>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
