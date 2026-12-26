import React, { createContext, useContext, useEffect, useRef, useState } from 'react';
import { useLocation } from 'react-router-dom';
import engTranslations from './eng';
import khTranslations from './kh';
import chTranslations from './ch';

const TranslationContext = createContext();

export const useTranslation = () => {
    const context = useContext(TranslationContext);
    if (!context) {
        throw new Error('useTranslation must be used within a TranslationProvider');
    }
    return context;
};

export const TranslationProvider = ({ children }) => {
    const { pathname } = useLocation();
    const onQualityPage = /(?:\/yqms(?:\/|$)|\/quality-pad\/|\/yqms-pad\/)/.test(pathname);
    const [qualityModule, setQualityModule] = useState(null);
    const originalText = useRef(new WeakMap());
    const originalAttributes = useRef(new WeakMap());
    useEffect(() => {
        if (!onQualityPage || qualityModule) return;
        let current = true;
        import('../yqms/qualityTranslations').then(module => { if (current) setQualityModule(module); });
        return () => { current = false; };
    }, [onQualityPage, qualityModule]);
    // Every other demo screen (not CE, not YTM, not YQMS): the site dictionary localizes rendered text.
    // YQMS pages too: the YQMS localizer runs first, the site dictionary fills what it leaves in English.
    const onSitePage = !/\/dashboard\/(?:ce|ytm)(?:\/|$)/.test(pathname);
    const [siteModule, setSiteModule] = useState(null);
    useEffect(() => {
        if (siteModule) return;
        let current = true;
        import('./siteText').then(module => { if (current) setSiteModule(module); });
        return () => { current = false; };
    }, [siteModule]);
    const qualityTranslations = qualityModule?.qualityTranslations || {};
    const translateQualityText = qualityModule?.translateQualityText || ((_, value) => value);
    // Keep the selected factory language across dashboard pages.
    const [language, setLanguage] = useState(() => {
        // Saved choice wins; otherwise follow the browser's language once
        // (Chrome default → km / zh / en). The three header flags override it.
        const savedLanguage = localStorage.getItem('app-language');
        if (savedLanguage) return savedLanguage;
        const nav = String((typeof navigator !== 'undefined' && (navigator.language || (navigator.languages || [])[0])) || 'en').toLowerCase();
        if (nav.startsWith('km')) return 'km';
        if (nav.startsWith('zh')) return 'zh';
        if (nav.startsWith('vi')) return 'vi';
        if (nav.startsWith('tl') || nav.startsWith('fil')) return 'tl';
        if (nav.startsWith('ms')) return 'ms';
        return 'en';
    });

    const translations = {
        'en': engTranslations,
        'km': khTranslations,
        'zh': chTranslations,
        'vi': qualityTranslations.vi,
        'tl': qualityTranslations.tl,
        'ms': qualityTranslations.ms
    };

    const currentTranslations = translations[language] || engTranslations;

    const t = (key) => {
        if (onQualityPage && qualityModule && typeof key === 'string') {
            const translated = translateQualityText(language, key);
            if (translated !== key) return translated;
        }
        if (currentTranslations[key]) return currentTranslations[key];
        const english = engTranslations[key] || key;
        if (language !== 'en' && siteModule && typeof english === 'string') return siteModule.translateSiteText(language, english);
        return english;
    };

    const changeLanguage = (langCode) => {
        if (!['en', 'km', 'zh', 'vi', 'tl', 'ms'].includes(langCode)) return;
        setLanguage(langCode);
        localStorage.setItem('app-language', langCode);
    };

    // Several older YQMS screens render fixed labels directly rather than
    // calling t(). Localize their rendered text without changing form values
    // or the underlying inspection records. Remember the English source so a
    // later flag change can render the same text in another language.
    useEffect(() => {
        let frame = 0;
        const localize = () => {
            frame = 0;
            if (!onQualityPage || !qualityModule) return;
            document.documentElement.lang = language;
            const roots = [...document.querySelectorAll('[data-yqms-i18n], .qs-standard, .sq-page, .qs-overlay, .deco-overlay')]
                .filter(root => !root.parentElement?.closest('[data-yqms-i18n]'));
            roots.forEach(root => {
                const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT);
                while (walker.nextNode()) {
                    const node = walker.currentNode;
                    if (['SCRIPT', 'STYLE', 'TEXTAREA'].includes(node.parentElement?.tagName)) continue;
                    // Screens with their own language switch (e.g. the QC File tech-pack pad) opt out.
                    if (node.parentElement?.closest('[data-no-i18n]')) continue;
                    const previous = originalText.current.get(node);
                    const current = node.nodeValue || '';
                    const source = previous && current === previous.last ? previous.source : current;
                    // Native options often use their label as their submitted
                    // value. Pin the original value before changing that label.
                    if (node.parentElement?.tagName === 'OPTION' && !node.parentElement.hasAttribute('value')) {
                        node.parentElement.setAttribute('value', source.trim());
                    }
                    const result = translateQualityText(language, source);
                    originalText.current.set(node, { source, last: result });
                    if (result !== current) node.nodeValue = result;
                }
                root.querySelectorAll('[placeholder], [title], [aria-label]').forEach(element => {
                    if (element.closest('[data-no-i18n]')) return;
                    const entries = originalAttributes.current.get(element) || {};
                    for (const attribute of ['placeholder', 'title', 'aria-label']) {
                        const current = element.getAttribute(attribute);
                        if (current === null) continue;
                        const previous = entries[attribute];
                        const source = previous && current === previous.last ? previous.source : current;
                        const result = translateQualityText(language, source);
                        entries[attribute] = { source, last: result };
                        if (result !== current) element.setAttribute(attribute, result);
                    }
                    originalAttributes.current.set(element, entries);
                });
            });
        };
        const schedule = () => { if (!frame) frame = window.requestAnimationFrame(localize); };
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label'] });
        schedule();
        return () => { observer.disconnect(); if (frame) window.cancelAnimationFrame(frame); };
    }, [language, onQualityPage, qualityModule, translateQualityText]);

    // Site-wide localizer: same idea as the YQMS one above, over the whole page except CE, YTM, the PA
    // panels, inputs and anything marked data-no-i18n. Remembers the English source of each text node so
    // switching back (or to another language) re-renders from English; React updates are picked up as new source.
    const siteText = useRef(new WeakMap());
    const siteAttrs = useRef(new WeakMap());
    useEffect(() => {
        if (!onSitePage || !siteModule) return;
        // A part of the page may carry its own language (data-lang): the demo TV, phone and pad flip on their own.
        const tr = (v, el) => siteModule.translateSiteText(el?.closest('[data-lang]')?.dataset.lang || language, v);
        const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE', 'NOSCRIPT', 'svg', 'SVG']);
        const skip = (el) => !el || SKIP_TAGS.has(el.tagName) || el.closest('[data-no-i18n], [contenteditable="true"], .z-\\[200\\], .yai-topbar');
        let frame = 0;
        let touched = language !== 'en';
        const localize = () => {
            frame = 0;
            if (!touched) return;
            document.documentElement.lang = language;
            const root = document.getElementById('root') || document.body;
            const walker = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT);
            while (walker.nextNode()) {
                const node = walker.currentNode;
                const current = node.nodeValue || '';
                if (!current.trim()) continue;
                const previous = siteText.current.get(node);
                if (!previous && !/[A-Za-z]/.test(current)) continue;
                if (skip(node.parentElement)) continue;
                const source = previous && current === previous.last ? previous.source : current;
                if (node.parentElement?.tagName === 'OPTION' && !node.parentElement.hasAttribute('value')) {
                    node.parentElement.setAttribute('value', source.trim());
                }
                const result = tr(source, node.parentElement);
                siteText.current.set(node, { source, last: result });
                if (result !== current) node.nodeValue = result;
            }
            (root.parentElement || document.body).querySelectorAll('[placeholder], [title], [aria-label]').forEach(element => {
                if (skip(element)) return;
                const entries = siteAttrs.current.get(element) || {};
                for (const attribute of ['placeholder', 'title', 'aria-label']) {
                    const current = element.getAttribute(attribute);
                    if (current === null) continue;
                    const previous = entries[attribute];
                    const source = previous && current === previous.last ? previous.source : current;
                    const result = tr(source, element);
                    entries[attribute] = { source, last: result };
                    if (result !== current) element.setAttribute(attribute, result);
                }
                siteAttrs.current.set(element, entries);
            });
        };
        const schedule = () => { if (!frame) frame = window.requestAnimationFrame(localize); };
        const observer = new MutationObserver(schedule);
        observer.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title', 'aria-label', 'data-lang'] });
        // (data-lang is observed below: a device flag re-renders only from the remembered English.)
        // Switching back to English still needs one pass to restore the English sources.
        touched = true;
        schedule();
        return () => { observer.disconnect(); if (frame) window.cancelAnimationFrame(frame); };
    }, [language, onSitePage, siteModule]);

    // Get language name based on code
    const getLanguageName = (code) => {
        const names = {
            'en': 'English',
            'km': 'ខ្មែរ',
            'zh': '中文',
            'vi': 'Tiếng Việt',
            'tl': 'Tagalog',
            'ms': 'Bahasa Melayu'
        };
        return names[code] || 'English';
    };

    // Helper function to translate module titles
    // Maps common module titles to translation keys
    const translateModuleTitle = (title) => {
        if (!title) return '';
        
        // Map of title to translation key
        const titleMap = {
            'Administration': 'administration',
            'Management Dashboard': 'managementDashboard',
            'Operations': 'operations',
            'Accountant': 'accountant',
            'ADMIN': 'admin',
            'HR': 'hr',
            'CSR': 'csr',
            'E-GOV': 'egov',
            'QA': 'qa',
            'Internal Logistics': 'internalLogistics',
            'Production': 'production',
            'E-Invoicing': 'eInvoicing',
            'Purchase Request': 'purchaseRequest',
            'Y Shop': 'yShop',
            'Support Ticket': 'supportTicket',
            'Bill Record': 'billRecord',
            'Gate Pass': 'gatePass',
            'Meeting Room': 'meetingRoom',
            'My Car Booking': 'myCarBooking',
            'Fire Alarm': 'fireAlarm',
            'CCTV': 'cctv',
            'YHR': 'yhr',
            'Salary Bill': 'salaryBill',
            'Org Chart': 'orgChart',
            'Training': 'training',
            'Temp Work Request': 'tempWorkRequest',
            'Speak Up': 'speakUp',
            'Digital Audit': 'digitalAudit',
            'Energy': 'energy',
            'Air': 'air',
            'Water': 'water',
            'Waste': 'waste',
            'Chemical': 'chemical',
            'E-GOVERNMENT': 'eGovernment',
            'System Analysis': 'systemAnalysis',
            'YQMS': 'yqms',
            'Call Out': 'callOut',
            'FC': 'fc',
            'PWIP': 'pwip',
            'KANBAN': 'kanban',
            'CE': 'ce',
            'YTPM': 'ytpm',
            'YTM Shop': 'ytmShop',
            'DT Sync': 'dtSync',
            'Master Plan': 'masterPlan',
            'Line Plan': 'linePlan',
            'PPM': 'ppm',
            'TEC PACK': 'tecPack',
            'PPS': 'pps',
            'Sample': 'sample',
            'Material Purchase': 'materialPurchase',
            'Download': 'downloadData',
            'Checklist Attendant': 'checklistAttendant',
            'My Attendant': 'myAttendant',
            'FWCMS Portal': 'fwcmsPortal',
            'Ministry of Labour': 'ministryOfLabour',
            'Show Lists Request': 'showListsRequest',
            'Master List': 'masterList',
            'Purchaser Workspace': 'purchaserWorkspace',
            'My Confirm Received': 'myConfirmReceived',
            'Documents Joiner': 'documentsJoiner',
            'Gate In/Out Records': 'gateInOutRecords',
            'Motorcycle Records': 'motorcycleRecords',
            'Car Plate Records': 'carPlateRecords',
            'Truck Records': 'truckRecords',
            'Walk In/Out': 'walkInOut',
            'Visitor Record': 'visitorRecord',
            '12K YM Tuk Tuk': 'kYMukTuk',
            'Verify PR': 'verifyPR',
            'Approval PR': 'approvalPR',
            'Pay PR': 'payPR',
            'TB Monthly Yearly': 'tbMonthlyYearly',
            'TOI': 'toi',
            'Factory Accounting': 'factoryAccounting',
            'TAX Reporting': 'taxReporting',
            'Checklist 6s': 'checklist6s',
            'Compliance Certificate': 'complianceCertificate',
            'Audit Plan': 'auditPlan',
            'Master Organization Chart': 'masterOrganizationChart',
            'Custom Organization Chart': 'customOrganizationChart',
            'Leader/Worker Sections': 'leaderWorkerSections',
            'Face Scan Logs': 'faceScanLogs',
            'My Face Scan': 'myFaceScan',
            'Meters': 'meters',
            'Solar Dashboard': 'solarDashboard',
            'Switch Board Ampere Load Monitoring': 'switchBoardAmpereLoadMonitoring',
            'Energy Source': 'energySource',
            'Temperature Humidity Sensor': 'temperatureHumiditySensor',
            'Switch (Fan & Pump)': 'switchFanPump',
            'Air Quality Detector': 'airQualityDetector',
            'Request Worker Form': 'requestWorkerForm',
            'Request Worker List': 'requestWorkerList',
            'Cambodia E Invoice': 'cambodiaEInvoice',
            'Supplier Management': 'supplierManagement',
            'IEWS': 'iews',
            'i Accounting': 'aiAccount',
            'IEWS ACC': 'iewsAccount',
            'Sales': 'salesAgent',
            'QC File': 'qcFile',
            'Pre Production Meeting': 'preProductionMeeting',
            'First Output Cutting': 'firstOutputCutting',
            'First Output Printing Embroidery': 'firstOutputPrintingEmbroidery',
            'First Output Sewing': 'firstOutputSewing',
            'QA Cutting': 'qaCutting',
            'QA Printing Embroidery': 'qaPrintingEmbroidery',
            '20pcs QA Audit': 'qa20pcsAudit',
            'Inline Auditor': 'inlineAuditRolling',
            'Offline Audit': 'offlineAudit',
            'QC End Line Checking': 'qcEndLineChecking',
            'Internal Roaming QC (IRQC)': 'internalRollingQC',
            'Cutting Inspection': 'cuttingInspection',
            'Cut Panel Inspection': 'cutPanelInspection',
            'Printing Inspection': 'printingInspection',
            'Embroidery Inspection': 'embroideryInspection',
            'Garment Check Out': 'garmentCheckOutput',
            'Finishing Inspection': 'finishingInspection',
            'Ironing Inspection': 'ironingInspection',
            'Packing Inspection': 'packingInspection',
            'Pre Final Inspection': 'preFinalInspection',
            'Final Inspection': 'finalInspection',
            'Buyer Final Inspection': 'buyerFinalInspection',
            'Supplier Evaluation': 'supplierEvaluation',
            'Customer Complain Cap': 'customerComplainCap',
            'Fabric Receiving': 'fabricReceiving',
            'Fabric Inspection': 'fabricInspection',
            'Fabric Test': 'fabricTest',
            'Consumptions': 'consumptions',
            'Calculator': 'calculator',
            'Fabric Issuing': 'fabricIssuing',
            'Delivery Tracking': 'deliveryTracking',
            'Return Fabric': 'returnFabric',
            'Return Accessories': 'returnAccessories',
            'Brand Protection': 'brandProtection',
            'Accessories Receiving': 'accessoriesReceiving',
            'Accessories Inspection': 'accessoriesInspection',
            'Accessories Issuing': 'accessoriesIssuing',
            'Warehouse Tracking Location': 'warehouseTrackingLocation',
            'ST Standard Time': 'stStandardTime',
            'Product development': 'productDevelopment',
            'Garment Analysis': 'garmentAnalysis',
            'Cut,Sew,Pack Productivity': 'cutSewPackProductivity',
            'Machine allocation': 'machineAllocation',
            'Skill inventory': 'skillInventory',
            'Team Performance': 'teamPerformance',
            'Learning Curve': 'learningCurve',
            'Downtimes': 'downtimes',
            'Cost centers ,Direct/Indirect Cost': 'costCentersDirectIndirectCost',
            'CPM': 'cpm',
            'Style Costing': 'styleCosting',
            'QA Audit Finishing Packing': 'qaAuditFinishingPacking',
            'Humidity Aquaboy Checking': 'humidityAquaboyChecking',
            'First Output Finishing And Packing': 'firstOutputFinishingAndPacking',
            'Online Training': 'onlineTraining',
            'Shipping': 'shipping',
            'PPC': 'ppc',
            'Merchandising': 'merchandising',
            'Purchasing': 'purchasing',
            'General Affairs': 'generalAffairs',
            'Financial': 'financial',
            'CBSA': 'cbsa',
            'Technical': 'technical',
            'Raw Material Warehouse': 'rawMaterialWarehouse',
            'SCC': 'scc',
            'TPM': 'tpm',
            'Warehouse': 'warehouse',
            'IE': 'ie',
            'QA (Fabric)': 'qaFabric',
            'Dashboard': 'dashboard',
            'Report': 'report',
            'CCF': 'ccf',
            'MISTI': 'misti',
            'OWSO': 'owso',
            'E-Filing': 'eFiling',
            'NSSF': 'nssf',
            'Pre Production': 'preProduction',
            'First Output ': 'firstOutput',
            'Cut': 'cut'
        };

        const translationKey = titleMap[title];
        if (translationKey) {
            return t(translationKey);
        }
        
        // If no mapping found, try to find a direct key match (camelCase)
        const camelCaseKey = title.replace(/\s+/g, '').replace(/[^a-zA-Z0-9]/g, '');
        const firstLower = camelCaseKey.charAt(0).toLowerCase() + camelCaseKey.slice(1);
        if (currentTranslations[firstLower]) {
            return t(firstLower);
        }
        
        // Return original title if no translation found
        return title;
    };

    // Same dictionary for code that compares text (a Khmer word typed in a demo search box).
    const translateText = (lang, text) => (siteModule ? siteModule.translateSiteText(lang, text) : text);

    const value = {
        translateText,
        language,
        translations: currentTranslations,
        t,
        changeLanguage,
        getLanguageName,
        translateModuleTitle
    };

    return (
        <TranslationContext.Provider value={value}>
            {children}
        </TranslationContext.Provider>
    );
};

export default TranslationContext;

