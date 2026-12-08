"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import {
  GEMINI_IMAGE_MODEL_PRESETS,
  GEMINI_TEXT_MODEL_PRESETS,
} from "@/lib/constants";
import { Bot, CheckCircle2, Loader2, Play, Radar, RefreshCw, Save, Send } from "lucide-react";

interface DetectedChat {
  id: string;
  type: string;
  label: string;
}

interface ModelOption {
  id: string;
  label: string;
}

export default function SettingsPage() {
  const [form, setForm] = useState({
    siteName: "THE AVS CHRONICLE",
    tagline: "",
    edition: "INDIA & WORLD EDITION",
    autoPilot: false,
    autoSendTelegram: true,
    breakingTickerEnabled: true,
    telegramBotToken: "",
    telegramBotTokenMasked: "",
    telegramChatId: "",
    geminiApiKey: "",
    geminiApiKeyMasked: "",
    geminiModel: "gemini-2.5-flash",
    imageModel: "imagen-3.0-generate-002",
    cronIntervalMinutes: 60,
  });
  const [saving, setSaving] = useState(false);
  const [testingTg, setTestingTg] = useState(false);
  const [detectingTg, setDetectingTg] = useState(false);
  const [detectedChats, setDetectedChats] = useState<DetectedChat[]>([]);
  const [fetchingModels, setFetchingModels] = useState(false);
  const [textModelOptions, setTextModelOptions] = useState<ModelOption[]>(
    GEMINI_TEXT_MODEL_PRESETS
  );
  const [imageModelOptions, setImageModelOptions] = useState<ModelOption[]>(
    GEMINI_IMAGE_MODEL_PRESETS
  );
  const [runningCron, setRunningCron] = useState(false);
  const [notice, setNotice] = useState<string | null>(null);

  const loadSettings = useCallback(async () => {
    const res = await fetch("/api/settings");
    const data = await res.json();
    if (data.settings) {
      setForm((prev) => ({
        ...prev,
        ...data.settings,
        telegramBotToken: "",
        geminiApiKey: "",
      }));
    }
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadSettings();
    })();
    return () => {
      active = false;
    };
  }, [loadSettings]);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setSaving(true);
    setNotice(null);
    try {
      const res = await fetch("/api/settings", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setNotice("Operations settings saved.");
        await loadSettings();
      }
    } finally {
      setSaving(false);
    }
  };

  const handleTestTelegram = async () => {
    setTestingTg(true);
    setNotice(null);
    try {
      const res = await fetch("/api/telegram/test", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegramBotToken: form.telegramBotToken,
          telegramChatId: form.telegramChatId,
        }),
      });
      const data = await res.json();
      setNotice(data.message || (res.ok ? "Telegram connected!" : "Telegram test failed."));
    } finally {
      setTestingTg(false);
    }
  };

  const handleDetectChats = async () => {
    setDetectingTg(true);
    setNotice(null);
    setDetectedChats([]);
    try {
      const res = await fetch("/api/telegram/detect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          telegramBotToken: form.telegramBotToken,
        }),
      });
      const data = await res.json();
      setDetectedChats(data.chats || []);
      setNotice(data.message || "Finished scanning bot updates.");
    } finally {
      setDetectingTg(false);
    }
  };

  const handleFetchGeminiModels = async () => {
    setFetchingModels(true);
    setNotice(null);
    try {
      const res = await fetch("/api/gemini/models", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ geminiApiKey: form.geminiApiKey }),
      });
      const data = await res.json();
      if (!res.ok) {
        setNotice(data.error || "Failed to fetch Gemini models.");
        return;
      }

      const fetchedText: ModelOption[] = (data.textModels || []).map(
        (m: { id: string; displayName: string; isFlashOrLite: boolean }) => ({
          id: m.id,
          label: `${m.id}${m.isFlashOrLite ? " (Flash/Lite)" : ""} — ${m.displayName}`,
        })
      );
      const fetchedImg: ModelOption[] = (data.imageModels || []).map(
        (m: { id: string; displayName: string }) => ({
          id: m.id,
          label: `${m.id} — ${m.displayName}`,
        })
      );

      if (fetchedText.length > 0) setTextModelOptions(fetchedText);
      if (fetchedImg.length > 0) setImageModelOptions(fetchedImg);
      setNotice(
        `Fetched ${fetchedText.length} text model(s) and ${fetchedImg.length} image option(s) directly from your Gemini API key.`
      );
    } finally {
      setFetchingModels(false);
    }
  };

  const handleRunCronNow = async () => {
    setRunningCron(true);
    setNotice(null);
    try {
      const res = await fetch("/api/cron/run", { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setNotice(
          `Scheduled sweep finished: ran ${data.executedParameters} active parameter profile(s).`
        );
      } else {
        setNotice(`Cron sweep failed: ${data.error}`);
      }
    } finally {
      setRunningCron(false);
    }
  };

  return (
    <AdminShell
      title="Operations & Integrations"
      subtitle="Control Auto-Pilot publishing, Telegram Bot delivery, Gemini AI models, and portal masthead identity."
      autoPilot={form.autoPilot}
    >
      {notice && (
        <div className="mb-5 bg-blue-50 border border-blue-200 text-blue-900 px-4 py-3 rounded-md text-xs sm:text-sm flex items-center gap-2">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      <form onSubmit={handleSave} className="space-y-6">
        {/* Automation & Publishing Mode */}
        <section className="bg-white border border-gray-200 rounded-md p-5">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] mb-4">
            Workflow Automation Controls
          </h3>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <label className="flex items-start gap-3 p-3 border border-gray-200 rounded bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoPilot}
                onChange={(e) => setForm({ ...form, autoPilot: e.target.checked })}
                className="mt-1"
              />
              <div>
                <span className="font-bold text-[#111827] block">Auto-Pilot Mode</span>
                <span className="text-xs text-gray-500">
                  Publish researched articles straight to the live website. Turn OFF for Draft
                  review first.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 border border-gray-200 rounded bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={form.autoSendTelegram}
                onChange={(e) => setForm({ ...form, autoSendTelegram: e.target.checked })}
                className="mt-1"
              />
              <div>
                <span className="font-bold text-[#111827] block">Auto-Send to Telegram</span>
                <span className="text-xs text-gray-500">
                  Deliver photo + headline + WhatsApp copy to your Telegram bot automatically.
                </span>
              </div>
            </label>

            <label className="flex items-start gap-3 p-3 border border-gray-200 rounded bg-gray-50 cursor-pointer">
              <input
                type="checkbox"
                checked={form.breakingTickerEnabled}
                onChange={(e) => setForm({ ...form, breakingTickerEnabled: e.target.checked })}
                className="mt-1"
              />
              <div>
                <span className="font-bold text-[#111827] block">Breaking Wire Ticker</span>
                <span className="text-xs text-gray-500">
                  Show crimson breaking news bar below the portal navigation menu.
                </span>
              </div>
            </label>
          </div>
        </section>

        {/* Telegram Bot Setup */}
        <section className="bg-white border border-gray-200 rounded-md p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <Send className="w-4 h-4 text-sky-600" />
              Telegram Bot Integration
            </h3>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                disabled={detectingTg}
                onClick={() => void handleDetectChats()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-slate-800 hover:bg-slate-900 text-white text-xs font-bold rounded-sm cursor-pointer"
              >
                {detectingTg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Radar className="w-3.5 h-3.5" />
                )}
                Detect My Chat ID
              </button>
              <button
                type="button"
                disabled={testingTg}
                onClick={() => void handleTestTelegram()}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-sky-600 hover:bg-sky-700 text-white text-xs font-bold rounded-sm cursor-pointer"
              >
                {testingTg ? (
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                Test Telegram Bot
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Telegram Bot Token{" "}
                {form.telegramBotTokenMasked && (
                  <span className="text-emerald-700 font-normal">
                    (Current: {form.telegramBotTokenMasked})
                  </span>
                )}
              </label>
              <input
                type="password"
                value={form.telegramBotToken}
                onChange={(e) => setForm({ ...form, telegramBotToken: e.target.value })}
                placeholder="Paste new bot token from @BotFather (leave blank to keep current)"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Telegram Chat ID or Channel (@username)
              </label>
              <input
                type="text"
                value={form.telegramChatId}
                onChange={(e) => setForm({ ...form, telegramChatId: e.target.value })}
                placeholder="e.g. 123456789 or @your_news_channel"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>

          {detectedChats.length > 0 && (
            <div className="mt-3 p-3 bg-sky-50 border border-sky-200 rounded text-xs">
              <span className="font-bold text-sky-900 block mb-2">
                Detected Telegram Chats (click to select):
              </span>
              <div className="flex flex-wrap gap-2">
                {detectedChats.map((c) => (
                  <button
                    key={c.id}
                    type="button"
                    onClick={() => {
                      setForm({ ...form, telegramChatId: c.id });
                      setNotice(`Selected Chat ID ${c.id} (${c.label}). Click "Test Telegram Bot" and "Save All Settings".`);
                    }}
                    className="px-2.5 py-1 bg-white border border-sky-300 hover:bg-sky-100 rounded text-sky-900 font-medium cursor-pointer"
                  >
                    {c.label} [{c.type}] — <code>{c.id}</code>
                  </button>
                ))}
              </div>
            </div>
          )}

          <p className="mt-3 text-xs text-gray-500">
            <strong>Important:</strong> Do not enter <code>@avsvistabot</code> (the bot&apos;s own
            username) in Chat ID — a bot cannot message itself. Instead, open Telegram, send{" "}
            <code>/start</code> to your bot, and click <strong>Detect My Chat ID</strong> above (or
            enter a Telegram Channel <code>@channel_username</code> where your bot is an Admin).
          </p>
        </section>

        {/* Gemini AI Configuration */}
        <section className="bg-white border border-gray-200 rounded-md p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] flex items-center gap-2">
              <Bot className="w-4 h-4 text-[#B91C1C]" />
              Google Gemini AI Engine
            </h3>
            <button
              type="button"
              disabled={fetchingModels}
              onClick={() => void handleFetchGeminiModels()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#133B5C] hover:bg-[#0F2E48] text-white text-xs font-bold rounded-sm cursor-pointer"
            >
              {fetchingModels ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <RefreshCw className="w-3.5 h-3.5" />
              )}
              Fetch Live Models from Key
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Gemini API Key{" "}
                {form.geminiApiKeyMasked && (
                  <span className="text-emerald-700 font-normal">
                    (Current: {form.geminiApiKeyMasked})
                  </span>
                )}
              </label>
              <input
                type="password"
                value={form.geminiApiKey}
                onChange={(e) => setForm({ ...form, geminiApiKey: e.target.value })}
                placeholder="Paste Gemini API key (leave blank to keep current)"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Editorial Text Model (Free Tier Options)
              </label>
              <select
                value={
                  textModelOptions.some((o) => o.id === form.geminiModel)
                    ? form.geminiModel
                    : "__custom__"
                }
                onChange={(e) => {
                  if (e.target.value !== "__custom__") {
                    setForm({ ...form, geminiModel: e.target.value });
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white mb-1.5"
              >
                {textModelOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
                {!textModelOptions.some((o) => o.id === form.geminiModel) && (
                  <option value="__custom__">Custom: {form.geminiModel}</option>
                )}
              </select>
              <input
                type="text"
                value={form.geminiModel}
                onChange={(e) => setForm({ ...form, geminiModel: e.target.value })}
                placeholder="Or type exact model ID"
                className="w-full px-3 py-1.5 border border-gray-200 rounded text-xs text-gray-600"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Image Generation Option
              </label>
              <select
                value={
                  imageModelOptions.some((o) => o.id === form.imageModel)
                    ? form.imageModel
                    : "__custom__"
                }
                onChange={(e) => {
                  if (e.target.value !== "__custom__") {
                    setForm({ ...form, imageModel: e.target.value });
                  }
                }}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white mb-1.5"
              >
                {imageModelOptions.map((opt) => (
                  <option key={opt.id} value={opt.id}>
                    {opt.label}
                  </option>
                ))}
                {!imageModelOptions.some((o) => o.id === form.imageModel) && (
                  <option value="__custom__">Custom: {form.imageModel}</option>
                )}
              </select>
              <input
                type="text"
                value={form.imageModel}
                onChange={(e) => setForm({ ...form, imageModel: e.target.value })}
                placeholder="Or type exact model ID"
                className="w-full px-3 py-1.5 border border-gray-200 rounded text-xs text-gray-600"
              />
            </div>
          </div>

          <p className="mt-3 text-xs text-gray-500">
            <strong>Free Tier Note:</strong> Gemini Flash &amp; Flash-Lite text models (such as{" "}
            <code>gemini-3.8-flash</code> and <code>gemini-3.5-flash-lite</code>) work on the
            Google AI Studio Free Tier. Programmatic Gemini image generation models generally require
            a billing-enabled project; select <code>built-in-editorial-card</code> for 100% free
            broadsheet graphics &amp; Telegram PNGs.
          </p>
        </section>

        {/* Website Masthead & Scheduled Sweep */}
        <section className="bg-white border border-gray-200 rounded-md p-5">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
              Portal Masthead &amp; Cron Sweep
            </h3>
            <button
              type="button"
              disabled={runningCron}
              onClick={() => void handleRunCronNow()}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-gray-800 hover:bg-black text-white text-xs font-bold rounded-sm cursor-pointer"
            >
              {runningCron ? (
                <Loader2 className="w-3.5 h-3.5 animate-spin" />
              ) : (
                <Play className="w-3.5 h-3.5" />
              )}
              Run Scheduled Sweep Now
            </button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Masthead Name</label>
              <input
                type="text"
                value={form.siteName}
                onChange={(e) => setForm({ ...form, siteName: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Edition Label</label>
              <input
                type="text"
                value={form.edition}
                onChange={(e) => setForm({ ...form, edition: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Recommended Cron Interval (mins)
              </label>
              <input
                type="number"
                min={5}
                value={form.cronIntervalMinutes}
                onChange={(e) =>
                  setForm({ ...form, cronIntervalMinutes: Number(e.target.value) || 60 })
                }
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>
          </div>

          <div className="mt-4 text-xs sm:text-sm">
            <label className="block font-semibold text-gray-700 mb-1">Tagline</label>
            <input
              type="text"
              value={form.tagline}
              onChange={(e) => setForm({ ...form, tagline: e.target.value })}
              className="w-full px-3 py-2 border border-gray-300 rounded-md"
            />
          </div>
        </section>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={saving}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] text-white text-sm font-bold uppercase tracking-wider rounded-md cursor-pointer"
          >
            {saving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            Save All Settings
          </button>
        </div>
      </form>
    </AdminShell>
  );
}
