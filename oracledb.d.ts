/* Minimal typings for node-oracledb (no @types package in use). */
declare module 'oracledb' {
  const oracledb: {
    OUT_FORMAT_OBJECT: number;
    initOracleClient(opts: { libDir: string }): void;
    getConnection(config: Record<string, unknown>): Promise<{
      execute(
        sql: string,
        params: Record<string, unknown>,
        options?: Record<string, unknown>
      ): Promise<{ metaData?: { name: string }[]; rows?: unknown[]; rowsAffected?: number }>;
      close(): Promise<void>;
      commit(): Promise<void>;
      rollback(): Promise<void>;
    }>;
    createPool(config: Record<string, unknown>): Promise<{
      connectionsOpen: number;
      connectionsInUse: number;
      getConnection(): Promise<{
        execute(
          sql: string,
          params: Record<string, unknown>,
          options?: Record<string, unknown>
        ): Promise<{ metaData?: { name: string }[]; rows?: unknown[]; rowsAffected?: number }>;
        close(): Promise<void>;
        commit(): Promise<void>;
        rollback(): Promise<void>;
      }>;
      close(forceClose?: number): Promise<void>;
    }>;
  };
  export default oracledb;
}
