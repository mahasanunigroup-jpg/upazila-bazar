import { z } from "zod";

// সেলার দোকান ON/OFF ও সময়সূচি ভ্যালিডেশন
export const shopStatusSchema = z.object({
  isShopOpen: z.boolean().optional(),
  autoSchedule: z.boolean().optional(),
  shopOpenTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  shopCloseTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
});

// কাস্টমার অর্ডার ভ্যালিডেশন
export const orderSchema = z.object({
  items: z.array(z.object({
    productId: z.string().min(1),
    quantity: z.number().int().positive(),
  })).min(1, "কমপক্ষে একটি পণ্য থাকতে হবে"),
  address: z.string().min(3, "সঠিক ঠিকানা দিন"),
  phone: z.string().regex(/^01[3-9]\d{8}$/, "সঠিক বাংলাদেশি মোবাইল নম্বর দিন"),
});

// পেআউট/উইথড্র ভ্যালিডেশন
export const withdrawSchema = z.object({
  amount: z.number().min(50, "সর্বনিম্ন ৫০ টাকা উত্তোলনযোগ্য"),
  method: z.enum(["bkash", "nagad", "rocket", "bank"]),
  accountNumber: z.string().min(11, "সঠিক অ্যাকাউন্ট নম্বর দিন"),
});
