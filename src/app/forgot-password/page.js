"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowLeft } from "lucide-react";

export default function ForgotPassword() {
  const [email, setEmail] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");
    setLoading(true);

    try {
      const res = await fetch("/api/auth/forgot-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage(data.message);
        setEmail("");
      } else {
        setError(data.error || "লিংক পাঠানো সম্ভব হয়নি।");
      }
    } catch {
      setError("সার্ভার কানেকশন ব্যর্থ হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-[85vh] flex items-center justify-center px-3 py-8">
      <div className="max-w-md w-full p-5 sm:p-7 bg-white shadow-sm border border-gray-100 rounded-2xl">
        <div className="mb-4">
          <Link
            href="/login"
            className="inline-flex items-center gap-1.5 text-xs sm:text-sm font-bold text-gray-600 hover:text-green-600 transition"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>লগইন পেজে ফিরুন</span>
          </Link>
        </div>

        <h2 className="text-xl sm:text-2xl font-extrabold mb-2 text-center text-gray-800">
          পাসওয়ার্ড পুনরুদ্ধার
        </h2>
        <p className="text-xs sm:text-sm text-gray-500 text-center mb-6">
          আপনার নিবন্ধিত ইমেইল দিন, আমরা পাসওয়ার্ড রিসেট লিংক পাঠিয়ে দেব।
        </p>

        {message && (
          <p className="mb-4 text-center text-xs sm:text-sm font-semibold text-green-700 bg-green-50 p-3 rounded-xl">
            {message}
          </p>
        )}
        {error && (
          <p className="mb-4 text-center text-xs sm:text-sm font-semibold text-red-600 bg-red-50 p-3 rounded-xl">
            {error}
          </p>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <input
            type="email"
            placeholder="আপনার ইমেইল ঠিকানা"
            className="w-full p-3 text-sm border border-gray-200 rounded-xl outline-none focus:border-green-500"
            value={email}
            onChange={(e) => setEmail(e.target.value)}
            required
          />
          <button
            type="submit"
            disabled={loading}
            className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition cursor-pointer"
          >
            {loading ? "লিংক পাঠানো হচ্ছে..." : "রিসেট লিংক পাঠান"}
          </button>
        </form>
      </div>
    </div>
  );
}
