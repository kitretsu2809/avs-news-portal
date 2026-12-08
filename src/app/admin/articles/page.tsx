"use client";

import { useCallback, useEffect, useState } from "react";
import Link from "next/link";
import { AdminShell } from "@/components/AdminShell";
import { NEWS_CATEGORIES } from "@/lib/constants";
import { shareArticlePhotoAndPost } from "@/lib/share-client";
import {
  Check,
  CheckCircle,
  Copy,
  Edit3,
  ExternalLink,
  Image as ImageIcon,
  MessageCircle,
  Send,
  Star,
  Trash2,
  Zap,
} from "lucide-react";

interface ArticleItem {
  id: string;
  slug: string;
  title: string;
  subtitle: string | null;
  summary: string;
  content: string;
  whatsappPost: string;
  category: string;
  dateline: string;
  imageUrl: string | null;
  status: string;
  isFeatured: boolean;
  isBreaking: boolean;
  telegramSentAt: string | null;
  publishedAt: string | null;
  createdAt: string;
  authorAgent: string;
}

export default function EditorialQueuePage() {
  const [articles, setArticles] = useState<ArticleItem[]>([]);
  const [filter, setFilter] = useState<string>("ALL");
  const [editing, setEditing] = useState<ArticleItem | null>(null);
  const [notice, setNotice] = useState<string | null>(null);
  const [copiedId, setCopiedId] = useState<string | null>(null);
  const [autoPilot, setAutoPilot] = useState(false);

  const loadArticles = useCallback(async () => {
    const [aRes, sRes] = await Promise.all([
      fetch(`/api/articles?status=${filter}&limit=50`),
      fetch("/api/settings"),
    ]);
    const [aJson, sJson] = await Promise.all([aRes.json(), sRes.json()]);
    setArticles(aJson.articles || []);
    setAutoPilot(Boolean(sJson.settings?.autoPilot));
  }, [filter]);

  useEffect(() => {
    let active = true;
    (async () => {
      if (active) await loadArticles();
    })();
    return () => {
      active = false;
    };
  }, [loadArticles]);

  const updateArticle = async (id: string, patch: Record<string, unknown>, msg?: string) => {
    setNotice(null);
    const res = await fetch(`/api/articles/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(patch),
    });
    const data = await res.json();
    if (res.ok) {
      let text = msg || "Updated article.";
      if (data.telegramResult?.ok) {
        text += " Also sent to Telegram!";
      } else if (data.telegramResult && !data.telegramResult.ok) {
        text += ` (Telegram note: ${data.telegramResult.error})`;
      }
      setNotice(text);
      await loadArticles();
    }
  };

  const handleSendTelegram = async (id: string) => {
    setNotice(null);
    const res = await fetch(`/api/articles/${id}/telegram`, { method: "POST" });
    const data = await res.json();
    if (res.ok) {
      setNotice(`Sent image + article + WhatsApp post to Telegram (msg #${data.messageId}).`);
      await loadArticles();
    } else {
      setNotice(`Telegram failed: ${data.error}`);
    }
  };

  const handleCopyWhatsApp = async (article: ArticleItem) => {
    await navigator.clipboard.writeText(article.whatsappPost);
    setCopiedId(article.id);
    setTimeout(() => setCopiedId(null), 2000);
  };

  const handleShareWhatsAppPhoto = async (article: ArticleItem) => {
    const result = await shareArticlePhotoAndPost({
      slug: article.slug,
      title: article.title,
      whatsappPost: article.whatsappPost,
    });
    if (result.mode === "downloaded") {
      setNotice(
        "Photo saved & WhatsApp post copied! Attach the photo in WhatsApp and paste the text, or click WhatsApp for a link preview."
      );
    } else if (result.mode === "shared") {
      setNotice("Opened share sheet with photo + WhatsApp post.");
    }
  };

  const handleDelete = async (id: string) => {
    await fetch(`/api/articles/${id}`, { method: "DELETE" });
    setNotice("Article deleted.");
    await loadArticles();
  };

  const saveEdit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!editing) return;
    await updateArticle(
      editing.id,
      {
        title: editing.title,
        subtitle: editing.subtitle,
        summary: editing.summary,
        content: editing.content,
        whatsappPost: editing.whatsappPost,
        category: editing.category,
        dateline: editing.dateline,
      },
      "Saved article & WhatsApp post edits."
    );
    setEditing(null);
  };

  return (
    <AdminShell
      title="Editorial Queue & Publishing Desk"
      subtitle="Review AI-drafted stories, edit copy or WhatsApp posts, publish to the live portal, and dispatch to Telegram."
      autoPilot={autoPilot}
    >
      {/* Filter Tabs */}
      <div className="flex flex-wrap items-center justify-between gap-3 mb-5">
        <div className="flex flex-wrap gap-1.5">
          {["ALL", "DRAFT", "IN_REVIEW", "PUBLISHED", "ARCHIVED"].map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setFilter(tab)}
              className={`px-3 py-1.5 text-xs font-bold uppercase tracking-wider rounded-sm cursor-pointer ${
                filter === tab
                  ? "bg-[#133B5C] text-white"
                  : "bg-white border border-gray-300 text-gray-700 hover:bg-gray-50"
              }`}
            >
              {tab}
            </button>
          ))}
        </div>
        <span className="text-xs text-gray-500">{articles.length} article(s)</span>
      </div>

      {notice && (
        <div className="mb-4 bg-blue-50 border border-blue-200 text-blue-900 px-4 py-2.5 rounded text-xs sm:text-sm">
          {notice}
        </div>
      )}

      {/* Articles List */}
      <div className="space-y-4">
        {articles.map((art) => (
          <div
            key={art.id}
            className="bg-white border border-gray-200 rounded-md p-4 flex flex-col md:flex-row gap-4"
          >
            {art.imageUrl && (
              <img
                src={art.imageUrl}
                alt={art.title}
                className="w-full md:w-48 h-32 object-cover rounded-sm border border-gray-200 shrink-0"
              />
            )}

            <div className="flex-1 min-w-0">
              <div className="flex flex-wrap items-center gap-2 mb-1">
                <span
                  className={`px-2 py-0.5 text-[10px] font-bold uppercase rounded-sm ${
                    art.status === "PUBLISHED"
                      ? "bg-emerald-100 text-emerald-800"
                      : art.status === "DRAFT"
                        ? "bg-amber-100 text-amber-800"
                        : "bg-gray-100 text-gray-700"
                  }`}
                >
                  {art.status}
                </span>
                <span className="text-[11px] font-bold uppercase text-[#B91C1C]">
                  {art.category}
                </span>
                <span className="text-[11px] text-gray-500">{art.dateline}</span>
                {art.telegramSentAt && (
                  <span className="px-2 py-0.5 bg-sky-100 text-sky-800 text-[10px] font-bold rounded-sm">
                    Telegram Sent
                  </span>
                )}
              </div>

              <h3 className="font-display text-lg font-bold text-[#111827] leading-snug">
                {art.title}
              </h3>
              <p className="mt-1 text-xs text-gray-600 line-clamp-2">{art.summary}</p>

              {/* Action Buttons */}
              <div className="mt-3 flex flex-wrap items-center gap-2">
                {art.status !== "PUBLISHED" ? (
                  <button
                    type="button"
                    onClick={() =>
                      void updateArticle(art.id, { status: "PUBLISHED" }, "Article published live!")
                    }
                    className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-700 hover:bg-emerald-800 text-white text-xs font-semibold rounded-sm cursor-pointer"
                  >
                    <CheckCircle className="w-3.5 h-3.5" />
                    Approve &amp; Publish
                  </button>
                ) : (
                  <button
                    type="button"
                    onClick={() =>
                      void updateArticle(art.id, { status: "DRAFT" }, "Moved back to Draft.")
                    }
                    className="px-2.5 py-1 bg-gray-200 hover:bg-gray-300 text-gray-800 text-xs font-semibold rounded-sm cursor-pointer"
                  >
                    Unpublish
                  </button>
                )}

                <button
                  type="button"
                  onClick={() => void handleSendTelegram(art.id)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-sky-600 hover:bg-sky-700 text-white text-xs font-semibold rounded-sm cursor-pointer"
                >
                  <Send className="w-3.5 h-3.5" />
                  {art.telegramSentAt ? "Resend Telegram" : "Send to Telegram"}
                </button>

                <button
                  type="button"
                  onClick={() => void handleCopyWhatsApp(art)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-50 border border-green-300 hover:bg-green-100 text-green-800 text-xs font-semibold rounded-sm cursor-pointer"
                >
                  {copiedId === art.id ? (
                    <Check className="w-3.5 h-3.5" />
                  ) : (
                    <Copy className="w-3.5 h-3.5" />
                  )}
                  {copiedId === art.id ? "WhatsApp Copied" : "Copy WhatsApp"}
                </button>

                <a
                  href={`https://wa.me/?text=${encodeURIComponent(art.whatsappPost)}`}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-green-600 hover:bg-green-700 text-white text-xs font-semibold rounded-sm"
                >
                  <MessageCircle className="w-3.5 h-3.5" />
                  WhatsApp
                </a>

                <button
                  type="button"
                  onClick={() => void handleShareWhatsAppPhoto(art)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 bg-emerald-50 border border-emerald-300 hover:bg-emerald-100 text-emerald-900 text-xs font-semibold rounded-sm cursor-pointer"
                >
                  <ImageIcon className="w-3.5 h-3.5" />
                  Share Photo + Link
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void updateArticle(
                      art.id,
                      { isFeatured: !art.isFeatured },
                      art.isFeatured ? "Removed from Featured." : "Set as Featured Story."
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-sm border cursor-pointer ${
                    art.isFeatured
                      ? "bg-amber-100 border-amber-300 text-amber-900 font-semibold"
                      : "border-gray-300 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Star className="w-3 h-3" />
                  Lead
                </button>

                <button
                  type="button"
                  onClick={() =>
                    void updateArticle(
                      art.id,
                      { isBreaking: !art.isBreaking },
                      art.isBreaking ? "Removed Breaking flag." : "Marked as Breaking Wire."
                    )
                  }
                  className={`inline-flex items-center gap-1 px-2 py-1 text-xs rounded-sm border cursor-pointer ${
                    art.isBreaking
                      ? "bg-red-100 border-red-300 text-red-900 font-semibold"
                      : "border-gray-300 text-gray-600 hover:bg-gray-50"
                  }`}
                >
                  <Zap className="w-3 h-3" />
                  Breaking
                </button>

                <button
                  type="button"
                  onClick={() => setEditing(art)}
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-gray-300 hover:bg-gray-100 text-xs font-semibold rounded-sm cursor-pointer"
                >
                  <Edit3 className="w-3.5 h-3.5" />
                  Edit
                </button>

                <Link
                  href={`/news/${art.slug}`}
                  target="_blank"
                  className="inline-flex items-center gap-1 px-2.5 py-1 border border-gray-300 hover:bg-gray-100 text-xs rounded-sm"
                >
                  Preview
                  <ExternalLink className="w-3 h-3" />
                </Link>

                <button
                  type="button"
                  onClick={() => void handleDelete(art.id)}
                  className="ml-auto p-1.5 text-red-600 hover:bg-red-50 rounded-sm cursor-pointer"
                  title="Delete article"
                >
                  <Trash2 className="w-4 h-4" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>

      {/* Edit Modal */}
      {editing && (
        <div className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4">
          <form
            onSubmit={saveEdit}
            className="bg-white rounded-md max-w-3xl w-full max-h-[90vh] overflow-y-auto p-6 space-y-4"
          >
            <div className="flex items-center justify-between border-b pb-3">
              <h3 className="font-display text-xl font-bold">Edit Article &amp; WhatsApp Post</h3>
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="text-xs font-bold uppercase text-gray-500 hover:text-black cursor-pointer"
              >
                Close
              </button>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
              <div>
                <label className="block font-semibold mb-1">Category</label>
                <select
                  value={editing.category}
                  onChange={(e) => setEditing({ ...editing, category: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded"
                >
                  {NEWS_CATEGORIES.map((c) => (
                    <option key={c} value={c}>
                      {c}
                    </option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block font-semibold mb-1">Dateline</label>
                <input
                  type="text"
                  value={editing.dateline}
                  onChange={(e) => setEditing({ ...editing, dateline: e.target.value })}
                  className="w-full px-3 py-2 border border-gray-300 rounded"
                />
              </div>
            </div>

            <div className="text-xs">
              <label className="block font-semibold mb-1">Headline</label>
              <input
                type="text"
                value={editing.title}
                onChange={(e) => setEditing({ ...editing, title: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded text-sm font-semibold"
              />
            </div>

            <div className="text-xs">
              <label className="block font-semibold mb-1">Summary</label>
              <textarea
                rows={2}
                value={editing.summary}
                onChange={(e) => setEditing({ ...editing, summary: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded"
              />
            </div>

            <div className="text-xs">
              <label className="block font-semibold mb-1">Article Body (Markdown)</label>
              <textarea
                rows={8}
                value={editing.content}
                onChange={(e) => setEditing({ ...editing, content: e.target.value })}
                className="w-full px-3 py-2 border border-gray-300 rounded font-mono text-xs"
              />
            </div>

            <div className="text-xs">
              <label className="block font-semibold mb-1 text-green-800">
                WhatsApp Ready-to-Share Post
              </label>
              <textarea
                rows={5}
                value={editing.whatsappPost}
                onChange={(e) => setEditing({ ...editing, whatsappPost: e.target.value })}
                className="w-full px-3 py-2 border border-green-300 bg-green-50/40 rounded font-sans text-xs"
              />
            </div>

            <div className="flex justify-end gap-3 pt-2">
              <button
                type="button"
                onClick={() => setEditing(null)}
                className="px-4 py-2 border border-gray-300 rounded text-xs font-semibold cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2 bg-[#133B5C] text-white rounded text-xs font-bold uppercase tracking-wider cursor-pointer"
              >
                Save Changes
              </button>
            </div>
          </form>
        </div>
      )}
    </AdminShell>
  );
}
