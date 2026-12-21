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

const statusLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 30,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const phoneSchema = z.string().trim().min(8).max(30);

function normalizePhone(phone) {
  const digits = phone.replace(/\D/g, "");

  if (/^253\d{8}$/.test(digits)) {
    return `+${digits}`;
  }

  if (/^\d{8}$/.test(digits)) {
    return `+253${digits}`;
  }

  return null;
}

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
        message: "Veuillez saisir un numéro de téléphone valide.",
      });
    }

    const phone = normalizePhone(parsed.data);

    if (!phone) {
      return res.status(400).json({
        success: false,
        message: "Veuillez saisir un numéro Djiboutien valide.",
      });
    }

    const username = process.env.TELEGRAM_BOT_USERNAME?.replace(/^@/, "");

    if (!username) {
      return res.status(503).json({
        success: false,
        message: "Le bot Telegram n'est pas configuré.",
      });
    }

    const token = randomBytes(32).toString("hex");
    const tokenHash = hashToken(token);

    await pool.query(
      `DELETE FROM telegram_link_tokens
       WHERE expires_at < NOW()`
    );

    await pool.query(
      `INSERT INTO telegram_link_tokens (
        phone,
        token_hash,
        expires_at
      )
      VALUES ($1, $2, NOW() + INTERVAL '10 minutes')`,
      [phone, tokenHash]
    );

    return res.status(201).json({
      success: true,
      message: "Lien Telegram créé. Ouvrez-le pour connecter votre compte.",
      link: `https://t.me/${username}?start=${token}`,
      token,
      expiresIn: 600,
    });
  } catch (error) {
    console.error("Telegram link error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de créer le lien Telegram.",
    });
  }
});

// POST /api/telegram/link/status
router.post("/link/status", statusLimiter, async (req, res) => {
  try {
    const parsed = z.string().min(32).max(128).safeParse(req.body?.token);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Jeton de connexion invalide.",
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
        message: "Lien introuvable ou expiré.",
      });
    }

    const record = result.rows[0];
    const expired = new Date(record.expires_at) <= new Date();

    return res.status(200).json({
      success: true,
      linked: Boolean(record.linked_at),
      expired,
    });
  } catch (error) {
    console.error("Telegram status error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de vérifier la connexion Telegram.",
    });
  }
});

export default router;
