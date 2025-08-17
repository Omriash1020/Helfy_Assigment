import fs from "fs/promises";
import path from "path";
import { fileURLToPath } from "url";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import dotenv from "dotenv";
dotenv.config();
const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
async function run() {
  try {
    const conn = await mysql.createConnection({
      host: process.env.DB_HOST || "tidb",
      port: Number(process.env.DB_PORT || 4000),
      user: process.env.DB_USER || "root",
      password: process.env.DB_PASS || ""
    });
    const schemaPath = path.join(__dirname, "..", "sql", "schema.sql");
    const schema = await fs.readFile(schemaPath, "utf8");
    const statements = schema.split(/;\s*[\r\n]+/).filter(s => s.trim().length);
    for (const stmt of statements) { await conn.query(stmt); }
    await conn.query("USE " + (process.env.DB_NAME || "appdb"));
    const email = process.env.DEFAULT_USER_EMAIL || "admin@example.com";
    const pass = process.env.DEFAULT_USER_PASSWORD || "Admin123!";
    const hash = await bcrypt.hash(pass, 10);
    await conn.query("INSERT IGNORE INTO users (email, password) VALUES (?, ?)", [email, hash]);
    console.log("Setup complete. Default user:", email);
    await conn.end();
    process.exit(0);
  } catch (e) {
    console.error("Setup failed:", e.message);
    process.exit(1);
  }
}
run();
