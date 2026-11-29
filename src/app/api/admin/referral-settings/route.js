import { NextResponse } from "next/server";
import connectDB from "@/lib/db";
import ReferralSettings from "@/models/ReferralSettings";
import User from "@/models/User";

export async function GET() {
  try {
    await connectDB();

    const [settings, topReferrers] = await Promise.all([
      ReferralSettings.findOne().sort({ updatedAt: -1 }).lean(),
      User.find({ $or: [{ rightCount: { $gt: 0 } }, { leftCount: { $gt: 0 } }] })
        .select("name phone referralCode rightCount leftCount walletBalance")
        .sort({ rightCount: -1, leftCount: -1 })
        .limit(10)
        .lean(),
    ]);

    return NextResponse.json(
      {
        settings: settings || {
          isReferralActive: true,
          orderCommissionPercent: 2,
          milestones: [
            { pairCount: 10, bonusAmountOrPercent: 5, title: "সিলভার (১০:১০)" },
            { pairCount: 25, bonusAmountOrPercent: 10, title: "গোল্ড (২৫:২৫)" },
          ],
        },
        topReferrers,
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "ডাটা লোড এরর" },
      { status: 500 }
    );
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const body = await req.json();

    const cleanData = {
      isReferralActive: Boolean(body.isReferralActive),
      orderCommissionPercent: Number(body.orderCommissionPercent) || 0,
      milestones: Array.isArray(body.milestones)
        ? body.milestones.map((m) => ({
            title: String(m.title || ""),
            pairCount: Number(m.pairCount) || 0,
            bonusAmountOrPercent: Number(m.bonusAmountOrPercent) || 0,
          }))
        : [],
    };

    const updated = await ReferralSettings.findOneAndUpdate(
      {},
      { $set: cleanData },
      { new: true, upsert: true, runValidators: false }
    ).lean();

    return NextResponse.json({ success: true, settings: updated });
  } catch (error) {
    return NextResponse.json(
      { error: error.message || "সেভ এরর" },
      { status: 500 }
    );
  }
}
