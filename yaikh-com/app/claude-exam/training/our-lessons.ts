/* Our own version of single lessons on Anthropic's portal, in simple English and Khmer. The key is the portal's lesson
 * number, as in lib/exam-plan.ts. A lesson listed here gets an "Our lesson" button in the study plan and its own page at
 * /claude-exam/training/<number>; a lesson that is not here shows only Anthropic's link.
 *
 * Our words and our examples: never a copy or a translation of Anthropic's lesson. The Khmer is made with Gemini; students
 * check it while they learn and report wrong words on Telegram (Gamini, 2026-12-31). */
import type { Pair } from "@/lib/exam-training";
import type { Lesson } from "./lessons";

/** One question with one right answer, `right` counted from 0. The hint shows after a wrong answer. */
export type Quiz = { q: Pair; a: Pair[]; right: number; hint: Pair };
/** `note` is Texlink speaking to the student: words that are not in Anthropic's lesson. `video` is our own short
 * video after the reading, the address of the English and of the Khmer file. `quiz` comes last: see quiz.tsx.
 * The order on the page is reading, video, questions, next lesson (Gamini, 2026-12-31). */
export type OurLesson = Lesson & { about: Pair; note?: Pair[]; video?: Pair; quiz?: Quiz[] };

/** Gamini's own message to every student, above the plan. */
export const WELCOME: { title: Pair; text: Pair[] } = {
  title: ["Welcome from Texlink", "សូមស្វាគមន៍ពី Texlink"],
  text: [
    ["You are not a beginner. You have already used AI tools, such as Claude, ChatGPT, Gemini or DeepSeek.", "អ្នកមិនមែនជាអ្នកចាប់ផ្តើមដំបូងទេ។ អ្នកធ្លាប់បានប្រើឧបករណ៍ AI ដូចជា Claude, ChatGPT, Gemini ឬ DeepSeek រួចហើយ។"],
    ["This training is not only about writing a prompt, making a picture or a video, or asking AI to read an Excel chart.", "វគ្គបណ្តុះបណ្តាលនេះមិនមែនគ្រាន់តែបង្រៀនពីរបៀបសរសេរពាក្យបញ្ជា បង្កើតរូបភាព វីដេអូ ឬឱ្យ AI អានក្រាហ្វក្នុង Excel នោះទេ។"],
    ["You will learn how AI works, and how to think like an AI architect. An AI architect first looks at a real problem in a factory or a business. Then the architect chooses the right AI tools and builds an application that makes the work faster and better.", "អ្នកនឹងរៀនពីរបៀបដែល AI ដំណើរការ និងរបៀបគិតដូចជា AI Architect។ ដំបូង AI Architect មើលបញ្ហាពិតប្រាកដនៅក្នុងរោងចក្រ ឬអាជីវកម្ម។ បន្ទាប់មក គេជ្រើសរើសឧបករណ៍ AI ដែលស័ក្តិសម ហើយបង្កើតកម្មវិធីមួយដែលជួយឱ្យការងារកាន់តែលឿន និងកាន់តែប្រសើរ។"],
    ["Our theme is manufacturing intelligence: connecting the work in the factory with the business. These skills can help you look for work with manufacturers and international companies.", "ប្រធានបទរបស់យើងគឺ បញ្ញាក្នុងផលិតកម្ម ដែលភ្ជាប់ការងារនៅក្នុងរោងចក្រជាមួយនឹងអាជីវកម្ម។ ជំនាញទាំងនេះអាចជួយអ្នកក្នុងការស្វែងរកការងារជាមួយក្រុមហ៊ុនផលិតកម្ម និងក្រុមហ៊ុនអន្តរជាតិ។"],
  ],
};

export const OUR_LESSONS: Record<string, OurLesson> = {
  /* AI Fluency: Framework & Foundations, "Introduction to AI Fluency" */
  "291863": {
    about: ["AI Fluency means knowing how to work well together with AI. It is not only knowing about the technology.", "AI Fluency មានន័យថាការចេះធ្វើការជាមួយ AI ឱ្យបានល្អ។ វាមិនមែនគ្រាន់តែជាការយល់ដឹងពីបច្ចេកវិទ្យានោះទេ។"],
    note: [
      ["You are not here only to make videos or photos.", "អ្នកមកទីនេះ មិនមែនគ្រាន់តែដើម្បីបង្កើតវីដេអូ ឬរូបភាពនោះទេ។"],
      ["You are here to understand how AI models such as Claude work, and then how to use them in a business process.", "អ្នកមកទីនេះ គឺដើម្បីស្វែងយល់ពីរបៀបដែលម៉ូដែល AI ដូចជា Claude ដំណើរការ ហើយយកវាទៅប្រើប្រាស់ក្នុងដំណើរការការងារអាជីវកម្ម។"],
    ],
    parts: [{
      title: ["A skill that lasts", "ជំនាញដែលប្រើបានយូរ"],
      text: [
        ["Many AI courses teach you how to write prompts and how to use generative AI tools.", "វគ្គសិក្សា AI ជាច្រើនបង្រៀនអ្នកពីរបៀបសរសេរ prompt និងប្រើឧបករណ៍ generative AI។"],
        ["AI changes very fast, so those tips may be out of date tomorrow.", "AI ប្រែប្រួលលឿនណាស់។ ដូច្នេះ គន្លឹះទាំងនោះអាចហួសសម័យនៅថ្ងៃស្អែក។"],
        ["Here, the main thing you learn is how to approach AI and how to work with it to get the job done.", "នៅទីនេះ អ្វីដែលសំខាន់បំផុតដែលអ្នករៀន គឺរបៀបគិត និងរបៀបធ្វើការជាមួយ AI ដើម្បីសម្រេចការងារ។"],
        ["This skill stays useful, even when the tools change.", "ជំនាញនេះនៅតែមានប្រយោជន៍ បើទោះបីជាឧបករណ៍ផ្លាស់ប្តូរក៏ដោយ។"],
      ],
    }, {
      title: ["Why do we need this course?", "ហេតុអ្វីបានជាយើងត្រូវការវគ្គសិក្សានេះ?"],
      text: [
        ["Before, mostly experts worked with AI. Today, people everywhere use it in their studies, their jobs and their daily life.", "កាលពីមុន ភាគច្រើនមានតែអ្នកជំនាញទេ ដែលប្រើ AI។ ឥឡូវនេះ មនុស្សជាច្រើននៅគ្រប់ទីកន្លែងប្រើវាក្នុងការសិក្សា ការងារ និងជីវិតប្រចាំថ្ងៃ។"],
        ["This gives us new chances, but many people are also not sure what to do.", "នេះបើកឱកាសថ្មីៗឱ្យយើង ប៉ុន្តែមនុស្សជាច្រើនក៏នៅមិនទាន់ច្បាស់ថាត្រូវធ្វើអ្វីដែរ។"],
        ["Some companies buy AI before they have a plan. For example, a factory pays for an AI tool, but nobody knows which problem it should solve.", "ក្រុមហ៊ុនខ្លះទិញ AI មុនពេលមានផែនការ។ ឧទាហរណ៍ រោងចក្រមួយចំណាយលុយទិញឧបករណ៍ AI ប៉ុន្តែគ្មាននរណាដឹងថាវាគួរដោះស្រាយបញ្ហាអ្វីទេ។"],
        ["Some people get upset with AI because they do not know how it works.", "មនុស្សខ្លះធុញថប់ ឬមិនពេញចិត្តនឹង AI ដោយសារពួកគេមិនដឹងថាវាដំណើរការយ៉ាងដូចម្តេច។"],
        ["AI can already do a lot, but many people do not feel ready to use it.", "AI អាចធ្វើរឿងបានច្រើនហើយ ប៉ុន្តែមនុស្សជាច្រើននៅមិនទាន់មានអារម្មណ៍ថាត្រៀមខ្លួនរួចរាល់ដើម្បីប្រើវាទេ។"],
        ["This course helps you feel ready. First, you change how you think about AI. Then you learn to think together with AI.", "វគ្គសិក្សានេះជួយឱ្យអ្នកមានទំនុកចិត្ត។ ដំបូង អ្នកផ្លាស់ប្តូររបៀបគិតអំពី AI។ បន្ទាប់មក អ្នករៀនគិតរួមគ្នាជាមួយ AI។"],
      ],
    }, {
      text: [
        ["You will also learn four main things about working with AI.", "អ្នកក៏នឹងបានរៀនពីចំណុចសំខាន់ៗទាំង ៤ ក្នុងការធ្វើការជាមួយ AI ផងដែរ។"],
      ],
      list: [
        ["Effective: AI helps you get the right result.", "Effective (មានប្រសិទ្ធភាព)៖ AI ជួយឱ្យអ្នកទទួលបានលទ្ធផលត្រឹមត្រូវ។"],
        ["Efficient: you save time and effort.", "Efficient (សន្សំសំចៃ)៖ អ្នកអាចចំណេញទាំងពេលវេលា និងកម្លាំង។"],
        ["Ethical: you use AI in an honest and fair way.", "Ethical (មានក្រមសីលធម៌)៖ អ្នកប្រើប្រាស់ AI ដោយស្មោះត្រង់ និងយុត្តិធម៌។"],
        ["Safe: you protect people and their private information.", "Safe (មានសុវត្ថិភាព)៖ អ្នកការពារមនុស្ស និងព័ត៌មានផ្ទាល់ខ្លួនរបស់ពួកគេ។"],
      ],
    }, {
      title: ["Your journey in this course", "ដំណើរសិក្សារបស់អ្នកក្នុងវគ្គនេះ"],
      text: [
        ["First, you see the big picture: how people and AI work together.", "ដំបូង អ្នកនឹងឃើញរូបភាពរួមថា តើមនុស្ស និង AI ធ្វើការជាមួយគ្នាដោយរបៀបណា។"],
        ["Then you study four skills, one by one. They are called the 4 Ds.", "បន្ទាប់មក អ្នកនឹងរៀនជំនាញចំនួន ៤ ម្តងមួយៗ ដែលគេហៅថា 4 Ds។"],
        ["Each part has a short video and exercises. Spend most of your time trying things yourself.", "ផ្នែកនីមួយៗមានវីដេអូខ្លី និងលំហាត់អនុវត្ត។ សូមចំណាយពេលភាគច្រើនដើម្បីសាកល្បងធ្វើដោយខ្លួនឯង។"],
        ["People from Anthropic also explain what is new about today's AI, what it can do and what it cannot do.", "ក្រុមការងារពី Anthropic ក៏នឹងពន្យល់ដែរថា តើ AI សព្វថ្ងៃមានអ្វីថ្មី វាអាចធ្វើអ្វីបាន និងមិនអាចធ្វើអ្វីបាន។"],
      ],
    }, {
      text: [["There are four skills.", "មានជំនាញសំខាន់ៗចំនួនបួន។"]],
      list: [
        ["Delegation: decide which work you do and which work AI does.", "Delegation៖ សម្រេចចិត្តថាការងារណាដែលអ្នកត្រូវធ្វើ និងការងារណាដែលត្រូវឱ្យ AI ធ្វើ។"],
        ["Description: explain clearly to AI what you want.", "Description៖ ពន្យល់ AI ឱ្យបានច្បាស់លាស់ពីអ្វីដែលអ្នកចង់បាន។"],
        ["Discernment: check if the answer from AI is good and correct.", "Discernment៖ ពិនិត្យមើលថាតើចម្លើយពី AI នោះល្អ និងត្រឹមត្រូវឬអត់។"],
        ["Diligence: take responsibility for how you use AI and its results.", "Diligence៖ ទទួលខុសត្រូវចំពោះរបៀបដែលអ្នកប្រើ AI និងលទ្ធផលរបស់វា។"],
      ],
    }, {
      title: ["The 4 Ds, with a factory example", "គោលការណ៍ 4 Ds តាមរយៈឧទាហរណ៍ក្នុងរោងចក្រ"],
      text: [["Example: you must write the weekly production report for your factory.", "ឧទាហរណ៍៖ អ្នកត្រូវសរសេររបាយការណ៍ផលិតកម្មប្រចាំសប្តាហ៍សម្រាប់រោងចក្ររបស់អ្នក។"]],
      list: [
        ["Delegation: which work should I do, and which work should AI do? AI adds up the numbers. You decide what to do about a late order.", "Delegation៖ តើការងារណាដែលខ្ញុំគួរធ្វើ ហើយការងារណាដែល AI គួរធ្វើ? AI ជាអ្នកបូកសរុបតួលេខ។ ចំណែកអ្នកជាអ្នកសម្រេចចិត្តថាត្រូវដោះស្រាយយ៉ាងណាចំពោះការបញ្ជាទិញដែលយឺតយ៉ាវ។"],
        ["Description: did I explain clearly what I need? You tell AI: make a one-page table that shows how many pieces each sewing line made this week.", "Description៖ តើខ្ញុំបានពន្យល់ពីអ្វីដែលខ្ញុំត្រូវការបានច្បាស់លាស់ហើយឬនៅ? អ្នកប្រាប់ AI ថា៖ សូមធ្វើតារាងមួយទំព័រ ដែលបង្ហាញពីចំនួនផលិតផលដែលខ្សែដេរនីមួយៗផលិតបានក្នុងសប្តាហ៍នេះ។"],
        ["Discernment: is the answer from AI good and correct? You compare the totals with the real factory records.", "Discernment៖ តើចម្លើយពី AI ល្អ និងត្រឹមត្រូវដែរឬទេ? អ្នកផ្ទៀងផ្ទាត់តួលេខសរុបជាមួយកំណត់ត្រាពិតប្រាកដរបស់រោងចក្រ។"],
        ["Diligence: can I take responsibility for this work? You check the report before you send it, and you tell your manager that AI helped you.", "Diligence៖ តើខ្ញុំអាចទទួលខុសត្រូវលើការងារនេះបានដែរឬទេ? អ្នកពិនិត្យរបាយការណ៍ឡើងវិញមុននឹងផ្ញើ ហើយប្រាប់ប្រធានរបស់អ្នកថា AI បានជួយក្នុងការងារនេះ។"],
      ],
    }],
    remember: [["AI tools change fast, but these four skills stay useful.", "ឧបករណ៍ AI ផ្លាស់ប្តូរលឿនណាស់ ប៉ុន្តែជំនាញទាំងបួននេះនៅតែមានប្រយោជន៍ជានិច្ច។"]],
    quiz: [{
      q: ["Why are you here?", "ហេតុអ្វីបានជាអ្នកមកទីនេះ?"],
      a: [
        ["I am here to learn how to make images.", "ខ្ញុំមកទីនេះដើម្បីរៀនពីរបៀបបង្កើតរូបភាព។"],
        ["I am here to learn how to make videos.", "ខ្ញុំមកទីនេះដើម្បីរៀនពីរបៀបបង្កើតវីដេអូ។"],
        ["I am here to learn how to analyze an Excel chart.", "ខ្ញុំមកទីនេះដើម្បីរៀនវិភាគតារាងក្រាហ្វិក (chart) ក្នុង Excel។"],
        ["I am here to learn how AI models work and how to use them to improve a business process.", "ខ្ញុំមកទីនេះដើម្បីរៀនពីរបៀបដែលម៉ូដែល AI ដំណើរការ និងរបៀបប្រើប្រាស់វាដើម្បីកែលម្អដំណើរការអាជីវកម្ម។"],
      ],
      right: 3,
      hint: ["Not quite. AI can do that too, but it is not the main goal of this course. Please try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI ក៏អាចធ្វើកិច្ចការនេះបានដែរ ប៉ុន្តែវាមិនមែនជាគោលដៅចម្បងនៃវគ្គសិក្សានេះទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is the right way to work with AI in a business process?", "តើវិធីធ្វើការជាមួយ AI ក្នុងដំណើរការអាជីវកម្មណាដែលត្រឹមត្រូវ?"],
      a: [
        ["We write a prompt, and then AI does all the work.", "យើងសរសេរ prompt រួច AI ធ្វើការងារទាំងអស់។"],
        ["AI tells us what to do.", "AI ប្រាប់យើងថាត្រូវធ្វើអ្វី។"],
        ["We use the 4 Ds: Delegation, Description, Discernment and Diligence.", "យើងប្រើ 4 Ds៖ Delegation, Description, Discernment និង Diligence។"],
        ["I copy and paste what I want to do, and then AI arranges everything for me.", "ខ្ញុំចម្លង និងបិទភ្ជាប់អ្វីដែលខ្ញុំចង់ធ្វើ រួច AI រៀបចំអ្វីៗទាំងអស់សម្រាប់ខ្ញុំ។"],
      ],
      right: 2,
      hint: ["Not quite. People and AI work together, and people stay responsible. Think of the four skills in this lesson and try again.", "មិនទាន់ត្រូវទេ។ មនុស្ស និង AI ធ្វើការជាមួយគ្នា ហើយមនុស្សនៅតែជាអ្នកទទួលខុសត្រូវ។ សូមនឹកដល់ជំនាញទាំងបួនក្នុងមេរៀននេះ ហើយសាកល្បងម្ដងទៀត។"],
    }],
    exercise: ["Think of one time when AI did not give you what you wanted. What went wrong?", "នឹកដល់ពេលមួយដែល AI មិនបានផ្តល់អ្វីដែលអ្នកចង់បាន។ តើមានបញ្ហាអ្វីកើតឡើង?"],
  },

  /* AI Fluency: Framework & Foundations, "Why do we need AI Fluency?" */
  "291870": {
    about: ["Having AI is only the start. You also need to know how to use it well and with care.", "ការមាន AI គ្រាន់តែជាចំណុចចាប់ផ្តើមប៉ុណ្ណោះ។ អ្នកក៏ត្រូវចេះប្រើវាឱ្យបានល្អ និងប្រុងប្រយ័ត្នផងដែរ។"],
    parts: [{
      title: ["What does it mean to be fluent with AI?", "តើការចេះប្រើ AI យ៉ាងស្ទាត់ជំនាញ (AI Fluency) មានន័យដូចម្តេច?"],
      text: [
        ["When you are fluent in a language, you speak it easily and people understand you.", "ពេលអ្នកចេះភាសាមួយស្ទាត់ អ្នកនិយាយបានស្រួល ហើយគេងាយយល់។"],
        ["Being fluent with AI is similar: you work with it easily, well and safely.", "ការចេះប្រើ AI យ៉ាងស្ទាត់ជំនាញ (AI Fluency) ក៏ដូចគ្នាដែរ៖ អ្នកធ្វើការជាមួយវាបានស្រួល ល្អ និងមានសុវត្ថិភាព។"],
      ],
    }, {
      title: ["Having AI is not enough", "មាន AI តែមួយមុខមិនទាន់គ្រប់គ្រាន់ទេ"],
      text: [
        ["If you buy a sewing machine, you do not become a good sewer on the same day. It is the same with AI.", "បើអ្នកទិញម៉ាស៊ីនដេរ អ្នកមិនទាន់ក្លាយជាអ្នកដេរពូកែភ្លាមៗក្នុងថ្ងៃតែមួយទេ។ AI ក៏ដូចគ្នាដែរ។"],
        ["AI can help you write, find ideas, look for information and make decisions, but you must learn how to use it.", "AI អាចជួយអ្នកសរសេរ រកគំនិត ស្វែងរកព័ត៌មាន និងធ្វើការសម្រេចចិត្តបាន ប៉ុន្តែអ្នកត្រូវរៀនប្រើវា។"],
      ],
    }, {
      title: ["Has this happened to you?", "តើអ្នកធ្លាប់ជួបរឿងបែបនេះទេ?"],
      text: [["Many people have these problems. AI Fluency helps you solve them.", "មនុស្សជាច្រើនជួបបញ្ហាទាំងនេះ។ AI Fluency ជួយអ្នកដោះស្រាយវាបាន។"]],
      list: [
        ["AI gave a strange answer, and you did not know what to do next.", "AI ឆ្លើយចម្លែក ហើយអ្នកមិនដឹងត្រូវធ្វើអ្វីបន្ត។"],
        ["You could not explain what you wanted, so you gave up.", "អ្នកប្រាប់មិនច្បាស់ពីអ្វីដែលអ្នកចង់បាន ទើបអ្នកបោះបង់។"],
        ["You gave AI some private information, and later you asked yourself if it was safe.", "អ្នកបានផ្តល់ព័ត៌មានផ្ទាល់ខ្លួនឱ្យ AI ហើយក្រោយមកអ្នកសួរខ្លួនឯងថាតើវាមានសុវត្ថិភាពឬទេ។"],
      ],
    }, {
      title: ["More than good prompts", "លើសពីការសរសេរ prompt បានល្អ"],
      text: [
        ["You do not need to be a computer expert, and you do not need to learn a list of prompts by heart.", "អ្នកមិនចាំបាច់ជាអ្នកជំនាញកុំព្យូទ័រ ហើយក៏មិនចាំបាច់ទន្ទេញចាំបញ្ជី prompt ទាំងអស់នោះដែរ។"],
        ["AI Fluency is a mix of skills, knowledge and good values. They help each other, and they grow with you when AI changes.", "AI Fluency គឺជាការរួមបញ្ចូលគ្នារវាងជំនាញ ចំណេះដឹង និងគុណធម៌ល្អ។ ចំណុចទាំងនេះជួយជំរុញគ្នាទៅវិញទៅមក ហើយវានឹងរីកចម្រើនទៅតាមអ្នក នៅពេលដែល AI មានការផ្លាស់ប្តូរ។"],
        ["You get good results without losing time, you are honest, and you keep private information safe, both yours and other people's.", "អ្នកទទួលបានលទ្ធផលល្អដោយមិនខាតបង់ពេលវេលា អ្នកមានភាពស្មោះត្រង់ ហើយអ្នកចេះរក្សាព័ត៌មានឯកជនឱ្យមានសុវត្ថិភាព ទាំងព័ត៌មានរបស់អ្នក និងរបស់អ្នកដទៃ។"],
      ],
    }, {
      title: ["Three ways to work with AI", "របៀបធ្វើការជាមួយ AI ចំនួនបី"],
      text: [
        ["People work with AI in three main ways.", "មនុស្សយើងធ្វើការជាមួយ AI តាមរបៀបសំខាន់ៗចំនួនបី។"],
      ],
    }, {
      title: ["Automation: AI does one clear task for you.", "Automation៖ AI ធ្វើកិច្ចការជាក់លាក់មួយជំនួសអ្នក។"],
      text: [
        ["Example: you ask AI to translate a customer's email into Khmer.", "ឧទាហរណ៍៖ អ្នកស្នើឱ្យ AI បកប្រែអ៊ីមែលរបស់អតិថិជនមកជាភាសាខ្មែរ។"],
        ["This works well when you know exactly what you want. It is harder when you are not sure yet.", "វិធីនេះមានប្រសិទ្ធភាពល្អ នៅពេលដែលអ្នកដឹងច្បាស់ពីអ្វីដែលអ្នកចង់បាន។ ប៉ុន្តែវានឹងពិបាកបន្តិច ប្រសិនបើអ្នកមិនទាន់ច្បាស់លាស់។"],
      ],
    }, {
      title: ["Augmentation: you and AI think and work together, like partners.", "Augmentation៖ អ្នក និង AI រួមគ្នាគិត និងធ្វើការជាមួយគ្នា ដូចជាដៃគូសហការ។"],
      text: [
        ["Example: one sewing line is slow. You tell AI what you see, and AI gives some ideas. You choose one, try it, and then talk with AI again about the result.", "ឧទាហរណ៍៖ ខ្សែសង្វាក់ដេរមួយដើរយឺត។ អ្នកប្រាប់ AI ពីអ្វីដែលអ្នកបានឃើញ ហើយ AI ជួយផ្តល់គំនិតខ្លះៗ។ អ្នកជ្រើសរើសយកគំនិតមួយទៅសាកល្បង រួចហើយពិភាក្សាជាមួយ AI ម្តងទៀតអំពីលទ្ធផល។"],
        ["AI does not do your work for you here. It helps you do your work better.", "AI មិនធ្វើការជំនួសអ្នកទេនៅទីនេះ។ វាជួយអ្នកឱ្យធ្វើការបានល្អជាងមុន។"],
        ["This works best when there is no easy answer and you need to try different ideas.", "វិធីនេះល្អបំផុត ពេលគ្មានចម្លើយងាយស្រួល ហើយអ្នកត្រូវសាកល្បងគំនិតផ្សេងៗ។"],
      ],
    }, {
      title: ["Agency: AI works by itself for you, and follows the rules you set.", "Agency៖ AI ធ្វើការដោយខ្លួនឯងសម្រាប់អ្នក ហើយធ្វើតាមច្បាប់ដែលអ្នកកំណត់។"],
      text: [
        ["Example: every morning, AI reads the new emails from customers, puts the urgent ones first and prepares a draft answer. You check the answer before it is sent.", "ឧទាហរណ៍៖ រៀងរាល់ព្រឹក AI អានអ៊ីមែលថ្មីពីអតិថិជន ដាក់អ៊ីមែលបន្ទាន់នៅខាងលើ និងរៀបចំសេចក្តីព្រាងចម្លើយ។ អ្នកពិនិត្យចម្លើយមុនពេលផ្ញើ។"],
        ["You do not tell AI every small step. You decide what AI must know and how it must behave.", "អ្នកមិនប្រាប់ AI គ្រប់ជំហានតូចៗទេ។ អ្នកសម្រេចថា AI ត្រូវដឹងអ្វីខ្លះ និងត្រូវប្រព្រឹត្តយ៉ាងដូចម្តេច។"],
      ],
    }, {
      title: ["Which way is the best?", "តើវិធីណាល្អជាងគេ?"],
      text: [
        ["No way is always the best. Choose the one that fits the work. You can also use all three in one project.", "គ្មានវិធីណាល្អជារៀងរហូតទេ។ សូមជ្រើសរើសវិធីដែលសមនឹងការងារ។ អ្នកក៏អាចប្រើទាំងបីក្នុងគម្រោងតែមួយផងដែរ។"],
        ["Example: a garment factory wants fewer sewing defects.", "ឧទាហរណ៍៖ រោងចក្រកាត់ដេរចង់កាត់បន្ថយកំហុសដេរ។"],
      ],
      list: [
        ["Automation: AI makes one table from all the quality reports.", "Automation៖ AI បង្កើតតារាងតែមួយពីរបាយការណ៍គុណភាពទាំងអស់។"],
        ["Augmentation: you and AI look for the causes together.", "Augmentation៖ អ្នក និង AI ស្វែងរកមូលហេតុជាមួយគ្នា។"],
        ["Agency: AI checks the new reports every day and tells you when defects go up.", "Agency៖ AI ពិនិត្យរបាយការណ៍ថ្មីរៀងរាល់ថ្ងៃ ហើយប្រាប់អ្នកពេលកំហុសកើនឡើង។"],
      ],
    }],
    quiz: [{
      q: ["What is Automation?", "តើ Automation គឺជាអ្វី?"],
      a: [
        ["AI completes a specific task, based on your instructions.", "AI បំពេញកិច្ចការជាក់លាក់មួយ ដោយផ្អែកលើការណែនាំរបស់អ្នក។"],
        ["AI does half of the task and asks you to do the rest.", "AI ធ្វើកិច្ចការពាក់កណ្តាល ហើយសុំឱ្យអ្នកធ្វើផ្នែកដែលនៅសល់។"],
      ],
      right: 0,
      hint: ["Not quite. In Automation, you give clear instructions and AI finishes the task. Please try again.", "មិនទាន់ត្រូវទេ។ ក្នុង Automation អ្នកផ្តល់ការណែនាំយ៉ាងច្បាស់លាស់ ហើយ AI ជាអ្នកបញ្ចប់កិច្ចការនោះ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is Augmentation?", "តើ Augmentation គឺជាអ្វី?"],
      a: [
        ["AI does the whole task and makes the decisions by itself.", "AI ធ្វើការងារទាំងមូល និងធ្វើការសម្រេចចិត្តដោយខ្លួនឯង។"],
        ["You and AI discuss the task and work on it together.", "អ្នក និង AI ពិភាក្សាអំពីការងារ និងធ្វើវារួមគ្នា។"],
      ],
      right: 1,
      hint: ["Not quite. When AI works by itself, that is Agency. In Augmentation, you and AI think and work together. Please try again.", "មិនទាន់ត្រឹមត្រូវទេ។ នៅពេលដែល AI ធ្វើការដោយខ្លួនឯង នោះគឺជា Agency។ ចំណែកនៅក្នុង Augmentation អ្នក និង AI គិត និងធ្វើការរួមគ្នា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is Agency?", "តើ Agency គឺជាអ្វី?"],
      a: [
        ["AI works by itself on the tasks you give it. You decide what it must know and how it must behave.", "AI ធ្វើការដោយខ្លួនឯងលើកិច្ចការដែលអ្នកប្រគល់ឱ្យ។ អ្នកជាអ្នកកំណត់ថាវាត្រូវដឹងអ្វីខ្លះ និងត្រូវប្រព្រឹត្តយ៉ាងដូចម្តេច។"],
        ["AI chats with you about the task, and together you decide what to do next.", "AI ជជែកជាមួយអ្នកអំពីកិច្ចការ ហើយអ្នកទាំងពីរសម្រេចចិត្តរួមគ្នាថាត្រូវធ្វើអ្វីបន្ត។"],
      ],
      right: 0,
      hint: ["Not quite. When you and AI talk and decide together, that is Augmentation. In Agency, AI works by itself and follows the rules you set. Please try again.", "មិនទាន់ត្រឹមត្រូវទេ។ នៅពេលដែលអ្នក និង AI ពិភាក្សា និងសម្រេចចិត្តរួមគ្នា នោះគឺជា Augmentation។ ចំណែកនៅក្នុង Agency AI ធ្វើការដោយខ្លួនឯង និងធ្វើតាមច្បាប់ដែលអ្នកបានកំណត់។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291876": {
    about: ["The 4D Framework is four skills that help you work well with AI. The name of each skill starts with D.", "4D Framework គឺជាជំនាញទាំងបួនដែលជួយអ្នកឱ្យធ្វើការជាមួយ AI បានល្អ។ ឈ្មោះនៃជំនាញនីមួយៗចាប់ផ្តើមដោយអក្សរ D។"],
    parts: [{
      title: ["Delegation: who does what", "Delegation៖ នរណាធ្វើអ្វី"],
      text: [
        ["Before you start, decide which work is yours and which work goes to AI.", "មុនពេលចាប់ផ្តើម សូមសម្រេចថាតើការងារណាជារបស់អ្នក និងការងារណាប្រគល់ឱ្យ AI។"],
      ],
      list: [
        ["Know your goal and the problem.", "ស្គាល់គោលដៅ និងបញ្ហារបស់អ្នក។"],
        ["Know what AI does well and what it does badly.", "ដឹងថា AI ធ្វើអ្វីបានល្អ និងធ្វើអ្វីបានមិនល្អ។"],
        ["Then divide the work between you and AI.", "បន្ទាប់មក បែងចែកការងាររវាងអ្នក និង AI។"],
      ],
    }, {
      text: [
        ["Example: AI reads 200 quality reports and finds the patterns. You discuss them with AI. Then you decide what to change on the sewing line.", "ឧទាហរណ៍៖ AI អានរបាយការណ៍គុណភាពចំនួន ២០០ ហើយស្វែងរកបញ្ហាដែលកើតឡើងញឹកញាប់។ អ្នកពិភាក្សាអំពីបញ្ហាទាំងនោះជាមួយ AI។ បន្ទាប់មក អ្នកសម្រេចចិត្តថាតើត្រូវផ្លាស់ប្តូរអ្វីនៅខ្សែសង្វាក់ដេរ។"],
      ],
    }, {
      title: ["Description: tell AI clearly", "Description៖ ប្រាប់ AI ឱ្យបានច្បាស់លាស់"],
      text: [
        ["A short request such as \"Write a report\" is not enough. Tell AI four things.", "សំណើខ្លីៗដូចជា «សរសេររបាយការណ៍មួយ» គឺមិនគ្រប់គ្រាន់ទេ។ សូមប្រាប់ AI នូវចំណុចបួន។"],
      ],
      list: [
        ["The result: what you want, and in what form.", "លទ្ធផល៖ អ្វីដែលអ្នកចង់បាន និងក្នុងទម្រង់បែបណា។"],
        ["The way of working: how AI should do the task.", "របៀបធ្វើការ៖ របៀបដែល AI គួរអនុវត្តភារកិច្ចនោះ។"],
        ["The background: what AI needs to know.", "សាវតារ៖ អ្វីដែល AI ត្រូវដឹង។"],
        ["The tone: how AI should speak to you.", "សំនៀង៖ របៀបដែល AI គួរនិយាយមកកាន់អ្នក។"],
      ],
    }, {
      text: [
        ["Example: \"Write a one-page report on last week's sewing defects for the factory manager. Use my table. Show the three biggest problems. Use simple words.\"", "ឧទាហរណ៍៖ «សរសេររបាយការណ៍មួយទំព័រអំពីកំហុសដេរកាលពីសប្តាហ៍មុនជូនអ្នកគ្រប់គ្រងរោងចក្រ។ ប្រើតារាងរបស់ខ្ញុំ។ បង្ហាញបញ្ហាធំបំផុតទាំងបី។ ប្រើពាក្យសាមញ្ញៗ។»"],
        ["When you study, ask AI for hints, not for the answer.", "ពេលអ្នកសិក្សា សូមសុំតម្រុយពី AI កុំសុំចម្លើយ។"],
      ],
    }, {
      title: ["Discernment: check the answer", "Discernment៖ ពិនិត្យចម្លើយ"],
      text: [
        ["AI can sound sure and still be wrong. Check its answer before you use it.", "AI អាចឆ្លើយដោយទំនុកចិត្ត ប៉ុន្តែនៅតែខុស។ សូមពិនិត្យចម្លើយរបស់វាមុនពេលប្រើ។"],
        ["A correct answer may still not fit your business process or what your client asked for. Check that too.", "ចម្លើយដែលត្រឹមត្រូវអាចនៅតែមិនសមស្របនឹងដំណើរការអាជីវកម្មរបស់អ្នក ឬអ្វីដែលអតិថិជនរបស់អ្នកបានស្នើសុំ។ សូមពិនិត្យមើលចំណុចនោះផងដែរ។"],
        ["Example: AI says, \"Add 10 operators to finish on time.\" You know that only 4 machines are free. Tell AI this and ask again.", "ឧទាហរណ៍៖ AI និយាយថា «បន្ថែមកម្មករដេរ ១០ នាក់ ដើម្បីបញ្ចប់ទាន់ពេល»។ អ្នកដឹងថានៅទំនេរតែម៉ាស៊ីន ៤ ប៉ុណ្ណោះ។ សូមប្រាប់ AI អំពីរឿងនេះ ហើយសួរម្តងទៀត។"],
        ["Describe, check, then describe better. You will repeat this many times.", "ពិពណ៌នា ពិនិត្យ រួចពិពណ៌នាឱ្យកាន់តែល្អ។ អ្នកនឹងធ្វើដដែលៗជាច្រើនដង។"],
      ],
      list: [
        ["Are the facts right?", "តើព័ត៌មានត្រឹមត្រូវទេ?"],
        ["Does the thinking make sense?", "តើការគិតសមហេតុផលទេ?"],
        ["Does it fit our company and our customer?", "តើវាស័ក្តិសមនឹងក្រុមហ៊ុន និងអតិថិជនរបស់យើងទេ?"],
        ["Does it help me finish the work?", "តើវាជួយឱ្យខ្ញុំបញ្ចប់ការងារទេ?"],
      ],
    }, {
      title: ["Diligence: use AI responsibly", "Diligence៖ ប្រើ AI ដោយមានការទទួលខុសត្រូវ"],
      text: [
        ["You are responsible for the work you do with AI.", "អ្នកទទួលខុសត្រូវលើការងារដែលអ្នកធ្វើជាមួយ AI។"],
        ["Example: AI helps you sort 100 job applications. You remove private details first, check that every person was treated fairly, and say that AI helped.", "ឧទាហរណ៍៖ AI ជួយអ្នកតម្រៀបពាក្យសុំការងារចំនួន ១០០។ អ្នកដកព័ត៌មានឯកជនចេញជាមុន ពិនិត្យមើលថាបេក្ខជនម្នាក់ៗត្រូវបានប្រព្រឹត្តដោយយុត្តិធម៌ ហើយប្រាប់ថា AI បានជួយ។"],
      ],
      list: [
        ["Be fair to everyone.", "ត្រូវមានយុត្តិធម៌ចំពោះមនុស្សគ្រប់គ្នា។"],
        ["Follow the rules and laws.", "គោរពតាមបទប្បញ្ញត្តិ និងច្បាប់។"],
        ["Check the facts before an important decision.", "ពិនិត្យព័ត៌មានមុនពេលធ្វើការសម្រេចចិត្តសំខាន់។"],
        ["Never put client data in public or show private data to other users.", "មិនត្រូវដាក់ទិន្នន័យរបស់អតិថិជនជាសាធារណៈ ឬបង្ហាញទិន្នន័យឯកជនទៅកាន់អ្នកប្រើប្រាស់ផ្សេងទៀតឡើយ។"],
        ["Tell people that AI helped you.", "ប្រាប់មនុស្សថា AI បានជួយអ្នក។"],
        ["Take responsibility for the finished work.", "ទទួលខុសត្រូវលើការងារដែលបានបញ្ចប់។"],
      ],
    }],
    remember: [
      ["Delegation: decide who does what.", "Delegation៖ សម្រេចថានរណាធ្វើអ្វី។"],
      ["Description: tell AI clearly.", "Description៖ ប្រាប់ AI ឱ្យបានច្បាស់លាស់។"],
      ["Discernment: check the answer.", "Discernment៖ ពិនិត្យចម្លើយ។"],
      ["Diligence: use AI responsibly.", "Diligence៖ ប្រើ AI ដោយមានការទទួលខុសត្រូវ។"],
      ["AI tools will change, but these four skills will stay useful.", "ឧបករណ៍ AI នឹងផ្លាស់ប្តូរ ប៉ុន្តែជំនាញទាំងបួននេះនឹងនៅតែមានប្រយោជន៍។"],
    ],
    exercise: ["Choose one task from your work or your studies. Write one line for each D: what AI does and what you do, what you will tell AI, what you will check, and how you will use AI responsibly.", "ជ្រើសរើសភារកិច្ចមួយពីការងារ ឬការសិក្សារបស់អ្នក។ សរសេរមួយបន្ទាត់សម្រាប់ D នីមួយៗ៖ អ្វីដែល AI ធ្វើ និងអ្វីដែលអ្នកធ្វើ អ្វីដែលអ្នកនឹងប្រាប់ AI អ្វីដែលអ្នកនឹងពិនិត្យ និងរបៀបដែលអ្នកនឹងប្រើ AI ដោយមានការទទួលខុសត្រូវ។"],
    quiz: [{
      q: ["What is the right approach to AI?", "តើវិធីសាស្រ្តត្រឹមត្រូវចំពោះ AI គឺជាអ្វី?"],
      a: [
        ["Efficient and safe", "Efficient (សន្សំសំចៃ) និង Safe (មានសុវត្ថិភាព)"],
        ["Effective, efficient, ethical and safe", "Effective (មានប្រសិទ្ធភាព), Efficient (សន្សំសំចៃ), Ethical (មានក្រមសីលធម៌) និង Safe (មានសុវត្ថិភាព)"],
        ["Effective, correct and safe", "Effective (មានប្រសិទ្ធភាព), Correct (ត្រឹមត្រូវ) និង Safe (មានសុវត្ថិភាព)"],
      ],
      right: 1,
      hint: ["Not yet. One answer has all four main things from the first lesson. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ចម្លើយមួយមានចំណុចសំខាន់ទាំងបួនពីមេរៀនទីមួយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which four skills do you need to work well with AI?", "តើអ្នកត្រូវការជំនាញទាំងបួនណាខ្លះ ដើម្បីធ្វើការជាមួយ AI បានល្អ?"],
      a: [
        ["Delegation, Effective, Discernment and Description", "Delegation, Effective, Discernment និង Description"],
        ["Description, Delegation, Safe and Ethical", "Description, Delegation, Safe និង Ethical"],
        ["Delegation, Description, Discernment and Diligence", "Delegation, Description, Discernment និង Diligence"],
      ],
      right: 2,
      hint: ["Not yet. The names of all four skills start with D. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ឈ្មោះនៃជំនាញទាំងបួនចាប់ផ្តើមដោយអក្សរ D។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Delegation means planning which work AI does and which work a person does. Is this correct or wrong?", "Delegation មានន័យថាការរៀបចំផែនការថាតើការងារណាដែល AI ធ្វើ និងការងារណាដែលមនុស្សធ្វើ។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Correct", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. Delegation is about who does what. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Delegation គឺទាក់ទងនឹងនរណាធ្វើអ្វី។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Description means communicating clearly with AI. You prepare your goal, the background and the form of the result before you write the prompt. Is this correct or wrong?", "Description មានន័យថាការប្រាស្រ័យទាក់ទងយ៉ាងច្បាស់លាស់ជាមួយ AI។ អ្នករៀបចំគោលដៅ ព័ត៌មានដែល AI ត្រូវដឹង និងទម្រង់លទ្ធផល មុនពេលអ្នកសរសេរ prompt។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Correct", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. AI works better when you prepare first and tell it clearly what you need. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI ដំណើរការបានកាន់តែល្អ នៅពេលអ្នករៀបចំជាមុន និងប្រាប់វាឱ្យច្បាស់ពីអ្វីដែលអ្នកត្រូវការ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI gave you a correct answer. Will your client accept it?", "AI បានផ្តល់ចម្លើយត្រឹមត្រូវដល់អ្នក។ តើអតិថិជនរបស់អ្នកនឹងទទួលយកវាដែរឬទេ?"],
      a: [["Yes", "បាទ/ចាស"], ["No", "ទេ"], ["Maybe", "ប្រហែលជា"]],
      right: 2,
      hint: ["Not yet. A correct answer may still not fit your business process or what the client asked for. Check it first. This is Discernment. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ចម្លើយដែលត្រឹមត្រូវអាចនៅតែមិនសមស្របនឹងដំណើរការអាជីវកម្មរបស់អ្នក ឬអ្វីដែលអតិថិជនបានស្នើសុំ។ សូមពិនិត្យមើលវាជាមុនសិន។ នេះគឺជា Discernment។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Diligence means you use AI responsibly: you follow the rules and laws, you do not put client data in public, and you do not show private data to other users. Is this correct or wrong?", "Diligence មានន័យថាអ្នកប្រើប្រាស់ AI ប្រកបដោយការទទួលខុសត្រូវ៖ អ្នកគោរពតាមបទប្បញ្ញត្តិ និងច្បាប់ អ្នកមិនដាក់ទិន្នន័យរបស់អតិថិជនជាសាធារណៈ ហើយអ្នកមិនបង្ហាញទិន្នន័យឯកជនទៅកាន់អ្នកប្រើប្រាស់ផ្សេងទៀត។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Correct", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. You are responsible for following the rules and for protecting client data and private data. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្នកមានកាតព្វកិច្ចគោរពតាមបទប្បញ្ញត្តិ និងការពារទិន្នន័យរបស់អតិថិជនព្រមទាំងទិន្នន័យឯកជន។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
};

/** The questions by lesson number, and the keys that record a right answer. */
export const QUIZZES: Record<string, Quiz[]> = Object.fromEntries(Object.entries(OUR_LESSONS).flatMap(([id, l]) => (l.quiz ? [[id, l.quiz]] : [])));
export const QUIZ_KEYS = Object.keys(QUIZZES).map((id) => `q${id}`);
