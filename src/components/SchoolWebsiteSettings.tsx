import React, { useState } from 'react';
import { 
  Globe, Layout, Info, FileText, Upload, Check, RefreshCw, Eye, Save 
} from 'lucide-react';

interface SchoolWebsiteSettingsProps {
  state: any;
  updateState: (newState: any) => void;
  showToast: (message: string) => void;
  logAdminAction: (action: string, module: string, details: string) => void;
}

export default function SchoolWebsiteSettings({
  state,
  updateState,
  showToast,
  logAdminAction
}: SchoolWebsiteSettingsProps) {
  const [subTab, setSubTab] = useState<'branding' | 'home' | 'about' | 'admissions'>('branding');
  
  const settings = state.settings || {};

  // Local Form states initialized from state.settings
  const [schoolName, setSchoolName] = useState(settings.school_name || "Government College, Lagos");
  const [schoolMotto, setSchoolMotto] = useState(settings.school_motto || "Knowledge, Discipline and Excellence");
  const [schoolLogo, setSchoolLogo] = useState(settings.school_logo || "");
  const [contactPhone, setContactPhone] = useState(settings.phone || "+234 803 123 4567");
  const [contactEmail, setContactEmail] = useState(settings.email || "info@gclagos.edu.ng");
  const [schoolAddress, setSchoolAddress] = useState(settings.school_address || "12, Kingsway Road, Ikoyi, Lagos State, Nigeria");

  // Homepage inputs
  const [webHomeHeroTitle, setWebHomeHeroTitle] = useState(
    settings.web_home_hero_title || "Empowering the Next Generation of Global Leaders"
  );
  const [webHomeHeroSubtitle, setWebHomeHeroSubtitle] = useState(
    settings.web_home_hero_subtitle || "A premier institution focused on high academic performance, moral rectitude, and technical prowess."
  );
  const [webHomeSection1Title, setWebHomeSection1Title] = useState(
    settings.web_home_section1_title || "Our Integrated Educational Framework"
  );
  const [webHomeSection1Body, setWebHomeSection1Body] = useState(
    settings.web_home_section1_body || "We offer a balanced secondary and primary educational syllabus that blends rigorous Nigerian curricula with global standard learning practices."
  );
  const [webHomeFeature1Title, setWebHomeFeature1Title] = useState(
    settings.web_home_feature1_title || "Academic Excellence"
  );
  const [webHomeFeature1Desc, setWebHomeFeature1Desc] = useState(
    settings.web_home_feature1_desc || "Fostered by highly qualified class instructors and subject specialized teachers tracking continuous performance."
  );
  const [webHomeFeature2Title, setWebHomeFeature2Title] = useState(
    settings.web_home_feature2_title || "Holistic Discipline"
  );
  const [webHomeFeature2Desc, setWebHomeFeature2Desc] = useState(
    settings.web_home_feature2_desc || "Raising children with strong integrity, moral leadership skills, and respect for community and service."
  );
  const [webHomeFeature3Title, setWebHomeFeature3Title] = useState(
    settings.web_home_feature3_title || "Modern Science & Tech Labs"
  );
  const [webHomeFeature3Desc, setWebHomeFeature3Desc] = useState(
    settings.web_home_feature3_desc || "Fully equipped chemistry, physics, and computer science laboratories with secure digital access policies."
  );

  // About us inputs
  const [webAboutTitle, setWebAboutTitle] = useState(
    settings.web_about_title || "Fostering Academic Achievement Since Foundation"
  );
  const [webAboutPrincipalWelcome, setWebAboutPrincipalWelcome] = useState(
    settings.web_about_principal_welcome || "Welcome to our official school community. Under my administration, we have committed ourselves to raising the banner of scholastic excellence. We work tirelessly with parents, dynamic teachers, and administrative bursars to ensure that every student's learning trajectory is optimized and securely tracked."
  );
  const [webAboutHistory, setWebAboutHistory] = useState(
    settings.web_about_history || "Founded as a beacon of education, our institution has grown to accommodate nursery, primary, junior, and senior secondary arms. We have pioneered interactive continuous assessment frameworks, leading to stellar outcomes in external examinations across West Africa."
  );
  const [webAboutMission, setWebAboutMission] = useState(
    settings.web_about_mission || "To nurture disciplined, innovative, and value-driven children equipped to lead and contribute meaningfully to global society."
  );
  const [webAboutVision, setWebAboutVision] = useState(
    settings.web_about_vision || "To be the premier school of choice in West Africa, synonymous with academic distinction, high moral standards, and technological integration."
  );

  // Admissions inputs
  const [webAdmissionsTitle, setWebAdmissionsTitle] = useState(
    settings.web_admissions_title || "Seamless Enrollment and Admission Portal"
  );
  const [webAdmissionsProcess, setWebAdmissionsProcess] = useState(
    settings.web_admissions_process || "Guardians can easily initiate an admission inquiry. The process involves filling out the diagnostic questionnaire, submitting past academic transcripts, and having the child sit for an entry-level evaluation."
  );
  const [webAdmissionsCriteria, setWebAdmissionsCriteria] = useState(
    settings.web_admissions_criteria || "Admissions are granted based on space availability, past academic performance reports, and diagnostic test results. Minimum age criteria: Nursery (3+), Primary (5+), Junior Secondary (10+)."
  );
  const [webAdmissionsFeesOverview, setWebAdmissionsFeesOverview] = useState(
    settings.web_admissions_fees_overview || "Our tuition structure is highly transparent, categorizing charges across developmental levies, hostel fees, and exam requirements. Verified payments are instantly credited to student ledger balance sheets."
  );

  // New states for About Us page image and customizable admission fee
  const [webAboutImage, setWebAboutImage] = useState(
    settings.web_about_image || "https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=600"
  );
  const [admissionFee, setAdmissionFee] = useState(
    settings.admission_fee || 5000
  );

  const handleImageUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Error: Image size must be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setWebAboutImage(reader.result);
        showToast("Image uploaded and saved successfully!");
      }
    };
    reader.readAsDataURL(file);
  };

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) {
      showToast("Error: Logo size must be under 2MB.");
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setSchoolLogo(reader.result);
        showToast("Logo uploaded and prepared! Remember to save settings below.");
      }
    };
    reader.readAsDataURL(file);
  };

  // Pre-configured logo presets for easy branding
  const logoPresets = [
    { name: "Emerald Shield", url: "https://images.unsplash.com/photo-1546410531-bb4caa6b424d?auto=format&fit=crop&q=80&w=150" },
    { name: "Blue Crest", url: "https://images.unsplash.com/photo-1592280771190-3e2e4d571952?auto=format&fit=crop&q=80&w=150" },
    { name: "Book Emblem", url: "https://images.unsplash.com/photo-1516534775068-ba3e84589b90?auto=format&fit=crop&q=80&w=150" },
    { name: "Graduation Cap Symbol", url: "https://images.unsplash.com/photo-1509062522246-3755977927d7?auto=format&fit=crop&q=80&w=150" }
  ];

  const handleSaveAll = (e: React.FormEvent) => {
    e.preventDefault();

    const updatedSettings = {
      ...settings,
      school_name: schoolName,
      school_motto: schoolMotto,
      school_logo: schoolLogo,
      phone: contactPhone,
      email: contactEmail,
      school_address: schoolAddress,

      // Homepage
      web_home_hero_title: webHomeHeroTitle,
      web_home_hero_subtitle: webHomeHeroSubtitle,
      web_home_section1_title: webHomeSection1Title,
      web_home_section1_body: webHomeSection1Body,
      web_home_feature1_title: webHomeFeature1Title,
      web_home_feature1_desc: webHomeFeature1Desc,
      web_home_feature2_title: webHomeFeature2Title,
      web_home_feature2_desc: webHomeFeature2Desc,
      web_home_feature3_title: webHomeFeature3Title,
      web_home_feature3_desc: webHomeFeature3Desc,

      // About
      web_about_title: webAboutTitle,
      web_about_principal_welcome: webAboutPrincipalWelcome,
      web_about_history: webAboutHistory,
      web_about_mission: webAboutMission,
      web_about_vision: webAboutVision,
      web_about_image: webAboutImage, // New variable saved

      // Admissions
      web_admissions_title: webAdmissionsTitle,
      web_admissions_process: webAdmissionsProcess,
      web_admissions_criteria: webAdmissionsCriteria,
      web_admissions_fees_overview: webAdmissionsFeesOverview,
      admission_fee: Number(admissionFee) // New variable saved
    };

    updateState({
      ...state,
      settings: updatedSettings
    });

    logAdminAction(
      "Updated School Website Settings",
      "Branding & CMS",
      `Modified homepage, about, and admissions page text and customized logo.`
    );

    showToast("School Website Settings successfully updated and live synced!");
  };

  const resetToDefaults = () => {
    if (confirm("Are you sure you want to revert all page content to system default texts? This will clear custom edits.")) {
      setWebHomeHeroTitle("Empowering the Next Generation of Global Leaders");
      setWebHomeHeroSubtitle("A premier institution focused on high academic performance, moral rectitude, and technical prowess.");
      setWebHomeSection1Title("Our Integrated Educational Framework");
      setWebHomeSection1Body("We offer a balanced secondary and primary educational syllabus that blends rigorous Nigerian curricula with global standard learning practices.");
      setWebHomeFeature1Title("Academic Excellence");
      setWebHomeFeature1Desc("Fostered by highly qualified class instructors and subject specialized teachers tracking continuous performance.");
      setWebHomeFeature2Title("Holistic Discipline");
      setWebHomeFeature2Desc("Raising children with strong integrity, moral leadership skills, and respect for community and service.");
      setWebHomeFeature3Title("Modern Science & Tech Labs");
      setWebHomeFeature3Desc("Fully equipped chemistry, physics, and computer science laboratories with secure digital access policies.");
      setWebAboutTitle("Fostering Academic Achievement Since Foundation");
      setWebAboutPrincipalWelcome("Welcome to our official school community. Under my administration, we have committed ourselves to raising the banner of scholastic excellence. We work tirelessly with parents, dynamic teachers, and administrative bursars to ensure that every student's learning trajectory is optimized and securely tracked.");
      setWebAboutHistory("Founded as a beacon of education, our institution has grown to accommodate nursery, primary, junior, and senior secondary arms. We have pioneered interactive continuous assessment frameworks, leading to stellar outcomes in external examinations across West Africa.");
      setWebAboutMission("To nurture disciplined, innovative, and value-driven children equipped to lead and contribute meaningfully to global society.");
      setWebAboutVision("To be the premier school of choice in West Africa, synonymous with academic distinction, high moral standards, and technological integration.");
      setWebAdmissionsTitle("Seamless Enrollment and Admission Portal");
      setWebAdmissionsProcess("Guardians can easily initiate an admission inquiry. The process involves filling out the diagnostic questionnaire, submitting past academic transcripts, and having the child sit for an entry-level evaluation.");
      setWebAdmissionsCriteria("Admissions are granted based on space availability, past academic performance reports, and diagnostic test results. Minimum age criteria: Nursery (3+), Primary (5+), Junior Secondary (10+).");
      setWebAdmissionsFeesOverview("Our tuition structure is highly transparent, categorizing charges across developmental levies, hostel fees, and exam requirements. Verified payments are instantly credited to student ledger balance sheets.");
      
      showToast("Fields reset. Click 'Save Website Configuration' to commit changes.");
    }
  };

  return (
    <div className="bg-white rounded-xl border border-slate-200 shadow-sm overflow-hidden animate-fade-in">
      <div className="p-5 border-b border-slate-100 bg-slate-50/50 flex justify-between items-center">
        <div className="flex items-center gap-2">
          <Globe className="text-emerald-800" size={18} />
          <div>
            <h3 className="text-xs font-black uppercase text-slate-800">School Website Settings</h3>
            <p className="text-[10px] text-slate-400 font-bold uppercase tracking-wider">CMS control room to edit front-facing school web pages</p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetToDefaults}
            className="flex items-center gap-1 text-[10px] font-bold text-slate-500 hover:text-slate-800 bg-slate-100 hover:bg-slate-200 px-2.5 py-1.5 rounded-lg transition-all"
          >
            <RefreshCw size={12} /> Reset Defaults
          </button>
        </div>
      </div>

      <div className="grid grid-cols-12 gap-0">
        {/* Sub Navigation */}
        <div className="col-span-3 border-r border-slate-100 p-4 space-y-1 bg-slate-50/20">
          {[
            { id: 'branding', label: 'Identity & Logo', icon: Upload },
            { id: 'home', label: 'Homepage Content', icon: Layout },
            { id: 'about', label: 'About Us Page', icon: Info },
            { id: 'admissions', label: 'Admissions Page', icon: FileText }
          ].map(tab => {
            const Icon = tab.icon;
            return (
              <button
                key={tab.id}
                onClick={() => setSubTab(tab.id as any)}
                className={`w-full text-left px-3 py-2 rounded-lg text-xs font-black transition-all flex items-center gap-2 ${
                  subTab === tab.id 
                    ? 'bg-emerald-50 text-emerald-850' 
                    : 'text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Icon size={14} />
                <span>{tab.label}</span>
              </button>
            );
          })}

          <div className="pt-6 mt-6 border-t border-slate-100">
            <div className="bg-emerald-50/50 border border-emerald-100 rounded-lg p-3 text-[10px] leading-relaxed text-emerald-900 font-bold">
              🚀 <strong>Real-Time Sync:</strong> Front-facing pages automatically render edits immediately. Try logging out to view the live layout!
            </div>
          </div>
        </div>

        {/* Form Body */}
        <form onSubmit={handleSaveAll} className="col-span-9 p-6 space-y-6">
          
          {/* TAB 1: IDENTITY & LOGO */}
          {subTab === 'branding' && (
            <div className="space-y-4 animate-fade-in">
              <h4 className="text-xs font-black uppercase text-slate-700 border-b pb-2 mb-2">School Branding & Contacts</h4>
              
              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Official School Name</label>
                  <input
                    required
                    type="text"
                    value={schoolName}
                    onChange={e => setSchoolName(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">School Motto / Slogan</label>
                  <input
                    required
                    type="text"
                    value={schoolMotto}
                    onChange={e => setSchoolMotto(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="grid grid-cols-3 gap-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Public Phone Line</label>
                  <input
                    required
                    type="text"
                    value={contactPhone}
                    onChange={e => setContactPhone(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Official Contact Email</label>
                  <input
                    required
                    type="email"
                    value={contactEmail}
                    onChange={e => setContactEmail(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Physical Campus Address</label>
                  <input
                    required
                    type="text"
                    value={schoolAddress}
                    onChange={e => setSchoolAddress(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4 space-y-3">
                <label className="text-[10px] font-bold text-slate-400 uppercase block">School Logo Custom Image</label>
                <div className="flex gap-4 items-start">
                  <div className="shrink-0 h-16 w-16 border border-slate-200 rounded-xl bg-slate-50 flex items-center justify-center overflow-hidden">
                    {schoolLogo ? (
                      <img src={schoolLogo} alt="Logo preview" className="object-contain h-full w-full p-1" referrerPolicy="no-referrer" />
                    ) : (
                      <span className="text-[9px] text-slate-400 font-bold uppercase">No Logo</span>
                    )}
                  </div>
                  <div className="flex-1 space-y-2">
                    <div className="flex gap-2">
                      <input
                        type="text"
                        placeholder="Paste Image URL (e.g. https://...)"
                        value={schoolLogo}
                        onChange={e => setSchoolLogo(e.target.value)}
                        className="flex-1 border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-mono"
                      />
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-emerald-50 hover:bg-emerald-100 text-emerald-850 rounded text-xs font-bold transition-all border border-emerald-200 shadow-sm min-h-[34px] shrink-0">
                        <Upload size={13} className="text-emerald-700" />
                        <span>Upload Logo</span>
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
                          onClick={() => {
                            setSchoolLogo('');
                            showToast("Logo cleared");
                          }}
                          className="px-2.5 py-1 text-slate-400 hover:text-red-600 font-bold text-xs"
                        >
                          Clear
                        </button>
                      )}
                    </div>
                    
                    {/* Presets Selection */}
                    <div>
                      <p className="text-[9px] text-slate-400 uppercase font-black tracking-wider mb-1.5">Or Choose standard school design preset:</p>
                      <div className="flex gap-2">
                        {logoPresets.map(preset => (
                          <button
                            key={preset.name}
                            type="button"
                            onClick={() => setSchoolLogo(preset.url)}
                            className={`px-2.5 py-1 border rounded text-[9px] font-bold transition-all flex items-center gap-1.5 ${
                              schoolLogo === preset.url 
                                ? 'bg-emerald-50 text-emerald-850 border-emerald-300' 
                                : 'bg-white text-slate-600 hover:bg-slate-50'
                            }`}
                          >
                            {schoolLogo === preset.url && <Check size={10} />}
                            {preset.name}
                          </button>
                        ))}
                      </div>
                    </div>

                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 2: HOMEPAGE CONTENT */}
          {subTab === 'home' && (
            <div className="space-y-4 animate-fade-in">
              <h4 className="text-xs font-black uppercase text-slate-700 border-b pb-2 mb-2">Homepage Texts & Features</h4>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Hero Main Heading</label>
                <input
                  required
                  type="text"
                  value={webHomeHeroTitle}
                  onChange={e => setWebHomeHeroTitle(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Hero Descriptive Subtitle</label>
                <textarea
                  required
                  rows={2}
                  value={webHomeHeroSubtitle}
                  onChange={e => setWebHomeHeroSubtitle(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-medium"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Institutional Section Title</label>
                  <input
                    required
                    type="text"
                    value={webHomeSection1Title}
                    onChange={e => setWebHomeSection1Title(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-semibold"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Institutional Description Text</label>
                  <textarea
                    required
                    rows={2}
                    value={webHomeSection1Body}
                    onChange={e => setWebHomeSection1Body(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-normal font-semibold"
                  />
                </div>
              </div>

              {/* THREE FEATURES GRID */}
              <div className="border-t border-slate-100 pt-4 space-y-3">
                <p className="text-[10px] text-slate-400 font-bold uppercase">Dynamic Highlights Features</p>
                <div className="grid grid-cols-3 gap-4">
                  
                  {/* Feature 1 */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-2">
                    <div>
                      <label className="text-[8px] font-black uppercase text-slate-400 block mb-0.5">Feature 1 Title</label>
                      <input
                        required
                        type="text"
                        value={webHomeFeature1Title}
                        onChange={e => setWebHomeFeature1Title(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-[11px] font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] font-black uppercase text-slate-400 block mb-0.5">Feature 1 Desc</label>
                      <textarea
                        required
                        rows={3}
                        value={webHomeFeature1Desc}
                        onChange={e => setWebHomeFeature1Desc(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-[10px] leading-snug font-semibold"
                      />
                    </div>
                  </div>

                  {/* Feature 2 */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-2">
                    <div>
                      <label className="text-[8px] font-black uppercase text-slate-400 block mb-0.5">Feature 2 Title</label>
                      <input
                        required
                        type="text"
                        value={webHomeFeature2Title}
                        onChange={e => setWebHomeFeature2Title(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-[11px] font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] font-black uppercase text-slate-400 block mb-0.5">Feature 2 Desc</label>
                      <textarea
                        required
                        rows={3}
                        value={webHomeFeature2Desc}
                        onChange={e => setWebHomeFeature2Desc(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-[10px] leading-snug font-semibold"
                      />
                    </div>
                  </div>

                  {/* Feature 3 */}
                  <div className="bg-slate-50 p-3 rounded-lg border border-slate-150 space-y-2">
                    <div>
                      <label className="text-[8px] font-black uppercase text-slate-400 block mb-0.5">Feature 3 Title</label>
                      <input
                        required
                        type="text"
                        value={webHomeFeature3Title}
                        onChange={e => setWebHomeFeature3Title(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-[11px] font-bold"
                      />
                    </div>
                    <div>
                      <label className="text-[8px] font-black uppercase text-slate-400 block mb-0.5">Feature 3 Desc</label>
                      <textarea
                        required
                        rows={3}
                        value={webHomeFeature3Desc}
                        onChange={e => setWebHomeFeature3Desc(e.target.value)}
                        className="w-full border border-slate-200 p-1 rounded text-[10px] leading-snug font-semibold"
                      />
                    </div>
                  </div>

                </div>
              </div>

            </div>
          )}

          {/* TAB 3: ABOUT US CONTENT */}
          {subTab === 'about' && (
            <div className="space-y-4 animate-fade-in">
              <h4 className="text-xs font-black uppercase text-slate-700 border-b pb-2 mb-2">About Us Biography</h4>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">About Page Headline</label>
                <input
                  required
                  type="text"
                  value={webAboutTitle}
                  onChange={e => setWebAboutTitle(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Principal's Address / Welcome message</label>
                <textarea
                  required
                  rows={4}
                  value={webAboutPrincipalWelcome}
                  onChange={e => setWebAboutPrincipalWelcome(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">School History Text</label>
                <textarea
                  required
                  rows={3}
                  value={webAboutHistory}
                  onChange={e => setWebAboutHistory(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-semibold"
                />
              </div>

              <div className="grid grid-cols-2 gap-4 border-t border-slate-100 pt-4">
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Mission Statement</label>
                  <textarea
                    required
                    rows={3}
                    value={webAboutMission}
                    onChange={e => setWebAboutMission(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-medium"
                  />
                </div>
                <div>
                  <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Vision Statement</label>
                  <textarea
                    required
                    rows={3}
                    value={webAboutVision}
                    onChange={e => setWebAboutVision(e.target.value)}
                    className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-medium"
                  />
                </div>
              </div>

              <div className="border-t border-slate-100 pt-4">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1 font-black tracking-wider text-slate-700">About Us Page Illustration Image</label>
                <div className="grid grid-cols-1 md:grid-cols-12 gap-4 items-center mt-2 bg-slate-50 p-3 rounded-lg border border-slate-150">
                  <div className="md:col-span-4">
                    <img 
                      src={webAboutImage} 
                      alt="About Us Preview" 
                      className="w-full h-28 object-cover rounded-lg border border-slate-200 shadow-sm bg-white"
                      referrerPolicy="no-referrer"
                    />
                  </div>
                  <div className="md:col-span-8 space-y-2">
                    <p className="text-[10px] text-slate-500 font-semibold leading-relaxed">
                      Upload a customized photograph depicting school campus life, classroom learning, or school leadership. This replaces the default public "About Us" page imagery. Maximum file size: 2MB.
                    </p>
                    <div className="flex items-center gap-2">
                      <label className="cursor-pointer inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-slate-50 text-slate-700 rounded-lg text-xs font-bold transition-all border border-slate-200 shadow-sm min-h-[38px]">
                        <Upload size={14} className="text-emerald-700" />
                        <span>Choose Image File</span>
                        <input 
                          type="file" 
                          accept="image/*" 
                          onChange={handleImageUpload} 
                          className="hidden" 
                        />
                      </label>
                      <button 
                        type="button"
                        onClick={() => {
                          setWebAboutImage("https://images.unsplash.com/photo-1523050854058-8df90110c9f1?auto=format&fit=crop&q=80&w=600");
                          showToast("Reset to default image preset");
                        }}
                        className="px-3 py-2 text-slate-500 hover:text-red-600 text-xs font-bold transition-all"
                      >
                        Reset to Default
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          )}

          {/* TAB 4: ADMISSIONS CONTENT */}
          {subTab === 'admissions' && (
            <div className="space-y-4 animate-fade-in">
              <h4 className="text-xs font-black uppercase text-slate-700 border-b pb-2 mb-2">Admissions Page Criteria</h4>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Admissions Headline</label>
                <input
                  required
                  type="text"
                  value={webAdmissionsTitle}
                  onChange={e => setWebAdmissionsTitle(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Admissions Process and Schedule Steps</label>
                <textarea
                  required
                  rows={3}
                  value={webAdmissionsProcess}
                  onChange={e => setWebAdmissionsProcess(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Selection and Age Evaluation Criteria</label>
                <textarea
                  required
                  rows={3}
                  value={webAdmissionsCriteria}
                  onChange={e => setWebAdmissionsCriteria(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-semibold"
                />
              </div>

              <div>
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1">Financial overview / tuition payments context</label>
                <textarea
                  required
                  rows={3}
                  value={webAdmissionsFeesOverview}
                  onChange={e => setWebAdmissionsFeesOverview(e.target.value)}
                  className="w-full border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none leading-relaxed font-semibold"
                />
              </div>

              <div className="border-t border-slate-100 pt-4">
                <label className="text-[10px] font-bold text-slate-400 uppercase block mb-1 font-black text-slate-700">Admission Application Fee (₦)</label>
                <input
                  required
                  type="number"
                  min="0"
                  value={admissionFee}
                  onChange={e => setAdmissionFee(Number(e.target.value))}
                  className="w-full md:w-1/2 border border-slate-200 p-2 rounded text-xs focus:ring-1 focus:ring-emerald-500 focus:outline-none font-semibold mt-1"
                />
                <p className="text-[10px] text-slate-400 mt-1 font-semibold leading-normal">
                  Configure the non-refundable registration application fee required when student candidates register online. Setting this to 0 will allow free submissions.
                </p>
              </div>
            </div>
          )}

          {/* Save Action Footer */}
          <div className="border-t border-slate-100 pt-4 flex justify-end gap-2">
            <button
              type="submit"
              className="flex items-center gap-1.5 px-4 py-2 bg-emerald-800 hover:bg-emerald-950 text-white rounded-lg text-xs font-black uppercase tracking-wider transition-all shadow-md shadow-emerald-800/10"
            >
              <Save size={14} /> Save Website Configuration
            </button>
          </div>

        </form>
      </div>
    </div>
  );
}
