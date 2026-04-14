// Final RCA Storage - Hybrid JSON + DB Storage
// Sanjeev Babbar - Amdocs
// Strategy: JSON file is primary (fast), DB is backup/fallback

import { promises as fs } from 'fs';
import path from 'path';
import { 
  FinalRCAEntry, 
  FinalRCASummary,
  createFinalRCAFromPreliminary, 
  markFinalRCADelivered,
  calculateFinalRCASummary 
} from './types';
import { 
  fetchAllFromDB, 
  insertToDB, 
  updateInDB, 
  deleteFromDB,
  syncToDB,
  checkTableExists 
} from './db-queries';

const DATA_FILE = path.join(process.cwd(), 'data', 'final-rca-entries.json');

// ============== JSON FILE OPERATIONS ==============

async function ensureDataDir() {
  const dataDir = path.dirname(DATA_FILE);
  try {
    await fs.access(dataDir);
  } catch {
    await fs.mkdir(dataDir, { recursive: true });
  }
}

async function jsonFileExists(): Promise<boolean> {
  try {
    await fs.access(DATA_FILE);
    const content = await fs.readFile(DATA_FILE, 'utf-8');
    const data = JSON.parse(content);
    return Array.isArray(data) && data.length > 0;
  } catch {
    return false;
  }
}

async function loadFromJSON(): Promise<FinalRCAEntry[]> {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function saveToJSON(entries: FinalRCAEntry[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(DATA_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}

// ============== HYBRID LOAD (JSON Primary, DB Fallback) ==============

export async function loadFinalRCAEntries(): Promise<FinalRCAEntry[]> {
  const hasJsonData = await jsonFileExists();
  
  if (hasJsonData) {
    console.log('📂 Loading Final RCA entries from JSON file');
    return loadFromJSON();
  }
  
  // Avoid repeatedly hitting a missing/inaccessible table; check existence first.
  const tableExists = await checkTableExists();
  if (!tableExists) {
    return [];
  }

  console.log('📡 JSON empty/missing - fetching from DB...');
  try {
    const dbEntries = await fetchAllFromDB();
    
    if (dbEntries.length > 0) {
      console.log(`💾 Caching ${dbEntries.length} Final RCA entries from DB to JSON`);
      await saveToJSON(dbEntries);
      return dbEntries;
    }
  } catch (error) {
    console.error('DB fetch failed, returning empty:', error);
  }
  
  return [];
}

// ============== SAVE OPERATIONS ==============

export async function saveFinalRCAEntries(entries: FinalRCAEntry[]): Promise<void> {
  await saveToJSON(entries);
}

// Create Final RCA from Preliminary RCA
export async function createFinalRCAEntry(
  preliminaryRCA: {
    id: string;
    issueId: string;
    summary: string;
    severity: 'S1' | 'S2';
    businessUnit: 'DC' | 'JAM' | 'CAY' | 'BAR' | 'ANU';
    issueDateTime: string;
    rcaDeliveryDateTime: string;
  }
): Promise<FinalRCAEntry> {
  const entries = await loadFinalRCAEntries();
  
  // Check if Final RCA already exists for this Preliminary RCA
  const existing = entries.find(e => e.preliminaryRCAId === preliminaryRCA.id);
  if (existing) {
    return existing;
  }
  
  const newEntry = createFinalRCAFromPreliminary(preliminaryRCA);
  entries.push(newEntry);
  
  await saveFinalRCAEntries(entries);
  
  // Also save to DB (async, non-blocking)
  insertToDB(newEntry).catch(err => {
    console.warn('DB insert failed (non-critical):', err.message);
  });
  
  return newEntry;
}

// Update Final RCA as delivered
export async function deliverFinalRCA(
  id: string,
  finalRCADateTime: string,
  notes?: string
): Promise<FinalRCAEntry | null> {
  const entries = await loadFinalRCAEntries();
  const index = entries.findIndex(e => e.id === id);
  
  if (index === -1) return null;
  
  const existing = entries[index];
  const updated = markFinalRCADelivered(existing, finalRCADateTime);
  if (notes) {
    updated.notes = notes;
  }
  
  entries[index] = updated;
  
  await saveFinalRCAEntries(entries);
  
  // Also update in DB (async)
  updateInDB(updated).catch(err => {
    console.warn('DB update failed (non-critical):', err.message);
  });
  
  return updated;
}

// Update Final RCA entry (general update)
export async function updateFinalRCAEntry(
  id: string,
  data: Partial<Omit<FinalRCAEntry, 'id' | 'createdAt'>>
): Promise<FinalRCAEntry | null> {
  const entries = await loadFinalRCAEntries();
  const index = entries.findIndex(e => e.id === id);
  
  if (index === -1) return null;
  
  const existing = entries[index];
  
  // Merge new data with existing entry
  let updated: FinalRCAEntry = {
    ...existing,
    ...data,
    updatedAt: new Date().toISOString(),
  };
  
  // Handle status change to 'pending' - clear SLA fields
  if (data.status === 'pending') {
    updated.finalRCADateTime = null;
    updated.businessDaysToDeliver = null;
    updated.slaStatus = null;
  }
  
  // Recalculate business days and SLA if delivering or dates changed
  if (updated.status === 'delivered' && updated.finalRCADateTime) {
    // Use the updated preliminaryRCADateTime if provided, otherwise use existing
    const prelimDate = updated.preliminaryRCADateTime;
    const finalDate = updated.finalRCADateTime;
    
    // Recalculate business days from prelim to final RCA
    const start = new Date(prelimDate);
    const end = new Date(finalDate);
    let businessDays = 0;
    const current = new Date(start);
    
    while (current <= end) {
      const dayOfWeek = current.getDay();
      if (dayOfWeek !== 0 && dayOfWeek !== 6) {
        businessDays++;
      }
      current.setDate(current.getDate() + 1);
    }
    
    updated.businessDaysToDeliver = businessDays;
    updated.slaStatus = businessDays <= 7 ? 'met' : 'breached';
  }
  
  entries[index] = updated;
  
  await saveFinalRCAEntries(entries);
  
  updateInDB(updated).catch(err => {
    console.warn('DB update failed (non-critical):', err.message);
  });
  
  return updated;
}

// Delete Final RCA entry
export async function deleteFinalRCAEntry(id: string): Promise<boolean> {
  const entries = await loadFinalRCAEntries();
  const index = entries.findIndex(e => e.id === id);
  
  if (index === -1) return false;
  
  entries.splice(index, 1);
  
  await saveFinalRCAEntries(entries);
  
  deleteFromDB(id).catch(err => {
    console.warn('DB delete failed (non-critical):', err.message);
  });
  
  return true;
}

// ============== SYNC OPERATIONS ==============

export async function syncJSONToDB(): Promise<{ success: number; failed: number; message: string }> {
  const entries = await loadFromJSON();
  
  if (entries.length === 0) {
    return { success: 0, failed: 0, message: 'No entries in JSON to sync' };
  }
  
  const tableExists = await checkTableExists();
  if (!tableExists) {
    return { success: 0, failed: 0, message: 'DB table does not exist. Create KPI_FINAL_RCA_ENTRIES first.' };
  }
  
  const result = await syncToDB(entries);
  return { 
    ...result, 
    message: `Synced ${result.success} Final RCA entries to DB, ${result.failed} failed` 
  };
}

export async function forceRefreshFromDB(): Promise<{ count: number; message: string }> {
  const dbEntries = await fetchAllFromDB();
  
  if (dbEntries.length === 0) {
    return { count: 0, message: 'No entries in DB' };
  }
  
  await saveToJSON(dbEntries);
  return { count: dbEntries.length, message: `Loaded ${dbEntries.length} Final RCA entries from DB to JSON` };
}

// ============== QUERY OPERATIONS ==============

export async function getFinalRCAEntriesByDateRange(
  startDate: string,
  endDate: string
): Promise<FinalRCAEntry[]> {
  const entries = await loadFinalRCAEntries();
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  return entries.filter(entry => {
    const issueDate = new Date(entry.issueDateTime);
    return issueDate >= start && issueDate <= end;
  }).sort((a, b) => new Date(b.issueDateTime).getTime() - new Date(a.issueDateTime).getTime());
}

export async function getThisWeekFinalRCAEntries(): Promise<{ entries: FinalRCAEntry[]; summary: FinalRCASummary }> {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  
  const entries = await getFinalRCAEntriesByDateRange(
    startOfWeek.toISOString(),
    endOfWeek.toISOString()
  );
  
  const summary = calculateFinalRCASummary(
    entries,
    startOfWeek.toISOString(),
    endOfWeek.toISOString()
  );
  
  return { entries, summary };
}

export async function getThisMonthFinalRCAEntries(): Promise<{ entries: FinalRCAEntry[]; summary: FinalRCASummary }> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
  const entries = await getFinalRCAEntriesByDateRange(
    startOfMonth.toISOString(),
    endOfMonth.toISOString()
  );
  
  const summary = calculateFinalRCASummary(
    entries,
    startOfMonth.toISOString(),
    endOfMonth.toISOString()
  );
  
  return { entries, summary };
}

export async function getAllFinalRCAEntries(): Promise<{ entries: FinalRCAEntry[]; summary: FinalRCASummary }> {
  const entries = await loadFinalRCAEntries();
  const sorted = entries.sort((a, b) => 
    new Date(b.issueDateTime).getTime() - new Date(a.issueDateTime).getTime()
  );
  
  const minDate = sorted.length > 0 ? sorted[sorted.length - 1].issueDateTime : new Date().toISOString();
  const maxDate = sorted.length > 0 ? sorted[0].issueDateTime : new Date().toISOString();
  
  const summary = calculateFinalRCASummary(sorted, minDate, maxDate);
  
  return { entries: sorted, summary };
}

// Get pending Final RCAs (not yet delivered)
export async function getPendingFinalRCAs(): Promise<FinalRCAEntry[]> {
  const entries = await loadFinalRCAEntries();
  return entries
    .filter(e => e.status === 'pending')
    .sort((a, b) => new Date(a.issueDateTime).getTime() - new Date(b.issueDateTime).getTime());
}

// Get Final RCA by Preliminary RCA ID
export async function getFinalRCAByPreliminaryId(preliminaryRCAId: string): Promise<FinalRCAEntry | null> {
  const entries = await loadFinalRCAEntries();
  return entries.find(e => e.preliminaryRCAId === preliminaryRCAId) || null;
}

// ============== STATUS CHECK ==============

export async function getStorageStatus(): Promise<{
  jsonExists: boolean;
  jsonCount: number;
  dbAvailable: boolean;
  dbCount: number;
  pendingCount: number;
  deliveredCount: number;
}> {
  const jsonExists = await jsonFileExists();
  const jsonEntries = jsonExists ? await loadFromJSON() : [];
  
  let dbAvailable = false;
  let dbCount = 0;
  
  try {
    dbAvailable = await checkTableExists();
    if (dbAvailable) {
      const dbEntries = await fetchAllFromDB();
      dbCount = dbEntries.length;
    }
  } catch {
    dbAvailable = false;
  }
  
  const pendingCount = jsonEntries.filter(e => e.status === 'pending').length;
  const deliveredCount = jsonEntries.filter(e => e.status === 'delivered').length;
  
  return {
    jsonExists,
    jsonCount: jsonEntries.length,
    dbAvailable,
    dbCount,
    pendingCount,
    deliveredCount,
  };
}

