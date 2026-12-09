"use client";

import { useState } from "react";
import Image from "next/image";
import { useRouter } from "next/navigation";
import { Lock, ShieldAlert } from "lucide-react";

export default function AdminLoginPage() {
  const router = useRouter();
  const [passcode, setPasscode] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setLoading(true);
    setError(null);
    try {
      const res = await fetch("/api/auth/login", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ passcode }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Authentication failed.");
        return;
      }
      const next = new URLSearchParams(window.location.search).get("next") || "/admin";
      router.push(next.startsWith("/admin") ? next : "/admin");
      router.refresh();
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen flex items-center justify-center bg-[#111827] px-4">
      <div className="max-w-md w-full bg-white border border-gray-200 rounded-md p-6 shadow-xl">
        <div className="mb-4 pb-3 border-b border-gray-100">
          <Image
            src="/logo.jpeg"
            alt="AVS VISTA"
            width={1600}
            height={533}
            priority
            className="mx-auto h-16 w-auto object-contain"
          />
        </div>
        <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-widest text-[#B91C1C]">
          <Lock className="w-4 h-4" />
          AVS Newsroom Security
        </div>
        <h1 className="mt-1 font-display text-2xl font-bold text-[#111827]">
          Admin Desk Sign In
        </h1>
        <p className="mt-1 text-xs text-gray-500">
          Enter your configured <code>ADMIN_PASSCODE</code> to access the AI agent dashboard.
        </p>

        {error && (
          <div className="mt-4 flex items-start gap-2 bg-red-50 border border-red-200 text-red-800 px-3 py-2 rounded text-xs">
            <ShieldAlert className="w-4 h-4 shrink-0 mt-0.5" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="mt-5 space-y-4">
          <div>
            <label className="block text-xs font-semibold text-gray-700 mb-1">
              Admin Passcode
            </label>
            <input
              type="password"
              required
              autoFocus
              value={passcode}
              onChange={(e) => setPasscode(e.target.value)}
              placeholder="Enter ADMIN_PASSCODE"
              className="w-full px-3 py-2 text-sm border border-gray-300 rounded-md focus:outline-none focus:ring-2 focus:ring-[#133B5C]"
            />
          </div>

          <button
            type="submit"
            disabled={loading}
            className="w-full py-2.5 bg-[#133B5C] hover:bg-[#0F2E48] text-white text-xs font-bold uppercase tracking-wider rounded-md cursor-pointer"
          >
            {loading ? "Verifying..." : "Unlock Dashboard"}
          </button>
        </form>
      </div>
    </div>
  );
}
