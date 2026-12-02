import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import ServiceArea from "@/models/ServiceArea";

export async function GET() {
  await connectDB();
  const areas = await ServiceArea.find().sort({ division: 1, district: 1, upazila: 1, union: 1 }).lean();
  return NextResponse.json({ areas });
}

export async function POST(req) {
  await connectDB();
  const { division, district = "", upazila = "", union = "", isActive } = await req.json();
  if (!division) return NextResponse.json({ error: "বিভাগ নির্বাচন করুন" }, { status: 400 });

  const filter = {
    division: division.trim(),
    district: district.trim(),
    upazila: upazila.trim(),
    union: union.trim(),
  };

  // ওপরের কোনো বড় স্তর চালু আছে কি না চেক করা
  const parentOn = await ServiceArea.findOne({
    isActive: true,
    $or: [
      ...(filter.district ? [{ division: filter.division, district: "", upazila: "", union: "" }] : []),
      ...(filter.upazila ? [{ division: filter.division, district: filter.district, upazila: "", union: "" }] : []),
      ...(filter.union ? [{ division: filter.division, district: filter.district, upazila: filter.upazila, union: "" }] : []),
    ],
  }).lean();

  if (isActive === false) {
    if (parentOn) {
      // ওপরের স্তর চালু থাকলে এই নির্দিষ্ট এলাকাটিকে ব্লক (isActive: false) হিসেবে সেভ করা
      await ServiceArea.findOneAndUpdate(filter, { ...filter, isActive: false }, { upsert: true });
    } else {
      // এমনিতে শুধু রেকর্ডটি মুছে ফেলা
      await ServiceArea.deleteOne(filter);
    }
    return NextResponse.json({ success: true });
  }

  // চালু (ON) করার সময় নিচের ছোট স্তরগুলোর পুরনো ওভাররাইড পরিষ্কার করা
  if (!filter.district) {
    await ServiceArea.deleteMany({ division: filter.division });
  } else if (!filter.upazila) {
    await ServiceArea.deleteMany({ division: filter.division, district: filter.district });
  } else if (!filter.union) {
    await ServiceArea.deleteMany({ division: filter.division, district: filter.district, upazila: filter.upazila });
  }

  if (parentOn) {
    // ওপরের স্তর চালু থাকলে আলাদা রেকর্ড না রেখে শুধু ব্লক রেকর্ড থাকলে মুছে দেওয়া
    await ServiceArea.deleteOne(filter);
  } else {
    await ServiceArea.findOneAndUpdate(filter, { ...filter, isActive: true }, { upsert: true });
  }

  return NextResponse.json({ success: true });
}
