import { Injectable, type OnModuleDestroy } from "@nestjs/common";
import { PrismaPg } from "@prisma/adapter-pg";
import { PrismaClient } from "../generated/prisma/client.js";

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleDestroy {
  constructor() {
    const connectionString = process.env.DATABASE_URL;
    if (!connectionString) {
      throw new Error("DATABASE_URL is required. See apps/api/.env.example.");
    }
    const ca = process.env.DATABASE_CA_CERT;
    const url = new URL(connectionString);
    // pg URL SSL options override the explicit CA object. Keep verification enabled
    // while replacing local certificate paths with the certificate stored in Vercel.
    if (ca) {
      for (const key of ["sslmode", "sslrootcert", "sslcert", "sslkey"])
        url.searchParams.delete(key);
    }
    super({
      adapter: new PrismaPg({
        connectionString: ca ? url.toString() : connectionString,
        ...(ca ? { ssl: { ca, rejectUnauthorized: true } } : {}),
        // PostGIS can live in public (local), extensions (Supabase), or dwell
        // on older installations. Do not depend on a pooler's default search_path.
        options: "-c search_path=dwell,public,extensions",
        max: process.env.VERCEL ? 3 : 10,
        // Retain one established connection instead of reconnecting after each short pause.
        min: process.env.VERCEL ? 0 : 1,
        idleTimeoutMillis: 30_000,
        connectionTimeoutMillis: 10_000,
        keepAlive: true,
      }),
    });
  }

  async onModuleDestroy(): Promise<void> {
    await this.$disconnect();
  }
}
