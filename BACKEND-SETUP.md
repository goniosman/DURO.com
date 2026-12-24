# DURO Backend Setup (Supabase) — একবারই করতে হবে, ~5 মিনিট

Backend code site-এ বসানো আছে। চালু করতে শুধু একটা free Supabase project লাগবে।

## ধাপ 1: Supabase project বানাও
1. https://supabase.com এ যাও → **Start your project** → GitHub দিয়ে sign in করো (goniosman account)
2. **New project** → Name: `duro` → Database password: শক্ত একটা password দাও (save করে রাখো) → Region: Singapore (সবচেয়ে কাছে) → **Create new project**
3. Project তৈরি হতে 1-2 মিনিট লাগবে

## ধাপ 2: Database তৈরি করো
1. বাম পাশে **SQL Editor** → **New query**
2. এই repo-র `supabase-setup.sql` ফাইলের পুরো লেখা copy করে paste করো → **Run**
3. "Success" দেখালে database তৈরি

## ধাপ 3: Email confirmation বন্ধ করো (customer-দের সুবিধার জন্য)
1. **Authentication → Sign In / Providers → Email**
2. **Confirm email** বন্ধ (off) করে Save করো
   (চালু থাকলে customer-কে email confirm করে তারপর login করতে হবে)

## ধাপ 4: আমাকে 2টা জিনিস দাও
**Project Settings → API** থেকে:
- **Project URL** (যেমন https://xxxx.supabase.co)
- **anon public** key (লম্বা লেখা; এটা public key, chat-এ দিলে সমস্যা নেই)

⚠️ **service_role key কখনো দেবে না / কোথাও publish করবে না।**

এই 2টা পেলেই আমি `assets/js/config.js`-এ বসিয়ে push করে live test করে দেব।

## ধাপ 5: নিজেকে Admin বানাও
1. Website-এ নিজের আসল email দিয়ে Sign Up করো
2. Supabase **SQL Editor**-এ এই line-টা চালাও (নিজের email বসিয়ে):
   `update public.profiles set is_admin = true where email = 'tomar-email@example.com';`
3. Website-এ আবার sign in করলেই Admin Control Center খুলবে — সব customer-এর order সেখানে আসবে

## যা যা চালু হবে
- আসল account: যেকোনো ফোন/কম্পিউটার থেকে login
- Order সরাসরি database-এ যাবে, admin panel-এ দেখা যাবে, Approve/status বদলানো যাবে
- একই bKash/Nagad TrxID দুইবার ব্যবহার করা যাবে না
- Password ভুলে গেলে email-এ reset link যাবে
- Guest checkout আগের মতোই থাকবে (account ছাড়াও order করা যাবে; তবে order track করতে login করে order করা ভালো)

## খরচ
Supabase free tier-এই চলবে (500MB database, মাসে 50,000 active user পর্যন্ত free)।
