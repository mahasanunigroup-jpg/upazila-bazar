"use client";

import { useState, useEffect } from "react";
import { useRouter } from "next/navigation";

export default function AdminProductTable({ initialProducts }) {
  const router = useRouter();
  const [products, setProducts] = useState(initialProducts || []);
  const [search, setSearch] = useState("");
  const [deletingId, setDeletingId] = useState(null);
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(10);

  const filtered = products.filter(
    (p) =>
      p.title.toLowerCase().includes(search.toLowerCase()) ||
      p.shopName.toLowerCase().includes(search.toLowerCase())
  );

  useEffect(() => setPage(1), [search, perPage]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / perPage));
  const items = filtered.slice((page - 1) * perPage, page * perPage);

  const handleDelete = async (id, title) => {
    if (!window.confirm(`অ্যাডমিন অ্যাকশন: আপনি কি নিশ্চিতভাবে "${title}" পণ্যটি ডিলিট করতে চান?`)) return;
    setDeletingId(id);
    try {
      const res = await fetch(`/api/admin/products/${id}`, { method: "DELETE" });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message);
      setProducts((prev) => prev.filter((item) => item._id !== id));
      router.refresh();
    } catch (err) {
      alert(err.message || "ডিলিট ব্যর্থ হয়েছে");
    } finally {
      setDeletingId(null);
    }
  };

  return (
    <div className="space-y-4">
      <input
        type="text"
        placeholder="পণ্যের নাম বা দোকানের নাম লিখে খুঁজুন..."
        value={search}
        onChange={(e) => setSearch(e.target.value)}
        className="w-full sm:w-80 px-4 py-2 text-sm border border-gray-200 rounded-xl bg-white outline-none focus:border-emerald-600"
      />

      <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
        {items.length === 0 ? (
          <p className="p-8 text-center text-xs sm:text-sm text-gray-500">কোনো পণ্য পাওয়া যায়নি।</p>
        ) : (
          <table className="w-full text-left border-collapse text-xs sm:text-sm">
            <thead>
              <tr className="bg-gray-50 border-b text-gray-600">
                <th className="py-3 px-3 sm:px-4">পণ্য</th>
                <th className="py-3 px-3 sm:px-4">দোকান (Shop)</th>
                <th className="py-3 px-3 sm:px-4">মূল্য</th>
                <th className="py-3 px-3 sm:px-4 text-right">অ্যাকশন</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-100">
              {items.map((prod) => (
                <tr key={prod._id} className="hover:bg-gray-50">
                  <td className="py-2.5 px-3 sm:px-4 flex items-center gap-2.5 min-w-0">
                    <img src={prod.image} alt={prod.title} className="w-10 h-10 rounded-lg object-cover border shrink-0" />
                    <div className="min-w-0">
                      <p className="font-semibold text-gray-800 line-clamp-1">{prod.title}</p>
                      <p className="text-[11px] text-gray-400">{prod.category}</p>
                    </div>
                  </td>
                  <td className="py-2.5 px-3 sm:px-4 text-gray-600 font-medium">{prod.shopName}</td>
                  <td className="py-2.5 px-3 sm:px-4 font-bold text-gray-800 whitespace-nowrap">৳{prod.price}</td>
                  <td className="py-2.5 px-3 sm:px-4 text-right whitespace-nowrap">
                    <button
                      disabled={deletingId === prod._id}
                      onClick={() => handleDelete(prod._id, prod.title)}
                      className="px-2.5 py-1.5 text-xs font-semibold bg-red-50 text-red-600 hover:bg-red-100 rounded-lg disabled:opacity-50 cursor-pointer"
                    >
                      {deletingId === prod._id ? "মুছছে..." : "ডিলিট"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}

        {/* পেজিনেশন বার */}
        {filtered.length > 0 && (
          <div className="px-3.5 py-3 bg-gray-50/70 border-t border-gray-100 flex flex-wrap items-center justify-between gap-2 text-xs">
            <div className="flex items-center gap-2 text-gray-600">
              <span>প্রতি পেজে:</span>
              <select
                value={perPage}
                onChange={(e) => setPerPage(Number(e.target.value))}
                className="px-2 py-1 bg-white border border-gray-200 rounded-lg font-semibold outline-none"
              >
                {[10, 20, 50].map((n) => (
                  <option key={n} value={n}>{n.toLocaleString("bn-BD")} টি</option>
                ))}
              </select>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                disabled={page <= 1}
                onClick={() => setPage((p) => p - 1)}
                className="px-3 py-1 rounded-lg border bg-white hover:bg-gray-100 disabled:opacity-40 font-semibold cursor-pointer"
              >
                ← পূর্ববর্তী
              </button>
              <span className="font-semibold text-gray-700">
                পেজ {page.toLocaleString("bn-BD")} / {totalPages.toLocaleString("bn-BD")}
              </span>
              <button
                type="button"
                disabled={page >= totalPages}
                onClick={() => setPage((p) => p + 1)}
                className="px-3 py-1 rounded-lg border bg-emerald-600 text-white hover:bg-emerald-700 disabled:opacity-40 font-semibold cursor-pointer"
              >
                পরবর্তী →
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
