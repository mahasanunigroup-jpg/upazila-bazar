import mongoose from "mongoose";

// কাস্টমারের একাধিক ডেলিভারি ঠিকানার সাব-স্কিমা
const addressSchema = new mongoose.Schema(
  {
    label: {
      type: String,
      enum: ["বাসা", "অফিস", "দোকান", "অন্যান্য"],
      default: "বাসা",
    },
    receiverName: {
      type: String,
      required: [true, "প্রাপকের নাম আবশ্যক"],
      trim: true,
    },
    phone: {
      type: String,
      required: [true, "মোবাইল নম্বর আবশ্যক"],
      trim: true,
    },
    union: {
      type: String,
      required: [true, "ইউনিয়ন বা পৌরসভার নাম আবশ্যক"],
      trim: true,
    },
    villageOrWard: {
      type: String,
      required: [true, "গ্রাম বা ওয়ার্ডের তথ্য আবশ্যক"],
      trim: true,
    },
    landmark: {
      type: String,
      trim: true,
      default: "",
    },
    isDefault: {
      type: Boolean,
      default: false,
    },
  },
  { _id: true },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    phone: { type: String, unique: true, sparse: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: [
        "customer",
        "seller",
        "rider",
        "admin",
        "super_admin",
        "division_admin",
        "district_admin",
        "upazila_admin",
        "union_admin",
      ],
      default: "customer",
    },
    // কর্পোরেট কাস্টমার পরিচয়
    accountType: {
      type: String,
      enum: ["regular", "corporate"],
      default: "corporate",
    },
    companyName: { type: String, trim: true, default: "" },

    // বাইনারি রেফারেল ও মাইলস্টোন সিস্টেম (কর্পোরেট কাস্টমারদের জন্য)
    referralCode: { type: String, unique: true, sparse: true, index: true }, // যেমন: UB-849201
    referredBy: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
      index: true,
    }, // স্পন্সর
    parentId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    }, // ট্রিতে যার নিচে বসেছে
    position: { type: String, enum: ["right", "left", null], default: null }, // ডানে নাকি বামে
    leftChild: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    rightChild: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    leftCount: { type: Number, default: 0, min: 0 }, // বাম পাশের মোট রেফারেল সংখ্যা
    rightCount: { type: Number, default: 0, min: 0 }, // ডান পাশের মোট রেফারেল সংখ্যা
    achievedMilestones: { type: [Number], default: [] }, // অর্জিত মাইলস্টোন পেয়ার (যেমন:)
    totalReferralEarned: { type: Number, default: 0, min: 0 }, // মোট রেফারেল আয় ট্র্যাকিং
    isReferralFrozen: {
      type: Boolean,
      default: false,
    },

    customId: { type: String, unique: true, sparse: true },
    shopName: { type: String, default: "" },
    marketName: { type: String, default: "" }, // সেলারের বাজার / হাটের নাম (যেমন: আমতলা বাজার, হাজী মার্কেট)
    division: { type: String, default: "" },
    district: { type: String, default: "" },
    upazila: { type: String, default: "" },
    union: { type: String, default: "" },
    moholla: { type: String, default: "" }, // গ্রাম / মহল্লা বা বাজারের নাম
    address: { type: String, default: "" },

    // কাস্টমারের সেভ করা ডেলিভারি ঠিকানাসমূহ
    addresses: {
      type: [addressSchema],
      default: [],
    },

    // কাস্টমার ক্যাশব্যাক ওয়ালেট (রেজিস্টার্ড/কর্পোরেট কাস্টমারদের জন্য)
    walletBalance: { type: Number, default: 0, min: 0 },
    totalCashbackEarned: { type: Number, default: 0, min: 0 },
    totalCashbackUsed: { type: Number, default: 0, min: 0 },

    // অ্যাডমিন ও রাইডারের বিস্তারিত বায়োডাটা
    biodata: {
      avatar: { type: String, default: "" },
      fatherName: { type: String, default: "" },
      motherName: { type: String, default: "" },
      nidNumber: { type: String, default: "" },
      nidFrontImage: { type: String, default: "" },
      nidBackImage: { type: String, default: "" },
      dateOfBirth: { type: String, default: "" },
      bloodGroup: { type: String, default: "" },
      emergencyPhone: { type: String, default: "" },
      permanentAddress: { type: String, default: "" },
      presentAddress: { type: String, default: "" },
      vehicleType: { type: String, default: "" },
    },

    isApproved: { type: Boolean, default: true },
    isBlocked: { type: Boolean, default: false },
    status: { type: String, default: "active" },
    registeredDeviceId: { type: String, default: "" },
    deviceInfo: { type: String, default: "" },
    activeSessionId: { type: String, default: "" },
    lastActiveAt: { type: Date, default: null },
  },
  { timestamps: true },
);

// কর্পোরেট কাস্টমার তৈরি হওয়ার আগে অটো ইউনিক referralCode জেনারেট করা
// কর্পোরেট কাস্টমার তৈরি হওয়ার আগে অটো ইউনিক referralCode জেনারেট করা
userSchema.pre("save", async function () {
  if (
    !this.referralCode &&
    this.role === "customer" &&
    this.accountType === "corporate"
  ) {
    let isUnique = false;
    let digits = 3; // প্রথমে ৩ ডিজিট (UB100 - UB999) দিয়ে শুরু করবে
    let attempts = 0;

    while (!isUnique) {
      const min = Math.pow(10, digits - 1);
      const max = Math.pow(10, digits) - 1;
      const code = `UB${Math.floor(min + Math.random() * (max - min + 1))}`;
      const existing = await mongoose.models.User.findOne({
        referralCode: code,
      })
        .select("_id")
        .lean();
      if (!existing) {
        this.referralCode = code;
        isUnique = true;
      }
      attempts++;
      if (attempts > 20) digits++; // সব ৩ ডিজিট পূর্ণ হয়ে গেলে অটো ৪ ডিজিট হবে
    }
  }
});

userSchema.index({
  role: 1,
  division: 1,
  district: 1,
  upazila: 1,
  union: 1,
  marketName: 1,
});
userSchema.index({ createdAt: -1 });
userSchema.index({ rightCount: -1, leftCount: -1 }); // লিডারবোর্ড ফাস্ট লোডিংয়ের জন্য

if (mongoose.models.User) {
  delete mongoose.models.User;
}

const User = mongoose.model("User", userSchema);
export default User;
