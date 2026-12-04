import { Suspense } from "react";
import { connection } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import connectDB from "@/lib/db";
import Product from "@/models/Product";
import Review from "@/models/Review";
import User from "@/models/User";
import HomeClient from "@/components/HomeClient";
import NoticeBanner from "@/components/NoticeBanner";

const optImg = (u) =>
  u?.includes("://cloudinary.com") && u.includes("/upload/")
    ? u.replace(
        "/upload/",
        "/upload/f_auto,q_auto:best,dpr_auto,w_600,c_limit/",
      )
    : u || "";

async function getInitialUser() {
  try {
    const token = (await cookies()).get("token")?.value;
    if (!token) return null;
    const { payload } = await jwtVerify(
      token,
      new TextEncoder().encode(process.env.JWT_SECRET),
    );
    const uid = payload.userId || payload.id || payload._id;
    if (!uid) return null;

    await connectDB();
    const u = await User.findById(uid)
      .select("_id name email role shopName")
      .lean();
    return u
      ? {
          _id: u._id.toString(),
          id: u._id.toString(),
          role: u.role,
          name: u.name || "",
          email: u.email || "",
          shopName: u.shopName || "",
        }
      : {
          _id: String(uid),
          id: String(uid),
          role: payload.role || null,
          name: payload.name || "",
          email: payload.email || "",
          shopName: payload.shopName || "",
        };
  } catch {
    return null;
  }
}

async function getInitialProducts() {
  await connection();
  try {
    await connectDB();
    const [rawProducts, allReviews, sellers] = await Promise.all([
      Product.find({})
        .select(
          "title description price image category stock district upazila union moholla sellerId shopName sellerName rating numReviews",
        )
        .sort({ createdAt: -1 })
        .limit(120)
        .lean(),
      Review.find({}).select("productId rating").lean(),
      User.find({ role: "seller" })
        .select("_id isShopOpen autoSchedule shopOpenTime shopCloseTime")
        .lean(),
    ]);

    const nowTime = new Intl.DateTimeFormat("en-GB", {
      timeZone: "Asia/Dhaka",
      hour: "2-digit",
      minute: "2-digit",
      hour12: false,
    }).format(new Date());
    const shopOpenMap = new Map(
      sellers.map((s) => {
        const inTime =
          s.shopOpenTime &&
          s.shopCloseTime &&
          (s.shopOpenTime <= s.shopCloseTime
            ? nowTime >= s.shopOpenTime && nowTime <= s.shopCloseTime
            : nowTime >= s.shopOpenTime || nowTime <= s.shopCloseTime);
        const open = s.autoSchedule ? Boolean(inTime) : s.isShopOpen !== false;
        return [s._id.toString(), open];
      }),
    );

    const ratingMap = {};
    allReviews.forEach((r) => {
      const pid = r.productId?.toString();
      if (!pid) return;
      ratingMap[pid] = {
        sum: (ratingMap[pid]?.sum || 0) + Number(r.rating || 0),
        count: (ratingMap[pid]?.count || 0) + 1,
      };
    });

    return rawProducts.map((p) => {
      const pid = p._id.toString();
      const sid = p.sellerId ? p.sellerId.toString() : "";
      const st = ratingMap[pid];
      return {
        _id: pid,
        title: p.title || "",
        description: p.description || "",
        price: Number(p.price) || 0,
        image: optImg(p.image),
        category: p.category || "মুদি",
        stock: Number(p.stock) || 10,
        district: p.district || "",
        upazila: p.upazila || "",
        union: p.union || "",
        moholla: p.moholla || "",
        sellerId: sid,
        shopName: p.shopName || "উপজেলা ভেরিফায়েড স্টোর",
        sellerName: p.sellerName || "স্থানীয় বিক্রেতা",
        isShopOpen: sid && shopOpenMap.has(sid) ? shopOpenMap.get(sid) : true,
        rating: st?.count
          ? Number((st.sum / st.count).toFixed(1))
          : Number(p.rating) || 0,
        numReviews: st ? st.count : Number(p.numReviews) || 0,
      };
    });
  } catch (error) {
    console.error("Home Page Fetch Error:", error);
    return [];
  }
}

async function HomeContent() {
  const [initialProducts, initialUser] = await Promise.all([
    getInitialProducts(),
    getInitialUser(),
  ]);
  return (
    <HomeClient initialProducts={initialProducts} initialUser={initialUser} />
  );
}

export default function HomePage() {
  return (
    <>
      <NoticeBanner />
      <Suspense
        fallback={
          <div className="min-h-screen bg-gray-50 flex items-center justify-center">
            <p className="text-emerald-600 font-bold text-lg animate-pulse">
              উপজেলা বাজার লোড হচ্ছে...
            </p>
          </div>
        }
      >
        <HomeContent />
      </Suspense>
    </>
  );
}
