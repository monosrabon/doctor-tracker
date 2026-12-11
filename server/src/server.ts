import { env } from "./config/env.js";
import { connectDatabase, disconnectDatabase } from "./config/db.js";
import { createApp } from "./app.js";
import { seedDatabaseIfEmpty } from "./seeds/seed.js";

async function bootstrap() {
  const uri = await connectDatabase();
  console.log(`[DB] Connected to MongoDB (${env.USE_EMBEDDED_MONGO ? "embedded" : uri})`);

  if (env.USE_EMBEDDED_MONGO) {
    const seeded = await seedDatabaseIfEmpty(false);
    if (seeded.seeded) {
      console.log(
        `[Seed] Initialized embedded DB with ${seeded.doctorsCount} doctors and ${seeded.patientsCount} patients`
      );
    }
  }

  const app = createApp();
  const server = app.listen(env.PORT, () => {
    console.log(`[API] Server listening on http://localhost:${env.PORT}`);
  });

  const shutdown = async (signal: string) => {
    console.log(`[API] Received ${signal}, shutting down gracefully...`);
    server.close(async () => {
      await disconnectDatabase();
      process.exit(0);
    });
  };

  process.on("SIGINT", () => shutdown("SIGINT"));
  process.on("SIGTERM", () => shutdown("SIGTERM"));
}

bootstrap().catch((err) => {
  console.error("[API] Fatal startup error:", err);
  process.exit(1);
});
