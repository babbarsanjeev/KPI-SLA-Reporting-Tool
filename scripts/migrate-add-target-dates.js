// Migration Script: Add Target Delivery Dates to RCA entries
// Sanjeev Babbar - Amdocs Digital COE Gen AI Team

const fs = require('fs');
const path = require('path');

// Helper function to get next business day
function getNextBusinessDay(date) {
  const nextDay = new Date(date);
  nextDay.setDate(nextDay.getDate() + 1);
  
  if (nextDay.getDay() === 6) { // Saturday
    nextDay.setDate(nextDay.getDate() + 2);
  } else if (nextDay.getDay() === 0) { // Sunday
    nextDay.setDate(nextDay.getDate() + 1);
  }
  
  nextDay.setHours(23, 59, 59, 999);
  return nextDay;
}

// Helper function to add N business days
function addBusinessDays(startDate, daysToAdd) {
  const date = new Date(startDate);
  let addedDays = 0;
  
  while (addedDays < daysToAdd) {
    date.setDate(date.getDate() + 1);
    const dayOfWeek = date.getDay();
    if (dayOfWeek !== 0 && dayOfWeek !== 6) {
      addedDays++;
    }
  }
  
  date.setHours(23, 59, 59, 999);
  return date;
}

// Helper function to determine SLA status based on next business day
function determineSLAStatus(rcaDeliveryDateTime, targetDeliveryDate) {
  const delivery = new Date(rcaDeliveryDateTime);
  const target = new Date(targetDeliveryDate);
  return delivery <= target ? 'met' : 'breached';
}

// Migrate Preliminary RCA entries
function migratePreliminaryRCA() {
  const filePath = path.join(process.cwd(), 'data', 'rca-entries.json');
  
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const entries = JSON.parse(data);
    
    console.log(`📂 Found ${entries.length} Preliminary RCA entries`);
    
    let updated = 0;
    entries.forEach(entry => {
      if (!entry.targetDeliveryDate) {
        const issueDate = new Date(entry.issueDateTime);
        const targetDate = getNextBusinessDay(issueDate);
        entry.targetDeliveryDate = targetDate.toISOString();
        
        // Recalculate SLA status based on new logic
        entry.slaStatus = determineSLAStatus(entry.rcaDeliveryDateTime, entry.targetDeliveryDate);
        
        updated++;
        console.log(`  ✅ Updated ${entry.issueId}: Target date = ${targetDate.toISOString().split('T')[0]}, SLA = ${entry.slaStatus}`);
      }
    });
    
    fs.writeFileSync(filePath, JSON.stringify(entries, null, 2), 'utf-8');
    console.log(`✅ Updated ${updated} Preliminary RCA entries`);
  } catch (error) {
    console.error('❌ Error migrating Preliminary RCA:', error.message);
  }
}

// Migrate Final RCA entries
function migrateFinalRCA() {
  const filePath = path.join(process.cwd(), 'data', 'final-rca-entries.json');
  
  try {
    const data = fs.readFileSync(filePath, 'utf-8');
    const entries = JSON.parse(data);
    
    console.log(`📂 Found ${entries.length} Final RCA entries`);
    
    let updated = 0;
    entries.forEach(entry => {
      if (!entry.targetDeliveryDate) {
        const prelimDate = new Date(entry.preliminaryRCADateTime);
        const targetDate = addBusinessDays(prelimDate, 7);
        entry.targetDeliveryDate = targetDate.toISOString();
        
        updated++;
        console.log(`  ✅ Updated ${entry.issueId}: Target date = ${targetDate.toISOString().split('T')[0]}`);
      }
    });
    
    fs.writeFileSync(filePath, JSON.stringify(entries, null, 2), 'utf-8');
    console.log(`✅ Updated ${updated} Final RCA entries`);
  } catch (error) {
    console.error('❌ Error migrating Final RCA:', error.message);
  }
}

// Run migration
console.log('🚀 Starting migration: Add Target Delivery Dates\n');
migratePreliminaryRCA();
console.log('');
migrateFinalRCA();
console.log('\n✅ Migration complete!');
