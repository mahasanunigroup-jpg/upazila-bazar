import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import CommissionLog from "@/models/CommissionLog";

export async function GET(req) {
  await connectDB();
  const userId = new URL(req.url).searchParams.get("userId");
  const query = userId ? { userId } : {};
  const logs = await CommissionLog.find(query)
    .populate("userId", "name referralCode phone")
    .sort({ createdAt: -1 })
    .limit(30)
    .lean();
  return NextResponse.json({ logs });
}

export async function POST(req) {
  await connectDB();
  const { userId, action, amount, note, adminId } = await req.json();
  const num = Math.abs(Number(amount));
  if (!userId || !num) return NextResponse.json({ error: "সঠিক তথ্য দিন" }, { status: 400 });

  const isAdd = action === "add";
  const delta = isAdd ? num : -num;

  const user = await User.findByIdAndUpdate(
  userId,
  { $inc: { walletBalance: delta, totalReferralEarned: isAdd ? num : 0 } },
  { new: true }
);

  if (!user) return NextResponse.json({ error: "সদস্য পাওয়া যায়নি" }, { status: 404 });

  await CommissionLog.create({
    userId,
    type: isAdd ? "manual_bonus" : "manual_deduct",
    amount: num,
    note: note || (isAdd ? "অ্যাডমিন ম্যানুয়াল বোনাস" : "অ্যাডমিন অ্যাডজাস্টমেন্ট"),
    addedBy: adminId || null,
  });

  return NextResponse.json({ success: true, walletBalance: user.walletBalance });
}
