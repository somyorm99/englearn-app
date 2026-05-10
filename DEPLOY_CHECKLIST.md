# EngLearn — Pre-Deploy Checklist for Vercel ✅

## 1. Environment Variables (Vercel Dashboard → Settings → Environment Variables)

| Variable | Description |
|---|---|
| `NEXT_PUBLIC_SUPABASE_URL` | จาก Supabase → Project Settings → API |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | จาก Supabase → Project Settings → API |
| `SUPABASE_SERVICE_ROLE_KEY` | จาก Supabase → Project Settings → API (secret!) |
| `ANTHROPIC_API_KEY` | จาก console.anthropic.com |
| `OMISE_PUBLIC_KEY` | จาก Omise Dashboard |
| `OMISE_SECRET_KEY` | จาก Omise Dashboard (secret!) |
| `NEXT_PUBLIC_APP_URL` | URL ของเว็บเมื่อ deploy (เช่น https://englearn.vercel.app) |

> ⚠️ อย่าใส่ `SUPABASE_SERVICE_ROLE_KEY`, `ANTHROPIC_API_KEY`, และ `OMISE_SECRET_KEY` ใน NEXT_PUBLIC_ เด็ดขาด

---

## 2. Supabase RLS Policies

รัน SQL ใน Supabase SQL Editor:

```sql
-- ตรวจสอบว่า RLS เปิดทุกตาราง
ALTER TABLE public.users ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.translations ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.vocab_book ENABLE ROW LEVEL SECURITY;
```

Policy ที่ต้องมี (อยู่ใน `supabase/schema.sql` แล้ว):
- ✅ users: select/update โดย `auth.uid() = id`
- ✅ translations: select/insert โดย `auth.uid() = user_id`
- ✅ vocab_book: select/insert/delete โดย `auth.uid() = user_id`

### ทดสอบ RLS:
ใน Supabase Table Editor → เปิด RLS และทดสอบว่า query ไม่คืนข้อมูลผู้ใช้อื่น

---

## 3. Supabase Auth Setup

- [ ] ไปที่ Authentication → URL Configuration
- [ ] เพิ่ม Site URL: `https://yourdomain.com`
- [ ] เพิ่ม Redirect URLs: `https://yourdomain.com/**`
- [ ] เปิด Email Auth (หรือ Google OAuth ถ้าต้องการ)

---

## 4. Vercel Deploy Steps

```bash
# 1. Push code to GitHub
git init
git add .
git commit -m "Initial commit"
git remote add origin https://github.com/username/englearn.git
git push -u origin main

# 2. Import to Vercel
# ไปที่ vercel.com → New Project → Import from GitHub

# 3. ใส่ Environment Variables ทั้งหมด

# 4. Deploy!
```

---

## 5. Custom Domain Setup

1. ซื้อโดเมน (เช่น englearn.app, englearn.co.th)
2. ใน Vercel → Project → Settings → Domains
3. เพิ่มโดเมน และทำตาม DNS instructions
4. DNS propagation ใช้เวลา 1-48 ชั่วโมง

---

## 6. Omise Webhook Setup

1. ไปที่ Omise Dashboard → Developers → Webhooks
2. เพิ่ม Webhook URL: `https://yourdomain.com/api/payment` (PUT method)
3. เลือก events: `charge.complete`

---

## 7. Performance Optimization สำหรับมือถือ

### Next.js Config (`next.config.js`):
```js
/** @type {import('next').NextConfig} */
const nextConfig = {
  images: {
    formats: ['image/avif', 'image/webp'],
  },
  experimental: {
    optimizeCss: true,
  },
}
module.exports = nextConfig
```

### Checklist:
- [ ] ใช้ `next/font` สำหรับ Google Fonts (ทำแล้ว ✅)
- [ ] ใช้ `loading.tsx` สำหรับ Suspense boundaries
- [ ] ตรวจสอบ Lighthouse score ≥ 90 บนมือถือ
- [ ] ใช้ `<Image>` จาก next/image แทน `<img>` ทุกครั้ง
- [ ] เพิ่ม `viewport` meta tag (ทำแล้ว ✅)
- [ ] ทดสอบบน iOS Safari และ Android Chrome

---

## 8. Pre-launch Test Checklist

- [ ] แปลประโยคภาษาไทย → ได้ผลลัพธ์ครบ 6 ส่วน
- [ ] กดบันทึกคำศัพท์ → ปรากฏใน /vocab
- [ ] ลบคำศัพท์ → หายออก
- [ ] ทำ Quiz → คะแนนถูกต้อง
- [ ] เรียก API เกิน quota → ได้ 429 response
- [ ] ชำระเงินด้วย Omise test card → plan เปลี่ยนเป็น pro
- [ ] Webhook → plan อัปเดตใน Supabase

### Omise Test Card:
```
Card: 4242 4242 4242 4242
Expiry: 12/2025 / CVV: 123
```

---

## 9. Google AdSense (สำหรับ Free users)

1. สมัคร Google AdSense
2. เพิ่ม AdSense script ใน `app/layout.tsx`
3. วางโฆษณาในหน้าหลักระหว่าง Section 4 กับ Section 5

---

**EngLearn พร้อม Launch! 🚀**
