# Xavfsizlik tekshiruvi (pentest, kod tahlili) — 2026-12-01

Usul: oq quti (white-box) — 99 ta API endpoint, auth, sessiya, to'lov webhooklari, fayl/rasm berish,
CV HTML renderi (XSS), chat, admin, seed, sarlavhalar, bog'liqliklar (`npm audit`) ko'rib chiqildi;
topilgan joylar lokal PostgreSQL bilan integratsiya testlarida tekshirildi.

## Tuzatildi

| #   | Daraja | Muammo                                                                                                                                                                                  | Tuzatish                                                                                                                                                                                                                                                            |
| --- | ------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| 1   | Yuqori | Prod bazada ilgari yaratilgan demo akkauntlar (`admin@gmail.com` / `admin1234` va h.k., parollar repoda) qolib ketishi mumkin edi: seed ularni faqat yaratmaydi, lekin o'chirmasdi ham. | `prisma/seed.ts` → `lockDemoAccountsInProduction()`: prod da standart parolli demo akkaunt bloklanadi va sessiyalari o'chiriladi (parolini o'zgartirgan akkauntga tegilmaydi). Avval bloklanadi, keyin `ADMIN_EMAIL`/`ADMIN_PASSWORD` dan haqiqiy admin yaratiladi. |
| 2   | Yuqori | Next.js 15.5.28: GHSA-pc58-hwjq-p385 (self-hosted, javob aralashib ketishi).                                                                                                            | `next` va `eslint-config-next` 15.5.29. `overrides`: `postcss` 8.5.31, `effect` 3.22.5.                                                                                                                                                                             |
| 3   | O'rta  | Login cheklovi faqat IP+email bo'yicha edi: bitta akkauntga ko'p IP dan parol tanlash (credential stuffing) cheklanmagan.                                                               | `LIMITS.loginAccount` (15 daqiqada 20 urinish, IP ga bog'liq emas, bazada).                                                                                                                                                                                         |
| 4   | O'rta  | Parol tiklash xati: IP almashtirib bitta manzilga xat yog'dirish mumkin edi; bitta IP dan cheksiz emaillarga.                                                                           | `LIMITS.sendCodeEmail` (emailga soatiga 5) va `LIMITS.sendCodeIp` (IP ga soatiga 20). Javob email mavjudligidan qat'i nazar bir xil.                                                                                                                                |
| 5   | O'rta  | API javoblarida (shaxsiy ma'lumot) `Cache-Control` yo'q edi: brauzer/proksi keshlashi mumkin.                                                                                           | `route()` o'rami: handler o'zi qo'ymagan bo'lsa `Cache-Control: no-store` (xato javoblari ham).                                                                                                                                                                     |
| 6   | Past   | To'lov cheki va support rasmi data URL dagi MIME bilan berilardi.                                                                                                                       | Turi baytlardan qayta aniqlanadi (`readLogo`), aks holda 404.                                                                                                                                                                                                       |
| 7   | Past   | Sarlavhalar.                                                                                                                                                                            | `Cross-Origin-Opener-Policy: same-origin`, `X-Permitted-Cross-Domain-Policies: none`; CSP: `frame-src 'none'`, `worker-src`, `manifest-src`, `APP_URL` https bo'lsa `upgrade-insecure-requests`.                                                                    |
| 8   | Test   | `security.test.ts` umuman ishlamasdi (Vitest 5 JSX ni o'qiy olmasdi), ochiq endpointlar ro'yxati eskirgan edi; DB rate-limit jadvali testlar orasida tozalanmasdi.                      | `vitest.config.mts` → `oxc.jsx`; `PUBLIC` ro'yxati sabablari bilan; `RateLimitBucket` TRUNCATE. Yangi testlar: akkaunt/email chegaralari, `no-store`.                                                                                                               |

## Tekshirildi, muammo topilmadi

- Har bir endpoint serverda `requireRole`/`requireCompany`/`requireApprovedCompany` bilan; ochiq endpointlar (12 ta) sabablari `tests/security.test.ts` → `PUBLIC` da.
- IDOR: CV, talab, nomzod bosqichi/qarori, chat, support, to'lov cheki, shaxsiyat testi — hammasi egasi/`companyId` bilan filtrlanadi.
- CSRF: `Origin`/`Referer` + `Sec-Fetch-Site`; cookie `SameSite=Lax`, `httpOnly`, prod da `Secure`.
- Sessiya: 32 bayt tasodifiy token, bazada SHA-256; parol almashganda/tiklanganda barcha sessiyalar o'chadi.
- Parol: argon2id, yo'q email uchun ham bir xil vaqt. Kodlar: HMAC, 5 urinish, kunlik 15, `timingSafeEqual`.
- XSS: CV shablonlari barcha foydalanuvchi qiymatlarini `esc()` qiladi; CV rasmi faqat tekshirilgan PNG/JPEG/WEBP data URL; JSON-LD `safeJsonLd`.
- Webhooklar: Click imzosi (MD5, `timingSafeEqual`), Payme Basic auth, summa tekshiruvi, `completePayment` atomik (ikki marta hisoblanmaydi). `test-complete` prod da o'chiq.
- Repoda sir (API kalit, parol, `.env`) yo'q.

## Ochiq tavsiyalar (kod tashqarisida yoki katta o'zgarish)

1. **Prod bazani hozir tekshiring:** demo emaillar (`admin@gmail.com`, `talaba@gmail.com`, `biznes@gmail.com`, `firma1..5@gmail.com`, `student1..20@gmail.com`) bormi. Keyingi deployda seed ularni bloklaydi; `ADMIN_EMAIL`/`ADMIN_PASSWORD` (≥ 12 belgi) sozlangan bo'lsin, aks holda yangi admin yaratilmaydi.
2. Admin uchun 2FA ni majburiy qilish (hozir ixtiyoriy).
3. CSP da `script-src 'unsafe-inline'`: nonce asosidagi CSP ga o'tish (middleware orqali) XSS himoyasini ancha kuchaytiradi. _(3-bosqichda bajarildi.)_
4. Qolgan `npm audit`: `deepmerge-ts` (faqat Prisma CLI konfiguratsiyasi), `uuid` (exceljs, zaif funksiya ishlatilmaydi) — ish vaqtida ta'siri yo'q.
5. Caddy `request_body max_size 2MB`, admin xlsx import 8 MB gacha: katta import Caddy da 413 oladi. _(3-bosqichda tuzatildi.)_
6. `prisma migrate deploy` toza bazada yiqiladi (`20261120234500_db_hardening_indexes` hali yo'q `Vacancy.status` ga indeks qo'yadi). Yangi server/test bazasi uchun migratsiya tartibini tuzatish kerak.
7. Eskirgan testlar (47 ta): cookie nomi `candidator_session`, CV saqlash uchun shaxsiyat testi, bepul rejim, logo data URL, `permissions.test.ts` → `ROWS` (yangi endpointlar yo'q). Xavfsizlik testlaridan faqat bittasi (CV saqlashga shaxsiyat natijasi kerak) shu sababli yiqiladi.

## 2-bosqich (2026-12-03)

| Daraja | Muammo                                                                                                      | Tuzatish                                                                                                                                                                                            |
| ------ | ----------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O'rta  | Admin faqat parol bilan kirardi.                                                                            | Admin uchun emaildagi kod (2FA) majburiy: `loginRequiresTwoFactor()`. `ADMIN_REQUIRE_2FA=false` bilan o'chiriladi. Email sozlanmagan bo'lsa admin bloklanib qolmaydi, logga ogohlantirish yoziladi. |
| O'rta  | Ruxsat jadvali testi 122 endpoint-metoddan 36 tasini qamrardi.                                              | Hammasi qo'shildi: har biri 5 rol bilan haqiqatda chaqiriladi; rad etilgan so'rov hech narsa yaratmasligi tekshiriladi. Barcha rollar kutilganidek.                                                 |
| Past   | `POST /api/cv/ai-about-me` bo'sh profil bilan ham AI ni chaqirib, oylik budjetni sarflardi.                 | Bo'sh profilda AI chaqirilmaydi, shablon matni qaytadi.                                                                                                                                             |
| Past   | Noma'lum AI model narxi ($2/$10) eng qimmat ma'lum modeldan arzon: oylik limit kam hisoblanishi mumkin edi. | Noma'lum model = ro'yxatdagi eng qimmat narx.                                                                                                                                                       |
| Past   | Admin xlsx importi multipart bo'lmagan tanada 500 qaytarardi.                                               | 400 `VALIDATION`.                                                                                                                                                                                   |

Testlar: 239/239 (pullik rejimda). Avvalgi "ochiq tavsiyalar"dan 2 (admin 2FA) va 7 (eskirgan testlar) bajarildi.

## 3-bosqich (2026-12-03)

| Daraja | Muammo                                                                                                                                                                                                                    | Tuzatish                                                                                                                                                                                      |
| ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| O'rta  | 31 ta API route va 2 ta kompaniya sahifasi xotiradagi `rateLimit()` ishlatardi. Vercel (serverless) da har nusxaning hisobi alohida: AI (CV yaratish, saralash, ai-scan), chat, CV ko'rish chegaralari amalda ishlamasdi. | Hammasi `rateLimitDistributed()` (Postgres, barcha nusxalar uchun umumiy; baza xatosida xotiraga qaytadi). `tests/security.test.ts` `src/app` da sinxron `rateLimit(` qolmaganini tekshiradi. |
| Past   | Login `next` va chat `fileUrl` tekshiruvi faqat `\r\n` ni rad etardi: brauzer tab va boshqa boshqaruv belgilarini olib tashlaydi (`/\t/evil.com` → `//evil.com`, tashqi saytga yo'naltirish).                             | Barcha boshqaruv belgilari (va chat havolasida bo'shliq) rad etiladi.                                                                                                                         |
| Past   | Kunlik cron: `Promise.all` da 7 so'rov, 6 ta nom: natija hisobotida sonlar siljigan (`prunedPaymentReceiptsCount` = `NaN`).                                                                                               | `deletedRateLimitBucketsCount` qo'shildi, hisobot to'g'ri.                                                                                                                                    |

| O'rta | Saralash qulfi (`runMatching`) faqat jarayon xotirasida edi: Vercel da ikki nusxa bir talabni bir vaqtda AI bilan baholab, xarajatni ikki barobar qilishi mumkin edi. | Bazadagi qisqa qulf `acquireLease()` (`src/backend/auth/lease.ts`, `RateLimitBucket` dagi `lease:` kalit, 3 daqiqa, egasi belgisi bilan). Ikkinchi nusxa 45 soniyagacha kutadi va saqlangan natijani oladi. `tests/lease.test.ts`. |
| Past | Caddy barcha so'rovlarni 2 MB bilan cheklardi, admin xlsx importi esa 8 MB gacha: katta import 413 olardi. | Faqat import yo'lida 9 MB, qolgani 2 MB (nomlangan matcher). |

| O'rta | CSP `script-src 'unsafe-inline'`: biror joyda XSS (HTML in'yeksiya) topilsa, kiritilgan inline skript va `onerror=` bajarilardi. | Sahifalar uchun har so'rovga yangi nonce: `script-src 'self' 'nonce-…' 'strict-dynamic'` (`src/middleware.ts`, `src/backend/http/csp.ts`); layoutdagi mavzu skripti nonce bilan. Barcha sahifalar allaqachon dinamik (layout `cookies()` o'qiydi), tezlikka ta'sir yo'q. Brauzerda tekshirildi: 9 sahifa, ro'yxatdan o'tish va kirish xatosiz; HTML ga kiritilgan inline skript va `onerror` bloklandi. `next.config.ts` dagi CSP endi faqat API/`_next`/fayllar uchun. |

Testlar: 245/245.
