import type { SkillTestLevel } from "@prisma/client";

export type SkillTestLocale = "uz" | "kk" | "ru" | "en";

export type LocalizedText = Record<SkillTestLocale, string>;

export type SkillTestQuestion = {
  id: string;
  prompt: LocalizedText;
  options: [LocalizedText, LocalizedText, LocalizedText, LocalizedText];
  correctIndex: 0 | 1 | 2 | 3;
};

export type SkillTestDefinition = {
  key: string;
  name: LocalizedText;
  description: LocalizedText;
  synonyms: string[];
  questions: SkillTestQuestion[];
};

export const SKILL_LEVEL_LABELS: Record<SkillTestLevel, LocalizedText> = {
  BEGINNER: {
    uz: "Boshlang'ich",
    kk: "Baslanǵısh",
    ru: "Начальный",
    en: "Beginner",
  },
  INTERMEDIATE: {
    uz: "O'rta",
    kk: "Orta",
    ru: "Средний",
    en: "Intermediate",
  },
  ADVANCED: {
    uz: "Yuqori",
    kk: "Joqarı",
    ru: "Высокий",
    en: "Advanced",
  },
};

export function scoreToSkillLevel(score: number, total = 10): SkillTestLevel {
  const pct = total > 0 ? (score / total) * 100 : 0;
  if (pct >= 80) return "ADVANCED";
  if (pct >= 50) return "INTERMEDIATE";
  return "BEGINNER";
}

export const SKILL_TEST_CATALOG: SkillTestDefinition[] = [
  {
    key: "excel",
    name: {
      uz: "Excel",
      kk: "Excel",
      ru: "Excel",
      en: "Excel",
    },
    description: {
      uz: "Formulalar, jadvallar, filtrlar va ma'lumotlarni tahlil qilish bo'yicha 10 ta amaliy savol.",
      kk: "Formulalar, kesteler, filtrler hám maǵlıwmatlardı tallaw boyınsha 10 ámeliy soraw.",
      ru: "10 практических вопросов по формулам, таблицам, фильтрам и анализу данных.",
      en: "10 practical questions on formulas, tables, filters, and data analysis.",
    },
    synonyms: ["excel", "ms excel", "microsoft excel", "spreadsheets", "google sheets"],
    questions: [
      {
        id: "ex1",
        prompt: {
          uz: "A1 dan A10 gacha bo'lgan sonlar yig'indisini hisoblash uchun qaysi formula ishlatiladi?",
          kk: "A1 den A10 ǵa shekemgi sanlar qosındısın esaplaw ushın qaysı formula qollanıladı?",
          ru: "Какая формула вычисляет сумму чисел от A1 до A10?",
          en: "Which formula calculates the sum of numbers from A1 to A10?",
        },
        options: [
          { uz: "=SUM(A1:A10)", kk: "=SUM(A1:A10)", ru: "=SUM(A1:A10)", en: "=SUM(A1:A10)" },
          { uz: "=ADD(A1-A10)", kk: "=ADD(A1-A10)", ru: "=ADD(A1-A10)", en: "=ADD(A1-A10)" },
          { uz: "=TOTAL(A1;A10)", kk: "=TOTAL(A1;A10)", ru: "=TOTAL(A1;A10)", en: "=TOTAL(A1;A10)" },
          { uz: "=COUNT(A1:A10)", kk: "=COUNT(A1:A10)", ru: "=COUNT(A1:A10)", en: "=COUNT(A1:A10)" },
        ],
        correctIndex: 0,
      },
      {
        id: "ex2",
        prompt: {
          uz: "Excel'da mutlaq katak havolasi (ko'chirganda o'zgarmaydigan manzil) qanday yoziladi?",
          kk: "Excel'de absolyut katak siltemesi (kóshirgende ózgermeytuǵın mánzil) qalay jazıladı?",
          ru: "Как записывается абсолютная ссылка на ячейку (не меняется при копировании)?",
          en: "How is an absolute cell reference written in Excel?",
        },
        options: [
          { uz: "$A$1", kk: "$A$1", ru: "$A$1", en: "$A$1" },
          { uz: "#A#1", kk: "#A#1", ru: "#A#1", en: "#A#1" },
          { uz: "@A@1", kk: "@A@1", ru: "@A@1", en: "@A@1" },
          { uz: "!A!1", kk: "!A!1", ru: "!A!1", en: "!A!1" },
        ],
        correctIndex: 0,
      },
      {
        id: "ex3",
        prompt: {
          uz: "O'rtacha arifmetik qiymatni topish funksiyasi qaysi?",
          kk: "Ortasha arifmetikalıq mánisti tabıw funkciyası qaysı?",
          ru: "Какая функция находит среднее арифметическое значение?",
          en: "Which function calculates the arithmetic average?",
        },
        options: [
          { uz: "MID", kk: "MID", ru: "MID", en: "MID" },
          { uz: "AVERAGE", kk: "AVERAGE", ru: "AVERAGE", en: "AVERAGE" },
          { uz: "MEDIAN_ALL", kk: "MEDIAN_ALL", ru: "MEDIAN_ALL", en: "MEDIAN_ALL" },
          { uz: "MEAN_VAL", kk: "MEAN_VAL", ru: "MEAN_VAL", en: "MEAN_VAL" },
        ],
        correctIndex: 1,
      },
      {
        id: "ex4",
        prompt: {
          uz: "VLOOKUP (ВПР) funksiyasi nima uchun ishlatiladi?",
          kk: "VLOOKUP (ВПР) funkciyası ne ushın qollanıladı?",
          ru: "Для чего используется функция VLOOKUP (ВПР)?",
          en: "What is the VLOOKUP function used for?",
        },
        options: [
          {
            uz: "Jadvalning birinchi ustunidan qiymat izlab, o'sha qatordagi boshqa ustun qiymatini qaytarish",
            kk: "Kesteniń birinshi baǵanasınan mánis izlep, sol qatardaǵı basqa baǵana mánisin qaytarıw",
            ru: "Поиск значения в первом столбце таблицы и возврат значения из другого столбца той же строки",
            en: "Searching a value in the first column of a table and returning a value from the same row",
          },
          {
            uz: "Hujjatni PDF formatga o'tkazish",
            kk: "Hújjetti PDF formatqa ótkeriw",
            ru: "Конвертация документа в PDF",
            en: "Converting a sheet to PDF",
          },
          {
            uz: "Kataklarni rangga bo'yash",
            kk: "Kataklardı reńge boyaw",
            ru: "Заливка ячеек цветом",
            en: "Coloring cells",
          },
          {
            uz: "Faylga parol qo'yish",
            kk: "Faylǵa parol qoyıw",
            ru: "Установка пароля на файл",
            en: "Password-protecting a workbook",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "ex5",
        prompt: {
          uz: "IF (ЕСЛИ) funksiyasining to'g'ri sintaksisi qaysi?",
          kk: "IF (ЕСЛИ) funkciyasınıń durıs sintaksisi qaysı?",
          ru: "Какой синтаксис функции IF (ЕСЛИ) верный?",
          en: "Which is the correct syntax of the IF function?",
        },
        options: [
          { uz: '=IF(A1>50, "O\'tdi", "O\'tmadi")', kk: '=IF(A1>50, "Ótti", "Ótpedi")', ru: '=IF(A1>50, "Сдал", "Не сдал")', en: '=IF(A1>50, "Pass", "Fail")' },
          { uz: '=IF("O\'tdi", A1>50)', kk: '=IF("Ótti", A1>50)', ru: '=IF("Сдал", A1>50)', en: '=IF("Pass", A1>50)' },
          { uz: '=IF(A1>50 -> "O\'tdi")', kk: '=IF(A1>50 -> "Ótti")', ru: '=IF(A1>50 -> "Сдал")', en: '=IF(A1>50 -> "Pass")' },
          { uz: '=WHEN(A1>50, 1, 0)', kk: '=WHEN(A1>50, 1, 0)', ru: '=WHEN(A1>50, 1, 0)', en: '=WHEN(A1>50, 1, 0)' },
        ],
        correctIndex: 0,
      },
      {
        id: "ex6",
        prompt: {
          uz: "Pivot Table (Сводная таблица) ning asosiy vazifasi nima?",
          kk: "Pivot Table (Сводная таблица) nıń tiykarǵı wazıypası ne?",
          ru: "Какова основная задача сводной таблицы (Pivot Table)?",
          en: "What is the main purpose of a Pivot Table?",
        },
        options: [
          {
            uz: "Katta ma'lumotlarni tez guruhlash, jamlash va tahlil qilish",
            kk: "Úlken maǵlıwmatlardı tez toparlaw, jıynaw hám tallaw",
            ru: "Быстрая группировка, агрегация и анализ больших объёмов данных",
            en: "Quickly grouping, summarizing, and analyzing large datasets",
          },
          {
            uz: "Matndagi imlo xatolarini tuzatish",
            kk: "Teksttegi imla qátelerin dúzetiw",
            ru: "Проверка орфографии текста",
            en: "Checking spelling errors",
          },
          {
            uz: "Rasm chizish",
            kk: "Súwret salıw",
            ru: "Рисование изображений",
            en: "Drawing illustrations",
          },
          {
            uz: "Video tahrirlash",
            kk: "Video redaktorlaw",
            ru: "Монтаж видео",
            en: "Editing videos",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "ex7",
        prompt: {
          uz: "Faqat ma'lum shartga mos keladigan kataklar sonini sanash uchun qaysi funksiya ishlatiladi?",
          kk: "Tek belgili shártke sáykes keletuǵın kataklar sanın sanaw ushın qaysı funkciya qollanıladı?",
          ru: "Какая функция подсчитывает количество ячеек, удовлетворяющих заданному условию?",
          en: "Which function counts cells that meet a specific condition?",
        },
        options: [
          { uz: "SUM", kk: "SUM", ru: "SUM", en: "SUM" },
          { uz: "COUNTIF", kk: "COUNTIF", ru: "COUNTIF", en: "COUNTIF" },
          { uz: "MAX", kk: "MAX", ru: "MAX", en: "MAX" },
          { uz: "CONCAT", kk: "CONCAT", ru: "CONCAT", en: "CONCAT" },
        ],
        correctIndex: 1,
      },
      {
        id: "ex8",
        prompt: {
          uz: "Jadvalni pastga aylantirganda sarlavha qatori doim ko'rinib turishi uchun qaysi amal bajariladi?",
          kk: "Kesteni tómenge aylandırǵanda atama qatarı bárqulla kórinip turıwı ushın qaysı ámel orınlanadı?",
          ru: "Что нужно сделать, чтобы строка заголовков оставалась видимой при прокрутке вниз?",
          en: "What feature keeps the header row visible while scrolling down?",
        },
        options: [
          { uz: "Freeze Panes (Закрепить области)", kk: "Freeze Panes (Aymaqlardı bekitiw)", ru: "Закрепить области (Freeze Panes)", en: "Freeze Panes" },
          { uz: "Merge Cells", kk: "Merge Cells", ru: "Объединить ячейки", en: "Merge Cells" },
          { uz: "Wrap Text", kk: "Wrap Text", ru: "Перенос текста", en: "Wrap Text" },
          { uz: "Hide Row", kk: "Hide Row", ru: "Скрыть строку", en: "Hide Row" },
        ],
        correctIndex: 0,
      },
      {
        id: "ex9",
        prompt: {
          uz: "Excel'da #DIV/0! xatosi qachon chiqadi?",
          kk: "Excel'de #DIV/0! qátesi qashan shıǵadı?",
          ru: "Когда в Excel появляется ошибка #DIV/0!?",
          en: "When does the #DIV/0! error appear in Excel?",
        },
        options: [
          {
            uz: "Son nolga yoki bo'sh katakka bo'linganda",
            kk: "San nolge yamasa bos katakka bólingende",
            ru: "При делении на ноль или пустую ячейку",
            en: "When dividing by zero or an empty cell",
          },
          {
            uz: "Ustun juda tor bo'lganda",
            kk: "Baǵana júdá tar bolǵanda",
            ru: "Когда столбец слишком узкий",
            en: "When a column is too narrow",
          },
          {
            uz: "Fayl saqlanmaganda",
            kk: "Fayl saqlanbaǵanda",
            ru: "Когда файл не сохранён",
            en: "When the file is unsaved",
          },
          {
            uz: "Shrift topilmaganda",
            kk: "Shrift tabılmaǵanda",
            ru: "Когда не найден шрифт",
            en: "When a font is missing",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "ex10",
        prompt: {
          uz: "Bir xil takrorlanuvchi qatorlarni jadvaldan tez olib tashlash uchun qaysi vosita ishlatiladi?",
          kk: "Birdey tákirarlanıwshı qatarlardı kesteden tez alıp taslaw ushın qaysı qural qollanıladı?",
          ru: "Какой инструмент быстро удаляет повторяющиеся строки из таблицы?",
          en: "Which tool quickly removes duplicate rows from a table?",
        },
        options: [
          { uz: "Remove Duplicates (Удалить дубликаты)", kk: "Remove Duplicates (Dublikatlardı óshiriw)", ru: "Удалить дубликаты (Remove Duplicates)", en: "Remove Duplicates" },
          { uz: "Goal Seek", kk: "Goal Seek", ru: "Подбор параметра", en: "Goal Seek" },
          { uz: "Format Painter", kk: "Format Painter", ru: "Формат по образцу", en: "Format Painter" },
          { uz: "Sparklines", kk: "Sparklines", ru: "Спарклайны", en: "Sparklines" },
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    key: "computer-literacy",
    name: {
      uz: "Kompyuter savodxonligi",
      kk: "Kompyuter sawatlılıǵı",
      ru: "Компьютерная грамотность",
      en: "Computer Literacy",
    },
    description: {
      uz: "Ofis dasturlari, tezkor tugmalar, fayllar va internet xavfsizligi bo'yicha 10 ta savol.",
      kk: "Ofis baǵdarlamaları, tez klavishler, fayllar hám internet qáwipsizligi boyınsha 10 soraw.",
      ru: "10 вопросов по офисным программам, горячим клавишам, файлам и интернет-безопасности.",
      en: "10 questions on office tools, shortcuts, files, and online security.",
    },
    synonyms: [
      "kompyuter",
      "kompyuter savodxonligi",
      "computer",
      "computer literacy",
      "ms office",
      "office",
      "word",
      "powerpoint",
    ],
    questions: [
      {
        id: "cl1",
        prompt: {
          uz: "Matnni nusxalash (Copy) va joylashtirish (Paste) uchun qaysi tugmalar ishlatiladi?",
          kk: "Tekstti kóshiriw (Copy) hám jaylastırıw (Paste) ushın qaysı klavishler qollanıladı?",
          ru: "Какие сочетания клавиш используются для копирования и вставки?",
          en: "Which keyboard shortcuts are used for Copy and Paste?",
        },
        options: [
          { uz: "Ctrl+C va Ctrl+V", kk: "Ctrl+C hám Ctrl+V", ru: "Ctrl+C и Ctrl+V", en: "Ctrl+C and Ctrl+V" },
          { uz: "Ctrl+A va Ctrl+Z", kk: "Ctrl+A hám Ctrl+Z", ru: "Ctrl+A и Ctrl+Z", en: "Ctrl+A and Ctrl+Z" },
          { uz: "Alt+F4 va Ctrl+P", kk: "Alt+F4 hám Ctrl+P", ru: "Alt+F4 и Ctrl+P", en: "Alt+F4 and Ctrl+P" },
          { uz: "Ctrl+S va Ctrl+W", kk: "Ctrl+S hám Ctrl+W", ru: "Ctrl+S и Ctrl+W", en: "Ctrl+S and Ctrl+W" },
        ],
        correctIndex: 0,
      },
      {
        id: "cl2",
        prompt: {
          uz: "Oxirgi bajarilgan amalni bekor qilish (Undo) tugmasi qaysi?",
          kk: "Aqırǵı orınlanǵan ámeldi biykar etiw (Undo) klavishi qaysı?",
          ru: "Какое сочетание клавиш отменяет последнее действие (Undo)?",
          en: "Which shortcut undoes the last action?",
        },
        options: [
          { uz: "Ctrl+Z", kk: "Ctrl+Z", ru: "Ctrl+Z", en: "Ctrl+Z" },
          { uz: "Ctrl+X", kk: "Ctrl+X", ru: "Ctrl+X", en: "Ctrl+X" },
          { uz: "Ctrl+F", kk: "Ctrl+F", ru: "Ctrl+F", en: "Ctrl+F" },
          { uz: "Ctrl+N", kk: "Ctrl+N", ru: "Ctrl+N", en: "Ctrl+N" },
        ],
        correctIndex: 0,
      },
      {
        id: "cl3",
        prompt: {
          uz: "PDF formatining asosiy afzalligi nimada?",
          kk: "PDF formatınıń tiykarǵı abzallıǵı nede?",
          ru: "В чём главное преимущество формата PDF?",
          en: "What is the main advantage of the PDF format?",
        },
        options: [
          {
            uz: "Hamma qurilmalarda ko'rinishi va maketi bir xil saqlanadi",
            kk: "Barlıq qurılmalarda kórinisi hám maketi birdey saqlanadı",
            ru: "Одинаковое отображение и вёрстка на всех устройствах",
            en: "Preserves identical layout and formatting across all devices",
          },
          {
            uz: "Faqat rasmlar uchun ishlatiladi",
            kk: "Tek súwretler ushın qollanıladı",
            ru: "Используется только для фотографий",
            en: "Used only for photos",
          },
          {
            uz: "Internet bo'lmasa ochilmaydi",
            kk: "Internet bolmasa ashılmaydı",
            ru: "Не открывается без интернета",
            en: "Cannot open offline",
          },
          {
            uz: "Faqat telefonda ishlaydi",
            kk: "Tek telefonda isleydi",
            ru: "Работает только на телефоне",
            en: "Works only on mobile phones",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cl4",
        prompt: {
          uz: "Google Drive yoki OneDrive nima?",
          kk: "Google Drive yamasa OneDrive ne?",
          ru: "Что такое Google Drive или OneDrive?",
          en: "What are Google Drive and OneDrive?",
        },
        options: [
          { uz: "Bulutli fayl saqlash va hamkorlik xizmati", kk: "Bultlı fayl saqlaw hám birge islesiw xızmeti", ru: "Облачное хранилище файлов и совместной работы", en: "Cloud file storage and collaboration services" },
          { uz: "Antivirus dasturi", kk: "Antivirus baǵdarlaması", ru: "Антивирусная программа", en: "Antivirus software" },
          { uz: "Operatsion tizim", kk: "Operaciyalıq sistema", ru: "Операционная система", en: "Operating system" },
          { uz: "Video o'yin platformasi", kk: "Video oyın platforması", ru: "Игровая платформа", en: "Gaming platform" },
        ],
        correctIndex: 0,
      },
      {
        id: "cl5",
        prompt: {
          uz: "Elektron pochtada CC (Копия) maydoni nima uchun kerak?",
          kk: "Elektron pochtada CC (Kóshirme) maydanı ne ushın kerek?",
          ru: "Для чего нужно поле CC (Копия) в электронной почте?",
          en: "What is the CC field in an email used for?",
        },
        options: [
          {
            uz: "Xat nusxasini qo'shimcha oluvchilarga ko'rinadigan qilib yuborish",
            kk: "Xat kóshirmesin qosımsha alıwshılarǵa kórinetuǵın etip jiberiw",
            ru: "Отправить копию письма дополнительным получателям открыто",
            en: "Sending a visible copy of the email to additional recipients",
          },
          {
            uz: "Xatni o'chirish",
            kk: "Xattı óshiriw",
            ru: "Удалить письмо",
            en: "Deleting the email",
          },
          {
            uz: "Fayl hajmini kattalashtirish",
            kk: "Fayl kólemin úlkeytiw",
            ru: "Увеличить размер файла",
            en: "Increasing file size",
          },
          {
            uz: "Pochta parolini o'zgartirish",
            kk: "Pochta parolin ózgertiw",
            ru: "Сменить пароль почты",
            en: "Changing email password",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cl6",
        prompt: {
          uz: "Phishing (fishing) hujumi nima?",
          kk: "Phishing (fishing) hújimi ne?",
          ru: "Что такое фишинг (phishing)?",
          en: "What is a phishing attack?",
        },
        options: [
          {
            uz: "Soxta xat yoki sayt orqali parol va karta ma'lumotlarini o'g'irlashga urinish",
            kk: "Jalǵan xat yamasa sayt arqalı parol hám karta maǵlıwmatların urlawǵa urınıw",
            ru: "Попытка украсть пароли или данные карт через поддельные письма/сайты",
            en: "Attempting to steal passwords or card details via fake emails or sites",
          },
          {
            uz: "Kompyuterni tezlashtirish dasturi",
            kk: "Kompyuterdi tezlestiriw baǵdarlaması",
            ru: "Программа ускорения ПК",
            en: "A PC speedup tool",
          },
          {
            uz: "Internet tezligini o'lchash",
            kk: "Internet tezligin ólshew",
            ru: "Измерение скорости интернета",
            en: "Measuring internet speed",
          },
          {
            uz: "Fayllarni arxivlash",
            kk: "Fayllardı arxivlew",
            ru: "Архивация файлов",
            en: "Archiving files",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cl7",
        prompt: {
          uz: "Sahifa yoki hujjat ichidan so'z qidirish uchun qaysi tugma bosiladi?",
          kk: "Bet yamasa hújjet ishinen sóz izlew ushın qaysı klavish basıladı?",
          ru: "Какое сочетание клавиш открывает поиск по странице или документу?",
          en: "Which shortcut opens Find on a page or document?",
        },
        options: [
          { uz: "Ctrl+F", kk: "Ctrl+F", ru: "Ctrl+F", en: "Ctrl+F" },
          { uz: "Ctrl+B", kk: "Ctrl+B", ru: "Ctrl+B", en: "Ctrl+B" },
          { uz: "Ctrl+U", kk: "Ctrl+U", ru: "Ctrl+U", en: "Ctrl+U" },
          { uz: "Ctrl+K", kk: "Ctrl+K", ru: "Ctrl+K", en: "Ctrl+K" },
        ],
        correctIndex: 0,
      },
      {
        id: "cl8",
        prompt: {
          uz: "ZIP fayl nima uchun ishlatiladi?",
          kk: "ZIP fayl ne ushın qollanıladı?",
          ru: "Для чего используется ZIP-файл?",
          en: "What is a ZIP file used for?",
        },
        options: [
          {
            uz: "Bir nechta faylni bitta siqilgan arxivga jamlash",
            kk: "Bir neshe fayldı bir qısılǵan arxivke jıynaw",
            ru: "Объединение и сжатие нескольких файлов в один архив",
            en: "Compressing and bundling multiple files into one archive",
          },
          {
            uz: "Musiqa tinglash",
            kk: "Muzıka tıńlaw",
            ru: "Прослушивание музыки",
            en: "Playing music",
          },
          {
            uz: "Jadval formulasi yozish",
            kk: "Keste formulasın jazıw",
            ru: "Написание формул",
            en: "Writing spreadsheet formulas",
          },
          {
            uz: "Wi-Fi ulash",
            kk: "Wi-Fi jalǵaw",
            ru: "Подключение Wi-Fi",
            en: "Connecting to Wi-Fi",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cl9",
        prompt: {
          uz: "Ikki bosqichli tasdiqlash (2FA) nima beradi?",
          kk: "Eki basqıshlı tastıyıqlaw (2FA) ne beredi?",
          ru: "Что даёт двухфакторная аутентификация (2FA)?",
          en: "What does Two-Factor Authentication (2FA) provide?",
        },
        options: [
          {
            uz: "Paroldan tashqari qo'shimcha kod orqali akkaunt xavfsizligini kuchaytiradi",
            kk: "Parolden tısqarı qosımsha kod arqalı akkaunt qáwipsizligin kúsheytedi",
            ru: "Усиливает защиту аккаунта дополнительным кодом помимо пароля",
            en: "Adds an extra verification code beyond your password to protect your account",
          },
          {
            uz: "Internetni bepul qiladi",
            kk: "Internetti biypul etedi",
            ru: "Делает интернет бесплатным",
            en: "Makes internet free",
          },
          {
            uz: "Ekranni yorug'lashtiradi",
            kk: "Ekrandı jaqtılandıradı",
            ru: "Увеличивает яркость экрана",
            en: "Brightens the screen",
          },
          {
            uz: "Xotirani 2 barobar oshiradi",
            kk: "Yadtı 2 ese asıradı",
            ru: "Удваивает память ПК",
            en: "Doubles computer memory",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cl10",
        prompt: {
          uz: "Brauzerda yopilgan oxirgi oynani (tab) qayta ochish tugmasi qaysi?",
          kk: "Brauzerde jabılǵan aqırǵı aynanı (tab) qayta ashıw klavishi qaysı?",
          ru: "Какое сочетание клавиш открывает последнюю закрытую вкладку в браузере?",
          en: "Which shortcut reopens the last closed browser tab?",
        },
        options: [
          { uz: "Ctrl+Shift+T", kk: "Ctrl+Shift+T", ru: "Ctrl+Shift+T", en: "Ctrl+Shift+T" },
          { uz: "Ctrl+Shift+Q", kk: "Ctrl+Shift+Q", ru: "Ctrl+Shift+Q", en: "Ctrl+Shift+Q" },
          { uz: "Alt+Tab", kk: "Alt+Tab", ru: "Alt+Tab", en: "Alt+Tab" },
          { uz: "Ctrl+H", kk: "Ctrl+H", ru: "Ctrl+H", en: "Ctrl+H" },
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    key: "canva",
    name: {
      uz: "Canva",
      kk: "Canva",
      ru: "Canva",
      en: "Canva",
    },
    description: {
      uz: "Grafik dizayn, ijtimoiy tarmoqlar o'lchamlari, qatlamlar va eksport bo'yicha 10 ta savol.",
      kk: "Grafikalıq dizayn, sociallıq tarmaqlar ólshemleri, qatlamlar hám eksport boyınsha 10 soraw.",
      ru: "10 вопросов по графическому дизайну, форматам соцсетей, слоям и экспорту.",
      en: "10 questions on graphic design, social formats, layers, and exporting.",
    },
    synonyms: ["canva", "grafik dizayn", "graphic design", "dizayn"],
    questions: [
      {
        id: "cv1",
        prompt: {
          uz: "Instagram Stories va Reels uchun standart o'lcham nisbati qaysi?",
          kk: "Instagram Stories hám Reels ushın standart ólshem qatnası qaysı?",
          ru: "Какое стандартное соотношение сторон для Instagram Stories и Reels?",
          en: "What is the standard aspect ratio for Instagram Stories and Reels?",
        },
        options: [
          { uz: "9:16 (1080×1920)", kk: "9:16 (1080×1920)", ru: "9:16 (1080×1920)", en: "9:16 (1080×1920)" },
          { uz: "16:9 (1920×1080)", kk: "16:9 (1920×1080)", ru: "16:9 (1920×1080)", en: "16:9 (1920×1080)" },
          { uz: "1:1 (500×500)", kk: "1:1 (500×500)", ru: "1:1 (500×500)", en: "1:1 (500×500)" },
          { uz: "4:3 (800×600)", kk: "4:3 (800×600)", ru: "4:3 (800×600)", en: "4:3 (800×600)" },
        ],
        correctIndex: 0,
      },
      {
        id: "cv2",
        prompt: {
          uz: "Shaffof fon (transparent background) bilan rasm saqlash uchun qaysi format tanlanadi?",
          kk: "Móldir fon (transparent background) menen súwret saqlaw ushın qaysı format tańlanadı?",
          ru: "Какой формат нужен для сохранения изображения с прозрачным фоном?",
          en: "Which format supports saving with a transparent background?",
        },
        options: [
          { uz: "PNG", kk: "PNG", ru: "PNG", en: "PNG" },
          { uz: "JPG", kk: "JPG", ru: "JPG", en: "JPG" },
          { uz: "MP4", kk: "MP4", ru: "MP4", en: "MP4" },
          { uz: "TXT", kk: "TXT", ru: "TXT", en: "TXT" },
        ],
        correctIndex: 0,
      },
      {
        id: "cv3",
        prompt: {
          uz: "Canva'da Brand Kit (Brend to'plami) nima uchun ishlatiladi?",
          kk: "Canva'da Brand Kit (Brend toplamı) ne ushın qollanıladı?",
          ru: "Для чего используется Brand Kit (Фирменный стиль) в Canva?",
          en: "What is Brand Kit used for in Canva?",
        },
        options: [
          {
            uz: "Kompaniya logotipi, ranglari va shriftlarini bitta joyda saqlash",
            kk: "Kompaniya logotipi, reńleri hám shriftlerin bir jerde saqlaw",
            ru: "Хранение логотипов, цветов и шрифтов бренда в одном месте",
            en: "Storing brand logos, colors, and fonts in one place",
          },
          {
            uz: "Video ovozini yozish",
            kk: "Video dawısın jazıw",
            ru: "Запись голоса",
            en: "Recording voiceovers",
          },
          {
            uz: "Excel jadval hisoblash",
            kk: "Excel keste esaplaw",
            ru: "Расчёт таблиц Excel",
            en: "Calculating Excel sheets",
          },
          {
            uz: "Sayt domenini sotib olish",
            kk: "Sayt domenin satıp alıw",
            ru: "Покупка домена",
            en: "Buying a domain",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cv4",
        prompt: {
          uz: "Bosmaxonaga (print) yuboriladigan flayer yoki vizitka uchun qaysi eksport turi eng mos?",
          kk: "Baspaǵa (print) jiberiletuǵın flayer yamasa vizitka ushın qaysı eksport túri eń qolaylı?",
          ru: "Какой формат экспорта лучше всего подходит для печати в типографии?",
          en: "Which export option is best for professional printing?",
        },
        options: [
          { uz: "PDF Print (CMYK)", kk: "PDF Print (CMYK)", ru: "PDF для печати (CMYK)", en: "PDF Print (CMYK)" },
          { uz: "GIF", kk: "GIF", ru: "GIF", en: "GIF" },
          { uz: "MP3", kk: "MP3", ru: "MP3", en: "MP3" },
          { uz: "Low-res JPG", kk: "Low-res JPG", ru: "Сжатый JPG", en: "Low-res JPG" },
        ],
        correctIndex: 0,
      },
      {
        id: "cv5",
        prompt: {
          uz: "Dizaynda elementlarni birga siljitish uchun qaysi amal bajariladi?",
          kk: "Dizaynda elementlerdi birge jıljıtıw ushın qaysı ámel orınlanadı?",
          ru: "Какое действие позволяет перемещать несколько элементов вместе?",
          en: "Which action lets you move multiple elements together as one?",
        },
        options: [
          { uz: "Group (Guruhlash / Ctrl+G)", kk: "Group (Toparlaw / Ctrl+G)", ru: "Группировать (Ctrl+G)", en: "Group (Ctrl+G)" },
          { uz: "Crop", kk: "Crop", ru: "Обрезать", en: "Crop" },
          { uz: "Blur", kk: "Blur", ru: "Размытие", en: "Blur" },
          { uz: "Flip", kk: "Flip", ru: "Отразить", en: "Flip" },
        ],
        correctIndex: 0,
      },
      {
        id: "cv6",
        prompt: {
          uz: "Matn o'qilishi oson bo'lishi uchun fon va matn o'rtasida nima muhim?",
          kk: "Tekst oqılıwı ańsat bolıwı ushın fon hám tekst ortasında ne áhmiyetli?",
          ru: "Что важнее всего между фоном и текстом для хорошей читаемости?",
          en: "What is most important between background and text for readability?",
        },
        options: [
          { uz: "Yetarli kontrast", kk: "Jeterli kontrast", ru: "Достаточный контраст", en: "Sufficient contrast" },
          { uz: "5 xil shrift ishlatish", kk: "5 túrli shrift qollanıw", ru: "Использовать 5 разных шрифтов", en: "Using 5 different fonts" },
          { uz: "Matnni 50% shaffof qilish", kk: "Tekstti 50% móldir etiw", ru: "Сделать текст полупрозрачным", en: "Making text 50% transparent" },
          { uz: "Soya va ramkani maksimal qilish", kk: "Kóleńke hám ramkanı maksimal etiw", ru: "Максимальная тень и обводка", en: "Max shadow and border" },
        ],
        correctIndex: 0,
      },
      {
        id: "cv7",
        prompt: {
          uz: "Bitta dizaynda odatda nechta asosiy shrift juftligidan oshmaslik tavsiya etiladi?",
          kk: "Bir dizaynda ádette neshe tiykarǵı shrift juplıǵınan asırmaw usınıs etiledi?",
          ru: "Сколько основных шрифтов рекомендуется использовать в одном дизайне?",
          en: "How many primary fonts are generally recommended in a single design?",
        },
        options: [
          { uz: "1–2 ta", kk: "1–2 dana", ru: "1–2 шрифта", en: "1–2 fonts" },
          { uz: "5–6 ta", kk: "5–6 dana", ru: "5–6 шрифтов", en: "5–6 fonts" },
          { uz: "7–8 ta", kk: "7–8 dana", ru: "7–8 шрифтов", en: "7–8 fonts" },
          { uz: "10 ta", kk: "10 dana", ru: "10 шрифтов", en: "10 fonts" },
        ],
        correctIndex: 0,
      },
      {
        id: "cv8",
        prompt: {
          uz: "Canva'da Position → Layers (Qatlamlar) nima uchun kerak?",
          kk: "Canva'da Position → Layers (Qatlamlar) ne ushın kerek?",
          ru: "Зачем нужна вкладка Position → Layers (Слои) в Canva?",
          en: "What is Position → Layers used for in Canva?",
        },
        options: [
          {
            uz: "Qaysi element oldinda va qaysi biri orqada turishini boshqarish",
            kk: "Qaysı element aldında hám qaysı biri artında turıwın basqarıw",
            ru: "Управление порядком элементов (спереди / сзади)",
            en: "Controlling which elements appear in front or behind others",
          },
          {
            uz: "Musiqa qo'shish",
            kk: "Muzıka qosıw",
            ru: "Добавление музыки",
            en: "Adding music",
          },
          {
            uz: "Fayl nomini o'zgartirish",
            kk: "Fayl atın ózgertiw",
            ru: "Переименование файла",
            en: "Renaming a file",
          },
          {
            uz: "Akkauntdan chiqish",
            kk: "Akkaunttan shıǵıw",
            ru: "Выход из аккаунта",
            en: "Logging out",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cv9",
        prompt: {
          uz: "Frame (Ramka) elementi Canva'da qanday ishlaydi?",
          kk: "Frame (Ramka) elementi Canva'da qalay isleydi?",
          ru: "Как работает элемент Frame (Рамка) в Canva?",
          en: "How does a Frame element work in Canva?",
        },
        options: [
          {
            uz: "Rasmni ichiga tashlaganda uni avtomatik shaklga (doira, telefon va h.k.) kesib moslaydi",
            kk: "Súwretti ishine taslaǵanda onı avtomat túrde pishinge (sheńber, telefon hám t.b.) kesip sáykeslestiredi",
            ru: "Автоматически обрезает перетащенное фото по форме рамки (круг, экран и т.д.)",
            en: "Automatically crops a dropped photo into the frame's shape (circle, phone, etc.)",
          },
          {
            uz: "Faqat matn yozish uchun",
            kk: "Tek tekst jazıw ushın",
            ru: "Только для ввода текста",
            en: "Only for typing text",
          },
          {
            uz: "Sahifani o'chiradi",
            kk: "Betti óshiredi",
            ru: "Удаляет страницу",
            en: "Deletes the page",
          },
          {
            uz: "Faqat video yuklaydi",
            kk: "Tek video júkleydi",
            ru: "Загружает только видео",
            en: "Uploads video only",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "cv10",
        prompt: {
          uz: "Tasodifan siljitib yubormaslik uchun fon elementini nima qilish kerak?",
          kk: "Tosattan jıljıtıp jibermeslik ushın fon elementin ne qılıw kerek?",
          ru: "Что сделать с фоновым элементом, чтобы случайно его не сдвинуть?",
          en: "How do you prevent accidentally moving a background element?",
        },
        options: [
          { uz: "Lock (Qulflash)", kk: "Lock (Qulplaw)", ru: "Заблокировать (Lock)", en: "Lock it" },
          { uz: "Duplicate", kk: "Duplicate", ru: "Дублировать", en: "Duplicate it" },
          { uz: "Animate", kk: "Animate", ru: "Анимировать", en: "Animate it" },
          { uz: "Delete", kk: "Delete", ru: "Удалить", en: "Delete it" },
        ],
        correctIndex: 0,
      },
    ],
  },
  {
    key: "target-ads",
    name: {
      uz: "Target reklama",
      kk: "Target reklama",
      ru: "Таргетированная реклама",
      en: "Targeted Ads",
    },
    description: {
      uz: "Meta Ads, CTR/CPA ko'rsatkichlari, auditoriya va A/B test bo'yicha 10 ta savol.",
      kk: "Meta Ads, CTR/CPA kórsetkishleri, auditoriya hám A/B test boyınsha 10 soraw.",
      ru: "10 вопросов по Meta Ads, метрикам CTR/CPA, аудиториям и A/B тестам.",
      en: "10 questions on Meta Ads, CTR/CPA metrics, audiences, and A/B testing.",
    },
    synonyms: ["target", "target reklama", "targeting", "meta ads", "facebook ads", "reklama"],
    questions: [
      {
        id: "tg1",
        prompt: {
          uz: "CTR (Click-Through Rate) nimani anglatadi?",
          kk: "CTR (Click-Through Rate) neni ańlatadı?",
          ru: "Что означает показатель CTR (Click-Through Rate)?",
          en: "What does CTR (Click-Through Rate) measure?",
        },
        options: [
          {
            uz: "Reklamani ko'rganlardan necha foizi bosganini",
            kk: "Reklamanı kórgenlerden neshe procenti basqanın",
            ru: "Процент пользователей, кликнувших по рекламе от числа показов",
            en: "Percentage of viewers who clicked the ad out of total impressions",
          },
          {
            uz: "Jami reklama byudjetini",
            kk: "Jámi reklama byudjetin",
            ru: "Общий рекламный бюджет",
            en: "Total ad budget",
          },
          {
            uz: "Obunachilar sonini",
            kk: "Jazılıwshılar sanın",
            ru: "Количество подписчиков",
            en: "Number of followers",
          },
          {
            uz: "Sayt yuklanish tezligini",
            kk: "Sayt júkleniw tezligin",
            ru: "Скорость загрузки сайта",
            en: "Website loading speed",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "tg2",
        prompt: {
          uz: "Retargeting (qayta nishonlash) nima?",
          kk: "Retargeting (qayta nıshanalaw) ne?",
          ru: "Что такое ретаргетинг (Retargeting)?",
          en: "What is retargeting?",
        },
        options: [
          {
            uz: "Avval sayt yoki sahifaga kirgan foydalanuvchilarga qayta reklama ko'rsatish",
            kk: "Burın sayt yamasa betke kirgen paydalanıwshılarǵa qayta reklama kórsetiw",
            ru: "Повторный показ рекламы людям, которые уже взаимодействовали с сайтом или страницей",
            en: "Showing ads again to people who already visited your site or engaged with your page",
          },
          {
            uz: "Reklamani o'chirib tashlash",
            kk: "Reklamanı óshirip taslaw",
            ru: "Отключение рекламы",
            en: "Turning off ads",
          },
          {
            uz: "Faqat televizorda reklama berish",
            kk: "Tek televizorda reklama beriw",
            ru: "Реклама только на ТВ",
            en: "Running TV-only ads",
          },
          {
            uz: "Logotip rangini o'zgartirish",
            kk: "Logotip reńin ózgertiw",
            ru: "Смена цвета логотипа",
            en: "Changing logo color",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "tg3",
        prompt: {
          uz: "A/B test nima uchun o'tkaziladi?",
          kk: "A/B test ne ushın ótkeriledi?",
          ru: "Зачем проводят A/B тестирование в рекламе?",
          en: "Why do advertisers run A/B tests?",
        },
        options: [
          {
            uz: "Ikki xil kreativ yoki auditoriyani solishtirib, samaralirog'ini aniqlash",
            kk: "Eki túrli kreativ yamasa auditoriyanı salıstırıp, nátiyjeliregin anıqlaw",
            ru: "Сравнить два варианта креатива или аудитории и выбрать более эффективный",
            en: "Compare two creatives or audiences to find which performs better",
          },
          {
            uz: "Byudjetni 2 barobar kamaytirish",
            kk: "Byudjetti 2 ese kemeytiw",
            ru: "Уменьшить бюджет вдвое",
            en: "Cut budget in half",
          },
          {
            uz: "Akkauntni bloklash",
            kk: "Akkaunttı bloklaw",
            ru: "Заблокировать аккаунт",
            en: "Block an account",
          },
          {
            uz: "Izohlarni o'chirish",
            kk: "Pikirlerdi óshiriw",
            ru: "Удалить комментарии",
            en: "Delete comments",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "tg4",
        prompt: {
          uz: "CPL (Cost Per Lead) nimani bildiradi?",
          kk: "CPL (Cost Per Lead) neni bildiredi?",
          ru: "Что означает CPL (Cost Per Lead)?",
          en: "What does CPL (Cost Per Lead) mean?",
        },
        options: [
          { uz: "Bitta potensial mijoz (ariza/lid) narxi", kk: "Bir potencial klient (arza/lid) bahası", ru: "Стоимость одного лида (заявки)", en: "Cost to acquire one lead" },
          { uz: "1000 ta ko'rish narxi", kk: "1000 kóriw bahası", ru: "Цена за 1000 показов", en: "Cost per 1000 impressions" },
          { uz: "Oylik maosh", kk: "Aylıq miynet haqı", ru: "Месячная зарплата", en: "Monthly salary" },
          { uz: "Sayt tezligi", kk: "Sayt tezligi", ru: "Скорость сайта", en: "Site speed" },
        ],
        correctIndex: 0,
      },
      {
        id: "tg5",
        prompt: {
          uz: "Lookalike (O'xshash) auditoriya qanday yaratiladi?",
          kk: "Lookalike (Uqsas) auditoriya qalay jaratıladı?",
          ru: "Как создаётся Lookalike (похожая) аудитория?",
          en: "How is a Lookalike audience created?",
        },
        options: [
          {
            uz: "Mavjud mijozlar bazasiga xulq-atvori o'xshash yangi foydalanuvchilarni algoritm orqali topish",
            kk: "Bar klientler bazasına minez-qulqı uqsas jańa paydalanıwshılardı algoritm arqalı tabıw",
            ru: "Алгоритм находит новых людей, похожих по поведению на текущих клиентов",
            en: "The algorithm finds new users with behavior similar to your existing customers",
          },
          {
            uz: "Barcha odamlarni qo'lda kiritish",
            kk: "Barlıq adamlardı qoldan kirgiziw",
            ru: "Вручную добавлять каждого человека",
            en: "Manually adding everyone",
          },
          {
            uz: "Faqat do'stlarga yuborish",
            kk: "Tek doslarǵa jiberiw",
            ru: "Отправлять только друзьям",
            en: "Sending only to friends",
          },
          {
            uz: "Tasodifiy telefon raqamlar terish",
            kk: "Tosattan telefon nomerler teriw",
            ru: "Случайный набор номеров",
            en: "Dialing random numbers",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "tg6",
        prompt: {
          uz: "CPM nimani anglatadi?",
          kk: "CPM neni ańlatadı?",
          ru: "Что означает CPM?",
          en: "What does CPM stand for?",
        },
        options: [
          { uz: "1000 ta ko'rsatish (impression) narxi", kk: "1000 kórsetiw (impression) bahası", ru: "Цена за 1000 показов", en: "Cost per 1,000 impressions" },
          { uz: "Bitta sotuv narxi", kk: "Bir satıw bahası", ru: "Цена за одну продажу", en: "Cost per sale" },
          { uz: "Kunlik xabarlar soni", kk: "Kúnlik xabarlar sanı", ru: "Количество сообщений в день", en: "Daily messages" },
          { uz: "Video davomiyligi", kk: "Video dawamlılıǵı", ru: "Длительность видео", en: "Video length" },
        ],
        correctIndex: 0,
      },
      {
        id: "tg7",
        prompt: {
          uz: "Meta Pixel saytga nima uchun o'rnatiladi?",
          kk: "Meta Pixel saytqa ne ushın ornatıladı?",
          ru: "Зачем устанавливать Meta Pixel на сайт?",
          en: "Why is Meta Pixel installed on a website?",
        },
        options: [
          {
            uz: "Saytdagi harakatlarni (ariza, xarid) kuzatish va reklamani optimallashtirish",
            kk: "Sayttaǵı háreketlerdi (arza, satıp alıw) baqlaw hám reklamanı optimallastırıw",
            ru: "Отслеживать действия на сайте (заявки, покупки) и оптимизировать рекламу",
            en: "Track site actions (leads, purchases) and optimize ad delivery",
          },
          {
            uz: "Sayt dizaynini chiroyli qilish",
            kk: "Sayt dizaynın shıraylı etiw",
            ru: "Украшать дизайн сайта",
            en: "Decorate website design",
          },
          {
            uz: "Rasm hajmini kichraytirish",
            kk: "Súwret kólemin kishireytiw",
            ru: "Сжимать изображения",
            en: "Compress images",
          },
          {
            uz: "Server tezligini oshirish",
            kk: "Server tezligin asırıw",
            ru: "Ускорять сервер",
            en: "Speed up server",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "tg8",
        prompt: {
          uz: "CTA (Call to Action) nima?",
          kk: "CTA (Call to Action) ne?",
          ru: "Что такое CTA (Call to Action)?",
          en: "What is a CTA (Call to Action)?",
        },
        options: [
          { uz: "Foydalanuvchini aniq harakatga undash («Ariza qoldiring», «Batafsil»)", kk: "Paydalanıwshını anıq háreketke shaqırıw («Arza qaldırıń», «Tolıq»)", ru: "Призыв к действию («Оставить заявку», «Подробнее»)", en: "A prompt urging an action ('Apply now', 'Learn more')" },
          { uz: "Reklama to'lov kartasi", kk: "Reklama tólem kartası", ru: "Карта для оплаты рекламы", en: "Ad billing card" },
          { uz: "Video formati", kk: "Video formatı", ru: "Формат видео", en: "Video format" },
          { uz: "Soliq turi", kk: "Salıq túri", ru: "Вид налога", en: "Tax type" },
        ],
        correctIndex: 0,
      },
      {
        id: "tg9",
        prompt: {
          uz: "Reklamada Frequency (chastota) juda yuqori (masalan 8–10) bo'lsa nima bo'lishi mumkin?",
          kk: "Reklamada Frequency (jiyilik) júdá joqarı (mısalı 8–10) bolsa ne bolıwı múmkin?",
          ru: "Что может произойти при слишком высокой частоте показа рекламы (например 8–10)?",
          en: "What happens if ad Frequency gets too high (e.g. 8–10)?",
        },
        options: [
          {
            uz: "Auditoriya reklamadan charchaydi (ad fatigue) va natija pasayadi",
            kk: "Auditoriya reklamadan sharshaydı (ad fatigue) hám nátiyje tómenleydi",
            ru: "Выгорание аудитории (усталость от рекламы) и падение эффективности",
            en: "Ad fatigue sets in and performance drops",
          },
          {
            uz: "Reklama bepul bo'lib qoladi",
            kk: "Reklama biypul bolıp qaladı",
            ru: "Реклама становится бесплатной",
            en: "Ads become free",
          },
          {
            uz: "Har doim sotuv 10 barobar oshadi",
            kk: "Hár dayım satıw 10 ese asadı",
            ru: "Продажи всегда растут в 10 раз",
            en: "Sales always grow 10x",
          },
          {
            uz: "Hech qanday ta'siri yo'q",
            kk: "Hesh qanday tásiri joq",
            ru: "Никакого влияния нет",
            en: "No impact at all",
          },
        ],
        correctIndex: 0,
      },
      {
        id: "tg10",
        prompt: {
          uz: "ROAS (Return on Ad Spend) qanday hisoblanadi?",
          kk: "ROAS (Return on Ad Spend) qalay esaplanadı?",
          ru: "Как рассчитывается ROAS (окупаемость рекламных расходов)?",
          en: "How is ROAS (Return on Ad Spend) calculated?",
        },
        options: [
          { uz: "Reklamadan tushgan daromad / Reklama xarajati", kk: "Reklamadan túsken tabıs / Reklama shıǵını", ru: "Доход от рекламы / Расход на рекламу", en: "Revenue from ads / Ad spend" },
          { uz: "Obunachilar / Layklar", kk: "Jazılıwshılar / Layklar", ru: "Подписчики / Лайки", en: "Followers / Likes" },
          { uz: "Kliklar / Kunlar", kk: "Klikler / Kúnler", ru: "Клики / Дни", en: "Clicks / Days" },
          { uz: "Izohlar × 100", kk: "Pikirler × 100", ru: "Комментарии × 100", en: "Comments × 100" },
        ],
        correctIndex: 0,
      },
    ],
  },
];

export const SKILL_TEST_BY_KEY = new Map(
  SKILL_TEST_CATALOG.map((item) => [item.key, item]),
);

/** CV yoki vakansiyadagi ko'nikma nomini test kalitiga bog'laydi (masalan: "MS Excel" -> "excel"). */
export function matchSkillToTestKey(rawSkill: string): string | null {
  const norm = rawSkill.trim().toLowerCase();
  if (!norm) return null;
  for (const def of SKILL_TEST_CATALOG) {
    if (def.key === norm) return def.key;
    for (const syn of def.synonyms) {
      if (norm === syn || norm.includes(syn) || syn.includes(norm)) {
        return def.key;
      }
    }
  }
  return null;
}
