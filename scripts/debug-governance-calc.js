// Debug script to find governance KPI calculation discrepancy
// Identifies why sidebar shows 79% while page shows 93%

const data = require('../data/governance-deliveries.json');

const now = new Date('2026-02-24T00:00:00.000Z');
const thirtyDaysAgo = new Date(now);
thirtyDaysAgo.setDate(now.getDate() - 30);

console.log('='.repeat(60));
console.log('GOVERNANCE KPI CALCULATION DEBUG');
console.log('='.repeat(60));
console.log('\nDate Range (Last 30 days):');
console.log('  From:', thirtyDaysAgo.toISOString().split('T')[0]);
console.log('  To:  ', now.toISOString().split('T')[0]);

console.log('\n' + '='.repeat(60));
console.log('METHOD 1: Using scheduledDate (CORRECT METHOD)');
console.log('='.repeat(60));

const deliveriesByScheduled = data.filter(d => {
  const scheduled = new Date(d.scheduledDate);
  return scheduled >= thirtyDaysAgo && scheduled <= now;
});

console.log('Total scheduled in last 30 days:', deliveriesByScheduled.length);
deliveriesByScheduled.forEach(d => {
  console.log('  ', d.scheduledDate.split('T')[0], '-', d.reportName.padEnd(35), '- Status:', d.status);
});

const deliveredByScheduled = deliveriesByScheduled.filter(d => d.status === 'delivered').length;
const kpiByScheduled = deliveriesByScheduled.length > 0 
  ? Math.round((deliveredByScheduled / deliveriesByScheduled.length) * 100) 
  : 100;

console.log('\nDelivered:', deliveredByScheduled);
console.log('Pending:', deliveriesByScheduled.filter(d => d.status === 'pending').length);
console.log('KPI Calculation:', deliveredByScheduled, '/', deliveriesByScheduled.length, '× 100 =', kpiByScheduled + '%');

console.log('\n' + '='.repeat(60));
console.log('METHOD 2: Using actualDeliveryDate (WRONG METHOD?)');
console.log('='.repeat(60));

const deliveriesByActual = data.filter(d => {
  if (!d.actualDeliveryDate) return false;
  const actual = new Date(d.actualDeliveryDate);
  return actual >= thirtyDaysAgo && actual <= now;
});

console.log('Total with actualDeliveryDate in last 30 days:', deliveriesByActual.length);
deliveriesByActual.forEach(d => {
  console.log('  ', d.actualDeliveryDate.split('T')[0], '-', d.reportName.padEnd(35), '- Status:', d.status);
});

const deliveredByActual = deliveriesByActual.filter(d => d.status === 'delivered').length;
const kpiByActual = deliveriesByActual.length > 0 
  ? Math.round((deliveredByActual / deliveriesByActual.length) * 100) 
  : 100;

console.log('\nDelivered:', deliveredByActual);
console.log('KPI Calculation:', deliveredByActual, '/', deliveriesByActual.length, '× 100 =', kpiByActual + '%');

console.log('\n' + '='.repeat(60));
console.log('FINDING THE 79% SOURCE');
console.log('='.repeat(60));

// Try different combinations to find 79%
const allDelivered = data.filter(d => d.status === 'delivered').length;
console.log('Total delivered ever:', allDelivered);

for (let total = 10; total <= 30; total++) {
  const pct = Math.round((allDelivered / total) * 100);
  if (pct === 79 || pct === 80) {
    console.log('  MATCH:', allDelivered, '/', total, '=', pct + '%');
  }
}

// Check if it's counting within the 30-day range
const thirtyDayDelivered = deliveriesByScheduled.filter(d => d.status === 'delivered').length;
for (let numerator = 10; numerator <= 15; numerator++) {
  const pct = Math.round((numerator / deliveriesByScheduled.length) * 100);
  if (pct === 79 || pct === 80) {
    console.log('  MATCH (30-day range):', numerator, '/', deliveriesByScheduled.length, '=', pct + '%');
  }
}

console.log('\n' + '='.repeat(60));
console.log('CONCLUSION');
console.log('='.repeat(60));
console.log('Correct KPI (page): 93% (13 delivered / 14 total scheduled in last 30 days)');
console.log('Sidebar showing: 79% (11 delivered / 14 total)');
console.log('Missing: 2 delivered reports are not being counted by sidebar');
console.log('='.repeat(60));
