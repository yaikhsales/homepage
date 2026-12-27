/* E-Government: every official platform a garment factory signs in to, under the same departments as the home page.
   `systems` = what the factory uses; `more` = the other licences on the Single Portal menu (registrationservices.gov.kh).
   Addresses opened and checked on 2026-12-27 (public pages only). `by` is the tooltip. */
const FIRE = { id: "fire", name: "Fire certificate", use: "No online login yet", logo: "moi", url: "https://www.interior.gov.kh/", by: "Fire Police, Ministry of Interior. No online login found on the ministry site: apply at the office." };
const KEY = { id: "camdigikey", name: "CamDigiKey", use: "Personal ID verification", logo: "camdigikey", url: "https://camdigikey.gov.kh/", by: "Personal digital ID app. Get it first: it is the sign-in key for the Single Portal, Ministry of Environment, Ministry of Health and other portals." };
const OWSO = { id: "owso", name: "OWSO", use: "One Window Service", logo: "owso", url: "https://online.owso.gov.kh/", by: "One Window Service Office · capital and provinces" };

export const EGOV_COLUMNS = [
  { title: "Accountant", systems: [
    { id: "gdt", name: "GDT E-Filing", use: "Tax returns", logo: "gdt", url: "https://owp.tax.gov.kh/gdtowpcoreweb/login", by: "General Department of Taxation. Open Monday to Friday 7:45–18:30 and Saturday 7:45–12:00." },
    { id: "hometax", name: "GDT HomeTax", use: "Tax account", logo: "gdt", url: "https://auth.tax.gov.kh/", by: "General Department of Taxation. Open Monday to Friday 7:45–18:30 and Saturday 7:45–12:00." },
    { id: "eadmin", name: "GDT E-Administration", use: "Letters and requests", logo: "gdt", url: "https://www.tax.gov.kh/en/e-service", by: "General Department of Taxation. Submit letters, document requests and information updates, and track them. It is a Windows program: this opens the official GDT page to get it." },
    { id: "caminv", name: "Cambodia E-Invoice", use: "CamInv e-invoicing", logo: "caminv", url: "https://e-invoice.gov.kh/", by: "Cambodia E-Invoicing System · Ministry of Economy and Finance" },
    { id: "acar", name: "ACAR E-Filing", use: "Financial statements", logo: "acar", url: "https://efiling.acar.gov.kh/auth/login", by: "Accounting and Auditing Regulator" },
    { id: "acar-dfr", name: "ACAR DFR", use: "Digital reporting", logo: "acar-dfr", url: "https://dfr.acar.gov.kh/", by: "Accounting and Auditing Regulator · Digital Financial Reporting Platform" },
  ], more: [
    { id: "acar-lic", name: "ACAR E-License", use: "Accounting licence", logo: "acar", url: "https://elicense.acar.gov.kh/", by: "Accounting and Auditing Regulator" },
    { id: "nbc", name: "National Bank", use: "Money changer licence", logo: "nbc", url: "https://obr.nbc.gov.kh/", by: "National Bank of Cambodia. The site did not answer when checked on 27 Dec 2026." },
    { id: "irc", name: "Insurance Regulator", use: "Insurance agent", logo: "irc", url: "https://irc.gov.kh/en/agent/registration-menu", by: "Insurance Regulator of Cambodia" },
    { id: "pawn", name: "Pawnshop", use: "Pawnshop licence", logo: "rpr", url: "https://nbfsa.registrationservices.gov.kh/", by: "Real Estate Business and Pawnshop Regulator" },
  ] },
  { title: "HR", systems: [
    KEY,
    { id: "verify", name: "Verify.gov.kh", use: "Certificate verification", logo: "verify", url: "https://verify.gov.kh/", by: "Digital Government Committee. Scan the QR code on a government document or certificate to check that it is genuine." },
    { id: "lacms", name: "LACMS", use: "Labour administration", logo: "mlvt", url: "https://lacms.mlvt.gov.kh/", by: "Ministry of Labour and Vocational Training" },
    { id: "fwcms", name: "FWCMS", use: "Foreign work permits", logo: "mlvt", url: "https://fwcms.mlvt.gov.kh/", by: "Ministry of Labour and Vocational Training" },
    { id: "sicms", name: "SICMS", use: "Labour inspection", logo: "mlvt", url: "https://sicms.mlvt.gov.kh/", by: "Ministry of Labour and Vocational Training" },
    { id: "nssf", name: "NSSF", use: "Social security", logo: "nssf", url: "https://enterprise.nssf.gov.kh/", by: "National Social Security Fund · Enterprise" },
    { id: "fpcs", name: "FPCS", use: "Foreigners' stay", logo: "immigration", url: "https://fpcs.immigration.gov.kh/", by: "General Department of Immigration · Foreigners Presence in Cambodia System" },
    { id: "arrival", name: "e-Arrival", use: "Arrival card", logo: "immigration", url: "https://www.arrival.gov.kh/", by: "General Department of Immigration" },
  ], more: [
    { id: "tvcms", name: "TVCMS", use: "Vocational training", logo: "mlvt", url: "https://tvcms.mlvt.gov.kh/", by: "Ministry of Labour and Vocational Training · Training and Vocational Centralize Management System" },
    { id: "moj", name: "Criminal record", use: "Ministry of Justice", logo: "moj", url: "https://cr.moj.gov.kh/", by: "Ministry of Justice · Criminal Record Digital" },
    { id: "moeys", name: "Education", use: "Education licences", logo: "moeys", url: "https://delp.moeys.gov.kh/", by: "Ministry of Education, Youth and Sport" },
  ] },
  { title: "ADMIN", systems: [
    KEY,
    { id: "obr", name: "Single Portal", use: "Business registration", logo: "moc", url: "https://obr.registrationservices.gov.kh/", by: "Online Business Registration · Ministry of Commerce, GDT, Labour, CDC" },
    OWSO, FIRE,
    { id: "mlmupc", name: "MLMUPC", use: "Construction permits", logo: "mlmupc", url: "https://service.mlmupc.gov.kh/login", by: "Ministry of Land Management, Urban Planning and Construction" },
    { id: "camdx", name: "CamDX", use: "Data exchange", logo: "camdx", url: "https://registration.camdx.gov.kh/login", by: "Cambodia Data Exchange · membership portal" },
  ], more: [
    { id: "ecom", name: "E-Commerce", use: "Online selling licence", logo: "moc", url: "https://ecommercelicensing.moc.gov.kh/", by: "Ministry of Commerce · E-Commerce Licensing" },
    { id: "gdpp", name: "GDPP", use: "Bidder registration", logo: "mef", url: "https://bidder.gdpp.gov.kh/", by: "General Department of Public Procurement · Ministry of Economy and Finance" },
    { id: "domain", name: ".KH domain", use: "Website name", logo: "dgc", url: "https://www.domain.gov.kh/", by: "Digital Government Committee · .KH Domain Name System" },
    { id: "land", name: "Land information", use: "Cadastral service", logo: "mlmupc", url: "https://mlmupc.gov.kh/electronic-cadastral-services/", by: "Ministry of Land Management, Urban Planning and Construction · Online Cadastral Information Service" },
    { id: "rpr", name: "Real estate", use: "Real estate licence", logo: "rpr", url: "https://realestate-service-business.rpr.gov.kh/", by: "Real Estate Business and Pawnshop Regulator · business and development" },
    { id: "mptc", name: "Post and Telecom", use: "Digital public service", logo: "mptc", url: "https://service.mptc.gov.kh/", by: "Ministry of Post and Telecommunications" },
    { id: "trc", name: "Telecom Regulator", use: "Telecom licence", logo: "trc", url: "https://service.trc.gov.kh/", by: "Telecommunication Regulator of Cambodia · E-Registration" },
    { id: "info", name: "Information", use: "Media licences", logo: "info", url: "https://services.info.gov.kh/", by: "Ministry of Information" },
    { id: "press", name: "Media pass", use: "Press registration", logo: "info", url: "https://media.inb.gov.kh/", by: "Ministry of Information · General Department of Information and Broadcasting" },
    { id: "mcfa", name: "Culture", use: "Culture and arts licences", logo: "mcfa", url: "https://services.mcfa.gov.kh/", by: "Ministry of Culture and Fine Arts" },
    { id: "mot", name: "Tourism", use: "Tourism licence", logo: "mot", url: "https://registration.tourism.gov.kh/", by: "Ministry of Tourism · Online Tourism License Registration" },
  ] },
  { title: "CSR", systems: [
    { id: "misti", name: "MISTI", use: "Factory licence", logo: "misti", url: "https://services.misti.gov.kh/", by: "Ministry of Industry, Science, Technology & Innovation" },
    { id: "moe", name: "Environment", use: "Environmental permits", logo: "moe", url: "https://services.moe.gov.kh/auth/login", by: "Ministry of Environment" },
    FIRE,
  ], more: [
    { id: "moh", name: "Health", use: "Health licences", logo: "moh", url: "https://services.moh.gov.kh/", by: "Ministry of Health · Digital Public Service" },
  ] },
  { title: "Shipping", systems: [
    { id: "qip", name: "CDC QIP", use: "Investment project", logo: "cdc", url: "https://ipm.cdc.gov.kh/landing/en", by: "Council for the Development of Cambodia · Investment Project Management (cdcIPM), Qualified Investment Project" },
    { id: "gdce", name: "Customs", use: "Status and tariff", logo: "gdce", url: "https://customs.gov.kh/en", by: "General Department of Customs and Excise" },
    { id: "asycuda", name: "ASYCUDA World", use: "Customs declaration", logo: "gdce", url: "https://customs.gov.kh/en/customs-procedures/3473-customs-automation?ref=392", by: "General Department of Customs and Excise. No public web login published: the link opens the official ASYCUDA page." },
    { id: "asyhub", name: "ASYHUB", use: "Data before arrival", logo: "asyhub", url: "https://asyhub.customs.gov.kh/", by: "General Department of Customs and Excise · UNCTAD ASYCUDA" },
    { id: "nsw", name: "Single Window", use: "Import/export permits", logo: "nsw", url: "https://apps.nsw.gov.kh/login", by: "Cambodia National Single Window" },
    { id: "ccf", name: "CamControl (CCF)", use: "Consumer protection", logo: "ccf", url: "https://ccfdg.moc.gov.kh/en/", by: "Ministry of Commerce · Consumer Protection and Competition (formerly CamControl)" },
    { id: "co", name: "CO Automation", use: "Certificate of origin", logo: "moc", url: "https://co.moc.gov.kh/", by: "Ministry of Commerce" },
    { id: "mpwt", name: "MPWT", use: "Transport services", logo: "mpwt", url: "https://services.mpwt.gov.kh/", by: "Ministry of Public Works and Transport" },
    { id: "pas", name: "Sihanoukville Port", use: "Port services", logo: "pas", url: "https://www.pas.gov.kh/", by: "Sihanoukville Autonomous Port" },
  ], more: [
    { id: "maff", name: "Agriculture", use: "Certificates and permits", logo: "maff", url: "https://services.maff.gov.kh/", by: "Ministry of Agriculture, Forestry and Fisheries" },
  ] },
];
// flat list for the sub-menu state (the page itself draws EGOV_COLUMNS)
export const EGOV_CARDS = EGOV_COLUMNS.flatMap((c) => [...c.systems, ...(c.more || [])]).map((s) => ({ title: s.name, url: s.url, image: `${process.env.PUBLIC_URL}/egov/logos/${s.logo}.webp` }));
