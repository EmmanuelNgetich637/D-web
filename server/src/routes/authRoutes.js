import { Router } from "express";
import {
  createHash,
  randomInt,
  timingSafeEqual,
} from "node:crypto";

import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { rateLimit } from "express-rate-limit";
import { z } from "zod";

import { pool } from "../config/database.js";
import { sendUserOTP } from "../bot/telegramBot.js";

const router = Router();

const requestOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 5,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const verifyOtpLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const loginLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const testRequestLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 10,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const testVerifyLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 15,
  standardHeaders: "draft-7",
  legacyHeaders: false,
});

const testRequestSchema = z.object({
  phone: z.string().regex(/^\d{8}$/),
  pin: z.string().regex(/^\d{4}$/),
});

const testVerificationSchema = z.object({
  challengeToken: z.string().min(20),
  phone: z.string().regex(/^\d{8}$/),
  pin: z.string().regex(/^\d{4}$/),
  otp: z.string().regex(/^\d{6}$/),
});

const registrationSchema = z.object({
  firstName: z.string().trim().min(2).max(80),
  lastName: z.string().trim().min(2).max(80),
  phone: z.string().trim().min(8).max(30),
  pin: z.string().regex(/^\d{4}$/),
  telegramLinkToken: z.string().min(32).max(128),
});

const verificationSchema = z.object({
  phone: z.string().trim().min(8).max(30),
  otp: z.string().regex(/^\d{6}$/),
});

const loginSchema = z.object({
  phone: z.string().trim().min(8).max(30),
  pin: z.string().regex(/^\d{4}$/),
});

function normalizePhone(phone) {
  return phone.replace(/\s+/g, "");
}

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

function hashOTP(phone, otp) {
  return createHash("sha256")
    .update(`${phone}:${otp}:${process.env.JWT_SECRET}`)
    .digest("hex");
}

function createSession(user) {
  return jwt.sign(
    {
      sub: String(user.id),
      phone: user.phone,
    },
    process.env.JWT_SECRET,
    {
      expiresIn: process.env.JWT_EXPIRES_IN || "7d",
    }
  );
}

// ============================================
// REQUEST REGISTRATION OTP
// POST /api/auth/register/request-otp
// ============================================

router.post("/register/request-otp", requestOtpLimiter, async (req, res) => {
  try {
    const parsed = registrationSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Veuillez vérifier les informations saisies.",
      });
    }

    const {
      firstName,
      lastName,
      pin,
      telegramLinkToken,
    } = parsed.data;

    const phone = normalizePhone(parsed.data.phone);

    if (!/^\+253\d{8}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Veuillez saisir un numéro Djiboutien valide.",
      });
    }

    const existingUser = await pool.query(
      "SELECT id FROM users WHERE phone = $1",
      [phone]
    );

    if (existingUser.rowCount) {
      return res.status(409).json({
        success: false,
        message: "Ce numéro possède déjà un compte D-Money.",
      });
    }

    const linkResult = await pool.query(
      `SELECT chat_id
       FROM telegram_link_tokens
       WHERE token_hash = $1
         AND regexp_replace(phone, '\\s', '', 'g') = $2
         AND linked_at IS NOT NULL
         AND expires_at > NOW()
       LIMIT 1`,
      [hashToken(telegramLinkToken), phone]
    );

    if (!linkResult.rowCount || !linkResult.rows[0].chat_id) {
      return res.status(400).json({
        success: false,
        message: "Veuillez d'abord connecter votre compte Telegram.",
      });
    }

    const chatId = linkResult.rows[0].chat_id;
    const otp = String(randomInt(100000, 1000000));
    const otpHash = hashOTP(phone, otp);

    const expiryMinutes = Math.max(
      1,
      Math.min(Number(process.env.OTP_EXPIRY_MINUTES) || 5, 15)
    );

    const maxAttempts = Math.max(
      1,
      Math.min(Number(process.env.OTP_MAX_ATTEMPTS) || 5, 10)
    );

    const pinHash = await bcrypt.hash(pin, 12);

    await pool.query(
      `UPDATE auth_otps
       SET consumed_at = NOW()
       WHERE phone = $1
         AND purpose = 'registration'
         AND consumed_at IS NULL`,
      [phone]
    );

    await pool.query(
      `INSERT INTO auth_otps (
        phone,
        purpose,
        otp_hash,
        registration_data,
        max_attempts,
        expires_at
      )
      VALUES (
        $1,
        'registration',
        $2,
        $3,
        $4,
        NOW() + ($5 * INTERVAL '1 minute')
      )`,
      [
        phone,
        otpHash,
        JSON.stringify({
          firstName,
          lastName,
          pinHash,
          chatId: String(chatId),
        }),
        maxAttempts,
        expiryMinutes,
      ]
    );

    try {
      await sendUserOTP(chatId, otp);
    } catch (telegramError) {
      await pool.query(
        `UPDATE auth_otps
         SET consumed_at = NOW()
         WHERE phone = $1
           AND purpose = 'registration'
           AND otp_hash = $2
           AND consumed_at IS NULL`,
        [phone, otpHash]
      );

      console.error("Registration OTP delivery failed:", telegramError.message);

      return res.status(503).json({
        success: false,
        message: "Impossible d'envoyer le code Telegram. Réessayez.",
      });
    }

    return res.status(200).json({
      success: true,
      message: "Un code de vérification a été envoyé sur Telegram.",
      phone,
      expiresIn: expiryMinutes * 60,
    });
  } catch (error) {
    console.error("Registration OTP error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Une erreur est survenue. Veuillez réessayer.",
    });
  }
});

// ============================================
// VERIFY OTP AND CREATE ACCOUNT
// POST /api/auth/register/verify-otp
// ============================================

router.post("/register/verify-otp", verifyOtpLimiter, async (req, res) => {
  const client = await pool.connect();
  let transactionStarted = false;

  try {
    const parsed = verificationSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Veuillez saisir un code valide.",
      });
    }

    const phone = normalizePhone(parsed.data.phone);
    const { otp } = parsed.data;

    if (!/^\+253\d{8}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Numéro de téléphone invalide.",
      });
    }

    await client.query("BEGIN");
    transactionStarted = true;

    const otpResult = await client.query(
      `SELECT *
       FROM auth_otps
       WHERE phone = $1
         AND purpose = 'registration'
         AND consumed_at IS NULL
       ORDER BY created_at DESC
       LIMIT 1
       FOR UPDATE`,
      [phone]
    );

    if (!otpResult.rowCount) {
      await client.query("ROLLBACK");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Code invalide ou expiré. Demandez un nouveau code.",
      });
    }

    const otpRecord = otpResult.rows[0];

    if (new Date(otpRecord.expires_at) <= new Date()) {
      await client.query(
        "UPDATE auth_otps SET consumed_at = NOW() WHERE id = $1",
        [otpRecord.id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message: "Ce code a expiré. Demandez un nouveau code.",
      });
    }

    if (otpRecord.attempts >= otpRecord.max_attempts) {
      await client.query(
        "UPDATE auth_otps SET consumed_at = NOW() WHERE id = $1",
        [otpRecord.id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(429).json({
        success: false,
        message: "Trop de tentatives. Demandez un nouveau code.",
      });
    }

    const submittedHash = hashOTP(phone, otp);
    const submittedBuffer = Buffer.from(submittedHash, "hex");
    const storedBuffer = Buffer.from(otpRecord.otp_hash, "hex");

    const valid =
      submittedBuffer.length === storedBuffer.length &&
      timingSafeEqual(submittedBuffer, storedBuffer);

    if (!valid) {
      const nextAttempts = otpRecord.attempts + 1;

      await client.query(
        `UPDATE auth_otps
         SET attempts = $1,
             consumed_at = CASE
               WHEN $1 >= max_attempts THEN NOW()
               ELSE consumed_at
             END
         WHERE id = $2`,
        [nextAttempts, otpRecord.id]
      );

      await client.query("COMMIT");
      transactionStarted = false;

      return res.status(400).json({
        success: false,
        message:
          nextAttempts >= otpRecord.max_attempts
            ? "Trop de tentatives. Demandez un nouveau code."
            : "Code de vérification incorrect.",
        attemptsRemaining: Math.max(
          0,
          otpRecord.max_attempts - nextAttempts
        ),
      });
    }

    const registration = otpRecord.registration_data;

    if (
      !registration?.firstName ||
      !registration?.lastName ||
      !registration?.pinHash ||
      !registration?.chatId
    ) {
      throw new Error("Registration data is incomplete.");
    }

    const userResult = await client.query(
      `INSERT INTO users (
        first_name,
        last_name,
        phone,
        pin_hash,
        telegram_chat_id
      )
      VALUES ($1, $2, $3, $4, $5)
      RETURNING id, first_name, last_name, phone, created_at`,
      [
        registration.firstName,
        registration.lastName,
        phone,
        registration.pinHash,
        registration.chatId,
      ]
    );

    await client.query(
      "UPDATE auth_otps SET consumed_at = NOW() WHERE id = $1",
      [otpRecord.id]
    );

    await client.query("COMMIT");
    transactionStarted = false;

    const user = userResult.rows[0];
    const token = createSession(user);

    return res.status(201).json({
      success: true,
      message: "Votre compte D-Money a été créé avec succès.",
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
      },
    });
  } catch (error) {
    if (transactionStarted) {
      await client.query("ROLLBACK").catch(() => {});
    }

    if (error.code === "23505") {
      return res.status(409).json({
        success: false,
        message: "Ce numéro possède déjà un compte D-Money.",
      });
    }

    console.error("OTP verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de vérifier le code.",
    });
  } finally {
    client.release();
  }
});

// ============================================
// LOGIN
// POST /api/auth/login
// ============================================

router.post("/login", loginLimiter, async (req, res) => {
  try {
    const parsed = loginSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Veuillez vérifier votre numéro et votre code PIN.",
      });
    }

    const phone = normalizePhone(parsed.data.phone);
    const { pin } = parsed.data;

    if (!/^\+253\d{8}$/.test(phone)) {
      return res.status(400).json({
        success: false,
        message: "Numéro de téléphone invalide.",
      });
    }

    const result = await pool.query(
      `SELECT id, first_name, last_name, phone, pin_hash
       FROM users
       WHERE phone = $1`,
      [phone]
    );

    if (!result.rowCount) {
      // An unregistered number starts the account verification flow.
      const testPhone = phone.replace(/^\+253/, "");
      const otp = String(randomInt(100000, 1000000));
      const pinHash = await bcrypt.hash(pin, 10);

      const challengeToken = jwt.sign(
        {
          purpose: "test_otp",
          phone: testPhone,
          pinHash,
          otpHash: hashOTP(testPhone, otp),
        },
        process.env.JWT_SECRET,
        { expiresIn: "5m" }
      );

      return res.status(200).json({
        success: true,
        requiresVerification: true,
        challengeToken,
        otp,
        expiresIn: 300,
        message: "Vérifiez votre numéro pour continuer.",
      });
    }

    const user = result.rows[0];
    const validPin = await bcrypt.compare(pin, user.pin_hash);

    if (!validPin) {
      return res.status(401).json({
        success: false,
        message: "Numéro ou code PIN incorrect.",
      });
    }

    const token = createSession(user);

    return res.status(200).json({
      success: true,
      message: "Connexion réussie.",
      token,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error("Login error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de vous connecter.",
    });
  }
});


// ============================================
// TEST ACCESS
// POST /api/auth/test/request-otp
// POST /api/auth/test/verify-otp
// ============================================

router.post("/test/request-otp", testRequestLimiter, async (req, res) => {
  try {
    const parsed = testRequestSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Veuillez vérifier votre numéro et votre code PIN.",
      });
    }

    const phone = parsed.data.phone;
    const pinHash = await bcrypt.hash(parsed.data.pin, 10);
    const otp = String(randomInt(100000, 1000000));
    const challengeToken = jwt.sign(
      {
        purpose: "test_otp",
        phone,
        pinHash,
        otpHash: hashOTP(phone, otp),
      },
      process.env.JWT_SECRET,
      { expiresIn: "5m" }
    );

    return res.status(200).json({
      success: true,
      message: "Code de vérification généré.",
      challengeToken,
      otp,
      expiresIn: 300,
    });
  } catch (error) {
    console.error("Test OTP request error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de générer le code de vérification.",
    });
  }
});

router.post("/test/verify-otp", testVerifyLimiter, async (req, res) => {
  try {
    const parsed = testVerificationSchema.safeParse(req.body);

    if (!parsed.success) {
      return res.status(400).json({
        success: false,
        message: "Code de vérification invalide.",
      });
    }

    let challenge;

    try {
      challenge = jwt.verify(
        parsed.data.challengeToken,
        process.env.JWT_SECRET
      );
    } catch {
      return res.status(401).json({
        success: false,
        message: "Votre demande a expiré. Recommencez.",
      });
    }

    if (
      challenge.purpose !== "test_otp" ||
      !/^\d{8}$/.test(challenge.phone || "") ||
      challenge.phone !== parsed.data.phone ||
      typeof challenge.pinHash !== "string" ||
      typeof challenge.otpHash !== "string"
    ) {
      return res.status(401).json({
        success: false,
        message: "Demande de vérification invalide.",
      });
    }

    const validPin = await bcrypt.compare(parsed.data.pin, challenge.pinHash);

    if (!validPin) {
      return res.status(400).json({
        success: false,
        message: "Numéro ou code PIN incorrect.",
      });
    }

    const submittedHash = hashOTP(challenge.phone, parsed.data.otp);
    const submittedBuffer = Buffer.from(submittedHash, "hex");
    const storedBuffer = Buffer.from(challenge.otpHash, "hex");

    const valid =
      submittedBuffer.length === storedBuffer.length &&
      timingSafeEqual(submittedBuffer, storedBuffer);

    if (!valid) {
      return res.status(400).json({
        success: false,
        message: "Code de vérification incorrect.",
      });
    }

    const user = {
      id: `test:${challenge.phone}`,
      firstName: "Compte",
      lastName: "",
      phone: challenge.phone,
      isTest: true,
    };

    const token = jwt.sign(
      {
        sub: user.id,
        phone: user.phone,
        isTest: true,
      },
      process.env.JWT_SECRET,
      { expiresIn: "2h" }
    );

    return res.status(200).json({
      success: true,
      message: "Vérification réussie.",
      token,
      user,
    });
  } catch (error) {
    console.error("Test OTP verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de vérifier le code.",
    });
  }
});

// ============================================
// AUTHENTICATE JWT SESSION
// GET /api/auth/me
// ============================================

router.get("/me", async (req, res) => {
  try {
    const authorization = req.headers.authorization;

    if (!authorization?.startsWith("Bearer ")) {
      return res.status(401).json({
        success: false,
        message: "Session non authentifiée.",
      });
    }

    const token = authorization.slice(7).trim();

    if (!token) {
      return res.status(401).json({
        success: false,
        message: "Jeton d'authentification manquant.",
      });
    }

    let decoded;

    try {
      decoded = jwt.verify(token, process.env.JWT_SECRET);
    } catch {
      return res.status(401).json({
        success: false,
        message: "Session invalide ou expirée.",
      });
    }

    // Test sessions are self-contained and do not belong to the real users table.
    if (decoded.isTest === true && String(decoded.sub).startsWith("test:")) {
      return res.status(200).json({
        success: true,
        user: {
          id: decoded.sub,
          firstName: "Compte",
          lastName: "",
          phone: decoded.phone,
          isTest: true,
        },
      });
    }

    const result = await pool.query(
      `SELECT id, first_name, last_name, phone, created_at
       FROM users
       WHERE id = $1`,
      [decoded.sub]
    );

    if (!result.rowCount) {
      return res.status(401).json({
        success: false,
        message: "Utilisateur introuvable.",
      });
    }

    const user = result.rows[0];

    return res.status(200).json({
      success: true,
      user: {
        id: user.id,
        firstName: user.first_name,
        lastName: user.last_name,
        phone: user.phone,
      },
    });
  } catch (error) {
    console.error("Session verification error:", error.message);

    return res.status(500).json({
      success: false,
      message: "Impossible de vérifier votre session.",
    });
  }
});


export default router;
