# Jumis AI — loyiha qo'llanmasi (Claude va dasturchilar uchun)

Yangi sessiyada avval shu faylni va `PROGRESS.md` ni o'qing. Reja: `docs/PLAN.md`. Topshiriq: `docs/Jumis-AI-texnik-topshiriq.docx`.

## Loyiha

B2B AI platforma: talaba erkin matndan CV oladi, kompaniya talab yozadi va AI bazadagi CV lardan 5–10 ta eng mos nomzodni ball (0–100) va izoh bilan saralaydi. Rollar: talaba, kompaniya, admin. 4 til: qoraqalpoq (`kk`), o'zbek (`uz`), rus (`ru`), ingliz (`en`).

## Stek

- Next.js 15 (App Router, TypeScript strict), React 19, Tailwind CSS 4
- PostgreSQL 16 + Prisma 6
- next-intl 4 (yo'llar `/{locale}/...`, tarjimalar `messages/*.json`)
- zod 4 (formalar, API kirishi, AI javobi)
- ESLint 9 + Prettier 3
- Docker Compose (dev: app + postgres; `migrate` xizmati migratsiya va seed ni bajaradi)
- argon2 (`@node-rs/argon2`), tsx (seed), nodemailer (SMTP), Vitest (testlar)
- `@anthropic-ai/sdk` (Claude, strukturali JSON javob)
- Keyingi qadamlarda: Playwright (PDF), Vitest

## Buyruqlar

| Vazifa                       | Buyruq                                                                |
| ---------------------------- | --------------------------------------------------------------------- |
| Hammasini ko'tarish (Docker) | `cp .env.example .env` (bir marta), keyin `docker compose up --build` |
| Faqat baza                   | `docker compose up -d db`                                             |
| Dev server (kompyuterda)     | `npm install`, keyin `npm run dev`                                    |
| Barcha tekshiruvlar          | `npm run check` (typecheck + lint + i18n + format)                    |
| Tarjima kalitlari tekshiruvi | `npm run check:i18n`                                                  |
| Formatlash                   | `npm run format`                                                      |
| Prisma client                | `npm run db:generate`                                                 |
| Migratsiya (dev)             | `npm run db:migrate` (1.3-qadamdan)                                   |
| Testlar                      | (1.4-qadamdan, Vitest)                                                |

Manzillar: ilova http://localhost:3000, sog'liq tekshiruvi http://localhost:3000/api/health.

## Papka tuzilmasi

```
docs/                  topshiriq, design/, PLAN.md, DB-SCHEMA.md
prisma/                schema.prisma, migrations/, seed.ts
messages/              kk.json uz.json ru.json en.json
scripts/               check-messages.mjs
src/
  app/[locale]/        sahifalar: auth, student, company, admin
  app/[locale]/(auth)/ register, login, forgot, reset (verify: eski havola, /login ga yo'naltiradi)
  app/[locale]/account vaqtinchalik kabinet
  app/api/             REST: auth/{register,login,logout,forgot,reset}, me, cv/generate, health
  i18n/                routing.ts, navigation.ts, request.ts
  lib/db.ts            Prisma client
  lib/ai/              provider.ts (interfeys + tanlash), anthropic.ts (adapter), fake.ts (testlar),
                       run.ts (limit → chaqiruv → zod → qayta urinish → AiLog), budget.ts (narx, oylik limit),
                       log.ts, pii.ts (shaxsiy ma'lumotni olib tashlash), cv.ts (matndan CV), match.ts (nomzodlarga ball)
  lib/match/           normalize.ts (til/joy), candidates.ts (filtr, SQL tartib), service.ts (kesh, zaxira, qulf)
  lib/cv/schema.ts     CV zod sxemalari (AI qoralamasi va to'liq CV), missingFields
  lib/auth/            password, session (requireRole), current-user, email-code, rate-limit, schemas, service
  lib/http/            route() o'rami, ApiError va xato kodlari, Origin (CSRF) tekshiruvi
  lib/client/api.ts    brauzerdan API ga so'rov
  lib/pdf/             CV shablon va PDF (1.8)
  lib/email/           mailer.ts (SMTP), auth-emails.ts (4 tilli xatlar)
  components/          UI (auth/ formalar, ui/form.tsx)
tests/                 Vitest integratsiya testlari
  middleware.ts        til yo'naltirish
```

## Qat'iy qoidalar

1. **UI matnlari faqat `messages/*.json` da.** JSX ichida qo'lda matn yozilsa ESLint (`react/jsx-no-literals`) xato beradi. Yangi kalit 4 ta faylga ham qo'shiladi, `npm run check:i18n` o'tishi shart. Kalitlar `messages/uz.json` asosida tiplanadi (`src/global.d.ts`).
2. **Tarjimalar qoralama:** har faylda `_meta.status = "TODO-review"`. Mutaxassis tekshirgach `reviewed` qilinadi. Qoraqalpoq: lotin yozuvi (Á á, Ǵ ǵ, Í ı, Ń ń, Ó ó, Ú ú).
3. **`kk` = qoraqalpoq** (kelishuv bo'yicha; ISO da `kk` qozoq). Shuning uchun brauzer tilini avtomatik aniqlash o'chirilgan.
4. **Ro'yxatdan o'tish** email + parol bilan, emailga kod yuborilmaydi (foydalanuvchi so'rovi, 2026-10-26); muvaffaqiyatdan keyin `/login?registered=1`, band email → 409 `EMAIL_TAKEN`. **Parol tiklash kodi** faqat emailga ketadi: ekranda, API javobida, logda hech qachon ko'rinmaydi. Bazada xeshlangan, muddati va urinishlar soni cheklangan.
5. **Parollar** argon2id bilan xeshlanadi. Hamma narsa HTTPS orqali (prod).
6. **Sirlar** faqat `.env` da (gitda yo'q). Yangi o'zgaruvchi `.env.example` ga ham qo'shiladi.
7. **Ruxsat har endpointda serverda tekshiriladi** (`src/lib/**` servis qatlamida). Frontendga ishonilmaydi.
8. **Ro'yxatlar server tomonda sahifalanadi** (`pageSize ≤ 50`), brauzerga to'liq yuklanmaydi.
9. **Ko'rinish:** talaba boshqa talaba CV sini ko'rmaydi. Kompaniya faqat ochiq va saqlangan CV larni, faqat admin tasdiqlagandan keyin ko'radi.
10. **AI:** telefon, email, to'liq ism AI ga yuborilmaydi (saralashda faqat anonim `Cv.id` va kasbiy ma'lumot). AI to'qimaydi: yo'q maydon bo'sh qoladi. Javob qat'iy JSON, zod bilan tekshiriladi, 2 martagacha qayta urinish. Provayder faqat `src/lib/ai/provider.ts` interfeysi orqali. Har so'rov `AiLog` ga. Oylik limitga yetsa AI to'xtaydi va kalit so'z qidiruviga o'tiladi.
11. **Saralash natijasi saqlanadi:** bir xil talab va CV lar uchun AI qayta chaqirilmaydi.
12. **MVP dan tashqari narsa qo'shilmaydi:** kurslar, testlar, to'lov, Telegram bot, SMS, mobil ilova, community, kengaytirilgan statistika.
13. **Baza:** sxema o'zgarsa yangi migratsiya (`npm run db:migrate`) va `docs/DB-SCHEMA.md` yangilanadi. Mavjud migratsiya fayllari tahrirlanmaydi.
14. Har qadam oxirida: `npm run check`, ishga tushirib tekshirish, `PROGRESS.md` va shu faylni yangilash, alohida commit.

## Auth qanday ishlaydi

- Sessiya: tasodifiy token `jumis_session` cookie da (httpOnly, SameSite=Lax, prod da Secure, 7 kun); bazada faqat SHA-256 xeshi. Bloklangan foydalanuvchining sessiyasi ishlamaydi.
- Har bir himoyalangan API: `const user = await requireRole(request, "COMPANY")` (sessiyasiz 401, rol mos emas 403). Handler `route()` bilan o'raladi: xatolar `{ error: "KOD", fields? }` ko'rinishida, o'zgartiruvchi so'rovlarda Origin tekshiriladi.
- Email kodlari: 6 xonali, HMAC-SHA256 (`AUTH_SECRET`) xeshi, 10 daqiqa, 5 noto'g'ri urinishdan keyin bloklanadi, qayta yuborish 60 soniyada 1 marta. Kod faqat emailga ketadi.
- Rate limit: route va sahifalarda faqat `await rateLimitDistributed(key, LIMITS.x)` (Postgres `RateLimitBucket`, barcha nusxalar uchun umumiy, baza xatosida xotiraga qaytadi). Sinxron `rateLimit()` faqat zaxira; `src/app` da ishlatilsa `security.test.ts` yiqiladi. Eski yozuvlarni kunlik cron o'chiradi.
- Xato kodlari ro'yxati: `src/lib/http/errors.ts` + `messages/*.json` → `Errors`. Yangi kod qo'shilsa, 4 tilga tarjima ham qo'shiladi.
- Kirgan foydalanuvchi auth sahifalaridan `/account` ga yo'naltiriladi.
- Kodga kunlik chegara: 24 soatda 15 noto'g'ri urinish (`CODE_DAILY_LIMIT`), IP ga bog'liq emas.
- `parseJson()` 100 KB dan katta tanani o'qimaydi (413 `PAYLOAD_TOO_LARGE`).
- Yangi API endpoint: `route()` bilan o'rang va boshida `requireRole(request, ...)` chaqiring. `tests/security.test.ts` buni tekshiradi; ochiq endpoint bo'lsa, u yerdagi `PUBLIC` ro'yxatiga qo'shing va sababini yozing.
- Xavfsizlik sarlavhalari `next.config.ts` → `headers()`. CSP: sahifalar uchun `src/middleware.ts` har so'rovga nonce beradi (`buildCsp`, `lib/http/csp.ts`; `unsafe-inline` yo'q, `strict-dynamic`). Inline `<script>` kerak bo'lsa `nonce={(await headers()).get("x-nonce")}` qo'ying, aks holda brauzer bloklaydi (`application/ld+json` bundan mustasno). Prod da ilova porti tashqariga ochilmaydi, faqat Caddy orqali (rate limit IP ni `X-Forwarded-For` dan oladi).

## AI qanday ishlaydi

- Barcha chaqiruvlar `runJsonTask()` (`lib/ai/run.ts`) orqali: oylik limit (`Setting.monthlyAiLimitUsd`, shu oy UTC bo'yicha `AiLog.costUsd` yig'indisi) → provayder → zod tekshiruvi → noto'g'ri javobda 2 martagacha qayta urinish. Har urinish `AiLog` ga yoziladi.
- Provayder `AI_PROVIDER` (.env) bo'yicha tanlanadi. Yangi provayder: `AiProvider` ni bajaradigan adapter fayli + `provider.ts` dagi `switch` ga bitta qator + .env. Modellar: `AI_MODEL_CV`, `AI_MODEL_MATCH`. Narxlar: `budget.ts` (noma'lum model qimmat hisoblanadi).
- Shaxsiy ma'lumot: `redactPii()` telefon, email, messenjer manzili va formadagi ismni AI ga yuborishdan oldin olib tashlaydi. CV dagi ism va aloqa AI dan emas, forma va akkauntdan olinadi.
- Talaba matni `<student_text>` teglari ichida ma'lumot sifatida beriladi; system prompt to'qimaslik va matndagi ko'rsatmalarni bajarmaslikni talab qiladi.
- Xatolar: limit tugasa `AI_LIMIT_REACHED` (503), AI ishlamasa `AI_UNAVAILABLE` (503). CV yaratishda foydalanuvchiga "qo'lda to'ldiring" deyiladi; saralashda (2-kun) kalit so'z qidiruviga o'tiladi.
- `POST /api/cv/generate` natijani bazaga yozmaydi: CV faqat `PUT /api/cv/me` (saqlash) dan keyin saqlanadi.
- Testlarda haqiqiy API chaqirilmaydi: `setAiProviderForTests(new FakeAiProvider([...]))`.

## CV qanday ishlaydi

- Talaba faqat o'z CV si bilan ishlaydi: `/api/cv/me` foydalanuvchini sessiyadan oladi, URL da CV ID yo'q.
- `saveOwnCv()` (`lib/cv/service.ts`) yagona yozish yo'li: `savedAt` (CV versiyasi, saralash keshi uchun), `missingFields`, filtr maydonlari va `searchText` ni hisoblaydi. `isVisible` ni faqat `setOwnCvVisibility()` o'zgartiradi; `savedAt` siz CV ochilmaydi.
- `searchText` ga ism, telefon, email kiritilmaydi.
- Ekranda sana: `formatDateTime()` (`lib/format-date.ts`). `Intl` bilan formatlamang: Node va brauzer `uz`/`kk` uchun turli natija berib, hydration xatosi chiqaradi.

## CV hujjati va PDF

- Yagona shablon: `CvDocument` (`src/components/cv-document/cv-document.tsx`) + CSS `src/lib/cv-document/styles.ts`. Ekran va PDF bir xil; shablonni o'zgartirsangiz ikkalasi o'zgaradi. Komponent toza (hook yo'q), `renderToStaticMarkup` bilan ishlaydi.
- Sarlavhalar CV tilida: `getCvDocumentLabels(lang)` → `messages/<til>.json` → `CvDocument`.
- PDF: `renderCvPdf()` (`lib/cv-document/pdf.ts`), bitta umumiy Chromium, har PDF uchun JS va tarmoqsiz kontekst. Shriftlar `html.ts` da base64 bilan joylanadi (`next.config.ts` → `outputFileTracingIncludes`).
- Ruxsat route/sahifada tekshiriladi; `loadSavedCvDocument()` faqat saqlangan CV ni qaytaradi. 2-kunda kompaniya uchun shu funksiyalar qayta ishlatiladi (ruxsat: tasdiqlangan kompaniya + ochiq CV).
- Testlarda `afterAll(() => closePdfBrowser())`.

## Kompaniya qanday ishlaydi

- Ruxsatning yagona manbai: `companyAccess()` (`lib/company/access.ts`). Sahifa ham, endpointlar ham shundan foydalanadi.
- Kompaniya endpointi: `requireCompany(request)`. CV ga tegadigan har bir kompaniya endpointi: `requireApprovedCompany(request)` (tasdiqlanmagan → 403 `COMPANY_NOT_APPROVED`). AI saralash endpointi (2.4) qo'shimcha `canRunMatching` ni tekshiradi.
- Kompaniya CV ni faqat `loadVisibleCvDocument()` orqali oladi: ochiq + saqlangan + egasi faol, aks holda 404. Har ochish `CvView` ga yoziladi.
- Logo: `lib/company/logo.ts`. Tur fayl baytlaridan aniqlanadi (PNG, JPG, WEBP; SVG yo'q), ≤ 1 MB, nom serverda yaratiladi, fayl `UPLOAD_DIR` da (Docker: `uploads` volume), beriladigan javobda `CSP: sandbox`.
- Tasdiq holati va obunani faqat admin o'zgartiradi (admin panel, `/api/admin/companies/:id/approve` va `/subscription`).

## Talablar (vacancy)

- Sxema: `lib/vacancy/schema.ts` (`vacancyInputSchema`), amallar: `lib/vacancy/service.ts`. Har amal `companyId` bilan filtrlanadi: boshqa kompaniya talabi 404.
- Lavozim yoki `rawText` dan kamida bittasi majburiy. `rawText` istalgan tilda, AI saralashda shu matn ishlatiladi.
- `updatedAt` talab versiyasi: o'zgarsa, saralash keshi eskiradi.
- Ro'yxatlar server tomonda sahifalanadi: `pageSchema` + `components/ui/pagination.tsx`.
- Kompaniya sahifalari `requireCompanyPage()` (`lib/company/page.ts`) bilan boshlanadi.

## Saralash (match)

- Oqim: `filterCandidates` (AI siz) → eng ko'pi 30 ta → AI ga 10 tadan (`lib/ai/match.ts`) → `Match` ga saqlash → eng yaxshi 10 ta.
- Filtr: ochiq + saqlangan CV, faol talaba; ish turi SQL da (CV da ish turi yo'q = mos); tillar `canonicalLanguage` bilan (4 tildagi nomlar → ISO kod, CV yozilgan til ham hisoblanadi); joy `locationMatches` (kirill/diakritika/shahar sinonimlari), `REMOTE` yoki CV da joy yo'q bo'lsa tekshirilmaydi. Tartib: aniq ko'nikma mosligi, keyin kalit so'zlar (`strpos` PostgreSQL da).
- AI ga: nomzod `c1..c10` taxallusi, ko'nikmalar, tajriba, ta'lim, tillar, joy. Ism/telefon/email/maqsad YO'Q, matn `redactPii` dan o'tadi. Sxema guruh ID lari bilan quriladi (`matchBatchSchema`): boshqa/takroriy/tushib qolgan ID = noto'g'ri javob → qayta urinish.
- Kesh: `matchHash` = prompt versiyasi + model + izoh tili + `Vacancy.updatedAt` + `Cv.savedAt`. Hash mos bo'lsa AI chaqirilmaydi; "Saralash" va "Yangilash" faqat yangi/o'zgargan nomzodlarni yuboradi. Promptni o'zgartirsangiz `MATCH_PROMPT_VERSION` ni oshiring.
- Zaxira: obuna yo'q (`NO_SUBSCRIPTION`), limit (`AI_LIMIT_REACHED`) yoki AI xatosi (`AI_UNAVAILABLE`) → 200 bilan kalit so'z natijasi va `notice`. Zaxira natijasi saqlanmaydi; muvaffaqiyatli AI guruhlari saqlanadi.
- Takroriy bosish: talab bo'yicha qulf: jarayon ichida `Map`, nusxalar orasida bazada (`acquireLease`, `lib/auth/lease.ts`, 3 daqiqa; ikkinchi nusxa 45 soniya kutib, saqlangan natijani oladi); + soatiga 30 ta (`LIMITS.matchRun`).
- API: `POST /api/vacancies/:id/match` (`{locale}`), `GET /api/vacancies/:id/matches?locale=` (faqat bazadan, AI siz). Ikkalasi `requireApprovedCompany` + `getOwnVacancy`.

## Nomzod CV si va qaror

- Sahifa `/company/vacancies/:id/candidates/:cvId`: 1.6 renderer (`CvDocument`) bilan to'liq CV (ism, telefon, email bilan — PLAN qaror 6), PDF `GET /api/cv/:id/pdf`. Ruxsat: tasdiqlangan kompaniya, o'z talabi (aks holda 404), ochiq + saqlangan CV, faol talaba (aks holda 404). Har ochish `CvView` ga, `LIMITS.companyCvView` bilan.
- Saralash ro'yxatida ism va aloqa ko'rinmaydi (faqat "N-nomzod", ko'nikmalar, joy, ball).
- Qaror: `PUT /api/vacancies/:id/candidates/:cvId/decision` `{decision: NONE|SELECTED|REJECTED}` → `Match.decision` (`lib/match/decision.ts`). AI baholamagan nomzod uchun `hash: ""` bilan qator yaratiladi: keyingi saralashda AI baholaydi, qaror saqlanadi. AI natijasini saqlash `decision` ga tegmaydi.
- Talablar tarixida qarorlar soni (`decisionCounts`), saralash sahifasi pastida qaror qo'yilganlar ro'yxati (`listDecided`). Yashirilgan CV lar hisoblanmaydi.

## Admin panel

- Sahifalar `/admin` (statistika, AI xarajati va oylik limit, oxirgi harakatlar), `/admin/users`, `/admin/companies`; `requireAdminPage()` (`lib/admin/page.ts`), boshqa rol kabinetga yo'naltiriladi.
- API (`/api/admin/*`): har handler `requireRole(request, "ADMIN")` (security testi tekshiradi). Mantiq `lib/admin/service.ts`, filtrlar `lib/admin/schema.ts` (noto'g'ri qiymat xato emas, standartga aylanadi).
- Ro'yxatlar 20 tadan, server tomonda: qidiruv (`contains`, insensitive), rol/holat/tasdiq filtri. Filtrlar URL da (GET forma), `Pagination` ularni saqlaydi.
- Bloklash: foydalanuvchi sessiyalari o'chiriladi, login `ACCOUNT_BLOCKED`. Adminni bloklab bo'lmaydi (409 `CANNOT_BLOCK_ADMIN`).
- Obuna: `{until: "yyyy-MM-dd"}` → shu kun oxiri Toshkent vaqti (`endOfDayTashkent`), `null` → o'chirish.
- Har o'zgartiruvchi admin harakati `writeAdminLog` (`AdminLog`) ga yoziladi; o'qish harakatlari yozilmaydi.

## Sifat va xavfsizlik (2.6)

- Hisobot: `docs/QUALITY-REPORT.md` (yuklama natijalari, rol × endpoint jadvali, xavfsizlik). Yuklama sinovi: `docs/LOAD-TEST.md` (`npm run load:seed`, `npm run load:run`; faqat lokal `*load*` bazada).
- Yangi endpoint qo'shsangiz `tests/permissions.test.ts` dagi `ROWS` ga qator qo'shing, aks holda test yiqiladi.
- So'rov tanasi faqat `parseJson` yoki `readBodyLimited` orqali o'qiladi (chunked tana ham chegarada to'xtaydi). `request.json()` / `formData()` ni to'g'ridan-to'g'ri chaqirmang.
- Mijoz IP si `clientIp`: `X-Forwarded-For` ning OXIRGI qiymati (proksi qo'shgani). Caddy bu sarlavhani o'zi qo'yishi kerak.
- Tarjimalar brauzerga bo'lim bo'yicha (`ClientMessages` + har bo'lim `layout.tsx` dagi `namespaces`). Client komponentda yangi namespace ishlatsangiz, o'sha layoutga qo'shing.
- Pentest (2026-12-01): `docs/SECURITY-AUDIT-2026-12.md`. Login akkaunt bo'yicha ham cheklangan (`LIMITS.loginAccount`, IP ga bog'liq emas), parol tiklash email va IP bo'yicha (`sendCodeEmail`, `sendCodeIp`). `route()` javobga `Cache-Control: no-store` qo'yadi (handler o'zi qo'ymagan bo'lsa). Prod seed standart parolli demo akkauntlarni bloklaydi (`lockDemoAccountsInProduction`).
- Admin kirishi: email kodi (2FA) majburiy (`loginRequiresTwoFactor`, `ADMIN_REQUIRE_2FA=false` bilan o'chiriladi; email sozlanmagan bo'lsa so'ralmaydi va logga `warn` yoziladi).
- Testlar pullik rejimda ishlaydi (`NEXT_PUBLIC_PAID_MODE=true`, `vitest.config.mts`). Talaba CV saqlashi uchun testda `grantPersonality()` (`tests/helpers.ts`). Test bazasi: `prisma db push` (+ `pg_trgm`), toza bazada `migrate deploy` yiqiladi.
- `tests/permissions.test.ts` → `ROWS`: barcha 122 endpoint × 5 rol haqiqatda chaqiriladi.
- Foydalanuvchi yuklagan rasmni berishda turi baytlardan aniqlanadi (`readLogo`), data URL dagi MIME ga ishonilmaydi.
- `currentUser` React `cache()` da: bir so'rovda bitta DB so'rovi. Gzip Node da o'chiq (`compress: false`), Caddy qiladi. Docker da `connection_limit=20`.

## Production (2.7)

- `docker-compose.prod.yml` (loyiha nomi `jumis-prod`): `caddy` (HTTPS, gzip, `request_body` 2 MB, admin xlsx importi 9 MB, `X-Forwarded-For` ni o'zi qo'yadi) → `app` (healthcheck `/api/health`) ; `migrate` (migratsiya + seed, muvaffaqiyatsiz bo'lsa app ishga tushmaydi); `db`; `backup` (crond, 22:00 UTC = 03:00 Toshkent); `restore` (profil `tools`, faqat qo'lda).
- Buyruqlar: `./deploy/deploy.sh` (tekshiradi, quradi, sog'liqni kutadi), `./deploy/dc ...` (`docker compose -f docker-compose.prod.yml --env-file .env.production`). Sozlama `.env.production` (namuna `.env.production.example`), gitga tushmaydi.
- Zaxira skriptlari `deploy/backup/` (`backup.sh`, `restore.sh`, `restore-check.sh`), konteynerga faqat o'qish uchun ulanadi. Fayllar 600. Ilova foydalanuvchisi uid 1001 (Dockerfile), `restore.sh` logolarni shunga beradi.
- Xatolar logi: bitta JSON qator (`"level":"error"`): API da `errorResponse`, qolganlari `src/instrumentation.ts` (`onRequestError`). So'rov tanasi/query yozilmaydi.
- Seed: admin mavjud bo'lsa `ADMIN_PASSWORD` shart emas (yaratilgach .env dan o'chiriladi).
- Server ulanish ma'lumotlari hech qachon repoga yozilmaydi. To'liq yo'riqnoma: `README.md`.

## Yakuniy qabul (2.8, v1.0)

- `docs/ACCEPTANCE.md`: natija, qo'lda tekshirilmaganlar, buyurtmachiga topshiriladigan kalitlar. Qayta o'tkazish: `scripts/acceptance/run.mjs` + soxta AI `scripts/acceptance/mock-anthropic.mjs` (`ANTHROPIC_BASE_URL`), toza `jumis_accept` bazada.
- PII: `redactPii` formadagi ismdan tashqari matndagi "Ismim / Atım / Меня зовут / My name is …" dan keyingi ismni ham yashiradi. Yangi til qo'shilsa, `NAME_INTROS` ga ibora qo'shing.
- Forma tugmasi matni `Form.submitting` (barcha sahifalarga boradigan `COMMON` namespace da).

## Vercel va email

- Vercel build: `vercel-build` → `scripts/vercel-build.mjs` (`DATABASE_URL` bo'lsa migratsiya va seed, xato bo'lsa ogohlantirish bilan davom etadi, keyin `next build`). Vercel da faqat `DATABASE_URL` shart: login/register boshqa sozlamasiz ishlaydi.
- Email (faqat parol tiklash): `RESEND_API_KEY` + `EMAIL_FROM` (Resend HTTP API) yoki SMTP. Bundan tashqari `AUTH_SECRET` kerak. Biror biri yo'q bo'lsa `/api/auth/forgot` 503 `EMAIL_UNAVAILABLE` qaytaradi (foydalanuvchi qidirilishidan oldin). Mailpit olib tashlangan (2026-10-26).
- MVP demo akkauntlari `prisma/seed.ts` → `DEMO_USERS` (admin, talaba, biznes; biznes tasdiqlangan, obuna 1 yil). Mavjud bo'lsa parol qayta yozilmaydi. Haqiqiy foydalanuvchilardan oldin o'chirish kerak.

## Eslatmalar

- Production obrazi `node:22-bookworm-slim` + `openssl` (Prisma uchun). Next.js `output: "standalone"`.
- Shrift: Noto Sans (`@fontsource-variable/noto-sans`, internetsiz ishlaydi), qoraqalpoq harflarini qo'llaydi.
- Dizayn tokenlari `src/app/globals.css` da. Maketlar (`docs/design/`) kelganda shu yerdan almashtiriladi.

## Dizayn tizimi (Jobly uslubi, 2026-10-26)

- Namuna sahifa: `/{locale}/design-system` (noindex). Komponentlar: `src/components/ds/` (button, card, input, badge, avatar, floating-card, decor, logo).
- Ikonlar: `src/components/icons/` (index.tsx, dashboard-nav.ts). Bitta uslub: Lucide outline, 24px, 1.8 chiziq, `currentColor`. ISC litsenziyasi (attribution shart emas, LICENSE.txt). Yangi ikonni lucide-static SVG dan shu uslubda qoʻshing; boshqa toʻplam yoki inline SVG ishlatmang.
- Tokenlar `globals.css` oxirida (`--ds-*`), Tailwind nomlari: `bg-primary`, `text-on-primary`, `text-primary-text`, `bg-ink`, `bg-night`, `bg-peach`, `bg-canvas`, `bg-card`, `text-subtle`, `border-line`, `rounded-btn|field|card|panel`, `shadow-soft|float|primary`, `text-display|h1|h2|h3|lead|caption`, `page-x`.
- Apelsin (#FF7A3D) fonda matn faqat toʻq (`text-on-primary`): oq matn 2.6:1, AA dan oʻtmaydi. Oq fondagi apelsin matn: `text-primary-text` (#B4420E). Tanlangan rejim: `lib/theme.ts` (localStorage + cookie, `<head>` dagi skript).
- Binafsha faqat dekor shakllarda. Shrift: Inter (ʻ U+02BB, qoraqalpoq va kirill harflari bor; Plus Jakarta Sans va Outfit da yoʻq).
- Eski sahifalar hozircha eski tokenlarda; har bir sahifa qayta yigʻilganda `ds` komponentlariga oʻtadi.
- Bosh sahifa `src/components/landing/` dan yigʻiladi (hero, partners, features, categories, profile, testimonials). Header va footer (`site-header.tsx`, `site-footer.tsx`) shu uslubda, hamma sahifada. Aloqa maʼlumotlari faqat `src/lib/site.ts` da. Rasmlar `public/images/*.webp`. Statistika va fikrlar placeholder: `TODO: real maʼlumot`.
- Fikrlar (`Landing.testimonials.name1..5`, `role*`, `quote*`) namuna matnlar: ommaga ochishdan oldin haqiqiy, ruxsat berilgan sharhlarga almashtiriladi. "Imkoniyatlar" blokidagi avatarlar `ds-bob` bilan toʻlqinsimon tebranadi (faza `wave` maydonida, reduced-motion da toʻxtaydi).

## Dashboard (demo, mock maʼlumot)

- Yoʻllar: `/{locale}/dashboard/{candidate|employer}` + `/vacancies`, `/applications`, `/assistant`. `/dashboard` → `/dashboard/candidate`. noindex, auth talab qilinmaydi (hozircha demo).
- Komponentlar: `src/components/dashboard/` (shell, sidebar-nav, role-switch, topbar-menus, mobile-drawer, vacancy-table, assistant-chat, skeletons, ui, page-state). Mock: `src/lib/dashboard/mock.ts` (TODO: real maʼlumot; kompaniya nomlari oʻylab topilmaydi, faqat soha).
- Sidebar boʻlimlari: `src/components/icons/dashboard-nav.ts`. Matnlar: `Dashboard` namespace.
- Holatlar: `?state=empty` va `?state=loading` (demo uchun sahifa pastidagi almashtirgich); `[role]/loading.tsx` — haqiqiy yuklanish.
- Sayt header/footer dashboard da `SiteChrome` orqali yashiriladi.
- `cn()` tailwind-merge emas: ds komponentiga zid klass bermang (masalan `Textarea` ga boshqa `min-h`), `ROUND_BUTTON` va `Avatar` da `relative` bor — `absolute` uchun tashqi span.
