import connectDB from "@/lib/mongodb";
import ServiceArea from "@/models/ServiceArea";
import { getAutoDivision } from "@/utils/bdDivisionMap";

export async function isServiceAreaActive({ division, district, upazila, union }) {
  await connectDB();
  const dist = (district || "").trim();
  const upz = (upazila || "").trim();
  const uni = (union || "").trim();
  const div = (division || getAutoDivision({ district: dist })).trim();

  const rules = await ServiceArea.find({ division: div }).lean();
  const match = (d, u, un) => rules.find((r) => (r.district || "") === d && (r.upazila || "") === u && (r.union || "") === un);

  // সবচেয়ে সুনির্দিষ্ট লেভেল (ইউনিয়ন -> উপজেলা -> জেলা -> বিভাগ) থেকে চেক করা
  const exactUnion = uni ? match(dist, upz, uni) : null;
  if (exactUnion) return exactUnion.isActive;

  const exactUpz = upz ? match(dist, upz, "") : null;
  if (exactUpz) return exactUpz.isActive;

  const exactDist = dist ? match(dist, "", "") : null;
  if (exactDist) return exactDist.isActive;

  const exactDiv = match("", "", "");
  return Boolean(exactDiv?.isActive);
}
