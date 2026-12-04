import { NextResponse } from "next/server";
import { cookies } from "next/headers";
import { jwtVerify } from "jose";
import { z } from "zod";
import connectDB from "@/lib/db";
import Product from "@/models/Product";
import { getCached, redis } from "@/lib/redis";

const createProductSchema = z.object({
  title: z.string().min(2, "পণ্যের নাম আবশ্যক"),
  description: z.string().optional().default(""),
  price: z.coerce.number().positive("সঠিক মূল্য দিন"),
  image: z.string().min(1, "পণ্যের ছবি আবশ্যক"),
  category: z.string().min(1, "ক্যাটাগরি নির্বাচন করুন"),
  stock: z.coerce.number().int().nonnegative().optional().default(10),
  district: z.string().optional().default("কিশোরগঞ্জ"),
  upazila: z.string().optional().default("ভৈরব"),
  union: z.string().optional().default(""),
  shopName: z.string().optional(),
  sellerName: z.string().optional(),
});

// ১. Upstash Redis ক্যাশড GET API
export async function GET() {
  try {
    const products = await getCached(
      "products:latest:60",
      async () => {
        await connectDB();
        return Product.find({})
          .select("title price image category stock district upazila union sellerId shopName sellerName")
          .sort({ createdAt: -1 })
          .limit(60)
          .lean();
      },
      60
    );

    return NextResponse.json(products, {
      status: 200,
      headers: {
        "Cache-Control": "public, s-maxage=60, stale-while-revalidate=300",
      },
    });
  } catch (error) {
    console.error("Fetch Products Error:", error);
    return NextResponse.json({ message: "পণ্য লোড করতে সমস্যা হয়েছে" }, { status: 500 });
  }
}

// ২. Zod ভ্যালিডেটেড POST API + ক্যাশ ইনভ্যালিডেশন
export async function POST(req) {
  try {
    const cookieStore = await cookies();
    const token = cookieStore.get("token")?.value;
    if (!token) return NextResponse.json({ error: "অনুগ্রহ করে আগে লগইন করুন" }, { status: 401 });

    const { payload } = await jwtVerify(token, new TextEncoder().encode(process.env.JWT_SECRET));
    const currentSellerId = payload.userId || payload.id || payload._id;
    if (!currentSellerId) return NextResponse.json({ error: "টোকেনে সেলার আইডি পাওয়া যায়নি" }, { status: 400 });

    const parsed = createProductSchema.safeParse(await req.json());
    if (!parsed.success) {
      return NextResponse.json({ error: parsed.error.issues[0]?.message || "ভুল তথ্য দেওয়া হয়েছে" }, { status: 400 });
    }

    await connectDB();
    const newProduct = await Product.create({
      ...parsed.data,
      sellerId: currentSellerId,
      shopName: parsed.data.shopName || "উপজেলা ভেরিফায়েড স্টোর",
      sellerName: parsed.data.sellerName || payload.name || "স্থানীয় বিক্রেতা",
    });

    if (redis) await redis.del("products:latest:60").catch(() => {});

    return NextResponse.json(
      { success: true, message: "পণ্য সফলভাবে যুক্ত হয়েছে!", product: newProduct },
      { status: 201 }
    );
  } catch (error) {
    console.error("Create Product Error:", error);
    return NextResponse.json({ error: "আপলোড ব্যর্থ হয়েছে: " + error.message }, { status: 500 });
  }
}
