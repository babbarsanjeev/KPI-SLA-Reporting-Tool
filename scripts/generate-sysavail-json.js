// Generate System Availability JSON with all weeks from Jan 4, 2026 to current
// All components default to 100% availability (0 downtime)

const fs = require('fs');
const path = require('path');

// Week definitions: Jan 4 - Feb 21, 2026 (7 weeks)
const WEEKS = [
  { weekNumber: 1, weekLabel: 'Week 1', startDate: '2026-01-04', endDate: '2026-01-10', month: '2026-01' },
  { weekNumber: 2, weekLabel: 'Week 2', startDate: '2026-01-11', endDate: '2026-01-17', month: '2026-01' },
  { weekNumber: 3, weekLabel: 'Week 3', startDate: '2026-01-18', endDate: '2026-01-24', month: '2026-01' },
  { weekNumber: 4, weekLabel: 'Week 4', startDate: '2026-01-25', endDate: '2026-01-31', month: '2026-01' },
  { weekNumber: 5, weekLabel: 'Week 5', startDate: '2026-02-01', endDate: '2026-02-07', month: '2026-02' },
  { weekNumber: 6, weekLabel: 'Week 6', startDate: '2026-02-08', endDate: '2026-02-14', month: '2026-02' },
  { weekNumber: 7, weekLabel: 'Week 7', startDate: '2026-02-15', endDate: '2026-02-21', month: '2026-02' },
];

// DC Site Components (35 infrastructure + 16 applications = 51)
const DC_INFRASTRUCTURE = [
  { id: 'sdp', name: 'SDP', category: 'database' },
  { id: 'cust', name: 'CUST', category: 'database' },
  { id: 'ctlg', name: 'CTLG', category: 'database' },
  { id: 'blus', name: 'BLUS', category: 'database' },
  { id: 'upm-db', name: 'UPM DB', category: 'database' },
  { id: 'roaming-db', name: 'Roaming DB', category: 'database' },
  { id: 'sapi', name: 'SAPI', category: 'feNode' },
  { id: 'rht', name: 'RHT', category: 'feNode' },
  { id: 'billing', name: 'Billing', category: 'beNode' },
  { id: 'ures', name: 'UREs', category: 'ratingCharging' },
  { id: 'notif', name: 'Notif', category: 'ratingCharging' },
  { id: 'sgu-1a', name: 'SGU 1a', category: 'sgu' },
  { id: 'sgu-1b', name: 'SGU 1b', category: 'sgu' },
  { id: 'sgu-sig1a', name: 'SGU SIG 1a', category: 'sgu' },
  { id: 'sgu-sig1b', name: 'SGU SIG 1b', category: 'sgu' },
  { id: 'dtr-1', name: 'DTR 1', category: 'dtr' },
  { id: 'dtr-2', name: 'DTR 2', category: 'dtr' },
  { id: 'sysrv-1', name: 'SYSRV 1', category: 'dtr' },
  { id: 'sysrv-2', name: 'SYSRV 2', category: 'dtr' },
  { id: 'ussd-cb1', name: 'USSD CB1', category: 'ussdGateway' },
  { id: 'ussd-cb2', name: 'USSD CB2', category: 'ussdGateway' },
  { id: 'ussd-gw1', name: 'USSD GW1', category: 'ussdGateway' },
  { id: 'ussd-gw2', name: 'USSD GW2', category: 'ussdGateway' },
  { id: 'notif-gw1', name: 'Notif GW1', category: 'ussdGateway' },
  { id: 'notif-gw2', name: 'Notif GW2', category: 'ussdGateway' },
  { id: 'slu', name: 'SLU (1-12)', category: 'ure' },
  { id: 'dslu', name: 'DSLU (1-4)', category: 'ure' },
  { id: 'eci', name: 'ECI (1-2)', category: 'ure' },
  { id: 'dslu-ro', name: 'DSLU Roaming', category: 'ure' },
  { id: 'ccs-1a', name: 'CCS 1a', category: 'ccsIvr' },
  { id: 'ccs-1b', name: 'CCS 1b', category: 'ccsIvr' },
  { id: 'ccs-sig1a', name: 'CCS SIG 1a', category: 'ccsIvr' },
  { id: 'ccs-sig1b', name: 'CCS SIG 1b', category: 'ccsIvr' },
  { id: 'cms', name: 'CMS (1-6)', category: 'ccsIvr' },
  { id: 'asu-ivr', name: 'ASU (1-3)', category: 'ccsIvr' },
];

const DC_APPLICATIONS = [
  { id: 'csm', name: 'CSM' },
  { id: 'voucher-gui', name: 'Voucher GUI' },
  { id: 'pcat', name: 'PCAT' },
  { id: 'recharges', name: 'Recharges' },
  { id: 'payments', name: 'Payments' },
  { id: 'resumption', name: 'Resumption' },
  { id: 'dui', name: 'DUI' },
  { id: 'voice', name: 'Voice' },
  { id: 'sms', name: 'SMS' },
  { id: 'data', name: 'Data' },
  { id: 'asu-ivr-app', name: 'ASU/IVR' },
  { id: 'ussd-app', name: 'USSD' },
  { id: 'security-server', name: 'Security Server' },
  { id: 'sapi-csm', name: 'SAPI CSM' },
  { id: 'sapi-extapp', name: 'SAPI (ExtApp)' },
  { id: 'rht-app', name: 'RHT' },
];

// JAM Site Components (8 infrastructure + 5 applications = 13)
const JAM_INFRASTRUCTURE = [
  { id: 'sdp', name: 'SDP', category: 'database' },
  { id: 'cust', name: 'CUST', category: 'database' },
  { id: 'ctlg', name: 'CTLG', category: 'database' },
  { id: 'blus', name: 'BLUS', category: 'database' },
  { id: 'sapi', name: 'SAPI', category: 'feNode' },
  { id: 'billing', name: 'Billing', category: 'beNode' },
  { id: 'ures', name: 'UREs', category: 'ratingCharging' },
  { id: 'notif', name: 'Notif', category: 'ratingCharging' },
];

const JAM_APPLICATIONS = [
  { id: 'voucher-gui', name: 'Voucher GUI' },
  { id: 'recharges', name: 'Recharges' },
  { id: 'voice', name: 'Voice' },
  { id: 'sms', name: 'SMS' },
  { id: 'limeware', name: 'Limeware' },
];

// BAR Site Components (8 infrastructure + 5 applications = 13)
const BAR_INFRASTRUCTURE = [
  { id: 'sdp', name: 'SDP', category: 'database' },
  { id: 'hist', name: 'HIST', category: 'database' },
  { id: 'ctlg', name: 'CTLG', category: 'database' },
  { id: 'blus', name: 'BLUS', category: 'database' },
  { id: 'sapi', name: 'SAPI', category: 'feNode' },
  { id: 'billing', name: 'Billing', category: 'beNode' },
  { id: 'ures', name: 'UREs', category: 'ratingCharging' },
  { id: 'notif', name: 'Notif', category: 'ratingCharging' },
];

const BAR_APPLICATIONS = [
  { id: 'voucher-gui', name: 'Voucher GUI' },
  { id: 'recharges', name: 'Recharges' },
  { id: 'voice', name: 'Voice' },
  { id: 'sms', name: 'SMS' },
  { id: 'limeware', name: 'Limeware' },
];

// Calculate availability percentage
function calculateAvailability(downtimeMinutes, totalMinutes = 10080) {
  if (downtimeMinutes === 0) return 100;
  const uptimeMinutes = totalMinutes - downtimeMinutes;
  return Math.round((uptimeMinutes / totalMinutes) * 10000) / 100; // 2 decimal places
}

// Check if availability meets SLA target
function getSLAStatus(availabilityPct, target = 99.50) {
  return availabilityPct >= target ? 'MET' : 'BREACH';
}

// Generate default weekly data for a component
function generateWeeklyData() {
  const weeklyData = {};
  WEEKS.forEach(week => {
    weeklyData[week.startDate] = {
      weekNumber: week.weekNumber,
      weekLabel: week.weekLabel,
      weekStartDate: week.startDate,
      weekEndDate: week.endDate,
      reportMonth: week.month,
      downtimeMinutes: 0,
      totalMinutes: 10080,
      availabilityPct: 100.00,
      uptimeMinutes: 10080,
      slaTarget: 99.50,
      slaStatus: 'MET',
      incidentCount: 0,
      lastUpdated: new Date().toISOString()
    };
  });
  return weeklyData;
}

// Build the complete JSON structure
function buildSystemAvailabilityData() {
  const data = {
    metadata: {
      generatedAt: new Date().toISOString(),
      version: '1.0',
      weekRange: {
        start: '2026-01-04',
        end: '2026-02-21',
        totalWeeks: 7
      },
      description: 'System Availability Weekly Data - All sites default to 100% availability'
    },
    weeks: WEEKS,
    sites: {}
  };

  // DC Site
  data.sites.DC = {
    siteCode: 'DC',
    siteName: 'DC',
    siteVersion: '3.7',
    components: {}
  };

  DC_INFRASTRUCTURE.forEach(comp => {
    data.sites.DC.components[comp.id] = {
      componentId: comp.id,
      componentName: comp.name,
      componentCategory: comp.category,
      componentType: 'INFRASTRUCTURE',
      weeklyData: generateWeeklyData()
    };
  });

  DC_APPLICATIONS.forEach(comp => {
    data.sites.DC.components[comp.id] = {
      componentId: comp.id,
      componentName: comp.name,
      componentCategory: null,
      componentType: 'APPLICATION',
      weeklyData: generateWeeklyData()
    };
  });

  // JAM Site
  data.sites.JAM = {
    siteCode: 'JAM',
    siteName: 'JAM',
    siteVersion: '5.0',
    components: {}
  };

  JAM_INFRASTRUCTURE.forEach(comp => {
    data.sites.JAM.components[comp.id] = {
      componentId: comp.id,
      componentName: comp.name,
      componentCategory: comp.category,
      componentType: 'INFRASTRUCTURE',
      weeklyData: generateWeeklyData()
    };
  });

  JAM_APPLICATIONS.forEach(comp => {
    data.sites.JAM.components[comp.id] = {
      componentId: comp.id,
      componentName: comp.name,
      componentCategory: null,
      componentType: 'APPLICATION',
      weeklyData: generateWeeklyData()
    };
  });

  // BAR Site
  data.sites.BAR = {
    siteCode: 'BAR',
    siteName: 'BAR',
    siteVersion: '3.5',
    components: {}
  };

  BAR_INFRASTRUCTURE.forEach(comp => {
    data.sites.BAR.components[comp.id] = {
      componentId: comp.id,
      componentName: comp.name,
      componentCategory: comp.category,
      componentType: 'INFRASTRUCTURE',
      weeklyData: generateWeeklyData()
    };
  });

  BAR_APPLICATIONS.forEach(comp => {
    data.sites.BAR.components[comp.id] = {
      componentId: comp.id,
      componentName: comp.name,
      componentCategory: null,
      componentType: 'APPLICATION',
      weeklyData: generateWeeklyData()
    };
  });

  return data;
}

// Generate and save
const data = buildSystemAvailabilityData();
const outputPath = path.join(__dirname, '..', 'data', 'system-availability-weekly.json');

fs.writeFileSync(outputPath, JSON.stringify(data, null, 2), 'utf8');

console.log('✅ System Availability JSON generated successfully!');
console.log(`📁 File: ${outputPath}`);
console.log(`📊 Total Sites: 3 (DC, JAM, BAR)`);
console.log(`📊 Total Components: ${Object.keys(data.sites.DC.components).length + Object.keys(data.sites.JAM.components).length + Object.keys(data.sites.BAR.components).length}`);
console.log(`📊 Total Weeks: ${WEEKS.length}`);
console.log(`📊 Default Availability: 100% (0 downtime)`);
console.log(`📊 SLA Target: 99.50%`);
