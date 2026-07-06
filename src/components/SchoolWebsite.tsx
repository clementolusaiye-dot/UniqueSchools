import React, { useState } from 'react';
import { 
  Globe, BookOpen, GraduationCap, Award, Phone, Mail, MapPin, 
  ArrowRight, Users, CheckCircle2, ShieldCheck, FileText, ChevronRight,
  Upload, CreditCard, Clock, CheckCircle, Check
} from 'lucide-react';
import { motion } from 'motion/react';

interface SchoolWebsiteProps {
  state: any;
  updateState: (newState: any) => void;
  loginForm: any;
  setLoginForm: (form: any) => void;
  handleLoginSubmit: (e: React.FormEvent) => void;
  errorMessage: string | null;
}

export default function SchoolWebsite({ 
  state, 
  updateState,
  loginForm, 
  setLoginForm, 
  handleLoginSubmit, 
  errorMessage 
}: SchoolWebsiteProps) {
  const [activeTab, setActiveTab] = useState<'home' | 'about' | 'admissions' | 'portal'>('home');

  // Admission Wizard Form States
  const [admissionsStep, setAdmissionsStep] = useState<'info' | 'form' | 'payment' | 'success'>('info');
  const [candidateName, setCandidateName] = useState('');
  const [candidateDOB, setCandidateDOB] = useState('');
  const [candidateClassId, setCandidateClassId] = useState('');
  const [candidatePhoto, setCandidatePhoto] = useState<string | null>(null);
  
  // File attachments (Base64 data URLs or text fallback)
  const [medicalReportText, setMedicalReportText] = useState('');
  const [medicalReportFile, setMedicalReportFile] = useState<string | null>(null);
  const [medicalReportFileName, setMedicalReportFileName] = useState('');

  const [reportCardText, setReportCardText] = useState('');
  const [reportCardFile, setReportCardFile] = useState<string | null>(null);
  const [reportCardFileName, setReportCardFileName] = useState('');

  // Simulated Payment fields
  const [cardNumber, setCardNumber] = useState('');
  const [cardExpiry, setCardExpiry] = useState('');
  const [cardCVV, setCardCVV] = useState('');
  const [isPaying, setIsPaying] = useState(false);
  const [subRef, setSubRef] = useState('');

  const handleMedicalFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Error: File size must be under 2MB.");
      return;
    }
    setMedicalReportFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setMedicalReportFile(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const handleReportFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      alert("Error: File size must be under 2MB.");
      return;
    }
    setReportCardFileName(file.name);
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setReportCardFile(reader.result);
      }
    };
    reader.readAsDataURL(file);
  };

  const settings = state.settings || {};
  const schoolName = settings.school_name || "Government College, Lagos";
  const schoolMotto = settings.school_motto || "Knowledge, Discipline and Excellence";
  const schoolLogo = settings.school_logo || "";
  const email = settings.email || "info@gclagos.edu.ng";
  const phone = settings.phone || "+234 803 123 4567";
  const address = settings.school_address || "12, Kingsway Road, Ikoyi, Lagos State, Nigeria";

  // Editable Website Fields with defaults if not set in state.settings
  const homeHeroTitle = settings.web_home_hero_title || "Empowering the Next Generation of Global Leaders";
  const homeHeroSubtitle = settings.web_home_hero_subtitle || "A premier institution focused on high academic performance, moral rectitude, and technical prowess.";
  const homeSection1Title = settings.web_home_section1_title || "Our Integrated Educational Framework";
  const homeSection1Body = settings.web_home_section1_body || "We offer a balanced secondary and primary educational syllabus that blends rigorous Nigerian curricula with global standard learning practices.";
  
  const homeFeature1Title = settings.web_home_feature1_title || "Academic Excellence";
  const homeFeature1Desc = settings.web_home_feature1_desc || "Fostered by highly qualified class instructors and subject specialized teachers tracking continuous performance.";
  
  const homeFeature2Title = settings.web_home_feature2_title || "Holistic Discipline";
  const homeFeature2Desc = settings.web_home_feature2_desc || "Raising children with strong integrity, moral leadership skills, and respect for community and service.";
  
  const homeFeature3Title = settings.web_home_feature3_title || "Modern Science & Tech Labs";
  const homeFeature3Desc = settings.web_home_feature3_desc || "Fully equipped chemistry, physics, and computer science laboratories with secure digital access policies.";

  const aboutTitle = settings.web_about_title || "Fostering Academic Achievement Since Foundation";
  const aboutPrincipalWelcome = settings.web_about_principal_welcome || `Welcome to our official school community. Under my administration, we have committed ourselves to raising the banner of scholastic excellence. We work tirelessly with parents, dynamic teachers, and administrative bursars to ensure that every student's learning trajectory is optimized and securely tracked.`;
  const aboutHistory = settings.web_about_history || "Founded as a beacon of education, our institution has grown to accommodate nursery, primary, junior, and senior secondary arms. We have pioneered interactive continuous assessment frameworks, leading to stellar outcomes in external examinations across West Africa.";
  const aboutMission = settings.web_about_mission || "To nurture disciplined, innovative, and value-driven children equipped to lead and contribute meaningfully to global society.";
  const aboutVision = settings.web_about_vision || "To be the premier school of choice in West Africa, synonymous with academic distinction, high moral standards, and technological integration.";

  const admissionsTitle = settings.web_admissions_title || "Seamless Enrollment and Admission Portal";
  const admissionsProcess = settings.web_admissions_process || "Guardians can easily initiate an admission inquiry. The process involves filling out the diagnostic questionnaire, submitting past academic transcripts, and having the child sit for an entry-level evaluation.";
  const admissionsCriteria = settings.web_admissions_criteria || "Admissions are granted based on space availability, past academic performance reports, and diagnostic test results. Minimum age criteria: Nursery (3+), Primary (5+), Junior Secondary (10+).";
  const admissionsFeesOverview = settings.web_admissions_fees_overview || "Our tuition structure is highly transparent, categorizing charges across developmental levies, hostel fees, and exam requirements. Verified payments are instantly credited to student ledger balance sheets.";

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col font-sans">
      {/* HEADER BANNER */}
      <div className="bg-emerald-950 text-white text-[11px] font-bold py-2 px-6 flex justify-between items-center border-b border-emerald-900/60 shrink-0">
        <div className="flex items-center gap-4">
          <span className="flex items-center gap-1.5"><Phone size={11} className="text-emerald-400" /> {phone}</span>
          <span className="flex items-center gap-1.5"><Mail size={11} className="text-emerald-400" /> {email}</span>
        </div>
        <div className="flex items-center gap-1.5 font-mono uppercase tracking-wider text-emerald-300 text-[10px]">
          <span>Motto:</span>
          <span className="text-white font-sans font-bold">{schoolMotto}</span>
        </div>
      </div>

      {/* NAVBAR */}
      <header className="bg-white border-b border-slate-200 py-3 px-6 shadow-sm sticky top-0 z-50 shrink-0">
        <div className="max-w-7xl mx-auto flex justify-between items-center">
          <div className="flex items-center gap-3">
            {schoolLogo ? (
              <img 
                src={schoolLogo} 
                alt="School Logo" 
                className="h-11 w-11 object-contain rounded-lg border border-slate-150 p-0.5 bg-slate-50"
                referrerPolicy="no-referrer"
              />
            ) : (
              <div className="h-11 w-11 bg-emerald-800 text-white rounded-xl flex items-center justify-center text-lg font-black shadow-lg shadow-emerald-800/10 font-mono">
                {schoolName.substring(0, 2).toUpperCase()}
              </div>
            )}
            <div>
              <h1 className="text-sm font-black text-slate-800 uppercase tracking-wider leading-none">{schoolName}</h1>
              <span className="text-[10px] text-slate-400 font-bold uppercase tracking-widest mt-1 block">Portal Website</span>
            </div>
          </div>

          <nav className="flex items-center gap-1.5">
            {[
              { id: 'home', label: 'Home' },
              { id: 'about', label: 'About Us' },
              { id: 'admissions', label: 'Admissions' },
              { id: 'portal', label: 'Student & Staff Portal' }
            ].map(tab => (
              <button
                key={tab.id}
                onClick={() => setActiveTab(tab.id as any)}
                className={`px-4 py-2 rounded-lg text-xs font-black transition-all ${
                  activeTab === tab.id 
                    ? 'bg-emerald-850 text-white shadow-md shadow-emerald-800/10' 
                    : tab.id === 'portal'
                    ? 'bg-emerald-50 text-emerald-850 hover:bg-emerald-100 border border-emerald-150'
                    : 'text-slate-600 hover:bg-slate-100 hover:text-slate-900'
                }`}
              >
                {tab.label}
              </button>
            ))}
          </nav>
        </div>
      </header>

      {/* MAIN CONTAINER */}
      <main className="flex-1">
        
        {/* HOMEPAGE VIEW */}
        {activeTab === 'home' && (
          <div className="animate-fade-in">
            {/* HERO SECTION */}
            <section className="bg-slate-900 text-white py-20 px-6 relative overflow-hidden">
              <div 
                className="absolute top-0 right-0 w-[45%] h-full opacity-35 bg-cover bg-center"
                style={{ 
                  backgroundImage: `linear-gradient(to left, rgba(15, 23, 42, 0) 10%, rgba(15, 23, 42, 1) 90%), url('https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=800')` 
                }}
              ></div>
              <div className="absolute -top-10 -left-10 w-96 h-96 rounded-full bg-emerald-600/10 blur-3xl"></div>
              
              <div className="max-w-7xl mx-auto relative z-10 grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
                <div className="lg:col-span-7 space-y-6">
                  <span className="inline-flex items-center gap-1.5 px-3 py-1 bg-emerald-500/10 text-emerald-400 rounded-full text-[10px] font-black uppercase tracking-wider border border-emerald-500/20">
                    <CheckCircle2 size={11} /> High Standard Education
                  </span>
                  <h2 className="text-3xl lg:text-5xl font-black tracking-tight leading-tight">
                    {homeHeroTitle}
                  </h2>
                  <p className="text-slate-300 text-sm lg:text-base leading-relaxed max-w-xl">
                    {homeHeroSubtitle}
                  </p>
                  <div className="flex gap-3">
                    <button 
                      onClick={() => setActiveTab('admissions')} 
                      className="px-5 py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-xl text-xs font-black uppercase tracking-wider transition-all flex items-center gap-2 shadow-lg shadow-emerald-500/15"
                    >
                      Enroll Now <ArrowRight size={14} />
                    </button>
                    <button 
                      onClick={() => setActiveTab('about')} 
                      className="px-5 py-3 bg-slate-800 hover:bg-slate-700 text-slate-200 rounded-xl text-xs font-black uppercase tracking-wider transition-all border border-slate-700"
                    >
                      Explore Our History
                    </button>
                  </div>
                </div>
              </div>
            </section>

            {/* QUICK STATS */}
            <section className="bg-white border-b border-slate-200 py-8 px-6">
              <div className="max-w-7xl mx-auto grid grid-cols-2 md:grid-cols-4 gap-6">
                {[
                  { value: '100%', label: 'WAEC / NECO Pass Rate' },
                  { value: '25+', label: 'Elite Class Teachers' },
                  { value: '15+', label: 'Academic Subjects' },
                  { value: '100%', label: 'Automated Portals' }
                ].map((stat, idx) => (
                  <div key={idx} className="text-center p-4 border-r last:border-0 border-slate-100">
                    <div className="text-2xl font-black text-emerald-850 font-mono">{stat.value}</div>
                    <div className="text-[10px] text-slate-400 font-bold uppercase mt-1 tracking-wider">{stat.label}</div>
                  </div>
                ))}
              </div>
            </section>

            {/* VALUES / FRAMEWORK SECTION */}
            <section className="py-20 px-6 max-w-7xl mx-auto">
              <div className="text-center max-w-2xl mx-auto mb-16 space-y-3">
                <span className="text-[10px] text-emerald-600 font-black tracking-widest uppercase">Institution Core</span>
                <h3 className="text-2xl lg:text-3xl font-black text-slate-800 tracking-tight">{homeSection1Title}</h3>
                <p className="text-slate-500 text-xs leading-relaxed font-semibold">{homeSection1Body}</p>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
                {[
                  { title: homeFeature1Title, desc: homeFeature1Desc, bg: 'bg-emerald-50 text-emerald-700' },
                  { title: homeFeature2Title, desc: homeFeature2Desc, bg: 'bg-indigo-50 text-indigo-700' },
                  { title: homeFeature3Title, desc: homeFeature3Desc, bg: 'bg-teal-50 text-teal-700' }
                ].map((feat, idx) => (
                  <div key={idx} className="bg-white border border-slate-200 p-6 rounded-2xl shadow-sm hover:shadow-md transition-all space-y-4">
                    <div className={`h-10 w-10 ${feat.bg} rounded-xl flex items-center justify-center font-black text-lg`}>
                      {idx + 1}
                    </div>
                    <h4 className="text-sm font-black text-slate-800 uppercase tracking-tight">{feat.title}</h4>
                    <p className="text-slate-500 text-xs leading-relaxed font-semibold">{feat.desc}</p>
                  </div>
                ))}
              </div>
            </section>

            {/* CALL TO ACTION */}
            <section className="bg-emerald-900 text-white py-16 px-6 text-center relative overflow-hidden">
              <div className="absolute -bottom-20 -right-20 w-80 h-80 rounded-full bg-emerald-850 blur-3xl opacity-50"></div>
              <div className="max-w-3xl mx-auto relative z-10 space-y-6">
                <h3 className="text-xl lg:text-3xl font-black">Ready to unlock your academic potentials?</h3>
                <p className="text-emerald-100 text-xs leading-relaxed max-w-lg mx-auto">
                  Sign up for digital assessments, check dynamic continuous grade sheets, and manage all library card checkouts under a unified database ledger.
                </p>
                <button 
                  onClick={() => setActiveTab('portal')}
                  className="px-6 py-2.5 bg-white text-emerald-900 hover:bg-emerald-50 rounded-xl text-xs font-black uppercase tracking-wider transition-all"
                >
                  Access Student/Staff Portal
                </button>
              </div>
            </section>
          </div>
        )}

        {/* ABOUT US VIEW */}
        {activeTab === 'about' && (
          <div className="animate-fade-in py-16 px-6 max-w-7xl mx-auto space-y-16">
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
              <div className="lg:col-span-7 space-y-6">
                <span className="text-[10px] text-emerald-600 font-black tracking-widest uppercase">Learn About Us</span>
                <h3 className="text-2xl lg:text-4xl font-black text-slate-800 tracking-tight leading-tight">
                  {aboutTitle}
                </h3>
                <p className="text-slate-600 text-xs leading-relaxed font-semibold">
                  {aboutHistory}
                </p>

                <div className="border-l-4 border-emerald-600 pl-4 bg-emerald-50/50 py-3 rounded-r-lg">
                  <p className="text-slate-700 text-xs italic font-semibold leading-relaxed">
                    "{aboutPrincipalWelcome}"
                  </p>
                  <p className="text-[10px] text-slate-500 font-bold uppercase mt-2 tracking-wider">
                    — Principal Address
                  </p>
                </div>
              </div>
              <div className="lg:col-span-5">
                <img 
                  src={settings.web_about_image || "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=600"} 
                  alt="School Campus Life" 
                  className="rounded-2xl border border-slate-200 shadow-md object-cover h-64 w-full bg-white"
                  referrerPolicy="no-referrer"
                />
              </div>
            </div>

            {/* MISSION & VISION */}
            <div className="grid grid-cols-1 md:grid-cols-2 gap-8 border-t border-slate-200 pt-16">
              <div className="bg-slate-900 text-white p-8 rounded-2xl space-y-4 shadow-sm">
                <div className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-400 uppercase tracking-widest">
                  <ShieldCheck size={16} /> Our Core Mission
                </div>
                <p className="text-slate-300 text-xs leading-relaxed font-medium">
                  {aboutMission}
                </p>
              </div>
              <div className="bg-white border border-slate-200 p-8 rounded-2xl space-y-4 shadow-sm">
                <div className="inline-flex items-center gap-1.5 text-xs font-black text-emerald-800 uppercase tracking-widest">
                  <Award size={16} /> Our Golden Vision
                </div>
                <p className="text-slate-500 text-xs leading-relaxed font-semibold">
                  {aboutVision}
                </p>
              </div>
            </div>
          </div>
        )}

        {/* ADMISSIONS VIEW */}
        {activeTab === 'admissions' && (
          <div className="animate-fade-in py-16 px-6 max-w-7xl mx-auto space-y-12">
            
            {/* Admissions Progress Indicator */}
            {admissionsStep !== 'info' && (
              <div className="max-w-2xl mx-auto">
                <div className="flex items-center justify-between text-xs font-bold text-slate-400 uppercase tracking-wider">
                  <span className={admissionsStep === 'form' ? 'text-emerald-700 font-black' : 'text-slate-500'}>1. Details Form</span>
                  <div className="h-0.5 bg-slate-200 flex-1 mx-4"></div>
                  <span className={admissionsStep === 'payment' ? 'text-emerald-700 font-black' : 'text-slate-500'}>2. Secure Payment</span>
                  <div className="h-0.5 bg-slate-200 flex-1 mx-4"></div>
                  <span className={admissionsStep === 'success' ? 'text-emerald-700 font-black' : 'text-slate-500'}>3. Success Receipt</span>
                </div>
              </div>
            )}

            {admissionsStep === 'info' && (
              <div className="space-y-16">
                <div className="text-center max-w-2xl mx-auto space-y-3">
                  <span className="text-[10px] text-emerald-600 font-black tracking-widest uppercase bg-emerald-50 px-2.5 py-1 rounded-full">Admissions Cycle Open</span>
                  <h3 className="text-2xl lg:text-3xl font-black text-slate-800 tracking-tight">{admissionsTitle}</h3>
                  <p className="text-slate-500 text-xs leading-relaxed font-semibold">Enrollment procedures and terms criteria for secondary and primary arms.</p>
                </div>

                <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
                  {/* Process Card */}
                  <div className="lg:col-span-8 bg-white border border-slate-200 p-8 rounded-2xl shadow-sm space-y-6">
                    <div className="space-y-4">
                      <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-150 pb-2">
                        <FileText size={16} className="text-emerald-700" /> Enrollment Procedure
                      </h4>
                      <p className="text-slate-600 text-xs leading-relaxed font-semibold">{admissionsProcess}</p>
                    </div>

                    <div className="space-y-4 pt-4 border-t border-slate-100">
                      <h4 className="text-sm font-black text-slate-800 uppercase tracking-wider flex items-center gap-2 border-b border-slate-150 pb-2">
                        <Users size={16} className="text-emerald-700" /> Minimum Entry Criteria
                      </h4>
                      <p className="text-slate-600 text-xs leading-relaxed font-semibold">{admissionsCriteria}</p>
                    </div>
                  </div>

                  {/* Financial Support Card */}
                  <div className="lg:col-span-4 bg-slate-900 text-white p-6 rounded-2xl shadow-md space-y-6">
                    <h4 className="text-xs font-black uppercase tracking-widest text-emerald-400">Financial Transparency</h4>
                    <div className="space-y-3">
                      <p className="text-[11px] leading-relaxed text-slate-300 font-semibold">{admissionsFeesOverview}</p>
                      <div className="bg-slate-850 border border-slate-700 p-3 rounded-lg text-[10px] text-slate-200 font-bold leading-normal">
                        Application Fee: <span className="text-emerald-400 font-black">₦{(settings.admission_fee || 5000).toLocaleString()}</span>
                      </div>
                    </div>
                    <button 
                      onClick={() => setAdmissionsStep('form')}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-500 text-white rounded-lg text-xs font-black uppercase tracking-widest transition-all min-h-[44px]"
                    >
                      Apply Online Now
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 1: ADMISSIONS APPLICATION FORM */}
            {admissionsStep === 'form' && (
              <div className="max-w-2xl mx-auto bg-white border border-slate-200 p-6 md:p-8 rounded-2xl shadow-sm space-y-6 animate-scale-in">
                <div>
                  <h4 className="text-base font-black uppercase text-slate-800">Online Student Admission Application</h4>
                  <p className="text-xs text-slate-400 font-semibold mt-1">Please provide complete, authentic educational and medical reports for candidate evaluation.</p>
                </div>

                <form onSubmit={(e) => { e.preventDefault(); setAdmissionsStep('payment'); }} className="space-y-4 font-semibold text-slate-600 text-xs">
                  {/* Candidate Passport Photo Section */}
                  <div className="flex items-center gap-4 bg-slate-50 p-4 rounded-xl border border-slate-150">
                    <div className="relative h-16 w-16 rounded-full bg-slate-200 border border-slate-300 flex items-center justify-center overflow-hidden shrink-0">
                      {candidatePhoto ? (
                        <img src={candidatePhoto} alt="Candidate Preview" className="h-full w-full object-cover" />
                      ) : (
                        <span className="text-slate-400 font-bold text-[10px] uppercase text-center leading-tight">No Photo</span>
                      )}
                    </div>
                    <div className="space-y-1">
                      <label className="text-[10px] font-black text-slate-500 uppercase block font-bold">Candidate Passport Photo</label>
                      <p className="text-[9px] text-slate-400 font-medium">Please upload a passport-sized photograph of the student candidate (max 2MB).</p>
                      <div className="flex items-center gap-2">
                        <label className="cursor-pointer bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 rounded-md text-[9px] font-bold uppercase transition-all shadow-2xs">
                          Upload Photo
                          <input 
                            type="file" 
                            accept="image/*" 
                            className="hidden" 
                            onChange={(e) => {
                              const file = e.target.files?.[0];
                              if (file) {
                                if (file.size > 2 * 1024 * 1024) {
                                  alert("Image too large. Please select a photo under 2MB.");
                                  return;
                                }
                                const reader = new FileReader();
                                reader.onload = () => {
                                  if (typeof reader.result === 'string') {
                                    setCandidatePhoto(reader.result);
                                  }
                                };
                                reader.readAsDataURL(file);
                              }
                            }} 
                          />
                        </label>
                        {candidatePhoto && (
                          <button 
                            type="button" 
                            onClick={() => setCandidatePhoto(null)}
                            className="text-red-650 hover:text-red-850 text-[9px] font-bold uppercase transition-all"
                          >
                            Remove
                          </button>
                        )}
                      </div>
                    </div>
                  </div>

                  <div>
                    <label className="text-[10px] font-black uppercase text-slate-400 block mb-1 font-bold">Candidate's Full Name</label>
                    <input 
                      required
                      type="text" 
                      value={candidateName}
                      onChange={(e) => setCandidateName(e.target.value)}
                      placeholder="Enter full name of student candidate"
                      className="w-full border border-slate-200 p-3 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none min-h-[44px]"
                    />
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 block mb-1 font-bold">Date of Birth</label>
                      <input 
                        required
                        type="date" 
                        value={candidateDOB}
                        onChange={(e) => setCandidateDOB(e.target.value)}
                        className="w-full border border-slate-200 p-3 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none min-h-[44px]"
                      />
                    </div>
                    <div>
                      <label className="text-[10px] font-black uppercase text-slate-400 block mb-1 font-bold">Desired Admission Class</label>
                      <select 
                        required
                        value={candidateClassId}
                        onChange={(e) => setCandidateClassId(e.target.value)}
                        className="w-full border border-slate-200 p-3 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white min-h-[44px]"
                      >
                        <option value="">-- Select Class --</option>
                        {(state.classes || []).map((cls: any) => (
                          <option key={cls.id} value={cls.id}>{cls.class_name}</option>
                        ))}
                      </select>
                    </div>
                  </div>

                  {/* Drag and Drop File Selection for Report Card */}
                  <div className="border border-slate-150 rounded-xl p-4 bg-slate-50 space-y-3">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-bold">Last Term Report Card / Academic Result</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] text-slate-400 leading-normal mb-2">Upload a digital scan or PDF of the student's previous report card.</p>
                        <label className="cursor-pointer border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-lg p-4 bg-white text-center flex flex-col items-center justify-center transition-all min-h-[100px] gap-1.5 touch-manipulation">
                          <Upload className="text-emerald-600" size={20} />
                          <span className="text-[10px] font-black text-slate-600 block">
                            {reportCardFileName ? reportCardFileName : "Click to select or drag file"}
                          </span>
                          <input 
                            type="file" 
                            accept="image/*,application/pdf"
                            onChange={handleReportFileChange}
                            className="hidden" 
                          />
                        </label>
                      </div>
                      <div className="flex flex-col">
                        <p className="text-[10px] text-slate-400 leading-normal mb-2">Or, type or copy/paste a descriptive summary of academic performance:</p>
                        <textarea 
                          rows={4}
                          value={reportCardText}
                          onChange={(e) => setReportCardText(e.target.value)}
                          placeholder="Type summary details here if digital file is unavailable..."
                          className="w-full border border-slate-200 p-2.5 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white resize-none flex-1 leading-relaxed font-semibold"
                        />
                      </div>
                    </div>
                  </div>

                  {/* Drag and Drop File Selection for Medical Report */}
                  <div className="border border-slate-150 rounded-xl p-4 bg-slate-50 space-y-3">
                    <label className="text-[10px] font-black uppercase text-slate-400 block font-bold">Latest Medical Report Document</label>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                      <div>
                        <p className="text-[10px] text-slate-400 leading-normal mb-2">Upload a scan, hospital clearance, or medical certificate.</p>
                        <label className="cursor-pointer border-2 border-dashed border-slate-200 hover:border-emerald-400 rounded-lg p-4 bg-white text-center flex flex-col items-center justify-center transition-all min-h-[100px] gap-1.5 touch-manipulation">
                          <Upload className="text-emerald-600" size={20} />
                          <span className="text-[10px] font-black text-slate-600 block">
                            {medicalReportFileName ? medicalReportFileName : "Click to select or drag file"}
                          </span>
                          <input 
                            type="file" 
                            accept="image/*,application/pdf"
                            onChange={handleMedicalFileChange}
                            className="hidden" 
                          />
                        </label>
                      </div>
                      <div className="flex flex-col">
                        <p className="text-[10px] text-slate-400 leading-normal mb-2">Or, type any essential health clearances / medical info:</p>
                        <textarea 
                          rows={4}
                          value={medicalReportText}
                          onChange={(e) => setMedicalReportText(e.target.value)}
                          placeholder="Type blood group, allergies, immunizations, or medical comments..."
                          className="w-full border border-slate-200 p-2.5 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white resize-none flex-1 leading-relaxed font-semibold"
                        />
                      </div>
                    </div>
                  </div>

                  <div className="flex gap-2 pt-4">
                    <button 
                      type="button" 
                      onClick={() => setAdmissionsStep('info')}
                      className="flex-1 py-3 border border-slate-200 text-slate-600 font-bold hover:bg-slate-50 rounded-lg text-xs min-h-[44px] transition-all"
                    >
                      Back to Overview
                    </button>
                    <button 
                      type="submit" 
                      className="flex-1 py-3 bg-emerald-600 text-white font-black hover:bg-emerald-700 rounded-lg text-xs shadow min-h-[44px] transition-all"
                    >
                      Save Details & Proceed to Fee
                    </button>
                  </div>
                </form>
              </div>
            )}

            {/* STEP 2: SIMULATED SECURE PAYMENT GATEWAY */}
            {admissionsStep === 'payment' && (
              <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-md overflow-hidden animate-scale-in">
                <div className="bg-slate-950 p-6 text-white space-y-1">
                  <div className="flex justify-between items-center">
                    <span className="text-[9px] font-black uppercase tracking-widest text-emerald-400">Payment Gateway</span>
                    <ShieldCheck className="text-emerald-500" size={16} />
                  </div>
                  <h4 className="text-sm font-black uppercase">Application Fee Checkout</h4>
                  <p className="text-[10px] text-slate-400 font-medium leading-normal mt-1">
                    Paying non-refundable registration fee for <span className="text-white font-bold">{candidateName}</span>.
                  </p>
                </div>

                <div className="p-6 space-y-6 text-slate-600">
                  <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl flex justify-between items-center text-xs font-semibold">
                    <div>
                      <span className="text-[10px] font-bold text-slate-400 block uppercase font-mono">Item</span>
                      <span className="font-bold text-slate-700 mt-1 block">Enrollment Registration Fee</span>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] font-bold text-slate-400 block uppercase font-mono">Total Due</span>
                      <span className="font-black text-emerald-700 text-base mt-1 block">₦{(settings.admission_fee || 5000).toLocaleString()}</span>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <div className="flex items-center gap-1.5 border-b pb-2">
                      <CreditCard className="text-slate-400" size={14} />
                      <span className="text-[10px] font-black uppercase text-slate-400 tracking-wider font-mono">Debit / Credit Card Details</span>
                    </div>

                    <div className="space-y-3 font-semibold text-slate-650 text-xs">
                      <div>
                        <label className="text-[9px] font-black uppercase text-slate-400 block mb-1 font-bold">Card Number</label>
                        <input 
                          type="text" 
                          maxLength={19}
                          value={cardNumber}
                          onChange={(e) => {
                            let val = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                            let matches = val.match(/\d{4,16}/g);
                            let match = matches && matches[0] || '';
                            let parts = [];
                            for (let i=0, len=match.length; i<len; i+=4) {
                              parts.push(match.substring(i, i+4));
                            }
                            if (parts.length > 0) {
                              setCardNumber(parts.join(' '));
                            } else {
                              setCardNumber(val);
                            }
                          }}
                          placeholder="4000 1234 5678 9010"
                          className="w-full border border-slate-200 p-3 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white min-h-[44px]"
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-4">
                        <div>
                          <label className="text-[9px] font-black uppercase text-slate-400 block mb-1 font-bold">Expiry Date</label>
                          <input 
                            type="text" 
                            maxLength={5}
                            value={cardExpiry}
                            onChange={(e) => {
                              let val = e.target.value.replace(/\s+/g, '').replace(/[^0-9]/gi, '');
                              if (val.length >= 2) {
                                setCardExpiry(val.substring(0, 2) + '/' + val.substring(2, 4));
                              } else {
                                setCardExpiry(val);
                              }
                            }}
                            placeholder="MM/YY"
                            className="w-full border border-slate-200 p-3 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white min-h-[44px] text-center"
                          />
                        </div>
                        <div>
                          <label className="text-[9px] font-black uppercase text-slate-400 block mb-1 font-bold">CVV / CVC Code</label>
                          <input 
                            type="password" 
                            maxLength={3}
                            value={cardCVV}
                            onChange={(e) => setCardCVV(e.target.value.replace(/[^0-9]/gi, ''))}
                            placeholder="•••"
                            className="w-full border border-slate-200 p-3 rounded-lg text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none bg-white min-h-[44px] text-center"
                          />
                        </div>
                      </div>
                    </div>
                  </div>

                  <div className="space-y-2 pt-2 border-t border-slate-100">
                    <button 
                      type="button" 
                      onClick={() => {
                        setIsPaying(true);
                        setTimeout(() => {
                          setIsPaying(false);
                          
                          // Process final submission in global state
                          const refNum = "REF-" + Math.random().toString(36).substring(2, 9).toUpperCase();
                          setSubRef(refNum);

                          const newApp = {
                            id: "adm_" + Math.random().toString(36).substring(2, 9),
                            studentName: candidateName,
                            dob: candidateDOB,
                            photo: candidatePhoto,
                            targetClassId: candidateClassId,
                            targetClassName: state.classes.find((c: any) => c.id === candidateClassId)?.class_name || "N/A",
                            medicalReportUrlOrText: medicalReportFile || medicalReportText || "None specified",
                            medicalReportFileName: medicalReportFileName || undefined,
                            reportCardUrlOrText: reportCardFile || reportCardText || "None specified",
                            reportCardFileName: reportCardFileName || undefined,
                            applicationFee: settings.admission_fee || 5000,
                            paymentStatus: 'completed',
                            paymentReference: "PAY-" + Math.random().toString(36).substring(2, 9).toUpperCase(),
                            createdAt: new Date().toISOString(),
                            updatedAt: new Date().toISOString()
                          };

                          const updatedApps = [...(state.admission_applications || []), newApp];

                          const newNotif = {
                            id: "not_" + Math.random().toString(36).substring(2, 9),
                            title: "New Admission Application",
                            message: `${candidateName} has submitted an admission application for ${newApp.targetClassName} (Status: Paid).`,
                            type: "admission",
                            user_id: "admin",
                            read: false,
                            created_at: new Date().toISOString()
                          };

                          updateState({
                            ...state,
                            admission_applications: updatedApps,
                            notifications: [newNotif, ...(state.notifications || [])]
                          });

                          setAdmissionsStep('success');
                        }, 1200);
                      }}
                      className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-lg text-xs shadow flex items-center justify-center gap-2 transition-all min-h-[44px]"
                    >
                      {isPaying ? "Processing Card..." : `Pay ₦${(settings.admission_fee || 5000).toLocaleString()} Now`}
                    </button>
                    <button 
                      type="button" 
                      onClick={() => {
                        const refNum = "REF-" + Math.random().toString(36).substring(2, 9).toUpperCase();
                        setSubRef(refNum);

                        const newApp = {
                          id: "adm_" + Math.random().toString(36).substring(2, 9),
                          studentName: candidateName,
                          dob: candidateDOB,
                          photo: candidatePhoto,
                          targetClassId: candidateClassId,
                          targetClassName: state.classes.find((c: any) => c.id === candidateClassId)?.class_name || "N/A",
                          medicalReportUrlOrText: medicalReportFile || medicalReportText || "None specified",
                          medicalReportFileName: medicalReportFileName || undefined,
                          reportCardUrlOrText: reportCardFile || reportCardText || "None specified",
                          reportCardFileName: reportCardFileName || undefined,
                          applicationFee: settings.admission_fee || 5000,
                          paymentStatus: 'pending',
                          createdAt: new Date().toISOString(),
                          updatedAt: new Date().toISOString()
                        };

                        const updatedApps = [...(state.admission_applications || []), newApp];

                        const newNotif = {
                          id: "not_" + Math.random().toString(36).substring(2, 9),
                          title: "New Admission Application",
                          message: `${candidateName} has submitted an admission application for ${newApp.targetClassName} (Status: Pending Payment).`,
                          type: "admission",
                          user_id: "admin",
                          read: false,
                          created_at: new Date().toISOString()
                        };

                        updateState({
                          ...state,
                          admission_applications: updatedApps,
                          notifications: [newNotif, ...(state.notifications || [])]
                        });

                        setAdmissionsStep('success');
                      }}
                      className="w-full py-3 border border-slate-200 text-slate-500 hover:text-slate-800 text-xs font-bold rounded-lg transition-all min-h-[44px]"
                    >
                      Submit & Pay Cash / Later (Mark Pending)
                    </button>
                    <button 
                      type="button" 
                      onClick={() => setAdmissionsStep('form')}
                      className="w-full py-2 text-[10px] text-slate-400 hover:underline transition-all font-bold block text-center font-mono"
                    >
                      Edit Application Details
                    </button>
                  </div>
                </div>
              </div>
            )}

            {/* STEP 3: CONFIRMATION SUCCESS RECEIPT */}
            {admissionsStep === 'success' && (
              <div className="max-w-md mx-auto bg-white border border-slate-200 rounded-2xl shadow-lg p-6 md:p-8 text-center space-y-6 animate-scale-in">
                <div className="h-16 w-16 bg-emerald-50 rounded-full flex items-center justify-center mx-auto border border-emerald-100">
                  <Check className="text-emerald-600" size={32} />
                </div>

                <div className="space-y-2">
                  <h4 className="text-lg font-black text-slate-800 uppercase tracking-tight">Application Submitted!</h4>
                  <p className="text-xs font-semibold text-slate-500 leading-relaxed">
                    The admission profile for <span className="text-slate-700 font-bold">{candidateName}</span> has been securely lodged in the student registration database.
                  </p>
                </div>

                <div className="bg-slate-50 border border-slate-150 p-4 rounded-xl text-left space-y-2.5 font-semibold text-slate-600 text-xs">
                  <div className="flex justify-between border-b pb-1.5 font-semibold">
                    <span className="text-slate-400 text-[10px] uppercase font-mono">Form Reference</span>
                    <span className="font-mono text-slate-800 font-bold">{subRef}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5 font-semibold">
                    <span className="text-slate-400 text-[10px] uppercase font-mono">Candidate Name</span>
                    <span className="text-slate-800">{candidateName}</span>
                  </div>
                  <div className="flex justify-between border-b pb-1.5 font-semibold">
                    <span className="text-slate-400 text-[10px] uppercase font-mono">Class Desired</span>
                    <span className="text-slate-800">{state.classes.find((c: any) => c.id === candidateClassId)?.class_name || "N/A"}</span>
                  </div>
                  <div className="flex justify-between font-semibold">
                    <span className="text-slate-400 text-[10px] uppercase font-mono">Payment Status</span>
                    <span className="bg-emerald-50 text-emerald-700 font-black px-2 py-0.5 rounded text-[10px] uppercase">
                      {state.admission_applications?.[state.admission_applications.length - 1]?.paymentStatus === 'completed' ? 'Paid & Verified' : 'Pending Payment'}
                    </span>
                  </div>
                </div>

                <p className="text-[10px] text-slate-400 leading-normal font-medium max-w-sm mx-auto">
                  Our administrative admissions board will review your continuous academic records and medical disclosures. We will contact your guardian shortly.
                </p>

                <div className="pt-4 border-t border-slate-100">
                  <button 
                    type="button" 
                    onClick={() => {
                      setCandidateName('');
                      setCandidateDOB('');
                      setCandidateClassId('');
                      setMedicalReportText('');
                      setMedicalReportFile(null);
                      setMedicalReportFileName('');
                      setReportCardText('');
                      setReportCardFile(null);
                      setReportCardFileName('');
                      setCardNumber('');
                      setCardExpiry('');
                      setCardCVV('');
                      setAdmissionsStep('info');
                    }}
                    className="w-full py-3 bg-emerald-600 hover:bg-emerald-700 text-white font-black rounded-lg text-xs tracking-wider uppercase transition-all min-h-[44px]"
                  >
                    Finish & Start New Application
                  </button>
                </div>
              </div>
            )}

          </div>
        )}

        {/* PORTAL LOGIN VIEW */}
        {activeTab === 'portal' && (
          <div className="animate-fade-in py-16 px-6 max-w-4xl mx-auto">
            <div className="w-full bg-slate-800 rounded-2xl border border-slate-700 overflow-hidden shadow-2xl relative z-10 grid grid-cols-1 md:grid-cols-2 min-h-[460px]">
              
              {/* Left Column: Brand Emblem */}
              <div 
                className="p-10 text-white flex flex-col justify-between relative"
                style={{ background: `linear-gradient(135deg, ${settings.color_gradient_start || '#064e3b'}, ${settings.color_gradient_end || '#022c22'})` }}
              >
                <div>
                  <div className="flex items-center gap-3">
                    {schoolLogo ? (
                      <img 
                        src={schoolLogo} 
                        alt="School Logo" 
                        className="h-9 w-9 object-contain rounded-lg shadow-md bg-white p-0.5" 
                        referrerPolicy="no-referrer"
                      />
                    ) : (
                      <div 
                        className="h-9 w-9 bg-white rounded-lg flex items-center justify-center font-black text-lg shadow-md"
                        style={{ color: settings.color_gradient_start || '#064e3b' }}
                      >
                        {(settings.login_title || "GC Lagos").charAt(0).toUpperCase()}
                      </div>
                    )}
                    <h1 
                      className="text-xs font-black uppercase tracking-wider"
                      style={{ color: settings.color_secondary || '#67e8f9' }}
                    >
                      {settings.login_title || "GC Lagos"}
                    </h1>
                  </div>
                  <h2 className="text-xl font-black mt-8 leading-tight">
                    {settings.login_heading || "Nigerian School Management System"}
                  </h2>
                  <p className="text-[11px] mt-3 leading-relaxed opacity-90">
                    {settings.login_description || "A high-fidelity academic portal for primary and secondary schools. Design dynamic continuous assessment formulas, generate positioned rankings, accept tuition ledgers, and manage student borrowing schedules."}
                  </p>
                </div>
   
                <div 
                  className="border-t pt-4 mt-6"
                  style={{ borderColor: `${settings.color_primary || '#059669'}40` }}
                >
                  <span 
                    className="text-[9px] font-black uppercase tracking-widest block"
                    style={{ color: settings.color_secondary || '#34d399' }}
                  >
                    {settings.login_side_header || "System Standard"}
                  </span>
                  <p className="text-[10px] opacity-75 mt-1 leading-normal">
                    {settings.login_side_description || "Multi-Role Isolation: Admin, Academic Teacher, Bursar & Accountant, Librarian, and Student profiles."}
                  </p>
                </div>
              </div>
   
              {/* Right Column: Authenticate */}
              <div className="p-10 bg-slate-800 flex flex-col justify-center">
                <h3 className="text-sm font-black text-white mb-1 uppercase tracking-wider">Access Portal</h3>
                <p className="text-[11px] text-slate-400 font-semibold mb-6">Enter official academic credentials to authenticate</p>
   
                {errorMessage && (
                  <div className="mb-4 bg-red-950/40 border border-red-500/20 p-2.5 rounded text-[10px] font-bold text-red-400 leading-normal">
                    {errorMessage}
                  </div>
                )}
   
                <form onSubmit={handleLoginSubmit} className="space-y-4">
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Username / ID</label>
                    <input
                      required
                      type="text"
                      value={loginForm.username}
                      onChange={e => setLoginForm({ ...loginForm, username: e.target.value })}
                      className="w-full bg-slate-700/50 border border-slate-600/60 text-white rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="e.g. admin, accountant"
                    />
                  </div>
                  <div>
                    <label className="text-[9px] font-bold text-slate-400 uppercase block mb-1">Access Password</label>
                    <input
                      required
                      type="password"
                      value={loginForm.password}
                      onChange={e => setLoginForm({ ...loginForm, password: e.target.value })}
                      className="w-full bg-slate-700/50 border border-slate-600/60 text-white rounded p-2 text-xs focus:outline-none focus:ring-1 focus:ring-emerald-500"
                      placeholder="••••••••"
                    />
                  </div>
   
                  <button 
                    type="submit" 
                    className="w-full text-white font-bold p-2 text-xs transition-colors shadow hover:brightness-110 rounded uppercase tracking-wider"
                    style={{ backgroundColor: settings.color_primary || '#059669' }}
                  >
                    Authenticate User
                  </button>
                </form>

              </div>
   
            </div>
          </div>
        )}

      </main>

      {/* FOOTER */}
      <footer className="bg-slate-900 text-slate-400 py-10 px-6 border-t border-slate-800 mt-auto shrink-0">
        <div className="max-w-7xl mx-auto flex flex-col md:flex-row justify-between items-center gap-6 text-xs font-semibold">
          <div className="flex items-center gap-2">
            <span className="text-white font-black text-sm uppercase">{schoolName}</span>
          </div>
          <div className="flex gap-4">
            <button onClick={() => setActiveTab('home')} className="hover:text-white transition-colors">Home</button>
            <button onClick={() => setActiveTab('about')} className="hover:text-white transition-colors">About Us</button>
            <button onClick={() => setActiveTab('admissions')} className="hover:text-white transition-colors">Admissions</button>
            <button onClick={() => setActiveTab('portal')} className="hover:text-white transition-colors">Access Portal</button>
          </div>
          <p className="text-slate-500 text-[10px]">
            &copy; {new Date().getFullYear()} {schoolName}. Real-Time school ledger system.
          </p>
        </div>
      </footer>
    </div>
  );
}
