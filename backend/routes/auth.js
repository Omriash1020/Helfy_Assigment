import express from "express";
import mysql from "mysql2/promise";
import bcrypt from "bcrypt";
import jwt from "jsonwebtoken";
import logger from "../logger.js";
const router = express.Router();
const dbConfig = {
  host: process.env.DB_HOST || "tidb",
  port: Number(process.env.DB_PORT || 4000),
  user: process.env.DB_USER || "root",
  password: process.env.DB_PASS || "",
  database: process.env.DB_NAME || "appdb"
};
router.post("/login", async (req, res) => {
  const { email, password } = req.body;
  const ip = req.ip;
  try {
    const conn = await mysql.createConnection(dbConfig);
    const [rows] = await conn.query("SELECT * FROM users WHERE email = ?", [email]);
    await conn.end();
    if (rows.length === 0) {
      logger.info(JSON.stringify({ timestamp: new Date().toISOString(), action: "login_failed", userId: null, ip }));
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const user = rows[0];
    const match = await bcrypt.compare(password, user.password);
    if (!match) {
      logger.info(JSON.stringify({ timestamp: new Date().toISOString(), action: "login_failed", userId: user.id, ip }));
      return res.status(401).json({ error: "Invalid credentials" });
    }
    const token = jwt.sign({ id: user.id, email: user.email }, process.env.JWT_SECRET || "secret", { expiresIn: "1h" });
    const conn2 = await mysql.createConnection(dbConfig);
    await conn2.query("INSERT INTO tokens (user_id, token) VALUES (?, ?)", [user.id, token]);
    await conn2.end();
    logger.info(JSON.stringify({ timestamp: new Date().toISOString(), action: "login_success", userId: user.id, ip }));
    res.json({ token });
  } catch (err) {
    logger.error(JSON.stringify({ timestamp: new Date().toISOString(), action: "login_error", userId: null, ip, error: err.message }));
    res.status(500).json({ error: "Server error" });
  }
});
router.get("/me", async (req, res) => {
  const auth = req.headers["authorization"];
  if (!auth) return res.status(401).json({ error: "Missing token" });
  const token = auth.split(" ")[1];
  try {
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "secret");
    res.json({ user: decoded });
  } catch {
    res.status(401).json({ error: "Invalid token" });
  }
});
export default router;
