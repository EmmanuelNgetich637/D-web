
import { Router } from "express";
import { randomBytes, createHash } from "node:crypto";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";
import { pool } from "../config/database.js";

const router = Router();

const linkLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const phoneSchema = z.string().trim().min(6).max(30);

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

// POST /api/telegram/link
router.post("/link", linkLimiter, async (req, res) => {
  try {
    const parsed = phoneSchema.safeParse(req.body?.phone);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Please provide a valid phone number.",
      });
    }

    const username = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");

    if (!username) {
      return res.status(503).json({
        success: false,
        message: "Telegram bot username is not configured.",
      });
    }

    const phone = parsed.data;
    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    await pool.query(
      `DELETE FROM telegram_link_tokens
       WHERE expires_at < NOW()`
    );

    await pool.query(
      `INSERT INTO telegram_link_tokens
       (phone, token_hash, expires_at)
       VALUES ($1, $2, NOW() + INTERVAL '10 minutes')`,
      [phone, tokenHash]
    );

    res.status(201).json({
      success: true,
      message: "Telegram linking link created.",
      link: `https://t.me/${username}?start=${token}`,
      token,
      expiresIn: 600,
    });
  } catch (error) {
    console.error("Telegram link error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to create Telegram link.",
    });
  }
});

// POST /api/telegram/link/status
router.post("/link/status", async (req, res) => {
  try {
    const parsed = z.string().min(32).max(128).safeParse(req.body?.token);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Invalid link token.",
      });
    }

    const result = await pool.query(
      `SELECT linked_at, expires_at
       FROM telegram_link_tokens
       WHERE token_hash = $1`,
      [hashToken(parsed.data)]
    );

    if (!result.rowCount) {
      return res.status(404).json({
        success: false,
        message: "Link not found.",
      });
    }

    const record = result.rows[0];

    res.json({
      success: true,
      linked: Boolean(record.linked_at),
      expired: new Date(record.expires_at) < new Date(),
    });
  } catch (error) {
    console.error("Telegram status error:", error.message);

    res.status(500).json({
      success: false,
      message: "Unable to check Telegram status.",
    });
  }
});

export default router;
