import { NextResponse } from "next/server";
import connectDB from "@/lib/mongodb";
import ServiceArea from "@/models/ServiceArea";

export async function GET() {
  try {
    await connectDB();
    const areas = await ServiceArea.find()
      .sort({ division: 1, district: 1, upazila: 1, union: 1 })
      .lean();
    return NextResponse.json({ areas });
  } catch (error) {
    return NextResponse.json({ areas: [], error: error.message }, { status: 500 });
  }
}

export async function POST(req) {
  try {
    await connectDB();
    const { division, district = "", upazila = "", union = "", isActive } = await req.json();
    if (!division) {
      return NextResponse.json({ error: "বিভাগ নির্বাচন করুন" }, { status: 400 });
    }

    const filter = {
      division: division.trim(),
      district: district.trim(),
      upazila: upazila.trim(),
      union: union.trim(),
    };

    // ওপরের স্তরগুলোর শর্ত তৈরি (খালি অ্যারে এড়াতে)
    const parentConditions = [];
    if (filter.district) {
      parentConditions.push({ division: filter.division, district: "", upazila: "", union: "" });
    }
    if (filter.upazila) {
      parentConditions.push({ division: filter.division, district: filter.district, upazila: "", union: "" });
    }
    if (filter.union) {
      parentConditions.push({ division: filter.division, district: filter.district, upazila: filter.upazila, union: "" });
    }

    const parentOn = parentConditions.length
      ? await ServiceArea.findOne({ isActive: true, $or: parentConditions }).lean()
      : null;

    if (isActive === false) {
      if (parentOn) {
        await ServiceArea.findOneAndUpdate(filter, { ...filter, isActive: false }, { upsert: true });
      } else {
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
      await ServiceArea.deleteOne(filter);
    } else {
      await ServiceArea.findOneAndUpdate(filter, { ...filter, isActive: true }, { upsert: true });
    }

    return NextResponse.json({ success: true });
  } catch (error) {
    console.error("ServiceArea POST Error:", error);
    return NextResponse.json({ error: "সার্ভিস এরিয়া আপডেট করতে সমস্যা হয়েছে" }, { status: 500 });
  }
}
