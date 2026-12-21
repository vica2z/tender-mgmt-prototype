// FSMPC scan profile: sectors, countries and keywords each portal scan uses (FSMPC answer, Tender Data Fields spec Q4).
export type ScanGroup = { sectors: string; countries: string[]; keywords: string[] };

const CORE = ["FSM", "Palau", "RMI", "Kiribati", "Naoero (Nauru)", "CNMI", "Guam"];
const STATES = ["Kosrae", "Pohnpei", "Chuuk", "Yap"];

export const SCAN_PROFILE: ScanGroup[] = [
  { sectors: "Energy, Renewable Energy, Electrification, Grid extension", countries: [...CORE, ...STATES],
    keywords: ["Solar", "PV", "Photovoltaic", "Hydro", "Wind", "Biomass", "Biogas", "BESS", "Battery", "Energy storage", "Minigrid", "Microgrid", "Off-grid", "SASS", "Stand-alone solar system", "SHS", "Solar home system", "Lighting", "Access", "Generators", "Gensets"] },
  { sectors: "Power Generation, Transmission & Distribution, Utilities", countries: [...CORE, ...STATES, "Micronesia", "North Pacific"],
    keywords: ["Substation", "Transformer", "Switchgear", "Distribution line", "Undergrounding", "Grid integration", "SCADA", "EMS", "Smart meter", "Net metering", "Diesel hybrid", "Power plant", "Interconnection"] },
  { sectors: "Clean Energy, Decarbonization, Climate Resilience & Adaptation", countries: [...CORE, "Pacific Islands (PICs)", "SIDS", "Oceania"],
    keywords: ["Energy transition", "Low carbon", "Resilience", "Cyclone-rated", "Backup power", "Islanding", "Energy security", "Sustainability", "Carbon reduction", "Climate finance"] },
  { sectors: "Water & Energy, Infrastructure, Public Facilities", countries: [...CORE, ...STATES],
    keywords: ["Solar pumping", "Water treatment", "Cold storage", "Street lighting", "Hospital power", "School electrification", "Airport solar", "Port electrification"] },
  { sectors: "Commercial Procurement, EPC & Project Delivery", countries: [...CORE, "Micronesia", "North Pacific", "Pacific Islands"],
    keywords: ["EPC", "Turnkey", "Design and build", "IPP", "PPA", "O&M", "Supply and installation", "Feasibility study", "Technical assistance", "Owner’s Engineer", "Capacity building", "Tender", "RFP", "EOI"] },
  { sectors: "Energy Efficiency & E-Mobility", countries: [...CORE, ...STATES],
    keywords: ["Energy audit", "LED retrofit", "HVAC efficiency", "Power factor correction", "EV charging", "E-mobility", "Electric transport", "Load management"] },
];

export const PROFILE_KEYWORDS = SCAN_PROFILE.reduce((n, g) => n + g.keywords.length, 0);
