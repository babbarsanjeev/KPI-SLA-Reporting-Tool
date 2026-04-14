// Oracle Database Configuration
// Sanjeev Babbar - Amdocs
//
// SECURITY: All credentials MUST come from environment variables.
// Use vault/vault-init.ps1 to set up encrypted credential storage,
// then launch via start-kpi.cmd which injects secrets at runtime.

export interface OracleDBConfig {
  user: string;
  password: string;
  connectString: string;
}

export interface DatabaseConfig {
  id: string;
  name: string;
  host: string;
  port: number;
  serviceName: string;
  user: string;
  password: string;
}

function requireEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable: ${name}. ` +
      `Run vault\\vault-init.ps1 to configure credentials, then launch via start-kpi.cmd.`
    );
  }
  return value;
}

// Database configurations — credentials injected from vault at runtime
export const DATABASES: Record<string, DatabaseConfig> = {
  'DC-PROD-CUST': {
    id: 'DC-PROD-CUST',
    name: 'DC Production CUST',
    host: requireEnv('DC_PROD_CUST_HOST'),
    port: parseInt(process.env.DC_PROD_CUST_PORT || '1521'),
    serviceName: requireEnv('DC_PROD_CUST_SERVICE'),
    user: requireEnv('DC_PROD_CUST_USER'),
    password: requireEnv('DC_PROD_CUST_PASSWORD'),
  },
  'DC-PROD-CTLG': {
    id: 'DC-PROD-CTLG',
    name: 'DC Production CTLG (Catalog)',
    host: requireEnv('DC_PROD_CTLG_HOST'),
    port: parseInt(process.env.DC_PROD_CTLG_PORT || '1521'),
    serviceName: requireEnv('DC_PROD_CTLG_SERVICE'),
    user: requireEnv('DC_PROD_CTLG_USER'),
    password: requireEnv('DC_PROD_CTLG_PASSWORD'),
  },
};

// Get Oracle connection config
export function getOracleConfig(dbId: string): OracleDBConfig {
  const db = DATABASES[dbId];
  if (!db) {
    throw new Error(`Database configuration not found: ${dbId}`);
  }

  return {
    user: db.user,
    password: db.password,
    connectString: `${db.host}:${db.port}/${db.serviceName}`,
  };
}

// Get connection string for display (without password)
export function getConnectionString(dbId: string): string {
  const db = DATABASES[dbId];
  if (!db) {
    throw new Error(`Database configuration not found: ${dbId}`);
  }
  return `${db.user}@${db.host}:${db.port}/${db.serviceName}`;
}

