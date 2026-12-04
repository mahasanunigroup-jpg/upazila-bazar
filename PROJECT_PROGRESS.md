# 🛒 উপজেলা বাজার (Upazila Bazar) — All Bangladesh E-Commerce Platform

সারা বাংলাদেশের সব বিভাগ, জেলা, উপজেলা ও ইউনিয়ন পর্যায়ের কাস্টমার, সেলার, রাইডার এবং অ্যাডমিনদের জন্য তৈরি মাল্টি-ভেন্ডর লোকাল ই-কমার্স ও বাইনারি রেফারেল প্ল্যাটফর্ম।

---

## ✅ এখন পর্যন্ত সম্পন্ন হওয়া কাজসমূহ (Completed Features & Fixes)

### ১. প্রোডাকশন সিকিউরিটি, স্পিড ও মনিটরিং সেটআপ

- **সিকিউরিটি কী রিসেট ও 2FA:** `MONGODB_URI`, `CLOUDINARY_API_KEY`, `CLOUDINARY_API_SECRET`, `JWT_SECRET`, `SMTP_PASS` রিসেট এবং Vercel 2FA সক্রিয়করণ।
- **Zod ভ্যালিডেশন (`src/lib/validators.js` ও `src/app/api/products/route.js`):** সার্ভার-সাইড ইনপুট ভ্যালিডেশন ও সুরক্ষা।
- **Upstash Redis ক্যাশিং (`src/lib/redis.js` ও `src/app/api/products/route.js`):** সুপার-ফাস্ট প্রোডাক্ট লোডিং (`products:latest:60`) ও নতুন পণ্য যোগ হলে অটো-ক্যাশ ইনভ্যালিডেশন।
- **Pusher ও Sentry:** রিয়াল-টাইম ইভেন্ট (`pusher`, `pusher-js`) ও প্রোডাকশন এরর মনিটরিং (`@sentry/nextjs`) ইন্টিগ্রেশন।
- **বিল্ড এরর ফিক্স (`src/app/utils/binaryPlacement.js`):** `placeUserInBinaryTree` ফাংশন ফিক্স ও সফল Vercel Production ডিপ্লয়মেন্ট।

### ২. অ্যাডমিন প্যানেল ও UI অপ্টিমাইজেশন (Mobile-First & Responsive)

- **অর্ডার ম্যানেজমেন্ট (`src/app/admin/orders/page.jsx`):** বাংলা ডেলিভারি স্ট্যাটাস ব্যাজ, সার্ভার-সাইড পেজিনেশন (`১৫ / ৩০ / ৫০`) ও ফ্লেক্স-র‍্যাপ ফিক্স।
- **আয়, ব্যয় ও কমিশন হিসাব (`src/app/admin/finance/page.jsx` & `RegionalExpenseSection.jsx`):** পৃথক কার্ড লেআউট ও `createPortal` ভিত্তিক ইন-অ্যাপ ভাউচার প্রিন্ট মডাল।
- **বাইনারি রেফারেল ও মাইলস্টোন (`ReferralControlForm.jsx`, `ReferralMemberTable.jsx`, `BinaryTreeView.jsx`):** ক্রমিক নম্বর, অ্যাকশন বাটন, Excel/Print রিপোর্ট ও স্ক্রল-ফ্রি রেসপনসিভ ট্রি ভিউ।
- **পেআউট, ক্যাশ গ্রহণ, অডিট লগ ও মাস্টার লেজার:** `AdminWithdrawalsClient.jsx`, `AdminRiderCashClient.jsx`, `AdminTransactionsClient.jsx`, `AuditLogsView.jsx`, `CashbackSettingCard.jsx`, `AdminProductTable.jsx` অপ্টিমাইজেশন।
- **সুপার অ্যাডমিন → সেলার নেভিগেশন (`src/app/seller/layout.jsx`):** ইমপারসোনেট সেশনে হেডারে **"🛡️ অ্যাডমিন প্যানেল"** প্রত্যাবর্তন বাটন।

### ৩. সেলার দোকান অন/অফ (`ON/OFF`), সময়সূচি ও দৈনিক খোলা থাকার রিপোর্ট

- **ডাটাবেস মডেল (`src/models/User.js`):** `isShopOpen`, `autoSchedule`, `shopOpenTime`, `shopCloseTime`, `shopLastOpenedAt` এবং `shopLogs` যুক্ত।
- **সেলার ড্যাশবোর্ড কন্ট্রোল (`src/app/seller/dashboard/page.jsx`):** আলাদা ফাইল ছাড়াই Server Action (`toggleShopAction`, `saveScheduleAction`) দিয়ে ১-ক্লিক ON/OFF সুইচ, অটো সময়সূচি ইনসেট বক্স (`খোলা` ও `বন্ধ` সময়, Emerald সেভ বাটন) এবং আজকের লাইভ সক্রিয় সময় (`আজ সক্রিয়: X ঘণ্টা Y মিনিট`) প্রদর্শন।
- **দৈনিক খোলা থাকার ইতিহাস পেজ (`src/app/seller/shop-history/page.jsx`):** তারিখভিত্তিক মোট খোলা থাকার সময়ের আলাদা রেসপনসিভ লিস্ট পেজ (চলতি দিনের লাইভ মিনিটসহ)।
- **কাস্টমার সাইট ও অর্ডার ব্লকিং (`src/app/page.jsx`, `ProductGridSection.jsx`, `src/app/api/orders/route.js`):** বন্ধ দোকানের পাশে লাল **"বন্ধ (OFF)"** ব্যাজ, **"দোকান এখন বন্ধ"** ডিজেবল বাটন এবং ব্যাকএন্ড `/api/orders`-এ বন্ধ দোকানের অর্ডার ব্লকিং সুরক্ষা।

---

## ⏳ আজকের অসমাপ্ত কাজ (আগামীকাল প্রথমেই যা শেষ করতে হবে)

1. **কাস্টমার সাইটে রিলোড ছাড়াই অটো-আপডেট ফিক্স (`src/app/page.jsx` ও `src/components/HomeClient.jsx`):**
   - `src/app/page.jsx`-এর `getInitialProducts()`-এ প্রতিটি পণ্যের অবজেক্টে সেলারের `autoSchedule`, `shopOpenTime`, `shopCloseTime` পাস করা।
   - `src/components/HomeClient.jsx`-এ `const [products, setProducts] = useState(initialProducts)` এবং ১০-সেকেন্ড ইন্টারভাল + `window focus` ইভেন্টে `syncShopTimes()` যুক্ত করা, যাতে অটো সময়সূচির সময় শুরু বা শেষ হলে কাস্টমার পেজ রিলোড ছাড়াই লাইভ আপডেট হয়।
2. **ইতিহাস পেজের মোবাইল বাটন ফিক্স (`src/app/seller/shop-history/page.jsx`):**
   - `← ড্যাশবোর্ড` বাটনে `whitespace-nowrap shrink-0` যোগ করা যাতে মোবাইলে দুই লাইনে না ভাঙে।

---

## 🚀 পরবর্তী সম্ভাব্য ফিচারসমূহ (Backlog)

- সেলার **"আমার পণ্য"** তালিকা থেকে ১-ক্লিকে ইনলাইন দাম ও স্টক (চালু/শেষ) আপডেট।
- সেলার ড্যাশবোর্ডে **নতুন অর্ডারের সাউন্ড অ্যালার্ট (Pusher Ringtone)**।
- কাস্টমার অর্ডার পেজে ১-ক্লিকে **"আবার অর্ডার করুন" (Reorder)** এবং কার্টে ফ্রি ডেলিভারি প্রোগ্রেস বার।

---

## 🛠️ কোডিং ও ডিজাইন স্ট্যান্ডার্ড (Follow Strictly)

- **Next.js 16:** সব ডাইনামিক ডাটা ফেচিং `await connection()` বা `<Suspense>` বাউন্ডারির ভেতরে রাখতে হবে।
- **UI/UX:** আগের মূল ডিজাইন পরিবর্তন না করে প্রফেশনাল মডিফিকেশন, ১০০% মোবাইল-ফার্স্ট রেসপনসিভ (হরাইজন্টাল স্ক্রলবার মুক্ত), আলাদা বর্ডারযুক্ত পৃথক কার্ড এবং Emerald/Slate থিম বজায় রাখতে হবে।
- **কোড স্টাইল ও পারফরম্যান্স:** অপ্রয়োজনীয় নতুন ফাইল তৈরি না করে বিদ্যমান ফাইলেই যতটা সম্ভব সংক্ষিপ্ত (minimal), ক্লিন ও সুপার-ফাস্ট কোড লিখতে হবে।
