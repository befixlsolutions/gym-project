import { MongoClient, type Db } from "mongodb";

const uri = process.env.MONGODB_URI ?? "";
if (!uri) throw new Error("MONGODB_URI is not set");

let cachedClient: MongoClient | null = null;
let initialized = false;

async function connect(): Promise<MongoClient> {
  if (cachedClient) return cachedClient;
  cachedClient = await new MongoClient(uri).connect();
  return cachedClient;
}

export async function getDb(): Promise<Db> {
  const client = await connect();
  const db = client.db();
  if (!initialized) {
    initialized = true;
    void Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("profiles").createIndex({ userId: 1 }, { unique: true }),
      db.collection("plans").createIndex({ userId: 1 }, { unique: true }),
      db.collection("workoutLogs").createIndex({ userId: 1 }),
      db.collection("weightLogs").createIndex({ userId: 1 }),
      db.collection("foodDays").createIndex({ userId: 1, eatenOn: 1 }, { unique: true }),
      db.collection("subscriptions").createIndex({ userId: 1 }, { unique: true }),
    ]).catch(console.error);
  }
  return db;
}
