import { Injectable, Logger, OnModuleDestroy } from "@nestjs/common";
import { drizzle, NodePgDatabase } from "drizzle-orm/node-postgres";
import * as schema from "./schemas";
import { Pool } from "pg";

@Injectable()
export class DatabaseService implements OnModuleDestroy {
  private readonly logger = new Logger(DatabaseService.name);
  private pool: Pool;
  public db: NodePgDatabase<typeof schema>;
  constructor() {
    const connectionString = process.env.DATABASE_URL!;
    this.pool = new Pool({
      connectionString,
    });
    this.db = drizzle(this.pool, { schema });
    this.logger.log("connected to db succesfully 🐧");
  }

  async onModuleDestroy() {
    await this.pool.end();
  }

  get schema() {
    return schema;
  }
}
