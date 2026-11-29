"use client";
import { useState, useEffect, Suspense } from "react";
import { useSearchParams } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, MailCheck,CheckCircle2 } from "lucide-react";
import RegisterLocationFields from "@/components/register/RegisterLocationFields";

function RegisterForm() {
  const searchParams = useSearchParams();
  const [otpStep, setOtpStep] = useState(false);
  const [showTopAlert, setShowTopAlert] = useState(false);
  const [error, setError] = useState("");
  const [loading, setLoading] = useState(false);

  const [formData, setFormData] = useState({
    name: "",
    email: "",
    password: "",
    phone: "",
    role: "customer",
    referralCode: "",
    shopName: "",
    marketName: "",
    district: "",
    upazila: "",
    union: "",
    moholla: "",
    address: "",
  });

  useEffect(() => {
    const ref = searchParams.get("ref");
    if (ref) setFormData((p) => ({ ...p, referralCode: ref.trim().toUpperCase() }));
  }, [searchParams]);

  // const handleSendOtp = async (e) => {
  //   e.preventDefault();
  //   setError("");
  //   setLoading(true);

  //   const finalMarket =
  //     formData.role === "seller" ? formData.marketName.trim() : formData.moholla.trim();

  //   const pendingPayload = {
  //     ...formData,
  //     referralCode: formData.role === "customer" ? formData.referralCode.trim().toUpperCase() : "",
  //     marketName: finalMarket,
  //     moholla: finalMarket,
  //   };

  //   try {
  //     const res = await fetch("/api/auth/send-otp", {
  //       method: "POST",
  //       headers: { "Content-Type": "application/json" },
  //       body: JSON.stringify({ email: formData.email, phone: formData.phone, name: formData.name }),
  //     });
  //     const data = await res.json();
  //     if (res.ok) {
  //       localStorage.setItem("pending_upazila_reg", JSON.stringify(pendingPayload));
  //       setOtpStep(true);
  //        setShowTopAlert(true); // ফোনের উপরে পপ-আপ দেখাবে
  //       setTimeout(() => setShowTopAlert(false), 6000); 
  //     } else {
  //       setError(data.error || "ইমেইল পাঠানো যায়নি।");
  //     }
  //   } catch {
  //     setError("সার্ভারে কানেক্ট করা যাচ্ছে না।");
  //   } finally {
  //     setLoading(false);
  //   }
  // };

  
  const handleSendOtp = async (e) => {
    e.preventDefault();
    setError("");
    setLoading(true);

    const finalMarket =
      formData.role === "seller" ? formData.marketName.trim() : formData.moholla.trim();

    const payload = {
      ...formData,
      referralCode: formData.role === "customer" ? formData.referralCode.trim().toUpperCase() : "",
      marketName: finalMarket,
      moholla: finalMarket,
      otp: "TEST_BYPASS",
    };

    try {
      const res = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });
      const data = await res.json();
      if (res.ok) {
        alert("টেস্ট নিবন্ধন সফল হয়েছে! এখন লগইন করুন।");
        window.location.href = "/login";
      } else {
        setError(data.error || "রেজিস্ট্রেশন করা যায়নি।");
      }
    } catch {
      setError("সার্ভারে কানেক্ট করা যাচ্ছে না।");
    } finally {
      setLoading(false);
    }
  };


  

  return (


    <div className="max-w-md mx-auto my-10 p-6 bg-white shadow-lg rounded-xl border border-gray-100 relative">
       

             {showTopAlert && (
        <a
          href="https://google.com/mail"
          onClick={() => setShowTopAlert(false)}
          className="fixed top-4 left-1/2 -translate-x-1/2 z-50 w-[92%] max-w-md bg-emerald-600 hover:bg-emerald-700 text-white px-4 py-3.5 rounded-2xl shadow-2xl border border-emerald-400 flex items-center gap-3 animate-bounce cursor-pointer text-left"
        >
          <div className="p-1.5 bg-white/20 rounded-full shrink-0">
            <CheckCircle2 className="w-5 h-5 text-white" />
          </div>
          <div>
            <p className="text-xs sm:text-sm font-bold">ভেরিফিকেশন ইমেইল পাঠানো হয়েছে!</p>
            <p className="text-[11px] text-emerald-100">
              {formData.email} ইনবক্স খুলতে এখানে ক্লিক করুন →
            </p>
          </div>
        </a>
      )}



      <h2 className="text-2xl font-bold mb-4 text-center text-gray-800">উপজেলা বাজার - রেজিস্ট্রেশন</h2>
      <Link href="/" className="inline-flex items-center gap-1.5 text-xs font-bold text-gray-600 hover:text-green-600 mb-3">
        <ArrowLeft className="w-4 h-4" /> হোম পেজে ফিরুন
      </Link>

      {error && <p className="mb-4 text-center text-sm font-semibold text-red-600 bg-red-50 p-3 rounded-lg">{error}</p>}

      {otpStep ? (
        <div className="space-y-4 text-center p-5 rounded-2xl bg-emerald-50 border border-emerald-200">
          <MailCheck className="w-10 h-10 text-emerald-700 mx-auto" />
          <h3 className="text-base font-bold text-gray-900">আপনার ইমেইল ইনবক্স চেক করুন</h3>
          <p className="text-xs text-gray-600">
            <strong>{formData.email}</strong> ঠিকানায় পাঠানো ভেরিফিকেশন বাটনে ক্লিক করে অ্যাকাউন্ট সম্পন্ন করুন।
          </p>
          <button type="button" onClick={() => setOtpStep(false)} className="text-xs text-orange-600 font-semibold hover:underline">
            ← তথ্য পরিবর্তন করুন
          </button>
        </div>
      ) : (
        <form onSubmit={handleSendOtp} className="space-y-3.5">
          <input type="text" placeholder="আপনার পূর্ণ নাম" className="w-full p-2.5 border rounded-lg focus:outline-orange-500" value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required />
          <input type="email" placeholder="ইমেইল ঠিকানা" className="w-full p-2.5 border rounded-lg focus:outline-orange-500" value={formData.email} onChange={(e) => setFormData({ ...formData, email: e.target.value })} required />
          <input type="text" placeholder="মোবাইল নম্বর (017XXXXXXXX)" className="w-full p-2.5 border rounded-lg focus:outline-orange-500" value={formData.phone} onChange={(e) => setFormData({ ...formData, phone: e.target.value })} required />
          <input type="password" placeholder="পাসওয়ার্ড দিন" className="w-full p-2.5 border rounded-lg focus:outline-orange-500" value={formData.password} onChange={(e) => setFormData({ ...formData, password: e.target.value })} required />

          <select className="w-full p-2.5 border rounded-lg bg-white focus:outline-orange-500" value={formData.role} onChange={(e) => setFormData({ ...formData, role: e.target.value, shopName: "", marketName: "" })}>
            <option value="customer">আমি একজন ক্রেতা (Customer)</option>
            <option value="seller">আমি একজন দোকানদার (Seller)</option>
            <option value="rider">আমি একজন ডেলিভারি ম্যান (Rider)</option>
          </select>

          <RegisterLocationFields formData={formData} setFormData={setFormData} />

          <textarea rows="2" placeholder="গ্রাম/মহল্লা, রোড নম্বর এবং বিস্তারিত ঠিকানা" className="w-full p-2.5 border rounded-lg focus:outline-orange-500" value={formData.address} onChange={(e) => setFormData({ ...formData, address: e.target.value })} required />

          {formData.role === "customer" && (
            <input type="text" placeholder="রেফারেল কোড (ঐচ্ছিক - যেমন: UB-849201)" className="w-full p-2.5 border border-orange-200 bg-orange-50/30 rounded-lg focus:outline-orange-500 uppercase font-mono text-sm" value={formData.referralCode} onChange={(e) => setFormData({ ...formData, referralCode: e.target.value.toUpperCase() })} />
          )}

          <button type="submit" disabled={loading} className="w-full bg-orange-500 hover:bg-orange-600 text-white font-bold p-3 rounded-lg transition disabled:opacity-60">
            {loading ? "ভেরিফিকেশন লিংক পাঠানো হচ্ছে..." : "পরবর্তী ধাপ (ইমেইল ভেরিফাই করুন)"}
          </button>
        </form>
      )}

      <p className="mt-4 text-center text-sm text-gray-600">
        আগে থেকেই অ্যাকাউন্ট আছে? <Link href="/login" className="text-orange-600 font-semibold hover:underline">লগইন করুন</Link>
      </p>
    </div>
  );
}

export default function Register() {
  return (
    <Suspense fallback={<div className="p-10 text-center text-sm text-gray-500">লোড হচ্ছে...</div>}>
      <RegisterForm />
    </Suspense>
  );
}
