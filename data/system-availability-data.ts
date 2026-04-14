// System Availability Data for LLA Customer Operations
// Sanjeev Babbar - Amdocs

export interface Site {
  id: string;
  name: string;
  version: string;
  overallAvailability: number;
  status: 'up' | 'degraded' | 'down';
}

export interface InfraComponent {
  id: string;
  name: string;
  category: string;
  status: 'up' | 'degraded' | 'down';
  uptime: number;
  lastIncident: string | null;
  weeklyData: WeeklyAvailability[];
}

export interface AppService {
  id: string;
  name: string;
  status: 'up' | 'degraded' | 'down';
  uptime: number;
  responseTime: number; // in ms
  lastIncident: string | null;
  weeklyData: WeeklyAvailability[];
}

export interface SiteData {
  site: Site;
  infrastructure: InfraComponent[];
  applications: AppService[];
}

// Sites Configuration (availability will be calculated dynamically)
export const SITES: Site[] = [
  { id: 'dc', name: 'DC', version: '3.7', overallAvailability: 100.00, status: 'up' },
  { id: 'jam', name: 'JAM', version: '5.0', overallAvailability: 100.00, status: 'up' },
  { id: 'bar', name: 'BAR', version: '3.5', overallAvailability: 100.00, status: 'up' },
];

// Infrastructure Categories
export const INFRA_CATEGORIES = {
  database: { name: 'Database', color: '#3B82F6' },
  feNode: { name: 'FE Node', color: '#10B981' },
  beNode: { name: 'BE Node', color: '#F59E0B' },
  ratingCharging: { name: 'Rating/Charging', color: '#8B5CF6' },
  sgu: { name: 'SGU', color: '#EC4899' },
  dtr: { name: 'DTR', color: '#F97316' },
  ussdGateway: { name: 'USSD/Gateway', color: '#06B6D4' },
  ure: { name: 'URE (SLU/DSLU/ECI)', color: '#A855F7' },
  ccsIvr: { name: 'CCS/CMS/ASU (IVR)', color: '#EF4444' },
};

// Generate random but realistic data
const generateLastIncident = (): string | null => {
  return null; // Default to no incidents
};

// Default uptime is 100%
const generateUptime = (): number => {
  return 100.00;
};

// Time periods for availability data
export type TimePeriod = '4-weeks' | 'monthly' | 'quarterly';

export const TIME_PERIODS: { id: TimePeriod; label: string }[] = [
  { id: '4-weeks', label: '4 Weeks' },
  { id: 'monthly', label: 'Monthly' },
  { id: 'quarterly', label: 'Quarterly' },
];

// Weekly data for the last 4 weeks
export interface WeeklyAvailability {
  week: string;
  weekLabel: string;
  startDate: string;
  endDate: string;
  uptime: number;
}

// Generate last 4 weeks labels (Sunday to Saturday)
const getLastFourWeeks = (): { week: string; weekLabel: string; startDate: string; endDate: string }[] => {
  const weeks = [];
  const today = new Date();
  
  // Find the most recent Saturday (end of the current/last complete week)
  const dayOfWeek = today.getDay(); // 0 = Sunday, 1 = Monday, ..., 6 = Saturday
  
  // Calculate days to subtract to get to the most recent Saturday
  // If today is Sunday (0), last Saturday was 1 day ago
  // If today is Monday (1), last Saturday was 2 days ago
  // If today is Saturday (6), it's today (0 days ago) - but use previous Saturday for complete week
  let daysToLastSaturday = (dayOfWeek + 1) % 7; // Days since last Saturday
  if (daysToLastSaturday === 0) {
    daysToLastSaturday = 7; // If today is Saturday, go back to previous Saturday for complete week
  }
  
  const lastSaturday = new Date(today);
  lastSaturday.setDate(today.getDate() - daysToLastSaturday);
  
  // Generate 4 weeks going back from the last complete week
  for (let i = 3; i >= 0; i--) {
    const endDate = new Date(lastSaturday);
    endDate.setDate(lastSaturday.getDate() - (i * 7));
    
    const startDate = new Date(endDate);
    startDate.setDate(endDate.getDate() - 6); // Sunday is 6 days before Saturday
    
    const weekNum = 4 - i;
    weeks.push({
      week: `week-${weekNum}`,
      weekLabel: `Week ${weekNum}`,
      startDate: startDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      endDate: endDate.toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
    });
  }
  return weeks;
};

export const LAST_FOUR_WEEKS = getLastFourWeeks();

// Generate weekly availability data for a component (default 100%)
export const generateWeeklyData = (): WeeklyAvailability[] => {
  return LAST_FOUR_WEEKS.map(week => ({
    ...week,
    uptime: 100.00,
  }));
};

// Site-specific data generator (all defaults to 100%)
const generateSiteData = (site: Site): SiteData => {
  // Base infrastructure components for all sites
  let infrastructure: InfraComponent[] = [
    // Database
    { id: `${site.id}-sdp`, name: 'SDP', category: 'database', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-cust`, name: 'CUST', category: 'database', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-ctlg`, name: 'CTLG', category: 'database', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-blus`, name: 'BLUS', category: 'database', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    // FE Node
    { id: `${site.id}-sapi`, name: 'SAPI', category: 'feNode', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-rht`, name: 'RHT', category: 'feNode', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    // BE Node
    { id: `${site.id}-billing`, name: 'Billing', category: 'beNode', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    // Rating/Charging (URE's and Notif only)
    { id: `${site.id}-ures`, name: "URE's", category: 'ratingCharging', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-notif`, name: 'Notif', category: 'ratingCharging', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
  ];

  // Remove RHT from JAM and BAR infrastructure (not applicable for Jamaica/Barbados)
  if (site.id === 'jam' || site.id === 'bar') {
    infrastructure = infrastructure.filter(item => item.name !== 'RHT');
  }

  // BAR-specific: Replace CUST with HIST in Database category
  if (site.id === 'bar') {
    infrastructure = infrastructure.map(item => {
      if (item.name === 'CUST') {
        return { ...item, id: `${site.id}-hist`, name: 'HIST' };
      }
      return item;
    });
  }

  // Additional infrastructure components for DC (3.7) site only
  if (site.id === 'dc') {
    infrastructure = [
      ...infrastructure,
      // Additional Databases for DC
      { id: `${site.id}-upm-db`, name: 'UPM DB', category: 'database', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-roaming-db`, name: 'Roaming DB', category: 'database', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      // SGU
      { id: `${site.id}-sgu-1a`, name: 'SGU 1a', category: 'sgu', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sgu-1b`, name: 'SGU 1b', category: 'sgu', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sgu-sig1a`, name: 'SGU SIG 1a', category: 'sgu', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sgu-sig1b`, name: 'SGU SIG 1b', category: 'sgu', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      // DTR
      { id: `${site.id}-dtr-1`, name: 'DTR 1', category: 'dtr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-dtr-2`, name: 'DTR 2', category: 'dtr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sysrv-1`, name: 'SYSRV 1', category: 'dtr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sysrv-2`, name: 'SYSRV 2', category: 'dtr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      // USSD/Gateway
      { id: `${site.id}-ussd-cb1`, name: 'USSD CB1', category: 'ussdGateway', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ussd-cb2`, name: 'USSD CB2', category: 'ussdGateway', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ussd-gw1`, name: 'USSD GW1', category: 'ussdGateway', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ussd-gw2`, name: 'USSD GW2', category: 'ussdGateway', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-notif-gw1`, name: 'Notif GW1', category: 'ussdGateway', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-notif-gw2`, name: 'Notif GW2', category: 'ussdGateway', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      // URE (SLU/DSLU/ECI)
      { id: `${site.id}-slu`, name: 'SLU (1-12)', category: 'ure', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-dslu`, name: 'DSLU (1-4)', category: 'ure', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-eci`, name: 'ECI (1-2)', category: 'ure', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-dslu-ro`, name: 'DSLU Roaming', category: 'ure', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      // CCS/CMS/ASU (IVR)
      { id: `${site.id}-ccs-1a`, name: 'CCS 1a', category: 'ccsIvr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ccs-1b`, name: 'CCS 1b', category: 'ccsIvr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ccs-sig1a`, name: 'CCS SIG 1a', category: 'ccsIvr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ccs-sig1b`, name: 'CCS SIG 1b', category: 'ccsIvr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-cms`, name: 'CMS (1-6)', category: 'ccsIvr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-asu-ivr`, name: 'ASU (1-3)', category: 'ccsIvr', status: 'up', uptime: generateUptime(), lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    ];
  }

  // Base applications for all sites
  let applications: AppService[] = [
    { id: `${site.id}-csm`, name: 'CSM', status: 'up', uptime: generateUptime(), responseTime: 100, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-voucher-gui`, name: 'Voucher GUI', status: 'up', uptime: generateUptime(), responseTime: 80, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-pcat`, name: 'PCAT', status: 'up', uptime: generateUptime(), responseTime: 50, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-recharges`, name: 'Recharges', status: 'up', uptime: generateUptime(), responseTime: 120, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-payments`, name: 'Payments', status: 'up', uptime: generateUptime(), responseTime: 150, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-resumption`, name: 'Resumption', status: 'up', uptime: generateUptime(), responseTime: 90, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-ordering`, name: 'Ordering', status: 'up', uptime: generateUptime(), responseTime: 160, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-dui`, name: 'DUI', status: 'up', uptime: generateUptime(), responseTime: 100, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    // Voice, SMS, Data moved from Infrastructure to Applications/Service
    { id: `${site.id}-voice`, name: 'Voice', status: 'up', uptime: generateUptime(), responseTime: 70, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-sms`, name: 'SMS', status: 'up', uptime: generateUptime(), responseTime: 60, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    { id: `${site.id}-data`, name: 'Data', status: 'up', uptime: generateUptime(), responseTime: 80, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
  ];

  // Additional applications for DC (3.7) site only
  if (site.id === 'dc') {
    // Remove Ordering from DC site
    applications = applications.filter(app => app.name !== 'Ordering');
    applications = [
      ...applications,
      { id: `${site.id}-asu-ivr-app`, name: 'ASU/IVR', status: 'up', uptime: generateUptime(), responseTime: 90, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-ussd-app`, name: 'USSD', status: 'up', uptime: generateUptime(), responseTime: 85, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-security-server`, name: 'Security Server', status: 'up', uptime: generateUptime(), responseTime: 70, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sapi-csm`, name: 'SAPI CSM', status: 'up', uptime: generateUptime(), responseTime: 95, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-sapi-extapp`, name: 'SAPI (ExtApp)', status: 'up', uptime: generateUptime(), responseTime: 100, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
      { id: `${site.id}-rht-app`, name: 'RHT', status: 'up', uptime: generateUptime(), responseTime: 75, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    ];
  }

  // JAM and BAR specific applications (Jamaica & Barbados - same config)
  if (site.id === 'jam' || site.id === 'bar') {
    // Remove applications not applicable: Ordering, CSM, DUI, Data, Resumption, PCAT, Payments
    const excludedApps = ['Ordering', 'CSM', 'DUI', 'Data', 'Resumption', 'PCAT', 'Payments'];
    applications = applications.filter(app => !excludedApps.includes(app.name));
    // Add Limeware application
    applications = [
      ...applications,
      { id: `${site.id}-limeware`, name: 'Limeware', status: 'up', uptime: generateUptime(), responseTime: 85, lastIncident: generateLastIncident(), weeklyData: generateWeeklyData() },
    ];
  }

  return { site, infrastructure, applications };
};

// Export all site data
export const SITE_DATA: Record<string, SiteData> = {
  dc: generateSiteData(SITES[0]),
  jam: generateSiteData(SITES[1]),
  bar: generateSiteData(SITES[2]),
};

// Calculate overall system availability (weighted average across sites)
export const calculateOverallAvailability = (): number => {
  const total = SITES.reduce((sum, site) => sum + site.overallAvailability, 0);
  return Math.round((total / SITES.length) * 100) / 100;
};

