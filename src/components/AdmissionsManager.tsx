import React, { useState } from 'react';
import { Clipboard, User as UserIcon, X } from 'lucide-react';
import { AppState, formatNaira } from '../data/store';
import { Student, User } from '../types';

interface AdmissionsManagerProps {
  state: AppState;
  updateState: (newState: AppState) => void;
  showToast: (message: string) => void;
  logAdminAction: (action: string, module: string, details: string) => void;
}

export default function AdmissionsManager({
  state,
  updateState,
  showToast,
  logAdminAction
}: AdmissionsManagerProps) {
  const apps = state.admission_applications || [];
  const [filter, setFilter] = useState<'all' | 'completed' | 'pending' | 'admitted'>('all');
  const [selectedApp, setSelectedApp] = useState<any | null>(null);

  const filteredApps = apps.filter((a: any) => {
    if (filter === 'all') return a.status !== 'deleted';
    if (filter === 'completed') return a.paymentStatus === 'completed' && a.admissionStatus !== 'admitted';
    if (filter === 'pending') return a.paymentStatus === 'pending';
    if (filter === 'admitted') return a.admissionStatus === 'admitted';
    return true;
  });

  const totalCount = apps.length;
  const completedCount = apps.filter((a: any) => a.paymentStatus === 'completed' && a.admissionStatus !== 'admitted').length;
  const pendingCount = apps.filter((a: any) => a.paymentStatus === 'pending').length;
  const admittedCount = apps.filter((a: any) => a.admissionStatus === 'admitted').length;

  const totalRevenue = apps
    .filter((a: any) => a.paymentStatus === 'completed')
    .reduce((sum: number, a: any) => sum + (Number(a.applicationFee) || 0), 0);

  const handleMarkAsPaid = (appId: string) => {
    const updated = apps.map((a: any) => {
      if (a.id === appId) {
        return {
          ...a,
          paymentStatus: 'completed',
          paymentReference: 'CASH-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
          updatedAt: new Date().toISOString()
        };
      }
      return a;
    });
    updateState({ ...state, admission_applications: updated });
    showToast("Application marked as Paid successfully!");
    logAdminAction("Mark Application Paid", "Admissions", `Marked application ${appId} as paid`);
    if (selectedApp && selectedApp.id === appId) {
      setSelectedApp({
        ...selectedApp,
        paymentStatus: 'completed',
        paymentReference: 'CASH-' + Math.random().toString(36).substring(2, 9).toUpperCase(),
        updatedAt: new Date().toISOString()
      });
    }
  };

  const handleDeleteApp = (appId: string) => {
    const updated = apps.filter((a: any) => a.id !== appId);
    updateState({ ...state, admission_applications: updated });
    showToast("Application deleted.");
    logAdminAction("Delete Application", "Admissions", `Deleted application ${appId}`);
    if (selectedApp?.id === appId) setSelectedApp(null);
  };

  const handleAdmitStudent = (app: any) => {
    const activeSession = state.sessions.find((s: any) => s.is_active)?.session_year || '2024/2025';
    const year = new Date().getFullYear();
    const padding = state.settings.student_id_padding || 4;
    const count = String(state.students.length + 1).padStart(padding, '0');
    const prefix = state.settings.student_id_prefix || 'SCH';
    const format = state.settings.student_id_format || 'PREFIX/YEAR/SEQ';
    let admNum = `${prefix}/${year}/${count}`;
    if (format === 'PREFIX/YEAR/SEQ') {
      admNum = `${prefix}/${year}/${count}`;
    } else if (format === 'PREFIX/SEQ') {
      admNum = `${prefix}/${count}`;
    } else if (format === 'YEAR/SEQ') {
      admNum = `${year}/${count}`;
    }

    const userId = `usr_std_${Date.now()}`;
    const studentId = `std_${Date.now()}`;

    const newUser: User = {
      id: userId,
      full_name: app.studentName,
      username: app.studentName.toLowerCase().replace(/\s+/g, ''),
      password: "Student@123",
      role: 'student',
      email: app.email || '',
      phone: app.guardianPhone || '',
      status: 'active',
      created_at: new Date().toISOString()
    };

    const newStudent: Student = {
      id: studentId,
      user_id: userId,
      admission_number: admNum,
      class_id: app.targetClassId,
      date_of_birth: app.dob,
      gender: app.gender || 'Male',
      state_of_origin: app.stateOfOrigin || '',
      lga: app.lga || '',
      address: app.address || '',
      guardian_name: app.guardianName || 'Guardian of ' + app.studentName,
      guardian_phone: app.guardianPhone || '',
      guardian_relationship: app.guardianRelationship || 'Parent',
      year_admitted: String(year),
      photo: app.photo || '',
      status: 'active'
    };

    // Mark application as admitted
    const updatedApps = apps.map((a: any) => {
      if (a.id === app.id) {
        return { ...a, admissionStatus: 'admitted', updatedAt: new Date().toISOString() };
      }
      return a;
    });

    updateState({
      ...state,
      users: [...state.users, newUser],
      students: [...state.students, newStudent],
      admission_applications: updatedApps
    });

    showToast(`Student admitted! Generated Admission Number: ${admNum}`);
    logAdminAction("Admit Student", "Admissions", `Admitted candidate ${app.studentName} as student ${admNum}`);
    setSelectedApp(null);
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row md:items-center justify-between gap-4 border-b border-slate-100 pb-4">
        <div>
          <h3 className="text-base font-black uppercase text-slate-800">Admission Applications</h3>
          <p className="text-xs font-semibold text-slate-400 mt-1">Manage and evaluate online enrollment submissions and school registration fees.</p>
        </div>
        <div className="flex flex-wrap gap-2">
          {(['all', 'completed', 'pending', 'admitted'] as const).map((f) => (
            <button
              key={f}
              onClick={() => setFilter(f)}
              className={`px-3 py-1.5 rounded-lg text-xs font-bold capitalize transition-all min-h-[38px] ${
                filter === f
                  ? 'bg-emerald-600 text-white shadow-sm'
                  : 'bg-slate-100 hover:bg-slate-200 text-slate-600'
              }`}
            >
              {f === 'all' && `All (${totalCount})`}
              {f === 'completed' && `Paid (${completedCount})`}
              {f === 'pending' && `Pending (${pendingCount})`}
              {f === 'admitted' && `Admitted (${admittedCount})`}
            </button>
          ))}
        </div>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Total Forms</span>
          <span className="text-2xl font-black text-slate-700 block mt-1">{totalCount}</span>
        </div>
        <div className="bg-emerald-50/50 border border-emerald-100 p-4 rounded-xl">
          <span className="text-[10px] font-black uppercase tracking-wider text-emerald-600 block">Paid & Verified</span>
          <span className="text-2xl font-black text-emerald-700 block mt-1">{completedCount}</span>
        </div>
        <div className="bg-amber-50/50 border border-amber-100 p-4 rounded-xl">
          <span className="text-[10px] font-black uppercase tracking-wider text-amber-600 block">Pending Revenue</span>
          <span className="text-2xl font-black text-amber-700 block mt-1">{pendingCount}</span>
        </div>
        <div className="bg-slate-50 border border-slate-200/60 p-4 rounded-xl">
          <span className="text-[10px] font-black uppercase tracking-wider text-slate-400 block">Total Revenue (Verified)</span>
          <span className="text-2xl font-black text-emerald-800 block mt-1">{formatNaira(totalRevenue)}</span>
        </div>
      </div>

      {/* Submissions Table */}
      {filteredApps.length === 0 ? (
        <div className="text-center py-12 border border-dashed border-slate-200 rounded-xl bg-slate-50/30">
          <Clipboard className="mx-auto text-slate-300 mb-2" size={32} />
          <p className="text-xs font-bold text-slate-400">No matching admission applications found.</p>
        </div>
      ) : (
        <div className="overflow-x-auto border border-slate-100 rounded-xl">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-slate-50 border-b border-slate-150 text-slate-500 uppercase font-black tracking-wider text-[10px]">
                <th className="p-3">Candidate</th>
                <th className="p-3">Class Desired</th>
                <th className="p-3">Payment Status</th>
                <th className="p-3">Admit Status</th>
                <th className="p-3">Submitted At</th>
                <th className="p-3 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100 font-semibold text-slate-600">
              {filteredApps.map((app: any) => (
                <tr key={app.id} className="hover:bg-slate-5/20 transition-colors">
                  <td className="p-3">
                    <div className="flex items-center gap-2.5">
                      <div className="h-8 w-8 rounded-full bg-slate-100 border border-slate-200 flex items-center justify-center overflow-hidden shrink-0">
                        {app.photo ? (
                          <img src={app.photo} alt={app.studentName} className="h-full w-full object-cover" />
                        ) : (
                          <UserIcon size={14} className="text-slate-400" />
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-slate-800">{app.studentName}</p>
                        <p className="text-[10px] text-slate-400 mt-0.5">DOB: {app.dob}</p>
                      </div>
                    </div>
                  </td>
                  <td className="p-3">
                    <span className="bg-slate-100 px-2 py-0.5 rounded text-[10px] font-bold text-slate-700">
                      {app.targetClassName}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                      app.paymentStatus === 'completed'
                        ? 'bg-emerald-50 text-emerald-700 border-emerald-150'
                        : 'bg-amber-50 text-amber-700 border-amber-150'
                    }`}>
                      {app.paymentStatus === 'completed' ? 'Paid' : 'Pending Fee'}
                    </span>
                  </td>
                  <td className="p-3">
                    <span className={`px-2 py-0.5 rounded text-[10px] font-black ${
                      app.admissionStatus === 'admitted'
                        ? 'bg-indigo-50 text-indigo-700'
                        : 'bg-slate-100 text-slate-500'
                    }`}>
                      {app.admissionStatus === 'admitted' ? 'Admitted' : 'Pending Review'}
                    </span>
                  </td>
                  <td className="p-3 text-slate-400 font-medium">
                    {app.createdAt ? new Date(app.createdAt).toLocaleDateString() : 'N/A'}
                  </td>
                  <td className="p-3 text-right space-x-1.5 whitespace-nowrap">
                    <button
                      onClick={() => setSelectedApp(app)}
                      className="px-2.5 py-1 text-[11px] font-bold bg-white border border-slate-200 rounded-lg hover:bg-slate-50 transition-all min-h-[32px]"
                    >
                      View Details
                    </button>
                    {app.paymentStatus === 'pending' && (
                      <button
                        onClick={() => handleMarkAsPaid(app.id)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-emerald-50 text-emerald-700 hover:bg-emerald-100 rounded-lg transition-all min-h-[32px]"
                      >
                        Mark as Paid
                      </button>
                    )}
                    {app.paymentStatus === 'completed' && app.admissionStatus !== 'admitted' && (
                      <button
                        onClick={() => handleAdmitStudent(app)}
                        className="px-2.5 py-1 text-[11px] font-bold bg-indigo-50 text-indigo-700 hover:bg-indigo-100 rounded-lg transition-all min-h-[32px]"
                      >
                        Admit Student
                      </button>
                    )}
                    <button
                      onClick={() => {
                        if (confirm("Are you sure you want to delete this application form?")) {
                          handleDeleteApp(app.id);
                        }
                      }}
                      className="px-2.5 py-1 text-[11px] font-bold text-red-600 hover:bg-red-50 rounded-lg transition-all min-h-[32px]"
                    >
                      Delete
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Details Modal */}
      {selectedApp && (
        <div className="fixed inset-0 bg-black/60 flex items-center justify-center z-50 p-4">
          <div className="bg-white rounded-xl border border-slate-200 shadow-2xl max-w-2xl w-full overflow-hidden animate-fade-in">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between">
              <h3 className="text-sm font-black uppercase text-slate-800">Admission Form Evaluation</h3>
              <button onClick={() => setSelectedApp(null)} className="text-slate-400 hover:text-slate-600">
                <X size={16} />
              </button>
            </div>

            <div className="p-6 space-y-6 max-h-[80vh] overflow-y-auto">
              {/* Profile Header with Passport Photo */}
              <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-150">
                <div className="h-16 w-16 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden shrink-0 shadow-inner">
                  {selectedApp.photo ? (
                    <img src={selectedApp.photo} alt={selectedApp.studentName} className="h-full w-full object-cover" />
                  ) : (
                    <UserIcon size={28} className="text-slate-400" />
                  )}
                </div>
                <div>
                  <h4 className="text-sm font-black text-slate-800">{selectedApp.studentName}</h4>
                  <p className="text-xs text-slate-500 font-semibold">Class Applied: <span className="text-emerald-800 font-black">{selectedApp.targetClassName}</span></p>
                  <span className={`inline-block mt-1 px-2 py-0.5 rounded text-[9px] font-black uppercase ${
                    selectedApp.admissionStatus === 'admitted'
                      ? 'bg-indigo-100 text-indigo-800 border border-indigo-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}>
                    {selectedApp.admissionStatus === 'admitted' ? 'Admitted' : 'Pending Review'}
                  </span>
                </div>
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Candidate Name</span>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">{selectedApp.studentName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Date of Birth</span>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">{selectedApp.dob}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Target Class</span>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">{selectedApp.targetClassName}</p>
                </div>
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase">Guardian Info</span>
                  <p className="text-xs font-bold text-slate-700 mt-0.5">{selectedApp.guardianName} ({selectedApp.guardianRelationship})</p>
                  <p className="text-[10px] text-slate-500 font-semibold mt-0.5">{selectedApp.guardianPhone}</p>
                </div>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Last Term Report Card / Academic Result</span>
                  {selectedApp.reportCardUrlOrText && selectedApp.reportCardUrlOrText.startsWith("data:") ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600 truncate mr-2">{selectedApp.reportCardFileName || "report_card_document.png"}</span>
                        <a
                          href={selectedApp.reportCardUrlOrText}
                          download={selectedApp.reportCardFileName || "report_card_document.png"}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] transition-all min-h-[32px] flex items-center shrink-0"
                        >
                          Download File
                        </a>
                      </div>
                      {selectedApp.reportCardUrlOrText.startsWith("data:image/") && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white max-h-48 flex justify-center p-2">
                          <img src={selectedApp.reportCardUrlOrText} alt="Report Card Preview" className="max-h-44 object-contain" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs leading-relaxed whitespace-pre-wrap font-semibold text-slate-600">
                      {selectedApp.reportCardUrlOrText || "No report card file/text submitted."}
                    </div>
                  )}
                </div>

                <div>
                  <span className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Last Medical Report Document</span>
                  {selectedApp.medicalReportUrlOrText && selectedApp.medicalReportUrlOrText.startsWith("data:") ? (
                    <div className="bg-slate-50 border border-slate-200 rounded-lg p-3 space-y-3">
                      <div className="flex items-center justify-between">
                        <span className="text-xs font-semibold text-slate-600 truncate mr-2">{selectedApp.medicalReportFileName || "medical_report_document.png"}</span>
                        <a
                          href={selectedApp.medicalReportUrlOrText}
                          download={selectedApp.medicalReportFileName || "medical_report_document.png"}
                          className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded font-bold text-[11px] transition-all min-h-[32px] flex items-center shrink-0"
                        >
                          Download File
                        </a>
                      </div>
                      {selectedApp.medicalReportUrlOrText.startsWith("data:image/") && (
                        <div className="border border-slate-200 rounded-lg overflow-hidden bg-white max-h-48 flex justify-center p-2">
                          <img src={selectedApp.medicalReportUrlOrText} alt="Medical Report Preview" className="max-h-44 object-contain" />
                        </div>
                      )}
                    </div>
                  ) : (
                    <div className="bg-slate-50 border border-slate-200 p-3 rounded-lg text-xs leading-relaxed whitespace-pre-wrap font-semibold text-slate-600">
                      {selectedApp.medicalReportUrlOrText || "No medical report file/text submitted."}
                    </div>
                  )}
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 bg-slate-50 -mx-6 -mb-6 p-6 flex justify-between items-center">
                <div className="flex items-center gap-2">
                  <span className={`px-2.5 py-1 rounded-full text-[10px] font-black uppercase border ${
                    selectedApp.paymentStatus === 'completed'
                      ? 'bg-emerald-100 text-emerald-800 border-emerald-250'
                      : 'bg-amber-100 text-amber-800 border-amber-250'
                  }`}>
                    Payment: {selectedApp.paymentStatus === 'completed' ? `Verified (₦${selectedApp.applicationFee || '5,000'})` : 'Pending Fee'}
                  </span>
                  {selectedApp.paymentReference && (
                    <span className="text-[10px] text-slate-400 font-mono">Ref: {selectedApp.paymentReference}</span>
                  )}
                </div>
                <div className="flex gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedApp(null)}
                    className="px-4 py-2 border border-slate-200 rounded-lg hover:bg-slate-100 text-xs font-bold transition-all min-h-[38px]"
                  >
                    Close
                  </button>
                  {selectedApp.paymentStatus === 'pending' && (
                    <button
                      type="button"
                      onClick={() => handleMarkAsPaid(selectedApp.id)}
                      className="px-4 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-bold shadow transition-all min-h-[38px]"
                    >
                      Mark as Paid
                    </button>
                  )}
                  {selectedApp.paymentStatus === 'completed' && selectedApp.admissionStatus !== 'admitted' && (
                    <button
                      type="button"
                      onClick={() => handleAdmitStudent(selectedApp)}
                      className="px-4 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-lg text-xs font-bold shadow transition-all min-h-[38px]"
                    >
                      Admit Student
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
