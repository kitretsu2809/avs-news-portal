"use client";

import { useState } from "react";
import { Check, Copy, MessageCircle, Share2 } from "lucide-react";

export function WhatsAppShareCard({
  whatsappPost,
  compact = false,
  readerView = false,
  labels,
}: {
  whatsappPost: string;
  compact?: boolean;
  readerView?: boolean;
  labels?: {
    title?: string;
    shareButton?: string;
    copyButton?: string;
    copiedButton?: string;
  };
}) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(whatsappPost);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback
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
          <button
            type="button"
            onClick={handleCopy}
            className="inline-flex items-center justify-center gap-1.5 px-3 py-2 text-xs font-semibold bg-[#F5F2EB] border border-[#D4CFC5] text-[#111827] hover:bg-[#E7E2D8] rounded-sm transition-colors cursor-pointer"
          >
            {copied ? <Check className="w-3.5 h-3.5 text-emerald-700" /> : <Copy className="w-3.5 h-3.5" />}
            {copied ? labels?.copiedButton || "Copied" : labels?.copyButton || "Copy Summary"}
          </button>
        </div>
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

      {!compact && (
        <pre className="mt-2 whitespace-pre-wrap font-sans text-xs text-[#1F2937] bg-white/90 border border-[#DCFCE7] p-3 rounded-sm leading-relaxed">
          {whatsappPost}
        </pre>
      )}
    </div>
  );
}
