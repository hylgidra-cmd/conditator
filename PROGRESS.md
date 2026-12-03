# PROGRESS — Jumis AI MVP

Reja: `docs/PLAN.md`. Yangi sessiyada avval `CLAUDE.md` va shu faylni o'qing.

## Tugagan qadamlar

- [x] **1.1 Loyiha skeleti** (24.10.2026)
  - Next.js 15 + TypeScript, Tailwind, Prisma 6 (sxema bo'sh), zod, next-intl 4, ESLint + Prettier
  - Docker Compose: app + postgres 16 + Mailpit; Dockerfile (standalone); `.env.example`; `.gitignore` (`.env` chiqarilgan)
  - 4 til: `/kk /uz /ru /en`, `/` → `/uz`; yuqorida til almashtirgich; tarjimalar `messages/*.json`, `_meta.status = TODO-review`
  - Bosh sahifa, umumiy layout (header, footer), tarjima qilingan 404
  - `/api/health` (baza ulanishini tekshiradi)
  - JSX da qo'lda yozilgan matnni taqiqlovchi ESLint qoidasi, `npm run check:i18n` skripti
  - Tekshirildi: `npm run check` o'tdi; konteynerlar ko'tarildi; `/kk /uz /ru /en` 200, `/` → `/uz`, `/api/health` → `{"status":"ok","db":"ok"}`, Mailpit UI ochiladi; brauzerda til almashtirgich bosilganda sahifa tili o'zgaradi; telefon kengligida gorizontal scroll yo'q

- [x] **1.2 Ma'lumotlar bazasi** (24.10.2026)
  - `prisma/schema.prisma`: User, Session, EmailCode, Cv, Company, Vacancy, Match, AiLog, Setting (2-kun jadvallari ham)
  - Indekslar: User.email unique, Cv(isVisible, language), Match(vacancyId, cvId) unique, AiLog(createdAt), qo'shimcha: Cv.skills GIN, Cv.searchText trigram, Match(vacancyId, score), Match(cvId, decision)
  - Birinchi migratsiya `init` (+ `pg_trgm`), seed: admin (.env dan) va `monthlyAiLimitUsd`
  - `migrate` xizmati: `docker compose up` migratsiya va seed ni o'zi bajaradi
  - `docs/DB-SCHEMA.md`
  - Tekshirildi: toza bazada (`docker compose down -v` dan keyin) migratsiya va seed o'tdi, admin argon2id xesh bilan yaratildi, qayta seed paroli o'zgartirmadi, qisqa parol rad etildi, logda parol yo'q; sxema va migratsiya o'rtasida farq yo'q

- [x] **1.3 Autentifikatsiya** (24.10.2026)
  - Ro'yxat (email, parol ≥ 8, rol talaba/kompaniya, majburiy rozilik → consentAt), kompaniyaga PENDING profil
  - Email tasdiqlash: 6 xonali kod faqat emailga (dev: Mailpit), HMAC xesh, 10 daqiqa, 5 urinish, qayta yuborish 60 s
  - Login, logout, parolni tiklash (kod bilan, eski sessiyalar o'chadi); argon2id
  - Sessiya cookie (httpOnly, SameSite=Lax, prod da Secure), rate limit (login, kod tekshirish, kod yuborish, ro'yxat), Origin tekshiruvi
  - `requireRole()`, `GET /api/me`, bloklangan foydalanuvchi kira olmaydi
  - Sahifalar 4 tilda: register, verify, login, forgot, reset, vaqtinchalik account; xato xabarlari `Errors` dan
  - Testlar: 23 ta (kod xeshi va muddati, noto'g'ri urinishlar, kod javob/logda yo'qligi, 401/403, bloklash, rate limit, CSRF, parol tiklash)
  - Tekshirildi: `npm test` 23/23; `npm run check` o'tdi; Docker'da brauzer orqali to'liq ssenariy (kk ro'yxat → Mailpit kodi → tasdiqlash → kabinet → chiqish → ru noto'g'ri parol → en parol tiklash → kirish); kod sahifada va app logida yo'q

- [x] **1.4 AI moduli va `POST /api/cv/generate`** (24.10.2026)
  - `AiProvider` interfeysi, Anthropic adapter (strukturali JSON), fake provayder testlar uchun
  - `runJsonTask`: oylik limit, zod tekshiruvi, 2 martagacha qayta urinish, har urinish AiLog ga (vazifa, model, token, narx, vaqt, ok)
  - CV sxemasi (ism, aloqa, maqsad, ta'lim, tajriba, ko'nikmalar, tillar, sertifikatlar), `missingFields`
  - PII tozalash (telefon, email, messenjer, ism), prompt injection himoyasi
  - Endpoint: faqat talaba, matn ≤ 3000 belgi (serverda), til kk/uz/ru/en, soatiga 10 ta; natija bazaga yozilmaydi
  - Testlar: 38/38 (qayta urinish, limit, o'tgan oy, PII, 401/403, uzunlik, rate limit)
  - Tekshirildi: `npm test`, `npm run check`, `npm run build`; haqiqiy API ga kalitsiz so'rov AUTH xatosi bilan to'g'ri ushlandi
  - **Haqiqiy Claude javobi hali sinalmagan**: API kaliti yo'q

- [x] **1.5 Talaba CV sahifasi** (25.10.2026; rejadagi 1.6 va 1.7 shu qadamda)
  - `/[locale]/student/cv`: AI bilan yaratish oynasi, barcha maydonlarni tahrirlash, "To'ldiring" belgilari, ish turi, saqlash, ochiq/yashirin
  - API: `GET/PUT /api/cv/me` (faqat o'z CV si), `PATCH /api/cv/me/visibility` (saqlanmagan CV ni ochib bo'lmaydi: 409 `CV_NOT_SAVED`)
  - Saqlashda: `savedAt`, `missingFields`, filtr maydonlari (ko'nikmalar, tillar kichik harfda, joy, ish turi) va `searchText` (ism va aloqasiz). Yangi CV yashirin, qayta saqlash ko'rinishni o'zgartirmaydi
  - Sana Node va brauzerda bir xil chiqishi uchun `formatDateTime` (UTC+5), next-intl `timeZone: Asia/Tashkent`
  - Testlar: 46/46 (401/403, boshqa talaba CV si, saqlash, searchText da PII yo'q, validatsiya, 409, ochish/yopish)
  - Tekshirildi: `npm test`, `npm run check`, `npm run build`; Playwright: uz sahifada qo'lda to'ldirish → saqlash → ochiq qilish → qayta yuklash (ma'lumot va holat saqlangan, konsol xatosiz), ru mobil 375 px (gorizontal skroll yo'q)
  - Gulgina spetsifikatsiyasi bo'yicha to'ldirildi: qo'lda tahrir qilingan (yoki saqlangan) CV ni AI bilan qayta yaratishdan oldin ogohlantirish; qayta yaratishda ism va aloqa saqlanadi; yuklanish paytida matn qulflanadi
  - Brauzerda (AI javobi soxtalashtirilgan holda) tekshirildi: 3001 belgida tugma o'chadi, yuklanish holati, haqiqiy server xatosi ko'rsatiladi, ogohlantirish (bekor qilsa tahrir qoladi), saqlash, ochiq → yashirin; 375, 768, 1024 px da gorizontal skroll yo'q
  - `docs/design/` maketlari yo'q: oddiy dizayn ishlatildi
  - **AI bilan yaratish tugmasi haqiqiy AI bilan sinalmagan**: API kaliti yo'q

- [x] **1.6 CV shabloni va PDF** (25.10.2026)
  - Umumiy renderer: `CvDocument` komponenti (`src/components/cv-document/`) + `src/lib/cv-document/` (sarlavhalar CV tilida, CSS, HTML, PDF). Ekran, PDF va 2-kunda kompaniya ko'rishi shundan foydalanadi
  - `GET /api/cv/me/pdf`: faqat talaba, faqat saqlangan CV (aks holda 409), soatiga 30 ta; Chromium (playwright-core), JavaScript va tarmoq o'chiq, bir vaqtda 2 ta PDF
  - Shrift: Noto Sans PDF ichiga joylanadi (lotin, lotin-ext, kirill). Sahifa bo'linishi: yozuv bo'linmaydi, sarlavha sahifa oxirida qolmaydi, uzun so'z qatorga sig'adi, pastda sahifa raqami
  - `/[locale]/student/cv/preview`: A4 ko'rinish va "PDF yuklab olish"; CV sahifasida "Ko'rish va PDF" havolasi
  - Fayl nomi faqat ASCII (kirill lotinga o'giriladi): Chromium UTF-8 nomni qabul qilmadi
  - Testlar: 50/50. Tekshirildi: 4 tilda namunaviy PDF (kk: Ǵ Ń Ó Á Ú Ĺ ı; ru kirill; uz; en uzun matn 2 sahifa) ko'z bilan ko'rildi, `pdffonts` da faqat Noto Sans (sahifa raqamidan tashqari); ko'rish sahifasi kompyuter va telefonda
  - **Docker obrazidagi Chromium o'rnatilishi sinalmagan** (bu muhitda apt va Playwright CDN yopiq)

- [x] **1.7 1-kunni yopish** (25.10.2026, tag `v0.1-day1`)
  - Xavfsizlik ko'rigi (OWASP) va tuzatishlar: kodga kunlik urinish chegarasi (15/24 soat, IP ga bog'liq emas), JSON so'rov hajmi ≤ 100 KB (413), xavfsizlik sarlavhalari (nosniff, X-Frame-Options, frame-ancestors, Referrer-Policy, Permissions-Policy, X-Powered-By o'chiq), Docker portlari faqat 127.0.0.1 da
  - `tests/security.test.ts`: har bir yopiq endpoint `requireRole` chaqirishi, boshqa talaba CV si (GET, PDF, ko'rinish, saqlash), kod hech bir auth javobida yo'qligi, kunlik chegara, bloklangan foydalanuvchi, 413
  - Testlar: 61/61, `npm run check` va `npm run build` o'tdi; gitda sir yo'q (`.env` ignore, tarixda kalit/parol topilmadi)
  - Brauzerda qabul ssenariysi (uz): ro'yxat → kod Mailpit dan → tasdiqlash → CV sahifasi → matn → CV (AI javobi soxta) → saqlash → ko'rish → PDF yuklab olindi (ism va bo'limlar PDF da bor); kod sahifada va app logida yo'q
  - Ma'lum xavflar (qabul qilingan): ro'yxatda "email band" javobi email mavjudligini bildiradi; rate limit xotirada va IP ni `X-Forwarded-For` dan oladi (ilova faqat Caddy orqasida bo'lishi shart); `npm audit`: next ichidagi postcss (faqat build vaqtida, o'z CSS imiz) va prisma CLI dagi deepmerge-ts (ish vaqtida yo'q), tuzatish major versiyaga o'tishni talab qiladi

- [x] **2.1 Kompaniya kabineti va admin tasdiqlashi** (25.10.2026)
  - `/[locale]/company`: holat (tasdiq kutilmoqda / tasdiqlangan / rad etilgan), obuna (faol: sana / faol emas), profil (nom, davlat, soha, xodimlar soni, mas'ul shaxs), logo
  - API: `GET/PUT /api/company/me`, `GET/POST/DELETE /api/company/me/logo`, `PATCH /api/admin/companies/:id/approve`, kompaniya uchun `GET /api/cv/:id` va `GET /api/cv/:id/pdf` (faqat tasdiqlangan kompaniya, faqat ochiq CV, har ochish `CvView` da)
  - Ruxsat qoidasi bitta joyda: `companyAccess()`; yangi jadval `CvView` (migratsiya `company_cv_views`)
  - Logo: PNG/JPG/WEBP bayt bo'yicha, ≤ 1 MB, server nomi, `public/` da emas, Docker volume
  - Testlar: 78/78 (PENDING va REJECTED kompaniya CV va PDF ga 403; tasdiqlangan faqat ochiq CV ni ko'radi; admin tasdiqlashi; profil va logo; har bir CV-by-ID endpoint `requireApprovedCompany` ishlatishi)
  - Brauzerda: ro'yxat → kabinet (kutish holati) → profil saqlash → noto'g'ri fayl rad etildi → logo yuklandi → `/api/cv/:id` 403 → admin tasdiqladi → 200; ru telefon ko'rinishi
  - Admin sahifasi va obunani berish: 2.5 da qilindi

- [x] **2.2 Talab yaratish** (25.10.2026; Gulgina raqamlashi bo'yicha, rejadagi 2.3)
  - API: `GET/POST /api/vacancies` (tarix, 10 tadan sahifalanadi, yangilari birinchi), `GET/PUT /api/vacancies/:id` (faqat o'z talabi, boshqasiniki 404)
  - Talab maydonlar bilan, faqat erkin matn bilan (`rawText`, istalgan tilda, ≤ 3000 belgi) yoki ikkalasi; faqat matn bo'lsa sarlavha birinchi qatordan olinadi
  - zod: lavozim ≤ 120, ko'nikmalar ≤ 30 ta (har biri ≤ 60), tillar ≤ 10 ta, tajriba 0–50 butun son, joy ≤ 100, ish turi ro'yxatdan; takrorlar olib tashlanadi; soatiga 60 ta yozish
  - Sahifalar: `/company/vacancies` (tarix, sahifalash), `/new` (`?from=id` bilan nusxa), `/:id` (tahrirlash); tasdiqlanmagan kompaniya ham foydalana oladi
  - Testlar: 100/100. Brauzerda: bo'sh forma xatosi, 99 yil xatosi, yaratish, nusxa, faqat ruscha erkin matn, tahrirlash, 2-sahifa, boshqa kompaniyaga 404, ru telefon ko'rinishi

- [x] **2.3 Nomzodlarni saralash** (25.10.2026)
  - Filtr (AI siz): ochiq va saqlangan CV, faol talaba, ish turi, til (4 tildagi nomlar bir xil tushuniladi), joylashuv (Nukus = Нукус = Nókis); eng ko'pi 30 ta, ko'nikma mosligi bo'yicha oldindan tartiblangan
  - AI: 10 tadan guruh, nomzod anonim (`c1..`), faqat kasbiy ma'lumot, ism/telefon/email yo'q; javob zod sxemasi `{id, score 0–100, reason}`, izoh interfeys tilida; CV ichidagi ko'rsatmalar bajarilmaydi (prompt qoidasi)
  - Kesh: `Match.hash` (talab versiyasi + CV versiyasi + til + model + prompt versiyasi); yangilashda faqat o'zgarganlar
  - Zaxira: AI xatosi, oylik limit yoki obuna yo'q → kalit so'z qidiruvi (PostgreSQL) va sahifada xabar; xato chiqmaydi
  - Takroriy bosish: talab bo'yicha qulf + tugma o'chadi + soatiga 30 ta
  - Sahifa `/company/vacancies/:id/matches`: eng yaxshi 10 ta, ball, izoh, ko'nikmalar, CV (PDF); kam bo'lsa filtr statistikasi bilan sababi
  - Testlar: 120/120 (filtr, 30 ta chegara, guruhlash, hash keshi, faqat o'zgargan/yangi CV, talab o'zgarishi, parallel bosish, PII, noto'g'ri javob → qayta urinish, doim noto'g'ri → zaxira, provayder xatosi, limit, obunasiz, PENDING → 403, boshqa kompaniya → 404)
  - Brauzerda: PENDING → xabar va API 403; tasdiqlangan obunasiz → kalit so'z natijasi; obuna bor, kalit yo'q → `AI_UNAVAILABLE` zaxira (ikki marta bosilganda 1 ta AiLog); AI natijasi ko'rinishi (javob soxta), 4 til, ru telefon
  - Haqiqiy Claude bilan sinalmagan (kalit yo'q)

- [x] **2.4 Nomzod CV si** (25.10.2026)
  - Saralash ro'yxatidan "CV ni ko'rish": shablondagi to'liq CV (1.6 renderer) va PDF; aloqa ma'lumoti PLAN qaror 6 bo'yicha: ro'yxatda anonim, CV ochilganda va PDF da ism, telefon, email; har ochish `CvView` da
  - Ruxsat: faqat tasdiqlangan kompaniya (PENDING/REJECTED → 403 yoki xabar), faqat o'z talabi va ochiq CV (aks holda 404)
  - "Tanlandi" / "Mos emas" (`Match.decision`), qayta bosilsa olib tashlanadi; saralash kartalarida belgi, sahifa pastida qaror qo'yilganlar, talablar tarixida soni
  - Testlar: 130/130 (yashirin CV ga CV/PDF/qaror 404, CV yashirilgandan keyin ham, talaba 6 ta kompaniya endpointiga 403, kirmagan 401, PENDING 403, boshqa kompaniya talabi 404, noto'g'ri qiymat 400, qaror AI qayta baholaganda saqlanadi)
  - Brauzerda: ro'yxat → CV (ism, telefon, email ko'rindi) → Tanlandi → PDF yuklandi → qayta yuklashda saqlangan → ro'yxatda belgi → tarixda "Tanlandi: 1 · Mos emas: 1"; yashirin CV 404; talaba kabinetga yo'naltirildi; PENDING xabari; 4 til, ru telefon

- [x] **2.5 Admin panel** (25.10.2026)
  - `/admin`: statistika (talabalar, saqlangan va ochiq CV lar, kompaniyalar, tasdiqlangan/kutayotgan, talablar), AI (shu oydagi so'rovlar, xarajat va limit, vazifa bo'yicha, limitni o'zgartirish), oxirgi 20 ta admin harakati
  - `/admin/users`: 20 tadan server tomonda sahifalash, qidiruv (email yoki kompaniya nomi), rol va holat filtri, bloklash (sessiyalar o'chadi) va blokdan chiqarish
  - `/admin/companies`: tasdiq kutayotganlar birinchi, tasdiqlash/rad etish, obunani sana bilan yoqish, sanani o'zgartirish, o'chirish
  - Yangi jadval `AdminLog` (migratsiya `admin_log`): bloklash, tasdiqlash, obuna va limit o'zgarishlari kim tomonidan va qachon
  - Qo'shimcha: kirish, ro'yxat, kod va parol tiklash formalari `method="post"` (JS yuklanmasa ham parol URL ga tushmaydi; brauzer sinovida shu holat ko'rindi)
  - Testlar: 146/146 (talaba, kompaniya va kirmagan foydalanuvchi 9 ta admin endpointiga 403/401 va hech narsa o'zgarmaydi; sahifalash, qidiruv, noto'g'ri filtr; bloklash → sessiya o'chadi va login rad etiladi; adminni bloklab bo'lmaydi; tasdiqlash/rad etish; obuna sanasi va AI ruxsati; AI xarajati faqat shu oy; limit; statistika; har admin endpointida `requireRole(request, "ADMIN")`). Saralash testidagi parallel guruh tartibiga bog'liq beqarorlik tuzatildi
  - Brauzerda: admin kirishi → statistika → qidiruv → bloklash (talaba API si 401) → blokdan chiqarish → kompaniyani tasdiqlash va obuna 31.12.2026 gacha → noto'g'ri va to'g'ri limit → jurnalda 4 ta harakat; kompaniya `/admin` dan kabinetga yo'naltirildi; 4 til, ru telefon

- [x] **2.6 Sifat tekshiruvi** (25.10.2026) — hisobot: `docs/QUALITY-REPORT.md`
  - Yuklama (1000 CV, 100 bir vaqtdagi foydalanuvchi, AI siz, `scripts/load/`): boshida p95 5.3 s; tuzatishdan keyin barcha sahifalar p95 ≤ 1.1 s, POST saralash 1.9 s, xato 0. O'ylashsiz stress (~57 so'rov/s) ham p95 ≤ 2.6 s
  - Tuzatildi: gzip Node dan chiqarildi (Caddy ga), tarjimalar bo'lim bo'yicha (HTML 18–35% kichik), `currentUser` N+1, DB ulanishlari 20
  - Ruxsat jadvali: 37 endpoint × 5 rol testda, yangi endpoint jadvalsiz qolsa test yiqiladi
  - Xavfsizlik tuzatishlari: chunked so'rov hajm chegarasini aylanib o'tardi (endi 413), `X-Forwarded-For` bilan IP rate limitni aldash mumkin edi (endi oxirgi qiymat), HSTS
  - Ikki xato takrorlanmaydi: kod hech bir javob/sarlavha/logda yo'q; 1000 foydalanuvchida ro'yxat 20 ta, `take` ni oshirib bo'lmaydi
  - Testlar: 157/157
  - Chegaralar: real AI sinalmagan; HTTPS/Caddy 2.7 da; rate limit va saralash qulfi xotirada (bitta jarayon)

- [x] **2.7 Production tayyorlash** (25.10.2026) — fayllar tayyor; serverga joylash server ma'lumotlari kelgach
  - `docker-compose.prod.yml`: Caddy (Let's Encrypt HTTPS, http→https, www→asosiy domen, gzip/zstd, so'rov ≤ 2 MB), app (healthcheck), migrate (avtomatik migratsiya + seed), postgres, kunlik zaxira; `.env.production.example`, `deploy/deploy.sh`, `deploy/dc`
  - Zaxira: har kuni 03:00 pg_dump + logolar, 14 kun, fayllar 600; `restore-check.sh` (vaqtinchalik bazaga tiklab solishtiradi), `restore.sh`
  - Xatolar logi bitta JSON qatorda, Docker loglari aylanadi (5 × 10 MB)
  - README: o'rnatish, IT Park serveriga bosqichma-bosqich, .env jadvali, loglar, zaxira/tiklash, provayder almashtirish, admin yaratish, muammolar
  - Lokal sinov (`DOMAIN=localhost`, Caddy ichki sertifikati): health 200, http→https 308, www→301, gzip (login sahifasi 19 KB → 6 KB), 3 MB so'rov 413, soxta X-Forwarded-For bilan 11-urinish 429, cookie `Secure; HttpOnly`, admin kirishi; zaxira → ma'lumot o'zgartirildi → restore-check → tiklash → ma'lumot va logo qaytdi; cron har daqiqa rejimida 3 marta ishladi; `deploy.sh` CHANGE_ME ni rad etdi; seed parolsiz qayta ishladi
  - Topildi va tuzatildi: Dockerfile dagi Chromium o'rnatish qadami serverda yiqilardi (Playwright CLI standalone build ga kirmaydi). Endi CLI deps bosqichidan olinadi; sinovda CLI ishga tushdi va yuklab olish bosqichigacha yetdi. `deploy.sh` oxirida Chromium konteyner ichida ishga tushishini tekshiradi; app ga `shm_size: 256mb`
  - Sinalmagan: haqiqiy domen va Let's Encrypt, haqiqiy SMTP, Chromium ni yuklab olish va PDF ni konteyner ichida yaratish (sinov muhitida obraz ichidan Debian va Playwright serverlariga kirish yopiq)

- [x] **2.8 Yakuniy qabul, v1.0** (25.10.2026) — `docs/ACCEPTANCE.md`
  - Asosiy ssenariy production build da, brauzerda: talaba (telefonda) ro'yxat → AI bilan CV → saqlash → ochiq; kompaniya ro'yxat → profil; admin tasdiqlash + obuna; talab → saralash → 7 nomzod ball va izoh bilan (2 tasi filtrda qoldi) → CV → PDF (57 KB) → "Tanlandi" → tarixda. 23/23 tekshiruv o'tdi, brauzer konsolida xato yo'q
  - AI soxta server orqali (ilova kodi o'zgarishsiz): AI ga PII ketmadi, kesh ishladi, AiLog to'g'ri
  - Topildi va tuzatildi: matnda yozilgan ism AI ga ketardi (endi "Ismim …" kabi iboralar bo'yicha yashiriladi, 4 til, test); kompaniya/admin formalarida "Yuborilmoqda…" tarjimasi brauzerga yetmasdi
  - Testlar: 158/158. Qabul skripti repoda: `scripts/acceptance/`
  - Qo'lda tekshirilmagan: haqiqiy AI sifati va narxi, domen/HTTPS, SMTP, obrazdagi Chromium, qoraqalpoq matnlari, iOS/Android brauzerlari

- [x] **Xavfsizlik tekshiruvi (pentest)** (01.12.2026) — `docs/SECURITY-AUDIT-2026-12.md`
  - Tuzatildi: prod da standart parolli demo akkauntlar bloklanadi; Next.js 15.5.29 (GHSA-pc58-hwjq-p385), postcss/effect overrides; login akkaunt bo'yicha va parol tiklash email/IP bo'yicha chegara; API javoblari `no-store`; chek/support rasmi turi baytlardan; COOP va qat'iyroq CSP
  - Testlar: `security.test.ts` yana ishlaydi (Vitest 5 JSX), `PUBLIC` ro'yxati yangilandi, 3 ta yangi test; jami 186/233 o'tadi, qolganlari xavfsizlikka aloqasiz eskirgan testlar (hisobotda ro'yxat)
  - Ochiq: prod bazada demo akkauntlarni tekshirish, admin uchun majburiy 2FA, nonce CSP, toza bazada migratsiya tartibi

- [x] **Xavfsizlik, 2-bosqich** (03.12.2026)
  - Admin uchun majburiy 2FA (email kodi), testlar bilan
  - Ruxsat jadvali to'liq: 122 endpoint × 5 rol (`permissions.test.ts`); topildi va tuzatildi: bo'sh profil bilan AI chaqirilib budjet sarflanardi (`generateAboutMe`), admin importi buzilgan tanada 500 berardi
  - Noma'lum AI model narxi endi eng qimmat ma'lum narx (oylik limit kam hisoblanmaydi)
  - CV PDF: shablon shrifti ro'yxatiga joylangan Noto Sans qo'shildi (serverda Inter bo'lmasa qoraqalpoq harflari yo'qolmaydi)
  - Eskirgan testlar yangilandi: 239/239 o'tadi
- [x] **Xavfsizlik, 3-bosqich** (03.12.2026)
  - Barcha route va sahifalardagi rate limit bazaga (`rateLimitDistributed`) o'tkazildi: Vercel da AI, chat, CV ko'rish chegaralari endi barcha nusxalar uchun umumiy; test sinxron `rateLimit(` qaytmasligini tekshiradi
  - Login `next` va chat `fileUrl`: boshqaruv belgilari rad etiladi (tashqi saytga yo'naltirish yopildi)
  - Kunlik cron hisobotidagi siljigan sonlar tuzatildi
  - Saralash qulfi bazaga (`acquireLease`): serverless da bir talab ikki marta AI bilan baholanmaydi
  - Caddy: admin xlsx importi uchun 9 MB, qolgani 2 MB
  - CSP nonce bilan (`unsafe-inline` siz): HTML ga kiritilgan skript bajarilmaydi; prod build da brauzerda tekshirildi; 245/245 test

## Keyingi qadam

- [ ] Serverga joylash va domenda tekshiruv (server ma'lumotlari kerak: domen, IP, SSH foydalanuvchisi, kirish usuli)
- [ ] Haqiqiy Claude API bilan CV yaratish va saralashni sinash (kalit kelganda): ball sifati, izoh tili, narx
- [ ] Docker obrazida Chromium va PDF ni sinash (birinchi haqiqiy serverda)

## Ochiq savollar

0. **Inglizcha CV:** variant tanlanmagan (doim EN + tanlangan til / faqat tanlangan til / faqat EN). Hozir CV bitta, tanlangan tilda yaratiladi.

1. GitHub repo nomi (Gulgina hisobida). Hozircha kod faqat lokal git da.
2. Dizayn maketlari (`docs/design/`) yo'q: hozir oddiy toza dizayn.
3. Qoraqalpoq tarjimasini tekshiruvchi mutaxassis.
4. Anthropic API kaliti (haqiqiy AI ni sinash uchun), server, domen, SMTP (2-kun ertalabgacha).

## Ma'lum cheklovlar

- Saralash qulfi xotirada: bitta ilova konteyneri uchun to'g'ri. Gorizontal kengaytirilsa bazaga ko'chirish kerak.
- Filtrdagi til va shahar sinonimlari ro'yxati qo'lda yozilgan (`lib/match/normalize.ts`): yangi til yoki shahar uchun to'ldirish kerak bo'lishi mumkin.

- Docker `runner` bosqichida `playwright-core install --with-deps --only-shell chromium` ishlaydi (CLI `deps` bosqichidan olinadi; obraz ~300–400 MB kattalashadi). Yuklab olish bu muhitda tekshirib bo'lmadi: birinchi haqiqiy `./deploy/deploy.sh` oxirida PDF tekshiruvi chiqadi.
- Claude ishlaydigan bulut muhitida Debian paket serverlari yopiq, shuning uchun Docker obrazi u yerda vaqtincha `node:22-bookworm` (to'liq) asosida yig'ib tekshirildi. Repodagi `Dockerfile` (`bookworm-slim` + `apt-get install openssl`) oddiy internetli kompyuter va serverda ishlaydi, lekin aynan shu variant hali sinalmagan.
