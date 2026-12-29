import { MongoClient } from "mongodb";

const uri = process.env.MONGODB_URI || "mongodb://localhost:27017/gym_management";
const options = {};

let clientPromise;

if (!globalThis._mongoClientPromise) {
  const client = new MongoClient(uri, options);
  globalThis._mongoClientPromise = client.connect();
}
clientPromise = globalThis._mongoClientPromise;

let indexesEnsured = false;

export async function getDb() {
  const client = await clientPromise;
  const db = client.db("gym_management");

  if (!indexesEnsured) {
    indexesEnsured = true;
    await Promise.all([
      db.collection("users").createIndex({ email: 1 }, { unique: true }),
      db.collection("members").createIndex({ memberId: 1 }, { unique: true }),
      db.collection("members").createIndex({ qrToken: 1 }, { unique: true }),
      db.collection("attendance").createIndex({ memberId: 1, date: 1 }, { unique: true }),
      db.collection("attendance").createIndex({ date: -1 }),
      db.collection("attendance").createIndex(
        { createdAt: 1 },
        { expireAfterSeconds: 60 * 60 * 24 * 30 }
      ),
    ]).catch((err) => {
      indexesEnsured = false;
      console.error("Index creation warning:", err.message);
    });
  }

  return db;
}

export function getTodayDateString() {
  const now = new Date();
  const year = now.getFullYear();
  const month = String(now.getMonth() + 1).padStart(2, "0");
  const day = String(now.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}

export function formatCheckInTime(date = new Date()) {
  return date.toLocaleTimeString("en-US", {
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
  });
}
