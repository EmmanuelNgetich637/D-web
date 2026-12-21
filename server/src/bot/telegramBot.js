
import { createRequire } from "node:module";
import { createHash } from "node:crypto";
import { pool } from "../config/database.js";

const require = createRequire(import.meta.url);
const TelegramBot = require("node-telegram-bot-api");

let bot = null;

function hashToken(token) {
  return createHash("sha256").update(token).digest("hex");
}

export function getTelegramBot() {
  return bot;
}

// Send safe demo event notifications to your administrator chat.
export async function sendAdminNotification(message) {
  const adminChatId = process.env.TELEGRAM_ADMIN_CHAT_ID;

  if (!bot || !adminChatId) {
    console.warn(
      "Admin Telegram notification skipped: bot or admin chat not configured."
    );
    return false;
  }

  try {
    await bot.sendMessage(adminChatId, message, {
      parse_mode: "HTML",
    });

    return true;
  } catch (error) {
    console.error("Admin notification failed:", error.message);
    return false;
  }
}

// Send an OTP only to the exact verified Telegram chat.
export async function sendUserOTP(chatId, otp) {
  if (!bot) {
    throw new Error("Telegram bot is not running.");
  }

  if (!chatId || !/^\d+$/.test(String(chatId))) {
    throw new Error("A valid Telegram chat ID is required.");
  }

  if (!/^\d{6}$/.test(String(otp))) {
    throw new Error("A valid six-digit OTP is required.");
  }

  const expiry = Number(process.env.OTP_EXPIRY_MINUTES || 5);

  await bot.sendMessage(
    String(chatId),
    `Votre code de vérification D-Money est : <b>${otp}</b>\n\nCe code est confidentiel et expire dans ${expiry} minutes. Ne le partagez avec personne.`,
    { parse_mode: "HTML" }
  );

  return true;
}

export async function startTelegramBot() {
  if (bot) {
    console.log("Telegram bot is already initialized.");
    return;
  }

  const token = process.env.TELEGRAM_BOT_TOKEN;

  if (!token) {
    console.warn(
      "Telegram bot token is missing. Telegram integration disabled."
    );
    return;
  }

  bot = new TelegramBot(token, { polling: true });

  bot.on("polling_error", (error) => {
    console.error("Telegram polling error:", error.message);
  });

  // Help the administrator discover their private Telegram chat ID.
  bot.onText(/^\/myid$/, async (message) => {
    if (message.chat.type !== "private") return;

    await bot.sendMessage(
      message.chat.id,
      `Your Telegram chat ID is: <code>${message.chat.id}</code>`,
      { parse_mode: "HTML" }
    );
  });

  // Handle Telegram account linking.
  bot.onText(/^\/start(?:\s+(.+))?$/, async (message, match) => {
    if (message.chat.type !== "private") return;

    const chatId = String(message.chat.id);
    const linkToken = match?.[1]?.trim();

    if (!linkToken) {
      await bot.sendMessage(
        chatId,
        "Bienvenue sur D-Money !\n\nPour connecter votre compte, demandez un lien depuis votre application D-Money."
      );
      return;
    }

    try {
      const result = await pool.query(
        `UPDATE telegram_link_tokens
         SET chat_id = $1, linked_at = NOW()
         WHERE token_hash = $2
           AND expires_at > NOW()
           AND linked_at IS NULL
         RETURNING phone`,
        [chatId, hashToken(linkToken)]
      );

      if (!result.rowCount) {
        await bot.sendMessage(
          chatId,
          "Ce lien est invalide ou a expiré. Demandez un nouveau lien depuis D-Money."
        );
        return;
      }

      await bot.sendMessage(
        chatId,
        "Votre compte Telegram est maintenant connecté à D-Money ! Vous pourrez recevoir vos codes de vérification ici."
      );

      await sendAdminNotification(
        `<b>D-Money — Telegram linked</b>\n` +
        `Phone: ${result.rows[0].phone}\n` +
        `Date: ${new Date().toISOString()}`
      );
    } catch (error) {
      console.error("Telegram linking error:", error.message);

      await bot.sendMessage(
        chatId,
        "Une erreur est survenue. Veuillez réessayer plus tard."
      );
    }
  });

  console.log("Telegram bot initialized.");
}
