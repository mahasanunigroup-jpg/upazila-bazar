import connectDB from "@/lib/db";
import ServiceArea from "@/models/ServiceArea";

export async function checkServiceArea({ division, district, upazila, union }) {
  await connectDB();

  const areas = await ServiceArea.find({}).lean();

  if (!areas.some((a) => a.isActive === true)) {
    return {
      allowed: false,
      message: "দুঃখিত, বর্তমানে সব এলাকায় অর্ডার ও রেজিস্ট্রেশন সাময়িকভাবে বন্ধ রয়েছে।",
    };
  }

  const isMatch = (r, div, dist, upz, uni) =>
    (r.division || "") === (div || "") &&
    (r.district || "") === (dist || "") &&
    (r.upazila || "") === (upz || "") &&
    (r.union || "") === (uni || "");

  if (union && areas.some((r) => isMatch(r, division, district, upazila, union) && r.isActive === false)) {
    return { allowed: false, message: `দুঃখিত, ${union} ইউনিয়নে আমাদের সার্ভিস সাময়িকভাবে বন্ধ রয়েছে।` };
  }
  if (upazila && areas.some((r) => isMatch(r, division, district, upazila, "") && r.isActive === false)) {
    return { allowed: false, message: `দুঃখিত, ${upazila} উপজেলায় আমাদের সার্ভিস সাময়িকভাবে বন্ধ রয়েছে।` };
  }
  if (district && areas.some((r) => isMatch(r, division, district, "", "") && r.isActive === false)) {
    return { allowed: false, message: `দুঃখিত, ${district} জেলায় আমাদের সার্ভিস সাময়িকভাবে বন্ধ রয়েছে।` };
  }
  if (division && areas.some((r) => isMatch(r, division, "", "", "") && r.isActive === false)) {
    return { allowed: false, message: `দুঃখিত, ${division} বিভাগে আমাদের সার্ভিস সাময়িকভাবে বন্ধ রয়েছে।` };
  }

  const isActivated =
    (union && areas.some((r) => isMatch(r, division, district, upazila, union) && r.isActive === true)) ||
    (upazila && areas.some((r) => isMatch(r, division, district, upazila, "") && r.isActive === true)) ||
    (district && areas.some((r) => isMatch(r, division, district, "", "") && r.isActive === true)) ||
    (division && areas.some((r) => isMatch(r, division, "", "", "") && r.isActive === true));

  if (!isActivated) {
    return {
      allowed: false,
      message: `দুঃখিত, আপনার নির্বাচিত এলাকায় (${union || upazila || district || division}) এখনো আমাদের সার্ভিস চালু হয়নি।`,
    };
  }

  return { allowed: true };
}
