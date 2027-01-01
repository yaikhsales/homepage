import SimReadNote from "./simReadNote";
import React, { Suspense } from "react";
import lazyPage, { PageSpinner } from "./lazyPage";
import { Routes, Route, Navigate, useNavigate } from "react-router-dom";
import AppLayout from "./AppLayout";
import { TranslationProvider } from "./translate/TranslationContext";

// Import all view components
// eslint-disable-next-line no-unused-vars
import SupportTicketView from "./views/SupportTicketView";
// eslint-disable-next-line no-unused-vars
// eslint-disable-next-line no-unused-vars
import SystemAnalysisView from "./views/SystemAnalysisView";
// eslint-disable-next-line no-unused-vars
import ShopGridView from "./views/ShopGridView";
import ModuleFrame from "./components/ModuleFrame";
import "./ytm/ytmPaShim"; // YTM PA counts = the YTM demo pages' data
import QCFile from "./yqms/qc-file";
import PreProductionMeeting from "./yqms/PPM/pre-production-meeting";
import FinCheckDashboard from "./yqms/Fin-check/index";

// FC Module Components
import CuttingInspection from "./yqms/CuttingInspection";
import FinalInspection from "./yqms/FinalInspection";

import DecorationQuality from "./yqms/decoration/DecorationQuality";
import BuyerFinalInspection from "./yqms/BuyerFinalInspection";
// eslint-disable-next-line no-unused-vars
import YQMSGlobalDashboard from "./yqms/YQMSGlobalDashboard";
import CuttingPanel from "./yqms/Cutting-panel";

// Route pages load on demand (code-split) — see lazyPage.js
const YQMSHub = lazyPage(() => import("./yqms/YQMSHub"));
const QCWorkspace = lazyPage(() => import("./yqms/YQMSHub"), "QCWorkspace");
const QualityMonitoring = lazyPage(() => import("./yqms/YQMSHub"), "QualityMonitoring");
const TimelineView = lazyPage(() => import("./views/TimelineView"));
const SubMenuView = lazyPage(() => import("./views/SubMenuView"));
const NotFound = lazyPage(() => import("./components/NotFound"));
const SupportTicketManagement = lazyPage(() => import("./support-tickets/support-ticket-management"));
const OrgChart = lazyPage(() => import("./hr/OrgChart"));
const Employees = lazyPage(() => import("./hr/Employees"));
const Employee = lazyPage(() => import("./hr/Employee"));
const Headcount = lazyPage(() => import("./hr/Headcount"));
const Sections = lazyPage(() => import("./hr/Sections"));
const ManagementDashboard = lazyPage(() => import("./views/ManagementDashboard"));
const ImageView = lazyPage(() => import("./views/ImageView"));
const IframeView = lazyPage(() => import("./views/IframeView"));
const VerifyPR = lazyPage(() => import("./accountant/verify-pr"));
const ApprovalPR = lazyPage(() => import("./accountant/approval-pr"));
const PayPR = lazyPage(() => import("./accountant/pay-pr"));
const ChecklistAttendance = lazyPage(() => import("./yhr/checklist-attendance"));
const YHR = lazyPage(() => import("./yhr/demo/index")); // HR demo home + one screen per card (Gamini 2026-12-28); the old tile page is yhr/index.js
const SpeakUp = lazyPage(() => import("./speak-up/speak-up"));
const FireAlarm = lazyPage(() => import("./fire-alarm/fire-alarm"));
const CCTV = lazyPage(() => import("./cctv/cctv"));
const Recruitment = lazyPage(() => import("./yhr/recruitment"));
const Onboarding = lazyPage(() => import("./yhr/onboarding"));
const BenefitProfile = lazyPage(() => import("./yhr/benefit-profile"));
const Resign = lazyPage(() => import("./yhr/resign"));
const TrainingRecord = lazyPage(() => import("./yhr/training-record"));
const HrCalendar = lazyPage(() => import("./yhr/hr-calendar"));
const Payroll = lazyPage(() => import("./salary-bill/payroll"));
const PayrollBill = lazyPage(() => import("./salary-bill/payroll-bill"));
const SalesModule = lazyPage(() => import("./sales/SalesModule"));
const Canteen = lazyPage(() => import("./yhr/canteen"));
const NSSF = lazyPage(() => import("./yhr/NSSF"));
const BenefitDeduction = lazyPage(() => import("./yhr/benefit-deduction"));
const PerfEval = lazyPage(() => import("./yhr/perf-eval"));
const IdCardHub = lazyPage(() => import("./yhr/id-card"));
const HrReports = lazyPage(() => import("./yhr/hr-reports"));
const GovAgent = lazyPage(() => import("./yhr/gov-agent"));
const MonthlySalary = lazyPage(() => import("./salary-bill/monthly-salary"));
const MyPayslip = lazyPage(() => import("./yhr/my-payslip"));
const YhrLeave = lazyPage(() => import("./yhr/leave"));
const LeaveManagement = lazyPage(() => import("./yhr/leave-management"));
const OtManagement = lazyPage(() => import("./yhr/ot-management"));
const HrComplianceHub = lazyPage(() => import("./yhr/hr-compliance-hub"));
const MyResignation = lazyPage(() => import("./yhr/my-resignation"));
const YhrAttendance = lazyPage(() => import("./yhr/attendance"));
const AttendanceHub = lazyPage(() => import("./yhr/attendance-hub"));
const MyTeam = lazyPage(() => import("./yhr/my-team"));
const WeeklyIncentive = lazyPage(() => import("./salary-bill/weekly-incentive"));
const PermitManagement = lazyPage(() => import("./yhr/permit-management"));
const TaxOnSalary = lazyPage(() => import("./salary-bill/tos-bill"));
const HrSettings = lazyPage(() => import("./yhr/hr-settings"));
const ResignPayment = lazyPage(() => import("./salary-bill/resign-payment"));
const SalaryBill = lazyPage(() => import("./salary-bill/salary-bill"));
const BillClaim = lazyPage(() => import("./bill-claim/bill-claim"));
const BooksReports = lazyPage(() => import("./accounting-books/BooksReports"));
const DocumentsJoiner = lazyPage(() => import("./purchase-request/documents-joiner"));
const ShippingBill = lazyPage(() => import("./shipping-bill/shipping-bill"));
const CE = lazyPage(() => import("./ce/ce"));
const OperationBreakdown = lazyPage(() => import("./ce/OperationBreakdown"));
const LinePlanning = lazyPage(() => import("./ce/LinePlanning"));
const Avma = lazyPage(() => import("./ce/Avma"));
const IeMaster = lazyPage(() => import("./ce/IeMaster"));
const CeOpVideoHub = lazyPage(() => import("./ce/v2/OpVideo"), "OpVideoHub");
const CeAiMotion = lazyPage(() => import("./ce/v2/OpVideo"), "AiMotion");
const CeWorkHours = lazyPage(() => import("./ce/v2/WorkHour"), "WorkHours");
const CeAiStanding = lazyPage(() => import("./ce/v2/OpVideo"), "AiStanding");
const CeAiFeeling = lazyPage(() => import("./ce/v2/OpVideo"), "AiFeeling");
const CeStdTimeLibrary = lazyPage(() => import("./ce/v2/StdTime"), "StdTimeLibrary");
const CeIeMasterV2 = lazyPage(() => import("./ce/v2/StdTime"), "IeMasterV2");
const CeGsdCodes = lazyPage(() => import("./ce/v2/CodeSetPage"), "GsdCodes");
const CeProductDev = lazyPage(() => import("./ce/v2/Production"), "ProductDevelopment");
const CeBreakdownV2 = lazyPage(() => import("./ce/v2/Production"), "OperationBreakdownV2");
const CeLineBalancing = lazyPage(() => import("./ce/v2/Production"), "LineBalancing");
const CeGarmentAnalysis = lazyPage(() => import("./ce/v2/Preview"), "GarmentAnalysisV2");
const CeStyleCosting = lazyPage(() => import("./ce/v2/Preview"), "StyleCostingV2");
const CeCostCenters = lazyPage(() => import("./ce/v2/Preview"), "CostCentersV2");
const CeCpm = lazyPage(() => import("./ce/v2/Preview"), "CpmV2");
const CeProductivity = lazyPage(() => import("./ce/v2/Preview"), "ProductivityV2");
const CeTeamPerf = lazyPage(() => import("./ce/v2/Preview"), "TeamPerformanceV2");
const CeSkillInv = lazyPage(() => import("./ce/v2/Preview"), "SkillInventoryV2");
const CeLearning = lazyPage(() => import("./ce/v2/Preview"), "LearningCurveV2");
const CeDowntimes = lazyPage(() => import("./ce/v2/Preview"), "DowntimesV2");
const CeMachineAlloc = lazyPage(() => import("./ce/v2/Preview"), "MachineAllocationV2");
const CeMachineReq = lazyPage(() => import("./ce/v2/Preview"), "MachineRequirementV2");
const CeLinePlan = lazyPage(() => import("./ce/v2/Preview"), "LinePlanV2");
const CeMachineLayout = lazyPage(() => import("./ce/v2/Machine"), "MachineLayoutV2");
const CeMachineInventory = lazyPage(() => import("./ce/v2/Machine"), "MachineInventory");
const Certificates = lazyPage(() => import("./csr/Certificates"));
const AuditPlan = lazyPage(() => import("./csr/AuditPlan"));
const Checklist = lazyPage(() => import("./csr/Checklist"));
const DigitalAudit = lazyPage(() => import("./csr/DigitalAudit"));
const Compliance = lazyPage(() => import("./csr/Compliance"));
const AirSensors = lazyPage(() => import("./csr/AirSensors"));
const AirSeries = lazyPage(() => import("./csr/AirSeries"));
const ShowListRequest = lazyPage(() => import("./purchase-request/show-list-request"));
const MasterList = lazyPage(() => import("./purchase-request/master-list"));
const MyConfirmReceived = lazyPage(() => import("./purchase-request/my-confirm-received"));
const PurchaseRequisitionForm = lazyPage(() => import("./purchase-request/purchase-requisition-form"));
const EnergyMeters = lazyPage(() => import("./csr/EnergyMeters"));
const SwitchBoards = lazyPage(() => import("./csr/SwitchBoards"));
const EnergySource = lazyPage(() => import("./csr/EnergySource"));
const WaterMeters = lazyPage(() => import("./csr/WaterMeters"));
const WaterHome = lazyPage(() => import("./csr/WaterScreens").then((m) => ({ default: m.WaterHome })));
const Wastewater = lazyPage(() => import("./csr/WaterScreens").then((m) => ({ default: m.Wastewater })));
const WaterQuality = lazyPage(() => import("./csr/WaterScreens").then((m) => ({ default: m.WaterQuality })));
const WasteDaily = lazyPage(() => import("./csr/WasteDaily"));
const BoilerAsh = lazyPage(() => import("./csr/BoilerAsh"));
const Chemical = lazyPage(() => import("./csr/Chemical"));
const Esg = lazyPage(() => import("./csr/Esg"));
const AirSwitches = lazyPage(() => import("./csr/AirSwitches"));
const SolarDashboard = lazyPage(() => import("./energy/solar-dashboard"));
const RequestWorkerForm = lazyPage(() => import("./temp-worker-request/request-worker-form"));
const RequestWorkerList = lazyPage(() => import("./temp-worker-request/request-worker-list"));
const BillRecord = lazyPage(() => import("./bill-record/bill-record"));
const Water = lazyPage(() => import("./water/index"));
const GatePass = lazyPage(() => import("./gatepass/gatepass"));
const Visitor = lazyPage(() => import("./gatepass/visitor"));
const MeetingRoom = lazyPage(() => import("./meeting-room/meeting-room"));
const CarBooking = lazyPage(() => import("./car-booking/car-booking"));
const FaceScan = lazyPage(() => import("./cctv/face-scan"));
const MyFaceScan = lazyPage(() => import("./cctv/my-face-scan"));
const SystemAnalyze = lazyPage(() => import("./system-analyze/system-analyze"));
const YTMShop = lazyPage(() => import("./ytm-shop/ytm-shop"));
const YTM = lazyPage(() => import("./ytm/YtmApp"));
const YShop = lazyPage(() => import("./y-shop/y-shop"));
const TrafficLight = lazyPage(() => import("./traffic-light/traffic-light"));
const SOPMap = lazyPage(() => import("./views/SOPMap"));
const FactoryWorkflow = lazyPage(() => import("./views/FactoryWorkflow"));
const PWIP = lazyPage(() => import("./PWIP/pwip"));
const CallOut = lazyPage(() => import("./Call-out/call-out"));
const Training = lazyPage(() => import("./training/training"));
const WelcomePage = lazyPage(() => import("./welcome-page"));
const HappyNewYear = lazyPage(() => import("./happy-new-year"));
const ShippingRequest = lazyPage(() => import("./shipping/ShippingRequest"));
const MoneyClaim = lazyPage(() => import("./money-claim/money-claim"));
const AutoPost = lazyPage(() => import("./autopost/AutoPost"));
const MrpView = lazyPage(() => import("./mrp/MrpView"));
const DeptView = lazyPage(() => import("./deptview/DeptView"));
const YwipFlow = lazyPage(() => import("./ywip/YwipFlow"));
const FourDP = lazyPage(() => import("./fourdp/FourDP"));
const LineLive = lazyPage(() => import("./fourdp/LineLive"));
const CutPlan = lazyPage(() => import("./ypi/CutPlan"));
const MaterialPortal = lazyPage(() => import("./ypi/MaterialPortal"));
const TechPack = lazyPage(() => import("./ypi/TechPack"));
const SamplePlan = lazyPage(() => import("./ypi/SamplePlan"));
const Costing = lazyPage(() => import("./ypi/Costing"));
const WarehouseMap = lazyPage(() => import("./fc/WarehouseMap"));
const LocationPlan = lazyPage(() => import("./fc/LocationPlan"));
const Calculator = lazyPage(() => import("./fc/Calculator"));
const SewingStations = lazyPage(() => import("./yqms/SewingStations"));
const SupplierEvaluation = lazyPage(() => import("./yqms/SupplierEvaluation"));
const CustomerComplainCap = lazyPage(() => import("./yqms/CustomerComplainCap"));
const YQMSReport = lazyPage(() => import("./yqms/YQMSReport"));
const HumidityReportList = lazyPage(() => import("./yqms/HumidityReport/show-list"));
const QCRovingDashboard = lazyPage(() => import("./yqms/Fin-check/Dashboard/QCRovingDashboard"));
const CuttingDashboard = lazyPage(() => import("./yqms/Fin-check/Dashboard/CuttingDashboard"));
const SewingQuality = lazyPage(() => import("./yqms/SewingQuality"));
const QualityModule = lazyPage(() => import("./yqms/standard/QualityModule"));



export default function App() {
  const navigate = useNavigate();
  const handleBack = () => navigate(-1);

  return (
    <TranslationProvider>
      <SimReadNote />
      <Suspense fallback={<PageSpinner />}>
      <Routes>
        <Route path="/quality-pad/qa-cutting" element={<Navigate to="/quality-pad/cut-panel-inspection" replace />} />
        <Route path="/quality-pad/:moduleKey" element={<QualityModule floor />} />
        <Route path="/welcome" element={<WelcomePage />} />
        <Route path="/happy-new-year" element={<HappyNewYear />} />
        <Route path="/" element={<AppLayout />} />
        <Route path="/dashboard" element={<AppLayout />}>
          {/* Bare /experience/dashboard was a blank page (audit 2026-12-21): send it to the module home. */}
          <Route index element={<Navigate to="/" replace />} />
          <Route
            path="training"
            element={<Navigate to="/dashboard/submenu/training" replace />}
          />
          <Route path="sensors" element={<AirSensors onBack={handleBack} />} />
          <Route path="waste/analytics" element={<WasteDaily onBack={handleBack} />} />
          <Route path="waste/boiler" element={<BoilerAsh onBack={handleBack} />} />
          <Route path="ytm-shop" element={<ModuleFrame><YTMShop onBack={handleBack} /></ModuleFrame>} />
          <Route path="ytm/*" element={<ModuleFrame><YTM /></ModuleFrame>} />
          <Route path="y-shop" element={<ModuleFrame><YShop onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="traffic-light"
            element={<ModuleFrame><TrafficLight onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="pwip" element={<ModuleFrame><PWIP onBack={handleBack} /></ModuleFrame>} />
          <Route path="call-out" element={<ModuleFrame><CallOut onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="meeting"
            element={<ModuleFrame><TimelineView onBack={handleBack} onAdd={() => {}} /></ModuleFrame>}
          />
          <Route
            path="meeting-room"
            element={<ModuleFrame><MeetingRoom onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="car-booking"
            element={<ModuleFrame><CarBooking onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="cctv/face-scan"
            element={<ModuleFrame><FaceScan onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="cctv/my-face-scan"
            element={<ModuleFrame><MyFaceScan onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="ticket"
            element={<ModuleFrame><SupportTicketManagement onBack={handleBack} /></ModuleFrame>}
          />
          {/* YWIP is a full screen, not a sub-menu hub: /submenu/ywip (the URL pattern every other module uses)
              said "No modules available", so send it to the real screen. */}
          <Route path="submenu/ywip" element={<Navigate to="/dashboard/ywip" replace />} />
          <Route path="submenu/yqms" element={<ModuleFrame><YQMSHub /></ModuleFrame>} />
          <Route path="submenu/yqms-workspace" element={<ModuleFrame><QCWorkspace /></ModuleFrame>} />
          <Route path="yqms/quality-monitoring" element={<ModuleFrame><QualityMonitoring /></ModuleFrame>} />
          {/* CSR · ESG: Energy, Air, Water, Waste and Chemical merged into one tile (Gamini 2026-12-21); old hubs land on their tab */}
          {["energy", "air", "water", "waste", "chemical"].map((k) => <Route key={k} path={`submenu/${k}`} element={<Navigate to={`/dashboard/esg?tab=${k}`} replace />} />)}
          <Route path="submenu/digital-audit" element={<Navigate to="/dashboard/compliance" replace />} />
          <Route path="submenu/:moduleId" element={<ModuleFrame><SubMenuView /></ModuleFrame>} />
          <Route path="image/*" element={<ImageView onBack={handleBack} />} />
          <Route path="iframe" element={<IframeView onBack={handleBack} />} />
          <Route path="verify-pr" element={<ModuleFrame><VerifyPR onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="approval-pr"
            element={<ModuleFrame><ApprovalPR onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="pay-pr" element={<ModuleFrame><PayPR onBack={handleBack} /></ModuleFrame>} />
          <Route path="yhr" element={<YHR />} />
          <Route path="yhr/:card" element={<YHR />} />
          <Route path="speak-up" element={<ModuleFrame><SpeakUp onBack={handleBack} /></ModuleFrame>} />
          <Route path="fire-alarm" element={<ModuleFrame><FireAlarm onBack={handleBack} /></ModuleFrame>} />
          <Route path="cctv" element={<ModuleFrame><CCTV onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="recruitment"
            element={<ModuleFrame><Recruitment onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="interview" element={<Navigate to="/dashboard/recruitment?tab=interview" replace />} />
          <Route path="hr-resign" element={<ModuleFrame><Resign onBack={handleBack} /></ModuleFrame>} />
          <Route path="hr-benefit-deduction" element={<ModuleFrame><BenefitDeduction onBack={handleBack} /></ModuleFrame>} />
          <Route path="hr-perf-eval" element={<ModuleFrame><PerfEval onBack={handleBack} /></ModuleFrame>} />
          <Route path="hr-idcards" element={<ModuleFrame><IdCardHub onBack={handleBack} /></ModuleFrame>} />
          <Route path="hr-reports" element={<ModuleFrame><HrReports onBack={handleBack} /></ModuleFrame>} />
          <Route path="hr-training" element={<ModuleFrame><TrainingRecord onBack={handleBack} /></ModuleFrame>} />
          <Route path="hr-calendar" element={<ModuleFrame><HrCalendar onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="onboarding"
            element={<ModuleFrame><Onboarding onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="benefit-profile"
            element={<ModuleFrame><BenefitProfile onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="payroll" element={<ModuleFrame><Payroll onBack={handleBack} /></ModuleFrame>} />
          <Route path="payroll-bill" element={<ModuleFrame><PayrollBill /></ModuleFrame>} />
          <Route path="sales" element={<ModuleFrame><SalesModule /></ModuleFrame>} />
          <Route path="sales/*" element={<ModuleFrame><SalesModule /></ModuleFrame>} />
          <Route
            path="visa-work-permit"
            element={<Navigate to="/dashboard/hr-compliance-hub?part=expiry&view=staff" replace />}
          />
          <Route path="canteen" element={<ModuleFrame><Canteen onBack={handleBack} /></ModuleFrame>} />
          <Route path="nssf" element={<ModuleFrame><NSSF onBack={handleBack} /></ModuleFrame>} />
          {/* LACMS is a tab of HR Compliance Hub › Ministry Tasks now; old links go there. */}
          <Route path="gov-agent/lacms" element={<Navigate to="/dashboard/hr-compliance-hub?ministry=lacms" replace />} />
          <Route path="gov-agent/fwcms" element={<Navigate to="/dashboard/hr-compliance-hub?ministry=fwcms" replace />} />
          <Route path="gov-agent/:portal" element={<ModuleFrame><GovAgent onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="salary-bill"
            element={<ModuleFrame><SalaryBill onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="bill-claim"
            element={<ModuleFrame><BillClaim onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="shipping-bill"
            element={<ModuleFrame><ShippingBill onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="my-team"
            element={<ModuleFrame><MyTeam onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="my-payslip"
            element={<ModuleFrame><MyPayslip onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="hr-leave" element={<ModuleFrame><YhrLeave /></ModuleFrame>} />
          <Route path="hr-leave-management" element={<ModuleFrame><LeaveManagement /></ModuleFrame>} />
          <Route path="hr-ot-management" element={<ModuleFrame><OtManagement /></ModuleFrame>} />
          <Route path="hr-compliance-hub" element={<ModuleFrame><HrComplianceHub /></ModuleFrame>} />
          <Route path="my-resignation" element={<ModuleFrame><MyResignation /></ModuleFrame>} />
          <Route path="attendance-hub" element={<ModuleFrame><AttendanceHub /></ModuleFrame>} />
          <Route
            path="monthly-salary"
            element={<ModuleFrame><MonthlySalary onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="weekly-incentive"
            element={<ModuleFrame><WeeklyIncentive onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="permit-management" element={<ModuleFrame><PermitManagement /></ModuleFrame>} />
          <Route path="permit-fee" element={<Navigate to="/dashboard/permit-management" replace />} />
          <Route
            path="hr-settings"
            element={<ModuleFrame><HrSettings onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="tax-on-salary"
            element={<ModuleFrame><TaxOnSalary onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="resign-payment"
            element={<ModuleFrame><ResignPayment onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="ce" element={<CE onBack={handleBack} />} />
          {/* CE sub-modules read the simulated factory (sim/view, module "ce"); two have custom visuals */}
          <Route path="ce/avma" element={<Avma onBack={handleBack} />} />
          <Route path="ce/avma/:type" element={<Avma onBack={handleBack} />} />
          <Route path="ce/operation-video" element={<CeOpVideoHub />} />
          <Route path="ce/operation-video/analysis" element={<CeAiMotion />} />
          <Route path="ce/operation-video/work-hours" element={<CeWorkHours />} />
          <Route path="ce/operation-video/work-hours/:id" element={<CeWorkHours />} />
          <Route path="ce/operation-video/work-hours/:id/pk" element={<CeWorkHours />} />
          <Route path="ce/operation-video/ai-standing" element={<CeAiStanding />} />
          <Route path="ce/operation-video/ai-feeling" element={<CeAiFeeling />} />
          <Route path="ce/ie-master" element={<IeMaster onBack={handleBack} />} />
          <Route path="ce/settings" element={<CeIeMasterV2 />} />
          <Route path="ce/settings/gsd-codes" element={<CeGsdCodes />} />
          <Route path="ce/settings/ai-motion-interpreter" element={<CeGsdCodes />} />
          <Route path="ce/machine-layout" element={<CeMachineLayout />} />
          <Route path="ce/machine-layout/:line/:view" element={<CeMachineLayout />} />
          <Route path="ce/machine-inventory" element={<CeMachineInventory />} />
          <Route path="ce/line-plan" element={<CeLinePlan />} />
          <Route path="ce/machine-requirement" element={<CeMachineReq />} />
          <Route path="ce/machine-allocation" element={<CeMachineAlloc />} />
          <Route path="ce/standard-time-library" element={<CeStdTimeLibrary />} />
          <Route path="ce/garment-analysis" element={<CeGarmentAnalysis />} />
          <Route path="ce/product-development" element={<CeProductDev />} />
          <Route path="ce/product-development/:id" element={<CeProductDev />} />
          <Route path="ce/operation-breakdown" element={<CeBreakdownV2 />} />
          <Route path="ce/operation-breakdown/:id" element={<CeBreakdownV2 />} />
          <Route path="ce/line-planning" element={<LinePlanning onBack={handleBack} />} />
          <Route path="ce/cpm" element={<CeCpm />} />
          <Route path="ce/style-costing" element={<CeStyleCosting />} />
          <Route path="ce/cost-centers" element={<CeCostCenters />} />
          <Route path="ce/line-balancing" element={<CeLineBalancing />} />
          <Route path="ce/line-balancing/:id" element={<CeLineBalancing />} />
          <Route path="ce/productivity" element={<CeProductivity />} />
          <Route path="ce/team-performance" element={<CeTeamPerf />} />
          <Route path="ce/skill-inventory" element={<CeSkillInv />} />
          <Route path="ce/learning-curve" element={<CeLearning />} />
          <Route path="ce/downtimes" element={<CeDowntimes />} />
          <Route path="ce/:view" element={<MrpView module="ce" label="CE" onBack={handleBack} />} />
          {/* old CE addresses keep working */}
          <Route path="standard-time" element={<Navigate to="/dashboard/ce/operation-library" replace />} />
          <Route path="product-development" element={<Navigate to="/dashboard/ce/product-development" replace />} />
          <Route path="garment-analysis" element={<Navigate to="/dashboard/ce/garment-analysis" replace />} />
          <Route path="productivity" element={<Navigate to="/dashboard/ce/productivity" replace />} />
          <Route path="machine-allocation" element={<Navigate to="/dashboard/ce/machine-allocation" replace />} />
          <Route path="skill-inventory" element={<Navigate to="/dashboard/ce/skill-inventory" replace />} />
          <Route path="team-performance" element={<Navigate to="/dashboard/ce/team-performance" replace />} />
          <Route path="learning-curve" element={<Navigate to="/dashboard/ce/learning-curve" replace />} />
          <Route path="downtimes" element={<Navigate to="/dashboard/ce/downtimes" replace />} />
          <Route path="cost-centers" element={<Navigate to="/dashboard/ce/cost-centers" replace />} />
          <Route path="cpm" element={<Navigate to="/dashboard/ce/cpm" replace />} />
          <Route path="style-costing" element={<Navigate to="/dashboard/ce/style-costing" replace />} />
          <Route
            path="checklist-attendance"
            element={<ModuleFrame><ChecklistAttendance onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="my-attendance"
            element={<ModuleFrame><YhrAttendance /></ModuleFrame>}
          />
          <Route path="compliance-certificate" element={<Certificates onBack={handleBack} />} />
          <Route path="audit-plan" element={<AuditPlan onBack={handleBack} />} />
          <Route path="checklist-6s" element={<Checklist onBack={handleBack} />} />
          <Route path="digital-audit-questions" element={<DigitalAudit onBack={handleBack} />} />
          {/* CSR · Compliance Module (Gamini 2026-12-21): overview + 11 functions with add / view / edit / delete */}
          <Route path="compliance" element={<Compliance onBack={handleBack} />} />
          <Route path="compliance/:fn" element={<Compliance onBack={handleBack} />} />
          <Route path="compliance/:fn/:auditId" element={<Compliance onBack={handleBack} />} />
          <Route
            path="purchase-requisition-form"
            element={<ModuleFrame><PurchaseRequisitionForm onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="show-list-request"
            element={<ModuleFrame><ShowListRequest onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="master-list"
            element={<ModuleFrame><MasterList onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="my-confirm-received"
            element={<ModuleFrame><MyConfirmReceived onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="org-chart-master"
            element={<OrgChart onBack={handleBack} />}
          />
          <Route path="energy/meters" element={<EnergyMeters onBack={handleBack} />} />
          <Route path="energy/switch-board" element={<SwitchBoards onBack={handleBack} />} />
          <Route path="energy/energy-source" element={<EnergySource onBack={handleBack} />} />
          <Route path="energy/solar-dashboard" element={<SolarDashboard onBack={handleBack} />} />
          <Route path="air/temperature" element={<AirSensors onBack={handleBack} kind="th" />} />
          <Route path="air/switch" element={<AirSwitches onBack={handleBack} />} />
          <Route path="air/quality" element={<AirSensors onBack={handleBack} />} />
          <Route path="air/series/:device" element={<AirSeries />} />
          <Route
            path="temp-worker-request/form"
            element={<ModuleFrame><RequestWorkerForm onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="temp-worker-request/list"
            element={<ModuleFrame><RequestWorkerList onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="bill-record"
            element={<ModuleFrame><BillRecord onBack={handleBack} /></ModuleFrame>}
          />
          <Route path="esg" element={<Esg onBack={handleBack} />} />
          <Route path="esg/water-areas" element={<ModuleFrame><Water onBack={handleBack} /></ModuleFrame>} />
          <Route path="esg/chemical" element={<Chemical onBack={handleBack} />} />
          <Route path="water" element={<Navigate to="/dashboard/esg?tab=water" replace />} />
          <Route path="water/overview" element={<WaterHome onBack={handleBack} />} />
          <Route path="water/wastewater" element={<Wastewater onBack={handleBack} />} />
          <Route path="water/quality" element={<WaterQuality onBack={handleBack} />} />
          <Route path="water/in" element={<WaterMeters onBack={handleBack} direction="in" />} />
          <Route path="water/out" element={<WaterMeters onBack={handleBack} direction="out" />} />
          <Route path="chemical" element={<Navigate to="/dashboard/esg?tab=chemical" replace />} />
          <Route path="gatepass" element={<ModuleFrame><GatePass onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="gatepass/visitor"
            element={<ModuleFrame><Visitor onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="system-analysis"
            element={<ModuleFrame><SystemAnalyze onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="sop-map"
            element={<SOPMap onBack={handleBack} />}
          />
          {/* YQMS · SOP — the Quality SOP with the QC workspace's own topics. */}
          <Route
            path="yqms/sop"
            element={<SOPMap scope="qms" onBack={() => navigate('/dashboard/submenu/yqms')} />}
          />
          <Route
            path="management-dashboard"
            element={<ManagementDashboard onBack={handleBack} />}
          />
          <Route
            path="factory-workflow"
            element={<FactoryWorkflow onBack={handleBack} />}
          />
          <Route
            path="training/:department"
            element={<ModuleFrame><Training onBack={handleBack} /></ModuleFrame>}
          />

          {/* YWIP — the work-in-progress flow as an isometric infographic */}
          <Route path="ywip" element={<YwipFlow onBack={handleBack} />} />
          {/* MRP sub-modules — data from the simulated factory on the M1 */}
          <Route path="mrp/:view" element={<MrpView onBack={handleBack} />} />
          {/* Admin & Support sub-modules — same simulated factory, one shared
              screen that also draws the trend chart and the extra tables these
              departments send (HR absence trend, CSR area/waste-water tables). */}
          <Route path="hr/employees" element={<Employees onBack={handleBack} />} />
          <Route path="hr/employee/:id" element={<Employee onBack={handleBack} />} />
          <Route path="hr/headcount" element={<Headcount onBack={handleBack} />} />
          <Route path="hr/sections" element={<Sections onBack={handleBack} />} />
          <Route path="hr/:view" element={<DeptView module="hr" label="HR" onBack={handleBack} />} />
          <Route path="admin/:view" element={<DeptView module="admin" label="Admin" onBack={handleBack} />} />
          <Route path="accounting/books" element={<ModuleFrame><BooksReports onBack={handleBack} /></ModuleFrame>} />
          <Route path="accounting/documents-joiner" element={<ModuleFrame><DocumentsJoiner onBack={handleBack} /></ModuleFrame>} />
          <Route path="accounting/:view" element={<DeptView module="accounting" label="Accounting" onBack={handleBack} />} />
          <Route path="csr/:view" element={<DeptView module="csr" label="CSR" onBack={handleBack} />} />
          {/* 4DP sub-modules: Master Plan, Unit Plan, Line Plan T&A, Line Plan, MRP TV, TEC TV */}
          <Route path="4dp/line/:line" element={<LineLive />} />
          <Route path="4dp/:view" element={<FourDP onBack={() => navigate("/")} />} />
          <Route path="4dp" element={<FourDP onBack={() => navigate("/")} />} />
          {/* YPI: Marker & Cut Plan (the cut plan of one order, and the list of markers) */}
          <Route path="ypi/cut-plan" element={<CutPlan view="cut-plan" onBack={() => navigate("/")} />} />
          <Route path="ypi/markers" element={<CutPlan view="markers" onBack={() => navigate("/")} />} />
          {/* YPI: Material Portal (BOM and buying of one order), BOM status (every order), Tech-pack overview */}
          <Route path="ypi/material-portal" element={<MaterialPortal view="material-portal" onBack={() => navigate("/")} />} />
          <Route path="ypi/sample-plan" element={<SamplePlan />} />
          <Route path="ypi/costing" element={<Costing />} />
          <Route path="ypi/bom-status" element={<MaterialPortal view="bom-status" onBack={() => navigate("/")} />} />
          <Route path="ypi/techpack" element={<TechPack />} />

          {/* FC Module Routes */}
          <Route
            path="fc/fabric-receiving"
            element={<MrpView module="fc" view="fabric-receiving" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/accessories-receiving"
            element={<MrpView module="fc" view="accessories-receiving" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/fabric-inspection"
            element={<MrpView module="fc" view="fabric-inspection" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/fabric-test"
            element={<MrpView module="fc" view="fabric-test" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/accessories-inspection"
            element={<MrpView module="fc" view="accessories-inspection" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/warehouse-tracking"
            element={<WarehouseMap onBack={handleBack} />}
          />
          <Route
            path="fc/location-plan"
            element={<LocationPlan onBack={handleBack} />}
          />
          <Route
            path="fc/consumptions"
            element={<MrpView module="fc" view="consumptions" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/calculator"
            element={<ModuleFrame><Calculator onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="fc/fabric-issuing"
            element={<MrpView module="fc" view="fabric-issuing" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/accessories-issuing"
            element={<MrpView module="fc" view="accessories-issuing" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/delivery-tracking"
            element={<MrpView module="fc" view="delivery-tracking" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/return-fabric"
            element={<MrpView module="fc" view="return-fabric" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/return-accessories"
            element={<MrpView module="fc" view="return-accessories" label="Fabric Control" onBack={handleBack} />}
          />
          <Route
            path="fc/brand-protection"
            element={<MrpView module="fc" view="brand-protection" label="Fabric Control" onBack={handleBack} />}
          />

          {/* YQMS Module Routes */}
          <Route path="yqms/qc-file" element={<ModuleFrame><QualityModule key="qc-file" moduleKey="qc-file" onBack={handleBack} /></ModuleFrame>} />
          <Route
            path="yqms/pre-production-meeting"
            element={<ModuleFrame><QualityModule key="pre-production-meeting" moduleKey="pre-production-meeting" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/fin-check"
            element={<ModuleFrame><QualityModule key="fin-check" moduleKey="fin-check" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/rolling-qc"
            element={<ModuleFrame><SewingStations mode="roaming" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/cutting-inspection"
            element={<ModuleFrame><QualityModule key="cutting-inspection" moduleKey="cutting-inspection" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/sewing-output"
            element={<ModuleFrame><SewingStations mode="checkout" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/packing-inspection"
            element={<ModuleFrame><QualityModule key="packing-inspection" moduleKey="packing-inspection" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/final-inspection"
            element={<ModuleFrame><QualityModule key="final-inspection" moduleKey="final-inspection" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/ppm"
            element={<ModuleFrame><QualityModule key="pre-production-meeting" moduleKey="pre-production-meeting" onBack={handleBack} /></ModuleFrame>}
          />

          {/* Additional YQMS routes */}
          <Route
            path="yqms/20pcs-audit"
            element={<ModuleFrame><SewingStations mode="qa20" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/inline-audit"
            element={
            <ModuleFrame>
              <SewingStations mode="inline" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/offline-audit"
            element={<ModuleFrame><QualityModule key="offline-audit" moduleKey="offline-audit" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/endline-check"
            element={
            <ModuleFrame>
              <SewingQuality mode="endline" onBack={handleBack} />
            </ModuleFrame>
            }
          />

          <Route
            path="yqms/first-output-cutting"
            element={
            <ModuleFrame>
              <QualityModule key="first-output-cutting" moduleKey="first-output-cutting" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/pre-final"
            element={
            <ModuleFrame>
              <QualityModule key="pre-final" moduleKey="pre-final" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/buyer-final"
            element={<ModuleFrame><QualityModule key="buyer-final" moduleKey="buyer-final" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/supplier-evaluation"
            element={<ModuleFrame><SupplierEvaluation onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/cap"
            element={<ModuleFrame><CustomerComplainCap onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/qa-audit-finishing"
            element={
            <ModuleFrame>
              <QualityModule key="qa-audit-finishing" moduleKey="qa-audit-finishing" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/first-output-finishing"
            element={<YwipFlow processOnly title="First Output Tracker" onBack={handleBack} />}
          />
          <Route
            path="yqms/report"
            element={<ModuleFrame><YQMSReport onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/ironing-inspection"
            element={
            <ModuleFrame>
              <QualityModule key="ironing-inspection" moduleKey="ironing-inspection" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/aquaboy"
            element={<ModuleFrame><QualityModule key="aquaboy" moduleKey="aquaboy" onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/aquaboy/list"
            element={<ModuleFrame><HumidityReportList onBack={handleBack} /></ModuleFrame>}
          />

          <Route
            path="yqms/dashboard"
            element={<YwipFlow processOnly title="Master Dashboard" onBack={handleBack} />}
          />
          <Route
            path="yqms/qc-roving"
            element={<ModuleFrame><CuttingDashboard onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/cutting"
            element={<ModuleFrame><QCRovingDashboard onBack={handleBack} /></ModuleFrame>}
          />
          <Route
            path="yqms/first-output-print"
            element={
            <ModuleFrame>
              <QualityModule key="first-output-print" moduleKey="first-output-print" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/first-output-sewing"
            element={
            <ModuleFrame>
              <SewingQuality mode="first-output" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/qa-cutting"
            element={<Navigate to="/dashboard/yqms/cut-panel-inspection" replace />} /* QA Cutting removed 26 Dec 2026: old links open Cutting Panel Inspection */
          />
          <Route
            path="yqms/qa-print"
            element={
            <ModuleFrame>
              <QualityModule key="qa-print" moduleKey="qa-print" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/cut-panel-inspection"
            element={<ModuleFrame><QualityModule key="cut-panel-inspection" moduleKey="cut-panel-inspection" onBack={handleBack} /></ModuleFrame>}
          />

          <Route
            path="yqms/printing-inspection"
            element={
            <ModuleFrame>
              <QualityModule key="printing-inspection" moduleKey="printing-inspection" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/embroidery-inspection"
            element={
            <ModuleFrame>
              <QualityModule key="embroidery-inspection" moduleKey="embroidery-inspection" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="yqms/finishing-inspection"
            element={
            <ModuleFrame>
              <QualityModule key="finishing-inspection" moduleKey="finishing-inspection" onBack={handleBack} />
            </ModuleFrame>
            }
          />
          <Route
            path="shipping/request"
            element={<ModuleFrame><ShippingRequest onBack={handleBack} /></ModuleFrame>}
          />

          <Route path="money-claim" element={<ModuleFrame><MoneyClaim onBack={handleBack} /></ModuleFrame>} />
          <Route path="autopost" element={<ModuleFrame><AutoPost onBack={handleBack} /></ModuleFrame>} />
          {/* Any other /dashboard path (mistyped or old link) → friendly not-found page (audit 2026-12-21). */}
          <Route path="*" element={<NotFound />} />
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
      </Suspense>
    </TranslationProvider>
  );
}
