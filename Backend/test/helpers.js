// Starts the real app on a throw-away database, so tests never touch real data.
import crypto from "node:crypto";

process.env.NODE_ENV = "test";
process.env.JWT_SECRET = "only-used-by-the-tests";
Object.assign(process.env, { EMAIL_HOST: "x", EMAIL_USERNAME: "x@example.com", EMAIL_PASSWORD: "x" });
const server = process.env.TEST_DB_SERVER || "mongodb://127.0.0.1:27017";
process.env.MONGODB_URI = `${server}/rythmpaata_test_${crypto.randomBytes(4).toString("hex")}`;

const { default: mongoose } = await import("mongoose");
const { default: request } = await import("supertest");
const { default: app } = await import("../app.js");
const { connectDatabase } = await import("../config/database.js");

export const start = async () => {
  await connectDatabase();
  await Promise.all(Object.values(mongoose.models).map((model) => model.init()));
};

export const stop = async () => {
  await mongoose.connection.dropDatabase();
  await mongoose.disconnect();
};

export const PASSWORD = "secret-123";
export const anyone = () => request(app);
export const browser = () => request.agent(app); // keeps its cookies, like a real browser

let counter = 0;
export const signedUp = async (name = "Asha") => {
  counter += 1;
  const email = `${name.toLowerCase()}${counter}@example.com`;
  const person = browser();
  await person.post("/api/account").send({ name, email, password: PASSWORD }).expect(201);
  return { person, email };
};

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));
