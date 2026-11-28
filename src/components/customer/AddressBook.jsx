"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";
import { MapPin, Plus, X } from "lucide-react";
import AddressForm from "./AddressForm";
import AddressItemCard from "./AddressItemCard";

const INITIAL_FORM = {
  label: "বাসা",
  receiverName: "",
  phone: "",
  union: "",
  villageOrWard: "",
  landmark: "",
  isDefault: false,
};

export default function AddressBook({ initialAddresses = [] }) {
  const router = useRouter();
  const [addresses, setAddresses] = useState(initialAddresses);
  const [isFormOpen, setIsFormOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [formData, setFormData] = useState(INITIAL_FORM);

  const handleChange = (e) => {
    const { name, value, type, checked } = e.target;
    setFormData((prev) => ({
      ...prev,
      [name]: type === "checkbox" ? checked : value,
    }));
  };

  const handleAddAddress = async (e) => {
    e.preventDefault();
    setLoading(true);
    setError("");

    try {
      const res = await fetch("/api/customer/addresses", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(formData),
      });

      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "ঠিকানা সেভ করা যায়নি");

      setAddresses(data.addresses);
      setIsFormOpen(false);
      setFormData(INITIAL_FORM);
      router.refresh();
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  const handleSetDefault = async (addressId) => {
    try {
      const res = await fetch(`/api/customer/addresses/${addressId}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ isDefault: true }),
      });

      const data = await res.json();
      if (res.ok) {
        setAddresses(data.addresses);
        router.refresh();
      }
    } catch (err) {
      console.error("ডিফল্ট ঠিকানা আপডেটে সমস্যা:", err);
    }
  };

  const handleDelete = async (addressId) => {
    if (!confirm("আপনি কি নিশ্চিতভাবে এই ঠিকানাটি মুছে ফেলতে চান?")) return;

    try {
      const res = await fetch(`/api/customer/addresses/${addressId}`, {
        method: "DELETE",
      });

      const data = await res.json();
      if (res.ok) {
        setAddresses(data.addresses);
        router.refresh();
      }
    } catch (err) {
      console.error("ঠিকানা ডিলিট করতে সমস্যা:", err);
    }
  };

  return (
    <div className="bg-white rounded-xl border border-gray-200 p-4 sm:p-5 shadow-2xs">
      <div className="flex items-center justify-between gap-2 border-b border-gray-100 pb-3">
        <div className="flex items-center gap-1.5 min-w-0">
          <MapPin className="w-4 h-4 sm:w-5 sm:h-5 text-emerald-600 shrink-0" />
          <h2 className="text-sm sm:text-base font-bold text-gray-900 whitespace-nowrap">
            ডেলিভারি ঠিকানা
          </h2>
        </div>

        <button
          type="button"
          onClick={() => setIsFormOpen(!isFormOpen)}
          className="inline-flex items-center gap-1 text-xs sm:text-sm font-semibold bg-emerald-600 hover:bg-emerald-700 text-white px-2.5 py-1.5 sm:px-3.5 sm:py-2 rounded-lg transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          {isFormOpen ? <X className="w-3.5 h-3.5" /> : <Plus className="w-3.5 h-3.5" />}
          <span>{isFormOpen ? "বন্ধ করুন" : "নতুন ঠিকানা"}</span>
        </button>
      </div>

      {isFormOpen && (
        <AddressForm
          formData={formData}
          onChange={handleChange}
          onSubmit={handleAddAddress}
          onCancel={() => setIsFormOpen(false)}
          loading={loading}
          error={error}
        />
      )}

      <div className="mt-3.5 space-y-2.5">
        {addresses.length === 0 ? (
          <div className="text-center py-5 px-3 text-gray-500 text-xs sm:text-sm bg-gray-50 rounded-xl border border-dashed border-gray-200 leading-relaxed">
            কোনো ডেলিভারি ঠিকানা সেভ করা নেই। দ্রুত অর্ডার করতে{" "}
            <span className="font-semibold text-emerald-700">+ নতুন ঠিকানা</span> যোগ করুন।
          </div>
        ) : (
          addresses.map((addr) => (
            <AddressItemCard
              key={addr._id}
              addr={addr}
              onSetDefault={handleSetDefault}
              onDelete={handleDelete}
            />
          ))
        )}
      </div>
    </div>
  );
}
