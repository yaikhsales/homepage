/* Practice 1: a student builds an app for a coffee shop with AI, on our own page that works in a similar way to Claude Code
 * (Gamini, 2026-12-31: free for the student, before anyone pays for a plan). Four towers: the customer, the chat with AI, the app and its code.
 * Texts are [English, Khmer], written by the "Claude Certification class" session (version 3); `right` counts from 0.
 * The answers are prepared, except in the step "own" and for typed answers in the step "qa": app/api/exam-students/practice. */
import type { Pair } from "@/lib/exam-training";

export type Question = { q: Pair; a: Pair[]; right: number; after?: Pair };
export type Who = "sokha" | "you" | "ai";
export type Kind = "short" | "toomuch" | "guess" | "mistake" | "fixed" | "khqr";
export type Change = { text: Pair; accept: boolean };
export type Step = {
  id: string; part: number; title: Pair; skill?: string; live?: boolean; about?: Pair; task?: Pair; message?: Pair; text?: Pair | Pair[]; after?: Pair;
  q?: Pair; a?: Pair[]; right?: number; cards?: { text: Pair; who: Who }[]; who?: Partial<Record<Who, Pair>>;
  prompts?: Question | { text: Pair; app: Kind; result: Pair; good?: boolean }[]; prompt?: Pair; own?: Pair; again?: Pair; questions?: Question[];
  summary?: { q: Pair; text: Pair; yes: Pair; no: Pair }; app?: Kind; total?: Question; fix?: Question; test?: Pair; expect?: Pair;
  changesTask?: Pair; changes?: Change[] | { q: Pair; list: Change[]; after: Pair }; extra?: Question; error?: Question;
  pick?: { q: Pair; a: Pair[]; right: number[]; after?: Pair }; order?: { q: Pair; screen: string; steps: Pair[] };
  roles?: { q: Pair; names: Record<string, Pair>; list: { text: Pair; who: string[] }[] }; check?: { q: Pair; list: Pair[] };
};
export type Practice = {
  title: Pair; about: Pair; honest: Pair; time: Pair; notReal: Pair; screen: Pair[]; menu: Pair[];
  start: { from: Pair; text: Pair }; who: Record<Who, Pair>; parts: Record<number, Pair>; steps: Step[]; end: Pair[]; words: Record<string, Pair>;
};

export const COFFEE: Practice = {
  title: ["Practice: an app for a coffee shop", "ការអនុវត្ត៖ កម្មវិធីសម្រាប់ហាងកាហ្វេ"],
  about: ["You will build an app with AI. You do not need to write code.", "អ្នកនឹងបង្កើតកម្មវិធីជាមួយ AI។ អ្នកមិនចាំបាច់សរសេរកូដទេ។"],
  honest: ["This is a Texlink practice page. It is not Claude. It works in a similar way to Claude Code, and it is free.", "នេះជាទំព័រអនុវត្តរបស់ Texlink។ វាមិនមែនជា Claude ទេ។ វាធ្វើការស្រដៀងនឹង Claude Code ហើយវាឥតគិតថ្លៃ។"],
  screen: [
    ["Session: one conversation about one job.", "Session៖ ការសន្ទនាមួយអំពីកិច្ចការមួយ។"],
    ["Folder: the place where the files of your app are kept.", "Folder៖ កន្លែងដែលរក្សាទុកឯកសារនៃកម្មវិធីរបស់អ្នក។"],
    ["Prompt box: the place where you tell AI what you want.", "Prompt box៖ កន្លែងដែលអ្នកប្រាប់ AI ពីអ្វីដែលអ្នកចង់បាន។"],
    ["Your app: the place where you see and try your app.", "កម្មវិធីរបស់អ្នក៖ កន្លែងដែលអ្នកមើល និងសាកល្បងកម្មវិធី។"],
    ["Code: what AI writes to make your app. You do not need to read it.", "កូដ៖ អ្វីដែល AI សរសេរដើម្បីបង្កើតកម្មវិធីរបស់អ្នក។ អ្នកមិនចាំបាច់អានវាទេ។"],
  ],
  menu: [
    ["Iced coffee: 4,000 riel", "កាហ្វេទឹកកក៖ ៤,០០០ រៀល"],
    ["Iced milk coffee: 5,000 riel", "កាហ្វេទឹកដោះគោទឹកកក៖ ៥,០០០ រៀល"],
    ["Green tea: 4,000 riel", "តែបៃតង៖ ៤,០០០ រៀល"],
    ["Passion soda: 5,000 riel", "សូដាផាសិន៖ ៥,០០០ រៀល"],
  ],
  start: {
    from: ["Message from Sokha", "សារពីសុខា"],
    text: ["Hello! I sell four drinks. Every evening I add up the money by hand, and it takes too long. I also want to know which drink sells best. I only have a phone. Can you help me?", "សួស្តី! ខ្ញុំលក់ភេសជ្ជៈបួនមុខ។ រៀងរាល់ល្ងាច ខ្ញុំបូកប្រាក់ដោយដៃ ហើយវាចំណាយពេលយូរពេក។ ខ្ញុំក៏ចង់ដឹងដែរថាភេសជ្ជៈណាលក់ដាច់ជាងគេ។ ខ្ញុំមានតែទូរសព្ទមួយប៉ុណ្ណោះ។ តើអ្នកអាចជួយខ្ញុំបានទេ?"],
  },
  who: { sokha: ["Sokha", "សុខា"], you: ["You", "អ្នក"], ai: ["AI and the app", "AI និងកម្មវិធី"] },
  steps: [
    {
      id: "plan",
      skill: "Delegation",
      title: ["Step 1: Plan who does what", "ជំហានទី ១៖ រៀបចំផែនការថានរណាធ្វើអ្វី"],
      cards: [
        { text: ["Decide the drinks and the prices.", "កំណត់ភេសជ្ជៈ និងតម្លៃ។"], who: "sokha" },
        { text: ["Write the code.", "សរសេរកូដ។"], who: "ai" },
        { text: ["Ask Sokha what the shop needs.", "សួរសុខាថាហាងត្រូវការអ្វី។"], who: "you" },
        { text: ["Press a drink when it is sold.", "ចុចលើភេសជ្ជៈពេលលក់បាន។"], who: "sokha" },
        { text: ["Add up the money.", "បូកប្រាក់។"], who: "ai" },
        { text: ["Check that the total is right.", "ពិនិត្យមើលថាចំនួនសរុបត្រឹមត្រូវឬទេ។"], who: "you" },
      ],
      part: 1,
    },
    {
      id: "full",
      skill: "Description",
      title: ["Step 2: The full prompt method", "ជំហានទី ២៖ វិធីសាស្ត្រ full prompt"],
      message: ["Yes, that is a good plan. Please make the app for me. Tell me when I can see it.", "ផែនការនេះល្អណាស់។ សូមជួយបង្កើតកម្មវិធីនេះឱ្យខ្ញុំ។ ពេលអាចមើលបាន សូមប្រាប់ខ្ញុំ។"],
      about: ["Full prompt method: you think first, then you tell AI everything in one prompt.", "វិធីសាស្ត្រ full prompt៖ អ្នកគិតជាមុន រួចប្រាប់ AI គ្រប់យ៉ាងក្នុង prompt តែមួយ។"],
      task: ["Read the four prompts. Try them and look at the results. Which one gives Sokha the right app?", "អាន prompt ទាំងបួន។ សាកល្បង ហើយមើលលទ្ធផល។ តើមួយណាផ្តល់កម្មវិធីត្រឹមត្រូវដល់សុខា?"],
      prompts: [
        {
          text: ["Make an app for a coffee shop.", "បង្កើតកម្មវិធីសម្រាប់ហាងកាហ្វេមួយ។"],
          app: "short",
          result: ["Too short. AI guessed other drinks and used dollars.", "ខ្លីពេក។ AI បានស្មានភេសជ្ជៈផ្សេងទៀត ហើយប្រើដុល្លារ។"],
        },
        {
          text: ["Make the best coffee shop app in the world, with sales, salaries, delivery, loans and games.", "បង្កើតកម្មវិធីហាងកាហ្វេល្អបំផុតលើលោក ដែលមានការលក់ ប្រាក់ខែ ការដឹកជញ្ជូន កម្ចី និងហ្គេម។"],
          app: "toomuch",
          result: ["Too much. The app is difficult to use, and Sokha's problem is not solved.", "ច្រើនពេក។ កម្មវិធីពិបាកប្រើ ហើយបញ្ហារបស់សុខាមិនត្រូវបានដោះស្រាយទេ។"],
        },
        {
          text: ["Make a simple one-page app for Sokha's coffee shop. The shop sells iced coffee for 4,000 riel, iced milk coffee for 5,000 riel, green tea for 4,000 riel and passion soda for 5,000 riel. One press on a drink adds one cup. Show the number of cups for each drink, the total money for today in riel, and the drink that sells best. Sokha uses a phone, so use big buttons and Khmer words.", "បង្កើតកម្មវិធីសាមញ្ញមួយទំព័រសម្រាប់ហាងកាហ្វេរបស់សុខា។ ហាងលក់កាហ្វេទឹកកកតម្លៃ ៤,០០០ រៀល កាហ្វេទឹកដោះគោទឹកកកតម្លៃ ៥,០០០ រៀល តែបៃតងតម្លៃ ៤,០០០ រៀល និងសូដាផាសិនតម្លៃ ៥,០០០ រៀល។ ចុចម្តងលើភេសជ្ជៈ បន្ថែមមួយកែវ។ បង្ហាញចំនួនកែវសម្រាប់ភេសជ្ជៈនីមួយៗ ប្រាក់សរុបសម្រាប់ថ្ងៃនេះជារៀល និងភេសជ្ជៈដែលលក់ដាច់ជាងគេ។ សុខាប្រើទូរស័ព្ទ ដូច្នេះសូមប្រើប៊ូតុងធំៗ និងពាក្យខ្មែរ។"],
          app: "mistake",
          good: true,
          result: ["Clear. It tells AI who uses the app, what the shop sells, what to show and which language to use.", "ច្បាស់លាស់។ វាប្រាប់ AI ថានរណាប្រើកម្មវិធី ហាងលក់អ្វី ត្រូវបង្ហាញអ្វី និងត្រូវប្រើភាសាណា។"],
        },
        {
          text: ["Make an app that Sokha likes. You know what to do.", "បង្កើតកម្មវិធីមួយដែលសុខាចូលចិត្ត។ អ្នកដឹងហើយថាត្រូវធ្វើអ្វី។"],
          app: "guess",
          result: ["AI does not know Sokha. The prompt does not say what Sokha needs.", "AI មិនស្គាល់សុខាទេ។ prompt មិនបានប្រាប់ថាសុខាត្រូវការអ្វីទេ។"],
        },
      ],
      part: 1,
    },
    {
      id: "qa",
      skill: "Description",
      title: ["Step 3: The Q&A method", "ជំហានទី ៣៖ វិធីសាស្ត្រ Q&A"],
      message: ["If you need to know more, please ask me questions.", "បើអ្នកត្រូវការដឹងបន្ថែម សូមសួរខ្ញុំ។"],
      about: ["Q&A method: you start with one simple sentence. AI asks you questions, and your answers make the prompt.", "វិធីសាស្ត្រ Q&A៖ អ្នកចាប់ផ្តើមដោយប្រយោគខ្លីមួយ។ AI សួរសំណួរ ហើយចម្លើយរបស់អ្នកបង្កើតជា prompt។"],
      task: ["You do not need to be good at writing prompts. Ask AI to ask you questions.", "អ្នកមិនចាំបាច់ពូកែសរសេរ prompt ទេ។ សុំឱ្យ AI សួរសំណួរអ្នក។"],
      prompt: ["I want to make an app for a small coffee shop. Before you build it, ask me one question at a time.", "ខ្ញុំចង់បង្កើតកម្មវិធីសម្រាប់ហាងកាហ្វេតូចមួយ។ មុនពេលអ្នកបង្កើតវា សូមសួរខ្ញុំម្តងមួយសំណួរ។"],
      own: ["You can type your own answer or choose one.", "អ្នកអាចវាយចម្លើយផ្ទាល់ខ្លួន ឬជ្រើសរើសមួយ។"],
      again: ["Read Sokha's message again. What did Sokha say?", "អានសាររបស់សុខាម្តងទៀត។ តើសុខាបាននិយាយអ្វី?"],
      questions: [
        {
          q: ["Who will use the app?", "តើនរណានឹងប្រើកម្មវិធីនេះ?"],
          a: [["Customers, on a website.", "អតិថិជន នៅលើគេហទំព័រ។"], ["Sokha, on a phone.", "សុខា នៅលើទូរសព្ទ។"], ["I am not sure.", "ខ្ញុំមិនប្រាកដទេ។"]],
          right: 1,
        },
        {
          q: ["What problem should the app solve first?", "តើកម្មវិធីគួរដោះស្រាយបញ្ហាអ្វីមុនគេ?"],
          a: [
            ["Adding up the money takes too long.", "ការបូកប្រាក់ចំណាយពេលយូរពេក។"],
            ["The shop needs more customers.", "ហាងត្រូវការអតិថិជនបន្ថែម។"],
            ["The shop needs a new logo.", "ហាងត្រូវការឡូហ្គោថ្មី។"],
          ],
          right: 0,
        },
        {
          q: ["What does the shop sell, and what are the prices?", "តើហាងលក់អ្វីខ្លះ ហើយតម្លៃប៉ុន្មាន?"],
          a: [
            ["You choose for me.", "អ្នកជ្រើសរើសឱ្យខ្ញុំចុះ។"],
            ["Iced coffee: 4,000 riel, Iced milk coffee: 5,000 riel, Green tea: 4,000 riel, Passion soda: 5,000 riel", "កាហ្វេទឹកកក៖ ៤,០០០ រៀល, កាហ្វេទឹកដោះគោទឹកកក៖ ៥,០០០ រៀល, តែបៃតង៖ ៤,០០០ រៀល, សូដាផាសិន៖ ៥,០០០ រៀល"],
            ["I am not sure.", "ខ្ញុំមិនប្រាកដទេ។"],
          ],
          right: 1,
        },
        {
          q: ["What should the screen show?", "តើអេក្រង់គួរបង្ហាញអ្វីខ្លះ?"],
          a: [
            ["Everything about the business.", "អ្វីៗទាំងអស់អំពីអាជីវកម្ម។"],
            ["Only pictures of the drinks.", "មានតែរូបភាពភេសជ្ជៈប៉ុណ្ណោះ។"],
            ["The cups of each drink, the total money and the drink that sells best.", "ចំនួនកែវនៃភេសជ្ជៈនីមួយៗ ប្រាក់សរុប និងភេសជ្ជៈដែលលក់ដាច់ជាងគេ។"],
          ],
          right: 2,
        },
        {
          q: ["Which language and which money should the app use?", "តើកម្មវិធីគួរប្រើភាសាណា និងរូបិយប័ណ្ណណា?"],
          a: [["Khmer and riel.", "ភាសាខ្មែរ និងប្រាក់រៀល។"], ["English and dollars.", "ភាសាអង់គ្លេស និងប្រាក់ដុល្លារ។"]],
          right: 0,
        },
      ],
      summary: {
        q: ["This is what I understood. Is it right?", "នេះជាអ្វីដែលខ្ញុំយល់។ តើត្រឹមត្រូវទេ?"],
        text: ["Make a simple one-page app for Sokha's coffee shop. The shop sells iced coffee for 4,000 riel, iced milk coffee for 5,000 riel, green tea for 4,000 riel and passion soda for 5,000 riel. One press on a drink adds one cup. Show the number of cups for each drink, the total money for today in riel, and the drink that sells best. Sokha uses a phone, so use big buttons and Khmer words.", "បង្កើតកម្មវិធីសាមញ្ញមួយទំព័រសម្រាប់ហាងកាហ្វេរបស់សុខា។ ហាងលក់កាហ្វេទឹកកកតម្លៃ ៤,០០០ រៀល កាហ្វេទឹកដោះគោទឹកកកតម្លៃ ៥,០០០ រៀល តែបៃតងតម្លៃ ៤,០០០ រៀល និងសូដាផាសិនតម្លៃ ៥,០០០ រៀល។ ចុចម្តងលើភេសជ្ជៈ បន្ថែមមួយកែវ។ បង្ហាញចំនួនកែវសម្រាប់ភេសជ្ជៈនីមួយៗ ប្រាក់សរុបសម្រាប់ថ្ងៃនេះជារៀល និងភេសជ្ជៈដែលលក់ដាច់ជាងគេ។ សុខាប្រើទូរស័ព្ទ ដូច្នេះសូមប្រើប៊ូតុងធំៗ និងពាក្យខ្មែរ។"],
        yes: ["Yes, build it.", "បាទ/ចាស បង្កើតវា។"],
        no: ["No, I want to change something.", "ទេ ខ្ញុំចង់ផ្លាស់ប្តូរអ្វីមួយ។"],
      },
      app: "mistake",
      after: ["Your answers made a full prompt. You did not have to write it alone.", "ចម្លើយរបស់អ្នកបានបង្កើតជា full prompt។ អ្នកមិនចាំបាច់សរសេរវាតែម្នាក់ឯងទេ។"],
      part: 1,
    },
    {
      id: "check",
      title: ["Step 4: Check the app", "ជំហានទី ៤៖ ពិនិត្យកម្មវិធី"],
      message: ["The app looks nice! I pressed the drinks I sold today. Is the total right?", "កម្មវិធីនេះមើលទៅស្អាតណាស់! ខ្ញុំបានចុចភេសជ្ជៈដែលខ្ញុំលក់បានថ្ងៃនេះ។ តើទឹកប្រាក់សរុបត្រឹមត្រូវទេ?"],
      task: ["Press these sales: 3 iced coffees, 2 iced milk coffees and 1 green tea. First, add up the money yourself.", "ចុចការលក់ទាំងនេះ៖ កាហ្វេទឹកកក ៣ កែវ កាហ្វេទឹកដោះគោទឹកកក ២ កែវ និងតែបៃតង ១ កែវ។ ជាដំបូង សូមបូកប្រាក់ដោយខ្លួនឯង។"],
      total: {
        q: ["What is the right total?", "តើចំនួនសរុបត្រឹមត្រូវគឺប៉ុន្មាន?"],
        a: [["24,000 riel", "២៤,០០០ រៀល"], ["26,000 riel", "២៦,០០០ រៀល"], ["30,000 riel", "៣០,០០០ រៀល"]],
        right: 1,
      },
      q: ["The app shows 24,000 riel. What do you do?", "កម្មវិធីបង្ហាញ ២៤,០០០ រៀល។ តើអ្នកធ្វើអ្វី?"],
      a: [
        ["Believe the app, because AI made it.", "ជឿកម្មវិធី ព្រោះ AI បានបង្កើតវា។"],
        ["Tell AI exactly what is wrong.", "ប្រាប់ AI ឱ្យច្បាស់ថាអ្វីខុស។"],
        ["Stop using AI.", "ឈប់ប្រើ AI។"],
      ],
      right: 1,
      app: "fixed",
      after: ["We put this mistake in the app on purpose. AI can make mistakes like this, so always check.", "យើងបានដាក់កំហុសនេះក្នុងកម្មវិធីដោយចេតនា។ AI អាចធ្វើខុសបែបនេះ ដូច្នេះត្រូវពិនិត្យជានិច្ច។"],
      skill: "Discernment",
      fix: {
        q: ["Which message helps AI to fix the mistake?", "តើសារណាជួយ AI ឱ្យកែកំហុស?"],
        a: [
          ["It is wrong. Fix it.", "វាខុស។ កែវា។"],
          ["Make everything again from the beginning.", "ធ្វើអ្វីៗទាំងអស់ឡើងវិញពីដើម។"],
          ["The total is wrong. Iced milk coffee costs 5,000 riel, but the app counts 4,000 riel. Please fix it.", "ចំនួនសរុបខុស។ កាហ្វេទឹកដោះគោទឹកកកថ្លៃ ៥,០០០ រៀល ប៉ុន្តែកម្មវិធីរាប់ ៤,០០០ រៀល។ សូមកែវា។"],
        ],
        right: 2,
      },
      part: 1,
    },
    {
      id: "forgot",
      skill: "Delegation + Description",
      title: ["Step 5: Sokha forgot something", "ជំហានទី ៥៖ សុខាភ្លេចអ្វីមួយ"],
      message: ["Sorry, I forgot to tell you! Some customers pay cash and some pay by KHQR. In the evening I need to see both totals.", "សុំទោស ខ្ញុំភ្លេចប្រាប់អ្នក! អតិថិជនខ្លះបង់សាច់ប្រាក់ ហើយខ្លះបង់តាម KHQR។ នៅពេលល្ងាច ខ្ញុំត្រូវឃើញចំនួនសរុបទាំងពីរ។"],
      q: ["This happens in real work. What do you do first?", "រឿងនេះកើតឡើងក្នុងការងារពិត។ តើអ្នកធ្វើអ្វីមុនគេ?"],
      a: [
        ["Start a new app from the beginning.", "ចាប់ផ្តើមកម្មវិធីថ្មីពីដើម។"],
        ["Tell Sokha that it is too late.", "ប្រាប់សុខាថាយឺតពេលហើយ។"],
        ["Plan again: who does what for this change?", "រៀបចំផែនការម្តងទៀត៖ តើនរណាធ្វើអ្វីសម្រាប់ការផ្លាស់ប្តូរនេះ?"],
      ],
      right: 2,
      cards: [
        { text: ["Explain the change to AI and test it.", "ពន្យល់ AI អំពីការផ្លាស់ប្តូរ ហើយសាកល្បងវា។"], who: "you" },
        { text: ["Show the cash total and the KHQR total.", "បង្ហាញសរុបសាច់ប្រាក់ និងសរុប KHQR។"], who: "ai" },
        { text: ["Check the KHQR money in the bank app.", "ពិនិត្យប្រាក់ KHQR ក្នុងកម្មវិធីធនាគារ។"], who: "sokha" },
      ],
      prompts: {
        q: ["Which prompt is right for this change?", "តើ prompt ណាត្រឹមត្រូវសម្រាប់ការផ្លាស់ប្តូរនេះ?"],
        a: [
          ["Add KHQR.", "បន្ថែម KHQR។"],
          ["Keep everything else the same. After each sale, ask: cash or KHQR? Show the cash total, the KHQR total and the total of both. Do not change the prices.", "រក្សាអ្វីៗផ្សេងទៀតឱ្យនៅដដែល។ បន្ទាប់ពីលក់ម្តងៗ សូមសួរថា៖ សាច់ប្រាក់ ឬ KHQR? បង្ហាញសរុបសាច់ប្រាក់ សរុប KHQR និងចំនួនសរុបទាំងពីរបូកចូលគ្នា។ កុំផ្លាស់ប្តូរតម្លៃ។"],
          ["Connect the app to Sokha's bank account and take the money.", "ភ្ជាប់កម្មវិធីទៅគណនីធនាគាររបស់សុខា ហើយយកប្រាក់។"],
        ],
        right: 1,
      },
      changesTask: ["AI wants to make three changes. Accept or reject each one.", "AI ចង់ធ្វើការផ្លាស់ប្តូរបី។ យល់ព្រម ឬបដិសេធការផ្លាស់ប្តូរនីមួយៗ។"],
      changes: [
        { text: ["Ask \"cash or KHQR?\" after each sale.", "សួរថា «សាច់ប្រាក់ ឬ KHQR?» បន្ទាប់ពីលក់ម្តងៗ។"], accept: true },
        { text: ["Change green tea to 4,500 riel.", "ផ្លាស់ប្តូរតែបៃតងទៅ ៤,៥០០ រៀល។"], accept: false },
        { text: ["Show the cash total and the KHQR total.", "បង្ហាញសរុបសាច់ប្រាក់ និងសរុប KHQR។"], accept: true },
      ],
      app: "khqr",
      test: ["Test it: 2 iced coffees with cash and 1 iced milk coffee with KHQR.", "សាកល្បងវា៖ កាហ្វេទឹកកក ២ កែវ បង់សាច់ប្រាក់ និងកាហ្វេទឹកដោះគោទឹកកក ១ កែវ បង់តាម KHQR។"],
      expect: ["Cash: 8,000 riel. KHQR: 5,000 riel. Total: 13,000 riel.", "សាច់ប្រាក់៖ ៨,០០០ រៀល។ KHQR៖ ៥,០០០ រៀល។ សរុប៖ ១៣,០០០ រៀល។"],
      after: ["AI can work by itself, but you set the rules and check the changes.", "AI អាចធ្វើការដោយខ្លួនឯង ប៉ុន្តែអ្នកកំណត់ច្បាប់ និងពិនិត្យការផ្លាស់ប្តូរ។"],
      part: 1,
    },
    {
      id: "aba",
      part: 2,
      skill: "Delegation",
      title: ["Step 6: Pay with ABA QR", "ជំហានទី ៦៖ ទូទាត់តាម ABA QR"],
      message: ["Customers want to pay with an ABA QR code. My staff can press the drinks, and then the phone shows the QR code. Is that possible?", "អតិថិជនចង់ទូទាត់តាមកូដ ABA QR។ បុគ្គលិករបស់ខ្ញុំអាចចុចលើភេសជ្ជៈ រួចទូរសព្ទបង្ហាញកូដ QR។ តើអាចធ្វើបានទេ?"],
      who: { sokha: ["Sokha and the staff", "សុខា និងបុគ្គលិក"] },
      cards: [
        { text: ["Make a QR code with the right amount.", "បង្កើតកូដ QR ដែលមានចំនួនប្រាក់ត្រឹមត្រូវ។"], who: "ai" },
        { text: ["Press the drinks and show the QR code to the customer.", "ចុចលើភេសជ្ជៈ ហើយបង្ហាញកូដ QR ទៅអតិថិជន។"], who: "sokha" },
        { text: ["Test the payment with a small amount.", "សាកល្បងទូទាត់ដោយប្រើប្រាក់ចំនួនតិច។"], who: "you" },
        { text: ["Get the \"paid\" message from the bank.", "ទទួលសារ «បានបង់ប្រាក់» ពីធនាគារ។"], who: "ai" },
        { text: ["Put each sale in the right group and save it.", "ដាក់ការលក់នីមួយៗក្នុងក្រុមត្រឹមត្រូវ រួចរក្សាទុក។"], who: "ai" },
      ],
      extra: {
        q: ["A customer shows a picture of the payment on a phone. Is that enough?", "អតិថិជនបង្ហាញរូបភាពនៃការទូទាត់លើទូរសព្ទ។ តើប៉ុណ្ណឹងគ្រប់គ្រាន់ទេ?"],
        a: [
          ["Yes. A picture is always true.", "បាទ/ចាស។ រូបភាពតែងតែត្រឹមត្រូវ។"],
          ["No. Wait until the app shows \"Paid\".", "ទេ។ រង់ចាំរហូតដល់កម្មវិធីបង្ហាញថា «បានបង់ប្រាក់»។"],
          ["It does not matter.", "មិនសំខាន់ទេ។"],
        ],
        right: 1,
        after: ["A picture can be old or changed. Only the message from the bank is proof.", "រូបភាពអាចចាស់ ឬត្រូវបានកែប្រែ។ មានតែសារពីធនាគារប៉ុណ្ណោះជាភស្តុតាង។"],
      },
    },
    {
      id: "database",
      part: 2,
      skill: "Delegation + Diligence",
      title: ["Step 7: Keep the sales in a database", "ជំហានទី ៧៖ រក្សាទុកការលក់ក្នុង database"],
      message: ["A phone fell into the water today! Did we lose all the sales? How can we keep them safe?", "ថ្ងៃនេះ ទូរសព្ទមួយបានធ្លាក់ចូលទឹក! តើយើងបាត់ទិន្នន័យលក់ទាំងអស់ឬ? តើយើងអាចរក្សាទុកវាឱ្យមានសុវត្ថិភាពដោយរបៀបណា?"],
      q: ["The phone broke, and all the sales are gone. Where should the app keep the sales?", "ទូរសព្ទខូច ហើយការលក់ទាំងអស់បាត់បង់។ តើកម្មវិធីគួររក្សាទុកការលក់នៅឯណា?"],
      a: [
        ["Only on one phone.", "នៅលើទូរសព្ទតែមួយគ្រឿង។"],
        ["In a photo of the notebook.", "នៅក្នុងរូបថតនៃសៀវភៅកត់ត្រា។"],
        ["In an online database.", "នៅក្នុង database លើអ៊ីនធឺណិត។"],
      ],
      right: 2,
      after: ["A database keeps information in order, so that you can find it again. MongoDB Atlas is one simple choice.", "database រក្សាទុកព័ត៌មានតាមលំដាប់ ដើម្បីឱ្យអ្នកអាចស្វែងរកឃើញម្តងទៀត។ MongoDB Atlas គឺជាជម្រើសសាមញ្ញមួយ។"],
      pick: {
        q: ["What should the app save for each sale?", "តើកម្មវិធីគួររក្សាទុកអ្វីខ្លះសម្រាប់ការលក់នីមួយៗ?"],
        a: [
          ["The date and the time.", "កាលបរិច្ឆេទ និងម៉ោង។"],
          ["The customer's bank account number.", "លេខគណនីធនាគាររបស់អតិថិជន។"],
          ["The drink and the number of cups.", "ភេសជ្ជៈ និងចំនួនកែវ។"],
          ["The amount of money, and cash or KHQR.", "ចំនួនប្រាក់ និងប្រភេទ៖ សាច់ប្រាក់ ឬ KHQR។"],
          ["The customer's phone number.", "លេខទូរសព្ទរបស់អតិថិជន។"],
          ["The name of the staff member who made the sale.", "ឈ្មោះបុគ្គលិកដែលបានលក់។"],
        ],
        right: [0, 2, 3, 5],
        after: ["Save only what the shop needs.", "រក្សាទុកតែអ្វីដែលហាងត្រូវការ។"],
      },
      order: {
        q: ["Set up the database. Put the steps in the right order.", "រៀបចំ database។ រៀបជំហានតាមលំដាប់ត្រឹមត្រូវ។"],
        screen: "MongoDB Atlas",
        steps: [
          ["Create a project for the shop.", "បង្កើតគម្រោងមួយសម្រាប់ហាង។"],
          ["Create the database.", "បង្កើត database។"],
          ["Create a database user with a strong password.", "បង្កើតអ្នកប្រើប្រាស់ database ដោយមានពាក្យសម្ងាត់រឹងមាំ។"],
          ["Allow only our app to connect.", "អនុញ្ញាតឱ្យតែកម្មវិធីរបស់យើងភ្ជាប់ប៉ុណ្ណោះ។"],
          ["Keep the connection address in a secret place.", "រក្សាទុកអាសយដ្ឋានតភ្ជាប់នៅកន្លែងសម្ងាត់។"],
        ],
      },
    },
    {
      id: "github",
      part: 2,
      skill: "Description + Discernment",
      title: ["Step 8: Keep the source code in GitHub", "ជំហានទី ៨៖ រក្សាទុក source code ក្នុង GitHub"],
      message: ["What happens if your computer breaks? Where do you keep the source code of my app?", "បើកុំព្យូទ័ររបស់អ្នកខូច តើមានអ្វីកើតឡើង? តើអ្នករក្សាទុក source code នៃកម្មវិធីរបស់ខ្ញុំនៅឯណា?"],
      text: ["Source code is the text that makes the app work. GitHub keeps every version, so you can go back when something goes wrong.", "source code គឺជាអត្ថបទដែលធ្វើឱ្យកម្មវិធីដំណើរការ។ GitHub រក្សាទុកគ្រប់កំណែទាំងអស់ ដូច្នេះអ្នកអាចត្រឡប់ក្រោយបាន ពេលមានបញ្ហា។"],
      prompts: {
        q: ["Which prompt is right?", "តើ prompt ណាត្រឹមត្រូវ?"],
        a: [
          ["Save my code.", "រក្សាទុកកូដរបស់ខ្ញុំ។"],
          ["Put the source code of this app in a private GitHub project. Do not put any password in it. Show me the list of files first.", "ដាក់ source code នៃកម្មវិធីនេះក្នុងគម្រោង GitHub ឯកជន។ កុំដាក់ពាក្យសម្ងាត់ណាមួយក្នុងនោះ។ បង្ហាញបញ្ជីឯកសារឱ្យខ្ញុំមើលជាមុន។"],
          ["Put everything on the internet.", "ដាក់អ្វីៗទាំងអស់លើអ៊ីនធឺណិត។"],
        ],
        right: 1,
      },
      changes: {
        q: ["AI wants to add these files. Accept or reject each one.", "AI ចង់បន្ថែមឯកសារទាំងនេះ។ យល់ព្រម ឬបដិសេធឯកសារនីមួយៗ។"],
        list: [
          { text: ["The files of the app.", "ឯកសាររបស់កម្មវិធី។"], accept: true },
          { text: ["A file with the database password.", "ឯកសារដែលមានពាក្យសម្ងាត់ database។"], accept: false },
          { text: ["A file that explains how to use the app.", "ឯកសារដែលពន្យល់ពីរបៀបប្រើកម្មវិធី។"], accept: true },
        ],
        after: ["Other people may see a password in the source code. Never put it there.", "មនុស្សផ្សេងទៀតអាចឃើញពាក្យសម្ងាត់នៅក្នុង source code។ កុំដាក់វានៅទីនោះ។"],
      },
    },
    {
      id: "hosting",
      part: 2,
      skill: "Discernment",
      title: ["Step 9: Put the app online with Railway", "ជំហានទី ៩៖ ដាក់កម្មវិធីលើអ៊ីនធឺណិតជាមួយ Railway"],
      message: ["The app works on your computer. How can my staff open it in the shop every day?", "កម្មវិធីនេះដំណើរការលើកុំព្យូទ័ររបស់អ្នកហើយ។ តើបុគ្គលិករបស់ខ្ញុំអាចបើកវានៅហាងរៀងរាល់ថ្ងៃដោយរបៀបណា?"],
      text: ["Hosting means that the app runs on a computer that is always on. The staff can open the app at any time.", "hosting មានន័យថាកម្មវិធីដំណើរការលើកុំព្យូទ័រដែលបើកជានិច្ច។ បុគ្គលិកអាចបើកកម្មវិធីនៅពេលណាក៏បាន។"],
      q: ["Hosting can cost money every month. What do you do first?", "hosting អាចចំណាយប្រាក់រៀងរាល់ខែ។ តើអ្នកធ្វើអ្វីមុនគេ?"],
      a: [
        ["Tell Sokha the price and ask if it is all right.", "ប្រាប់តម្លៃទៅសុខា ហើយសួរថាតើសុខាយល់ព្រមឬទេ។"],
        ["Choose the most expensive plan.", "ជ្រើសរើសគម្រោងថ្លៃបំផុត។"],
        ["Say nothing to Sokha about the price.", "មិននិយាយអ្វីទៅសុខាអំពីតម្លៃទេ។"],
      ],
      right: 0,
      order: {
        q: ["Put the steps in the right order.", "រៀបជំហានតាមលំដាប់ត្រឹមត្រូវ។"],
        screen: "Railway",
        steps: [
          ["Connect Railway to the GitHub project.", "ភ្ជាប់ Railway ទៅកាន់គម្រោង GitHub។"],
          ["Put the database address in the secret settings.", "ដាក់អាសយដ្ឋាន database នៅក្នុងការកំណត់សម្ងាត់។"],
          ["Start the app.", "ចាប់ផ្តើមកម្មវិធី។"],
          ["Open the app and test one sale.", "បើកកម្មវិធី ហើយសាកល្បងលក់មួយលើក។"],
        ],
      },
      error: {
        q: ["The app does not start. Railway shows this message: \"Cannot connect to the database.\" What do you tell AI?", "កម្មវិធីមិនដំណើរការទេ។ Railway បង្ហាញសារនេះ៖ «Cannot connect to the database.» តើអ្នកប្រាប់ AI យ៉ាងដូចម្តេច?"],
        a: [
          ["It does not work.", "វាមិនដំណើរការទេ។"],
          ["Here is my database password. Fix it for me.", "នេះជាពាក្យសម្ងាត់ database របស់ខ្ញុំ។ ជួយកែវាឱ្យខ្ញុំ។"],
          ["Here is the error message, without any password. What should I check first?", "នេះជាសារកំហុស ដោយគ្មានពាក្យសម្ងាត់។ តើខ្ញុំគួរពិនិត្យអ្វីមុនគេ?"],
        ],
        right: 2,
        after: ["There was a small typing mistake in the database address. You correct it, and the app starts.", "មានកំហុសវាយអក្សរតូចមួយនៅក្នុងអាសយដ្ឋាន database។ អ្នកកែវា ហើយកម្មវិធីក៏ដំណើរការ។"],
      },
    },
    {
      id: "devices",
      part: 2,
      skill: "Delegation",
      title: ["Step 10: Windows, Android or iPhone?", "ជំហានទី ១០៖ Windows, Android ឬ iPhone?"],
      message: ["My staff have different phones, and I have a Windows computer. Will the app work for all of us?", "បុគ្គលិករបស់ខ្ញុំមានទូរសព្ទខុសៗគ្នា ហើយខ្ញុំមានកុំព្យូទ័រ Windows។ តើពួកយើងទាំងអស់គ្នាអាចប្រើកម្មវិធីនេះបានទេ?"],
      q: ["Sokha has a Windows computer. The staff have Android phones, and one person has an iPhone. What do you build first?", "សុខាមានកុំព្យូទ័រ Windows។ បុគ្គលិកមានទូរសព្ទ Android ហើយម្នាក់មាន iPhone។ តើអ្នកបង្កើតអ្វីមុនគេ?"],
      a: [
        ["Three different apps at the same time.", "កម្មវិធីខុសគ្នាបីក្នុងពេលតែមួយ។"],
        ["One web app that opens on all of them.", "កម្មវិធីគេហទំព័រមួយដែលបើកបានលើឧបករណ៍ទាំងអស់។"],
        ["Only an iPhone app.", "កម្មវិធី iPhone តែមួយប៉ុណ្ណោះ។"],
      ],
      right: 1,
      after: ["Start with one web app and test it on a computer and a phone. Make an app for the App Store or Google Play later, only if the shop needs it.", "ចាប់ផ្តើមដោយកម្មវិធីគេហទំព័រមួយ ហើយសាកល្បងលើកុំព្យូទ័រ និងទូរសព្ទ។ បង្កើតកម្មវិធីសម្រាប់ App Store ឬ Google Play នៅពេលក្រោយ លុះត្រាតែហាងត្រូវការ។"],
    },
    {
      id: "users",
      part: 3,
      skill: "Description + Diligence",
      title: ["Step 11: Who can do what?", "ជំហានទី ១១៖ តើនរណាអាចធ្វើអ្វីបាន?"],
      message: ["I have four staff. Should everyone be able to do everything in the app? I am not sure.", "ខ្ញុំមានបុគ្គលិកបួននាក់។ តើគ្រប់គ្នាគួរតែអាចធ្វើអ្វីៗទាំងអស់ក្នុងកម្មវិធីបានដែរឬទេ? ខ្ញុំមិនប្រាកដទេ។"],
      roles: {
        q: ["The shop has one owner and four staff. Choose what each person can do.", "ហាងមានម្ចាស់ម្នាក់ និងបុគ្គលិកបួននាក់។ ជ្រើសរើសអ្វីដែលមនុស្សម្នាក់ៗអាចធ្វើបាន។"],
        names: { owner: ["Owner", "ម្ចាស់"], staff: ["Staff", "បុគ្គលិក"] },
        list: [
          { text: ["Sell drinks.", "លក់ភេសជ្ជៈ។"], who: ["owner", "staff"] },
          { text: ["Change the prices.", "ប្តូរតម្លៃ។"], who: ["owner"] },
          { text: ["See the total of all staff.", "មើលចំនួនសរុបរបស់បុគ្គលិកទាំងអស់។"], who: ["owner"] },
          { text: ["Add or remove a staff member.", "បន្ថែម ឬដកបុគ្គលិក។"], who: ["owner"] },
        ],
      },
      prompts: {
        q: ["Which prompt is right for the login?", "តើ prompt ណាត្រឹមត្រូវសម្រាប់ការចូលប្រើ?"],
        a: [
          ["Add a login for five people: one owner and four staff. Each person has their own username and password. Only the owner can change prices, see all totals, and add or remove staff. Keep the passwords safe, so that nobody can read them.", "បន្ថែមការចូលប្រើសម្រាប់មនុស្សប្រាំនាក់៖ ម្ចាស់ម្នាក់ និងបុគ្គលិកបួននាក់។ ម្នាក់ៗមានឈ្មោះអ្នកប្រើ និងពាក្យសម្ងាត់ផ្ទាល់ខ្លួន។ មានតែម្ចាស់ទេដែលអាចប្តូរតម្លៃ មើលចំនួនសរុបទាំងអស់ និងបន្ថែម ឬដកបុគ្គលិក។ រក្សាពាក្យសម្ងាត់ឱ្យមានសុវត្ថិភាព ដើម្បីកុំឱ្យនរណាម្នាក់អានបាន។"],
          ["Add a login.", "បន្ថែមការចូលប្រើ។"],
          ["Use one password for everyone: 1234.", "ប្រើពាក្យសម្ងាត់តែមួយសម្រាប់ទាំងអស់គ្នា៖ ១២៣៤។"],
        ],
        right: 0,
      },
      extra: {
        q: ["A staff member leaves the shop. What does Sokha do?", "បុគ្គលិកម្នាក់ចាកចេញពីហាង។ តើសុខាធ្វើអ្វី?"],
        a: [
          ["Nothing.", "មិនធ្វើអ្វីទាំងអស់។"],
          ["Give the same login to a new staff member.", "ផ្តល់ការចូលប្រើដដែលនោះឱ្យបុគ្គលិកថ្មី។"],
          ["Close that person's login on the same day.", "បិទការចូលប្រើរបស់អ្នកនោះនៅថ្ងៃដដែល។"],
        ],
        right: 2,
      },
    },
    {
      id: "protect",
      part: 3,
      skill: "Diligence",
      title: ["Step 12: Protect the customers", "ជំហានទី ១២៖ ការពារអតិថិជន"],
      message: ["The bank asked me how we protect our customers. What should I tell the bank?", "ធនាគារបានសួរខ្ញុំថា យើងការពារអតិថិជនរបស់យើងដោយរបៀបណា។ តើខ្ញុំគួរប្រាប់ធនាគារដូចម្តេច?"],
      q: ["The payment goes through the bank, so the bank may check the shop and the app first. What do you tell the bank?", "ការទូទាត់ឆ្លងកាត់ធនាគារ ដូច្នេះធនាគារអាចពិនិត្យហាង និងកម្មវិធីជាមុន។ តើអ្នកប្រាប់ធនាគារអ្វីខ្លះ?"],
      a: [
        ["That everything is perfect, without checking.", "ថាអ្វីៗល្អឥតខ្ចោះ ដោយមិនបានពិនិត្យ។"],
        ["The truth: who owns the shop, what it sells, and how the app protects information.", "ការពិត៖ នរណាជាម្ចាស់ហាង ហាងលក់អ្វី និងរបៀបដែលកម្មវិធីការពារព័ត៌មាន។"],
        ["Nothing, and start taking payments.", "មិនប្រាប់អ្វីទាំងអស់ ហើយចាប់ផ្តើមទទួលប្រាក់។"],
      ],
      right: 1,
      after: ["Ask the bank for its rules. Rules can change, and AI may not know the newest ones.", "សួរធនាគារអំពីច្បាប់របស់ធនាគារ។ ច្បាប់អាចផ្លាស់ប្តូរ ហើយ AI អាចមិនដឹងច្បាប់ថ្មីបំផុត។"],
      pick: {
        q: ["Which information must the app never keep?", "តើកម្មវិធីមិនត្រូវរក្សាទុកព័ត៌មានណាជាដាច់ខាត?"],
        a: [["The price of a drink.", "តម្លៃភេសជ្ជៈ។"], ["The customer's bank PIN.", "លេខ PIN ធនាគាររបស់អតិថិជន។"], ["The number of cups.", "ចំនួនកែវ។"]],
        right: [1],
      },
      extra: {
        q: ["Sokha wants a list of customers with their phone numbers. You want to test it with AI. What do you do?", "សុខាចង់បានបញ្ជីអតិថិជនជាមួយលេខទូរស័ព្ទរបស់ពួកគេ។ អ្នកចង់សាកល្បងវាជាមួយ AI។ តើអ្នកធ្វើអ្វី?"],
        a: [
          ["Give AI the real names and phone numbers.", "ផ្តល់ឈ្មោះ និងលេខទូរស័ព្ទពិតឱ្យ AI។"],
          ["Use made-up names and numbers for the test.", "ប្រើឈ្មោះ និងលេខដែលបង្កើតឡើងសម្រាប់ការសាកល្បង។"],
          ["Put the real list on Facebook and ask for help.", "ដាក់បញ្ជីពិតនៅលើ Facebook ហើយសុំជំនួយ។"],
        ],
        right: 1,
      },
    },
    {
      id: "handover",
      part: 3,
      skill: "Discernment + Diligence",
      title: ["Step 13: Give the app to Sokha", "ជំហានទី ១៣៖ ប្រគល់កម្មវិធីឱ្យសុខា"],
      message: ["I want to start using the app tomorrow. Is everything ready?", "ខ្ញុំចង់ចាប់ផ្តើមប្រើកម្មវិធីនេះនៅថ្ងៃស្អែក។ តើអ្វីៗទាំងអស់រួចរាល់ហើយឬនៅ?"],
      check: {
        q: ["Check everything before Sokha uses the app.", "ពិនិត្យគ្រប់យ៉ាងមុនពេលសុខាប្រើកម្មវិធី។"],
        list: [
          ["The total is right.", "ចំនួនសរុបត្រឹមត្រូវ។"],
          ["Each person has a login.", "មនុស្សម្នាក់ៗមានការចូលប្រើ។"],
          ["There is no password in the source code.", "គ្មានពាក្យសម្ងាត់នៅក្នុង source code ទេ។"],
          ["The sales are saved in the database.", "ការលក់ត្រូវបានរក្សាទុកក្នុង database។"],
          ["Sokha knows that AI helped to make the app.", "សុខាដឹងថា AI បានជួយបង្កើតកម្មវិធី។"],
        ],
      },
    },
    {
      id: "method",
      title: ["Step 14: Which method is good for you?", "ជំហានទី ១៤៖ តើវិធីសាស្ត្រណាល្អសម្រាប់អ្នក?"],
      text: [
        ["When you know exactly what you need, use the full prompt method.", "ពេលអ្នកដឹងច្បាស់ថាអ្នកត្រូវការអ្វី សូមប្រើវិធីសាស្ត្រ full prompt។"],
        ["When you are not sure, use the Q&A method.", "ពេលអ្នកមិនប្រាកដ សូមប្រើវិធីសាស្ត្រ Q&A។"],
        ["Both methods end with a clear prompt.", "វិធីសាស្ត្រទាំងពីរបញ្ចប់ដោយ prompt ច្បាស់លាស់។"],
      ],
      part: 3,
    },
    {
      id: "own",
      live: true,
      title: ["Step 15: Your turn", "ជំហានទី ១៥៖ វេនរបស់អ្នក"],
      task: ["Sokha wants one more thing in the app. Choose it yourself. Then use the full prompt method or the Q&A method with live AI.", "សុខាចង់បានមុខងារមួយទៀតក្នុងកម្មវិធី។ សូមជ្រើសរើសវាដោយខ្លួនឯង។ បន្ទាប់មក ប្រើវិធីសាស្ត្រ full prompt ឬវិធីសាស្ត្រ Q&A ជាមួយ AI ផ្ទាល់។"],
      q: ["Which method do you want to use?", "តើអ្នកចង់ប្រើវិធីសាស្ត្រណា?"],
      part: 3,
    },
  ],
  end: [
    ["Delegation: you planned what Sokha, you, and AI and the app do.", "Delegation៖ អ្នកបានរៀបចំផែនការថាសុខា អ្នក និង AI ជាមួយកម្មវិធី ធ្វើអ្វីខ្លះ។"],
    ["Description: you told AI clearly what the shop needs.", "Description៖ អ្នកបានប្រាប់ AI ច្បាស់លាស់ថាហាងត្រូវការអ្វី។"],
    ["Discernment: you tested the app and found the mistakes.", "Discernment៖ អ្នកបានសាកល្បងកម្មវិធី ហើយរកឃើញកំហុស។"],
    ["Diligence: you protected the passwords, the customers and the shop.", "Diligence៖ អ្នកបានការពារពាក្យសម្ងាត់ អតិថិជន និងហាង។"],
    ["The first answers were prepared by us. Only the last step uses live AI.", "ចម្លើយដំបូងត្រូវបានរៀបចំដោយយើង។ មានតែជំហានចុងក្រោយប៉ុណ្ណោះដែលប្រើ AI ផ្ទាល់។"],
  ],
  words: {
    you: ["You", "អ្នក"],
    accept: ["Accept", "យល់ព្រម"],
    reject: ["Reject", "បដិសេធ"],
    cups: ["Cups today", "ចំនួនកែវថ្ងៃនេះ"],
    total: ["Total today", "សរុបថ្ងៃនេះ"],
    best: ["Sells best", "លក់ដាច់ជាងគេ"],
    newday: ["New day", "ថ្ងៃថ្មី"],
    wrong: ["Not yet. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមព្យាយាមម្តងទៀត។"],
    cash: ["Cash", "សាច់ប្រាក់"],
  },
  time: ["This exercise takes about two hours. You can stop and come back later.", "លំហាត់នេះចំណាយពេលប្រមាណពីរម៉ោង។ អ្នកអាចឈប់ ហើយត្រឡប់មកធ្វើបន្តនៅពេលក្រោយ។"],
  notReal: ["In this exercise, MongoDB Atlas, GitHub, Railway and ABA are only practice screens. Nothing is real. Never type your real password here.", "នៅក្នុងលំហាត់នេះ MongoDB Atlas, GitHub, Railway និង ABA គ្រាន់តែជាអេក្រង់សម្រាប់ហាត់អនុវត្តប៉ុណ្ណោះ។ គ្មានអ្វីពិតប្រាកដទេ។ កុំវាយពាក្យសម្ងាត់ពិតរបស់អ្នកនៅទីនេះ។"],
  parts: {
    1: ["Part 1: The first app", "ផ្នែកទី ១៖ កម្មវិធីដំបូង"],
    2: ["Part 2: Make it a real system", "ផ្នែកទី ២៖ ធ្វើឱ្យវាក្លាយជាប្រព័ន្ធពិតប្រាកដ"],
    3: ["Part 3: Protect it and give it to Sokha", "ផ្នែកទី ៣៖ ការពារវា និងប្រគល់ឱ្យសុខា"],
  },
};
