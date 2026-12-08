"use client";

import { useState } from "react";
import { Check, Copy, Image as ImageIcon, MessageCircle, Share2 } from "lucide-react";
import { shareArticlePhotoAndPost } from "@/lib/share-client";

export function WhatsAppShareCard({
  whatsappPost,
  articleSlug,
  articleTitle,
  compact = false,
  readerView = false,
  labels,
}: {
  whatsappPost: string;
  articleSlug?: string;
  articleTitle?: string;
  compact?: boolean;
  readerView?: boolean;
  labels?: {
    title?: string;
    shareButton?: string;
    sharePhotoButton?: string;
    copyButton?: string;
    copiedButton?: string;
  };
}) {
  const [copied, setCopied] = useState(false);
  const [sharingPhoto, setSharingPhoto] = useState(false);
  const [photoStatus, setPhotoStatus] = useState<string | null>(null);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappPost);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
    }
  };

  const handleSharePhoto = async () => {
    if (!articleSlug) return;
    setSharingPhoto(true);
    setPhotoStatus(null);
    try {
      const result = await shareArticlePhotoAndPost({
        slug: articleSlug,
        title: articleTitle || "AVS VISTA News",
        whatsappPost,
      });
      if (result.mode === "downloaded") {
        setPhotoStatus("Photo downloaded & post copied — attach in WhatsApp and paste.");
      } else if (result.mode === "shared") {
        setPhotoStatus("Shared photo + post!");
      }
    } finally {
      setSharingPhoto(false);
    }
  };

  const shareUrl = `https://wa.me/?text=${encodeURIComponent(whatsappPost)}`;

  if (readerView) {
    return (
      <div className="bg-white border border-[#D4CFC5] p-4">
        <div className="flex items-center gap-2 border-b border-[#E5E0D5] pb-2 mb-3">
          <Share2 className="w-4 h-4 text-[#133B5C]" />
          <span className="text-xs font-extrabold uppercase tracking-widest text-[#111827]">
            {labels?.title || "Share This Report"}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="flex-1 inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-bold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-sm transition-colors"
          >
            <MessageCircle className="w-3.5 h-3.5" />
            {labels?.shareButton || "Share on WhatsApp"}
          </a>
          {articleSlug && (
            <button
              type="button"
              disabled={sharingPhoto}
              onClick={() => void handleSharePhoto()}
              className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#133B5C] hover:bg-[#0f2f4a] text-white rounded-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              {labels?.sharePhotoButton || "Share Photo + Link"}
            </button>
          )}
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F5F2EB] border border-[#D4CFC5] text-[#111827] hover:bg-[#E7E2D8] rounded-sm transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? labels?.copiedButton || "Copied" : labels?.copyButton || "Copy Summary"}
          </button>
        </div>
        {photoStatus && (
          <p className="mt-2 text-[11px] text-[#133B5C] font-medium">{photoStatus}</p>
        )}
      </div>
    );
  }

  return (
    <div className="bg-[#F0FBF4] border border-[#BBF7D0] rounded-sm p-4">
      <div className="flex items-center justify-between gap-2 mb-2">
        <div className="flex items-center gap-2">
          <MessageCircle className="w-4 h-4 text-[#15803D]" />
          <span className="text-xs font-bold uppercase tracking-wider text-[#166534]">
            WhatsApp Ready-to-Share Post
          </span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-white border border-[#86EFAC] text-[#166534] hover:bg-[#DCFCE7] rounded-sm transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? "Copied" : "Copy"}
          </button>
          {articleSlug && (
            <button
              type="button"
              disabled={sharingPhoto}
              onClick={() => void handleSharePhoto()}
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#133B5C] hover:bg-[#0f2f4a] text-white rounded-sm transition-colors cursor-pointer disabled:opacity-60"
            >
              <ImageIcon className="w-3.5 h-3.5" />
              Share Photo
            </button>
          )}
          <a
            href={shareUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-semibold bg-[#16A34A] hover:bg-[#15803D] text-white rounded-sm transition-colors"
          >
            Share on WhatsApp
          </a>
        </div>
      </div>

      {photoStatus && <p className="mt-1 text-xs text-[#166534] font-medium">{photoStatus}</p>}

      {!compact && (
        <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-[#1F2937] bg-white/90 border border-[#DCFCE7] p-3 rounded-sm leading-relaxed">
          {whatsappPost}
        </pre>
      )}
    </div>
  );
}
