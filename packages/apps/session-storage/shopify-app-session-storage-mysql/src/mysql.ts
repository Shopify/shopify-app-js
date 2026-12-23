import {Session} from '@shopify/shopify-api';
import type {PoolOptions} from 'mysql2/promise';
import {
  SessionStorage,
  RdbmsSessionStorageOptions,
} from '@shopify/shopify-app-session-storage';

import {migrationList} from './migrations';
import {MySqlConnection} from './mysql-connection';
import {MySqlSessionStorageMigrator} from './mysql-migrator';

export interface MySQLSessionStorageOptions extends RdbmsSessionStorageOptions {
  connectionPoolLimit: number;
  /** TLS settings passed to the mysql2 connection pool. */
  ssl?: PoolOptions['ssl'];
}

const defaultMySQLSessionStorageOptions: MySQLSessionStorageOptions = {
  connectionPoolLimit: 10,
  sessionTableName: 'shopify_sessions',
  migratorOptions: {
    migrationDBIdentifier: 'shopify_sessions_migrations',
    migrationNameColumnName: 'migration_name',
  },
};

export class MySQLSessionStorage implements SessionStorage {
  static withCredentials(
    host: string,
    dbName: string,
    username: string,
    password: string,
    opts: Partial<MySQLSessionStorageOptions>,
  ) {
    return new MySQLSessionStorage(
      new URL(
        `mysql://${encodeURIComponent(username)}:${encodeURIComponent(
          password,
        )}@${host}/${encodeURIComponent(dbName)}`,
      ),
      opts,
    );
  }

  public readonly ready: Promise<void>;
  private internalInit: Promise<void>;
  private options: MySQLSessionStorageOptions;
  private connection: MySqlConnection;
  private migrator: MySqlSessionStorageMigrator;

  constructor(
    dbUrl: URL | string,
    opts: Partial<MySQLSessionStorageOptions> = {},
  ) {
    this.options = {...defaultMySQLSessionStorageOptions, ...opts};
    this.internalInit = this.init(
      typeof dbUrl === 'string' ? new URL(dbUrl) : dbUrl,
    );
    this.migrator = new MySqlSessionStorageMigrator(
      this.connection,
      this.options.migratorOptions,
      migrationList,
    );
    this.ready = this.migrator.applyMigrations(this.internalInit);
  }

  public async storeSession(session: Session): Promise<boolean> {
    await this.ready;

    // Note milliseconds to seconds conversion for `expires` property
    const entries = session.toPropertyArray(true).map(([key, value]) => {
      if (key === 'expires' || key === 'refreshTokenExpires') {
        return [key, value ? Math.floor((value as number) / 1000) : null];
      }
      return [key, value];
    });
    const query = `
      REPLACE INTO ${this.options.sessionTableName}
      (${entries.map(([key]) => key).join(', ')})
      VALUES (${entries
        .map(() => `${this.connection.getArgumentPlaceholder()}`)
        .join(', ')})
    `;
    await this.connection.query(
      query,
      entries.map(([_key, value]) => value),
    );
    return true;
  }

  public async loadSession(id: string): Promise<Session | undefined> {
    await this.ready;
    const query = `
      SELECT * FROM \`${this.options.sessionTableName}\`
      WHERE id = ${this.connection.getArgumentPlaceholder()};
    `;
    const [rows] = await this.connection.query(query, [id]);
    if (!Array.isArray(rows) || rows?.length !== 1) return undefined;
    const rawResult = rows[0] as any;
    return this.databaseRowToSession(rawResult);
  }

  public async deleteSession(id: string): Promise<boolean> {
    await this.ready;
    const query = `
      DELETE FROM ${this.options.sessionTableName}
      WHERE id = ${this.connection.getArgumentPlaceholder()};
    `;
    await this.connection.query(query, [id]);
    return true;
  }

  public async deleteSessions(ids: string[]): Promise<boolean> {
    await this.ready;
    const query = `
      DELETE FROM ${this.options.sessionTableName}
      WHERE id IN (${ids
        .map(() => `${this.connection.getArgumentPlaceholder()}`)
        .join(',')});
    `;
    await this.connection.query(query, ids);
    return true;
  }

  public async findSessionsByShop(shop: string): Promise<Session[]> {
    await this.ready;

    const query = `
      SELECT * FROM ${this.options.sessionTableName}
      WHERE shop = ${this.connection.getArgumentPlaceholder()};
    `;
    const [rows] = await this.connection.query(query, [shop]);
    if (!Array.isArray(rows) || rows?.length === 0) return [];

    const results: Session[] = rows.map((row: any) => {
      return this.databaseRowToSession(row);
    });
    return results;
  }

  public async disconnect(): Promise<void> {
    await this.connection.disconnect();
  }

  private async init(dbUrl: URL) {
    this.connection = new MySqlConnection(
      dbUrl,
      this.options.sessionTableName,
      this.options.connectionPoolLimit,
      this.options.ssl,
    );
    await this.createTable();
  }

  private async createTable() {
    const hasSessionTable = await this.connection.hasTable(
      this.options.sessionTableName,
    );
    if (!hasSessionTable) {
      const query = `
        CREATE TABLE ${this.options.sessionTableName} (
          id varchar(255) NOT NULL PRIMARY KEY,
          shop varchar(255) NOT NULL,
          state varchar(255) NOT NULL,
          isOnline tinyint NOT NULL,
          scope varchar(255),
          expires integer,
          accessToken varchar(255),
          refreshToken varchar(255),
          refreshTokenExpires integer,
          userId BIGINT,
          firstName varchar(255),
          lastName varchar(255),
          email varchar(255),
          accountOwner tinyint,
          locale varchar(255),
          collaborator tinyint,
          emailVerified tinyint
        )
      `;
      await this.connection.query(query);
    }
  }

  private databaseRowToSession(row: any): Session {
    // convert seconds to milliseconds prior to creating Session object
    if (row.expires) row.expires *= 1000;
    if (row.refreshTokenExpires) row.refreshTokenExpires *= 1000;
    return Session.fromPropertyArray(Object.entries(row), true);
  }
}
