"use client";

import { useCallback, useEffect, useState } from "react";
import { AdminShell } from "@/components/AdminShell";
import { JOURNALISTIC_TONES, NEWS_CATEGORIES } from "@/lib/constants";
import { Loader2, Play, Plus, Power, Trash2 } from "lucide-react";

interface ParameterItem {
  id: string;
  name: string;
  description: string | null;
  topics: string;
  people: string;
  locations: string;
  keywords: string;
  excludeKeywords: string;
  category: string;
  tone: string;
  language: string;
  rssFeeds: string;
  maxArticlesPerRun: number;
  isActive: boolean;
  lastRunAt: string | null;
  _count?: { articles: number; runs: number };
}

const EMPTY_FORM = {
  name: "",
  description: "",
  topics: "",
  people: "",
  locations: "",
  keywords: "",
  excludeKeywords: "",
  category: "National",
  tone: JOURNALISTIC_TONES[0] as string,
  rssFeeds: "",
  maxArticlesPerRun: 2,
};

export default function ParametersPage() {
  const [parameters, setParameters] = useState<ParameterItem[]>([]);
  const [form, setForm] = useState(EMPTY_FORM);
  const [creating, setCreating] = useState(false);
  const [runningId, setRunningId] = useState<string | null>(null);
  const [banner, setBanner] = useState<string | null>(null);
  const [autoPilot, setAutoPilot] = useState(false);

  const loadData = useCallback(async () => {
    const [pRes, sRes] = await Promise.all([fetch("/api/parameters"), fetch("/api/settings")]);
    const [pJson, sJson] = await Promise.all([pRes.json(), sRes.json()]);
    setParameters(pJson.parameters || []);
    setAutoPilot(Boolean(sJson.settings?.autoPilot));
  }, []);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadData();
    })();
    return () => {
      active = false;
    };
  }, [loadData]);

  const handleCreate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim()) return;
    setCreating(true);
    setBanner(null);
    try {
      const res = await fetch("/api/parameters", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      if (res.ok) {
        setForm(EMPTY_FORM);
        setBanner("Created new research parameter profile.");
        await loadData();
      }
    } finally {
      setCreating(false);
    }
  };

  const handleToggleActive = async (item: ParameterItem) => {
    await fetch(`/api/parameters/${item.id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ isActive: !item.isActive }),
    });
    await loadData();
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/parameters/${id}`, { method: "DELETE" });
    await loadData();
  };

  const handleRunNow = async (item: ParameterItem) => {
    setRunningId(item.id);
    setBanner(null);
    try {
      const res = await fetch(`/api/parameters/${item.id}/run`, { method: "POST" });
      const data = await res.json();
      if (res.ok) {
        setBanner(
          `Executed "${item.name}": created ${data.articles?.length ?? 0} article(s). Check Editorial Queue or Telegram.`
        );
        await loadData();
      } else {
        setBanner(`Run failed: ${data.error || "Unknown error"}`);
      }
    } finally {
      setRunningId(null);
    }
  };

  return (
    <AdminShell
      title="Research Parameters"
      subtitle="Define topics, names of people, locations, keywords, and custom RSS feeds that your AI Research Agent monitors."
      autoPilot={autoPilot}
    >
      {banner && (
        <div className="mb-5 bg-blue-50 border border-blue-200 text-blue-900 text-xs sm:text-sm px-4 py-3 rounded-md">
          {banner}
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        {/* Create New Parameter Profile */}
        <section className="lg:col-span-5 bg-white border border-gray-200 rounded-md p-5 h-fit">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#111827] mb-4 flex items-center gap-2">
            <Plus className="w-4 h-4 text-[#B91C1C]" />
            New Research Beat / Parameter
          </h3>

          <form onSubmit={handleCreate} className="space-y-3.5 text-xs sm:text-sm">
            <div>
              <label className="block font-semibold text-gray-700 mb-1">Profile Name *</label>
              <input
                type="text"
                required
                value={form.name}
                onChange={(e) => setForm({ ...form, name: e.target.value })}
                placeholder="e.g. Clean Energy & EV Policy Watch"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Topics (comma-separated)
              </label>
              <input
                type="text"
                value={form.topics}
                onChange={(e) => setForm({ ...form, topics: e.target.value })}
                placeholder="e.g. Electric Vehicles, Solar Manufacturing, Battery Grid"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Names of People (comma-separated)
              </label>
              <input
                type="text"
                value={form.people}
                onChange={(e) => setForm({ ...form, people: e.target.value })}
                placeholder="e.g. Nitin Gadkari, Piyush Goyal"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Locations (cities, states, countries)
              </label>
              <input
                type="text"
                value={form.locations}
                onChange={(e) => setForm({ ...form, locations: e.target.value })}
                placeholder="e.g. Gujarat, Tamil Nadu, New Delhi"
                className="w-full px-3 py-2 border border-gray-300 rounded-md"
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Include Keywords</label>
                <input
                  type="text"
                  value={form.keywords}
                  onChange={(e) => setForm({ ...form, keywords: e.target.value })}
                  placeholder="subsidy, gigafactory"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Exclude Keywords</label>
                <input
                  type="text"
                  value={form.excludeKeywords}
                  onChange={(e) => setForm({ ...form, excludeKeywords: e.target.value })}
                  placeholder="rumour, sponsored"
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Website Section</label>
                <select
                  value={form.category}
                  onChange={(e) => setForm({ ...form, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
                >
                  {NEWS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold text-gray-700 mb-1">Articles / Run</label>
                <input
                  type="number"
                  min={1}
                  max={5}
                  value={form.maxArticlesPerRun}
                  onChange={(e) =>
                    setForm({ ...form, maxArticlesPerRun: Number(e.target.value) || 2 })
                  }
                  className="w-full px-3 py-2 border border-gray-300 rounded-md"
                />
              </div>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">Journalistic Tone</label>
              <select
                value={form.tone}
                onChange={(e) => setForm({ ...form, tone: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded-md bg-white"
              >
                {JOURNALISTIC_TONES.map((t) => (
                  <option key={t} value={t}>
                    {t}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block font-semibold text-gray-700 mb-1">
                Custom RSS Feed URLs (optional, one per line)
              </label>
              <textarea
                rows={2}
                value={form.rssFeeds}
                onChange={(e) => setForm({ ...form, rssFeeds: e.target.value })}
                placeholder="https://www.thehindu.com/news/national/feeder/default.rss"
                className="w-full px-3 py-2 border border-gray-300 rounded-md text-xs"
              />
            </div>

            <button
              type="submit"
              disabled={creating}
              className="w-full py-2.5 bg-[#133B5C] hover:bg-[#0F2E48] text-white font-semibold rounded-md transition-colors cursor-pointer"
            >
              {creating ? "Saving..." : "Save Research Parameter"}
            </button>
          </form>
        </section>

        {/* Saved Parameter Profiles */}
        <section className="lg:col-span-7 space-y-4">
          {parameters.map((p) => (
            <div key={p.id} className="bg-white border border-gray-200 rounded-md p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2">
                    <span className="px-2 py-0.5 bg-[#133B5C] text-white text-[10px] font-bold uppercase rounded-sm">
                      {p.category}
                    </span>
                    <span
                      className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                        p.isActive
                          ? "bg-emerald-100 text-emerald-800"
                          : "bg-gray-100 text-gray-600"
                      }`}
                    >
                      {p.isActive ? "Active" : "Paused"}
                    </span>
                  </div>
                  <h4 className="mt-1.5 font-display text-xl font-bold text-[#111827]">{p.name}</h4>
                  {p.description && <p className="text-xs text-gray-500 mt-0.5">{p.description}</p>}
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    disabled={runningId === p.id}
                    onClick={() => void handleRunNow(p)}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 bg-[#B91C1C] hover:bg-[#991B1B] disabled:opacity-50 text-white text-xs font-bold rounded-sm cursor-pointer"
                  >
                    {runningId === p.id ? (
                      <>
                        <Loader2 className="w-3.5 h-3.5 animate-spin" />
                        Running...
                      </>
                    ) : (
                      <>
                        <Play className="w-3.5 h-3.5" />
                        Run Research Now
                      </>
                    )}
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleToggleActive(p)}
                    title={p.isActive ? "Pause parameter" : "Activate parameter"}
                    className="p-1.5 border border-gray-300 rounded-sm hover:bg-gray-100 cursor-pointer"
                  >
                    <Power className="w-4 h-4 text-gray-700" />
                  </button>

                  <button
                    type="button"
                    onClick={() => void handleDelete(p.id)}
                    title="Delete parameter"
                    className="p-1.5 border border-gray-300 rounded-sm hover:bg-red-50 text-red-600 cursor-pointer"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3 text-xs bg-gray-50 p-3 rounded border border-gray-100">
                <div>
                  <span className="font-bold text-gray-500 uppercase text-[10px]">Topics</span>
                  <p className="mt-0.5 text-gray-800">{p.topics || "—"}</p>
                </div>
                <div>
                  <span className="font-bold text-gray-500 uppercase text-[10px]">People</span>
                  <p className="mt-0.5 text-gray-800">{p.people || "—"}</p>
                </div>
                <div>
                  <span className="font-bold text-gray-500 uppercase text-[10px]">Locations</span>
                  <p className="mt-0.5 text-gray-800">{p.locations || "—"}</p>
                </div>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between text-[11px] text-gray-500">
                <span>
                  Tone: <strong>{p.tone}</strong> • Max {p.maxArticlesPerRun} story/run
                </span>
                <span>
                  {p._count?.articles ?? 0} articles •{" "}
                  {p.lastRunAt ? `Last run ${new Date(p.lastRunAt).toLocaleString()}` : "Never run"}
                </span>
              </div>
            </div>
          ))}
        </section>
      </div>
    </AdminShell>
  );
}
