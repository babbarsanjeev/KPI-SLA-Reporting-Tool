// RCA Storage - Hybrid JSON + DB Storage
// Sanjeev Babbar - Amdocs
// Strategy: JSON file is primary (fast), DB is backup/fallback

import { promises as fs } from 'fs';
import path from 'path';
import { RCAEntry, createRCAEntry, calculateRCASummary, RCASummary, calculateTargetDeliveryDate, calculateHours, determineSLAStatus } from './types';
import { 
  fetchAllFromDB, 
  insertToDB, 
  updateInDB, 
  deleteFromDB,
  syncToDB,
  checkTableExists 
} from './db-queries';
import { createFinalRCAEntry, deleteFinalRCAEntry, loadFinalRCAEntries } from '../final-rca/storage';

const DATA_FILE = path.join(process.cwd(), 'data', 'rca-entries.json');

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

async function loadFromJSON(): Promise<RCAEntry[]> {
  try {
    const data = await fs.readFile(DATA_FILE, 'utf-8');
    return JSON.parse(data);
  } catch {
    return [];
  }
}

async function saveToJSON(entries: RCAEntry[]): Promise<void> {
  await ensureDataDir();
  await fs.writeFile(DATA_FILE, JSON.stringify(entries, null, 2), 'utf-8');
}

// ============== HYBRID LOAD (JSON Primary, DB Fallback) ==============

export async function loadRCAEntries(): Promise<RCAEntry[]> {
  // Strategy: Try JSON first (fast, local)
  // If JSON empty/missing, fallback to DB
  
  const hasJsonData = await jsonFileExists();
  
  if (hasJsonData) {
    console.log('📂 Loading RCA entries from JSON file');
    return loadFromJSON();
  }
  
  // JSON doesn't exist or is empty - try DB
  console.log('📡 JSON empty/missing - fetching from DB...');
  try {
    const dbEntries = await fetchAllFromDB();
    
    if (dbEntries.length > 0) {
      // Save to JSON for future fast access
      console.log(`💾 Caching ${dbEntries.length} entries from DB to JSON`);
      await saveToJSON(dbEntries);
      return dbEntries;
    }
  } catch (error) {
    console.error('DB fetch failed, returning empty:', error);
  }
  
  return [];
}

// ============== SAVE OPERATIONS (Save to both JSON + DB) ==============

export async function saveRCAEntries(entries: RCAEntry[]): Promise<void> {
  // Always save to JSON (primary)
  await saveToJSON(entries);
}

// Add a new RCA entry (saves to JSON + tries DB)
// Also creates a corresponding Final RCA entry
export async function addRCAEntry(
  data: Omit<RCAEntry, 'id' | 'targetDeliveryDate' | 'hoursToDeliver' | 'slaStatus' | 'createdAt' | 'updatedAt'>
): Promise<RCAEntry> {
  const entries = await loadRCAEntries();
  const newEntry = createRCAEntry(data);
  entries.push(newEntry);
  
  // Save to JSON (primary)
  await saveRCAEntries(entries);
  
  // Also save to DB (async, non-blocking)
  insertToDB(newEntry).catch(err => {
    console.warn('DB insert failed (non-critical):', err.message);
  });
  
  // Automatically create a corresponding Final RCA entry (pending status)
  // Run in background - don't block the main response
  setTimeout(() => {
    createFinalRCAEntry({
      id: newEntry.id,
      issueId: newEntry.issueId,
      summary: newEntry.summary,
      severity: newEntry.severity,
      businessUnit: newEntry.businessUnit,
      issueDateTime: newEntry.issueDateTime,
      rcaDeliveryDateTime: newEntry.rcaDeliveryDateTime,
    }).catch(err => {
      console.warn('Final RCA creation failed (non-critical):', err.message);
    });
  }, 0);
  
  return newEntry;
}

// Update an existing RCA entry
export async function updateRCAEntry(
  id: string,
  data: Partial<Omit<RCAEntry, 'id' | 'hoursToDeliver' | 'slaStatus' | 'createdAt' | 'updatedAt'>>
): Promise<RCAEntry | null> {
  const entries = await loadRCAEntries();
  const index = entries.findIndex(e => e.id === id);
  
  if (index === -1) return null;
  
  const existing = entries[index];
  const updated: RCAEntry = {
    ...existing,
    ...data,
    updatedAt: new Date().toISOString(),
  };
  
  // Recalculate target date, hours and SLA if dates changed
  if (data.issueDateTime || data.rcaDeliveryDateTime) {
    const issueDateTime = data.issueDateTime || existing.issueDateTime;
    const rcaDeliveryDateTime = data.rcaDeliveryDateTime || existing.rcaDeliveryDateTime;
    
    updated.targetDeliveryDate = calculateTargetDeliveryDate(issueDateTime);
    updated.hoursToDeliver = calculateHours(issueDateTime, rcaDeliveryDateTime);
    updated.slaStatus = determineSLAStatus(rcaDeliveryDateTime, updated.targetDeliveryDate);
  }
  
  entries[index] = updated;
  
  // Save to JSON
  await saveRCAEntries(entries);
  
  // Also update in DB (async)
  updateInDB(updated).catch(err => {
    console.warn('DB update failed (non-critical):', err.message);
  });
  
  return updated;
}

// Delete an RCA entry (and corresponding Final RCA entry)
export async function deleteRCAEntry(id: string): Promise<boolean> {
  const entries = await loadRCAEntries();
  const index = entries.findIndex(e => e.id === id);
  
  if (index === -1) return false;
  
  entries.splice(index, 1);
  
  // Save to JSON
  await saveRCAEntries(entries);
  
  // Also delete from DB (async)
  deleteFromDB(id).catch(err => {
    console.warn('DB delete failed (non-critical):', err.message);
  });
  
  // Also delete corresponding Final RCA entry
  const finalRCAEntries = await loadFinalRCAEntries();
  const finalRCA = finalRCAEntries.find(e => e.preliminaryRCAId === id);
  if (finalRCA) {
    deleteFinalRCAEntry(finalRCA.id).catch(err => {
      console.warn('Final RCA delete failed (non-critical):', err.message);
    });
  }
  
  return true;
}

// ============== SYNC OPERATIONS ==============

// Sync JSON data to DB (manual trigger)
export async function syncJSONToDB(): Promise<{ success: number; failed: number; message: string }> {
  const entries = await loadFromJSON();
  
  if (entries.length === 0) {
    return { success: 0, failed: 0, message: 'No entries in JSON to sync' };
  }
  
  const tableExists = await checkTableExists();
  if (!tableExists) {
    return { success: 0, failed: 0, message: 'DB table does not exist. Create it first.' };
  }
  
  const result = await syncToDB(entries);
  return { 
    ...result, 
    message: `Synced ${result.success} entries to DB, ${result.failed} failed` 
  };
}

// Force refresh from DB (overwrites JSON)
export async function forceRefreshFromDB(): Promise<{ count: number; message: string }> {
  const dbEntries = await fetchAllFromDB();
  
  if (dbEntries.length === 0) {
    return { count: 0, message: 'No entries in DB' };
  }
  
  await saveToJSON(dbEntries);
  return { count: dbEntries.length, message: `Loaded ${dbEntries.length} entries from DB to JSON` };
}

// ============== QUERY OPERATIONS ==============

export async function getRCAEntriesByDateRange(
  startDate: string,
  endDate: string
): Promise<RCAEntry[]> {
  const entries = await loadRCAEntries();
  const start = new Date(startDate);
  const end = new Date(endDate);
  
  return entries.filter(entry => {
    const issueDate = new Date(entry.issueDateTime);
    return issueDate >= start && issueDate <= end;
  }).sort((a, b) => new Date(b.issueDateTime).getTime() - new Date(a.issueDateTime).getTime());
}

export async function getThisWeekRCAEntries(): Promise<{ entries: RCAEntry[]; summary: RCASummary }> {
  const now = new Date();
  const dayOfWeek = now.getDay();
  const startOfWeek = new Date(now);
  startOfWeek.setDate(now.getDate() - dayOfWeek);
  startOfWeek.setHours(0, 0, 0, 0);
  
  const endOfWeek = new Date(startOfWeek);
  endOfWeek.setDate(startOfWeek.getDate() + 6);
  endOfWeek.setHours(23, 59, 59, 999);
  
  const entries = await getRCAEntriesByDateRange(
    startOfWeek.toISOString(),
    endOfWeek.toISOString()
  );
  
  const summary = calculateRCASummary(
    entries,
    startOfWeek.toISOString(),
    endOfWeek.toISOString()
  );
  
  return { entries, summary };
}

export async function getThisMonthRCAEntries(): Promise<{ entries: RCAEntry[]; summary: RCASummary }> {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  const endOfMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0, 23, 59, 59, 999);
  
  const entries = await getRCAEntriesByDateRange(
    startOfMonth.toISOString(),
    endOfMonth.toISOString()
  );
  
  const summary = calculateRCASummary(
    entries,
    startOfMonth.toISOString(),
    endOfMonth.toISOString()
  );
  
  return { entries, summary };
}

export async function getAllRCAEntries(): Promise<{ entries: RCAEntry[]; summary: RCASummary }> {
  const entries = await loadRCAEntries();
  const sorted = entries.sort((a, b) => 
    new Date(b.issueDateTime).getTime() - new Date(a.issueDateTime).getTime()
  );
  
  const minDate = sorted.length > 0 ? sorted[sorted.length - 1].issueDateTime : new Date().toISOString();
  const maxDate = sorted.length > 0 ? sorted[0].issueDateTime : new Date().toISOString();
  
  const summary = calculateRCASummary(sorted, minDate, maxDate);
  
  return { entries: sorted, summary };
}

// ============== STATUS CHECK ==============

export async function getStorageStatus(): Promise<{
  jsonExists: boolean;
  jsonCount: number;
  dbAvailable: boolean;
  dbCount: number;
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
  
  return {
    jsonExists,
    jsonCount: jsonEntries.length,
    dbAvailable,
    dbCount,
  };
}
