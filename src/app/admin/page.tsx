"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import {
  Activity,
  Bot,
  CheckCircle2,
  Clock,
  FileText,
  Loader2,
  Play,
  Send,
  Sliders,
  Sparkles,
  Terminal,
} from "lucide-react";

interface AgentLog {
  ts: string;
  agent: string;
  level: string;
  message: string;
}

interface AgentRunItem {
  id: string;
  triggerType: string;
  commandPrompt: string;
  status: string;
  currentStep: string;
  logs: string;
  articlesCreated: number;
  startedAt: string;
  articles: Array<{ id: string; title: string; slug: string; status: string }>;
}

interface CommandItem {
  id: string;
  command: string;
  response: string;
  status: string;
  createdAt: string;
  runId: string | null;
}

const QUICK_COMMANDS = [
  "Research today's Artificial Intelligence & Semiconductor policy news in India and Bengaluru, write 1 Business/Sci-Tech story, generate image and send to Telegram",
  "Run all active parameters",
  "Research global trade & diplomacy updates in Geneva and New Delhi, draft 1 World news story",
  "Publish all drafts",
  "Send latest story to Telegram",
];

export default function AdminDashboardPage() {
  const [command, setCommand] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [commands, setCommands] = useState<CommandItem[]>([]);
  const [runs, setRuns] = useState<AgentRunItem[]>([]);
  const [stats, setStats] = useState({
    published: 0,
    drafts: 0,
    parameters: 0,
    telegramSent: 0,
    autoPilot: false,
    hasGemini: false,
    hasTelegram: false,
  });

  const loadDashboard = useCallback(async () => {
    const [cmdRes, runRes, artRes, paramRes, setRes] = await Promise.all([
      fetch("/api/commands"),
      fetch("/api/runs"),
      fetch("/api/articles?status=ALL&limit=100"),
      fetch("/api/parameters"),
      fetch("/api/settings"),
    ]);

    const [cmdJson, runJson, artJson, paramJson, setJson] = await Promise.all([
      cmdRes.json(),
      runRes.json(),
      artRes.json(),
      paramRes.json(),
      setRes.json(),
    ]);

    setCommands(cmdJson.commands || []);
    setRuns(runJson.runs || []);

    const articles = artJson.articles || [];
    const params = paramJson.parameters || [];
    const settings = setJson.settings || {};

    setStats({
      published: articles.filter((a: { status: string }) => a.status === "PUBLISHED").length,
      drafts: articles.filter((a: { status: string }) => a.status === "DRAFT" || a.status === "IN_REVIEW").length,
      parameters: params.filter((p: { isActive: boolean }) => p.isActive).length,
      telegramSent: articles.filter((a: { telegramSentAt: string | null }) => Boolean(a.telegramSentAt)).length,
      autoPilot: Boolean(settings.autoPilot),
      hasGemini: Boolean(settings.hasGeminiApiKey),
      hasTelegram: Boolean(settings.hasTelegramBotToken && settings.telegramChatId),
    });
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadDashboard();
    })();
    return () => {
      active = false;
    };
  }, [loadDashboard]);

  const handleRunCommand = async (cmdText?: string) => {
    const payload = (cmdText ?? command).trim();
    if (!payload || submitting) return;
    setSubmitting(true);
    if (!cmdText) setCommand("");
    try {
      await fetch("/api/commands", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ command: payload }),
      });
      await loadDashboard();
    } finally {
      setSubmitting(false);
    }
  };

  const latestRun = runs[0];
  let latestLogs: AgentLog[] = [];
  if (latestRun?.logs) {
    try {
      latestLogs = JSON.parse(latestRun.logs);
    } catch {
      latestLogs = [];
    }
  }

  return (
    <AdminShell
      title="Agent Command Center"
      subtitle="Instruct your autonomous research, editorial framing, visual media, and Telegram distribution agents."
      autoPilot={stats.autoPilot}
    >
      {/* Setup Readiness Banner */}
      {(!stats.hasGemini || !stats.hasTelegram) && (
        <div className="mb-6 bg-amber-50 border border-amber-300 rounded-md p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="text-xs sm:text-sm text-amber-900">
            <strong>Phase 1 Setup Reminder:</strong>{" "}
            {!stats.hasGemini && "Gemini API key is not set (agents will run in RSS fallback mode). "}
            {!stats.hasTelegram && "Telegram Bot Token / Chat ID is not configured yet."}
          </div>
          <Link
            href="/admin/settings"
            className="px-3.5 py-1.5 bg-amber-900 hover:bg-amber-800 text-white text-xs font-bold uppercase tracking-wider rounded-sm"
          >
            Configure Keys in Settings →
          </Link>
        </div>
      )}

      {/* KPI Metrics */}
      <div className="grid grid-cols-2 lg:grid-cols-4 gap-4 mb-6">
        <div className="bg-white border border-gray-200 rounded-md p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase">
            <span>Published Stories</span>
            <FileText className="w-4 h-4 text-[#133B5C]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">{stats.published}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-md p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase">
            <span>Pending Drafts</span>
            <Clock className="w-4 h-4 text-amber-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">{stats.drafts}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-md p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase">
            <span>Active Beats</span>
            <Sliders className="w-4 h-4 text-[#B91C1C]" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">{stats.parameters}</p>
        </div>
        <div className="bg-white border border-gray-200 rounded-md p-4">
          <div className="flex items-center justify-between text-xs font-semibold text-gray-500 uppercase">
            <span>Telegram Dispatches</span>
            <Send className="w-4 h-4 text-sky-600" />
          </div>
          <p className="mt-2 text-3xl font-bold text-[#111827]">{stats.telegramSent}</p>
        </div>
      </div>

      {/* Natural Language Command Console */}
      <section className="bg-white border border-gray-200 rounded-md p-5 mb-6 shadow-xs">
        <div className="flex items-center gap-2 mb-3">
          <Terminal className="w-4 h-4 text-[#B91C1C]" />
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827]">
            Give Command to AI Agents
          </h3>
        </div>

        <form
          onSubmit={(e) => {
            e.preventDefault();
            void handleRunCommand();
          }}
          className="flex flex-col sm:flex-row gap-3"
        >
          <input
            type="text"
            value={command}
            onChange={(e) => setCommand(e.target.value)}
            placeholder="e.g. Research recent RBI policy and fintech developments in Mumbai, frame a Business report, and send to Telegram..."
            className="flex-1 px-4 py-2.5 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#133B5C]"
          />
          <button
            type="submit"
            disabled={submitting || !command.trim()}
            className="inline-flex items-center justify-center gap-2 px-5 py-2.5 bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 text-white text-sm font-semibold rounded-md transition-colors cursor-pointer"
          >
            {submitting ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Agents Running...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Execute Command
              </>
            )}
          </button>
        </form>

        <div className="mt-3 flex flex-wrap gap-2">
          {QUICK_COMMANDS.map((preset) => (
            <button
              key={preset}
              type="button"
              disabled={submitting}
              onClick={() => void handleRunCommand(preset)}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-xs text-gray-700 rounded-sm transition-colors cursor-pointer"
            >
              <Play className="w-3 h-3 text-[#133B5C]" />
              <span className="truncate max-w-xs">{preset}</span>
            </button>
          ))}
        </div>
      </section>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Latest Multi-Agent Pipeline Log */}
        <section className="lg:col-span-7 bg-[#0F172A] text-slate-100 rounded-md p-5">
          <div className="flex items-center justify-between border-b border-slate-800 pb-3 mb-4">
            <div className="flex items-center gap-2">
              <Activity className="w-4 h-4 text-emerald-400" />
              <h3 className="text-xs font-bold uppercase tracking-widest">
                Latest Multi-Agent Pipeline Trace
              </h3>
            </div>
            {latestRun && (
              <span
                className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                  latestRun.status === "COMPLETED"
                    ? "bg-emerald-900/60 text-emerald-300"
                    : latestRun.status === "FAILED"
                      ? "bg-red-900/60 text-red-300"
                      : "bg-amber-900/60 text-amber-300"
                }`}
              >
                {latestRun.status} ({latestRun.currentStep})
              </span>
            )}
          </div>

          {!latestRun ? (
            <p className="text-xs text-slate-400">
              No agent runs recorded yet. Execute a command above or run a parameter profile.
            </p>
          ) : (
            <>
              <p className="text-xs text-slate-300 mb-3">
                <strong className="text-white">Mission:</strong> {latestRun.commandPrompt}
              </p>
              <div className="space-y-2 max-h-80 overflow-y-auto pr-1 font-mono text-xs">
                {latestLogs.map((log, i) => (
                  <div key={i} className="flex items-start gap-2.5 bg-slate-900/80 p-2 rounded">
                    <span
                      className={`shrink-0 px-1.5 py-0.5 text-[10px] font-bold rounded ${
                        log.agent === "RESEARCH_AGENT"
                          ? "bg-blue-900 text-blue-200"
                          : log.agent === "WRITER_AGENT"
                            ? "bg-purple-900 text-purple-200"
                            : log.agent === "MEDIA_AGENT"
                              ? "bg-amber-900 text-amber-200"
                              : log.agent === "TELEGRAM_AGENT"
                                ? "bg-sky-900 text-sky-200"
                                : "bg-slate-700 text-slate-200"
                      }`}
                    >
                      {log.agent}
                    </span>
                    <span
                      className={
                        log.level === "error"
                          ? "text-red-300"
                          : log.level === "warn"
                            ? "text-amber-300"
                            : log.level === "success"
                              ? "text-emerald-300"
                              : "text-slate-200"
                      }
                    >
                      {log.message}
                    </span>
                  </div>
                ))}
              </div>

              {latestRun.articles.length > 0 && (
                <div className="mt-4 pt-3 border-t border-slate-800 space-y-1.5">
                  <p className="text-[11px] uppercase tracking-wider text-slate-400 font-bold">
                    Output Articles
                  </p>
                  {latestRun.articles.map((a) => (
                    <div key={a.id} className="flex items-center justify-between text-xs">
                      <Link
                        href={`/news/${a.slug}`}
                        className="text-sky-300 hover:underline truncate max-w-md"
                      >
                        {a.title}
                      </Link>
                      <span className="px-2 py-0.5 bg-slate-800 rounded text-[10px]">
                        {a.status}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </>
          )}
        </section>

        {/* Recent Command History */}
        <section className="lg:col-span-5 bg-white border border-gray-200 rounded-md p-5">
          <div className="flex items-center gap-2 border-b border-gray-200 pb-3 mb-4">
            <Bot className="w-4 h-4 text-[#133B5C]" />
            <h3 className="text-xs font-bold uppercase tracking-widest text-[#111827]">
              Command History
            </h3>
          </div>

          {commands.length === 0 ? (
            <p className="text-xs text-gray-500">No commands executed yet.</p>
          ) : (
            <div className="space-y-3 max-h-96 overflow-y-auto pr-1">
              {commands.map((cmd) => (
                <div key={cmd.id} className="border border-gray-200 rounded p-3 bg-gray-50">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-xs font-semibold text-[#111827]">{cmd.command}</span>
                    <CheckCircle2
                      className={`w-3.5 h-3.5 shrink-0 ${
                        cmd.status === "FAILED" ? "text-red-600" : "text-emerald-600"
                      }`}
                    />
                  </div>
                  <p className="mt-1.5 text-xs text-gray-600 leading-relaxed">{cmd.response}</p>
                </div>
              ))}
            </div>
          )}
        </section>
      </div>
    </AdminShell>
  );
}
