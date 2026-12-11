import mongoose from "mongoose";
import { env } from "./env.js";

let memoryServer: { stop: () => Promise<boolean>; getUri: () => string } | null =
  null;

export async function connectDatabase(): Promise<string> {
  mongoose.set("strictQuery", true);

  let uri = env.MONGODB_URI;

  if (env.USE_EMBEDDED_MONGO) {
    const { MongoMemoryServer } = await import("mongodb-memory-server");
    const server = await MongoMemoryServer.create();
    memoryServer = server;
    uri = server.getUri("doctor-tracker");
  }

  await mongoose.connect(uri, {
    maxPoolSize: 20,
    serverSelectionTimeoutMS: 10000,
  });

  return uri;
}

export async function disconnectDatabase(): Promise<void> {
  await mongoose.disconnect();
  if (memoryServer) {
    await memoryServer.stop();
    memoryServer = null;
  }
}
