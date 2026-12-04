import User from "@/models/User";

// স্পন্সরের ডান/বাম লেগে সবচেয়ে নিচের খালি জায়গায় নতুন সদস্য বসানো ও কাউন্ট আপডেট করা
export async function placeUserInBinaryTree(newUserId, sponsorCode) {
  const code = String(sponsorCode || "").trim().toUpperCase();
  if (!newUserId || !code) return null;

  const [newUser, sponsor] = await Promise.all([
    User.findById(newUserId),
    User.findOne({ referralCode: code }),
  ]);

  if (!newUser || !sponsor || String(newUser._id) === String(sponsor._id)) return null;
  if (sponsor.isReferralFrozen) return null;

  // স্পন্সরের যে পাশে সদস্য কম (অথবা ডিফল্ট right) সেই পাশ নির্বাচন
  const leg = (sponsor.rightCount || 0) <= (sponsor.leftCount || 0) ? "right" : "left";
  const childField = leg === "right" ? "rightChild" : "leftChild";
  const countField = leg === "right" ? "rightCount" : "leftCount";

  // নির্বাচিত লেগের একদম নিচের খালি প্যারেন্ট খুঁজে বের করা
  let parent = sponsor;
  const visited = new Set([String(parent._id)]);

  while (parent[childField]) {
    const nextId = String(parent[childField]);
    if (visited.has(nextId)) break;
    visited.add(nextId);
    const nextUser = await User.findById(nextId).select("_id rightChild leftChild");
    if (!nextUser) break;
    parent = nextUser;
  }

  // ১. প্যারেন্ট ও নতুন সদস্যের লিংক আপডেট
  await Promise.all([
    User.findByIdAndUpdate(parent._id, { [childField]: newUser._id }),
    User.findByIdAndUpdate(newUser._id, {
      referredBy: sponsor._id,
      parentId: parent._id,
      position: leg,
    }),
    User.findByIdAndUpdate(sponsor._id, { $inc: { [countField]: 1 } }),
  ]);

  return { sponsorId: sponsor._id, parentId: parent._id, position: leg };
}
