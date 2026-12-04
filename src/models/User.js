import mongoose from "mongoose";

const addressSchema = new mongoose.Schema(
  {
    label: { type: String, enum: ["বাসা", "অফিস", "দোকান", "অন্যান্য"], default: "বাসা" },
    receiverName: { type: String, required: [true, "প্রাপকের নাম আবশ্যক"], trim: true },
    phone: { type: String, required: [true, "মোবাইল নম্বর আবশ্যক"], trim: true },
    union: { type: String, required: [true, "ইউনিয়ন বা পৌরসভার নাম আবশ্যক"], trim: true },
    villageOrWard: { type: String, required: [true, "গ্রাম বা ওয়ার্ডের তথ্য আবশ্যক"], trim: true },
    landmark: { type: String, trim: true, default: "" },
    isDefault: { type: Boolean, default: false },
  },
  { _id: true },
);

const shopLogSchema = new mongoose.Schema(
  {
    date: { type: String, required: true }, // "YYYY-MM-DD" (Asia/Dhaka)
    openedAt: { type: Date, required: true },
    closedAt: { type: Date, default: null },
    durationMinutes: { type: Number, default: 0, min: 0 },
  },
  { _id: false },
);

const userSchema = new mongoose.Schema(
  {
    name: { type: String, required: true },
    email: { type: String, unique: true, sparse: true },
    phone: { type: String, unique: true, sparse: true },
    password: { type: String, required: true },
    role: {
      type: String,
      enum: ["customer", "seller", "rider", "admin", "super_admin", "division_admin", "district_admin", "upazila_admin", "union_admin"],
      default: "customer",
    },
    accountType: { type: String, enum: ["regular", "corporate"], default: "corporate" },
    companyName: { type: String, trim: true, default: "" },

    referralCode: { type: String, unique: true, sparse: true, index: true },
    referredBy: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null, index: true },
    parentId: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    position: { type: String, enum: ["right", "left", null], default: null },
    leftChild: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    rightChild: { type: mongoose.Schema.Types.ObjectId, ref: "User", default: null },
    leftCount: { type: Number, default: 0, min: 0 },
    rightCount: { type: Number, default: 0, min: 0 },
    achievedMilestones: { type: [Number], default: [] },
    totalReferralEarned: { type: Number, default: 0, min: 0 },
    isReferralFrozen: { type: Boolean, default: false },

    customId: { type: String, unique: true, sparse: true },
    shopName: { type: String, default: "" },
    marketName: { type: String, default: "" },
    division: { type: String, default: "" },
    district: { type: String, default: "" },
    upazila: { type: String, default: "" },
    union: { type: String, default: "" },
    moholla: { type: String, default: "" },
    address: { type: String, default: "" },

    // সেলার দোকান ON/OFF, অটো সময়সূচি ও দৈনিক খোলা থাকার রিপোর্ট
    isShopOpen: { type: Boolean, default: true },
    autoSchedule: { type: Boolean, default: false },
    shopOpenTime: { type: String, default: "09:00" },
    shopCloseTime: { type: String, default: "22:00" },
    shopLastOpenedAt: { type: Date, default: Date.now },
    shopLogs: { type: [shopLogSchema], default: [] },

    addresses: { type: [addressSchema], default: [] },

    walletBalance: { type: Number, default: 0, min: 0 },
    totalCashbackEarned: { type: Number, default: 0, min: 0 },
    totalCashbackUsed: { type: Number, default: 0, min: 0 },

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

userSchema.pre("save", async function () {
  if (!this.referralCode && this.role === "customer" && this.accountType === "corporate") {
    let isUnique = false;
    let digits = 3;
    let attempts = 0;

    while (!isUnique) {
      const min = Math.pow(10, digits - 1);
      const max = Math.pow(10, digits) - 1;
      const code = `UB${Math.floor(min + Math.random() * (max - min + 1))}`;
      const existing = await mongoose.models.User.findOne({ referralCode: code }).select("_id").lean();
      if (!existing) {
        this.referralCode = code;
        isUnique = true;
      }
      attempts++;
      if (attempts > 20) digits++;
    }
  }
});

userSchema.index({ role: 1, division: 1, district: 1, upazila: 1, union: 1, marketName: 1 });
userSchema.index({ createdAt: -1 });
userSchema.index({ rightCount: -1, leftCount: -1 });

if (mongoose.models.User) delete mongoose.models.User;

export default mongoose.model("User", userSchema);
