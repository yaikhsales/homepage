import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  ArrowLeft,
  MessageCircle,
  Video,
  FileText,
  UserSearch,
  MessagesSquare,
  IdCard,
  Award,
  Contact,
  FileBarChart2,
  HeartHandshake,
  HandCoins,
  Globe,
  BookUser,
  ShieldPlus,
  Fingerprint,
  ScanFace,
  Wallet,
  Trophy,
  Landmark,
  UserMinus,
  CookingPot,
  Users,
  CalendarX2,
  CalendarDays,
  CalendarCheck2,
  DoorOpen,
  Building2,
  Percent,
  Settings,
  BanknoteArrowUp,
  GraduationCap,
  ReceiptText,
  ClockPlus,
} from "lucide-react";
import GeneralAIAgent from "../general-ag";
import BotModules from "../chatbot/bot-modules";
import VideoViewer from "../components/VideoViewer";
import DocumentViewer from "../components/DocumentViewer";
import { useTranslation } from "../translate/TranslationContext";

// One icon per topic, picked to say what the tile is about at a glance.
const YHR_ICONS = {
  Recruitment: UserSearch,           // looking for people
  Interview: MessagesSquare,         // two-way conversation
  "Employee Profile": IdCard,        // the staff member's profile / induction record
  "Benefit Profile": HeartHandshake, // care / benefits
  "Performance Evaluation": Award,   // supervisor → head → HR scores, raises
  "ID Card": Contact,                // staff ID card requests + print
  "Training Record": GraduationCap,  // who attended which training
  "HR Reports": FileBarChart2,       // EP01–EP05 report pack
  Attendance: Fingerprint,           // clock-in scanner
  "Attendance Hub": ScanFace,        // CCTV gate + face scan, department by department
  Resign: DoorOpen,                  // leaving the company (now under Settings)
  "Leave Management": CalendarCheck2, // HR side: requests, balances, policy, team calendar
  LACMS: Building2,                  // Ministry of Labour system, local staff
  FWCMS: Globe,                      // foreign worker records
  NSSF: ShieldPlus,                  // social security cover
  "Visa and Work Permit": BookUser,  // passport
  "OT Management": ClockPlus,        // overtime requests, actuals, cost, Labour Law checks
  Canteen: CookingPot,
};

const SALARY_BILL_ICONS = {
  Payroll: HandCoins,
  "Payroll Bill": ReceiptText,
  "Monthly Salary": Wallet,
  Incentive: Trophy,                 // production reward
  "Permit Management": Landmark,     // company-wide permit register
  "Resign Payment": BanknoteArrowUp, // final pay for a leaver
  TOS: Percent,                      // tax on salary
};

const YHR = ({ onBack }) => {
  const navigate = useNavigate();
  const { t, translateModuleTitle } = useTranslation();
  const [showAttendantSubMenu, setShowAttendantSubMenu] = useState(false);
  const [showFWCMSSubMenu, setShowFWCMSSubMenu] = useState(false);
  // Back from Benefits Direct/Indirect returns to this Benefit sub-menu: the YHR history entry remembers it.
  const [showBenefitSubMenu, setShowBenefitSubMenu] = useState(false); // sub-menu retired 2026-12-21
  const openBenefitGroup = (g) => {
    navigate(window.location.pathname.replace(/^\/experience/, ""), { replace: true, state: { yhrSub: "benefit" } });
    navigate(`/dashboard/benefit-profile?group=${g}`);
  };
  const [isBotOpen, setIsBotOpen] = useState(false);
  // HR PA greets on land — same auto-open pattern as the Accounting
  // billing pages. Pre-scopes the HR PA chip filter to "Attendance today".
  useEffect(() => {
    const t = setTimeout(() => setIsBotOpen(true), 700);
    return () => clearTimeout(t);
  }, []);
  const [selectedVideo, setSelectedVideo] = useState(null);
  const [selectedDocument, setSelectedDocument] = useState(null);

  const handleBack = () => {
    if (showAttendantSubMenu) {
      setShowAttendantSubMenu(false);
    } else if (showFWCMSSubMenu) {
      setShowFWCMSSubMenu(false);
    } else if (showBenefitSubMenu) {
      setShowBenefitSubMenu(false);
    } else if (onBack) {
      onBack();
    } else {
      navigate(-1);
    }
  };

  const handleAttendantClick = () => {
    setShowAttendantSubMenu(true);
  };

  const handleAttendantSubModule = (module) => {
    if (module === "Checklist Attendant") {
      navigate("/dashboard/checklist-attendance");
    } else if (module === "My Attendant") {
      navigate("/dashboard/my-attendance");
    }
  };

  const handleFWCMSClick = () => {
    setShowFWCMSSubMenu(true);
  };

  const handleFWCMSSubModule = (url) => {
    window.open(url, "_blank", "noopener,noreferrer");
  };

  // Common to every HR team member, whatever their level. The other tiles
  // will later show per role (salary bill only, attendance only, permits…).
  const commonModules = [
    { title: "My Team", icon: Users, color: "from-indigo-500 to-violet-600", shadow: "shadow-indigo-200",
      onClick: () => navigate("/dashboard/my-team") },
    // The person's own payslip (Gamini 12-16): not payroll, so it sits here.
    { title: "Payslip", icon: Wallet, color: "from-blue-500 to-blue-600", shadow: "shadow-blue-200",
      onClick: () => navigate("/dashboard/my-payslip") },
    { title: "Leave", icon: CalendarX2, color: "from-blue-500 to-blue-600", shadow: "shadow-blue-200",
      onClick: () => navigate("/dashboard/hr-leave") },
    // My Attendance (Gamini 12-16): the person's own days; the HR-wide checklist is a button on that page.
    { title: "My Attendance", icon: Fingerprint, color: "from-orange-500 to-orange-600", shadow: "shadow-orange-200",
      onClick: () => navigate("/dashboard/my-attendance") },
    // The general factory calendar for everyone (Gamini 12-16) + "My training".
    { title: "HR Calendar", icon: CalendarDays, color: "from-green-500 to-green-600", shadow: "shadow-green-200",
      onClick: () => navigate("/dashboard/hr-calendar") },
    // Demo: everyone can open Settings ("for the demo, we show all").
    { title: "Settings", icon: Settings, color: "from-slate-600 to-slate-700", shadow: "shadow-slate-300",
      onClick: () => navigate("/dashboard/hr-settings") },
    // Resign (Gamini 12-21): the employee's own resignation request (self-service), right below Settings.
    // HR decides in Settings › Resign → Resignation requests.
    { title: "Resign", icon: DoorOpen, color: "from-rose-600 to-red-700", shadow: "shadow-rose-200",
      onClick: () => navigate("/dashboard/my-resignation") },
  ];

  // Step by step along the employee lifecycle (Gamini 12-21): Hire → Onboard → Daily work → Develop → Compliance.
  const yhrModules = [
    {
      title: "Recruitment",
      color: "bg-gradient-to-br from-blue-500 to-blue-600",
      shadow: "shadow-blue-200",
    },
    // Interview lives in Recruitment → Interview Schedule (Gamini 12-21); Onboarding is now Employee Profile.
    {
      title: "Employee Profile",
      color: "bg-gradient-to-br from-purple-500 to-purple-600",
      shadow: "shadow-purple-200",
    },
    // ID Card Hub: request → HR prints → issued.
    {
      title: "ID Card",
      color: "bg-gradient-to-br from-cyan-500 to-cyan-600",
      shadow: "shadow-cyan-200",
    },
    {
      title: "NSSF",
      color: "bg-gradient-to-br from-teal-500 to-teal-600",
      shadow: "shadow-teal-200",
    },
    // Attendance Hub (Gamini 12-17): HR / management — department by department, late / early at the CCTV gate,
    // leave, gate passes, possible deduction hours for HR to confirm.
    {
      title: "Attendance Hub",
      color: "bg-gradient-to-br from-teal-600 to-emerald-600",
      shadow: "shadow-teal-200",
    },
    // OT Management (Gamini 12-21): OT requests, actuals from the face scan, cost by line, Labour Law alerts.
    {
      title: "OT Management",
      color: "bg-gradient-to-br from-fuchsia-500 to-purple-700",
      shadow: "shadow-fuchsia-200",
    },
    // Leave Management (Gamini 12-21) takes Resign's slot; Resign moved under Settings.
    {
      title: "Leave Management",
      color: "bg-gradient-to-br from-rose-500 to-rose-600",
      shadow: "shadow-rose-200",
    },
    // The whole factory's training record (Gamini 12-16); materials live in the Training module.
    {
      title: "Training Record",
      color: "bg-gradient-to-br from-amber-500 to-amber-600",
      shadow: "shadow-amber-200",
    },
    // Performance Evaluation (TexLink gap, mac.tl keys): an increase flows into Benefit Profile → Payroll.
    {
      title: "Performance Evaluation",
      color: "bg-gradient-to-br from-violet-500 to-violet-600",
      shadow: "shadow-violet-200",
    },
    {
      title: "Benefit Profile",
      color: "bg-gradient-to-br from-indigo-500 to-indigo-600",
      shadow: "shadow-indigo-200",
      hasSubMenu: true,
    },
    {
      title: "Visa and Work Permit",
      color: "bg-gradient-to-br from-red-500 to-red-600",
      shadow: "shadow-red-200",
    },
    {
      title: "FWCMS",
      color: "bg-gradient-to-br from-pink-500 to-pink-600",
      shadow: "shadow-pink-200",
      hasSubMenu: true,
    },
    {
      title: "LACMS",
      color: "bg-gradient-to-br from-sky-500 to-sky-600",
      shadow: "shadow-sky-200",
    },
  ];

  const salaryBillModules = [
    {
      title: "Payroll",
      color: "bg-gradient-to-br from-yellow-500 to-yellow-600",
      shadow: "shadow-yellow-200",
    },
    {
      title: "Payroll Bill",
      color: "bg-gradient-to-br from-amber-600 to-orange-600",
      shadow: "shadow-amber-200",
    },
    {
      title: "Incentive",
      color: "bg-gradient-to-br from-green-500 to-green-600",
      shadow: "shadow-green-200",
    },
    {
      title: "Permit Management",
      color: "bg-gradient-to-br from-purple-500 to-purple-600",
      shadow: "shadow-purple-200",
    },
    {
      title: "Resign Payment",
      color: "bg-gradient-to-br from-orange-500 to-orange-600",
      shadow: "shadow-orange-200",
    },
    {
      title: "TOS",
      color: "bg-gradient-to-br from-teal-500 to-teal-600",
      shadow: "shadow-teal-200",
    },
  ];

  const handleSalaryBillClick = (module) => {
    const routeMap = {
      Payroll: "/dashboard/payroll",
      "Payroll Bill": "/dashboard/payroll-bill",
      Incentive: "/dashboard/weekly-incentive",
      "Permit Management": "/dashboard/permit-management",
      "Resign Payment": "/dashboard/resign-payment",
      TOS: "/dashboard/tax-on-salary",
    };
    const route = routeMap[module.title];
    if (route) {
      navigate(route);
    } else {
      console.log(`${module.title} clicked - no route defined`);
    }
  };

  return (
    <div className="fixed inset-0 bg-gray-100 flex flex-col overflow-hidden z-[100]">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 shadow-md sticky top-0 z-[101]">
        <div className="px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between flex-shrink-0 relative">
          {/* Left: Empty space for balance */}
          <div className="flex-1"></div>

          {/* Center: Back Button, Title, and Home Button */}
          <div className="flex items-center gap-3 sm:gap-4 justify-center flex-1">
            <button
              onClick={handleBack}
              className="flex items-center gap-1 sm:gap-2 px-2 sm:px-4 py-1 sm:py-2 text-gray-700 hover:bg-gray-100 rounded-lg transition-colors text-sm sm:text-base"
              aria-label="Back"
            >
              <ArrowLeft size={16} className="sm:w-5 sm:h-5" />
              <span className="font-medium hidden sm:inline">{t("back")}</span>
            </button>
            <h1 className="text-xl sm:text-2xl font-bold text-gray-800 px-2 sm:px-4">
              {t("yhr")}
            </h1>
            <button
              onClick={() => navigate("/")}
              className="w-8 h-8 sm:w-10 sm:h-10 md:w-12 md:h-12 rounded-full overflow-hidden border-2 border-gray-300 hover:border-gray-400 transition-all hover:scale-110 cursor-pointer flex-shrink-0"
              title="Home"
            >
              <img
                src="/logo.jpg"
                alt="Home"
                className="w-full h-full object-cover"
              />
            </button>
          </div>

          {/* Right: Actions */}
          <div className="flex-1 flex justify-end gap-3 px-4">
            <button
              onClick={() =>
                setSelectedVideo(
                  "/assets/short-video-training/new-updated-vd/YHR.mp4",
                )
              }
              className="p-2 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center shrink-0 border border-slate-300 bg-white"
              title="Video Training"
            >
              <Video size={18} className="text-blue-600" />
            </button>
            <button
              onClick={() =>
                setSelectedDocument("/assets/report-training/yhr-report.xlsx")
              }
              className="p-2 hover:bg-slate-200 rounded-lg transition-colors flex items-center justify-center shrink-0 border border-slate-300 bg-white"
              title="Report Training"
            >
              <FileText size={18} className="text-blue-600" />
            </button>
          </div>
        </div>
      </div>

      {/* Main Content */}
      <div className="flex-1 overflow-y-auto p-4 sm:p-6 bg-gradient-to-b from-gray-50 to-gray-100">
        {!showAttendantSubMenu && !showFWCMSSubMenu && !showBenefitSubMenu ? (
          <div className="max-w-[1500px] flex flex-col lg:flex-row gap-8 lg:gap-0">
            {/* Common column — the same for every HR team member */}
            <div className="lg:w-[150px] shrink-0 lg:pr-6 lg:border-r lg:border-black">
              <h2 className="text-2xl font-bold text-black mb-6 opacity-0 hidden lg:block select-none" aria-hidden="true">.</h2>
              <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-1 gap-3">
                {commonModules.map((m) => {
                  const Icon = m.icon;
                  return (
                    <button
                      key={m.title}
                      onClick={m.onClick}
                      className={`bg-gradient-to-br ${m.color} ${m.shadow} text-white rounded-xl shadow-lg hover:shadow-2xl hover:scale-105 active:scale-95 transition-all duration-300 flex flex-col items-center justify-center gap-1.5 h-[88px] w-full relative overflow-hidden group`}
                    >
                      <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                      <div className="relative z-10 flex items-center justify-center w-10 h-10 bg-white/15 rounded-xl ring-1 ring-white/25">
                        <Icon className="w-6 h-6 text-white" strokeWidth={1.75} />
                      </div>
                      <span className="relative z-10 font-bold text-sm text-center leading-tight">{translateModuleTitle(m.title)}</span>
                    </button>
                  );
                })}
              </div>
            </div>
            {/* Two Column Layout */}
            <div className="flex-1 grid grid-cols-1 lg:grid-cols-2 gap-0 relative lg:pl-6">
              {/* Left Column - YHR Modules */}
              <div className="flex flex-col pr-0 lg:pr-8 pb-8 lg:pb-0">
                <h2 className="text-2xl font-bold text-black mb-6">
                  {t("yhr")}
                </h2>
                <div className="-mt-4 mb-4 flex flex-wrap items-center gap-1 text-[11px] font-semibold text-slate-500">
                  {["Hire", "Onboard", "Daily work", "Develop", "Compliance"].map((w, i) => (
                    <React.Fragment key={w}>{i > 0 && <span className="text-slate-300">→</span>}<span className="px-2 py-0.5 rounded-full bg-slate-100">{w}</span></React.Fragment>
                  ))}
                </div>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
                  {yhrModules.map((module, idx) => {
                    const Icon = YHR_ICONS[module.title];
                    return (
                      <button
                        key={idx}
                        onClick={() => {
                          if (module.hasSubMenu) {
                            if (module.title === "Attendance") {
                              handleAttendantClick();
                            } else if (module.title === "FWCMS") {
                              // FWCMS is now an agent page (Gamini 12-16).
                              navigate("/dashboard/gov-agent/fwcms");
                            } else if (module.title === "Benefit Profile") {
                              // One combined page with an All / Direct / Indirect filter (Gamini 2026-12-21; the two-tile sub-menu is gone).
                              navigate("/dashboard/benefit-profile");
                            }
                          } else {
                            // Navigate to respective module pages
                            const routeMap = {
                              Recruitment: "/dashboard/recruitment",
                              "Employee Profile": "/dashboard/onboarding",
                              "Training Record": "/dashboard/hr-training",
                              "Attendance Hub": "/dashboard/attendance-hub",
                              "Performance Evaluation": "/dashboard/hr-perf-eval",
                              "ID Card": "/dashboard/hr-idcards",
                              "HR Reports": "/dashboard/hr-reports",
                              "Benefit Profile": "/dashboard/benefit-profile",
                              Payroll: "/dashboard/payroll",
                              "Visa and Work Permit":
                                "/dashboard/visa-work-permit",
                              "Leave Management": "/dashboard/hr-leave-management",
                              "OT Management": "/dashboard/hr-ot-management",
                            };

                            // Government portals open their agents (Gamini 12-16).
                            if (module.title === "LACMS" || module.title === "NSSF") {
                              navigate(`/dashboard/gov-agent/${module.title.toLowerCase()}`);
                              return;
                            }

                            const route = routeMap[module.title];
                            if (route) {
                              navigate(route);
                            } else {
                              console.log(
                                `${module.title} clicked - no route defined`,
                              );
                            }
                          }
                        }}
                        className={`
                          ${module.color} 
                          text-white 
                          p-4 
                          rounded-xl 
                          shadow-lg 
                          ${module.shadow}
                          hover:shadow-2xl 
                          transition-all 
                          duration-300
                          hover:scale-105 
                          active:scale-95
                          flex 
                          flex-col 
                          items-center 
                          justify-center 
                          gap-4
                          h-[136px]
                          w-full
                          relative
                          overflow-hidden
                          group
                        `}
                      >
                        {/* Subtle overlay for depth */}
                        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                        <span className="absolute top-2 left-2 z-20 min-w-[22px] h-[22px] px-1 rounded-full bg-white/90 text-slate-800 text-[11px] font-black flex items-center justify-center shadow">{idx + 1}</span>

                        {/* Icon Container */}
                        <div className="relative z-10 flex items-center justify-center w-14 h-14 bg-white/15 rounded-2xl backdrop-blur-sm ring-1 ring-white/25 shadow-inner">
                          {Icon ? (
                            <Icon
                              className="w-8 h-8 text-white drop-shadow-lg"
                              strokeWidth={1.75}
                            />
                          ) : (
                            <div className="w-11 h-11 bg-white/30 rounded" />
                          )}
                        </div>

                        {/* Text Label */}
                        <span className="relative z-10 font-bold text-base text-center leading-tight drop-shadow-md">
                          {translateModuleTitle(module.title)}
                        </span>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Vertical Divider */}
              <div className="hidden lg:block absolute left-1/2 top-0 bottom-0 w-[1px] bg-black transform -translate-x-1/2"></div>

              {/* Right Column - Salary Bill Modules */}
              <div className="flex flex-col pl-0 lg:pl-8">
                <h2 className="text-2xl font-bold text-black mb-6">
                  {t("salaryBill")}
                </h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
                  {salaryBillModules.map((module, idx) => {
                    const Icon = SALARY_BILL_ICONS[module.title];
                    return (
                      <button
                        key={idx}
                        onClick={() => handleSalaryBillClick(module)}
                        className={`
                          ${module.color} 
                          text-white 
                          p-4 
                          rounded-xl 
                          shadow-lg 
                          ${module.shadow}
                          hover:shadow-2xl 
                          transition-all 
                          duration-300
                          hover:scale-105 
                          active:scale-95
                          flex 
                          flex-col 
                          items-center 
                          justify-center 
                          gap-4
                          h-[136px]
                          w-full
                          relative
                          overflow-hidden
                          group
                        `}
                      >
                        {/* Subtle overlay for depth */}
                        <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>

                        {/* Icon Container */}
                        <div className="relative z-10 flex items-center justify-center w-14 h-14 bg-white/15 rounded-2xl backdrop-blur-sm ring-1 ring-white/25 shadow-inner">
                          {Icon ? (
                            <Icon
                              className="w-8 h-8 text-white drop-shadow-lg"
                              strokeWidth={1.75}
                            />
                          ) : (
                            <div className="w-11 h-11 bg-white/30 rounded" />
                          )}
                        </div>

                        {/* Text Label */}
                        <span className="relative z-10 font-bold text-base text-center leading-tight drop-shadow-md">
                          {translateModuleTitle(module.title)}
                        </span>
                      </button>
                    );
                  })}
                </div>
                {/* HR report pack EP01–EP05 (TexLink templates) — its own row so the YHR grid fits one screen. */}
                <h2 className="text-2xl font-bold text-black mt-8 mb-6">Reports</h2>
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-2 xl:grid-cols-3 gap-4 auto-rows-fr">
                  <button
                    onClick={() => navigate("/dashboard/hr-reports")}
                    className="bg-gradient-to-br from-slate-600 to-slate-700 text-white p-4 rounded-xl shadow-lg shadow-slate-300 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-4 h-[136px] w-full relative overflow-hidden group"
                  >
                    <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                    <div className="relative z-10 flex items-center justify-center w-14 h-14 bg-white/15 rounded-2xl backdrop-blur-sm ring-1 ring-white/25 shadow-inner">
                      <FileBarChart2 className="w-8 h-8 text-white drop-shadow-lg" strokeWidth={1.75} />
                    </div>
                    <span className="relative z-10 font-bold text-base text-center leading-tight drop-shadow-md">
                      {translateModuleTitle("HR Reports")}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        ) : showAttendantSubMenu ? (
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <button
                onClick={() => setShowAttendantSubMenu(false)}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-4"
              >
                <ArrowLeft size={20} />
                <span>{t("back")} </span>
              </button>
              <h2 className="text-xl font-bold text-gray-800">
                {t("attendant")}
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                onClick={() => handleAttendantSubModule("Checklist Attendant")}
                className="bg-gradient-to-br from-sky-400 to-sky-500 text-white p-10 rounded-xl shadow-lg shadow-sky-200 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-5 min-h-[200px] relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
                  <img
                    src={process.env.PUBLIC_URL + "/assets/icons/sub-icons/checklist-attendant.jpg"}
                    alt="Checklist Attendant"
                    className="w-full h-full object-contain drop-shadow-2xl"
                  />
                </div>
                <span className="relative z-10 font-bold text-lg sm:text-xl drop-shadow-md">
                  {translateModuleTitle("Checklist Attendant")}
                </span>
              </button>
              <button
                onClick={() => handleAttendantSubModule("My Attendant")}
                className="bg-gradient-to-br from-teal-500 to-teal-600 text-white p-10 rounded-xl shadow-lg shadow-teal-200 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-5 min-h-[200px] relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center">
                  <img
                    src={process.env.PUBLIC_URL + "/assets/icons/sub-icons/my-attendant.jpg"}
                    alt={translateModuleTitle("My Attendant")}
                    className="w-full h-full object-contain drop-shadow-2xl"
                  />
                </div>
                <span className="relative z-10 font-bold text-lg sm:text-xl drop-shadow-md">
                  {translateModuleTitle("My Attendant")}
                </span>
              </button>
            </div>
          </div>
        ) : showFWCMSSubMenu ? (
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <button
                onClick={() => setShowFWCMSSubMenu(false)}
                className="flex items-center gap-2 text-black-600 hover:text-gray-800 mb-4"
              >
                <ArrowLeft size={20} />
                <span>{t("back")} </span>
              </button>
              <h2 className="text-xl font-bold text-gray-800">{t("fwcms")}</h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                onClick={() => handleFWCMSSubModule("https://fwcms.cppkr.com/")}
                className="bg-gradient-to-br from-pink-500 to-pink-600 text-white p-10 rounded-xl shadow-lg shadow-pink-200 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-5 min-h-[200px] relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10 w-40 h-40 sm:w-44 sm:h-44 md:w-48 md:h-48 flex items-center justify-center bg-white rounded-xl p-4 sm:p-5 shadow-xl">
                  <img
                    src={process.env.PUBLIC_URL + "/assets/icons/sub-icons/FWCMS.png"}
                    alt="FWCMS Portal"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="relative z-10 font-bold text-lg sm:text-xl drop-shadow-md">
                  FWCMS Portal
                </span>
              </button>
              <button
                onClick={() => handleFWCMSSubModule("https://www.mlvt.gov.kh/")}
                className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white p-10 rounded-xl shadow-lg shadow-indigo-200 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-5 min-h-[200px] relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10 w-40 h-40 sm:w-44 sm:h-44 md:w-48 md:h-48 flex items-center justify-center bg-white rounded-xl p-4 sm:p-5 shadow-xl">
                  <img
                    src={process.env.PUBLIC_URL + "/assets/icons/sub-icons/FWCMS.png"}
                    alt="Ministry of Labour"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="relative z-10 font-bold text-lg sm:text-xl drop-shadow-md">
                  MLVT
                </span>
              </button>
            </div>
          </div>
        ) : showBenefitSubMenu ? (
          <div className="max-w-4xl mx-auto">
            <div className="mb-6">
              <button
                onClick={() => setShowBenefitSubMenu(false)}
                className="flex items-center gap-2 text-gray-600 hover:text-gray-800 mb-4 font-bold"
              >
                <ArrowLeft size={20} />
                <span>{t("back")} </span>
              </button>
              <h2 className="text-xl font-bold text-gray-800">
                Benefit Profile
              </h2>
            </div>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
              <button
                onClick={() => openBenefitGroup("direct")}
                className="bg-gradient-to-br from-indigo-500 to-indigo-600 text-white p-10 rounded-xl shadow-lg shadow-indigo-200 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-5 min-h-[200px] relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center bg-white rounded-xl p-3 shadow-lg">
                  <img
                    src={process.env.PUBLIC_URL + "/assets/icons/sub-icons/benefit-profile.png"}
                    alt="Benefit Profile"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="relative z-10 font-bold text-lg sm:text-xl drop-shadow-md text-center">
                  Benefits Direct
                </span>
              </button>
              <button
                onClick={() => openBenefitGroup("indirect")}
                className="bg-gradient-to-br from-teal-500 to-teal-600 text-white p-10 rounded-xl shadow-lg shadow-teal-200 hover:shadow-2xl transition-all duration-300 hover:scale-105 active:scale-95 flex flex-col items-center justify-center gap-5 min-h-[200px] relative overflow-hidden group"
              >
                <div className="absolute inset-0 bg-white/10 opacity-0 group-hover:opacity-100 transition-opacity duration-300"></div>
                <div className="relative z-10 w-24 h-24 sm:w-28 sm:h-28 flex items-center justify-center bg-white rounded-xl p-3 shadow-lg">
                  <img
                    src={process.env.PUBLIC_URL + "/assets/icons/sub-icons/benefit-profile.png"}
                    alt="Benefit Profile"
                    className="w-full h-full object-contain"
                  />
                </div>
                <span className="relative z-10 font-bold text-lg sm:text-xl drop-shadow-md text-center">
                  Benefits Indirect
                </span>
              </button>
            </div>
          </div>
        ) : null}
      </div>

      {/* HR PA — indigo/blue bubble (hidden while panel open) */}
      {!isBotOpen && (
        <button
          onClick={() => setIsBotOpen(true)}
          className="fixed bottom-6 right-6 z-50 w-16 h-16 bg-gradient-to-r from-indigo-500 to-blue-500 text-white rounded-full shadow-2xl hover:shadow-3xl hover:scale-110 transition-all duration-300 flex items-center justify-center group"
          aria-label="Ask HR PA"
          title="Ask HR PA"
        >
          <MessageCircle className="w-8 h-8 group-hover:rotate-12 transition-transform" />
        </button>
      )}

      {/* HR PA compact panel */}
      {isBotOpen && (
        <BotModules
          onClose={() => setIsBotOpen(false)}
          moduleContext="YHR"
          currentVersion="yai1"
          botsFilter={["hr-bot"]}
          initialTopic="Attendance today"
        />
      )}
      {selectedVideo && (
        <VideoViewer
          videoPath={selectedVideo}
          onClose={() => setSelectedVideo(null)}
        />
      )}
      {selectedDocument && (
        <DocumentViewer
          documentUrl={selectedDocument}
          onClose={() => setSelectedDocument(null)}
        />
      )}
    </div>
  );
};

export default YHR;
