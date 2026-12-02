import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import User from "@/models/User";
import { placeUserInBinaryTree } from "@/app/utils/binaryPlacement";

export async function POST(req) {
  await connectDB();
  const { userId, newSponsorCode } = await req.json();
  const code = String(newSponsorCode || "").trim().toUpperCase();
  if (!userId || !code) return NextResponse.json({ error: "নতুন স্পন্সরের কোড দিন" }, { status: 400 });

  const [user, sponsor] = await Promise.all([
    User.findById(userId),
    User.findOne({ referralCode: code }),
  ]);

  if (!user) return NextResponse.json({ error: "সদস্য পাওয়া যায়নি" }, { status: 404 });
  if (!sponsor) return NextResponse.json({ error: "এই রেফারেল কোডের কোনো স্পন্সর নেই" }, { status: 404 });
  if (String(user._id) === String(sponsor._id)) {
    return NextResponse.json({ error: "নিজেকে নিজের স্পন্সর করা যাবে না" }, { status: 400 });
  }
  if (String(user.referredBy) === String(sponsor._id)) {
    return NextResponse.json({ error: "এই সদস্য ইতিমধ্যেই উক্ত স্পন্সরের টিমে আছেন" }, { status: 400 });
  }

  // সার্কুলার লুপ চেক (নিজের ডাউনলাইনকে স্পন্সর বানানো ব্লক)
  let curr = sponsor;
  const visited = new Set([String(user._id)]);
  while (curr?.parentId || curr?.referredBy) {
    const pid = String(curr.parentId || curr.referredBy);
    if (visited.has(pid)) {
      return NextResponse.json({ error: "নিজের ডাউনলাইন সদস্যকে স্পন্সর বানানো যাবে না!" }, { status: 400 });
    }
    visited.add(pid);
    curr = await User.findById(pid).select("parentId referredBy").lean();
  }

  // ১. পুরনো প্যারেন্টের চেইন লিংক ক্লিন করা (যদি নিচে চাইল্ড থাকে, তাকে উপরে জুড়ে দেওয়া)
  if (user.parentId) {
    const oldParent = await User.findById(user.parentId).select("rightChild leftChild").lean();
    if (oldParent) {
      const nextChild = user.rightChild || null;
      if (String(oldParent.rightChild) === String(user._id)) {
        await User.findByIdAndUpdate(oldParent._id, { rightChild: nextChild });
        if (nextChild) await User.findByIdAndUpdate(nextChild, { parentId: oldParent._id });
      } else if (String(oldParent.leftChild) === String(user._id)) {
        await User.findByIdAndUpdate(oldParent._id, { leftChild: nextChild });
        if (nextChild) await User.findByIdAndUpdate(nextChild, { parentId: oldParent._id });
      }
    }
  }

  // ২. পুরনো স্পন্সরের ডান/বাম কাউন্ট কমানো
  if (user.referredBy && user.position) {
    const decField = user.position === "right" ? { rightCount: -1 } : { leftCount: -1 };
    await User.findByIdAndUpdate(user.referredBy, { $inc: decField });
  }

  // ৩. ইউজারের প্লেসমেন্ট রিসেট করে নতুন স্পন্সরের চেইনে বসানো
  await User.findByIdAndUpdate(user._id, {
    referredBy: null,
    parentId: null,
    position: null,
    rightChild: null,
  });

  await placeUserInBinaryTree(user._id, code);

  return NextResponse.json({
    success: true,
    message: `${user.name}-কে ${sponsor.name} (${sponsor.referralCode})-এর টিমে ট্রান্সফার করা হয়েছে`,
  });
}
