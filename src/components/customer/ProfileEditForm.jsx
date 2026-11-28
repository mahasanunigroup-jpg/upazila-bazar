"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { User, Save, Loader2, CheckCircle2, ShieldAlert } from "lucide-react";
import LockedAccountInfo from "./LockedAccountInfo";
import CustomerAddressFields from "./CustomerAddressFields";
import PasswordChangeSection from "./PasswordChangeSection";

export default function ProfileEditForm({ customer }) {
  const router = useRouter();
  const [loading, setLoading] = useState(false);
  const [status, setStatus] = useState({ type: "", message: "" });
  const [showPasswordFields, setShowPasswordFields] = useState(false);

  const [formData, setFormData] = useState({
    division: customer?.division || "",
    district: customer?.district || "",
    upazila: customer?.upazila || "",
    union: customer?.union || "",
    moholla: customer?.moholla || "",
    address: customer?.address || "",
    currentPassword: "",
    newPassword: "",
  });

  const handleChange = (e) => {
    const { name, value } = e.target;
    setFormData((prev) => ({ ...prev, [name]: value }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    setStatus({ type: "", message: "" });

    try {
      const payload = {
        division: formData.division.trim(),
        district: formData.district.trim(),
        upazila: formData.upazila.trim(),
        union: formData.union.trim(),
        moholla: formData.moholla.trim(),
        address: formData.address.trim(),
      };

      if (showPasswordFields && formData.newPassword) {
        payload.currentPassword = formData.currentPassword;
        payload.newPassword = formData.newPassword;
      }

      const res = await fetch("/api/customer/profile", {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(payload),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "প্রোফাইল আপডেট ব্যর্থ হয়েছে");

      setStatus({ type: "success", message: "প্রোফাইল তথ্য সফলভাবে আপডেট হয়েছে!" });
      setFormData((prev) => ({ ...prev, currentPassword: "", newPassword: "" }));
      setShowPasswordFields(false);
      router.refresh();
    } catch (err) {
      setStatus({ type: "error", message: err.message });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 shadow-2xs">
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-4">
        <div className="flex items-center gap-2">
          <User className="w-5 h-5 text-emerald-600 shrink-0" />
          <h1 className="text-base sm:text-lg font-bold text-gray-900">
            প্রোফাইল তথ্য আপডেট
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setShowPasswordFields(!showPasswordFields)}
          className="text-xs font-semibold text-emerald-600 hover:text-emerald-700 underline underline-offset-2 cursor-pointer"
        >
          {showPasswordFields ? "পাসওয়ার্ড বাতিল" : "পাসওয়ার্ড পরিবর্তন"}
        </button>
      </div>

      <div className="mt-4 p-3 rounded-lg bg-amber-50 border border-amber-200 flex items-start gap-2.5 text-xs text-amber-800">
        <ShieldAlert className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <p>
          নিরাপত্তার স্বার্থে আপনার <strong>নাম, মোবাইল নম্বর এবং ইমেইল</strong> সরাসরি পরিবর্তন করা যাবে না। এগুলো পরিবর্তন করতে হলে অনুগ্রহ করে <strong>অ্যাডমিনের সাথে যোগাযোগ</strong> করুন।
        </p>
      </div>

      <form onSubmit={handleSubmit} className="mt-4 space-y-5">
        {status.message && (
          <div
            className={`flex items-center gap-2 p-3 rounded-lg text-xs font-medium border ${
              status.type === "success"
                ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                : "bg-red-50 text-red-600 border-red-200"
            }`}
          >
            {status.type === "success" && <CheckCircle2 className="w-4 h-4 shrink-0" />}
            <span>{status.message}</span>
          </div>
        )}

        <LockedAccountInfo customer={customer} />
        <CustomerAddressFields formData={formData} onChange={handleChange} />
        {showPasswordFields && (
          <PasswordChangeSection formData={formData} onChange={handleChange} />
        )}

        <div className="flex justify-end pt-2">
          <button
            type="submit"
            disabled={loading}
            className="w-full sm:w-auto inline-flex items-center justify-center gap-1.5 px-5 py-2.5 text-sm font-semibold text-white bg-emerald-600 rounded-lg hover:bg-emerald-700 disabled:opacity-60 transition-colors cursor-pointer"
          >
            {loading ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
            <span>পরিবর্তন সেভ করুন</span>
          </button>
        </div>
      </form>
    </div>
  );
}
