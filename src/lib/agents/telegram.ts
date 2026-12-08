import fs from "fs/promises";
import path from "path";
import { safeExternalFetch } from "../security";
import { RuntimeConfig } from "../settings";
import { InMemoryPhoto } from "./media";

function escapeTelegramHtml(text: string): string {
  return text.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
}

async function resolveTelegramPhotoFile(
  imageUrl?: string | null,
  overridePhoto?: InMemoryPhoto
): Promise<InMemoryPhoto | null> {
  if (overridePhoto) return overridePhoto;

  if (imageUrl && imageUrl.startsWith("https://")) {
    const targetUrl = imageUrl.endsWith(".svg") ? imageUrl.replace(/\.svg$/, "-tg.png") : imageUrl;
    try {
      const { response: res, buffer } = await safeExternalFetch(targetUrl, {
        timeoutMs: 6000,
        maxBytes: 5 * 1024 * 1024,
      });
      if (res.ok && buffer.byteLength > 0) {
        const ct = (res.headers.get("content-type") || "image/jpeg").toLowerCase();
        return {
          buffer,
          filename: path.basename(new URL(targetUrl).pathname) || "news-photo.jpg",
          mime: ct.includes("png") ? "image/png" : "image/jpeg",
        };
      }
    } catch {
      // Fall through to local lookup
    }
  }

  if (imageUrl && imageUrl.startsWith("/uploads/")) {
    const cleanRel = imageUrl.replace(/^\/+/, "");
    const absPath = path.join(process.cwd(), "public", cleanRel);
    const targetPath = cleanRel.endsWith(".svg") ? absPath.replace(/\.svg$/, "-tg.png") : absPath;
    try {
      const buf = await fs.readFile(targetPath);
      const ext = path.extname(targetPath).toLowerCase();
      return {
        buffer: buf,
        filename: path.basename(targetPath),
        mime: ext === ".jpg" || ext === ".jpeg" ? "image/jpeg" : "image/png",
      };
    } catch {
      return null;
    }
  }

  return null;
}

export async function testTelegramBot(botToken: string, chatId: string): Promise<{
  ok: boolean;
  botUsername?: string;
  message: string;
}> {
  if (!botToken || !chatId) {
    return { ok: false, message: "Both Telegram Bot Token and Chat ID are required." };
  }

  try {
    const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
    const meJson = await meRes.json();
    if (!meJson.ok) {
      return { ok: false, message: `Invalid Bot Token: ${meJson.description || "Unauthorized"}` };
    }

    const botUsername = meJson.result?.username || "NewsBot";
    if (chatId.replace(/^@/, "").toLowerCase() === botUsername.toLowerCase()) {
      return {
        ok: false,
        botUsername,
        message: `Bot verified (@${botUsername}), but "${chatId}" is the bot's own username! Enter YOUR numeric Chat ID (send /start to @${botUsername} and click "Detect My Chat ID") or a public @channel_username where @${botUsername} is an Admin.`,
      };
    }

    const sendRes = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        chat_id: chatId,
        parse_mode: "HTML",
        text: [
          `✅ <b>AVS Newsroom Bot Connected</b>`,
          ``,
          `Bot: @${escapeTelegramHtml(botUsername)}`,
          `Status: Ready to deliver AI-researched articles, editorial images, and WhatsApp share cards.`,
        ].join("\n"),
      }),
    });
    const sendJson = await sendRes.json();
    if (!sendJson.ok) {
      return {
        ok: false,
        botUsername,
        message: `Bot verified (@${botUsername}), but failed to message Chat ID ${chatId}: ${sendJson.description}`,
      };
    }

    return {
      ok: true,
      botUsername,
      message: `Connected to @${botUsername} and delivered test message to chat ${chatId}.`,
    };
  } catch (err) {
    return {
      ok: false,
      message: err instanceof Error ? err.message : "Network error reaching Telegram API",
    };
  }
}

export interface DetectedTelegramChat {
  id: string;
  type: string;
  label: string;
}

export async function detectTelegramChats(botToken: string): Promise<{
  ok: boolean;
  botUsername?: string;
  chats: DetectedTelegramChat[];
  message: string;
}> {
  if (!botToken) {
    return { ok: false, chats: [], message: "Enter your Telegram Bot Token first." };
  }

  try {
    const meRes = await fetch(`https://api.telegram.org/bot${botToken}/getMe`);
    const meJson = await meRes.json();
    if (!meJson.ok) {
      return {
        ok: false,
        chats: [],
        message: `Invalid Bot Token: ${meJson.description || "Unauthorized"}`,
      };
    }

    const botUsername = meJson.result?.username || "NewsBot";
    const updatesRes = await fetch(`https://api.telegram.org/bot${botToken}/getUpdates?limit=30`);
    const updatesJson = await updatesRes.json();
    if (!updatesJson.ok) {
      return {
        ok: false,
        botUsername,
        chats: [],
        message: `Failed to read updates: ${updatesJson.description || "Unknown error"}`,
      };
    }

    const map = new Map<string, DetectedTelegramChat>();
    const results = Array.isArray(updatesJson.result) ? updatesJson.result : [];
    for (const upd of results) {
      const chat =
        upd.message?.chat ||
        upd.channel_post?.chat ||
        upd.my_chat_member?.chat ||
        upd.callback_query?.message?.chat;
      if (chat && chat.id !== undefined) {
        const id = String(chat.id);
        const label =
          chat.title ||
          [chat.first_name, chat.last_name].filter(Boolean).join(" ") ||
          (chat.username ? `@${chat.username}` : `Chat ${id}`);
        map.set(id, {
          id,
          type: String(chat.type || "private"),
          label: chat.username && !label.includes(chat.username) ? `${label} (@${chat.username})` : label,
        });
      }
    }

    const chats = Array.from(map.values());
    if (chats.length === 0) {
      return {
        ok: false,
        botUsername,
        chats: [],
        message: `No recent messages found for @${botUsername}. Open Telegram, send "/start" to @${botUsername}, then click "Detect My Chat ID" again.`,
      };
    }

    return {
      ok: true,
      botUsername,
      chats,
      message: `Found ${chats.length} chat(s) for @${botUsername}. Click one below to fill your Chat ID, then click Save & Test.`,
    };
  } catch (err) {
    return {
      ok: false,
      chats: [],
      message: err instanceof Error ? err.message : "Network error reaching Telegram API",
    };
  }
}

export async function sendArticleToTelegram(
  article: {
    id: string;
    slug: string;
    title: string;
    summary: string;
    whatsappPost: string;
    category: string;
    dateline: string;
    status: string;
    isBreaking: boolean;
    imageUrl?: string | null;
    videoUrl?: string | null;
  },
  config: RuntimeConfig,
  overridePhoto?: InMemoryPhoto
): Promise<{ ok: boolean; messageId?: string; error?: string }> {
  if (!config.telegramBotToken || !config.telegramChatId) {
    return {
      ok: false,
      error: "Telegram Bot Token or Chat ID is not configured in Settings / .env.",
    };
  }

  const baseUrl = config.siteUrl || "http://localhost:3000";
  const articleUrl = `${baseUrl}/news/${article.slug}`;
  const statusBadge =
    article.status === "PUBLISHED" ? "🟢 LIVE ON PORTAL" : `🟡 ${article.status} (Awaiting Review)`;
  const prefix = article.isBreaking
    ? "🚨 <b>BREAKING DISPATCH</b>"
    : `📰 <b>${escapeTelegramHtml(article.category.toUpperCase())}</b>`;

  const videoLine = article.videoUrl
    ? `\n🎥 <a href="${escapeTelegramHtml(article.videoUrl)}">Watch Source Video</a>`
    : "";

  const rawCaption = [
    `${prefix} • ${escapeTelegramHtml(config.siteName)}`,
    ``,
    `<b>${escapeTelegramHtml(article.title)}</b>`,
    `📍 <i>${escapeTelegramHtml(article.dateline)}</i> | ${statusBadge}`,
    ``,
    `${escapeTelegramHtml(article.summary.slice(0, 420))}`,
    ``,
    `🔗 <a href="${articleUrl}">Read Full Analysis on Website</a>${videoLine}`,
  ].join("\n");

  const caption = rawCaption.slice(0, 1020);
  const photoFile = await resolveTelegramPhotoFile(article.imageUrl, overridePhoto);

  try {
    let telegramMessageId: string | undefined;

    // If direct MP4 video URL exists, try Telegram sendVideo first
    if (article.videoUrl && /\.mp4(\?|$)/i.test(article.videoUrl)) {
      const vidRes = await fetch(
        `https://api.telegram.org/bot${config.telegramBotToken}/sendVideo`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: config.telegramChatId,
            video: article.videoUrl,
            caption,
            parse_mode: "HTML",
          }),
        }
      );
      const vidJson = await vidRes.json();
      if (vidJson.ok) {
        telegramMessageId = String(vidJson.result?.message_id ?? "");
      }
    }

    if (!telegramMessageId && photoFile) {
      const form = new FormData();
      form.append("chat_id", config.telegramChatId);
      form.append("parse_mode", "HTML");
      form.append("caption", caption);
      form.append(
        "photo",
        new Blob([new Uint8Array(photoFile.buffer)], { type: photoFile.mime }),
        photoFile.filename
      );

      const photoRes = await fetch(
        `https://api.telegram.org/bot${config.telegramBotToken}/sendPhoto`,
        {
          method: "POST",
          body: form,
        }
      );
      const photoJson = await photoRes.json();
      if (!photoJson.ok) {
        return { ok: false, error: `Telegram sendPhoto failed: ${photoJson.description}` };
      }
      telegramMessageId = String(photoJson.result?.message_id ?? "");
    } else if (!telegramMessageId) {
      const msgRes = await fetch(
        `https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`,
        {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({
            chat_id: config.telegramChatId,
            parse_mode: "HTML",
            text: caption,
          }),
        }
      );
      const msgJson = await msgRes.json();
      if (!msgJson.ok) {
        return { ok: false, error: `Telegram sendMessage failed: ${msgJson.description}` };
      }
      telegramMessageId = String(msgJson.result?.message_id ?? "");
    }

    // Send WhatsApp ready-to-forward post as a clean follow-up message
    if (article.whatsappPost) {
      const waText = [
        `📲 <b>WhatsApp Ready-to-Forward Post</b> (tap to copy & share):`,
        ``,
        escapeTelegramHtml(article.whatsappPost),
      ].join("\n");

      await fetch(`https://api.telegram.org/bot${config.telegramBotToken}/sendMessage`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          chat_id: config.telegramChatId,
          parse_mode: "HTML",
          reply_to_message_id: telegramMessageId ? Number(telegramMessageId) : undefined,
          text: waText.slice(0, 4000),
          disable_web_page_preview: true,
        }),
      });
    }

    return { ok: true, messageId: telegramMessageId };
  } catch (err) {
    return {
      ok: false,
      error: err instanceof Error ? err.message : "Telegram API request failed",
    };
  }
}
