"use client";

import { useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";

function ResetPasswordForm() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const email = searchParams.get("email") || "";
  const token = searchParams.get("token") || "";

  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [message, setMessage] = useState("");
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setMessage("");
    setError("");

    if (newPassword !== confirmPassword) {
      setError("দুটি পাসওয়ার্ড মিলছে না!");
      return;
    }

    setLoading(true);
    try {
      const res = await fetch("/api/auth/reset-password", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ email, token, newPassword }),
      });
      const data = await res.json();

      if (res.ok) {
        setMessage(data.message);
        setTimeout(() => {
          router.push("/login");
        }, 2000);
      } else {
        setError(data.error || "পাসওয়ার্ড পরিবর্তন ব্যর্থ হয়েছে।");
      }
    } catch {
      setError("সার্ভার কানেকশন ব্যর্থ হয়েছে।");
    } finally {
      setLoading(false);
    }
  };

  if (!email || !token) {
    return (
      <div className="text-center py-6">
        <p className="text-sm font-semibold text-red-600 mb-4">
          অবৈধ রিসেট লিংক! দয়া করে আবার চেষ্টা করুন।
        </p>
        <Link
          href="/forgot-password"
          className="text-orange-600 font-bold text-sm hover:underline"
        >
          পুনরায় লিংক পাঠান
        </Link>
      </div>
    );
  }

  return (
    <>
      <h2 className="text-xl sm:text-2xl font-extrabold mb-2 text-center text-gray-800">
        নতুন পাসওয়ার্ড সেট করুন
      </h2>
      <p className="text-xs text-gray-500 text-center mb-6">{email}</p>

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
          type="password"
          placeholder="নতুন পাসওয়ার্ড (কমপক্ষে ৬ অক্ষর)"
          className="w-full p-3 text-sm border border-gray-200 rounded-xl outline-none focus:border-green-500"
          value={newPassword}
          onChange={(e) => setNewPassword(e.target.value)}
          required
        />
        <input
          type="password"
          placeholder="পাসওয়ার্ডটি নিশ্চিত করুন"
          className="w-full p-3 text-sm border border-gray-200 rounded-xl outline-none focus:border-green-500"
          value={confirmPassword}
          onChange={(e) => setConfirmPassword(e.target.value)}
          required
        />
        <button
          type="submit"
          disabled={loading}
          className="w-full bg-orange-500 hover:bg-orange-600 disabled:opacity-60 text-white font-bold py-3 rounded-xl transition cursor-pointer"
        >
          {loading ? "আপডেট হচ্ছে..." : "পাসওয়ার্ড সেভ করুন"}
        </button>
      </form>
    </>
  );
}

export default function ResetPasswordPage() {
  return (
    <div className="min-h-[85vh] flex items-center justify-center px-3 py-8">
      <div className="max-w-md w-full p-5 sm:p-7 bg-white shadow-sm border border-gray-100 rounded-2xl">
        <Suspense fallback={<p className="text-center text-sm">লোড হচ্ছে...</p>}>
          <ResetPasswordForm />
        </Suspense>
      </div>
    </div>
  );
}
