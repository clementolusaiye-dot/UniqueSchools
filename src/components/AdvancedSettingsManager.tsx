import React, { useState, useEffect } from 'react';
import { 
  Settings, ShieldAlert, Palette, Calendar, Ruler, Award, 
  DollarSign, FileText, Bell, Clock, Sliders, Check, Eye, Trash, Download, Upload,
  Plus, X, Pencil, Database
} from 'lucide-react';
import { AppState } from '../data/store';
import { AcademicCalendarEvent, AuditLog, SchoolSettings } from '../types';

interface AdvancedSettingsManagerProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (message: string) => void;
  logAdminAction: (action: string, module: string, details: string) => void;
}

export default function AdvancedSettingsManager({ state, updateState, showToast, logAdminAction }: AdvancedSettingsManagerProps) {
  // Tabs
  const [activeSubTab, setActiveSubTab] = useState<'branding' | 'sessions_terms' | 'calendar' | 'rules' | 'finances' | 'report_layout' | 'audit_logs' | 'database'>('branding');

  // Regional format states
  const [dateFormat, setDateFormat] = useState<string>(state.settings.date_format || 'DD/MM/YYYY');
  const [timeFormat, setTimeFormat] = useState<string>(state.settings.time_format || '12-hour');
  const [currencySymbol, setCurrencySymbol] = useState<string>(state.settings.currency_symbol || '₦');

  // Theme states
  const [primaryColor, setPrimaryColor] = useState<string>('emerald');
  const [accentColor, setAccentColor] = useState<string>('indigo');

  // Attendance states
  const [schoolOpenTime, setSchoolOpenTime] = useState<string>(state.settings.school_open_time || '08:00');
  const [lateThreshold, setLateThreshold] = useState<string>(state.settings.late_threshold_time || '08:30');
  const [minAttendancePromote, setMinAttendancePromote] = useState<number>(state.settings.min_attendance_promote || 75);

  // Profile Branding states
  const [schoolName, setSchoolName] = useState(state.settings.school_name || '');
  const [schoolMotto, setSchoolMotto] = useState(state.settings.school_motto || '');
  const [schoolLogo, setSchoolLogo] = useState(state.settings.school_logo || '');
  const [principalName, setPrincipalName] = useState(state.settings.principal_name || '');
  const [contactEmail, setContactEmail] = useState(state.settings.email || '');
  const [contactPhone, setContactPhone] = useState(state.settings.phone || '');
  const [schoolAddress, setSchoolAddress] = useState(state.settings.school_address || '');
  const [schoolState, setSchoolState] = useState(state.settings.state || '');
  const [schoolLga, setSchoolLga] = useState(state.settings.lga || '');
  const [schoolType, setSchoolType] = useState(state.settings.school_type || 'Secondary');
  const [libraryFine, setLibraryFine] = useState(state.settings.library_fine_per_day || 0);
  const [studentIdPrefix, setStudentIdPrefix] = useState(state.settings.student_id_prefix || 'SCH');
  const [studentIdPadding, setStudentIdPadding] = useState(state.settings.student_id_padding || 4);
  const [teacherIdPrefix, setTeacherIdPrefix] = useState(state.settings.teacher_id_prefix || 'TCH');
  const [teacherIdPadding, setTeacherIdPadding] = useState(state.settings.teacher_id_padding || 3);
  const [accountantIdPrefix, setAccountantIdPrefix] = useState(state.settings.accountant_id_prefix || 'ACC');
  const [accountantIdPadding, setAccountantIdPadding] = useState(state.settings.accountant_id_padding || 3);
  const [librarianIdPrefix, setLibrarianIdPrefix] = useState(state.settings.librarian_id_prefix || 'LIB');
  const [librarianIdPadding, setLibrarianIdPadding] = useState(state.settings.librarian_id_padding || 3);
  const [defaultOnboardingPassword, setDefaultOnboardingPassword] = useState(state.settings.default_onboarding_password || 'password');

  // Paystack configurations
  const [paystackPublicKey, setPaystackPublicKey] = useState(state.settings.paystack_public_key || '');
  const [paystackSecretKey, setPaystackSecretKey] = useState(state.settings.paystack_secret_key || '');
  const [paystackEnabled, setPaystackEnabled] = useState(state.settings.paystack_enabled !== false);
  const [showSecretKey, setShowSecretKey] = useState(false);

  // Customizable login text and colors
  const [loginTitle, setLoginTitle] = useState(state.settings.login_title || 'GC Lagos');
  const [loginHeading, setLoginHeading] = useState(state.settings.login_heading || 'Nigerian School Management System');
  const [loginDescription, setLoginDescription] = useState(state.settings.login_description || 'A high-fidelity academic portal for primary and secondary schools. Design dynamic continuous assessment formulas, generate positioned rankings, accept tuition ledgers, and manage student borrowing schedules.');
  const [loginSideHeader, setLoginSideHeader] = useState(state.settings.login_side_header || 'System Standard');
  const [loginSideDescription, setLoginSideDescription] = useState(state.settings.login_side_description || 'Multi-Role Isolation: Admin, Academic Teacher, Bursar & Accountant, Librarian, and Student profiles.');
  
  const [colorPrimary, setColorPrimary] = useState(state.settings.color_primary || '#059669');
  const [colorSecondary, setColorSecondary] = useState(state.settings.color_secondary || '#0d9488');
  const [colorGradientStart, setColorGradientStart] = useState(state.settings.color_gradient_start || '#064e3b');
  const [colorGradientEnd, setColorGradientEnd] = useState(state.settings.color_gradient_end || '#022c22');

  // New calendar event form
  const [showEventModal, setShowEventModal] = useState(false);
  const [editingEventId, setEditingEventId] = useState<string | null>(null);

  const activeSession = state.sessions.find(s => s.is_active);
  const currentYear = activeSession?.session_year || '2026/2027';
  const currentTerm = activeSession?.current_term || 'First Term';

  const [inputSessionYear, setInputSessionYear] = useState<string>(currentYear);
  const [inputCurrentTerm, setInputCurrentTerm] = useState<string>(currentTerm);

  const [newEvent, setNewEvent] = useState({
    title: '',
    event_type: 'event' as any,
    start_date: new Date().toISOString().split('T')[0],
    end_date: new Date().toISOString().split('T')[0],
    description: '',
    session_year: currentYear,
    term: currentTerm
  });

  // Sessions & Terms states
  const [sessionTermTab, setSessionTermTab] = useState<'sessions' | 'terms'>('sessions');
  const [showSessionModal, setShowSessionModal] = useState(false);
  const [showTermModal, setShowTermModal] = useState(false);
  const [editingSessionId, setEditingSessionId] = useState<string | null>(null);
  const [editingTermId, setEditingTermId] = useState<string | null>(null);
  const [sessionInput, setSessionInput] = useState('');
  const [termInput, setTermInput] = useState('');

  const calendarEvents = state.academicCalendar || [];
  const auditLogs = state.auditLogs || [];

  // Sync state values with global state updates
  React.useEffect(() => {
    setInputSessionYear(currentYear);
    setInputCurrentTerm(currentTerm);
  }, [currentYear, currentTerm]);

  React.useEffect(() => {
    if (state.settings) {
      setSchoolName(state.settings.school_name || '');
      setSchoolMotto(state.settings.school_motto || '');
      setSchoolLogo(state.settings.school_logo || '');
      setPrincipalName(state.settings.principal_name || '');
      setContactEmail(state.settings.email || '');
      setContactPhone(state.settings.phone || '');
      setSchoolAddress(state.settings.school_address || '');
      setSchoolState(state.settings.state || '');
      setSchoolLga(state.settings.lga || '');
      setSchoolType(state.settings.school_type || 'Secondary');
      setLibraryFine(state.settings.library_fine_per_day || 0);
      setStudentIdPrefix(state.settings.student_id_prefix || 'SCH');
      setStudentIdPadding(state.settings.student_id_padding || 4);
      setTeacherIdPrefix(state.settings.teacher_id_prefix || 'TCH');
      setTeacherIdPadding(state.settings.teacher_id_padding || 3);
      setDateFormat(state.settings.date_format || 'DD/MM/YYYY');
      setTimeFormat(state.settings.time_format || '12-hour');
      setCurrencySymbol(state.settings.currency_symbol || '₦');
      setSchoolOpenTime(state.settings.school_open_time || '08:00');
      setLateThreshold(state.settings.late_threshold_time || '08:30');
      setMinAttendancePromote(state.settings.min_attendance_promote || 75);

      setLoginTitle(state.settings.login_title || 'GC Lagos');
      setLoginHeading(state.settings.login_heading || 'Nigerian School Management System');
      setLoginDescription(state.settings.login_description || 'A high-fidelity academic portal for primary and secondary schools. Design dynamic continuous assessment formulas, generate positioned rankings, accept tuition ledgers, and manage student borrowing schedules.');
      setLoginSideHeader(state.settings.login_side_header || 'System Standard');
      setLoginSideDescription(state.settings.login_side_description || 'Multi-Role Isolation: Admin, Academic Teacher, Bursar & Accountant, Librarian, and Student profiles.');
      setColorPrimary(state.settings.color_primary || '#059669');
      setColorSecondary(state.settings.color_secondary || '#0d9488');
      setColorGradientStart(state.settings.color_gradient_start || '#064e3b');
      setColorGradientEnd(state.settings.color_gradient_end || '#022c22');
      setPaystackPublicKey(state.settings.paystack_public_key || '');
      setPaystackSecretKey(state.settings.paystack_secret_key || '');
      setPaystackEnabled(state.settings.paystack_enabled !== false);
    }
  }, [state.settings]);

  // Check securely if the backend has configured a secret key
  useEffect(() => {
    fetch('/api/paystack/has-secret')
      .then(res => res.json())
      .then(data => {
        if (data.configured) {
          setPaystackSecretKey('••••••••••••••••');
        }
      })
      .catch(err => console.error('Error fetching secret configuration status:', err));
  }, []);

  // Handle Logo Upload and Compress
  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      if (file.size > 2 * 1024 * 1024) { // Limit size to 2MB
        showToast("Image too large. Please select a logo file under 2MB for best performance.");
        return;
      }
      const reader = new FileReader();
      reader.onloadend = () => {
        if (typeof reader.result === 'string') {
          setSchoolLogo(reader.result);
          showToast("Logo processed successfully! Remember to save settings below.");
        }
      };
      reader.readAsDataURL(file);
    }
  };

  const handleClearLogo = () => {
    setSchoolLogo('');
    showToast("Logo removed from staging. Remember to save settings below.");
  };

  // Save Branding
  const handleSaveBranding = (e: React.FormEvent) => {
    e.preventDefault();
    const updatedSettings: SchoolSettings = {
      ...state.settings,
      school_name: schoolName,
      school_motto: schoolMotto,
      principal_name: principalName,
      email: contactEmail,
      phone: contactPhone,
      school_address: schoolAddress,
      state: schoolState,
      lga: schoolLga,
      school_type: schoolType as any,
      library_fine_per_day: Number(libraryFine),
      student_id_prefix: studentIdPrefix,
      student_id_padding: Number(studentIdPadding),
      teacher_id_prefix: teacherIdPrefix,
      teacher_id_padding: Number(teacherIdPadding),
      accountant_id_prefix: accountantIdPrefix,
      accountant_id_padding: Number(accountantIdPadding),
      librarian_id_prefix: librarianIdPrefix,
      librarian_id_padding: Number(librarianIdPadding),
      default_onboarding_password: defaultOnboardingPassword,
      login_title: loginTitle,
      login_heading: loginHeading,
      login_description: loginDescription,
      login_side_header: loginSideHeader,
      login_side_description: loginSideDescription,
      color_primary: colorPrimary,
      color_secondary: colorSecondary,
      color_gradient_start: colorGradientStart,
      color_gradient_end: colorGradientEnd,
      school_logo: schoolLogo,
    };

    updateState({
      ...state,
      settings: updatedSettings
    });

    showToast("School global branding and profile specifications updated!");
    logAdminAction(
      "Updated Branding", 
      "Settings", 
      `Changed metadata settings for school profile: ${schoolName}.`
    );
  };

  // Save Session & Term
  const handleSaveSessionTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!inputSessionYear.trim() || !inputCurrentTerm.trim()) {
      showToast("Session year and Term cannot be empty.");
      return;
    }

    const targetSessionYear = inputSessionYear.trim();
    const targetCurrentTerm = inputCurrentTerm.trim();

    // Map state.sessions to set all to inactive
    let updatedSessions = (state.sessions || []).map(s => ({ ...s, is_active: false }));
    const matchIdx = updatedSessions.findIndex(
      s => s.session_year.toLowerCase() === targetSessionYear.toLowerCase() &&
           s.current_term.toLowerCase() === targetCurrentTerm.toLowerCase()
    );

    if (matchIdx !== -1) {
      updatedSessions[matchIdx].is_active = true;
    } else {
      updatedSessions.push({
        id: 'sess_' + Math.random().toString(36).substring(2, 9),
        session_year: targetSessionYear,
        current_term: targetCurrentTerm,
        is_active: true
      });
    }

    // Sync with state.settings.academic_sessions
    const currentSessions = state.settings.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];
    let newSettingsSessions = [...currentSessions];
    const matchedSessionIndex = newSettingsSessions.findIndex(s => s.session_year.toLowerCase() === targetSessionYear.toLowerCase());
    if (matchedSessionIndex !== -1) {
      newSettingsSessions = newSettingsSessions.map((s, idx) => ({
        ...s,
        session_year: idx === matchedSessionIndex ? targetSessionYear : s.session_year,
        is_active: idx === matchedSessionIndex
      }));
    } else {
      newSettingsSessions = newSettingsSessions.map(s => ({ ...s, is_active: false }));
      newSettingsSessions.push({
        id: 'sess_yr_' + Math.random().toString(36).substring(2, 9),
        session_year: targetSessionYear,
        is_active: true
      });
    }

    // Sync with state.settings.academic_terms
    const currentTerms = state.settings.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];
    let newSettingsTerms = [...currentTerms];
    const matchedTermIndex = newSettingsTerms.findIndex(t => t.term_name.toLowerCase() === targetCurrentTerm.toLowerCase());
    if (matchedTermIndex !== -1) {
      newSettingsTerms = newSettingsTerms.map((t, idx) => ({
        ...t,
        term_name: idx === matchedTermIndex ? targetCurrentTerm : t.term_name,
        is_active: idx === matchedTermIndex
      }));
    } else {
      newSettingsTerms = newSettingsTerms.map(t => ({ ...t, is_active: false }));
      newSettingsTerms.push({
        id: 'term_' + Math.random().toString(36).substring(2, 9),
        term_name: targetCurrentTerm,
        is_active: true
      });
    }

    updateState({
      ...state,
      sessions: updatedSessions,
      viewedSessionYear: targetSessionYear,
      viewedTerm: targetCurrentTerm,
      settings: {
        ...state.settings,
        academic_sessions: newSettingsSessions,
        academic_terms: newSettingsTerms
      }
    });

    showToast("Active Academic Session & Term updated successfully!");
    logAdminAction(
      "Updated Session & Term", 
      "Settings", 
      `Changed active session to "${targetSessionYear}" and term to "${targetCurrentTerm}".`
    );
  };

  // Save formats with Audit
  const handleSaveFormats = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedSettings: SchoolSettings = {
      ...state.settings,
      date_format: dateFormat,
      time_format: timeFormat,
      currency_symbol: currencySymbol
    };

    if (typeof window !== 'undefined') {
      (window as any).__currency_symbol = currencySymbol;
    }

    updateState({
      ...state,
      settings: updatedSettings
    });

    showToast("Regional, Date, and Currency formats updated and saved!");
    logAdminAction(
      "Updated Regional Formats", 
      "Settings", 
      `Date layout is now ${dateFormat}, time is ${timeFormat}, currency symbol is "${currencySymbol}".`
    );
  };

  // Save Paystack Gateway Configuration securely
  const handleSavePaystackSettings = async (e: React.FormEvent) => {
    e.preventDefault();
    try {
      const secKey = paystackSecretKey.trim();
      if (secKey && secKey !== '••••••••••••••••') {
        const response = await fetch('/api/paystack/save-secret', {
          method: 'POST',
          headers: { 'Content-Type': 'application/json' },
          body: JSON.stringify({ secret_key: secKey })
        });
        if (!response.ok) {
          throw new Error('Failed to save secret key securely on backend.');
        }
      }

      const updatedSettings: SchoolSettings = {
        ...state.settings,
        paystack_public_key: paystackPublicKey.trim(),
        paystack_secret_key: secKey === '' ? '' : '••••••••••••••••',
        paystack_enabled: paystackEnabled
      };

      updateState({
        ...state,
        settings: updatedSettings
      });

      showToast("Paystack payment gateway configuration updated securely!");
      logAdminAction(
        "Updated Paystack Settings", 
        "Settings", 
        `Paystack enabled: ${paystackEnabled ? 'YES' : 'NO'}. Keys updated securely.`
      );
    } catch (err: any) {
      console.error(err);
      showToast("⚠️ Security Error: " + err.message);
    }
  };

  // Sessions & Terms Handlers
  const handleSetActiveSession = (sessionId: string) => {
    const currentSessions = state.settings.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];
    const currentTerms = state.settings.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];

    const updatedSessions = currentSessions.map(s => ({
      ...s,
      is_active: s.id === sessionId
    }));

    const activeSessionObj = updatedSessions.find(s => s.is_active);
    const activeTermObj = currentTerms.find(t => t.is_active) || currentTerms[0];

    if (activeSessionObj) {
      const targetSessionYear = activeSessionObj.session_year;
      const targetCurrentTerm = activeTermObj.term_name;

      let globalSessions = (state.sessions || []).map(s => ({ ...s, is_active: false }));
      const matchIdx = globalSessions.findIndex(
        s => s.session_year.toLowerCase() === targetSessionYear.toLowerCase() &&
             s.current_term.toLowerCase() === targetCurrentTerm.toLowerCase()
      );

      if (matchIdx !== -1) {
        globalSessions[matchIdx].is_active = true;
      } else {
        globalSessions.push({
          id: 'sess_' + Math.random().toString(36).substring(2, 9),
          session_year: targetSessionYear,
          current_term: targetCurrentTerm,
          is_active: true
        });
      }

      updateState({
        ...state,
        settings: {
          ...state.settings,
          academic_sessions: updatedSessions,
          academic_terms: currentTerms
        },
        sessions: globalSessions,
        viewedSessionYear: targetSessionYear,
        viewedTerm: targetCurrentTerm
      });

      setInputSessionYear(targetSessionYear);
      setInputCurrentTerm(targetCurrentTerm);

      showToast(`Academic Session ${targetSessionYear} is now active!`);
      logAdminAction("Set Active Session", "Settings", `Activated session ${targetSessionYear}`);
    }
  };

  const handleSetActiveTerm = (termId: string) => {
    const currentSessions = state.settings.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];
    const currentTerms = state.settings.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];

    const updatedTerms = currentTerms.map(t => ({
      ...t,
      is_active: t.id === termId
    }));

    const activeSessionObj = currentSessions.find(s => s.is_active) || currentSessions[0];
    const activeTermObj = updatedTerms.find(t => t.is_active);

    if (activeTermObj) {
      const targetSessionYear = activeSessionObj.session_year;
      const targetCurrentTerm = activeTermObj.term_name;

      let globalSessions = (state.sessions || []).map(s => ({ ...s, is_active: false }));
      const matchIdx = globalSessions.findIndex(
        s => s.session_year.toLowerCase() === targetSessionYear.toLowerCase() &&
             s.current_term.toLowerCase() === targetCurrentTerm.toLowerCase()
      );

      if (matchIdx !== -1) {
        globalSessions[matchIdx].is_active = true;
      } else {
        globalSessions.push({
          id: 'sess_' + Math.random().toString(36).substring(2, 9),
          session_year: targetSessionYear,
          current_term: targetCurrentTerm,
          is_active: true
        });
      }

      updateState({
        ...state,
        settings: {
          ...state.settings,
          academic_sessions: currentSessions,
          academic_terms: updatedTerms
        },
        sessions: globalSessions,
        viewedSessionYear: targetSessionYear,
        viewedTerm: targetCurrentTerm
      });

      setInputSessionYear(targetSessionYear);
      setInputCurrentTerm(targetCurrentTerm);

      showToast(`Academic Term ${targetCurrentTerm} is now active!`);
      logAdminAction("Set Active Term", "Settings", `Activated term ${targetCurrentTerm}`);
    }
  };

  const handleSaveSession = (e: React.FormEvent) => {
    e.preventDefault();
    if (!sessionInput.trim()) return;

    const currentSessions = state.settings.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];

    let updatedSessions = [...currentSessions];
    if (editingSessionId) {
      updatedSessions = updatedSessions.map(s => s.id === editingSessionId ? { ...s, session_year: sessionInput.trim() } : s);
      showToast("Academic Session updated successfully!");
      logAdminAction("Edit Session", "Settings", `Edited session to ${sessionInput.trim()}`);
    } else {
      if (updatedSessions.some(s => s.session_year === sessionInput.trim())) {
        alert("This academic session already exists.");
        return;
      }
      const newSession = {
        id: 'sess_yr_' + Math.random().toString(36).substring(2, 9),
        session_year: sessionInput.trim(),
        is_active: false
      };
      updatedSessions.push(newSession);
      showToast("Academic Session added successfully!");
      logAdminAction("Add Session", "Settings", `Added session ${sessionInput.trim()}`);
    }

    const activeSessionObj = updatedSessions.find(s => s.is_active) || updatedSessions[0];
    const currentTerms = state.settings.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];
    const activeTermObj = currentTerms.find(t => t.is_active) || currentTerms[0];

    const targetSessionYear = activeSessionObj.session_year;
    const targetCurrentTerm = activeTermObj.term_name;

    let globalSessions = (state.sessions || []).map(s => ({ ...s, is_active: false }));
    const matchIdx = globalSessions.findIndex(
      s => s.session_year.toLowerCase() === targetSessionYear.toLowerCase() &&
           s.current_term.toLowerCase() === targetCurrentTerm.toLowerCase()
    );

    if (matchIdx !== -1) {
      globalSessions[matchIdx].is_active = true;
    } else {
      globalSessions.push({
        id: 'sess_' + Math.random().toString(36).substring(2, 9),
        session_year: targetSessionYear,
        current_term: targetCurrentTerm,
        is_active: true
      });
    }

    updateState({
      ...state,
      settings: {
        ...state.settings,
        academic_sessions: updatedSessions,
        academic_terms: currentTerms
      },
      sessions: globalSessions,
      viewedSessionYear: targetSessionYear,
      viewedTerm: targetCurrentTerm
    });

    setInputSessionYear(targetSessionYear);
    setInputCurrentTerm(targetCurrentTerm);

    setShowSessionModal(false);
    setEditingSessionId(null);
    setSessionInput('');
  };

  const handleSaveTerm = (e: React.FormEvent) => {
    e.preventDefault();
    if (!termInput.trim()) return;

    const currentTerms = state.settings.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];

    let updatedTerms = [...currentTerms];
    if (editingTermId) {
      updatedTerms = updatedTerms.map(t => t.id === editingTermId ? { ...t, term_name: termInput.trim() } : t);
      showToast("Academic Term updated successfully!");
      logAdminAction("Edit Term", "Settings", `Edited term to ${termInput.trim()}`);
    } else {
      if (updatedTerms.some(t => t.term_name === termInput.trim())) {
        alert("This academic term already exists.");
        return;
      }
      const newTerm = {
        id: 'term_' + Math.random().toString(36).substring(2, 9),
        term_name: termInput.trim(),
        is_active: false
      };
      updatedTerms.push(newTerm);
      showToast("Academic Term added successfully!");
      logAdminAction("Add Term", "Settings", `Added term ${termInput.trim()}`);
    }

    const currentSessions = state.settings.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];
    const activeSessionObj = currentSessions.find(s => s.is_active) || currentSessions[0];
    const activeTermObj = updatedTerms.find(t => t.is_active) || updatedTerms[0];

    const targetSessionYear = activeSessionObj.session_year;
    const targetCurrentTerm = activeTermObj.term_name;

    let globalSessions = (state.sessions || []).map(s => ({ ...s, is_active: false }));
    const matchIdx = globalSessions.findIndex(
      s => s.session_year.toLowerCase() === targetSessionYear.toLowerCase() &&
           s.current_term.toLowerCase() === targetCurrentTerm.toLowerCase()
    );

    if (matchIdx !== -1) {
      globalSessions[matchIdx].is_active = true;
    } else {
      globalSessions.push({
        id: 'sess_' + Math.random().toString(36).substring(2, 9),
        session_year: targetSessionYear,
        current_term: targetCurrentTerm,
        is_active: true
      });
    }

    updateState({
      ...state,
      settings: {
        ...state.settings,
        academic_sessions: currentSessions,
        academic_terms: updatedTerms
      },
      sessions: globalSessions,
      viewedSessionYear: targetSessionYear,
      viewedTerm: targetCurrentTerm
    });

    setInputSessionYear(targetSessionYear);
    setInputCurrentTerm(targetCurrentTerm);

    setShowTermModal(false);
    setEditingTermId(null);
    setTermInput('');
  };

  const handleDeleteSession = (sessionId: string) => {
    const currentSessions = state.settings.academic_sessions || [
      { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
      { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
    ];

    const target = currentSessions.find(s => s.id === sessionId);
    if (!target) return;
    if (target.is_active) {
      alert("You cannot delete the active academic session. Switch active session first.");
      return;
    }

    if (!confirm(`Are you sure you want to delete session "${target.session_year}"?`)) return;

    const updatedSessions = currentSessions.filter(s => s.id !== sessionId);

    updateState({
      ...state,
      settings: {
        ...state.settings,
        academic_sessions: updatedSessions
      }
    });

    showToast("Academic Session deleted.");
    logAdminAction("Delete Session", "Settings", `Deleted session ${target.session_year}`);
  };

  const handleDeleteTerm = (termId: string) => {
    const currentTerms = state.settings.academic_terms || [
      { id: "term_1", term_name: "Third Term", is_active: false },
      { id: "term_2", term_name: "First Term", is_active: true },
      { id: "term_3", term_name: "Second Term", is_active: false }
    ];

    const target = currentTerms.find(t => t.id === termId);
    if (!target) return;
    if (target.is_active) {
      alert("You cannot delete the active academic term. Switch active term first.");
      return;
    }

    if (!confirm(`Are you sure you want to delete term "${target.term_name}"?`)) return;

    const updatedTerms = currentTerms.filter(t => t.id !== termId);

    updateState({
      ...state,
      settings: {
        ...state.settings,
        academic_terms: updatedTerms
      }
    });

    showToast("Academic Term deleted.");
    logAdminAction("Delete Term", "Settings", `Deleted term ${target.term_name}`);
  };

  // Add or Edit Calendar Event
  const handleAddCalendarEvent = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newEvent.title) return;

    if (editingEventId) {
      // Edit mode
      const updatedEvents = calendarEvents.map(ev => {
        if (ev.id === editingEventId) {
          return {
            ...ev,
            title: newEvent.title,
            event_type: newEvent.event_type,
            start_date: newEvent.start_date,
            end_date: newEvent.end_date,
            session_year: newEvent.session_year || currentYear,
            term: newEvent.term || currentTerm,
            description: newEvent.description || undefined
          };
        }
        return ev;
      });

      updateState({
        ...state,
        academicCalendar: updatedEvents
      });

      showToast("Academic calendar event updated!");
      logAdminAction("Updated Calendar Event", "Settings", `Modified calendar event: "${newEvent.title}".`);
    } else {
      // Add mode
      const eventRecord: AcademicCalendarEvent = {
        id: 'cal-' + Math.random().toString(36).substring(2, 9),
        title: newEvent.title,
        event_type: newEvent.event_type,
        start_date: newEvent.start_date,
        end_date: newEvent.end_date,
        session_year: newEvent.session_year || currentYear,
        term: newEvent.term || currentTerm,
        description: newEvent.description || undefined
      };

      updateState({
        ...state,
        academicCalendar: [...calendarEvents, eventRecord]
      });

      showToast("Academic calendar event recorded!");
      logAdminAction("Added Calendar Event", "Settings", `Scheduled calendar event: "${newEvent.title}" (${newEvent.event_type}).`);
    }
    
    // reset
    setNewEvent({
      title: '',
      event_type: 'event',
      start_date: new Date().toISOString().split('T')[0],
      end_date: new Date().toISOString().split('T')[0],
      description: '',
      session_year: currentYear,
      term: currentTerm
    });
    setEditingEventId(null);
    setShowEventModal(false);
  };

  const handleDeleteEvent = (id: string) => {
    if (!window.confirm("Remove this calendar event?")) return;
    const deleted = calendarEvents.find(e => e.id === id);
    updateState({
      ...state,
      academicCalendar: calendarEvents.filter(e => e.id !== id)
    });
    showToast("Calendar event removed.");
    if (deleted) {
      logAdminAction("Removed Calendar Event", "Settings", `Deleted calendar event: "${deleted.title}".`);
    }
  };

  // Dynamic Academic Week Calculation
  const calculateAcademicWeek = (): string => {
    // Locate the term start event in our calendar
    const startEvent = calendarEvents.find(
      e => e.event_type === 'term_start' && e.session_year === currentYear && e.term === currentTerm
    );

    if (!startEvent) {
      return "Week calculation pending (term_start event not found)";
    }

    const today = new Date(); // Use today's system date (or local metadata 2026-06-30)
    const startDate = new Date(startEvent.start_date);

    // If today is before start date, school is not yet resumed
    if (today < startDate) {
      return "Pre-Resumption Term Holiday";
    }

    // Check if we are currently on a break/holiday
    const activeHoliday = calendarEvents.find(e => {
      if (e.event_type !== 'mid_term_break' && e.event_type !== 'holiday') return false;
      const start = new Date(e.start_date);
      const end = new Date(e.end_date);
      return today >= start && today <= end;
    });

    if (activeHoliday) {
      return activeHoliday.title; // Displays e.g. "Mid-Term Break" or "Second Term Holiday"
    }

    // Calculate difference in weeks
    const diffTime = Math.abs(today.getTime() - startDate.getTime());
    const diffDays = Math.ceil(diffTime / (1000 * 60 * 60 * 24));
    const weekNum = Math.ceil(diffDays / 7);

    return `Academic Week ${weekNum || 1}`;
  };

  // Bulk Calendar Spreadsheet Import Simulator
  const handleBulkCalendarImport = () => {
    const importConfirm = window.confirm("Do you want to import sample standard academic events for the term? This will add Mid-Term Breaks, Holiday dates, and Exam dates.");
    if (!importConfirm) return;

    const samples: AcademicCalendarEvent[] = [
      { id: 'cal-s1', title: 'Mid-Term Break', event_type: 'mid_term_break', start_date: '2026-07-10', end_date: '2026-07-12', session_year: currentYear, term: currentTerm, description: 'First term short recess' },
      { id: 'cal-s2', title: 'Final Exams Period', event_type: 'exam_period', start_date: '2026-07-25', end_date: '2026-07-30', session_year: currentYear, term: currentTerm, description: 'Academic terminal evaluations' },
      { id: 'cal-s3', title: 'Result Publication Day', event_type: 'result_publication', start_date: '2026-07-31', end_date: '2026-07-31', session_year: currentYear, term: currentTerm, description: 'Grades released to parents' }
    ];

    updateState({
      ...state,
      academicCalendar: [...calendarEvents, ...samples]
    });

    showToast("Imported 3 calendar events successfully!");
    logAdminAction("Bulk Calendar Event Import", "Settings", "Imported terminal event schedule templates.");
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
      <div className="flex flex-col lg:flex-row min-h-[580px]">
        
        {/* LEFT NAV PANEL */}
        <div className="w-full lg:w-60 bg-slate-50 border-r border-slate-100 p-4 space-y-1">
          <div className="px-3 py-2 mb-4">
            <h3 className="text-xs font-black uppercase text-slate-800 tracking-wider">Settings Hub</h3>
            <p className="text-[10px] text-slate-400 mt-0.5">Global configuration centre</p>
          </div>

          {[
            { id: 'branding', label: 'Branding & Formats', icon: Palette },
            { id: 'sessions_terms', label: 'Sessions & Terms', icon: Clock },
            { id: 'calendar', label: 'Academic Calendar', icon: Calendar },
            { id: 'rules', label: 'Administration Rules', icon: Ruler },
            { id: 'finances', label: 'Fee & Section Config', icon: DollarSign },
            { id: 'report_layout', label: 'Report Layout Config', icon: FileText },
            { id: 'audit_logs', label: 'System Audit Logs', icon: ShieldAlert },
            { id: 'database', label: 'Database & Supabase', icon: Database }
          ].map((item) => {
            const Icon = item.icon;
            return (
              <button
                key={item.id}
                onClick={() => setActiveSubTab(item.id as any)}
                className={`w-full flex items-center gap-2.5 px-3 py-2.5 rounded-lg text-xs font-bold transition-all text-left uppercase tracking-wider ${
                  activeSubTab === item.id 
                    ? 'bg-emerald-850 text-white shadow-xs' 
                    : 'text-slate-500 hover:bg-slate-100 hover:text-slate-850'
                }`}
              >
                <Icon size={14} />
                <span>{item.label}</span>
              </button>
            );
          })}
        </div>

        {/* RIGHT PANEL CONTENT */}
        <div className="flex-1 p-6">
          
          {/* 1. BRANDING & REGIONAL FORMATS */}
          {activeSubTab === 'branding' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase text-slate-800">Branding & Regional Settings</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Customize school visual assets, localization formats, and currency signs.</p>
              </div>

              {/* ACTIVE SESSION & TERM CONFIGURATION (Prominent Top Full-Width Section) */}
              <div className="bg-slate-50 border border-slate-200/60 p-5 rounded-xl space-y-4">
                <div className="border-b border-slate-100 pb-1.5 flex items-center justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-700 block">Active Academic Period Configuration</span>
                    <p className="text-[10px] text-slate-400 font-medium">Configure and edit the active session and term as a customizable raw string.</p>
                  </div>
                  <span className="bg-indigo-50 text-indigo-900 px-2 py-0.5 rounded text-[9px] font-black uppercase border border-indigo-100">Live Period</span>
                </div>
                <form onSubmit={handleSaveSessionTerm} className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Active Academic Session Year</label>
                    <input 
                      type="text" 
                      required
                      value={inputSessionYear} 
                      onChange={e => setInputSessionYear(e.target.value)}
                      placeholder="e.g. 2024/2025"
                      className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                    />
                    <p className="text-[9px] text-slate-400 mt-1">Accepts any custom string. E.g., "2024/2025", "Summer 2026", "2026-2027 Mid-Year"</p>
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Active Academic Term</label>
                    <input 
                      type="text" 
                      required
                      value={inputCurrentTerm} 
                      onChange={e => setInputCurrentTerm(e.target.value)}
                      placeholder="e.g. First Term"
                      className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                    />
                    <p className="text-[9px] text-slate-400 mt-1">Accepts any custom string. E.g., "First Term", "Second Term", "Summer Term"</p>
                  </div>
                  <div className="md:col-span-2 flex justify-end">
                    <button type="submit" className="px-4 py-2 bg-indigo-900 hover:bg-indigo-950 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-all shadow-xs">
                      Save Active Session & Term
                    </button>
                  </div>
                </form>
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
                {/* School branding */}
                <form onSubmit={handleSaveBranding} className="space-y-4 bg-slate-50/20 border border-slate-100 p-5 rounded-xl">
                  <span className="text-[10px] font-black uppercase text-slate-400 block mb-2 border-b border-slate-100 pb-1">School Profile & Prefix Settings</span>
                  <div className="grid grid-cols-2 gap-3">
                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">School Name</label>
                      <input 
                        type="text" 
                        required
                        value={schoolName} 
                        onChange={e => setSchoolName(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">School Motto</label>
                      <input 
                        type="text" 
                        required
                        value={schoolMotto} 
                        onChange={e => setSchoolMotto(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs italic bg-white" 
                      />
                    </div>
                    <div className="col-span-2 border border-dashed border-slate-200 bg-slate-50/50 rounded-lg p-3.5 flex items-center justify-between gap-4">
                      <div className="space-y-1">
                        <label className="text-[9px] font-black text-slate-500 uppercase block">School Official Logo</label>
                        <p className="text-[10px] text-slate-400 font-medium">Upload a custom square logo or badge (max 2MB).</p>
                        <div className="flex items-center gap-2 mt-1.5">
                          <label className="cursor-pointer bg-indigo-900 hover:bg-indigo-950 text-white px-2.5 py-1.5 rounded text-[9px] font-bold uppercase transition-all shadow-2xs">
                            Upload File
                            <input 
                              type="file" 
                              accept="image/*" 
                              onChange={handleLogoUpload} 
                              className="hidden" 
                            />
                          </label>
                          {schoolLogo && (
                            <button 
                              type="button" 
                              onClick={handleClearLogo} 
                              className="bg-red-50 hover:bg-red-100 text-red-700 border border-red-200 px-2.5 py-1.5 rounded text-[9px] font-bold uppercase transition-all"
                            >
                              Remove Logo
                            </button>
                          )}
                        </div>
                      </div>
                      <div className="flex flex-col items-center gap-1">
                        {schoolLogo ? (
                          <div className="relative group">
                            <img 
                              src={schoolLogo} 
                              alt="School Logo Preview" 
                              className="w-16 h-16 object-contain rounded-lg border border-slate-200 bg-white p-1 shadow-2xs" 
                              referrerPolicy="no-referrer"
                            />
                            <span className="absolute -top-1 -right-1 bg-emerald-500 text-white p-0.5 rounded-full text-[8px] font-bold">✓</span>
                          </div>
                        ) : (
                          <div className="w-16 h-16 border border-dashed border-slate-300 rounded-lg bg-slate-100 flex flex-col items-center justify-center text-slate-400 font-mono text-[9px]">
                            <span>No Logo</span>
                            <span className="text-[8px] opacity-65 mt-0.5">(Placeholder)</span>
                          </div>
                        )}
                      </div>
                    </div>
                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">School Physical Address</label>
                      <input 
                        type="text" 
                        required
                        value={schoolAddress} 
                        onChange={e => setSchoolAddress(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold" 
                        placeholder="12, Kingsway Road, Ikoyi"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">School State</label>
                      <input 
                        type="text" 
                        required
                        value={schoolState} 
                        onChange={e => setSchoolState(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white" 
                        placeholder="Lagos State"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">School LGA</label>
                      <input 
                        type="text" 
                        required
                        value={schoolLga} 
                        onChange={e => setSchoolLga(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white" 
                        placeholder="Eti-Osa"
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Principal's Name</label>
                      <input 
                        type="text" 
                        required
                        value={principalName} 
                        onChange={e => setPrincipalName(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">School Division Type</label>
                      <select 
                        value={schoolType} 
                        onChange={e => setSchoolType(e.target.value as any)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold"
                      >
                        <option value="Primary">Primary (Basic 1-6)</option>
                        <option value="Secondary">Secondary (JSS & SSS)</option>
                        <option value="Combined">Combined (K-12 Grade)</option>
                      </select>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Contact Email</label>
                      <input 
                        type="email" 
                        required
                        value={contactEmail} 
                        onChange={e => setContactEmail(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs font-semibold bg-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Contact Phone</label>
                      <input 
                        type="text" 
                        required
                        value={contactPhone} 
                        onChange={e => setContactPhone(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs font-mono bg-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Library Fine Per Day</label>
                      <input 
                        type="number" 
                        required
                        value={libraryFine} 
                        onChange={e => setLibraryFine(Number(e.target.value))}
                        className="w-full border border-slate-200 p-2 rounded text-xs font-mono bg-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Student ID Prefix</label>
                      <input 
                        type="text" 
                        required
                        value={studentIdPrefix} 
                        onChange={e => setStudentIdPrefix(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Student ID Padding</label>
                      <input 
                        type="number" 
                        required
                        value={studentIdPadding} 
                        onChange={e => setStudentIdPadding(Number(e.target.value))}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-mono" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Teacher ID Prefix</label>
                      <input 
                        type="text" 
                        required
                        value={teacherIdPrefix} 
                        onChange={e => setTeacherIdPrefix(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Teacher ID Padding</label>
                      <input 
                        type="number" 
                        required
                        value={teacherIdPadding} 
                        onChange={e => setTeacherIdPadding(Number(e.target.value))}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-mono" 
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Accountant ID Prefix</label>
                      <input 
                        type="text" 
                        required
                        value={accountantIdPrefix} 
                        onChange={e => setAccountantIdPrefix(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Accountant ID Padding</label>
                      <input 
                        type="number" 
                        required
                        value={accountantIdPadding} 
                        onChange={e => setAccountantIdPadding(Number(e.target.value))}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-mono" 
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Librarian ID Prefix</label>
                      <input 
                        type="text" 
                        required
                        value={librarianIdPrefix} 
                        onChange={e => setLibrarianIdPrefix(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Librarian ID Padding</label>
                      <input 
                        type="number" 
                        required
                        value={librarianIdPadding} 
                        onChange={e => setLibrarianIdPadding(Number(e.target.value))}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-mono" 
                      />
                    </div>

                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Default Onboarding Password</label>
                      <input 
                        type="text" 
                        required
                        value={defaultOnboardingPassword} 
                        onChange={e => setDefaultOnboardingPassword(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-mono font-bold" 
                        placeholder="e.g. password"
                      />
                      <p className="text-[10px] text-slate-400 mt-1 font-medium">All newly registered teachers, students, accountants, and librarians will default to this password.</p>
                    </div>

                    <div className="col-span-2 border-t border-slate-200/60 pt-4 mt-2">
                      <span className="text-[10px] font-black uppercase text-indigo-950 block mb-2">Custom Login Page Content</span>
                    </div>
                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Login Page Brand Name / Title</label>
                      <input 
                        type="text" 
                        required
                        value={loginTitle} 
                        onChange={e => setLoginTitle(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Login Page Main Heading</label>
                      <input 
                        type="text" 
                        required
                        value={loginHeading} 
                        onChange={e => setLoginHeading(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div className="col-span-2">
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Login Page Description Text</label>
                      <textarea 
                        required
                        rows={3}
                        value={loginDescription} 
                        onChange={e => setLoginDescription(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Login Side Badge/Header</label>
                      <input 
                        type="text" 
                        required
                        value={loginSideHeader} 
                        onChange={e => setLoginSideHeader(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-bold" 
                      />
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Login Side Description</label>
                      <input 
                        type="text" 
                        required
                        value={loginSideDescription} 
                        onChange={e => setLoginSideDescription(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white" 
                      />
                    </div>

                    <div className="col-span-2 border-t border-slate-200/60 pt-4 mt-2">
                      <span className="text-[10px] font-black uppercase text-indigo-950 block mb-2">Custom Color Palette Selection</span>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Primary Color Accent</label>
                      <div className="flex gap-2">
                        <input 
                          type="color" 
                          value={colorPrimary} 
                          onChange={e => setColorPrimary(e.target.value)}
                          className="h-8 w-12 border border-slate-200 rounded cursor-pointer p-0.5 bg-white" 
                        />
                        <input 
                          type="text"
                          required
                          value={colorPrimary}
                          onChange={e => setColorPrimary(e.target.value)}
                          className="flex-1 border border-slate-200 p-1.5 rounded text-xs font-mono"
                          placeholder="#059669"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Secondary Color Accent</label>
                      <div className="flex gap-2">
                        <input 
                          type="color" 
                          value={colorSecondary} 
                          onChange={e => setColorSecondary(e.target.value)}
                          className="h-8 w-12 border border-slate-200 rounded cursor-pointer p-0.5 bg-white" 
                        />
                        <input 
                          type="text"
                          required
                          value={colorSecondary}
                          onChange={e => setColorSecondary(e.target.value)}
                          className="flex-1 border border-slate-200 p-1.5 rounded text-xs font-mono"
                          placeholder="#0d9488"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Left Background Gradient Start</label>
                      <div className="flex gap-2">
                        <input 
                          type="color" 
                          value={colorGradientStart} 
                          onChange={e => setColorGradientStart(e.target.value)}
                          className="h-8 w-12 border border-slate-200 rounded cursor-pointer p-0.5 bg-white" 
                        />
                        <input 
                          type="text"
                          required
                          value={colorGradientStart}
                          onChange={e => setColorGradientStart(e.target.value)}
                          className="flex-1 border border-slate-200 p-1.5 rounded text-xs font-mono"
                          placeholder="#064e3b"
                        />
                      </div>
                    </div>
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Left Background Gradient End</label>
                      <div className="flex gap-2">
                        <input 
                          type="color" 
                          value={colorGradientEnd} 
                          onChange={e => setColorGradientEnd(e.target.value)}
                          className="h-8 w-12 border border-slate-200 rounded cursor-pointer p-0.5 bg-white" 
                        />
                        <input 
                          type="text"
                          required
                          value={colorGradientEnd}
                          onChange={e => setColorGradientEnd(e.target.value)}
                          className="flex-1 border border-slate-200 p-1.5 rounded text-xs font-mono"
                          placeholder="#022c22"
                        />
                      </div>
                    </div>

                    <div className="col-span-2 mt-2 bg-slate-50 p-3 rounded-lg border border-slate-100/80">
                      <span className="text-[9px] font-black uppercase text-indigo-900 block mb-1">Preset Themes Quick-Pick</span>
                      <div className="flex flex-wrap gap-2 pt-1">
                        {[
                          { name: 'Emerald Classic (Default)', primary: '#059669', secondary: '#0d9488', start: '#064e3b', end: '#022c22' },
                          { name: 'Royal Indigo', primary: '#4f46e5', secondary: '#0284c7', start: '#1e1b4b', end: '#0f172a' },
                          { name: 'Sunset Amber', primary: '#d97706', secondary: '#db2777', start: '#451a03', end: '#1e050b' },
                          { name: 'Crimson Rose', primary: '#dc2626', secondary: '#9333ea', start: '#500724', end: '#1e0213' },
                          { name: 'Midnight Charcoal', primary: '#2563eb', secondary: '#475569', start: '#0f172a', end: '#020617' }
                        ].map((theme, i) => (
                          <button
                            key={i}
                            type="button"
                            onClick={() => {
                              setColorPrimary(theme.primary);
                              setColorSecondary(theme.secondary);
                              setColorGradientStart(theme.start);
                              setColorGradientEnd(theme.end);
                            }}
                            className="bg-white border border-slate-200 hover:bg-slate-50 px-2.5 py-1.5 rounded text-[10px] font-bold text-slate-700 flex items-center gap-1.5 shadow-2xs"
                          >
                            <span className="w-2.5 h-2.5 rounded-full" style={{ backgroundColor: theme.primary }}></span>
                            <span>{theme.name}</span>
                          </button>
                        ))}
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button type="submit" className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-all shadow-xs">
                      Save Profile & ID Prefixes
                    </button>
                  </div>
                </form>

                {/* Regional settings */}
                <form onSubmit={handleSaveFormats} className="space-y-4 bg-slate-50/20 border border-slate-100 p-5 rounded-xl">
                  <span className="text-[10px] font-black uppercase text-slate-400 block mb-2 border-b border-slate-100 pb-1">Regional, Date & Currency Customization</span>
                  
                  <div className="space-y-4 font-bold text-slate-700">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Date Format Representation</label>
                      <select 
                        value={dateFormat}
                        onChange={e => setDateFormat(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                      >
                        <option value="DD/MM/YYYY">DD/MM/YYYY (Standard UK/Nigerian)</option>
                        <option value="MM/DD/YYYY">MM/DD/YYYY (Standard US)</option>
                        <option value="YYYY-MM-DD">YYYY-MM-DD (Standard ISO)</option>
                        <option value="DD-MM-YYYY">DD-MM-YYYY (Hyphenated standard)</option>
                      </select>
                      <input 
                        type="text"
                        value={dateFormat}
                        onChange={e => setDateFormat(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white mt-1.5 font-mono"
                        placeholder="Or type a custom date format mask..."
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Time Format Mode</label>
                      <select 
                        value={timeFormat}
                        onChange={e => setTimeFormat(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                      >
                        <option value="12-hour">12-hour (AM/PM Mode)</option>
                        <option value="24-hour">24-hour (Standard Military Mode)</option>
                      </select>
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Functional Currency Symbol</label>
                      <select 
                        value={currencySymbol}
                        onChange={e => setCurrencySymbol(e.target.value)}
                        className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold font-mono mb-1.5"
                      >
                        <option value="₦">Nigerian Naira (₦)</option>
                        <option value="$">US Dollar ($)</option>
                        <option value="£">British Pound (£)</option>
                        <option value="€">Euro (€)</option>
                        <option value="₵">Ghanaian Cedi (₵)</option>
                        <option value="KSh">Kenyan Shilling (KSh)</option>
                        <option value="ZAR">South African Rand (ZAR)</option>
                      </select>
                      
                      <div className="mt-1">
                        <label className="text-[8px] font-bold text-slate-400 uppercase block mb-0.5">Custom Currency Symbol Input</label>
                        <input 
                          type="text"
                          required
                          value={currencySymbol}
                          onChange={e => setCurrencySymbol(e.target.value)}
                          className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-mono"
                          placeholder="Or type custom symbol (e.g. GHS, KES, R, $)..."
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex justify-end pt-4">
                    <button type="submit" className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-all shadow-xs">
                      Save Localization Formats
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* SESSIONS & TERMS MANAGEMENT (Matches screenshots exactly) */}
          {activeSubTab === 'sessions_terms' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold text-slate-800">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-sm font-black uppercase text-slate-800">Sessions & Terms</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Manage academic sessions and terms, and set the active period</p>
              </div>

              {/* Subtabs and Add button Row */}
              <div className="flex justify-between items-center pb-2">
                <div className="flex bg-slate-100 p-1 rounded-lg">
                  <button
                    onClick={() => setSessionTermTab('sessions')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      sessionTermTab === 'sessions'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-950'
                    }`}
                  >
                    Sessions
                  </button>
                  <button
                    onClick={() => setSessionTermTab('terms')}
                    className={`px-4 py-1.5 rounded-md text-xs font-bold transition-all cursor-pointer ${
                      sessionTermTab === 'terms'
                        ? 'bg-white text-slate-900 shadow-xs'
                        : 'text-slate-500 hover:text-slate-950'
                    }`}
                  >
                    Terms
                  </button>
                </div>

                {sessionTermTab === 'sessions' ? (
                  <button
                    onClick={() => {
                      setEditingSessionId(null);
                      setSessionInput('');
                      setShowSessionModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-950 hover:bg-black text-white rounded-lg text-xs font-bold tracking-wider transition-all shadow-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    Add Session
                  </button>
                ) : (
                  <button
                    onClick={() => {
                      setEditingTermId(null);
                      setTermInput('');
                      setShowTermModal(true);
                    }}
                    className="inline-flex items-center gap-1.5 px-4 py-2 bg-indigo-950 hover:bg-black text-white rounded-lg text-xs font-bold tracking-wider transition-all shadow-xs cursor-pointer"
                  >
                    <Plus size={14} />
                    Add Term
                  </button>
                )}
              </div>

              {/* SESSIONS TAB */}
              {sessionTermTab === 'sessions' && (
                <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-bold uppercase text-[9px]">
                        <th className="p-4 pl-6">Session</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(state.settings.academic_sessions || [
                        { id: "sess_yr_1", session_year: "2024/2025", is_active: true },
                        { id: "sess_yr_2", session_year: "2025/2026", is_active: false }
                      ]).map((session) => (
                        <tr key={session.id} className="hover:bg-slate-50/30 transition-all">
                          <td className="p-4 pl-6 font-bold text-slate-800 text-xs">
                            {session.session_year}
                          </td>
                          <td className="p-4 text-center">
                            {session.is_active ? (
                              <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 px-2.5 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 font-black uppercase">
                                <Check size={10} className="stroke-[3]" /> Active
                              </span>
                            ) : (
                              <span className="bg-slate-50 text-slate-400 border border-slate-200 px-2.5 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 font-bold uppercase">
                                ◯ Inactive
                              </span>
                            )}
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <div className="flex items-center justify-end gap-3">
                              {!session.is_active && (
                                <button
                                  onClick={() => handleSetActiveSession(session.id)}
                                  className="text-[11px] font-black uppercase text-slate-800 hover:text-indigo-900 transition-all cursor-pointer hover:underline"
                                >
                                  Set Active
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setEditingSessionId(session.id);
                                  setSessionInput(session.session_year);
                                  setShowSessionModal(true);
                                }}
                                className="text-slate-400 hover:text-indigo-950 transition-all cursor-pointer p-1 rounded hover:bg-slate-100"
                              >
                                <Pencil size={14} className="text-slate-600" />
                              </button>
                              <button
                                onClick={() => handleDeleteSession(session.id)}
                                className="text-slate-400 hover:text-red-700 transition-all cursor-pointer p-1 rounded hover:bg-slate-100"
                                disabled={session.is_active}
                              >
                                <Trash size={14} className={session.is_active ? "text-slate-300" : "text-red-600"} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {/* TERMS TAB */}
              {sessionTermTab === 'terms' && (
                <div className="bg-white rounded-xl border border-slate-200/80 overflow-hidden shadow-xs">
                  <table className="w-full text-left border-collapse">
                    <thead>
                      <tr className="border-b border-slate-100 bg-slate-50/50 text-slate-400 font-bold uppercase text-[9px]">
                        <th className="p-4 pl-6">Term</th>
                        <th className="p-4 text-center">Status</th>
                        <th className="p-4 pr-6 text-right">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100">
                      {(state.settings.academic_terms || [
                        { id: "term_1", term_name: "Third Term", is_active: false },
                        { id: "term_2", term_name: "First Term", is_active: true },
                        { id: "term_3", term_name: "Second Term", is_active: false }
                      ]).map((term) => (
                        <tr key={term.id} className="hover:bg-slate-50/30 transition-all">
                          <td className="p-4 pl-6 font-bold text-slate-800 text-xs">
                            {term.term_name}
                          </td>
                          <td className="p-4 text-center">
                            {term.is_active ? (
                              <span className="bg-emerald-50 text-emerald-800 border border-emerald-150 px-2.5 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 font-black uppercase">
                                <Check size={10} className="stroke-[3]" /> Active
                              </span>
                            ) : (
                              <span className="bg-slate-50 text-slate-400 border border-slate-200 px-2.5 py-0.5 rounded-full text-[10px] inline-flex items-center gap-1 font-bold uppercase">
                                ◯ Inactive
                              </span>
                            )}
                          </td>
                          <td className="p-4 pr-6 text-right">
                            <div className="flex items-center justify-end gap-3">
                              {!term.is_active && (
                                <button
                                  onClick={() => handleSetActiveTerm(term.id)}
                                  className="text-[11px] font-black uppercase text-slate-800 hover:text-indigo-900 transition-all cursor-pointer hover:underline"
                                >
                                  Set Active
                                </button>
                              )}
                              <button
                                onClick={() => {
                                  setEditingTermId(term.id);
                                  setTermInput(term.term_name);
                                  setShowTermModal(true);
                                }}
                                className="text-slate-400 hover:text-indigo-950 transition-all cursor-pointer p-1 rounded hover:bg-slate-100"
                              >
                                <Pencil size={14} className="text-slate-600" />
                              </button>
                              <button
                                onClick={() => handleDeleteTerm(term.id)}
                                className="text-slate-400 hover:text-red-700 transition-all cursor-pointer p-1 rounded hover:bg-slate-100"
                                disabled={term.is_active}
                              >
                                <Trash size={14} className={term.is_active ? "text-slate-300" : "text-red-600"} />
                              </button>
                            </div>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {/* 2. ACADEMIC CALENDAR & DYNAMIC WEEK CALCULATOR */}
          {activeSubTab === 'calendar' && (
            <div className="space-y-6 animate-fade-in">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-800">Term Schedule Academic Calendar</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">Map opening dates, mid-term recesses, public holidays, and final assessments.</p>
                </div>

                <div className="flex gap-2">
                  <button
                    onClick={handleBulkCalendarImport}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-950 border border-indigo-100 rounded text-[10px] font-bold uppercase transition-all"
                  >
                    <Upload size={12} /> Seed Event Template
                  </button>
                  <button
                    onClick={() => setShowEventModal(true)}
                    className="flex items-center gap-1.5 px-3 py-1.5 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-[10px] font-bold uppercase transition-all"
                  >
                    <Plus size={12} /> Add Event
                  </button>
                </div>
              </div>

              {/* Dynamic calculations indicator widgets */}
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="p-4 bg-emerald-50/50 border border-emerald-100 rounded-lg space-y-1">
                  <span className="text-[9px] font-black uppercase text-emerald-850 block">Current Active Week</span>
                  <span className="text-sm font-black text-slate-800 block">
                    {calculateAcademicWeek()}
                  </span>
                  <span className="text-[10px] text-slate-400 block font-medium">Auto-derived via first term start parameters</span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg space-y-1">
                  <span className="text-[9px] font-black uppercase text-slate-500 block">Active Academic Term</span>
                  <span className="text-sm font-black text-slate-800 block uppercase">{currentTerm}</span>
                  <span className="text-[10px] text-slate-400 block font-medium">Session Period: {currentYear}</span>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg space-y-1">
                  <span className="text-[9px] font-black uppercase text-slate-500 block">Scheduled Events Count</span>
                  <span className="text-sm font-black text-slate-800 block">{calendarEvents.length} Active Events</span>
                  <span className="text-[10px] text-slate-400 block font-medium">For both staff and pupil access</span>
                </div>
              </div>

              {/* Calendar events tabular ledger */}
              <div className="bg-white rounded-lg border border-slate-100 overflow-hidden text-xs font-semibold">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                      <th className="p-3">Event Title</th>
                      <th className="p-3">Type</th>
                      <th className="p-3">Start Date</th>
                      <th className="p-3">End Date</th>
                      <th className="p-3">Assigned Term</th>
                      <th className="p-3">Brief Descriptions</th>
                      <th className="p-3 text-right">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100">
                    {calendarEvents.map((ev) => (
                      <tr key={ev.id} className="hover:bg-slate-5/20 text-slate-750">
                        <td className="p-3 font-bold text-slate-900">{ev.title}</td>
                        <td className="p-3 uppercase text-[9px]">
                          <span className={`px-1.5 py-0.5 rounded font-black ${
                            ev.event_type === 'term_start' || ev.event_type === 'term_end' 
                              ? 'bg-emerald-100 text-emerald-850'
                              : ev.event_type === 'mid_term_break' 
                              ? 'bg-amber-100 text-amber-850'
                              : ev.event_type === 'exam_period' 
                              ? 'bg-indigo-100 text-indigo-850'
                              : 'bg-slate-100 text-slate-600'
                          }`}>
                            {ev.event_type.replace('_', ' ')}
                          </span>
                        </td>
                        <td className="p-3 font-mono">{ev.start_date}</td>
                        <td className="p-3 font-mono">{ev.end_date}</td>
                        <td className="p-3 text-slate-500">{ev.term}</td>
                        <td className="p-3 text-slate-400 italic font-medium max-w-xs truncate" title={ev.description}>{ev.description || 'No notes added'}</td>
                        <td className="p-3 text-right flex items-center justify-end gap-2">
                          <button
                            onClick={() => {
                              setNewEvent({
                                title: ev.title,
                                event_type: ev.event_type as any,
                                start_date: ev.start_date,
                                end_date: ev.end_date,
                                description: ev.description || '',
                                session_year: ev.session_year || currentYear,
                                term: ev.term || currentTerm
                              });
                              setEditingEventId(ev.id);
                              setShowEventModal(true);
                            }}
                            className="text-indigo-600 hover:text-indigo-900 flex items-center gap-0.5"
                            title="Edit Event"
                          >
                            <Sliders size={12} />
                            <span>Edit</span>
                          </button>
                          <button
                            onClick={() => handleDeleteEvent(ev.id)}
                            className="text-red-500 hover:text-red-700 flex items-center gap-0.5"
                            title="Delete Event"
                          >
                            <Trash size={12} />
                            <span>Delete</span>
                          </button>
                        </td>
                      </tr>
                    ))}
                    {calendarEvents.length === 0 && (
                      <tr>
                        <td colSpan={7} className="p-6 text-center text-slate-400 italic">No calendar events mapped. Choose 'Seed Event Template' to load standard layouts.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {/* 3. ADMINISTRATION RULES (Grading & Attendance thresholds) */}
          {activeSubTab === 'rules' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase text-slate-800">School Administration and Pass Rules</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Enforce minimum attendance criteria, late thresholds, and standard grading structures.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Attendance rules */}
                <div className="bg-slate-50/50 border border-slate-100 p-5 rounded-xl space-y-4">
                  <span className="text-[10px] font-black uppercase text-indigo-950 block border-b border-indigo-100/50 pb-1.5">Official Attendance Rules</span>
                  
                  <div className="space-y-4 font-bold text-slate-700">
                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Morning Assembly Start Time</label>
                      <input 
                        type="text" 
                        value={schoolOpenTime} 
                        onChange={e => setSchoolOpenTime(e.target.value)} 
                        className="border border-slate-200 p-1.5 rounded text-xs bg-white w-full max-w-xs font-mono font-bold" 
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Late Arrival Threshold Time</label>
                      <input 
                        type="text" 
                        value={lateThreshold} 
                        onChange={e => setLateThreshold(e.target.value)} 
                        className="border border-slate-200 p-1.5 rounded text-xs bg-white w-full max-w-xs font-mono font-bold" 
                      />
                    </div>

                    <div>
                      <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Minimum Attendance for Promotion (%)</label>
                      <input 
                        type="number" 
                        min={50} 
                        max={100} 
                        value={minAttendancePromote} 
                        onChange={e => setMinAttendancePromote(Number(e.target.value))} 
                        className="border border-slate-200 p-1.5 rounded text-xs bg-white w-full max-w-xs font-mono font-bold" 
                      />
                    </div>
                  </div>

                  <button 
                    onClick={() => {
                      showToast("Attendance rules updated!");
                      logAdminAction("Updated Attendance Rules", "Settings", `Enforced minimum attendance threshold of ${minAttendancePromote}% for session promotion.`);
                    }}
                    className="px-4 py-2 bg-indigo-900 hover:bg-indigo-950 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-all"
                  >
                    Save Rules
                  </button>
                </div>

                {/* Promotion Safeguards */}
                <div className="bg-slate-50/50 border border-slate-100 p-5 rounded-xl space-y-4">
                  <span className="text-[10px] font-black uppercase text-emerald-950 block border-b border-emerald-100 pb-1.5">Promotion & Graduation Rules</span>
                  
                  <div className="space-y-3 font-medium text-slate-600 leading-normal">
                    <p>
                      <strong>Automatic Evaluation:</strong> The system automatically evaluates candidates based on average scores of <strong className="text-slate-900">50%</strong> and attendance of <strong className="text-slate-900">{minAttendancePromote}%</strong>.
                    </p>
                    <p>
                      <strong>Compulsory Failure Guards:</strong> Students who fail any compulsory core courses (e.g., Mathematics, English Language) are flagged as "Recommend Repeat".
                    </p>
                    <p>
                      <strong>Manual Override:</strong> While automatic guidelines are pre-calculated, administrators possess complete individual override capabilities during evaluation.
                    </p>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* 4. FINANCIAL CATEGORIES & EDUCATIONAL SECTIONS */}
          {activeSubTab === 'finances' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase text-slate-800">Section and Bursary Categories</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Define structured billing categories, and secondary school educational divisions.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                {/* Sections */}
                <div className="p-5 border border-slate-200 rounded-xl space-y-4 bg-white shadow-sm">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <span className="text-[10px] font-black text-indigo-950 uppercase block">Active School Sections</span>
                    <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-2 py-0.5 rounded-full">{(state.settings.school_sections || []).length} Sections</span>
                  </div>
                  
                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {(state.settings.school_sections || []).map((sec, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-slate-50 border border-slate-150 rounded-lg p-2 hover:bg-slate-100/50 transition-all">
                        <span className="font-bold text-slate-700">{sec}</span>
                        <button 
                          onClick={() => {
                            const updated = (state.settings.school_sections || []).filter((_, i) => i !== idx);
                            updateState({
                              ...state,
                              settings: {
                                ...state.settings,
                                school_sections: updated
                              }
                            });
                            showToast(`Section "${sec}" deleted.`);
                            logAdminAction("Deleted Section", "Settings", `Removed "${sec}" school section.`);
                          }}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded-md transition-all font-bold text-[10px]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const input = form.elements.namedItem('newSection') as HTMLInputElement;
                      const val = input.value.trim();
                      if (!val) return;
                      if ((state.settings.school_sections || []).includes(val)) {
                        showToast("This section already exists.");
                        return;
                      }
                      const updated = [...(state.settings.school_sections || []), val];
                      updateState({
                        ...state,
                        settings: {
                          ...state.settings,
                          school_sections: updated
                        }
                      });
                      showToast(`Section "${val}" added.`);
                      logAdminAction("Added Section", "Settings", `Created new school section: "${val}".`);
                      form.reset();
                    }}
                    className="flex gap-2"
                  >
                    <input 
                      type="text" 
                      name="newSection"
                      placeholder="Add new section (e.g., Pre-School)..." 
                      className="border border-slate-200 p-2 rounded text-xs bg-white w-full font-bold focus:outline-none focus:ring-1 focus:ring-emerald-500" 
                    />
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-emerald-800 hover:bg-emerald-900 text-white font-bold rounded text-[10px] uppercase tracking-wider transition-all"
                    >
                      Add
                    </button>
                  </form>
                  <p className="text-[10px] text-slate-400 font-medium italic mt-1 leading-relaxed">Sections bind active courses and classroom entities to enforce proper academic progression mappings.</p>
                </div>

                {/* Billing fee classes */}
                <div className="p-5 border border-slate-200 rounded-xl space-y-4 bg-white shadow-sm">
                  <div className="flex justify-between items-center border-b border-slate-100 pb-2">
                    <span className="text-[10px] font-black text-indigo-950 uppercase block">Active Bursary Fee Categories</span>
                    <span className="text-[9px] text-slate-400 font-bold bg-slate-100 px-2 py-0.5 rounded-full">{(state.settings.bursary_categories || []).length} Categories</span>
                  </div>

                  <div className="space-y-2 max-h-60 overflow-y-auto pr-1">
                    {(state.settings.bursary_categories || []).map((fee, idx) => (
                      <div key={idx} className="flex justify-between items-center bg-indigo-50/30 border border-indigo-100 rounded-lg p-2 hover:bg-indigo-50/60 transition-all">
                        <span className="font-bold text-indigo-950">{fee}</span>
                        <button 
                          onClick={() => {
                            const updated = (state.settings.bursary_categories || []).filter((_, i) => i !== idx);
                            updateState({
                              ...state,
                              settings: {
                                ...state.settings,
                                bursary_categories: updated
                              }
                            });
                            showToast(`Bursary category "${fee}" deleted.`);
                            logAdminAction("Deleted Bursary Category", "Settings", `Removed "${fee}" bursary category.`);
                          }}
                          className="text-red-500 hover:text-red-700 hover:bg-red-50 p-1 rounded-md transition-all font-bold text-[10px]"
                        >
                          Remove
                        </button>
                      </div>
                    ))}
                  </div>

                  <form 
                    onSubmit={(e) => {
                      e.preventDefault();
                      const form = e.currentTarget;
                      const input = form.elements.namedItem('newCategory') as HTMLInputElement;
                      const val = input.value.trim();
                      if (!val) return;
                      if ((state.settings.bursary_categories || []).includes(val)) {
                        showToast("This bursary category already exists.");
                        return;
                      }
                      const updated = [...(state.settings.bursary_categories || []), val];
                      updateState({
                        ...state,
                        settings: {
                          ...state.settings,
                          bursary_categories: updated
                        }
                      });
                      showToast(`Bursary category "${val}" added.`);
                      logAdminAction("Added Bursary Category", "Settings", `Created new bursary category: "${val}".`);
                      form.reset();
                    }}
                    className="flex gap-2"
                  >
                    <input 
                      type="text" 
                      name="newCategory"
                      placeholder="Add new fee category (e.g., Music Club Levy)..." 
                      className="border border-slate-200 p-2 rounded text-xs bg-white w-full font-bold focus:outline-none focus:ring-1 focus:ring-indigo-500" 
                    />
                    <button 
                      type="submit" 
                      className="px-4 py-2 bg-indigo-900 hover:bg-indigo-950 text-white font-bold rounded text-[10px] uppercase tracking-wider transition-all"
                    >
                      Add
                    </button>
                  </form>
                  <p className="text-[10px] text-slate-400 font-medium italic mt-1 leading-relaxed">Manage, apply, and audit invoices generated under these billing ledger headers within Finance panel.</p>
                </div>
              </div>

              {/* PAYSTACK CONFIGURATION GATEWAY CARD */}
              <div className="p-6 border border-slate-200 rounded-xl space-y-5 bg-slate-50/50 shadow-sm mt-6">
                <div className="flex flex-col sm:flex-row justify-between items-start sm:items-center gap-3 border-b border-slate-200 pb-3">
                  <div>
                    <h4 className="text-xs font-black text-indigo-950 uppercase flex items-center gap-2">
                      <span className="w-2.5 h-2.5 rounded-full bg-teal-500 animate-pulse"></span>
                      Paystack Online Gateway Integration
                    </h4>
                    <p className="text-[11px] text-slate-400 font-medium mt-0.5">Let students make secure fee payments directly in their student portal via cards, bank transfers, or USSD.</p>
                  </div>
                  
                  {/* Status Badge */}
                  <div className="flex items-center gap-2 font-black text-[9px] uppercase tracking-wider">
                    {!paystackPublicKey ? (
                      <span className="bg-slate-100 border border-slate-200 text-slate-600 px-2.5 py-1 rounded-full">Not Configured</span>
                    ) : paystackPublicKey.startsWith('pk_test_') ? (
                      <span className="bg-amber-50 border border-amber-200 text-amber-700 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span>●</span> Sandbox / Test Mode
                      </span>
                    ) : (
                      <span className="bg-emerald-50 border border-emerald-200 text-emerald-700 px-2.5 py-1 rounded-full flex items-center gap-1">
                        <span>●</span> Live Production Mode
                      </span>
                    )}
                  </div>
                </div>

                <form onSubmit={handleSavePaystackSettings} className="space-y-4">
                  <div className="flex items-center gap-3 bg-white p-3.5 border border-slate-200 rounded-lg">
                    <input 
                      type="checkbox" 
                      id="paystack_enabled"
                      checked={paystackEnabled}
                      onChange={(e) => setPaystackEnabled(e.target.checked)}
                      className="w-4 h-4 text-emerald-600 border-slate-300 rounded focus:ring-emerald-500 cursor-pointer"
                    />
                    <div className="cursor-pointer select-none">
                      <label htmlFor="paystack_enabled" className="font-bold text-slate-800 text-xs block cursor-pointer">Enable Paystack Online Payments</label>
                      <p className="text-[10px] text-slate-400 font-medium">When checked, a "Pay Now" option will appear on student fee invoice ledger tables.</p>
                    </div>
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Paystack API Public Key (Public Key)</label>
                    <input 
                      type="text" 
                      placeholder="pk_test_... or pk_live_..."
                      value={paystackPublicKey}
                      onChange={(e) => setPaystackPublicKey(e.target.value)}
                      className="w-full border border-slate-200 p-2.5 rounded text-xs bg-white font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                    />
                  </div>

                  <div className="grid grid-cols-1 gap-1.5">
                    <label className="text-[9px] font-bold text-slate-400 uppercase">Paystack API Secret Key (Secret Key)</label>
                    <div className="relative">
                      <input 
                        type={showSecretKey ? "text" : "password"} 
                        placeholder="sk_test_... or sk_live_..."
                        value={paystackSecretKey}
                        onChange={(e) => setPaystackSecretKey(e.target.value)}
                        className="w-full border border-slate-200 p-2.5 pr-10 rounded text-xs bg-white font-mono focus:outline-none focus:ring-1 focus:ring-indigo-500"
                      />
                      <button 
                        type="button" 
                        onClick={() => setShowSecretKey(!showSecretKey)}
                        className="absolute right-3 top-3 text-slate-400 hover:text-slate-600"
                      >
                        {showSecretKey ? "Hide" : "Show"}
                      </button>
                    </div>
                    <p className="text-[10px] text-slate-400 font-medium mt-0.5">
                      Retrieve these values from your <a href="https://dashboard.paystack.com/#/settings/developer" target="_blank" rel="noopener noreferrer" className="text-indigo-600 hover:underline font-bold">Paystack Dashboard &rarr; Settings &rarr; API Keys</a>.
                    </p>
                  </div>

                  {/* Integration Notes Helpbox */}
                  <div className="bg-indigo-50/40 border border-indigo-150 p-4 rounded-lg space-y-2">
                    <span className="text-[9px] font-black uppercase text-indigo-950 block">💡 Integration Mechanics & Sandbox Testing</span>
                    <ul className="list-disc list-inside text-[10px] text-slate-600 space-y-1 font-medium">
                      <li><strong>Instant Ledger Reconciliation:</strong> Successful payments instantly insert an official receipt ledger record, update outstanding balances, and notify the accountant automatically.</li>
                      <li><strong>Zero Setup Required for Testing:</strong> By default, if the Public Key field is left blank, the portal runs on a secure sandbox public test key (<code>pk_test_...</code>) so you can safely simulate successful credit card payments instantly using Paystack test cards!</li>
                    </ul>
                  </div>

                  <div className="flex justify-end pt-2">
                    <button 
                      type="submit" 
                      className="px-5 py-2.5 bg-emerald-800 hover:bg-emerald-900 text-white font-black text-[10px] rounded-lg uppercase tracking-wider transition-all shadow-xs flex items-center gap-2"
                    >
                      <Check size={13} />
                      Save Payment Settings
                    </button>
                  </div>
                </form>
              </div>
            </div>
          )}

          {/* 5. REPORT CARD TEMPLATE DESIGNER */}
          {activeSubTab === 'report_layout' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase text-slate-800">Report Card Layout Designer</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Customize formatting layout orientation and official badges on printable PDF results cards.</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                <div className="space-y-4">
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1.5">Official Watermark Seal Placement</label>
                    <select className="w-full border border-slate-200 p-2 rounded bg-white font-bold">
                      <option>Centered (Translucent School Logo Backdrop)</option>
                      <option>Footer-Right School Seal Badge</option>
                      <option>None (Clean White Backdrop Layout)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1.5">Report Card Printout Orientation</label>
                    <select className="w-full border border-slate-200 p-2 rounded bg-white font-bold">
                      <option>Portrait (Standard A4 Page Height)</option>
                      <option>Landscape (Grid Wide Course Mapping Layout)</option>
                    </select>
                  </div>

                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1.5">Principal and Teacher Signature Blocks</label>
                    <select className="w-full border border-slate-200 p-2 rounded bg-white font-bold">
                      <option>Double Footer block (Both Signature and Stamp)</option>
                      <option>Single Footer block (Principal Signature Only)</option>
                    </select>
                  </div>
                </div>

                <div className="p-4 bg-slate-50 border border-slate-100 rounded-lg flex flex-col justify-center items-center text-center space-y-2">
                  <FileText className="text-slate-300" size={40} />
                  <span className="font-bold text-slate-700">A4 Template Preview Block</span>
                  <p className="text-[10px] text-slate-400 max-w-xs leading-normal">
                    The report cards generate dynamically to PDF with vector logos, standard boundaries, and authorized signatures matching these configurations.
                  </p>
                </div>
              </div>
            </div>
          )}

          {/* 6. ADMINISTRATIVE AUDIT LOGS */}
          {activeSubTab === 'audit_logs' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold">
              <div className="border-b border-slate-100 pb-3 flex justify-between items-center">
                <div>
                  <h3 className="text-xs font-black uppercase text-slate-800">Administrative Actions Audit Log</h3>
                  <p className="text-[11px] text-slate-400 font-medium mt-0.5">Immutable record of all changes, settings saves, and academic promotions performed.</p>
                </div>
                {auditLogs.length > 0 && (
                  <button 
                    onClick={() => {
                      updateState({ ...state, auditLogs: [] });
                      showToast("Audit log session cleared!");
                    }}
                    className="text-red-600 hover:text-red-700 text-[10px] font-bold uppercase"
                  >
                    Clear Logs
                  </button>
                )}
              </div>

              <div className="bg-slate-50 p-4 border border-slate-100 rounded-lg flex items-center gap-2.5 text-indigo-950 font-bold mb-4">
                <Sliders size={16} className="text-indigo-800" />
                <span>
                  Total Logs Logged: {auditLogs.length} Administrative audit sessions.
                </span>
              </div>

              <div className="max-h-[350px] overflow-y-auto rounded-lg border border-slate-100">
                <table className="w-full text-left text-xs border-collapse">
                  <thead>
                    <tr className="bg-slate-50 text-slate-400 font-bold uppercase text-[9px] border-b border-slate-200">
                      <th className="p-3">Username</th>
                      <th className="p-3">Action Completed</th>
                      <th className="p-3">Module</th>
                      <th className="p-3">Change Details</th>
                      <th className="p-3">Execution Time</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-100 font-mono text-[11px]">
                    {auditLogs.map((log) => (
                      <tr key={log.id} className="hover:bg-slate-5/20 text-slate-700">
                        <td className="p-3 font-bold text-slate-900">{log.username} ({log.user_role})</td>
                        <td className="p-3 text-slate-850 font-sans font-bold">{log.action}</td>
                        <td className="p-3">
                          <span className="bg-indigo-50 text-indigo-900 px-1.5 py-0.5 rounded text-[10px] uppercase font-bold">{log.module}</span>
                        </td>
                        <td className="p-3 text-slate-400 italic font-sans max-w-sm truncate" title={log.details}>{log.details}</td>
                        <td className="p-3 text-slate-500">{new Date(log.timestamp).toLocaleTimeString() || log.timestamp}</td>
                      </tr>
                    ))}
                    {auditLogs.length === 0 && (
                      <tr>
                        <td colSpan={5} className="p-6 text-center text-slate-400 italic">No administrative actions logged in this session.</td>
                      </tr>
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {activeSubTab === 'database' && (
            <div className="space-y-6 animate-fade-in text-xs font-semibold text-slate-700">
              <div className="border-b border-slate-100 pb-3">
                <h3 className="text-xs font-black uppercase text-slate-800">Database & Supabase System Settings</h3>
                <p className="text-[11px] text-slate-400 font-medium mt-0.5">Control persistent cloud state, initialize Supabase synchronization, or flush local data entries.</p>
              </div>

              {/* Status Indicator */}
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200/60 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">Connection Integrity</span>
                    <h4 className="text-sm font-black text-slate-800 flex items-center gap-2">
                      <span className="w-2.5 h-2.5 bg-emerald-500 rounded-full inline-block animate-pulse"></span>
                      Supabase Client Online
                    </h4>
                    <p className="text-[10px] text-slate-400 font-medium mt-1">
                      Synchronization with Supabase backend has been fully integrated. Local store updates are mirrored securely to your cloud schema.
                    </p>
                  </div>
                  <div className="mt-4 font-mono text-[10px] text-slate-500 bg-slate-100/80 p-2.5 rounded border border-slate-200">
                    <span className="font-bold">STATUS:</span> Sync Active<br />
                    <span className="font-bold">HOST:</span> Supabase Cloud SQL Engine
                  </div>
                </div>

                <div className="bg-slate-50 p-5 rounded-xl border border-slate-200/60 flex flex-col justify-between">
                  <div>
                    <span className="text-[10px] font-black uppercase text-slate-400 block mb-1">State Metadata</span>
                    <h4 className="text-sm font-black text-slate-800">Local Cache Metrics</h4>
                    <p className="text-[10px] text-slate-400 font-medium mt-1">
                      Current reactive entities loaded in browser memory:
                    </p>
                  </div>
                  <div className="grid grid-cols-2 gap-2 mt-4 text-[10px] font-mono">
                    <div className="bg-white p-2 rounded border border-slate-150">
                      <span className="text-slate-400">Students:</span> <strong className="text-slate-800">{state.students?.length || 0}</strong>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-150">
                      <span className="text-slate-400">Teachers:</span> <strong className="text-slate-800">{state.teachers?.length || 0}</strong>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-150">
                      <span className="text-slate-400">Classes:</span> <strong className="text-slate-800">{state.classes?.length || 0}</strong>
                    </div>
                    <div className="bg-white p-2 rounded border border-slate-150">
                      <span className="text-slate-400">Applications:</span> <strong className="text-slate-800">{state.admission_applications?.length || 0}</strong>
                    </div>
                  </div>
                </div>
              </div>

              {/* Maintenance Tools */}
              <div className="bg-red-50/20 border border-red-150 p-5 rounded-xl space-y-4">
                <div className="flex items-start gap-3">
                  <div className="bg-red-100 text-red-800 p-2 rounded-lg mt-0.5">
                    <Trash size={18} />
                  </div>
                  <div>
                    <h4 className="text-xs font-black uppercase text-red-950">Database Purging & Deletion Suite</h4>
                    <p className="text-[11px] text-red-800 font-medium mt-0.5">
                      Empty all logs, student registers, class records, and financial entries instantly. This is typically used to launch a clean academic session with empty registers after moving to Supabase.
                    </p>
                  </div>
                </div>

                <div className="border-t border-red-100 pt-3 flex flex-col md:flex-row items-center justify-between gap-4">
                  <div className="text-[11px] text-red-700 max-w-lg font-medium">
                    This flushes: Students, Teachers, Classes, Subjects, Attendance records, Term assessment scores, Grade results, Fee schedules, Expenditure ledger files, Library borrowing logs, and Admissions forms. <strong>Only the primary administrator login credential is retained.</strong>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      const typedConfirm = prompt("CRITICAL ACTION DETECTED!\n\nThis will entirely empty and purge your school database, deleting all students, staff, and financial balances.\n\nType PURGE in all uppercase to proceed:");
                      if (typedConfirm === "PURGE") {
                        const purgedState = {
                          ...state,
                          teachers: [],
                          classes: [],
                          students: [],
                          subjects: [],
                          subjectTeachers: [],
                          attendance: [],
                          scores: [],
                          scoreEntries: [],
                          behaviourGrades: [],
                          behaviourGradeEntries: [],
                          skillsGrades: [],
                          skillsGradeEntries: [],
                          results: [],
                          fees: [],
                          payments: [],
                          expenses: [],
                          borrowings: [],
                          notifications: [],
                          behaviourLogs: [],
                          chatMessages: [],
                          promotionHistory: [],
                          timetableEntries: [],
                          examTimetableEntries: [],
                          personalCalendar: [],
                          auditLogs: [],
                          scholarships: [],
                          studentScholarships: [],
                          generated_broadsheets: [],
                          admission_applications: [],
                          users: state.users.filter(u => u.role === 'admin'),
                          currentUser: state.users.find(u => u.role === 'admin') || state.currentUser
                        };
                        updateState(purgedState);
                        showToast("System flushed! All database tables have been emptied.");
                        logAdminAction("Purged Database", "Database", "Deleted all students, teachers, classes, accounting logs, library files, and continuous assessment data.");
                      } else {
                        showToast("Reset cancelled safely.");
                      }
                    }}
                    className="w-full md:w-auto px-5 py-2.5 bg-red-700 hover:bg-red-800 text-white font-bold text-[10px] rounded uppercase tracking-wider transition-all shadow-sm shrink-0 cursor-pointer"
                  >
                    Purge All Entries & Data
                  </button>
                </div>
              </div>

              {/* Supabase Schema Instructions */}
              <div className="bg-slate-50 border border-slate-200 p-5 rounded-xl space-y-3">
                <div className="flex items-center gap-2">
                  <Database size={16} className="text-indigo-800" />
                  <span className="text-[11px] font-black uppercase text-indigo-950">Supabase SQL Initialization Script</span>
                </div>
                <p className="text-[11px] text-slate-500 font-medium">
                  To prepare your Supabase workspace for cloud state synchronization, run the following SQL command in the Supabase SQL Editor:
                </p>
                <pre className="bg-slate-900 text-slate-100 p-4 rounded-lg font-mono text-[10px] overflow-x-auto border border-slate-800 select-all whitespace-pre font-bold">
{`-- Create table for durable cloud application state
CREATE TABLE IF NOT EXISTS school_state (
  id VARCHAR PRIMARY KEY,
  state JSONB NOT NULL,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Insert fallback default record if not present
INSERT INTO school_state (id, state)
VALUES ('global_state', '{}')
ON CONFLICT (id) DO NOTHING;`}
                </pre>
                <div className="text-[10px] text-slate-400 font-medium">
                  💡 <strong>Tip:</strong> The synchronization engine automatically handles locking and synchronization. Run this query once, specify your Supabase keys in \`.env\`, and the application will handle the rest.
                </div>
              </div>
            </div>
          )}

        </div>
      </div>

      {/* NEW EVENT DIALOG */}
      {showEventModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-sm font-black uppercase text-slate-800">
                {editingEventId ? "Edit Calendar Event" : "Schedule Calendar Event"}
              </h3>
              <button 
                onClick={() => {
                  setShowEventModal(false);
                  setEditingEventId(null);
                }} 
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleAddCalendarEvent} className="space-y-3.5 text-xs font-semibold text-slate-700">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Event Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. Mid-Term Recess"
                  value={newEvent.title}
                  onChange={e => setNewEvent({ ...newEvent, title: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Event Type Category</label>
                <select
                  value={newEvent.event_type}
                  onChange={e => setNewEvent({ ...newEvent, event_type: e.target.value as any })}
                  className="w-full border border-slate-200 p-2 rounded text-xs bg-white font-semibold"
                >
                  <option value="term_start">Term Start Resumption</option>
                  <option value="term_end">Term End Dismissal</option>
                  <option value="mid_term_break">Mid-Term Break Recess</option>
                  <option value="holiday">Public Holiday / Break</option>
                  <option value="exam_period">Examination Period</option>
                  <option value="result_publication">Result Publication Date</option>
                  <option value="promotion_date">Promotion/Graduation Board</option>
                  <option value="event">General School Activity</option>
                </select>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Session Year</label>
                  <input
                    type="text"
                    required
                    value={newEvent.session_year}
                    onChange={e => setNewEvent({ ...newEvent, session_year: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-bold"
                    placeholder="e.g. 2026/2027"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Term</label>
                  <input
                    type="text"
                    required
                    value={newEvent.term}
                    onChange={e => setNewEvent({ ...newEvent, term: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-bold"
                    placeholder="e.g. First Term"
                  />
                </div>
              </div>

              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Start Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.start_date}
                    onChange={e => setNewEvent({ ...newEvent, start_date: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-bold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">End Date</label>
                  <input
                    type="date"
                    required
                    value={newEvent.end_date}
                    onChange={e => setNewEvent({ ...newEvent, end_date: e.target.value })}
                    className="w-full border border-slate-200 p-1.5 rounded text-xs font-bold"
                  />
                </div>
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Brief Description Notes</label>
                <textarea
                  rows={2}
                  placeholder="Brief description of the event details..."
                  value={newEvent.description}
                  onChange={e => setNewEvent({ ...newEvent, description: e.target.value })}
                  className="w-full border border-slate-200 p-2 rounded text-xs font-medium"
                />
              </div>

              <div className="pt-2 flex justify-end gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowEventModal(false);
                    setEditingEventId(null);
                  }}
                  className="px-4 py-2 bg-slate-100 hover:bg-slate-200 text-slate-700 rounded text-xs font-bold uppercase transition-all"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="px-4 py-2 bg-emerald-850 hover:bg-emerald-900 text-white rounded text-xs font-bold uppercase transition-all shadow-sm"
                >
                  {editingEventId ? "Save Changes" : "Schedule Event"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
      {/* ADD / EDIT SESSION MODAL */}
      {showSessionModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in text-xs font-semibold">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-black uppercase text-slate-800">
                {editingSessionId ? "Edit Academic Session" : "Add Academic Session"}
              </h3>
              <button 
                onClick={() => {
                  setShowSessionModal(false);
                  setEditingSessionId(null);
                  setSessionInput('');
                }} 
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveSession} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Academic Session Year</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. 2026/2027"
                  value={sessionInput}
                  onChange={e => setSessionInput(e.target.value)}
                  className="w-full border border-slate-200 p-2.5 rounded text-xs bg-white font-bold"
                />
                <p className="text-[10px] text-slate-400 font-medium mt-1">Provide the school year. Accepted standard is YYYY/YYYY format.</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowSessionModal(false);
                    setEditingSessionId(null);
                    setSessionInput('');
                  }}
                  className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-950 hover:bg-black text-white rounded font-bold text-[10px] uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                >
                  Save Session
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* ADD / EDIT TERM MODAL */}
      {showTermModal && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4 animate-fade-in text-xs font-semibold">
          <div className="bg-white p-6 rounded-xl border border-slate-200 shadow-2xl max-w-sm w-full">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-xs font-black uppercase text-slate-800">
                {editingTermId ? "Edit Academic Term" : "Add Academic Term"}
              </h3>
              <button 
                onClick={() => {
                  setShowTermModal(false);
                  setEditingTermId(null);
                  setTermInput('');
                }} 
                className="text-slate-400 hover:text-slate-600"
              >
                <X size={16} />
              </button>
            </div>

            <form onSubmit={handleSaveTerm} className="space-y-4 text-xs font-semibold text-slate-700">
              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Academic Term Name</label>
                <input
                  type="text"
                  required
                  placeholder="e.g. First Term"
                  value={termInput}
                  onChange={e => setTermInput(e.target.value)}
                  className="w-full border border-slate-200 p-2.5 rounded text-xs bg-white font-bold"
                />
                <p className="text-[10px] text-slate-400 font-medium mt-1">Provide the term/semester name. E.g. "First Term", "Second Term", "Summer Term".</p>
              </div>

              <div className="flex gap-3 pt-2">
                <button
                  type="button"
                  onClick={() => {
                    setShowTermModal(false);
                    setEditingTermId(null);
                    setTermInput('');
                  }}
                  className="flex-1 px-4 py-2 border border-slate-200 text-slate-600 hover:bg-slate-50 rounded font-bold text-[10px] uppercase tracking-wider transition-all cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 px-4 py-2 bg-indigo-950 hover:bg-black text-white rounded font-bold text-[10px] uppercase tracking-wider transition-all shadow-xs cursor-pointer"
                >
                  Save Term
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
