declare module 'sql.js' {
  export interface Database {
    exec(sql: string, params?: any[]): Array<{
      columns: string[];
      values: any[][];
    }>;
    run(sql: string, params?: any[]): void;
    prepare(sql: string): Statement;
    close(): void;
    export(): Uint8Array;
  }
  
  export interface Statement {
    bind(params: any[]): void;
    step(): boolean;
    get(): any[];
    getAsObject(): Record<string, any>;
    run(params?: any[]): void;
    free(): void;
  }
  
  export interface SqlJsStatic {
    Database: new (data?: Uint8Array) => Database;
  }
  
  export default function initSqlJs(config?: { 
    locateFile?: (file: string) => string; 
    wasmBinary?: Uint8Array;
  }): Promise<SqlJsStatic>;
} 