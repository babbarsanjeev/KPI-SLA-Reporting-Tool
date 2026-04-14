// Oracle Database Client
// Sanjeev Babbar - Amdocs

import oracledb from 'oracledb';
import { getOracleConfig, getConnectionString } from './oracle-config';

type OraclePool = Awaited<ReturnType<typeof oracledb.createPool>>;

// Use globalThis to persist across hot reloads in development
declare global {
  var _oracleClientInitialized: boolean | undefined;
  var _oraclePools: Map<string, OraclePool> | undefined;
  var _oraclePoolPromises: Map<string, Promise<OraclePool>> | undefined;
}

// Initialize global state (persists across hot reloads)
if (!globalThis._oraclePools) {
  globalThis._oraclePools = new Map();
}
if (!globalThis._oraclePoolPromises) {
  globalThis._oraclePoolPromises = new Map();
}

const pools = globalThis._oraclePools;
const poolPromises = globalThis._oraclePoolPromises;

/**
 * Initialize Oracle Instant Client (Thick mode - supports all Oracle DB versions)
 * Oracle Instant Client 19.12 installed at C:\oracle\instantclient_19_12
 */
function initializeOracleClient() {
  if (globalThis._oracleClientInitialized) return;
  
  try {
    oracledb.initOracleClient({ libDir: 'C:\\oracle\\instantclient_19_12' });
    globalThis._oracleClientInitialized = true;
    console.log('✅ Oracle Instant Client initialized (Thick mode)');
  } catch (err: unknown) {
    const error = err as Error;
    // Already initialized is OK (NJS-077)
    if (error.message?.includes('NJS-077')) {
      globalThis._oracleClientInitialized = true;
    } else {
      console.error('❌ Failed to initialize Oracle Client:', error.message);
      throw err;
    }
  }
}

/**
 * Get or create a connection pool for a database
 * Uses promise caching to prevent duplicate pool creation on concurrent requests
 */
export async function getPool(dbId: string): Promise<OraclePool> {
  // Ensure Oracle Client is initialized (Thick mode)
  initializeOracleClient();
  
  // Return existing pool if available
  if (pools.has(dbId)) {
    return pools.get(dbId)!;
  }

  // Return pending promise if pool creation is in progress (prevents race condition)
  if (poolPromises.has(dbId)) {
    return poolPromises.get(dbId)!;
  }

  // Create pool with promise caching to prevent duplicate creation
  const poolPromise = createPool(dbId);
  poolPromises.set(dbId, poolPromise);

  try {
    const pool = await poolPromise;
    pools.set(dbId, pool);
    return pool;
  } finally {
    poolPromises.delete(dbId);
  }
}

/**
 * Internal: Create a new connection pool
 */
async function createPool(dbId: string): Promise<OraclePool> {
  const config = getOracleConfig(dbId);
  
  try {
    const pool = await oracledb.createPool({
      user: config.user,
      password: config.password,
      connectString: config.connectString,
      poolMin: 4,
      poolMax: 25,       // Dashboard + KPIs run 11+ parallel fetchers; avoid NJS-040 queue timeout
      poolIncrement: 2,
      poolTimeout: 120,
      queueTimeout: 20000, // 20s: allow wait for connection under load (was 10s, caused NJS-040)
    });
    
    console.log(`✅ Oracle pool created for ${dbId} (pooled connections: ${pool.connectionsOpen})`);
    return pool;
  } catch (error) {
    console.error(`❌ Failed to create Oracle pool for ${dbId}:`, error);
    throw error;
  }
}

/**
 * Execute a SELECT query and return results
 * @param dbId - Database identifier
 * @param sql - SQL query
 * @param params - Query parameters
 * @param timeoutMs - Query timeout in milliseconds (default: 30000ms = 30s)
 */
export async function executeQuery<T = Record<string, unknown>>(
  dbId: string,
  sql: string,
  params: Record<string, unknown> = {},
  timeoutMs: number = 15000 // Reduced default: 15 seconds max
): Promise<{ rows: T[]; columns: string[]; rowsAffected?: number }> {
  let connection: Awaited<ReturnType<OraclePool['getConnection']>> | null = null;
  
  try {
    const pool = await getPool(dbId);
    connection = await pool.getConnection();
    
    // Set call timeout for this specific query execution
    (connection as any).callTimeout = timeoutMs;
    
    const startTime = Date.now();
    
    const result = await connection.execute(sql, params, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      fetchArraySize: 1000,
    });
    
    const executionTime = Date.now() - startTime;
    
    // Log slow queries (>5s)
    if (executionTime > 5000) {
      console.warn(`⚠️ Slow query detected on ${dbId} (${executionTime}ms):`);
      console.warn(`SQL: ${sql.substring(0, 200)}...`);
    }
    
    const columns = result.metaData?.map(col => col.name) || [];
    const rows = (result.rows || []) as T[];
    const rowsAffected =
      typeof (result as { rowsAffected?: number }).rowsAffected === 'number'
        ? (result as { rowsAffected: number }).rowsAffected
        : undefined;

    return { rows, columns, rowsAffected };
  } catch (error: any) {
    // Handle timeout errors
    if (error.message?.includes('DPI-1067') || error.message?.includes('ORA-01013')) {
      console.error(`⏱️ Query TIMEOUT on ${dbId} after ${timeoutMs}ms - Query killed`);
      throw new Error(`Query timeout after ${timeoutMs}ms. The query was automatically cancelled.`);
    }
    console.error(`❌ Query failed on ${dbId}:`, error);
    console.error(`SQL: ${sql}`);
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close(); // Releases back to pool; must run so connections are not leaked
      } catch (err) {
        console.error('Error closing connection:', err);
      }
      connection = null;
    }
  }
}

/**
 * Execute a query with custom timeout (DBA-style with query kill on timeout)
 */
export async function executeQueryWithTimeout<T = Record<string, unknown>>(
  dbId: string,
  sql: string,
  params: Record<string, unknown> = {},
  timeoutMs: number = 15000
): Promise<{ rows: T[]; columns: string[]; executionTime: number; rowsAffected?: number }> {
  let connection: Awaited<ReturnType<OraclePool['getConnection']>> | null = null;
  const startTime = Date.now();
  
  try {
    const pool = await getPool(dbId);
    connection = await pool.getConnection();
    
    // Use Oracle's native callTimeout — cleaner than Promise.race and actually cancels the DB-side query
    (connection as any).callTimeout = timeoutMs;
    
    const result = await connection.execute(sql, params, {
      outFormat: oracledb.OUT_FORMAT_OBJECT,
      fetchArraySize: 500,
    });
    
    const executionTime = Date.now() - startTime;
    const columns = result.metaData?.map(col => col.name) || [];
    const rows = (result.rows || []) as T[];
    const rowsAffected =
      typeof (result as { rowsAffected?: number }).rowsAffected === 'number'
        ? (result as { rowsAffected: number }).rowsAffected
        : undefined;

    return { rows, columns, executionTime, rowsAffected };
  } catch (error: any) {
    const executionTime = Date.now() - startTime;
    
    // Oracle native timeout throws DPI-1067 or ORA-01013
    if (error.message?.includes('DPI-1067') || error.message?.includes('ORA-01013') || error.message?.includes('timeout')) {
      console.error(`⏱️ [DBA] Query KILLED on ${dbId} after ${executionTime}ms`);
      if (connection) {
        try { await (connection as any).break(); } catch (_) { /* ignore */ }
      }
      throw new Error(`Query cancelled - exceeded ${timeoutMs}ms limit`);
    }
    
    throw error;
  } finally {
    if (connection) {
      try {
        await connection.close(); // Releases back to pool; must run so connections are not leaked
      } catch (err) {
        // Ignore close errors after timeout
      }
      connection = null;
    }
  }
}

/**
 * Execute a query with a single result
 */
export async function executeSingleQuery<T = Record<string, unknown>>(
  dbId: string,
  sql: string,
  params: Record<string, unknown> = {}
): Promise<T | null> {
  const { rows } = await executeQuery<T>(dbId, sql, params);
  return rows.length > 0 ? rows[0] : null;
}

/**
 * Test database connection
 */
export async function testConnection(dbId: string): Promise<{ success: boolean; message: string }> {
  try {
    const result = await executeSingleQuery<{ RESULT: string }>(
      dbId,
      'SELECT \'Connected to \' || SYS_CONTEXT(\'USERENV\', \'DB_NAME\') AS RESULT FROM DUAL'
    );
    
    return {
      success: true,
      message: `✅ ${result?.RESULT || 'Connected'} (${getConnectionString(dbId)})`,
    };
  } catch (error) {
    return {
      success: false,
      message: `❌ Connection failed: ${error instanceof Error ? error.message : 'Unknown error'}`,
    };
  }
}

/**
 * Get pool statistics for monitoring
 */
export function getPoolStats(dbId: string): { open: number; inUse: number; available: number } | null {
  const pool = pools.get(dbId);
  if (!pool) return null;
  
  return {
    open: pool.connectionsOpen,
    inUse: pool.connectionsInUse,
    available: pool.connectionsOpen - pool.connectionsInUse,
  };
}

/**
 * Close all pools
 */
export async function closeAllPools(): Promise<void> {
  const entries = Array.from(pools.entries());
  for (let i = 0; i < entries.length; i++) {
    const [dbId, pool] = entries[i];
    try {
      await pool.close(0);
      console.log(`Pool closed for ${dbId}`);
    } catch (err) {
      console.error(`Error closing pool for ${dbId}:`, err);
    }
  }
  pools.clear();
}
