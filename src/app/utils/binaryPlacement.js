import User from "@/models/User";
import ReferralSettings from "@/models/ReferralSettings";

export async function placeUserInBinaryTree(newUserId, referralCode) {
  if (!referralCode) return;

  const sponsor = await User.findOne({ referralCode: referralCode.trim().toUpperCase() })
    .select("_id rightChild leftChild rightCount leftCount")
    .lean();
  if (!sponsor) return;

  await User.findByIdAndUpdate(newUserId, { referredBy: sponsor._id });

  // ১. কোন পাশে বসবে তা নির্ধারণ: ডানে <= বাম হলে ডানে, নাহলে বামে (ডান -> বাম সিরিয়াল)
  const targetSide = (sponsor.rightCount || 0) <= (sponsor.leftCount || 0) ? "right" : "left";

  // ২. ওই পাশের চেইনের একদম শেষ (নিচের) সদস্য খুঁজে বের করা
  let currentId = sponsor._id;
  let nextChildId = targetSide === "right" ? sponsor.rightChild : sponsor.leftChild;

  while (nextChildId) {
    const childNode = await User.findById(nextChildId).select("_id rightChild").lean();
    if (!childNode) break;
    currentId = childNode._id;
    nextChildId = childNode.rightChild; // চেইনের নিচের লিংক হিসেবে rightChild ব্যবহার করা হলো
  }

  // ৩. চেইনের একদম নিচে নতুন ইউজারকে বসানো
  if (currentId.toString() === sponsor._id.toString()) {
    const updateField = targetSide === "right" ? { rightChild: newUserId } : { leftChild: newUserId };
    await User.findByIdAndUpdate(sponsor._id, updateField);
    await User.findByIdAndUpdate(newUserId, { parentId: sponsor._id, position: targetSide });
  } else {
    await User.findByIdAndUpdate(currentId, { rightChild: newUserId });
    await User.findByIdAndUpdate(newUserId, { parentId: currentId, position: targetSide });
  }

  // ৪. স্পন্সরের ডান/বাম কাউন্ট বাড়ানো ও মাইলস্টোন বোনাস চেক করা
  const incField = targetSide === "right" ? { rightCount: 1 } : { leftCount: 1 };
  const updatedSponsor = await User.findByIdAndUpdate(sponsor._id, { $inc: incField }, { new: true });

  if (updatedSponsor) {
    const settings = await ReferralSettings.findOne().lean();
    if (settings?.isReferralActive && settings.milestones?.length > 0) {
      for (const m of settings.milestones) {
        if (
          updatedSponsor.rightCount >= m.pairCount &&
          updatedSponsor.leftCount >= m.pairCount &&
          !updatedSponsor.achievedMilestones.includes(m.pairCount)
        ) {
          await User.findByIdAndUpdate(updatedSponsor._id, {
            $inc: {
              walletBalance: m.bonusAmountOrPercent,
              totalReferralEarned: m.bonusAmountOrPercent,
            },
            $push: { achievedMilestones: m.pairCount },
          });
        }
      }
    }
  }
}
