/* Our own version of single lessons on Anthropic's portal, in simple English and Khmer. The key is the portal's lesson
 * number, as in lib/exam-plan.ts. A lesson listed here gets an "Our lesson" button in the study plan and its own page at
 * /claude-exam/training/<number>; a lesson that is not here shows only Anthropic's link.
 *
 * Our words and our examples: never a copy or a translation of Anthropic's lesson. The Khmer is made with Gemini; students
 * check it while they learn and report wrong words on Telegram (Gamini, 2026-12-31). */
import type { Pair } from "@/lib/exam-training";
import type { Lesson } from "./lessons";
import { NOTEBOOK, PYTHON_GUIDE } from "./notebook-lesson";

/** One question with one right answer, `right` counted from 0. The hint shows after a wrong answer. */
export type Quiz = { q: Pair; a: Pair[]; right: number; hint: Pair };
/** `note` is Texlink speaking to the student: words that are not in Anthropic's lesson. `video` is our own short
 * video after the reading, the address of the English and of the Khmer file. `quiz` comes last: see quiz.tsx.
 * The order on the page is reading, video, questions, next lesson (Gamini, 2026-12-31). */
/** The questions at the end of the course: `count` of them, mixed from the lessons in `from`, at least one of each. */
export type FinalQuiz = { title: Pair; text: Pair; count: number; from: string[] };
export type OurLesson = Lesson & { about: Pair; note?: Pair[]; video?: Pair; quiz?: Quiz[]; finalQuiz?: FinalQuiz };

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
  "291879": {
    about: ["Generative AI makes new things, such as text, pictures and code. In this lesson you learn how it works.", "Generative AI បង្កើតអ្វីថ្មី ដូចជាអត្ថបទ រូបភាព និងកូដ។ ក្នុងមេរៀននេះ អ្នករៀនអំពីរបៀបដែលវាដំណើរការ។"],
    parts: [{
      words: true,
      title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
      text: [
        ["In this lesson you will meet six English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសប្រាំមួយ ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
        ["These words explain how AI works inside. They help you work well with AI. You do not need to build them into your app.", "ពាក្យទាំងនេះពន្យល់អំពីរបៀបដែល AI ដំណើរការនៅខាងក្នុង។ វាជួយអ្នកឱ្យធ្វើការជាមួយ AI បានល្អ។ អ្នកមិនចាំបាច់បញ្ចូលវាទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
      ],
      list: [
        ["Generative AI: AI that makes new things, such as text, pictures and code.", "Generative AI៖ AI ដែលបង្កើតអ្វីថ្មី ដូចជាអត្ថបទ រូបភាព និងកូដ។"],
        ["LLM (large language model): an AI that learned from a huge amount of text and can write text. Claude is one example.", "LLM (large language model)៖ AI ដែលបានរៀនពីអត្ថបទច្រើនមហាសាល ហើយអាចសរសេរអត្ថបទបាន។ Claude គឺជាឧទាហរណ៍មួយ។"],
        ["Transformer: a design from 2017 that helps AI keep track of how words connect.", "Transformer៖ ការរចនាពីឆ្នាំ ២០១៧ ដែលជួយ AI ឱ្យតាមដានទំនាក់ទំនងរវាងពាក្យ។"],
        ["Pre-training: the first step. The model reads a huge amount of text and learns to guess the next word.", "Pre-training៖ ជំហានទីមួយ។ ម៉ូដែលអានអត្ថបទច្រើនមហាសាល ហើយរៀនទាយពាក្យបន្ទាប់។"],
        ["Fine-tuning: the second step. The model learns to follow instructions and give helpful answers.", "Fine-tuning៖ ជំហានទីពីរ។ ម៉ូដែលរៀនធ្វើតាមការណែនាំ និងផ្តល់ចម្លើយមានប្រយោជន៍។"],
        ["Context window: all the text the AI can see at one time, like papers on a desk.", "Context window៖ អត្ថបទទាំងអស់ដែល AI អាចមើលឃើញក្នុងពេលតែមួយ ដូចជាក្រដាសនៅលើតុ។"],
      ],
      after: [
        ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
      ],
    }, {
      title: ["Traditional AI and Generative AI", "Traditional AI និង Generative AI"],
      text: [
        ["Traditional AI sorts, checks or predicts. Generative AI makes something new.", "Traditional AI តម្រៀប ពិនិត្យ ឬទស្សន៍ទាយ។ Generative AI បង្កើតអ្វីថ្មី។"],
      ],
      list: [
        ["A fixed rule: an auto-reply in WhatsApp sends the same text every time. This is not AI.", "ក្បួនកំណត់៖ សារឆ្លើយតបស្វ័យប្រវត្តិក្នុង WhatsApp ផ្ញើអត្ថបទដដែលរាល់ដង។ នេះមិនមែនជា AI ទេ។"],
        ["Traditional AI: an email filter decides which email is spam.", "Traditional AI៖ តម្រងអ៊ីមែលកំណត់ថាអ៊ីមែលណាជា spam។"],
        ["Generative AI: it writes a new email from your words.", "Generative AI៖ វាសរសេរអ៊ីមែលថ្មីតាមពាក្យរបស់អ្នក។"],
      ],
    }, {
      text: [
        ["Example: In a factory, Traditional AI can check a photo and say if a seam is good. Generative AI can write the defect report.", "ឧទាហរណ៍៖ នៅរោងចក្រ Traditional AI អាចពិនិត្យរូបថត ហើយប្រាប់ថាថ្នេរល្អឬទេ។ Generative AI អាចសរសេររបាយការណ៍កំហុស។"],
      ],
    }, {
      title: ["Why did it become so good?", "ហេតុអ្វីបានជាវាមានសមត្ថភាពខ្លាំង?"],
      text: [
        ["Three things came together.", "កត្តាបីបានរួមបញ្ចូលគ្នា។"],
      ],
      list: [
        ["A better design (algorithm): in 2017, researchers made the transformer. It keeps track of how words connect, even in a long text.", "ការរចនាល្អជាងមុន (algorithm)៖ នៅឆ្នាំ ២០១៧ អ្នកស្រាវជ្រាវបានបង្កើត transformer។ វាតាមដានទំនាក់ទំនងរវាងពាក្យ ទោះបីក្នុងអត្ថបទវែងក៏ដោយ។"],
        ["A lot of data: websites, code and other text.", "ទិន្នន័យច្រើន៖ គេហទំព័រ កូដ និងអត្ថបទផ្សេងៗ។"],
        ["Strong computing power: many fast chips working together.", "កម្លាំងគណនាខ្លាំង៖ បន្ទះឈីបលឿនៗជាច្រើនធ្វើការរួមគ្នា។"],
      ],
    }, {
      text: [
        ["Bigger models became better, and they gained new abilities.", "ម៉ូដែលកាន់តែធំ កាន់តែល្អ ហើយទទួលបានសមត្ថភាពថ្មីៗ។"],
      ],
    }, {
      title: ["How does the model learn?", "តើម៉ូដែលរៀនដោយរបៀបណា?"],
      text: [
        ["A large language model (LLM), such as Claude, learns in two steps.", "Large language model (LLM) ដូចជា Claude រៀនជាពីរជំហាន។"],
      ],
      list: [
        ["Pre-training: it reads a huge amount of text and learns to guess the next word.", "Pre-training៖ វាអានអត្ថបទច្រើនមហាសាល ហើយរៀនទាយពាក្យបន្ទាប់។"],
        ["Fine-tuning: it learns to follow instructions, give helpful answers and avoid harm. People's feedback helps.", "Fine-tuning៖ វារៀនធ្វើតាមការណែនាំ ផ្តល់ចម្លើយមានប្រយោជន៍ និងចៀសវាងគ្រោះថ្នាក់។ មតិកែលម្អពីមនុស្សជួយវា។"],
      ],
    }, {
      text: [
        ["Example: A new sewing operator first practises for a long time. Then the supervisor says what is good and what is not good.", "ឧទាហរណ៍៖ ជាដំបូង កម្មករដេរថ្មីហាត់អនុវត្តអស់រយៈពេលយូរ។ បន្ទាប់មក ប្រធានក្រុមប្រាប់ថាអ្វីល្អ និងអ្វីមិនល្អ។"],
        ["Another example: an image AI has learned \"cup\" and \"red\" from many pictures. So it can change a white cup into a red cup when you ask for it.", "ឧទាហរណ៍មួយទៀត៖ AI សម្រាប់បង្កើតរូបភាពបានរៀនស្គាល់ «ពែង» និង «ពណ៌ក្រហម» ពីរូបភាពជាច្រើន។ ដូច្នេះ វាអាចប្តូរពែងពណ៌សទៅជាពែងពណ៌ក្រហម ពេលអ្នកស្នើសុំ។"],
      ],
    }, {
      title: ["What happens when you write a prompt?", "តើមានអ្វីកើតឡើងពេលអ្នកសរសេរ prompt?"],
      text: [
        ["The model reads your prompt and writes a new answer, one small piece at a time. It is not a database with ready answers.", "ម៉ូដែលអាន prompt របស់អ្នក ហើយសរសេរចម្លើយថ្មីម្តងបន្តិចៗ។ វាមិនមែនជា database ដែលមានចម្លើយស្រាប់ទេ។"],
        ["So an answer can sound good and still be wrong. Always check it.", "ដូច្នេះ ចម្លើយអាចហាក់ដូចជាល្អ ប៉ុន្តែនៅតែខុស។ សូមពិនិត្យជានិច្ច។"],
        ["You can show two or three examples in your prompt. The model follows them without new training.", "អ្នកអាចបង្ហាញឧទាហរណ៍ពីរ ឬបីក្នុង prompt របស់អ្នក។ ម៉ូដែលធ្វើតាមឧទាហរណ៍ទាំងនោះ ដោយមិនចាំបាច់ហ្វឹកហាត់ថ្មីទេ។"],
      ],
    }, {
      title: ["The context window: the working memory", "Context window៖ ការចងចាំពេលធ្វើការ"],
      text: [
        ["The context window is like a desk. The model can only use the papers on the desk: your prompts, its answers and your files.", "Context window ដូចជាតុធ្វើការមួយ។ ម៉ូដែលអាចប្រើបានតែឯកសារដែលនៅលើតុ៖ prompt របស់អ្នក ចម្លើយរបស់វា និងឯកសាររបស់អ្នក។"],
        ["The desk is big, but it has a limit. Give only what the job needs.", "តុនេះធំ ប៉ុន្តែមានកម្រិត។ សូមផ្តល់តែអ្វីដែលការងារត្រូវការ។"],
        ["If something is missing, give it to the model, or use a tool such as web search.", "បើខ្វះអ្វីមួយ សូមផ្តល់វាឱ្យម៉ូដែល ឬប្រើឧបករណ៍ដូចជាការស្វែងរកលើអ៊ីនធឺណិត។"],
      ],
    }],
    remember: [
      ["Generative AI makes new things from the patterns it has learned.", "Generative AI បង្កើតអ្វីថ្មីពីលំនាំដែលវាបានរៀន។"],
      ["Training is what the model learned before. The context window is what it can see now.", "ការហ្វឹកហាត់គឺជាអ្វីដែលម៉ូដែលបានរៀនពីមុន។ Context window គឺជាអ្វីដែលវាអាចមើលឃើញឥឡូវនេះ។"],
      ["Your prompt guides one conversation. It does not train the model.", "Prompt របស់អ្នកដឹកនាំការសន្ទនាមួយ។ វាមិនហ្វឹកហាត់ម៉ូដែលទេ។"],
    ],
    exercise: ["Ask an AI chat to write a short message to a customer. Then give it two examples of your own style and ask again. What changed? Do not use real names.", "សុំឱ្យ AI chat សរសេរសារខ្លីមួយទៅអតិថិជន។ បន្ទាប់មក ផ្តល់ឧទាហរណ៍ពីរអំពីរបៀបសរសេររបស់អ្នក ហើយសុំម្តងទៀត។ តើមានអ្វីផ្លាស់ប្តូរ? កុំប្រើឈ្មោះពិត។"],
    quiz: [{
      q: ["Which one is Traditional AI?", "តើមួយណាជា Traditional AI?"],
      a: [
        ["Ask Gemini to create an image of you.", "សុំឱ្យ Gemini បង្កើតរូបភាពរបស់អ្នក។"],
        ["Sort your emails: spam or not spam.", "តម្រៀបអ៊ីមែលរបស់អ្នក៖ ជា spam ឬមិនមែន។"],
        ["Ask AI to write a reply to a customer's question.", "សុំឱ្យ AI សរសេរចម្លើយតបទៅសំណួររបស់អតិថិជន។"],
      ],
      right: 1,
      hint: ["Not yet. Traditional AI sorts or checks. It does not make something new. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Traditional AI តម្រៀប ឬពិនិត្យ។ វាមិនបង្កើតអ្វីថ្មីទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What helped AI move from Traditional AI to Generative AI?", "តើអ្វីបានជួយ AI ឱ្យផ្លាស់ពី Traditional AI ទៅ Generative AI?"],
      a: [
        ["Buying a MacBook Pro", "ការទិញ MacBook Pro"],
        ["Buying one NVIDIA graphics card", "ការទិញកាតក្រាហ្វិក NVIDIA មួយ"],
        ["A new design called the transformer", "ការរចនាថ្មីមួយឈ្មោះ transformer"],
      ],
      right: 2,
      hint: ["Not yet. Think about the new design from 2017. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីការរចនាថ្មីពីឆ្នាំ ២០១៧។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which three things made Generative AI possible?", "តើកត្តាបីណាដែលធ្វើឱ្យ Generative AI កើតមាន?"],
      a: [
        ["Algorithms, data and computing power", "Algorithm ទិន្នន័យ និងកម្លាំងគណនា"],
        ["Delegation, Diligence and ethics", "Delegation, Diligence និងក្រមសីលធម៌"],
        ["Data, computing power and government rules", "ទិន្នន័យ កម្លាំងគណនា និងបទប្បញ្ញត្តិរបស់រដ្ឋាភិបាល"],
      ],
      right: 0,
      hint: ["Not yet. Think of the design, the text the model reads, and the computers. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីការរចនា អត្ថបទដែលម៉ូដែលអាន និងកុំព្យូទ័រ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["An LLM learns from public data and from books that were made digital. Is this right or wrong?", "LLM រៀនពីទិន្នន័យសាធារណៈ និងសៀវភៅដែលបានបម្លែងជាទម្រង់ឌីជីថល។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. An LLM can learn from public data, and from books when they are in digital form. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ LLM អាចរៀនពីទិន្នន័យសាធារណៈ និងសៀវភៅ នៅពេលដែលវាមានជាទម្រង់ឌីជីថល។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["In pre-training, Claude reads a huge amount of text and learns to guess the next word. Is this right or wrong?", "ក្នុង pre-training Claude អានអត្ថបទច្រើនមហាសាល ហើយរៀនទាយពាក្យបន្ទាប់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. Pre-training comes first: read and guess the next word. Following instructions comes later, in fine-tuning. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Pre-training គឺជាជំហានដំបូង៖ អាន និងទាយពាក្យបន្ទាប់។ ការរៀនធ្វើតាមការណែនាំ គឺនៅជំហានបន្ទាប់ក្នុង fine-tuning។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["An LLM writes by probability: it chooses a word that is likely to come next. Is this right or wrong?", "LLM សរសេរដោយប្រើប្រូបាប៊ីលីតេ៖ វាជ្រើសរើសពាក្យដែលទំនងជាមកបន្ទាប់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. The model learned from many texts which words usually come together. It uses this to choose the next word. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែលបានរៀនពីអត្ថបទជាច្រើនថា ពាក្យណាខ្លះច្រើនតែនៅជាមួយគ្នា។ វាប្រើចំណេះដឹងនេះដើម្បីជ្រើសរើសពាក្យបន្ទាប់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["In fine-tuning, the model learns to follow instructions, give helpful answers and avoid harmful content. Is this right or wrong?", "ក្នុង fine-tuning ម៉ូដែលរៀនធ្វើតាមការណែនាំ ផ្តល់ចម្លើយមានប្រយោជន៍ និងចៀសវាងខ្លឹមសារដែលបង្កគ្រោះថ្នាក់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. Fine-tuning comes after pre-training. The model learns from examples and from people's feedback how to be a good helper. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Fine-tuning ធ្វើឡើងបន្ទាប់ពី pre-training។ ម៉ូដែលរៀនពីឧទាហរណ៍ និងមតិកែលម្អរបស់មនុស្ស ដើម្បីក្លាយជាជំនួយការល្អ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["In fine-tuning, the model learns alone. People's feedback is not used. Is this right or wrong?", "ក្នុង fine-tuning ម៉ូដែលរៀនដោយខ្លួនឯង។ មតិកែលម្អរបស់មនុស្សមិនត្រូវបានប្រើទេ។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 1,
      hint: ["Not yet. People compare the answers and say which one is better. The model learns from this feedback. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ មនុស្សប្រៀបធៀបចម្លើយ ហើយប្រាប់ថាចម្លើយណាល្អជាង។ ម៉ូដែលរៀនពីមតិកែលម្អនេះ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["An AI model can only use a limited amount of text at one time. This limit is called the context window. Yes or no?", "ម៉ូដែល AI អាចប្រើអត្ថបទបានតែក្នុងបរិមាណកំណត់ប៉ុណ្ណោះក្នុងពេលតែមួយ។ ដែនកំណត់នេះហៅថា context window។ តើត្រឹមត្រូវទេ?"],
      a: [["Yes", "បាទ/ចាស"], ["No", "ទេ"]],
      right: 0,
      hint: ["Not yet. Think of the desk: it is big, but it has a limit. Your prompts, the answers and your files are all on it. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតពីតុធ្វើការ៖ វាធំ ប៉ុន្តែមានកំណត់។ Prompt របស់អ្នក ចម្លើយ និងឯកសាររបស់អ្នក សុទ្ធតែដាក់នៅលើតុនោះ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The context window is the data the AI model stored during training. Is this right or wrong?", "Context window គឺជាទិន្នន័យដែលម៉ូដែល AI បានរក្សាទុកក្នុងពេលហ្វឹកហាត់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 1,
      hint: ["Not yet. Training is what the model learned before. The context window is what it can see now, in this conversation. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ការហ្វឹកហាត់គឺជាអ្វីដែលម៉ូដែលបានរៀនពីមុន។ Context window គឺជាអ្វីដែលវាអាចមើលឃើញឥឡូវនេះ ក្នុងការសន្ទនានេះ។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291880": {
    about: ["An LLM can do many things well, but it also has limits. In this lesson you learn both.", "LLM អាចធ្វើការងារច្រើនបានល្អ ប៉ុន្តែវាក៏មានដែនកំណត់ដែរ។ ក្នុងមេរៀននេះ អ្នកនឹងរៀនអំពីទាំងពីរ។"],
    parts: [{
      words: true,
      title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
      text: [
        ["In this lesson you will meet five English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសប្រាំ ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
        ["These words explain how AI works inside. They help you work well with AI. You do not need to build them into your app.", "ពាក្យទាំងនេះពន្យល់អំពីរបៀបដែល AI ដំណើរការនៅខាងក្នុង។ វាជួយអ្នកឱ្យធ្វើការជាមួយ AI បានល្អ។ អ្នកមិនចាំបាច់បញ្ចូលវាទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
      ],
      list: [
        ["LLM (large language model): an AI that learned from a huge amount of text and can write text. Claude is one example.", "LLM (large language model)៖ AI ដែលបានរៀនពីអត្ថបទច្រើនមហាសាល ហើយអាចសរសេរអត្ថបទបាន។ Claude គឺជាឧទាហរណ៍មួយ។"],
        ["Knowledge cutoff: the date when the model's training data ends.", "Knowledge cutoff៖ កាលបរិច្ឆេទដែលទិន្នន័យហ្វឹកហាត់របស់ម៉ូដែលបញ្ចប់។"],
        ["Hallucination: a wrong answer from AI that sounds right.", "Hallucination៖ ចម្លើយខុសពី AI ដែលហាក់ដូចជាត្រឹមត្រូវ។"],
        ["Context window: all the text the AI can see at one time, like papers on a desk.", "Context window៖ អត្ថបទទាំងអស់ដែល AI អាចមើលឃើញក្នុងពេលតែមួយ ដូចជាក្រដាសនៅលើតុ។"],
        ["RAG: the system first finds the right information in your documents, and then the AI answers from it.", "RAG៖ ប្រព័ន្ធស្វែងរកព័ត៌មានត្រឹមត្រូវនៅក្នុងឯកសាររបស់អ្នកជាមុនសិន រួច AI ឆ្លើយតាមព័ត៌មាននោះ។"],
      ],
      after: [
        ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
      ],
    }, {
      title: ["What AI does well", "អ្វីដែល AI ធ្វើបានល្អ"],
      text: [
        ["Think of AI as a new colleague. Learn what it does well and what it does badly.", "សូមគិតថា AI ដូចជាមិត្តរួមការងារថ្មី។ សូមរៀនថាវាធ្វើអ្វីបានល្អ និងធ្វើអ្វីមិនបានល្អ។"],
      ],
      list: [
        ["Language: it writes emails, makes long reports short, translates and explains hard topics.", "ភាសា៖ វាសរសេរអ៊ីមែល សង្ខេបរបាយការណ៍វែងៗ បកប្រែ និងពន្យល់ប្រធានបទពិបាក។"],
        ["Many jobs: the same AI can write a poem and then explain a sales report. It needs no new training.", "ការងារច្រើនប្រភេទ៖ AI ដដែលអាចសរសេរកំណាព្យ រួចពន្យល់របាយការណ៍លក់។ វាមិនត្រូវការហ្វឹកហាត់ថ្មីទេ។"],
        ["Conversation: it can use what you said earlier in the same chat.", "ការសន្ទនា៖ វាអាចប្រើអ្វីដែលអ្នកបាននិយាយពីមុនក្នុង chat ដដែល។"],
        ["Tools: it can search the web or read your files, if the tool is connected.", "ឧបករណ៍៖ វាអាចស្វែងរកលើអ៊ីនធឺណិត ឬអានឯកសាររបស់អ្នក បើឧបករណ៍នោះត្រូវបានភ្ជាប់។"],
      ],
    }, {
      title: ["What AI does badly", "អ្វីដែល AI ធ្វើមិនបានល្អ"],
      text: [
        ["AI has six limits. Check important answers yourself.", "AI មានដែនកំណត់ប្រាំមួយ។ សូមពិនិត្យចម្លើយសំខាន់ៗដោយខ្លួនឯង។"],
      ],
      list: [
        ["Knowledge cutoff: the model does not know new things that happened after its training ended.", "Knowledge cutoff៖ ម៉ូដែលមិនដឹងរឿងថ្មីដែលកើតឡើងក្រោយពេលការហ្វឹកហាត់របស់វាបានបញ្ចប់ទេ។"],
        ["Hallucination: it can give a wrong answer that sounds right.", "Hallucination៖ វាអាចផ្តល់ចម្លើយខុស ដែលហាក់ដូចជាត្រឹមត្រូវ។"],
        ["Context window: it can only use a limited amount of text at one time.", "Context window៖ វាអាចប្រើអត្ថបទបានតែក្នុងបរិមាណកំណត់ក្នុងពេលតែមួយ។"],
        ["Different answers: the same question can get slightly different answers.", "ចម្លើយខុសគ្នា៖ សំណួរដដែលអាចទទួលបានចម្លើយខុសគ្នាបន្តិចបន្តួច។"],
        ["Many steps: it can make mistakes in long maths or logic problems.", "ជំហានច្រើន៖ វាអាចធ្វើខុសក្នុងលំហាត់គណិតវិទ្យា ឬបញ្ហាតក្កវិជ្ជាវែងៗ។"],
        ["No access: it cannot see your data if nobody gives it or connects it.", "គ្មានសិទ្ធិចូលមើល៖ វាមិនអាចឃើញទិន្នន័យរបស់អ្នកទេ បើគ្មាននរណាផ្តល់ ឬភ្ជាប់ទិន្នន័យនោះ។"],
      ],
    }, {
      title: ["What can you do?", "តើអ្នកអាចធ្វើអ្វីបាន?"],
      text: [
        ["Example: You ask which needle the buyer wants. The AI has not seen the buyer's manual, so it may guess. Give it the right page and ask it to answer only from that page.", "ឧទាហរណ៍៖ អ្នកសួរថាអ្នកទិញចង់បានម្ជុលប្រភេទណា។ AI មិនទាន់បានឃើញសៀវភៅណែនាំរបស់អ្នកទិញទេ ដូច្នេះវាអាចស្មាន។ សូមផ្តល់ទំព័រត្រឹមត្រូវឱ្យវា ហើយស្នើឱ្យវាឆ្លើយតែតាមទំព័រនោះ។"],
      ],
      list: [
        ["For new facts, give an official document or use web search. Then check the source.", "សម្រាប់ព័ត៌មានថ្មី សូមផ្តល់ឯកសារផ្លូវការ ឬប្រើការស្វែងរកលើអ៊ីនធឺណិត។ បន្ទាប់មក សូមពិនិត្យប្រភព។"],
        ["For exact sums, use normal software or a calculator tool.", "សម្រាប់ការគណនាដែលត្រូវការភាពត្រឹមត្រូវ សូមប្រើកម្មវិធីធម្មតា ឬឧបករណ៍គណនា។"],
        ["For hard problems, ask the AI to think step by step and show its steps.", "សម្រាប់បញ្ហាពិបាក សូមស្នើឱ្យ AI គិតម្តងមួយជំហានៗ ហើយបង្ហាញជំហានរបស់វា។"],
        ["Allow the AI to say \"I don't know\".", "សូមអនុញ្ញាតឱ្យ AI ឆ្លើយថា «ខ្ញុំមិនដឹងទេ»។"],
      ],
    }, {
      title: ["People and AI together", "មនុស្ស និង AI ធ្វើការរួមគ្នា"],
      text: [
        ["Some limits are becoming smaller. For example, with RAG the system first finds the right information in your documents, and then the AI answers from it.", "ដែនកំណត់ខ្លះកំពុងថយចុះ។ ឧទាហរណ៍ ជាមួយ RAG ប្រព័ន្ធស្វែងរកព័ត៌មានត្រឹមត្រូវក្នុងឯកសាររបស់អ្នកជាមុនសិន រួច AI ឆ្លើយតាមព័ត៌មាននោះ។"],
      ],
      list: [
        ["People bring critical thinking, judgment, creativity and care for what is right.", "មនុស្សផ្តល់ការគិតពិចារណា ការវិនិច្ឆ័យ ភាពច្នៃប្រឌិត និងការយកចិត្តទុកដាក់លើអ្វីដែលត្រឹមត្រូវ។"],
        ["AI brings speed, large-scale work, finding patterns and processing a lot of information.", "AI ផ្តល់ល្បឿន ការងារទ្រង់ទ្រាយធំ ការរកលំនាំ និងការដំណើរការព័ត៌មានច្រើន។"],
      ],
    }],
    remember: [
      ["An answer that sounds sure can still be wrong.", "ចម្លើយដែលហាក់ដូចជាប្រាកដ ក៏អាចខុសដែរ។"],
      ["If information is missing, give it to the AI or connect a tool.", "បើខ្វះព័ត៌មាន សូមផ្តល់ព័ត៌មាននោះឱ្យ AI ឬភ្ជាប់ឧបករណ៍។"],
      ["People make the final decision.", "មនុស្សជាអ្នកធ្វើការសម្រេចចិត្តចុងក្រោយ។"],
    ],
    exercise: ["Ask an AI chat a question about your own town or school, where you know the answer. What is right? What is wrong or made up? Do not share private information.", "សូមសួរ AI chat អំពីស្រុកកំណើត ឬសាលារបស់អ្នក ដែលអ្នកដឹងចម្លើយ។ តើអ្វីត្រឹមត្រូវ? តើអ្វីខុស ឬប្រឌិត? កុំចែករំលែកព័ត៌មានផ្ទាល់ខ្លួន។"],
    quiz: [{
      q: ["Which job does an LLM do very well?", "តើ LLM ធ្វើការងារណាបានល្អណាស់?"],
      a: [
        ["Make a long report into a short summary", "សង្ខេបរបាយការណ៍វែងឱ្យខ្លី"],
        ["Know today's news without any tool", "ដឹងព័ត៌មានថ្ងៃនេះ ដោយគ្មានឧបករណ៍ណាមួយ"],
        ["Promise that every fact is correct", "ធានាថាព័ត៌មានទាំងអស់សុទ្ធតែត្រឹមត្រូវ"],
      ],
      right: 0,
      hint: ["Not yet. Think of language work. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីការងារភាសា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The same AI model can write a poem and then explain a sales report, without new training. Is this right or wrong?", "ម៉ូដែល AI ដដែលអាចសរសេរកំណាព្យ រួចពន្យល់របាយការណ៍លក់ ដោយមិនចាំបាច់ហ្វឹកហាត់ថ្មី។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 0,
      hint: ["Not yet. One model can do many different jobs. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែលតែមួយអាចធ្វើការងារខុសៗគ្នាជាច្រើន។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["In a new chat, the AI always remembers what you said in the old chat. Is this right or wrong?", "ក្នុង chat ថ្មី AI តែងតែចាំអ្វីដែលអ្នកបាននិយាយក្នុង chat ចាស់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [["Right", "ត្រឹមត្រូវ"], ["Wrong", "ខុស"]],
      right: 1,
      hint: ["Not yet. A new chat normally starts empty. Tell the AI again what it needs to know. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ជាធម្មតា chat ថ្មីចាប់ផ្តើមដោយគ្មានព័ត៌មានអ្វីទេ។ សូមប្រាប់ AI ម្តងទៀតនូវអ្វីដែលវាត្រូវដឹង។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is the knowledge cutoff?", "តើ knowledge cutoff គឺជាអ្វី?"],
      a: [
        ["The date your account ends", "កាលបរិច្ឆេទដែលគណនីរបស់អ្នកផុតកំណត់"],
        ["The longest answer the AI can write", "ចម្លើយវែងបំផុតដែល AI អាចសរសេរ"],
        ["The date after which the model has no training data", "កាលបរិច្ឆេទដែលម៉ូដែលគ្មានទិន្នន័យហ្វឹកហាត់បន្ទាប់ពីនោះ"],
      ],
      right: 2,
      hint: ["Not yet. Think about when the training ended. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីពេលដែលការហ្វឹកហាត់បានបញ្ចប់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You need this month's minimum wage. What should you do?", "អ្នកត្រូវការដឹងប្រាក់ឈ្នួលអប្បបរមាសម្រាប់ខែនេះ។ តើអ្នកគួរធ្វើអ្វី?"],
      a: [
        ["Trust the first answer", "ជឿចម្លើយដំបូង"],
        ["Give the AI the official document, or let it search the web and check the source", "ផ្តល់ឯកសារផ្លូវការឱ្យ AI ឬឱ្យវាស្វែងរកលើអ៊ីនធឺណិត ហើយពិនិត្យប្រភព"],
        ["Ask the same question three times", "សួរសំណួរដដែលបីដង"],
      ],
      right: 1,
      hint: ["Not yet. The model may only know an old number. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែលអាចដឹងតែតួលេខចាស់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is a hallucination?", "តើ hallucination គឺជាអ្វី?"],
      a: [
        ["The AI answers slowly", "AI ឆ្លើយយឺត"],
        ["The AI says \"I don't know\"", "AI ឆ្លើយថា «ខ្ញុំមិនដឹងទេ»"],
        ["The AI gives a wrong answer that sounds right", "AI ផ្តល់ចម្លើយខុស ដែលហាក់ដូចជាត្រឹមត្រូវ"],
      ],
      right: 2,
      hint: ["Not yet. The answer sounds good, but it is not true. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ចម្លើយនោះហាក់ដូចជាល្អ ប៉ុន្តែមិនមែនជាការពិតទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You ask an LLM the same question twice. What can happen?", "អ្នកសួរ LLM នូវសំណួរដដែលពីរដង។ តើអាចមានអ្វីកើតឡើង?"],
      a: [
        ["You always get exactly the same words", "អ្នកតែងតែទទួលបានពាក្យដូចគ្នាទាំងស្រុង"],
        ["You can get slightly different answers", "អ្នកអាចទទួលបានចម្លើយខុសគ្នាបន្តិចបន្តួច"],
        ["The AI refuses to answer the second time", "AI បដិសេធមិនឆ្លើយនៅលើកទីពីរ"],
      ],
      right: 1,
      hint: ["Not yet. The model chooses words by probability. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែលជ្រើសរើសពាក្យដោយប្រើប្រូបាប៊ីលីតេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You need the total wages for 500 workers. What is the safest way?", "អ្នកត្រូវការប្រាក់ឈ្នួលសរុបសម្រាប់កម្មករ ៥០០ នាក់។ តើវិធីណាមានសុវត្ថិភាពបំផុត?"],
      a: [
        ["Let normal software or a calculator tool do the sum, then check it", "ឱ្យកម្មវិធីធម្មតា ឬឧបករណ៍គណនាបូកសរុប រួចពិនិត្យលទ្ធផល"],
        ["Ask the AI to guess the total", "ស្នើឱ្យ AI ស្មានចំនួនសរុប"],
        ["Ask the AI to answer faster", "ស្នើឱ្យ AI ឆ្លើយលឿនជាងមុន"],
      ],
      right: 0,
      hint: ["Not yet. Wages must be exact. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ប្រាក់ឈ្នួលត្រូវតែគណនាឱ្យត្រឹមត្រូវ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What helps an AI with a hard problem that has many steps?", "តើអ្វីជួយ AI ដោះស្រាយបញ្ហាពិបាកដែលមានជំហានច្រើន?"],
      a: [
        ["A very short answer", "ចម្លើយខ្លីបំផុត"],
        ["A new chat for every word", "Chat ថ្មីសម្រាប់ពាក្យនីមួយៗ"],
        ["Thinking step by step", "ការគិតម្តងមួយជំហានៗ"],
      ],
      right: 2,
      hint: ["Not yet. One small mistake at the start can make the rest wrong. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ កំហុសតូចមួយនៅដំបូងអាចធ្វើឱ្យផ្នែកបន្ទាប់ខុសទាំងអស់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You ask: \"How many pieces did line 4 finish today?\" The AI has no access to your production data. What is the best answer?", "អ្នកសួរថា៖ «តើខ្សែសង្វាក់ទី ៤ ធ្វើបានប៉ុន្មានផលិតផលថ្ងៃនេះ?» AI គ្មានសិទ្ធិចូលមើលទិន្នន័យផលិតកម្មរបស់អ្នកទេ។ តើចម្លើយណាល្អបំផុត?"],
      a: [
        ["\"About 1,200 pieces\"", "«ប្រហែល ១,២០០ ផលិតផល»"],
        ["\"I do not have this data. Please give it to me or connect the system.\"", "«ខ្ញុំគ្មានទិន្នន័យនេះទេ។ សូមផ្តល់ទិន្នន័យនេះឱ្យខ្ញុំ ឬភ្ជាប់ប្រព័ន្ធ។»"],
        ["\"The same as yesterday\"", "«ដូចម្សិលមិញ»"],
      ],
      right: 1,
      hint: ["Not yet. The AI cannot know a number it cannot see. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI មិនអាចដឹងតួលេខដែលវាមើលមិនឃើញទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What should people still do when they work with AI?", "តើមនុស្សនៅតែត្រូវធ្វើអ្វី នៅពេលធ្វើការជាមួយ AI?"],
      a: [
        ["Check the answer and make the final decision", "ពិនិត្យចម្លើយ និងធ្វើការសម្រេចចិត្តចុងក្រោយ"],
        ["Nothing, because AI is always right", "មិនចាំបាច់ធ្វើអ្វីទេ ព្រោះ AI តែងតែត្រឹមត្រូវ"],
        ["Read everything faster than AI", "អានអ្វីៗទាំងអស់ឱ្យលឿនជាង AI"],
      ],
      right: 0,
      hint: ["Not yet. Think about judgment and responsibility. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីការវិនិច្ឆ័យ និងការទទួលខុសត្រូវ។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291883": {
    about: ["Delegation means deciding what work you do and what work AI does. In this lesson you learn how to divide the work.", "Delegation គឺជាការសម្រេចថា ការងារណាដែលអ្នកធ្វើ និងការងារណាដែល AI ធ្វើ។ ក្នុងមេរៀននេះ អ្នកនឹងរៀនអំពីរបៀបបែងចែកការងារ។"],
    parts: [
      {
        story: true,
        title: ["Our example: a night car wash", "ឧទាហរណ៍របស់យើង៖ សេវាលាងរថយន្តពេលយប់"],
        text: [
          ["In this topic we plan one real business idea. First you learn the theory, and then you use it to plan the app.", "ក្នុងប្រធានបទនេះ យើងរៀបចំផែនការសម្រាប់គំនិតអាជីវកម្មពិតមួយ។ ដំបូង អ្នករៀនទ្រឹស្តី បន្ទាប់មក អ្នកប្រើវាដើម្បីរៀបចំផែនការកម្មវិធី។"],
          ["A housing project has a car park for 500 to 600 cars. Rithy opens a small shop there and sells car wash products.", "បុរីមួយមានចំណតសម្រាប់រថយន្ត ៥០០ ទៅ ៦០០ គ្រឿង។ រិទ្ធីបើកហាងតូចមួយនៅទីនោះ ហើយលក់ផលិតផលលាងរថយន្ត។"],
          ["But the real money comes from the service. The car owners come home from work and go to sleep. At night, Rithy's team cleans their cars. The car park has no car wash, so the team cleans softly, with little water.", "ប៉ុន្តែប្រាក់ចំណូលសំខាន់បានមកពីសេវាកម្ម។ ម្ចាស់រថយន្តត្រឡប់មកពីធ្វើការ ហើយចូលគេង។ នៅពេលយប់ ក្រុមការងាររបស់រិទ្ធីលាងសម្អាតរថយន្តរបស់ពួកគេ។ ចំណតនេះគ្មានកន្លែងលាងរថយន្តទេ ដូច្នេះក្រុមការងារលាងសម្អាតថ្នមៗ ដោយប្រើទឹកតិច។"],
        ],
        list: [
          ["The goal: car owners register in the app and book a cleaning for the night.", "គោលដៅ៖ ម្ចាស់រថយន្តចុះឈ្មោះក្នុងកម្មវិធី ហើយកក់ការលាងសម្អាតសម្រាប់ពេលយប់។"],
          ["The shop, posters and the Telegram channel of the house owners tell people about the app.", "ហាង ផ្ទាំងផ្សព្វផ្សាយ និងឆានែល Telegram របស់ម្ចាស់ផ្ទះ ជួយផ្សព្វផ្សាយអំពីកម្មវិធី។"],
          ["The app shows each car owner photos of the car before and after the cleaning.", "កម្មវិធីបង្ហាញរូបថតរថយន្តមុន និងក្រោយពេលលាងសម្អាត ដល់ម្ចាស់រថយន្តម្នាក់ៗ។"],
          ["Car owners should not leave valuable things in the car. If the team finds something, only the car owner sees the photo.", "ម្ចាស់រថយន្តមិនគួរទុករបស់មានតម្លៃក្នុងរថយន្តទេ។ បើក្រុមការងារឃើញរបស់អ្វីមួយ មានតែម្ចាស់រថយន្តប៉ុណ្ណោះដែលឃើញរូបថត។"],
        ],
        after: [
          ["Now the question is: who does which work?", "ឥឡូវនេះ សំណួរគឺ៖ តើនរណាធ្វើការងារណា?"],
        ],
      },
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet four English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសបួន ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
          ["These words help you plan your work with AI. You do not need to build them into your app.", "ពាក្យទាំងនេះជួយអ្នករៀបចំផែនការធ្វើការជាមួយ AI។ អ្នកមិនចាំបាច់ដាក់វាចូលទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
        ],
        list: [
          ["Problem Awareness: you understand your goal and the work before you use AI. Example: Rithy asks for a shop app, but the business needs bookings for the night.", "Problem Awareness៖ អ្នកយល់ច្បាស់អំពីគោលដៅ និងការងាររបស់អ្នក មុនពេលប្រើ AI។ ឧទាហរណ៍៖ រិទ្ធីសុំកម្មវិធីសម្រាប់ហាង ប៉ុន្តែអាជីវកម្មនេះត្រូវការការកក់សម្រាប់ពេលយប់។"],
          ["Platform Awareness: you know what different AI systems do well and what they do badly. Example: AI writes a good Telegram post, but normal code is better for the list of bookings.", "Platform Awareness៖ អ្នកដឹងថាប្រព័ន្ធ AI ផ្សេងៗធ្វើអ្វីបានល្អ និងធ្វើអ្វីមិនបានល្អ។ ឧទាហរណ៍៖ AI សរសេរអត្ថបទ Telegram បានល្អ ប៉ុន្តែកូដធម្មតាល្អជាងសម្រាប់បញ្ជីការកក់។"],
          ["Task Delegation: you divide the work between people and AI. Example: AI offers free times, the app saves the booking, and Piseth cleans the car.", "Task Delegation៖ អ្នកបែងចែកការងាររវាងមនុស្ស និង AI។ ឧទាហរណ៍៖ AI ប្រាប់អំពីម៉ោងទំនេរ កម្មវិធីរក្សាទុកការកក់ ហើយពិសិដ្ឋលាងសម្អាតរថយន្ត។"],
          ["AI agent: an AI that does work for you by itself, inside the rules that you set. Example: at night it answers Malis, a car owner, and offers a free time.", "AI agent៖ AI ដែលធ្វើការឱ្យអ្នកដោយខ្លួនឯង តាមច្បាប់ដែលអ្នកបានកំណត់។ ឧទាហរណ៍៖ នៅពេលយប់ វាឆ្លើយទៅម៉ាលីស ដែលជាម្ចាស់រថយន្ត ហើយផ្តល់ម៉ោងទំនេរ។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
      {
        title: ["Problem Awareness: know your goal first", "Problem Awareness៖ ដឹងគោលដៅរបស់អ្នកជាមុនសិន"],
        text: [
          ["Good Delegation starts with you, not with AI. First understand what you want and what work is needed.", "Delegation ល្អចាប់ផ្តើមពីអ្នក មិនមែនពី AI ទេ។ ដំបូង សូមយល់ថាអ្នកចង់បានអ្វី និងត្រូវការការងារអ្វីខ្លះ។"],
          ["Rithy says: \"Make an app for my shop.\" Do not build yet. Ask first: Where does the money come from? What happens during the night? Who needs what?", "រិទ្ធីនិយាយថា៖ «សូមបង្កើតកម្មវិធីសម្រាប់ហាងរបស់ខ្ញុំ។» កុំទាន់បង្កើតភ្លាម។ សូមសួរជាមុនសិន៖ តើប្រាក់ចំណូលបានមកពីណា? តើនៅពេលយប់មានការងារអ្វីខ្លះ? តើនរណាត្រូវការអ្វី?"],
          ["Example: \"I want a car wash app\" is not clear. \"In the first month, 100 car owners register in the app\" is clear.", "ឧទាហរណ៍៖ «ខ្ញុំចង់បានកម្មវិធីលាងរថយន្ត» មិនច្បាស់ទេ។ «ក្នុងខែដំបូង ម្ចាស់រថយន្ត ១០០ នាក់ចុះឈ្មោះក្នុងកម្មវិធី» គឺច្បាស់។"],
        ],
        list: [
          ["What do I want to make or solve? Example: car owners can book a cleaning for the night.", "តើខ្ញុំចង់បង្កើត ឬដោះស្រាយអ្វី? ឧទាហរណ៍៖ ម្ចាស់រថយន្តអាចកក់ការលាងសម្អាតសម្រាប់ពេលយប់។"],
          ["How will I know that the result is good? Example: 100 car owners register in the first month.", "តើខ្ញុំនឹងដឹងដោយរបៀបណាថា លទ្ធផលល្អ? ឧទាហរណ៍៖ ម្ចាស់រថយន្ត ១០០ នាក់ចុះឈ្មោះក្នុងខែដំបូង។"],
          ["What kind of work is needed? Example: bookings, keys, cleaning, photos and messages.", "តើត្រូវការការងារប្រភេទណា? ឧទាហរណ៍៖ ការកក់ សោ ការលាងសម្អាត រូបថត និងសារ។"],
        ],
      },
      {
        title: ["What kind of work is it?", "តើវាជាការងារប្រភេទណា?"],
        text: [
          ["Look at each part of the work.", "សូមមើលផ្នែកនីមួយៗនៃការងារ។"],
        ],
        list: [
          ["The work is simple but takes a long time: let AI do it, and check the result. Example: copy 50 product prices from paper into a list.", "ការងារសាមញ្ញ តែចំណាយពេលយូរ៖ សូមឱ្យ AI ធ្វើ ហើយពិនិត្យលទ្ធផល។ ឧទាហរណ៍៖ ចម្លងតម្លៃផលិតផល ៥០ ពីក្រដាសទៅក្នុងបញ្ជី។"],
          ["You are not sure: think about it together with AI. Example: how can we fill the free times?", "អ្នកមិនប្រាកដ៖ សូមគិតអំពីវាជាមួយ AI។ ឧទាហរណ៍៖ តើយើងធ្វើដូចម្តេចឱ្យមានអ្នកកក់ម៉ោងទំនេរ?"],
          ["You are missing information: get the information first. AI can help you search and explain. Example: are we allowed to clean in this car park? Ask the managers.", "អ្នកខ្វះព័ត៌មាន៖ សូមស្វែងរកព័ត៌មានជាមុនសិន។ AI អាចជួយអ្នកស្វែងរក និងពន្យល់។ ឧទាហរណ៍៖ តើយើងត្រូវបានអនុញ្ញាតឱ្យលាងសម្អាតនៅក្នុងចំណតនេះទេ? សូមសួរអ្នកគ្រប់គ្រង។"],
          ["The work needs judgment: a person decides. AI can show both sides. Example: Malis's sunglasses are missing. Rithy decides what to do.", "ការងារត្រូវការការវិនិច្ឆ័យ៖ មនុស្សជាអ្នកសម្រេច។ AI អាចបង្ហាញចំណុចល្អ និងចំណុចមិនល្អ។ ឧទាហរណ៍៖ វ៉ែនតាការពារកម្តៅថ្ងៃរបស់ម៉ាលីសបាត់។ រិទ្ធីសម្រេចថាត្រូវធ្វើអ្វី។"],
        ],
      },
      {
        title: ["Platform Awareness: know your tools", "Platform Awareness៖ ស្គាល់ឧបករណ៍របស់អ្នក"],
        text: [
          ["No AI is the best for every job. Some are fast, some think more deeply, and some cost less. They change often, so try them yourself.", "គ្មាន AI ណាមួយល្អបំផុតសម្រាប់ការងារទាំងអស់ទេ។ ខ្លះលឿន ខ្លះគិតបានស៊ីជម្រៅជាង ហើយខ្លះមានតម្លៃថោកជាង។ វាប្រែប្រួលញឹកញាប់ ដូច្នេះសូមសាកល្បងដោយខ្លួនឯង។"],
          ["Example: In this app, AI answers messages and looks at photos. Normal code saves the bookings, because the result must be the same every time.", "ឧទាហរណ៍៖ ក្នុងកម្មវិធីនេះ AI ឆ្លើយសារ និងមើលរូបថត។ កូដធម្មតារក្សាទុកការកក់ ព្រោះលទ្ធផលត្រូវតែដូចគ្នារាល់លើក។"],
        ],
        list: [
          ["For many simple jobs, a small and fast model is often enough. Example: answer \"Is 10 o'clock free?\"", "សម្រាប់ការងារសាមញ្ញច្រើន ម៉ូដែលតូច និងលឿនច្រើនតែគ្រប់គ្រាន់។ ឧទាហរណ៍៖ ឆ្លើយសំណួរ «តើម៉ោង ១០ ទំនេរទេ?»"],
          ["For difficult planning, a bigger model can be better. Example: plan how the app can grow.", "សម្រាប់ការរៀបចំផែនការស្មុគស្មាញ ម៉ូដែលធំជាងអាចល្អជាង។ ឧទាហរណ៍៖ រៀបចំផែនការអំពីរបៀបដែលកម្មវិធីអាចរីកចម្រើន។"],
          ["Test with your own work, and compare quality, speed and cost.", "សូមសាកល្បងជាមួយការងាររបស់អ្នក ហើយប្រៀបធៀបគុណភាព ល្បឿន និងតម្លៃ។"],
        ],
      },
      {
        title: ["Task Delegation: divide the work", "Task Delegation៖ បែងចែកការងារ"],
        text: [
          ["Now you know the goal and the tools. Decide who does each part.", "ឥឡូវនេះ អ្នកដឹងអំពីគោលដៅ និងឧបករណ៍ហើយ។ សូមសម្រេចថា នរណាធ្វើផ្នែកនីមួយៗ។"],
          ["Example: AI writes a post for Telegram, and Rithy checks it. The app takes the bookings. The team cleans the cars. If something is missing, Rithy decides what to do.", "ឧទាហរណ៍៖ AI សរសេរអត្ថបទសម្រាប់ Telegram ហើយរិទ្ធីពិនិត្យមើលវា។ កម្មវិធីទទួលការកក់។ ក្រុមការងារលាងសម្អាតរថយន្ត។ បើបាត់របស់អ្វីមួយ រិទ្ធីសម្រេចថាត្រូវធ្វើអ្វី។"],
        ],
        list: [
          ["Automation: AI does the work, and you check it. Example: AI copies the price list, and Rithy checks it.", "Automation៖ AI ធ្វើការងារ ហើយអ្នកពិនិត្យវា។ ឧទាហរណ៍៖ AI ចម្លងបញ្ជីតម្លៃ ហើយរិទ្ធីពិនិត្យវា។"],
          ["Augmentation: you and AI work together. Example: AI suggests the schedule for tonight. Vanna knows that a cleaner is sick, and changes it.", "Augmentation៖ អ្នក និង AI ធ្វើការជាមួយគ្នា។ ឧទាហរណ៍៖ AI ណែនាំកាលវិភាគសម្រាប់យប់នេះ។ វណ្ណាដឹងថាអ្នកលាងសម្អាតម្នាក់ឈឺ ហើយកែវា។"],
          ["Agency: an AI agent works for you inside your rules. Example: the AI agent tells car owners about free times, if they agreed to get messages.", "Agency៖ AI agent ធ្វើការឱ្យអ្នក តាមច្បាប់របស់អ្នក។ ឧទាហរណ៍៖ AI agent ប្រាប់ម្ចាស់រថយន្តអំពីម៉ោងទំនេរ បើពួកគេបានយល់ព្រមទទួលសារ។"],
          ["Only people: important decisions, for example about safety or about a person's job. Example: giving the car key to the right person.", "មនុស្សប៉ុណ្ណោះ៖ ការសម្រេចចិត្តសំខាន់ៗ ឧទាហរណ៍អំពីសុវត្ថិភាព ឬអំពីការងាររបស់នរណាម្នាក់។ ឧទាហរណ៍៖ ប្រគល់សោរថយន្តឱ្យមនុស្សត្រឹមត្រូវ។"],
        ],
      },
    ],
    remember: [
      ["First the goal, then the tools, then divide the work.", "ដំបូងគោលដៅ បន្ទាប់មកឧបករណ៍ រួចបែងចែកការងារ។"],
      ["Know your own work. Then you can see if the answer of AI is good.", "សូមយល់ច្បាស់អំពីការងាររបស់ខ្លួនឯង។ ពេលនោះ អ្នកអាចដឹងថាចម្លើយរបស់ AI ល្អឬទេ។"],
      ["You can give work to AI, but you stay responsible.", "អ្នកអាចប្រគល់ការងារឱ្យ AI ប៉ុន្តែអ្នកនៅតែទទួលខុសត្រូវ។"],
    ],
    exercise: ["Choose one job that you do every week. Write down its parts. Which parts can AI do? Which parts do you do together? Which parts must only you do? Do not use private information.", "សូមជ្រើសរើសការងារមួយដែលអ្នកធ្វើរៀងរាល់សប្តាហ៍។ សូមសរសេរផ្នែករបស់វា។ តើផ្នែកណាដែល AI អាចធ្វើបាន? តើផ្នែកណាដែលអ្នកធ្វើជាមួយ AI? តើផ្នែកណាដែលមានតែអ្នកប៉ុណ្ណោះត្រូវធ្វើ? កុំប្រើព័ត៌មានផ្ទាល់ខ្លួន។"],
    quiz: [{
      q: ["What do you do first?", "តើអ្នកធ្វើអ្វីមុនគេ?"],
      a: [
        ["Choose the newest AI", "ជ្រើសរើស AI ថ្មីបំផុត"],
        ["Understand your goal and the work", "យល់ច្បាស់អំពីគោលដៅ និងការងាររបស់អ្នក"],
        ["Write a long prompt", "សរសេរ prompt វែង"],
      ],
      right: 1,
      hint: ["Not yet. Good Delegation starts with you, not with AI. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Delegation ល្អចាប់ផ្តើមពីអ្នក មិនមែនពី AI ទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What does Platform Awareness mean?", "តើ Platform Awareness មានន័យដូចម្តេច?"],
      a: [
        ["Knowing what different AI systems do well and badly", "ការដឹងថាប្រព័ន្ធ AI ផ្សេងៗធ្វើអ្វីបានល្អ និងមិនបានល្អ"],
        ["Knowing how to repair your computer", "ការចេះជួសជុលកុំព្យូទ័ររបស់អ្នក"],
        ["Having many accounts", "ការមានគណនីច្រើន"],
      ],
      right: 0,
      hint: ["Not yet. In the car wash app, AI writes messages and normal code saves bookings. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ក្នុងកម្មវិធីលាងរថយន្ត AI សរសេរសារ ហើយកូដធម្មតារក្សាទុកការកក់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What does Task Delegation mean?", "តើ Task Delegation មានន័យដូចម្តេច?"],
      a: [
        ["Giving all the work to AI", "ការប្រគល់ការងារទាំងអស់ឱ្យ AI"],
        ["Doing all the work alone", "ការធ្វើការងារទាំងអស់តែម្នាក់ឯង"],
        ["Dividing the work between people and AI", "ការបែងចែកការងាររវាងមនុស្ស និង AI"],
      ],
      right: 2,
      hint: ["Not yet. Some parts are for you, and some parts are for AI. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ផ្នែកខ្លះសម្រាប់អ្នក ហើយផ្នែកខ្លះសម្រាប់ AI។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Good Delegation starts with knowing your own work. Is this right or wrong?", "Delegation ល្អចាប់ផ្តើមពីការយល់ច្បាស់អំពីការងាររបស់អ្នក។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 0,
      hint: ["Not yet. If you know your work, you can see mistakes in the answer of AI. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ បើអ្នកយល់ច្បាស់អំពីការងាររបស់អ្នក អ្នកអាចមើលឃើញកំហុសក្នុងចម្លើយរបស់ AI។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["One AI system is the best for every job. Is this right or wrong?", "ប្រព័ន្ធ AI តែមួយល្អបំផុតសម្រាប់ការងារទាំងអស់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 1,
      hint: ["Not yet. Some AI systems are fast, and some think more deeply. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ប្រព័ន្ធ AI ខ្លះលឿន ហើយខ្លះគិតបានស៊ីជម្រៅជាង។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which work should stay with a person?", "តើការងារណាគួរឱ្យមនុស្សធ្វើ?"],
      a: [
        ["Putting 200 reports into groups", "ការចាត់ក្រុមរបាយការណ៍ ២០០"],
        ["Deciding if a worker loses the job", "ការសម្រេចថាតើកម្មករម្នាក់ត្រូវបាត់បង់ការងារឬទេ"],
        ["Translating a notice", "ការបកប្រែសេចក្តីជូនដំណឹង"],
      ],
      right: 1,
      hint: ["Not yet. Which decision changes a person's life? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើការសម្រេចចិត្តណាប៉ះពាល់ដល់ជីវិតមនុស្សម្នាក់? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which goal is clear?", "តើគោលដៅណាច្បាស់?"],
      a: [
        ["Make the line better.", "ធ្វើឱ្យខ្សែសង្វាក់ដំណើរការល្អជាងមុន។"],
        ["Use more AI.", "ប្រើ AI ឱ្យច្រើនជាងមុន។"],
        ["Bring the defects from 8% down to 4% in one month.", "កាត់បន្ថយកំហុសពី ៨% មក ៤% ក្នុងរយៈពេលមួយខែ។"],
      ],
      right: 2,
      hint: ["Not yet. A clear goal has a number and a time. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ គោលដៅច្បាស់ត្រូវមានតួលេខ និងកំណត់ពេល។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["After you give work to AI, your job is finished. Is this right or wrong?", "ក្រោយពេលអ្នកប្រគល់ការងារឱ្យ AI ការងាររបស់អ្នកក៏ចប់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 1,
      hint: ["Not yet. Who is responsible for the result? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណាទទួលខុសត្រូវចំពោះលទ្ធផល? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291891": {
    about: ["Description means telling AI clearly what you want. In this lesson you learn three things to tell it.", "Description គឺជាការប្រាប់ AI ឱ្យច្បាស់ថាអ្នកចង់បានអ្វី។ ក្នុងមេរៀននេះ អ្នកនឹងរៀនអំពីចំណុចទាំងបីដែលត្រូវប្រាប់វា។"],
    parts: [
      {
        story: true,
        title: ["Our example: the booking page", "ឧទាហរណ៍របស់យើង៖ ទំព័រកក់"],
        text: [
          ["You have a plan for Rithy's night car wash. Now you want AI to build the booking page.", "អ្នកមានផែនការសម្រាប់សេវាលាងរថយន្តពេលយប់របស់រិទ្ធីហើយ។ ឥឡូវនេះ អ្នកចង់ឱ្យ AI បង្កើតទំព័រកក់។"],
          ["You write: \"Make a booking page.\" AI makes a page for a hotel, in English, with prices in dollars.", "អ្នកសរសេរថា៖ «សូមបង្កើតទំព័រកក់។» AI បង្កើតទំព័រសម្រាប់សណ្ឋាគារ ជាភាសាអង់គ្លេស ហើយតម្លៃគិតជាដុល្លារ។"],
          ["AI did not do anything wrong. It did not know what you wanted, so it had to guess.", "AI មិនបានធ្វើខុសទេ។ វាមិនដឹងថាអ្នកចង់បានអ្វី ដូច្នេះវាត្រូវស្មាន។"],
        ],
        list: [
          ["Step 1: tell AI what to build.", "ជំហានទី ១៖ ប្រាប់ AI ថាត្រូវបង្កើតអ្វី។"],
          ["Step 2: tell AI how to work on it.", "ជំហានទី ២៖ ប្រាប់ AI ពីរបៀបធ្វើការងារនេះ។"],
          ["Step 3: tell AI how to behave with you while you build.", "ជំហានទី ៣៖ ប្រាប់ AI ថាវាត្រូវធ្វើការជាមួយអ្នកបែបណា ពេលកំពុងបង្កើត។"],
        ],
        after: [
          ["In this lesson you build the booking page with these three steps.", "ក្នុងមេរៀននេះ អ្នកបង្កើតទំព័រកក់តាមជំហានទាំងបីនេះ។"],
        ],
      },
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet four English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសបួន ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
          ["These words help you write to AI. You do not need to build them into your app.", "ពាក្យទាំងនេះជួយអ្នកសរសេរទៅ AI។ អ្នកមិនចាំបាច់ដាក់វាចូលទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
        ],
        list: [
          ["Context: the information that AI needs to understand your situation. Example: the car park has no car wash.", "Context៖ ព័ត៌មានដែល AI ត្រូវការដើម្បីយល់អំពីស្ថានភាពរបស់អ្នក។ ឧទាហរណ៍៖ ចំណតរថយន្តនេះគ្មានកន្លែងលាងរថយន្តទេ។"],
          ["Product Description: you tell AI what you want at the end. Example: a booking page for the phone.", "Product Description៖ អ្នកប្រាប់ AI ថាអ្នកចង់បានអ្វីនៅចុងបញ្ចប់។ ឧទាហរណ៍៖ ទំព័រកក់សម្រាប់ទូរសព្ទ។"],
          ["Process Description: you tell AI how to do the work. Example: make a plan first, and then build.", "Process Description៖ អ្នកប្រាប់ AI ពីរបៀបធ្វើការងារ។ ឧទាហរណ៍៖ រៀបចំផែនការជាមុនសិន រួចបង្កើត។"],
          ["Performance Description: you tell AI how to behave with you. Example: ask me questions before you start.", "Performance Description៖ អ្នកប្រាប់ AI ថាវាត្រូវធ្វើការជាមួយអ្នកបែបណា។ ឧទាហរណ៍៖ សូមសួរសំណួរខ្ញុំ មុនពេលចាប់ផ្តើម។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
      {
        title: ["Step 1. Product Description: what do you want?", "ជំហានទី ១៖ Product Description៖ តើអ្នកចង់បានអ្វី?"],
        text: [
          ["AI cannot read your mind. Tell it everything that is important.", "AI មិនអាចអានចិត្តរបស់អ្នកបានទេ។ សូមប្រាប់វានូវអ្វីៗដែលសំខាន់។"],
          ["Example: \"Make a booking page for car owners, for the phone, in Khmer and English. They choose a night and a time. One time can be booked only once.\"", "ឧទាហរណ៍៖ «សូមបង្កើតទំព័រកក់សម្រាប់ម្ចាស់រថយន្ត សម្រាប់ទូរសព្ទ ជាភាសាខ្មែរ និងអង់គ្លេស។ ពួកគេជ្រើសរើសយប់ និងម៉ោង។ ម៉ោងនីមួយៗអាចកក់បានតែម្តងប៉ុណ្ណោះ។»"],
        ],
        list: [
          ["Context: we clean cars at night in a car park, with little water.", "Context៖ យើងលាងសម្អាតរថយន្តនៅពេលយប់ក្នុងចំណតរថយន្ត ដោយប្រើទឹកតិច។"],
          ["Work: make a booking page.", "ការងារ៖ បង្កើតទំព័រកក់។"],
          ["Form: one phone screen with free times and one button.", "ទម្រង់៖ អេក្រង់ទូរសព្ទមួយ ដែលមានម៉ោងទំនេរ និងប៊ូតុងមួយ។"],
          ["Readers: car owners who come home tired at 8 in the evening.", "អ្នកអាន៖ ម្ចាស់រថយន្តដែលមកដល់ផ្ទះម៉ោង ៨ យប់ ទាំងហត់នឿយ។"],
          ["Style: short and friendly.", "រចនាបថ៖ ខ្លី និងរួសរាយរាក់ទាក់។"],
        ],
      },
      {
        title: ["Step 2. Process Description: how should AI do it?", "ជំហានទី ២៖ Process Description៖ តើ AI ត្រូវធ្វើដោយរបៀបណា?"],
        text: [
          ["Sometimes the way is as important as the result. You can explain the way with rules, with steps or with an example.", "ពេលខ្លះ របៀបធ្វើការសំខាន់ដូចលទ្ធផលដែរ។ អ្នកអាចពន្យល់របៀបនោះដោយប្រើច្បាប់ ជំហាន ឬឧទាហរណ៍។"],
        ],
        list: [
          ["Rules: \"Never give the same time to two car owners.\"", "ច្បាប់៖ «កុំឱ្យម្ចាស់រថយន្តពីរនាក់កក់បានម៉ោងដូចគ្នា។»"],
          ["Steps: \"First show me a plan. Wait for my OK. Then build the page and test it.\"", "ជំហាន៖ «ដំបូង សូមបង្ហាញផែនការដល់ខ្ញុំ។ សូមរង់ចាំការយល់ព្រមពីខ្ញុំ។ បន្ទាប់មក បង្កើតទំព័រ ហើយសាកល្បងវា។»"],
          ["Example: \"When a time is taken, write it like this: This time is already booked.\"", "ឧទាហរណ៍៖ «ពេលម៉ោងមួយមានអ្នកកក់ហើយ សូមសរសេរបែបនេះ៖ ម៉ោងនេះមានអ្នកកក់រួចហើយ។»"],
          ["Data: \"Use only our price list and the bookings of tonight.\"", "ទិន្នន័យ៖ «សូមប្រើតែបញ្ជីតម្លៃរបស់យើង និងការកក់សម្រាប់យប់នេះ។»"],
        ],
      },
      {
        title: ["Step 3. Performance Description: how should AI behave?", "ជំហានទី ៣៖ Performance Description៖ តើ AI ត្រូវធ្វើការជាមួយអ្នកបែបណា?"],
        text: [
          ["AI is not a machine that sells drinks. It is more like a colleague. Tell it what kind of partner you need now.", "AI មិនមែនជាម៉ាស៊ីនលក់ភេសជ្ជៈទេ។ វាដូចជាមិត្តរួមការងារច្រើនជាង។ សូមប្រាប់វាថាឥឡូវនេះអ្នកត្រូវការដៃគូបែបណា។"],
        ],
        list: [
          ["It asks: \"Ask me five questions before you start.\"", "ដៃគូដែលសួរ៖ «សូមសួរខ្ញុំ ៥ សំណួរ មុនពេលចាប់ផ្តើម។»"],
          ["It finds problems: \"What can go wrong with the car keys at night?\"", "ដៃគូដែលរកបញ្ហា៖ «តើអាចមានបញ្ហាអ្វីជាមួយសោរថយន្តនៅពេលយប់?»"],
          ["It teaches: \"I am new. Explain it one step at a time.\"", "ដៃគូដែលបង្រៀន៖ «ខ្ញុំទើបចាប់ផ្តើមរៀន។ សូមពន្យល់មួយជំហានម្តងៗ។»"],
          ["It is quick: \"Give me only the answer.\"", "ដៃគូដែលឆ្លើយខ្លី៖ «សូមផ្តល់តែចម្លើយប៉ុណ្ណោះ។»"],
        ],
      },
    ],
    remember: [
      ["Say what you want, how to do it, and how AI should behave.", "សូមប្រាប់ថាអ្នកចង់បានអ្វី ធ្វើដោយរបៀបណា និង AI ត្រូវធ្វើការជាមួយអ្នកបែបណា។"],
      ["If you do not tell AI something important, it must guess.", "បើអ្នកមិនប្រាប់ AI អំពីអ្វីដែលសំខាន់ទេ វាត្រូវស្មាន។"],
      ["If the answer goes the wrong way, explain again and guide it back.", "បើចម្លើយខុសពីអ្វីដែលអ្នកចង់បាន សូមពន្យល់ម្តងទៀត ហើយណែនាំវាឱ្យត្រឹមត្រូវ។"],
    ],
    exercise: ["Ask an AI chat for a short post about your favorite shop. First write only one short sentence. Then ask again and tell it the context, the readers and the style. What is different? Do not use private information.", "សូមសុំឱ្យ AI chat សរសេរអត្ថបទខ្លីអំពីហាងដែលអ្នកចូលចិត្ត។ ដំបូង សូមសរសេរតែមួយប្រយោគខ្លី។ បន្ទាប់មក សូមសុំម្តងទៀត ដោយប្រាប់ context អ្នកអាន និងរចនាបថ។ តើមានអ្វីខុសគ្នា? កុំប្រើព័ត៌មានផ្ទាល់ខ្លួន។"],
    quiz: [{
      q: ["You write only \"Make a booking page\", and AI makes a page for a hotel. Why?", "អ្នកសរសេរតែ «សូមបង្កើតទំព័រកក់» ហើយ AI បង្កើតទំព័រសម្រាប់សណ្ឋាគារ។ ហេតុអ្វី?"],
      a: [
        ["AI likes hotels.", "AI ចូលចិត្តសណ្ឋាគារ។"],
        ["You did not tell AI the context, so it had to guess.", "អ្នកមិនបានប្រាប់ context ដល់ AI ទេ ដូច្នេះវាត្រូវស្មាន។"],
        ["The computer is too slow.", "កុំព្យូទ័រយឺតពេក។"],
      ],
      right: 1,
      hint: ["Not yet. Can AI read your mind? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ AI អាចអានចិត្តរបស់អ្នកបានទេ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which prompt is the clearest?", "តើ prompt ណាច្បាស់ជាងគេ?"],
      a: [
        ["\"Write a short, friendly post in Khmer for car owners. Tell them that they can book a night cleaning in the app.\"", "«សូមសរសេរអត្ថបទខ្លី និងរួសរាយរាក់ទាក់ ជាភាសាខ្មែរ សម្រាប់ម្ចាស់រថយន្ត។ សូមប្រាប់ថាពួកគេអាចកក់ការលាងសម្អាតពេលយប់ក្នុងកម្មវិធី។»"],
        ["\"Write something good.\"", "«សូមសរសេរអ្វីមួយដែលល្អ។»"],
        ["\"Write a post. You know what I want.\"", "«សូមសរសេរអត្ថបទ។ អ្នកដឹងថាខ្ញុំចង់បានអ្វី។»"],
      ],
      right: 0,
      hint: ["Not yet. Which one says what, for whom and in which style? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ prompt ណាប្រាប់ថាសរសេរអ្វី សម្រាប់នរណា និងតាមរចនាបថណា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["\"First check the free times, then offer two.\" What is this?", "«ដំបូង សូមពិនិត្យម៉ោងទំនេរ បន្ទាប់មក សូមផ្តល់ជម្រើសពីរ។» តើនេះជាអ្វី?"],
      a: [
        ["Product Description", "Product Description"],
        ["Performance Description", "Performance Description"],
        ["Process Description", "Process Description"],
      ],
      right: 2,
      hint: ["Not yet. It tells AI how to do the work. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាប្រាប់ AI ពីរបៀបធ្វើការងារ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["\"Ask me questions before you start.\" What is this?", "«សូមសួរសំណួរខ្ញុំ មុនពេលចាប់ផ្តើម។» តើនេះជាអ្វី?"],
      a: [
        ["Performance Description", "Performance Description"],
        ["Product Description", "Product Description"],
        ["A password", "ពាក្យសម្ងាត់"],
      ],
      right: 0,
      hint: ["Not yet. It tells AI how to behave with you. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាប្រាប់ AI ថាវាត្រូវធ្វើការជាមួយអ្នកបែបណា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI is like a machine that sells drinks: it always works the same way. Is this right or wrong?", "AI ដូចជាម៉ាស៊ីនលក់ភេសជ្ជៈ៖ វាធ្វើការដូចគ្នាជានិច្ច។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 1,
      hint: ["Not yet. AI is more like a colleague. It works differently when you explain differently. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI ដូចជាមិត្តរួមការងារច្រើនជាង។ វាធ្វើការខុសគ្នា ពេលអ្នកពន្យល់ខុសគ្នា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You can show AI an example of what you want. Is this right or wrong?", "អ្នកអាចបង្ហាញឧទាហរណ៍អំពីអ្វីដែលអ្នកចង់បានដល់ AI។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 0,
      hint: ["Not yet. Rules, steps and examples all help AI. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ច្បាប់ ជំហាន និងឧទាហរណ៍ សុទ្ធតែជួយ AI។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The answer of AI goes the wrong way. What do you do?", "ចម្លើយរបស់ AI ខុសពីអ្វីដែលអ្នកចង់បាន។ តើអ្នកធ្វើអ្វី?"],
      a: [
        ["Send the same prompt ten times", "ផ្ញើ prompt ដដែលដប់ដង"],
        ["Explain what is wrong and what you want", "ពន្យល់ថាខុសត្រង់ណា និងអ្នកចង់បានអ្វី"],
        ["Use the answer anyway", "ប្រើចម្លើយនោះដដែល"],
      ],
      right: 1,
      hint: ["Not yet. Description is a conversation. You can guide AI back. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Description គឺជាការសន្ទនា។ អ្នកអាចណែនាំ AI ឱ្យត្រឹមត្រូវវិញ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You want to know what can go wrong with your plan. What do you write?", "អ្នកចង់ដឹងថាផែនការរបស់អ្នកអាចមានបញ្ហាអ្វី។ តើអ្នកសរសេរអ្វី?"],
      a: [
        ["\"Say that my plan is great.\"", "«សូមនិយាយថាផែនការរបស់ខ្ញុំល្អណាស់។»"],
        ["\"Make my plan longer.\"", "«សូមធ្វើឱ្យផែនការរបស់ខ្ញុំវែងជាងមុន។»"],
        ["\"Find the problems in my plan. Be honest.\"", "«សូមរកបញ្ហាក្នុងផែនការរបស់ខ្ញុំ។ សូមនិយាយដោយស្មោះត្រង់។»"],
      ],
      right: 2,
      hint: ["Not yet. Tell AI what kind of partner you need now. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមប្រាប់ AI ថាឥឡូវនេះអ្នកត្រូវការដៃគូបែបណា។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291895": {
    about: ["Now you learn how to write good prompts. You fix six weak prompts from Rithy's night car wash.", "ឥឡូវនេះ អ្នកនឹងរៀនពីរបៀបសរសេរ prompt ឱ្យបានល្អ។ អ្នកនឹងកែ prompt ខ្សោយចំនួនប្រាំមួយ ពីសេវាលាងរថយន្តពេលយប់របស់រិទ្ធី។"],
    parts: [
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet four English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសបួន ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
          ["These words help you write to AI. You do not need to build them into your app.", "ពាក្យទាំងនេះជួយអ្នកសរសេរទៅ AI។ អ្នកមិនចាំបាច់ដាក់វាចូលទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
        ],
        list: [
          ["Prompt engineering: writing good instructions for AI, testing them and making them better.", "Prompt engineering៖ ការសរសេរការណែនាំល្អៗសម្រាប់ AI ការសាកល្បង និងការកែលម្អ។"],
          ["Few-shot prompting: you show AI a few examples of what you want.", "Few-shot prompting៖ អ្នកបង្ហាញឧទាហរណ៍មួយចំនួនអំពីអ្វីដែលអ្នកចង់បានដល់ AI។"],
          ["Output: the answer or the work that AI gives you.", "Output៖ ចម្លើយ ឬការងារដែល AI ផ្តល់ឱ្យអ្នក។"],
          ["Role: who AI should be in this chat, for example a friendly helper at the shop.", "Role៖ តួនាទីរបស់ AI ក្នុង chat នេះ ឧទាហរណ៍ ជំនួយការរួសរាយនៅហាង។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
    ],
    remember: [
      ["AI is like a new colleague. Explain the work clearly.", "AI ដូចជាមិត្តរួមការងារថ្មី។ សូមពន្យល់ការងារឱ្យច្បាស់។"],
      ["Give context, show examples and say which form you need.", "សូមផ្តល់ context បង្ហាញឧទាហរណ៍ និងប្រាប់ទម្រង់ដែលអ្នកត្រូវការ។"],
      ["Test your prompt, compare the answers and make it better.", "សូមសាកល្បង prompt របស់អ្នក ប្រៀបធៀបចម្លើយ និងកែលម្អវា។"],
    ],
    exercise: ["Think of an AI answer that was not good. Which of the six tips can make it better? Write the prompt again.", "សូមគិតអំពីចម្លើយ AI មួយដែលមិនល្អ។ តើគន្លឹះណាក្នុងចំណោមគន្លឹះទាំង ៦ អាចធ្វើឱ្យវាល្អជាង? សូមសរសេរ prompt នោះម្តងទៀត។"],
    quiz: [{
      q: ["What is prompt engineering?", "តើ prompt engineering ជាអ្វី?"],
      a: [
        ["Repairing computers", "ការជួសជុលកុំព្យូទ័រ"],
        ["Building a new AI model", "ការបង្កើតម៉ូដែល AI ថ្មី"],
        ["Writing good instructions for AI and testing them", "ការសរសេរការណែនាំល្អៗសម្រាប់ AI និងសាកល្បងវា"],
      ],
      right: 2,
      hint: ["Not yet. It is about what you write to AI. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាទាក់ទងនឹងអ្វីដែលអ្នកសរសេរទៅ AI។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is few-shot prompting?", "តើ few-shot prompting ជាអ្វី?"],
      a: [
        ["Showing AI a few examples", "ការបង្ហាញឧទាហរណ៍មួយចំនួនដល់ AI"],
        ["Writing very short prompts", "ការសរសេរ prompt ខ្លីណាស់"],
        ["Asking only a few times a day", "ការសួរតែប៉ុន្មានដងក្នុងមួយថ្ងៃ"],
      ],
      right: 0,
      hint: ["Not yet. Here, \"shot\" means example. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ នៅទីនេះ «shot» មានន័យថា ឧទាហរណ៍។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["\"Write only two sentences.\" Which tip is this?", "«សូមសរសេរតែពីរប្រយោគ។» តើនេះជាគន្លឹះណា?"],
      a: [
        ["Give AI a role", "ផ្តល់ role ដល់ AI"],
        ["Set limits for the output", "កំណត់ទម្រង់នៃ output"],
        ["Show examples", "បង្ហាញឧទាហរណ៍"],
      ],
      right: 1,
      hint: ["Not yet. It tells AI how long the answer may be. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាប្រាប់ AI ថាចម្លើយអាចវែងប៉ុនណា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["\"You are a friendly helper at the shop.\" Which tip is this?", "«អ្នកជាជំនួយការរួសរាយនៅហាង។» តើនេះជាគន្លឹះណា?"],
      a: [
        ["Give AI a role", "ផ្តល់ role ដល់ AI"],
        ["Break the work into steps", "បែងចែកការងារជាជំហានតូចៗ"],
        ["Set limits for the output", "កំណត់ទម្រង់នៃ output"],
      ],
      right: 0,
      hint: ["Not yet. It tells AI who it is in this chat. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាប្រាប់ AI ថាវាជានរណាក្នុង chat នេះ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI can copy the mistakes in your examples. Is this right or wrong?", "AI អាចធ្វើតាមកំហុសក្នុងឧទាហរណ៍របស់អ្នក។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 0,
      hint: ["Not yet. AI follows your examples closely. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI ធ្វើតាមឧទាហរណ៍របស់អ្នកយ៉ាងជិតស្និទ្ធ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["A prompt that works today will always work with every new AI model. Is this right or wrong?", "Prompt ដែលដំណើរការល្អថ្ងៃនេះ នឹងដំណើរការល្អជានិច្ចជាមួយម៉ូដែល AI ថ្មីទាំងអស់។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 1,
      hint: ["Not yet. AI models change. Test your prompts again. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែល AI ផ្លាស់ប្តូរ។ សូមសាកល្បង prompt របស់អ្នកម្តងទៀត។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Why do you tell AI the reason for your question?", "ហេតុអ្វីបានជាអ្នកប្រាប់ AI អំពីមូលហេតុនៃសំណួររបស់អ្នក?"],
      a: [
        ["So that it answers faster", "ដើម្បីឱ្យវាឆ្លើយលឿនជាង"],
        ["So that it costs nothing", "ដើម្បីកុំឱ្យអស់ប្រាក់"],
        ["So that it knows what is important for you", "ដើម្បីឱ្យវាដឹងថាអ្វីសំខាន់សម្រាប់អ្នក"],
      ],
      right: 2,
      hint: ["Not yet. Think of a new colleague who does not know your business. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីមិត្តរួមការងារថ្មី ដែលមិនស្គាល់អាជីវកម្មរបស់អ្នក។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The answer is not good. What do you do first?", "ចម្លើយមិនល្អ។ តើអ្នកធ្វើអ្វីមុនគេ?"],
      a: [
        ["Stop using AI", "ឈប់ប្រើ AI"],
        ["Say what is wrong and give the missing information", "ប្រាប់ថាខុសត្រង់ណា ហើយផ្តល់ព័ត៌មានដែលខ្វះ"],
        ["Send the same prompt again", "ផ្ញើ prompt ដដែលម្តងទៀត"],
      ],
      right: 1,
      hint: ["Not yet. What would you say to a colleague? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើអ្នកនឹងនិយាយអ្វីទៅមិត្តរួមការងារ? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291898": {
    about: ["Discernment means checking the work of AI. In this lesson you check six AI answers from Rithy's night car wash.", "Discernment គឺជាការពិនិត្យការងាររបស់ AI។ ក្នុងមេរៀននេះ អ្នកនឹងពិនិត្យចម្លើយ AI ចំនួនប្រាំមួយ ពីសេវាលាងរថយន្តពេលយប់របស់រិទ្ធី។"],
    parts: [
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet four English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសបួន ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
          ["These words help you check the work of AI. You do not need to build them into your app.", "ពាក្យទាំងនេះជួយអ្នកពិនិត្យការងាររបស់ AI។ អ្នកមិនចាំបាច់ដាក់វាចូលទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
        ],
        list: [
          ["Product Discernment: is the result good? Example: is the price in the message right?", "Product Discernment៖ តើលទ្ធផលល្អទេ? ឧទាហរណ៍៖ តើតម្លៃក្នុងសារត្រឹមត្រូវទេ?"],
          ["Process Discernment: did AI get there in a good way? Example: are the steps of the calculation right?", "Process Discernment៖ តើ AI ធ្វើការតាមរបៀបត្រឹមត្រូវទេ? ឧទាហរណ៍៖ តើជំហាននៃការគណនាត្រឹមត្រូវទេ?"],
          ["Performance Discernment: did AI behave in a way that helps you? Example: did it tell you the problems honestly?", "Performance Discernment៖ តើ AI ធ្វើការជាមួយអ្នកតាមរបៀបដែលជួយអ្នកទេ? ឧទាហរណ៍៖ តើវាប្រាប់បញ្ហាដោយស្មោះត្រង់ទេ?"],
          ["Feedback: you tell AI what is wrong and what it should change.", "Feedback៖ អ្នកប្រាប់ AI ថាខុសត្រង់ណា និងត្រូវកែអ្វី។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
    ],
    remember: [
      ["A nice answer is not always a right answer.", "ចម្លើយដែលអានទៅពីរោះ មិនមែនត្រឹមត្រូវជានិច្ចទេ។"],
      ["Check the result, the steps and the behavior.", "សូមពិនិត្យលទ្ធផល ជំហាន និងរបៀបដែល AI ធ្វើការជាមួយអ្នក។"],
      ["Tell AI exactly what is wrong. Then check again.", "សូមប្រាប់ AI ឱ្យច្បាស់ថាខុសត្រង់ណា។ បន្ទាប់មក ពិនិត្យម្តងទៀត។"],
    ],
    exercise: ["Ask an AI chat about something that you know very well, for example your village or your favorite sport. Use the checklist. What is good, and what is wrong? Do not use private information.", "សូមសួរ AI chat អំពីអ្វីមួយដែលអ្នកស្គាល់ច្បាស់ ឧទាហរណ៍ ភូមិរបស់អ្នក ឬកីឡាដែលអ្នកចូលចិត្ត។ សូមប្រើបញ្ជីពិនិត្យ។ តើអ្វីល្អ ហើយអ្វីខុស? កុំប្រើព័ត៌មានផ្ទាល់ខ្លួន។"],
    quiz: [{
      q: ["What is Discernment?", "តើ Discernment ជាអ្វី?"],
      a: [
        ["Writing long prompts", "ការសរសេរ prompt វែងៗ"],
        ["Checking if the work of AI is good enough to use", "ការពិនិត្យថាការងាររបស់ AI ល្អគ្រប់គ្រាន់សម្រាប់ប្រើឬទេ"],
        ["Choosing a new computer", "ការជ្រើសរើសកុំព្យូទ័រថ្មី"],
      ],
      right: 1,
      hint: ["Not yet. Think of quality control in a factory. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីការត្រួតពិនិត្យគុណភាពក្នុងរោងចក្រ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You check if the price in the message is right. What is this?", "អ្នកពិនិត្យថាតម្លៃក្នុងសារត្រឹមត្រូវឬទេ។ តើនេះជាអ្វី?"],
      a: [
        ["Product Discernment", "Product Discernment"],
        ["Process Discernment", "Process Discernment"],
        ["Performance Discernment", "Performance Discernment"],
      ],
      right: 0,
      hint: ["Not yet. You look at the result. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្នកកំពុងមើលលទ្ធផល។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You check the steps of a calculation. What is this?", "អ្នកពិនិត្យជំហាននៃការគណនា។ តើនេះជាអ្វី?"],
      a: [
        ["Performance Discernment", "Performance Discernment"],
        ["Product Discernment", "Product Discernment"],
        ["Process Discernment", "Process Discernment"],
      ],
      right: 2,
      hint: ["Not yet. You look at how AI got there. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្នកកំពុងមើលថា AI ធ្វើការដោយរបៀបណា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI says that every plan is great, but you need honest help. What do you check here?", "AI និយាយថាផែនការទាំងអស់ល្អណាស់ ប៉ុន្តែអ្នកត្រូវការជំនួយស្មោះត្រង់។ តើអ្នកពិនិត្យអ្វីនៅទីនេះ?"],
      a: [
        ["Performance Discernment", "Performance Discernment"],
        ["Process Discernment", "Process Discernment"],
        ["The price of the AI", "តម្លៃរបស់ AI"],
      ],
      right: 0,
      hint: ["Not yet. You look at how AI behaves with you. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្នកកំពុងមើលថា AI ធ្វើការជាមួយអ្នកបែបណា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["If the text sounds good, the facts are right. Is this right or wrong?", "បើអត្ថបទអានទៅពីរោះ ព័ត៌មានក៏ត្រឹមត្រូវដែរ។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 1,
      hint: ["Not yet. AI can sound sure and still be wrong. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI អាចនិយាយដូចជាប្រាកដ ប៉ុន្តែនៅតែខុស។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["It is easier to check the work of AI when you know the subject. Is this right or wrong?", "ការពិនិត្យការងាររបស់ AI ងាយជាង ពេលអ្នកស្គាល់ប្រធានបទនោះ។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 0,
      hint: ["Not yet. Piseth saw the mistake with the water at once. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ពិសិដ្ឋបានឃើញកំហុសអំពីទឹកភ្លាមៗ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI repaired the same mistake three times, but it is still there. What do you do?", "AI បានកែកំហុសដដែលបីដង ប៉ុន្តែវានៅតែមាន។ តើអ្នកធ្វើអ្វី?"],
      a: [
        ["Send the same prompt again", "ផ្ញើ prompt ដដែលម្តងទៀត"],
        ["Say nothing", "មិននិយាយអ្វី"],
        ["Give new information, or start a new chat with a summary", "ផ្តល់ព័ត៌មានថ្មី ឬចាប់ផ្តើម chat ថ្មីជាមួយសេចក្តីសង្ខេប"],
      ],
      right: 2,
      hint: ["Not yet. The old way did not help three times. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ របៀបចាស់មិនបានជួយបីដងហើយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI says: \"I tested it. It works!\" What do you do?", "AI និយាយថា៖ «ខ្ញុំបានសាកល្បងវាហើយ។ វាដំណើរការ!» តើអ្នកធ្វើអ្វី?"],
      a: [
        ["Give it to the customers at once", "ផ្តល់វាឱ្យអតិថិជនភ្លាមៗ"],
        ["Look at the test and try it yourself", "មើលការសាកល្បង ហើយសាកវាដោយខ្លួនឯង"],
        ["Thank AI and finish", "អរគុណ AI ហើយបញ្ចប់"],
      ],
      right: 1,
      hint: ["Not yet. Words are not a proof. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ពាក្យសម្តីមិនមែនជាភស្តុតាងទេ។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "291908": {
    about: ["You have finished all four skills. Here you see them together one more time.", "អ្នកបានរៀនចប់ជំនាញទាំងបួនហើយ។ នៅទីនេះ អ្នកនឹងឃើញជំនាញទាំងនោះរួមគ្នាម្តងទៀត។"],
    parts: [
      {
        title: ["The 4 Ds in Rithy's car wash", "4 Ds ក្នុងសេវាលាងរថយន្តរបស់រិទ្ធី"],
        text: [
          ["You built one app and used every skill.", "អ្នកបានបង្កើតកម្មវិធីមួយ ហើយបានប្រើជំនាញទាំងអស់។"],
        ],
        list: [
          ["Delegation: you decided what AI does and what the team does. AI offers free times. Sophal keeps the keys.", "Delegation៖ អ្នកបានសម្រេចថា AI ធ្វើអ្វី ហើយក្រុមការងារធ្វើអ្វី។ AI បង្ហាញម៉ោងទំនេរ។ សុផលជាអ្នករក្សាសោ។"],
          ["Description: you told AI clearly what you need. One time can be booked only once.", "Description៖ អ្នកបានប្រាប់ AI ឱ្យច្បាស់ពីអ្វីដែលអ្នកត្រូវការ។ ម៉ោងនីមួយៗអាចកក់បានតែម្តងប៉ុណ្ណោះ។"],
          ["Discernment: you checked the work of AI and found the mistakes.", "Discernment៖ អ្នកបានពិនិត្យការងាររបស់ AI ហើយរកឃើញកំហុស។"],
          ["Diligence: you protected private data, you were honest, and you took responsibility.", "Diligence៖ អ្នកបានការពារព័ត៌មានផ្ទាល់ខ្លួន ស្មោះត្រង់ និងទទួលខុសត្រូវ។"],
        ],
      },
      {
        title: ["Three ways to work with AI", "របៀបធ្វើការជាមួយ AI ចំនួនបី"],
        text: [
          ["You know these three from the start of the course. All of them are in the car wash.", "អ្នកស្គាល់របៀបទាំងបីនេះតាំងពីដើមវគ្គសិក្សា។ របៀបទាំងអស់មានក្នុងសេវាលាងរថយន្ត។"],
        ],
        list: [
          ["Automation: AI writes the message \"Your car is ready\".", "Automation៖ AI សរសេរសារ «រថយន្តរបស់អ្នករួចរាល់ហើយ»។"],
          ["Augmentation: Vanna and AI plan the night together when Piseth is sick.", "Augmentation៖ វណ្ណា និង AI រៀបចំផែនការសម្រាប់ការងារពេលយប់ជាមួយគ្នា ពេលពិសិដ្ឋឈឺ។"],
          ["Agency: AI offers free times all night by itself and follows the rules of the team.", "Agency៖ AI ផ្តល់ម៉ោងទំនេរពេញមួយយប់ដោយខ្លួនឯង ហើយធ្វើតាមច្បាប់របស់ក្រុមការងារ។"],
        ],
      },
      {
        title: ["AI is not magic", "AI មិនមែនជាវេទមន្តទេ"],
        text: [
          ["AI is only as useful and as safe as we make it.", "AI មានប្រយោជន៍ និងមានសុវត្ថិភាព អាស្រ័យលើរបៀបដែលយើងប្រើវា។"],
          ["Nobody books on Mondays. A new AI does not solve this. Rithy must first ask the car owners why.", "គ្មាននរណាកក់នៅថ្ងៃចន្ទទេ។ AI ថ្មីមិនដោះស្រាយបញ្ហានេះទេ។ ដំបូង រិទ្ធីត្រូវសួរម្ចាស់រថយន្តថាហេតុអ្វី។"],
          ["The better you know your own work, the more AI can help you.", "អ្នកកាន់តែស្គាល់ការងាររបស់ខ្លួនច្បាស់ AI កាន់តែអាចជួយអ្នកបានច្រើន។"],
          ["You do not need to be perfect. Practice a little every day.", "អ្នកមិនចាំបាច់ល្អឥតខ្ចោះទេ។ សូមអនុវត្តបន្តិចម្តងៗរាល់ថ្ងៃ។"],
        ],
      },
      {
        title: ["AI changes, these skills stay", "AI ផ្លាស់ប្តូរ ប៉ុន្តែជំនាញទាំងនេះនៅដដែល"],
        text: [
          ["New AI tools come every month. Use the same four questions with each of them.", "មានឧបករណ៍ AI ថ្មីៗចេញមករៀងរាល់ខែ។ សូមប្រើសំណួរទាំងបួនដដែលជាមួយឧបករណ៍នីមួយៗ។"],
        ],
        list: [
          ["What does AI do, and what do I do?", "តើ AI ធ្វើអ្វី ហើយខ្ញុំធ្វើអ្វី?"],
          ["Did I explain it clearly?", "តើខ្ញុំបានពន្យល់ច្បាស់ទេ?"],
          ["Is the work good and right?", "តើការងារនេះល្អ និងត្រឹមត្រូវទេ?"],
          ["Can I be responsible for it?", "តើខ្ញុំអាចទទួលខុសត្រូវចំពោះវាបានទេ?"],
        ],
      },
      {
        title: ["What comes next?", "តើត្រូវធ្វើអ្វីបន្ទាប់?"],
        text: [
          ["Get your certificate for this course on the Claude partner portal. Then start the next course.", "សូមទទួលវិញ្ញាបនបត្រសម្រាប់វគ្គសិក្សានេះនៅលើ Claude partner portal។ បន្ទាប់មក ចាប់ផ្តើមវគ្គសិក្សាបន្ទាប់។"],
          ["This certificate is for the course. It is not the Architect exam.", "វិញ្ញាបនបត្រនេះសម្រាប់វគ្គសិក្សា។ វាមិនមែនជាការប្រឡង Architect ទេ។"],
        ],
      },
    ],
    remember: [
      ["AI helps you. You think, you check and you decide.", "AI ជួយអ្នក។ អ្នកជាអ្នកគិត ពិនិត្យ និងសម្រេចចិត្ត។"],
    ],
    exercise: ["Explain the 4 Ds to a friend or to your family with one example from your own life. Can they understand it?", "សូមពន្យល់ 4 Ds ដល់មិត្តភក្តិ ឬគ្រួសាររបស់អ្នក ដោយប្រើឧទាហរណ៍មួយពីជីវិតរបស់អ្នក។ តើពួកគេអាចយល់បានទេ?"],
    finalQuiz: { title: ["Final questions", "សំណួរចុងក្រោយ"], text: ["Twelve questions from the whole course. You can try as often as you like.", "មានសំណួរចំនួនដប់ពីរពីវគ្គសិក្សាទាំងមូល។ អ្នកអាចសាកល្បងឆ្លើយប៉ុន្មានដងក៏បាន។"], count: 12, from: ["291863","291870","291876","291879","291880","291883","291891","291895","291898","291904"] },
  },
  "291904": {
    about: ["Diligence means using AI in an honest and careful way, and being responsible for the result. You decide in six situations from Rithy's night car wash.", "Diligence មានន័យថាប្រើ AI ដោយស្មោះត្រង់ និងប្រុងប្រយ័ត្ន ហើយទទួលខុសត្រូវចំពោះលទ្ធផល។ អ្នកនឹងសម្រេចចិត្តក្នុងស្ថានភាពទាំងប្រាំមួយនៃសេវាលាងរថយន្តពេលយប់របស់រិទ្ធី។"],
    parts: [
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet four English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសបួន ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
          ["These words help you check the work of AI. You do not need to build them into your app.", "ពាក្យទាំងនេះជួយអ្នកពិនិត្យការងាររបស់ AI។ អ្នកមិនចាំបាច់ដាក់វាចូលទៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
        ],
        list: [
          ["Creation Diligence: be careful which AI you use and what you give it. Example: do not give the phone numbers of customers to a free AI chat.", "Creation Diligence៖ ប្រុងប្រយ័ត្នថាអ្នកប្រើ AI មួយណា និងផ្តល់ព័ត៌មានអ្វីខ្លះឱ្យវា។ ឧទាហរណ៍៖ កុំផ្តល់លេខទូរសព្ទរបស់អតិថិជនឱ្យ AI chat ឥតគិតថ្លៃ។"],
          ["Transparency Diligence: be honest and tell people that AI helped. Example: the helper in the app says that it is an AI.", "Transparency Diligence៖ ស្មោះត្រង់ ហើយប្រាប់គេថា AI បានជួយ។ ឧទាហរណ៍៖ ជំនួយការក្នុងកម្មវិធីប្រាប់ថាវាជា AI។"],
          ["Deployment Diligence: check the work before you use or send it, and be responsible for it.", "Deployment Diligence៖ ពិនិត្យការងារមុនពេលប្រើ ឬផ្ញើវា ហើយទទួលខុសត្រូវចំពោះវា។"],
          ["Private data: information about a person, for example the name, phone number or address.", "Private data៖ ព័ត៌មានផ្ទាល់ខ្លួនរបស់មនុស្សម្នាក់ ឧទាហរណ៍ ឈ្មោះ លេខទូរសព្ទ ឬអាសយដ្ឋាន។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
    ],
    remember: [
      ["Protect private data. Give AI only what the work needs.", "សូមការពារព័ត៌មានផ្ទាល់ខ្លួន។ ផ្តល់ឱ្យ AI តែអ្វីដែលការងារត្រូវការ។"],
      ["Be honest. Tell people when AI helped or when they talk to an AI.", "សូមស្មោះត្រង់។ ប្រាប់គេពេល AI បានជួយ ឬពេលពួកគេកំពុងនិយាយជាមួយ AI។"],
      ["Check the work before you send it. You are responsible, not AI.", "សូមពិនិត្យការងារមុនពេលផ្ញើវា។ អ្នកជាអ្នកទទួលខុសត្រូវ មិនមែន AI ទេ។"],
    ],
    exercise: ["Think of an AI tool that you use. What does it do with your data? Look for the answer in its settings or its privacy page.", "សូមគិតអំពីឧបករណ៍ AI មួយដែលអ្នកប្រើ។ តើវាចាត់ចែងទិន្នន័យរបស់អ្នកយ៉ាងដូចម្តេច? សូមរកចម្លើយក្នុងការកំណត់ ឬទំព័រឯកជនភាពរបស់វា។"],
    quiz: [{
      q: ["What is Diligence?", "តើ Diligence ជាអ្វី?"],
      a: [
        ["Using AI as often as possible", "ការប្រើ AI ឱ្យបានញឹកញាប់បំផុត"],
        ["Writing the longest prompt", "ការសរសេរ prompt វែងបំផុត"],
        ["Using AI carefully and honestly, and being responsible", "ការប្រើ AI ដោយប្រុងប្រយ័ត្ន ស្មោះត្រង់ និងទទួលខុសត្រូវ"],
      ],
      right: 2,
      hint: ["Not yet. Who is responsible for the work? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណាទទួលខុសត្រូវចំពោះការងារ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Before you start, you check what an AI tool does with your data. What is this?", "មុនពេលចាប់ផ្តើម អ្នកពិនិត្យថាឧបករណ៍ AI ចាត់ចែងទិន្នន័យរបស់អ្នកយ៉ាងដូចម្តេច។ តើនេះជាអ្វី?"],
      a: [
        ["Creation Diligence", "Creation Diligence"],
        ["Transparency Diligence", "Transparency Diligence"],
        ["Deployment Diligence", "Deployment Diligence"],
      ],
      right: 0,
      hint: ["Not yet. It is about which AI you use and what you give it. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាទាក់ទងនឹង AI ដែលអ្នកប្រើ និងអ្វីដែលអ្នកផ្តល់ឱ្យវា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You tell your client that AI helped you. What is this?", "អ្នកប្រាប់អតិថិជនថា AI បានជួយអ្នក។ តើនេះជាអ្វី?"],
      a: [
        ["Deployment Diligence", "Deployment Diligence"],
        ["Transparency Diligence", "Transparency Diligence"],
        ["Creation Diligence", "Creation Diligence"],
      ],
      right: 1,
      hint: ["Not yet. It is about being honest with people. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាទាក់ទងនឹងភាពស្មោះត្រង់ជាមួយមនុស្ស។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You check all facts before you send the report. What is this?", "អ្នកពិនិត្យព័ត៌មានទាំងអស់មុនពេលផ្ញើរបាយការណ៍។ តើនេះជាអ្វី?"],
      a: [
        ["Creation Diligence", "Creation Diligence"],
        ["Transparency Diligence", "Transparency Diligence"],
        ["Deployment Diligence", "Deployment Diligence"],
      ],
      right: 2,
      hint: ["Not yet. It is about the moment when other people get your work. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាទាក់ទងនឹងពេលដែលអ្នកដទៃទទួលបានការងាររបស់អ្នក។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["If AI makes a mistake in your work, AI is responsible. Is this right or wrong?", "បើ AI ធ្វើខុសក្នុងការងាររបស់អ្នក AI ជាអ្នកទទួលខុសត្រូវ។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 1,
      hint: ["Not yet. Who used the work and sent it? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណាបានប្រើការងារនោះ ហើយផ្ញើវា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["An AI helper should tell customers that it is an AI. Is this right or wrong?", "ជំនួយការ AI គួរប្រាប់អតិថិជនថាវាជា AI។ តើនេះត្រឹមត្រូវ ឬខុស?"],
      a: [
        ["Right", "ត្រឹមត្រូវ"],
        ["Wrong", "ខុស"],
      ],
      right: 0,
      hint: ["Not yet. Think of Malis at 2 o'clock at night. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីម៉ាលីសនៅម៉ោង ២ យប់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What can you give to a free AI chat?", "តើអ្នកអាចផ្តល់អ្វីឱ្យ AI chat ឥតគិតថ្លៃ?"],
      a: [
        ["A list with names and phone numbers of customers", "បញ្ជីឈ្មោះ និងលេខទូរសព្ទរបស់អតិថិជន"],
        ["The password of your email", "ពាក្យសម្ងាត់អ៊ីមែលរបស់អ្នក"],
        ["A text without private data", "អត្ថបទដែលគ្មានព័ត៌មានផ្ទាល់ខ្លួន"],
      ],
      right: 2,
      hint: ["Not yet. Would the person agree if you shared it? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើម្ចាស់ព័ត៌មាននោះយល់ព្រមទេ បើអ្នកចែករំលែកវា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["AI helps to choose people for a job. What is important?", "AI ជួយជ្រើសរើសមនុស្សសម្រាប់ការងារ។ តើអ្វីសំខាន់?"],
      a: [
        ["A person checks if it is fair and decides", "មនុស្សម្នាក់ពិនិត្យថាវាយុត្តិធម៌ ហើយសម្រេចចិត្ត"],
        ["AI decides alone, because it is fast", "AI សម្រេចតែម្នាក់ឯង ព្រោះវាលឿន"],
        ["Only young people are chosen", "ជ្រើសរើសតែមនុស្សវ័យក្មេង"],
      ],
      right: 0,
      hint: ["Not yet. AI can repeat unfair ideas. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ AI អាចចម្លងគំនិតមិនយុត្តិធម៌។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287818": {
    about: ["In Part 1, you talked to AI. In Part 2, your own app talks to AI. This lesson is the bridge between the two parts.", "នៅផ្នែកទី ១ អ្នកបាននិយាយជាមួយ AI។ នៅផ្នែកទី ២ កម្មវិធីរបស់អ្នកផ្ទាល់នឹងនិយាយជាមួយ AI។ មេរៀននេះជាស្ពានភ្ជាប់ផ្នែកទាំងពីរ។"],
    note: [
      ["If you study computer science or software development, you have probably heard the word API.", "ប្រសិនបើអ្នករៀនវិទ្យាសាស្ត្រកុំព្យូទ័រ ឬការអភិវឌ្ឍកម្មវិធី អ្នកប្រហែលជាធ្លាប់ឮពាក្យ API រួចហើយ។"],
      ["In the practices of Part 1, many answers were prepared. Some answers came from a free AI, through the API connection of our website. That was good for practice, but it is not yet how you build a professional app.", "ក្នុងលំហាត់នៃផ្នែកទី ១ ចម្លើយជាច្រើនត្រូវបានរៀបចំទុកជាមុន។ ចម្លើយខ្លះបានមកពី AI ឥតគិតថ្លៃ តាមរយៈការតភ្ជាប់ API របស់គេហទំព័រយើង។ វាល្អសម្រាប់ការអនុវត្ត ប៉ុន្តែវាមិនទាន់ជារបៀបបង្កើតកម្មវិធីប្រកបដោយវិជ្ជាជីវៈនៅឡើយទេ។"],
      ["From now on, you learn how to connect your own app to Claude. The same idea also works with other AI.", "ចាប់ពីពេលនេះទៅ អ្នកនឹងរៀនពីរបៀបតភ្ជាប់កម្មវិធីរបស់អ្នកផ្ទាល់ទៅកាន់ Claude។ គំនិតដដែលនេះក៏ប្រើបានជាមួយ AI ផ្សេងទៀតដែរ។"],
    ],
    parts: [
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet five English words that may be new to you. Developers use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសប្រាំ ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកអភិវឌ្ឍកម្មវិធីប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
        ],
        list: [
          ["API: a way for one program to ask another program for something.", "API៖ វិធីដែលកម្មវិធីមួយស្នើសុំអ្វីមួយពីកម្មវិធីមួយទៀត។"],
          ["Request: the message that your program sends. Example: the question of a car owner.", "Request៖ សារដែលកម្មវិធីរបស់អ្នកផ្ញើទៅ។ ឧទាហរណ៍៖ សំណួររបស់ម្ចាស់រថយន្ត។"],
          ["Response: the answer that comes back to your program.", "Response៖ ចម្លើយដែលត្រឡប់មកកម្មវិធីរបស់អ្នកវិញ។"],
          ["API key: a secret code that shows which account sends the request and who pays for it.", "API key៖ លេខកូដសម្ងាត់ដែលបង្ហាញថាគណនីមួយណាជាអ្នកផ្ញើ request និងនរណាជាអ្នកបង់ប្រាក់។"],
          ["Server: a computer of the app owner that runs the hidden part of the app. The users cannot look inside it.", "Server៖ កុំព្យូទ័ររបស់ម្ចាស់កម្មវិធី ដែលដំណើរការផ្នែកដែលមើលមិនឃើញនៃកម្មវិធី។ អ្នកប្រើប្រាស់មើលខាងក្នុងវាមិនបានទេ។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
      {
        title: ["You, or your app?", "អ្នក ឬកម្មវិធីរបស់អ្នក?"],
        text: [
          ["Rithy can open an AI chat and ask one question. He reads the answer and copies it. That is fine for one person.", "រិទ្ធីអាចបើក AI chat ហើយសួរសំណួរមួយ។ គាត់អានចម្លើយ ហើយចម្លងវា។ វាល្អសម្រាប់មនុស្សម្នាក់។"],
          ["But 500 car owners can send a question at night, when Rithy sleeps. He cannot copy and paste 500 answers. His app must ask the AI by itself. For this, the app uses an API.", "ប៉ុន្តែម្ចាស់រថយន្ត ៥០០ នាក់អាចផ្ញើសំណួរនៅពេលយប់ ពេលរិទ្ធីគេង។ គាត់មិនអាចចម្លង និងបិទភ្ជាប់ចម្លើយ ៥០០ បានទេ។ កម្មវិធីរបស់គាត់ត្រូវសួរ AI ដោយខ្លួនឯង។ សម្រាប់ការងារនេះ កម្មវិធីប្រើ API។"],
        ],
        list: [
          ["Part 1: a person writes, and a person reads the answer.", "ផ្នែកទី ១៖ មនុស្សសរសេរ ហើយមនុស្សអានចម្លើយ។"],
          ["Part 2: the app sends the question, and the app receives the answer.", "ផ្នែកទី ២៖ កម្មវិធីផ្ញើសំណួរ ហើយកម្មវិធីទទួលចម្លើយ។"],
        ],
      },
      {
        title: ["The way of one question", "ដំណើររបស់សំណួរមួយ"],
        text: [
          ["Malis writes in the app: \"Can you wash my car tonight?\" This is what happens:", "ម៉ាលីសសរសេរក្នុងកម្មវិធី៖ «តើអាចលាងរថយន្តរបស់ខ្ញុំយប់នេះបានទេ?» នេះជាអ្វីដែលកើតឡើង៖"],
        ],
        list: [
          ["1. The app sends the question to Rithy's server.", "១. កម្មវិធីផ្ញើសំណួរទៅ server របស់រិទ្ធី។"],
          ["2. The server adds the API key and the rules of the shop. Then it sends a request to Claude.", "២. Server បន្ថែម API key និងច្បាប់របស់ហាង។ បន្ទាប់មក វាផ្ញើ request ទៅ Claude។"],
          ["3. Claude sends a response to the server.", "៣. Claude ផ្ញើ response មក server វិញ។"],
          ["4. The server checks the response, and the app shows it to Malis.", "៤. Server ពិនិត្យ response ហើយកម្មវិធីបង្ហាញវាដល់ម៉ាលីស។"],
        ],
      },
      {
        title: ["The same request in Python", "Request ដដែលជាភាសា Python"],
        text: [
          ["You do not need to understand every word now. Click a line to read what it does.", "អ្នកមិនចាំបាច់យល់គ្រប់ពាក្យឥឡូវនេះទេ។ សូមចុចលើបន្ទាត់មួយ ដើម្បីអានថាវាធ្វើអ្វី។"],
        ],
        code: {
          file: "ask_claude.py",
          text: `reply = client.messages.create(
    model=MODEL,
    max_tokens=1000,
    system="You help the customers of a night car wash.",
    messages=[
        {"role": "user", "content": "Can you wash my car tonight?"}
    ],
)
for block in reply.content:
    if block.type == "text":
        print(block.text)`,
          notes: [
            { lines: [1, 1], text: ["Here the server sends a request to Claude. The response comes back into \"reply\".", "នៅទីនេះ server ផ្ញើ request ទៅ Claude។ Response ត្រឡប់មកដាក់ក្នុង «reply»។"] },
            { lines: [2, 2], text: ["Which Claude model answers. You choose it in the next lesson.", "ម៉ូដែល Claude មួយណាដែលឆ្លើយ។ អ្នកនឹងជ្រើសរើសវានៅមេរៀនបន្ទាប់។"] },
            { lines: [3, 3], text: ["The limit for the length of the answer. Tokens are small pieces of text.", "ដែនកំណត់សម្រាប់ប្រវែងចម្លើយ។ Token ជាបំណែកអត្ថបទតូចៗ។"] },
            { lines: [4, 4], text: ["The rules of the shop. The customer does not see them.", "ច្បាប់របស់ហាង។ អតិថិជនមើលមិនឃើញច្បាប់ទាំងនេះទេ។"] },
            { lines: [5, 7], text: ["The conversation. \"user\" means that this message comes from the customer.", "ការសន្ទនា។ «user» មានន័យថាសារនេះមកពីអតិថិជន។"] },
            { lines: [9, 11], text: ["These lines look at every part of the answer and show only the text.", "បន្ទាត់ទាំងនេះពិនិត្យមើលផ្នែកនីមួយៗនៃចម្លើយ ហើយបង្ហាញតែអត្ថបទប៉ុណ្ណោះ។"] },
          ],
        },
        answer: ["Yes, we wash cars at night. What time can we start, and where is your car parked?", "បាន យើងទទួលលាងរថយន្តនៅពេលយប់។ តើយើងអាចចាប់ផ្តើមនៅម៉ោងប៉ុន្មាន ហើយរថយន្តរបស់អ្នកចតនៅឯណា?"],
      },
      {
        title: ["Three rules for a professional", "ច្បាប់បីសម្រាប់អ្នកជំនាញ"],
        text: [
          ["Almost everyone can connect an app to AI. A professional connects it well. Keep these three words in mind in every lesson of Part 2.", "ស្ទើរតែគ្រប់គ្នាអាចតភ្ជាប់កម្មវិធីទៅ AI បាន។ អ្នកជំនាញតភ្ជាប់វាបានល្អ។ សូមចងចាំពាក្យបីនេះក្នុងគ្រប់មេរៀននៃផ្នែកទី ២។"],
        ],
        list: [
          ["Efficient: choose a model that fits the job, and send only what is needed. Every request costs money and time.", "មានប្រសិទ្ធភាព៖ ជ្រើសរើសម៉ូដែលដែលសមនឹងការងារ ហើយផ្ញើតែអ្វីដែលត្រូវការ។ រាល់ request ចំណាយប្រាក់ និងពេលវេលា។"],
          ["Secure: keep the API key on the server. Never put it in the app, in a chat or on GitHub. Whoever has the key can use your money.", "មានសុវត្ថិភាព៖ រក្សា API key នៅលើ server។ កុំដាក់វាក្នុងកម្មវិធី ក្នុង chat ឬលើ GitHub ឱ្យសោះ។ នរណាដែលមាន key អាចប្រើប្រាក់របស់អ្នកបាន។"],
          ["Professional: plan for problems. The answer can be wrong, slow, or not come at all. The app must still help the customer.", "ប្រកបដោយវិជ្ជាជីវៈ៖ រៀបផែនការសម្រាប់បញ្ហា។ ចម្លើយអាចខុស យឺត ឬគ្មានចម្លើយសោះ។ កម្មវិធីនៅតែត្រូវជួយអតិថិជន។"],
        ],
      },
      {
        title: ["Get the best out of the AI", "ទទួលបានលទ្ធផលល្អបំផុតពី AI"],
        text: [
          ["The API only opens the door. The result still depends on you. You still need the 4 Ds from Part 1: decide the job, explain it clearly, check the answer and be responsible.", "API គ្រាន់តែបើកទ្វារប៉ុណ្ណោះ។ លទ្ធផលនៅតែអាស្រ័យលើអ្នក។ អ្នកនៅតែត្រូវការ 4 Ds ពីផ្នែកទី ១៖ សម្រេចការងារ ពន្យល់ឱ្យច្បាស់ ពិនិត្យចម្លើយ និងទទួលខុសត្រូវ។"],
          ["In Part 2 you learn to choose a model, to give it rules, to test your prompts, and to give Claude tools, so that it can really make a booking.", "នៅផ្នែកទី ២ អ្នករៀនជ្រើសរើសម៉ូដែល ផ្តល់ច្បាប់ឱ្យវា សាកល្បង prompt របស់អ្នក និងផ្តល់ tool ឱ្យ Claude ដើម្បីឱ្យវាអាចធ្វើការកក់បានពិតប្រាកដ។"],
          ["Other AI companies also have an API. The names, the prices and some details are different, but the idea is the same: request, response, and a secret key.", "ក្រុមហ៊ុន AI ផ្សេងទៀតក៏មាន API ដែរ។ ឈ្មោះ តម្លៃ និងព័ត៌មានលម្អិតខ្លះខុសគ្នា ប៉ុន្តែគំនិតគឺដូចគ្នា៖ request, response និង key សម្ងាត់។"],
        ],
        after: [
          ["You do not need to pay for our lessons. The answers of Claude in the lessons of Part 2 are prepared, so you do not need an API key.", "អ្នកមិនចាំបាច់បង់ប្រាក់សម្រាប់មេរៀនរបស់យើងទេ។ ចម្លើយរបស់ Claude ក្នុងមេរៀននៃផ្នែកទី ២ ត្រូវបានរៀបចំទុកជាមុន ដូច្នេះអ្នកមិនត្រូវការ API key ទេ។"],
        ],
      },
    ],
    remember: [
      ["An API lets your app ask the AI by itself.", "API អនុញ្ញាតឱ្យកម្មវិធីរបស់អ្នកសួរ AI ដោយខ្លួនឯង។"],
      ["The API key is a secret. It stays on the server.", "API key ជារឿងសម្ងាត់។ វានៅលើ server ជានិច្ច។"],
      ["Three rules: efficient, secure, professional.", "ច្បាប់បី៖ មានប្រសិទ្ធភាព មានសុវត្ថិភាព និងប្រកបដោយវិជ្ជាជីវៈ។"],
    ],
    exercise: ["Think of one app that you use every day. Which question could this app send to an AI? What should the app do when the AI does not answer?", "សូមគិតអំពីកម្មវិធីមួយដែលអ្នកប្រើរាល់ថ្ងៃ។ តើកម្មវិធីនេះអាចផ្ញើសំណួរអ្វីទៅ AI? តើកម្មវិធីគួរធ្វើអ្វី ពេល AI មិនឆ្លើយតប?"],
    quiz: [{
      q: ["What is an API?", "តើ API ជាអ្វី?"],
      a: [
        ["A new AI model", "ម៉ូដែល AI ថ្មីមួយ"],
        ["A way for one program to ask another program", "វិធីដែលកម្មវិធីមួយស្នើសុំពីកម្មវិធីមួយទៀត"],
        ["A screen where people chat", "អេក្រង់ដែលមនុស្សជជែកគ្នា"],
      ],
      right: 1,
      hint: ["Not yet. Who talks to whom: a person or a program? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណានិយាយជាមួយនរណា៖ មនុស្ស ឬកម្មវិធី? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is new in Part 2?", "តើមានអ្វីថ្មីនៅផ្នែកទី ២?"],
      a: [
        ["Rithy copies every answer by hand", "រិទ្ធីចម្លងចម្លើយនីមួយៗដោយដៃ"],
        ["The 4 Ds are not needed now", "លែងត្រូវការ 4 Ds ទៀតហើយ"],
        ["Your own app talks to the AI", "កម្មវិធីរបស់អ្នកផ្ទាល់និយាយជាមួយ AI"],
      ],
      right: 2,
      hint: ["Not yet. Think of 500 questions at night. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីសំណួរ ៥០០ នៅពេលយប់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Where does Rithy keep the API key?", "តើរិទ្ធីរក្សា API key នៅកន្លែងណា?"],
      a: [
        ["On his server", "លើ server របស់គាត់"],
        ["Inside the app on the phones of the customers", "ក្នុងកម្មវិធីលើទូរសព្ទរបស់អតិថិជន"],
        ["On GitHub, so that his team can find it", "លើ GitHub ដើម្បីឱ្យក្រុមការងាររបស់គាត់រកឃើញ"],
      ],
      right: 0,
      hint: ["Not yet. Which place can strangers not see? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើកន្លែងណាដែលអ្នកដទៃមើលមិនឃើញ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Malis asks a question in the app. What does the server send to Claude?", "ម៉ាលីសសួរសំណួរក្នុងកម្មវិធី។ តើ server ផ្ញើអ្វីទៅ Claude?"],
      a: [
        ["A response", "Response មួយ"],
        ["A server", "Server មួយ"],
        ["A request", "Request មួយ"],
      ],
      right: 2,
      hint: ["Not yet. One word is for asking, the other is for the answer. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ពាក្យមួយសម្រាប់ការស្នើសុំ ពាក្យមួយទៀតសម្រាប់ចម្លើយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["A friend asks for your API key, \"only for one test\". What do you do?", "មិត្តភក្តិម្នាក់សុំ API key របស់អ្នក «សម្រាប់តែការសាកល្បងមួយដង»។ តើអ្នកធ្វើអ្វី?"],
      a: [
        ["Send it in a private chat", "ផ្ញើវាក្នុង chat ឯកជន"],
        ["Do not share it", "មិនចែករំលែកវាទេ"],
        ["Share it and delete the message later", "ចែករំលែកវា ហើយលុបសារនៅពេលក្រោយ"],
      ],
      right: 1,
      hint: ["Not yet. Who pays when your friend uses the key? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណាជាអ្នកបង់ប្រាក់ ពេលមិត្តភក្តិរបស់អ្នកប្រើ key? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which app is efficient?", "តើកម្មវិធីមួយណាមានប្រសិទ្ធភាព?"],
      a: [
        ["It uses a model that fits the job and sends only what is needed", "វាប្រើម៉ូដែលដែលសមនឹងការងារ ហើយផ្ញើតែអ្វីដែលត្រូវការ"],
        ["It always uses the strongest model", "វាប្រើម៉ូដែលខ្លាំងបំផុតជានិច្ច"],
        ["It sends all customer data with every question", "វាផ្ញើទិន្នន័យអតិថិជនទាំងអស់ជាមួយគ្រប់សំណួរ"],
      ],
      right: 0,
      hint: ["Not yet. Every request costs money and time. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ រាល់ request ចំណាយប្រាក់ និងពេលវេលា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Claude does not answer for a moment. What does a professional app do?", "Claude មិនឆ្លើយតបមួយភ្លែត។ តើកម្មវិធីប្រកបដោយវិជ្ជាជីវៈធ្វើអ្វី?"],
      a: [
        ["It shows an empty page", "វាបង្ហាញទំព័រទទេ"],
        ["It invents an answer", "វាប្រឌិតចម្លើយមួយ"],
        ["It tells the customer, and tries again or calls a person", "វាប្រាប់អតិថិជន ហើយព្យាយាមម្តងទៀត ឬទាក់ទងបុគ្គលិក"],
      ],
      right: 2,
      hint: ["Not yet. The customer still needs help. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អតិថិជននៅតែត្រូវការជំនួយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You connect the app to another AI company. What stays the same?", "អ្នកតភ្ជាប់កម្មវិធីទៅក្រុមហ៊ុន AI ផ្សេងទៀត។ តើអ្វីនៅដដែល?"],
      a: [
        ["The price", "តម្លៃ"],
        ["The idea of request and response", "គំនិតនៃ request និង response"],
        ["The names of the models", "ឈ្មោះរបស់ម៉ូដែល"],
      ],
      right: 1,
      hint: ["Not yet. Prices and names are different in every company. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តម្លៃ និងឈ្មោះខុសគ្នានៅគ្រប់ក្រុមហ៊ុន។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287726": {
    about: ["Malis presses \"Send\" in Rithy's app. In a few seconds she reads an answer. This lesson shows what happens in between.", "ម៉ាលីសចុច «ផ្ញើ» ក្នុងកម្មវិធីរបស់រិទ្ធី។ ប៉ុន្មានវិនាទីក្រោយមក គាត់អានចម្លើយ។ មេរៀននេះបង្ហាញពីអ្វីដែលកើតឡើងនៅចន្លោះនោះ។"],
    parts: [
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet six English words that may be new to you. People who work with AI use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសប្រាំមួយ ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកដែលធ្វើការជាមួយ AI ប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
          ["Four of them explain how the AI works inside. You do not need to build them into your app.", "ពាក្យបួនក្នុងចំណោមនោះពន្យល់ពីរបៀបដែល AI ដំណើរការខាងក្នុង។ អ្នកមិនចាំបាច់បង្កើតវានៅក្នុងកម្មវិធីរបស់អ្នកទេ។"],
        ],
        list: [
          ["SDK: a ready-made toolbox for your programming language. It sends the request for you.", "SDK៖ ប្រអប់ឧបករណ៍ដែលមានស្រាប់សម្រាប់ភាសាសរសេរកម្មវិធីរបស់អ្នក។ វាផ្ញើ request ជំនួសអ្នក។"],
          ["Token: a small piece of text. It can be a word, a part of a word or a sign.", "Token៖ បំណែកអត្ថបទតូចមួយ។ វាអាចជាពាក្យមួយ ផ្នែកមួយនៃពាក្យ ឬសញ្ញាមួយ។"],
          ["Embedding: a long list of numbers for one token. It holds the possible meanings of the token.", "Embedding៖ បញ្ជីលេខវែងមួយសម្រាប់ token មួយ។ វាផ្ទុកអត្ថន័យដែលអាចមានរបស់ token នោះ។"],
          ["Contextualization: the AI looks at the other tokens around it to find the right meaning.", "Contextualization៖ AI មើល token ផ្សេងទៀតនៅជុំវិញ ដើម្បីរកអត្ថន័យត្រឹមត្រូវ។"],
          ["Generation: the AI writes the answer, one token after the other.", "Generation៖ AI សរសេរចម្លើយ ម្តងមួយ token។"],
          ["Stop reason: the word in the response that tells your app why the AI stopped writing.", "Stop reason៖ ពាក្យក្នុង response ដែលប្រាប់កម្មវិធីរបស់អ្នកថាហេតុអ្វី AI ឈប់សរសេរ។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
      {
        title: ["Five steps, there and back", "ប្រាំជំហាន ទៅ និងត្រឡប់មកវិញ"],
        text: [
          ["Malis asks: \"Can you wash my car tonight?\"", "ម៉ាលីសសួរ៖ «តើអាចលាងរថយន្តរបស់ខ្ញុំយប់នេះបានទេ?»"],
        ],
        list: [
          ["1. The app sends the question to Rithy's server.", "១. កម្មវិធីផ្ញើសំណួរទៅ server របស់រិទ្ធី។"],
          ["2. The server sends a request to the Claude API. The SDK helps with this.", "២. Server ផ្ញើ request ទៅ Claude API។ SDK ជួយក្នុងជំហាននេះ។"],
          ["3. The model reads the question and writes an answer.", "៣. ម៉ូដែលអានសំណួរ ហើយសរសេរចម្លើយ។"],
          ["4. The API sends the response to the server.", "៤. API ផ្ញើ response ទៅ server វិញ។"],
          ["5. The server sends the text to the app, and Malis reads it.", "៥. Server ផ្ញើអត្ថបទទៅកម្មវិធី ហើយម៉ាលីសអានវា។"],
        ],
        after: [
          ["Why not go directly from the phone to Claude? Then the API key must be inside the app, and a clever person can take it out. So the server always stands in the middle.", "ហេតុអ្វីមិនផ្ញើពីទូរសព្ទទៅ Claude ដោយផ្ទាល់? បើធ្វើដូច្នេះ API key ត្រូវនៅក្នុងកម្មវិធី ហើយអ្នកមានជំនាញអាចយកវាចេញបាន។ ដូច្នេះ server ត្រូវនៅកណ្តាលជានិច្ច។"],
        ],
      },
      {
        title: ["What the request needs", "អ្វីដែល request ត្រូវការ"],
        text: [
          ["Every request to Claude has these four things:", "គ្រប់ request ទៅ Claude ត្រូវមានចំណុចបួននេះ៖"],
        ],
        list: [
          ["The API key: who is asking, and who pays.", "API key៖ នរណាកំពុងសួរ និងនរណាបង់ប្រាក់។"],
          ["The model: which Claude should answer.", "ម៉ូដែល៖ Claude មួយណាគួរឆ្លើយ។"],
          ["The messages: what the customer wrote.", "Messages៖ អ្វីដែលអតិថិជនបានសរសេរ។"],
          ["Max tokens: the limit for the length of the answer.", "Max tokens៖ ដែនកំណត់សម្រាប់ប្រវែងចម្លើយ។"],
        ],
      },
      {
        title: ["Inside the model", "នៅខាងក្នុងម៉ូដែល"],
        text: [
          ["Another owner writes: \"Where do I park my car?\" The model works in four steps:", "ម្ចាស់រថយន្តម្នាក់ទៀតសរសេរ៖ «Where do I park my car?»។ ម៉ូដែលធ្វើការជាបួនជំហាន៖"],
        ],
        list: [
          ["1. Tokens: the sentence is cut into small pieces: Where, do, I, park, my, car, ?", "១. Token៖ ប្រយោគត្រូវបានកាត់ជាបំណែកតូចៗ៖ Where, do, I, park, my, car, ?"],
          ["2. Embeddings: every piece becomes a long list of numbers, because the model calculates with numbers.", "២. Embedding៖ បំណែកនីមួយៗក្លាយជាបញ្ជីលេខវែងមួយ ព្រោះម៉ូដែលគណនាដោយលេខ។"],
          ["3. Contextualization: \"park\" can be a garden, or to leave a car. The word \"car\" stands near it, so the model takes the second meaning.", "៣. Contextualization៖ ពាក្យ «park» អាចមានន័យថាសួនច្បារ ឬចតរថយន្ត។ ពាក្យ «car» នៅជិតវា ដូច្នេះម៉ូដែលយកអត្ថន័យទីពីរ។"],
          ["4. Generation: the model calculates which token can come next, takes one, adds it, and starts again for the next token.", "៤. Generation៖ ម៉ូដែលគណនាថា token មួយណាអាចមកបន្ទាប់ រួចជ្រើសយកមួយ បន្ថែមវា ហើយចាប់ផ្តើមម្តងទៀតសម្រាប់ token បន្ទាប់។"],
        ],
        after: [
          ["The model takes a token that is probable. Probable does not always mean true. This is why you still need Discernment from Part 1.", "ម៉ូដែលយក token ដែលទំនងជាមកបន្ទាប់។ អ្វីដែលទំនង មិនមានន័យថាពិតជានិច្ចទេ។ នេះជាហេតុផលដែលអ្នកនៅតែត្រូវការ Discernment ពីផ្នែកទី ១។"],
        ],
      },
      {
        title: ["When does Claude stop?", "តើ Claude ឈប់នៅពេលណា?"],
        text: [
          ["After every token, there is one question: stop now, or go on? This check does not test if the answer is right. It only decides if the writing is finished.", "បន្ទាប់ពី token នីមួយៗ មានសំណួរមួយ៖ ឈប់ឥឡូវ ឬបន្តទៀត? ការពិនិត្យនេះមិនមែនដើម្បីសាកល្បងថាចម្លើយត្រឹមត្រូវឬអត់នោះទេ។ វាគ្រាន់តែសម្រេចថាការសរសេរចប់ឬនៅ។"],
          ["Your app reads the reason in \"stop_reason\":", "កម្មវិធីរបស់អ្នកអានហេតុផលនៅក្នុង «stop_reason»៖"],
        ],
        list: [
          ["end_turn: Claude has finished its answer.", "end_turn៖ Claude បានបញ្ចប់ចម្លើយរបស់វា។"],
          ["max_tokens: the limit is reached. The answer is cut, maybe in the middle of a sentence.", "max_tokens៖ ដល់ដែនកំណត់ហើយ។ ចម្លើយត្រូវបានកាត់ ប្រហែលជានៅកណ្តាលប្រយោគ។"],
          ["stop_sequence: Claude wrote a word that you chose as a stop sign.", "stop_sequence៖ Claude បានសរសេរពាក្យមួយ ដែលអ្នកបានជ្រើសរើសជាសញ្ញាឈប់។"],
        ],
        after: [
          ["Be careful: Max tokens does not ask Claude to write a short answer. It only cuts. If you want a short answer, say so in your rules.", "ប្រុងប្រយ័ត្ន៖ Max tokens មិនប្រាប់ Claude ឱ្យសរសេរចម្លើយខ្លីទេ។ វាគ្រាន់តែកាត់។ បើអ្នកចង់បានចម្លើយខ្លី សូមប្រាប់ក្នុងច្បាប់របស់អ្នក។"],
        ],
      },
      {
        title: ["What comes back", "អ្វីដែលត្រឡប់មកវិញ"],
        text: [
          ["This is the response for Malis, a little shorter than a real one. Click a line to read what it means.", "នេះជា response សម្រាប់ម៉ាលីស ដែលខ្លីជាងរបស់ពិតបន្តិច។ សូមចុចលើបន្ទាត់មួយ ដើម្បីអានអត្ថន័យរបស់វា។"],
        ],
        code: {
          file: "response.json",
          text: `{
  "role": "assistant",
  "content": [
    {"type": "text", "text": "Yes, we can wash it tonight."}
  ],
  "stop_reason": "end_turn",
  "usage": {"input_tokens": 25, "output_tokens": 10}
}`,
          notes: [
            { lines: [2, 2], text: ["\"assistant\" means that this message comes from Claude. The customer is \"user\".", "«assistant» មានន័យថាសារនេះមកពី Claude។ អតិថិជនគឺ «user»។"] },
            { lines: [3, 5], text: ["The text of the answer. The app shows only this to Malis.", "អត្ថបទនៃចម្លើយ។ កម្មវិធីបង្ហាញតែផ្នែកនេះទៅម៉ាលីស។"] },
            { lines: [6, 6], text: ["Why Claude stopped. Here it finished its answer.", "ហេតុអ្វី Claude ឈប់។ នៅទីនេះ វាបានបញ្ចប់ចម្លើយរបស់វា។"] },
            { lines: [7, 7], text: ["How many tokens went in and came out. You pay for both. The numbers here are only an example.", "ចំនួន token ដែលចូល និងចេញ។ អ្នកបង់ប្រាក់សម្រាប់ទាំងពីរ។ លេខនៅទីនេះគ្រាន់តែជាឧទាហរណ៍។"] },
          ],
        },
      },
    ],
    remember: [
      ["The way is always: app, server, Claude API, server, app.", "លំហូរគឺតែងតែ៖ កម្មវិធី, server, Claude API, server, កម្មវិធី។"],
      ["Claude writes one token after the other. It takes what is probable, so check the answer.", "Claude សរសេរម្តងមួយ token។ វាជ្រើសយកអ្វីដែលទំនង ដូច្នេះសូមពិនិត្យចម្លើយឡើងវិញ។"],
      ["Read stop_reason. \"max_tokens\" means that the answer was cut.", "សូមអាន stop_reason។ «max_tokens» មានន័យថាចម្លើយត្រូវបានកាត់។"],
    ],
    exercise: ["Draw the five steps for an app that you know, for example a food delivery app. Where is the API key? Where does the customer wait?", "សូមគូរជំហានទាំងប្រាំសម្រាប់កម្មវិធីមួយដែលអ្នកស្គាល់ ឧទាហរណ៍ កម្មវិធីដឹកជញ្ជូនអាហារ។ តើ API key នៅឯណា? តើអតិថិជនរង់ចាំនៅជំហានណា?"],
    quiz: [{
      q: ["Malis presses \"Send\". Where does her question go first?", "ម៉ាលីសចុច «ផ្ញើ»។ តើសំណួររបស់គាត់ទៅណាមុនគេ?"],
      a: [
        ["To Rithy's server", "ទៅ server របស់រិទ្ធី"],
        ["Directly to Claude", "ទៅ Claude ដោយផ្ទាល់"],
        ["To GitHub", "ទៅ GitHub"],
      ],
      right: 0,
      hint: ["Not yet. Where is the API key kept? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ API key ត្រូវបានរក្សាទុកនៅឯណា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is a token?", "តើ token ជាអ្វី?"],
      a: [
        ["The price of one answer", "តម្លៃនៃចម្លើយមួយ"],
        ["A secret code for your account", "លេខកូដសម្ងាត់សម្រាប់គណនីរបស់អ្នក"],
        ["A small piece of text", "បំណែកអត្ថបទតូចមួយ"],
      ],
      right: 2,
      hint: ["Not yet. The model cuts the sentence first. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែលកាត់ប្រយោគជាមុនសិន។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Why does the model turn tokens into numbers?", "ហេតុអ្វីម៉ូដែលប្តូរ token ទៅជាលេខ?"],
      a: [
        ["So that the customer can read them", "ដើម្បីឱ្យអតិថិជនអាចអានវា"],
        ["Because the model calculates with numbers", "ព្រោះម៉ូដែលគណនាដោយលេខ"],
        ["To keep the API key secret", "ដើម្បីរក្សា API key ជាសម្ងាត់"],
      ],
      right: 1,
      hint: ["Not yet. The numbers are for the model, not for us. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ លេខទាំងនោះសម្រាប់ម៉ូដែល មិនមែនសម្រាប់យើងទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["How does Claude write its answer?", "តើ Claude សរសេរចម្លើយរបស់វាដោយរបៀបណា?"],
      a: [
        ["It copies a ready answer", "វាចម្លងចម្លើយដែលមានស្រាប់"],
        ["It writes the last word first", "វាសរសេរពាក្យចុងក្រោយមុនគេ"],
        ["One token after the other", "ម្តងមួយ token"],
      ],
      right: 2,
      hint: ["Not yet. After every token, it asks: stop or go on? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ បន្ទាប់ពី token នីមួយៗ វាសួរ៖ ឈប់ ឬបន្ត? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The answer ends in the middle of a sentence. What does stop_reason say?", "ចម្លើយដាច់នៅកណ្តាលប្រយោគ។ តើ stop_reason ប្រាប់អ្វី?"],
      a: [
        ["max_tokens", "stop_reason គឺ max_tokens"],
        ["end_turn", "stop_reason គឺ end_turn"],
        ["stop_sequence", "stop_reason គឺ stop_sequence"],
      ],
      right: 0,
      hint: ["Not yet. Which limit did the answer reach? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើចម្លើយដល់ដែនកំណត់មួយណា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Rithy wants short answers. What is the best way?", "រិទ្ធីចង់បានចម្លើយខ្លី។ តើវិធីណាល្អបំផុត?"],
      a: [
        ["Set Max tokens to 5", "កំណត់ Max tokens ត្រឹម ៥"],
        ["Write in the rules: answer in two short sentences", "សរសេរក្នុងច្បាប់៖ ឆ្លើយជាពីរប្រយោគខ្លីៗ"],
        ["Remove the API key", "ដក API key ចេញ"],
      ],
      right: 1,
      hint: ["Not yet. Max tokens only cuts the answer. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Max tokens គ្រាន់តែកាត់ចម្លើយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["stop_reason is \"end_turn\". Is the answer true?", "stop_reason គឺ «end_turn»។ តើចម្លើយពិតទេ?"],
      a: [
        ["Yes, Claude checked every fact", "ពិត ព្រោះ Claude បានពិនិត្យគ្រប់ព័ត៌មាន"],
        ["Yes, if the answer is long", "ពិត បើចម្លើយវែង"],
        ["Not always. It only means that Claude finished writing", "មិនប្រាកដទេ។ វាគ្រាន់តែមានន័យថា Claude សរសេរចប់"],
      ],
      right: 2,
      hint: ["Not yet. Probable does not always mean true. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្វីដែលទំនង មិនមានន័យថាពិតជានិច្ចទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Rithy wants to know how much he pays. What does he read in the response?", "រិទ្ធីចង់ដឹងថាគាត់ត្រូវបង់ប្រាក់ប៉ុន្មាន។ តើគាត់ត្រូវអានអ្វីក្នុង response?"],
      a: [
        ["role", "ផ្នែក role"],
        ["usage", "ផ្នែក usage"],
        ["stop_reason", "ផ្នែក stop_reason"],
      ],
      right: 1,
      hint: ["Not yet. Look for the number of tokens. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមរកចំនួន token។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "296766": {
    about: ["Rithy's app needs its own API key. Here you make a practice key, put it in the right place, and see what happens when a key gets out.", "កម្មវិធីរបស់រិទ្ធីត្រូវការ API key ផ្ទាល់ខ្លួន។ នៅទីនេះ អ្នកបង្កើត key សម្រាប់អនុវត្ត ដាក់វានៅកន្លែងត្រឹមត្រូវ ហើយមើលអ្វីដែលកើតឡើងពេល key លេចធ្លាយ។"],
    parts: [], // the practice is in key-lesson.ts
    remember: [
      ["You see the whole key only once. Copy it at once to a safe place.", "អ្នកឃើញ key ទាំងមូលតែម្តងប៉ុណ្ណោះ។ សូមចម្លងវាភ្លាមទៅកន្លែងមានសុវត្ថិភាព។"],
      ["The key stays on the server. Not in the app, not on GitHub, not in a chat.", "Key ត្រូវនៅលើ server។ មិនមែននៅក្នុងកម្មវិធី មិនមែនលើ GitHub ហើយក៏មិនមែនក្នុង chat ដែរ។"],
      ["When a key gets out: delete it first, then make a new one.", "ពេល key លេចធ្លាយ៖ សូមលុបវាមុន បន្ទាប់មកបង្កើត key ថ្មី។"],
    ],
    quiz: [{
      q: ["You closed the window and did not copy the key. What now?", "អ្នកបានបិទផ្ទាំង ហើយមិនបានចម្លង key ទេ។ តើត្រូវធ្វើអ្វីឥឡូវ?"],
      a: [
        ["Ask support to send the key again", "សុំឱ្យផ្នែកជំនួយផ្ញើ key ឱ្យម្តងទៀត"],
        ["Make a new key", "បង្កើត key ថ្មី"],
        ["Guess the missing letters", "ទាយអក្សរដែលបាត់"],
      ],
      right: 1,
      hint: ["Not yet. The whole key is shown only once. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Key ទាំងមូលត្រូវបានបង្ហាញតែម្តងប៉ុណ្ណោះ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Why do you give the key a clear name?", "ហេតុអ្វីអ្នកដាក់ឈ្មោះច្បាស់លាស់ឱ្យ key?"],
      a: [
        ["A clear name makes Claude faster", "ឈ្មោះច្បាស់ធ្វើឱ្យ Claude លឿនជាងមុន"],
        ["The customers can read it", "អតិថិជនអាចអានវាបាន"],
        ["Later you know which app uses it", "ពេលក្រោយ អ្នកដឹងថាកម្មវិធីមួយណាប្រើវា"],
      ],
      right: 2,
      hint: ["Not yet. Think of ten keys in your list. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពី key ដប់ក្នុងបញ្ជីរបស់អ្នក។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Where can the key be without danger?", "តើ key អាចនៅកន្លែងណាដោយគ្មានគ្រោះថ្នាក់?"],
      a: [
        ["In the settings of the server", "ក្នុងការកំណត់របស់ server"],
        ["In the prompt", "ក្នុង prompt"],
        ["In the code of the phone app", "ក្នុងកូដរបស់កម្មវិធីលើទូរសព្ទ"],
      ],
      right: 0,
      hint: ["Not yet. Which place can the customers not open? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើកន្លែងណាដែលអតិថិជនមិនអាចបើកបាន? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Your key was on GitHub for five minutes. What is right?", "Key របស់អ្នកនៅលើ GitHub អស់រយៈពេលប្រាំនាទី។ តើចម្លើយណាត្រឹមត្រូវ?"],
      a: [
        ["Five minutes are not dangerous", "ប្រាំនាទីមិនគួរឱ្យបារម្ភទេ"],
        ["Delete the key and make a new one", "លុប key ហើយបង្កើត key ថ្មី"],
        ["Change only the name of the key", "ប្តូរតែឈ្មោះ key ប៉ុណ្ណោះ"],
      ],
      right: 1,
      hint: ["Not yet. Could somebody copy the key in this time? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើមាននរណាអាចចម្លង key ក្នុងអំឡុងពេលនោះបានទេ? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "python-notebook": {
    about: ["In the next video, a Jupyter Notebook is suddenly open. What is it, and why is it there? This lesson tells the story before.", "ក្នុងវីដេអូបន្ទាប់ Jupyter Notebook បើកឡើងភ្លាមៗ។ តើវាជាអ្វី ហើយហេតុអ្វីវានៅទីនោះ? មេរៀននេះប្រាប់រឿងដែលកើតឡើងមុននោះ។"],
    parts: [
      {
        story: true,
        title: ["Rithy is worried", "រិទ្ធីបារម្ភ"],
        text: [
          ["Rithy's app has a server and an API key now. You want to add Claude to the chat. Rithy says: \"Wait! Tonight 80 cars come. Do not break my app.\"", "ឥឡូវនេះ កម្មវិធីរបស់រិទ្ធីមាន server និង API key ហើយ។ អ្នកចង់បន្ថែម Claude ទៅក្នុង chat។ រិទ្ធីនិយាយថា៖ «ចាំសិន! យប់នេះមានរថយន្ត ៨០ គ្រឿងមក។ កុំធ្វើឱ្យកម្មវិធីរបស់ខ្ញុំខូច។»"],
          ["He is right. A good cook does not test a new soup on the guests. The cook tries it first in the kitchen, one step at a time, and tastes it after every step.", "គាត់និយាយត្រូវ។ ចុងភៅល្អមិនសាកល្បងស៊ុបថ្មីលើភ្ញៀវទេ។ ចុងភៅសាកវានៅក្នុងផ្ទះបាយជាមុន ម្តងមួយជំហាន ហើយភ្លក់វាក្រោយជំហាននីមួយៗ។"],
          ["Developers also have such a kitchen. One of them is called Jupyter Notebook. You write a few lines of code, run them, and see the result at once. The real app stays safe.", "អ្នកអភិវឌ្ឍកម្មវិធីក៏មានផ្ទះបាយបែបនេះដែរ។ មួយក្នុងចំណោមនោះឈ្មោះ Jupyter Notebook។ អ្នកសរសេរកូដពីរបីបន្ទាត់ ដំណើរការវា ហើយឃើញលទ្ធផលភ្លាម។ កម្មវិធីពិតនៅមានសុវត្ថិភាព។"],
        ],
      },
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីនៅក្នុងមេរៀននេះ"],
        text: [
          ["In this lesson you will meet six English words that may be new to you. Developers use these words in English, so we keep them in English.", "នៅក្នុងមេរៀននេះ អ្នកនឹងជួបពាក្យអង់គ្លេសប្រាំមួយ ដែលអាចថ្មីសម្រាប់អ្នក។ អ្នកអភិវឌ្ឍកម្មវិធីប្រើពាក្យទាំងនេះជាភាសាអង់គ្លេស ដូច្នេះយើងរក្សាវាទុកជាភាសាអង់គ្លេស។"],
        ],
        list: [
          ["Python: a programming language. It is easy to read, and very many AI programs use it.", "Python៖ ភាសាសរសេរកម្មវិធីមួយ។ វាងាយអាន ហើយកម្មវិធី AI ជាច្រើនប្រើវា។"],
          ["Jupyter Notebook: a page where you write code in small boxes and see the result under each box.", "Jupyter Notebook៖ ទំព័រដែលអ្នកសរសេរកូដក្នុងប្រអប់តូចៗ ហើយឃើញលទ្ធផលនៅក្រោមប្រអប់នីមួយៗ។"],
          ["Cell: one box of the notebook.", "Cell៖ ប្រអប់មួយនៃ notebook។"],
          ["Package: ready-made code from other people that you add to your own. Your code depends on it, so it is also called a \"dependency\".", "Package៖ កូដដែលអ្នកដទៃបានសរសេររួច ហើយអ្នកបន្ថែមទៅក្នុងកូដរបស់អ្នក។ កូដរបស់អ្នកពឹងផ្អែកលើវា ដូច្នេះវាក៏ត្រូវបានហៅថា «dependency»។"],
          ["pip: the small program that downloads and installs Python packages.", "pip៖ កម្មវិធីតូចដែលទាញយក និងដំឡើង package របស់ Python។"],
          [".env file: a small file on your computer for secrets, such as the API key. It never goes to GitHub.", "ឯកសារ .env៖ ឯកសារតូចមួយក្នុងកុំព្យូទ័ររបស់អ្នកសម្រាប់ទុកការសម្ងាត់ ដូចជា API key។ វាមិនត្រូវដាក់លើ GitHub ឡើយ។"],
        ],
        after: [
          ["You do not need to remember them all now. Read them once, and come back here when you need them.", "អ្នកមិនចាំបាច់ចងចាំពាក្យទាំងអស់ឥឡូវនេះទេ។ សូមអានម្តង ហើយត្រឡប់មកទីនេះវិញ ពេលអ្នកត្រូវការ។"],
        ],
      },
      {
        title: ["Try it: your first notebook", "សាកល្បង៖ notebook ដំបូងរបស់អ្នក"],
        text: [
          ["Rithy asks: \"How much money do we make tonight?\" This is a small practice notebook. Press the play button of a cell to run it.", "រិទ្ធីសួរ៖ «តើយប់នេះយើងរកប្រាក់បានប៉ុន្មាន?» នេះជា notebook តូចមួយសម្រាប់អនុវត្ត។ សូមចុចប៊ូតុង ▶ នៅលើ cell ដើម្បីដំណើរការវា។"],
          ["First run cell 2, before cell 1. What happens?", "ដំបូង សូមដំណើរការ cell ២ មុន cell ១។ តើមានអ្វីកើតឡើង?"],
        ],
        after: [
          ["Most first mistakes in a notebook come from this: a cell was forgotten, or the order was wrong.", "កំហុសភាគច្រើននៅពេលដំបូងក្នុង notebook មកពីចំណុចនេះ៖ ភ្លេចដំណើរការ cell មួយ ឬលំដាប់ខុស។"],
        ],
        notebook: NOTEBOOK,
      },
      {
        title: ["The four cells in the next video", "Cell បួនក្នុងវីដេអូបន្ទាប់"],
        text: [
          ["Now you can read the notebook in the video. It has four cells, like four steps in the kitchen:", "ឥឡូវនេះ អ្នកអាចអាន notebook ក្នុងវីដេអូបាន។ វាមាន cell បួន ដូចជំហានទាំងបួនក្នុងផ្ទះបាយ៖"],
        ],
        list: [
          ["1. Install dependencies: bring the tools into the kitchen. The package \"anthropic\" is the SDK for Claude.", "១. Install dependencies៖ យកឧបករណ៍ចូលផ្ទះបាយ។ Package «anthropic» គឺជា SDK សម្រាប់ Claude។"],
          ["2. Load env variables: take the key out of the safe. The code reads the API key from the .env file.", "២. Load env variables៖ យក key ចេញពីទូដែក។ កូដអាន API key ចេញពីឯកសារ .env។"],
          ["3. Create an API client: open the telephone line to Claude.", "៣. Create an API client៖ បើកខ្សែទូរសព្ទទៅ Claude។"],
          ["4. Make a request: ask the question, and wait for the answer.", "៤. Make a request៖ សួរសំណួរ ហើយរង់ចាំចម្លើយ។"],
        ],
        after: [
          ["The video shows the notebook inside VS Code, a program for writing code. The notebook itself works in the same way.", "វីដេអូបង្ហាញ notebook នៅក្នុង VS Code ដែលជាកម្មវិធីសម្រាប់សរសេរកូដ។ ការប្រើប្រាស់ notebook ក៏ដូចគ្នាដែរ។"],
        ],
      },
      {
        title: ["Do you want to try it for real?", "តើអ្នកចង់សាកល្បងពិតប្រាកដទេ?"],
        text: [
          ["You do not have to. Our lessons work without it. But it is free, and it is a good feeling to run your first code.", "អ្នកមិនចាំបាច់ធ្វើទេ។ អ្នកអាចរៀនមេរៀនរបស់យើងបានដោយមិនចាំបាច់មានវា។ ប៉ុន្តែវាឥតគិតថ្លៃ ហើយអ្នកនឹងសប្បាយចិត្ត ពេលដំណើរការកូដដំបូងរបស់អ្នក។"],
          ["Yai goes with you, one small step at a time: click, copy, look. Then comes the next step.", "Yai នៅជាមួយអ្នក ម្តងមួយជំហានតូច៖ ចុច ចម្លង មើល។ បន្ទាប់មកទើបមានជំហានបន្ទាប់។"],
        ],
        after: [
          ["Later, in your real work, Claude Code can install these things for you and write much of the code. So why learn it? Because you must understand and check what it does. That is Discernment.", "ពេលក្រោយ ក្នុងការងារពិតរបស់អ្នក Claude Code អាចដំឡើងរបស់ទាំងនេះជំនួសអ្នក និងសរសេរកូដជាច្រើន។ ដូច្នេះហេតុអ្វីត្រូវរៀនវា? ព្រោះអ្នកត្រូវយល់ និងពិនិត្យអ្វីដែលវាធ្វើ។ នេះគឺជា Discernment។"],
        ],
        guide: PYTHON_GUIDE,
      },
    ],
    remember: [
      ["A notebook is a safe place to try code, one step at a time.", "Notebook ជាកន្លែងមានសុវត្ថិភាពសម្រាប់សាកល្បងកូដ ម្តងមួយជំហាន។"],
      ["Run the cells from the top to the bottom. The order is important.", "ដំណើរការ cell ពីលើចុះក្រោម។ លំដាប់មានសារៈសំខាន់។"],
      ["The API key stays in the .env file, never in a cell.", "API key ត្រូវរក្សាទុកក្នុងឯកសារ .env មិនត្រូវដាក់ក្នុង cell ឡើយ។"],
    ],
    exercise: ["Rithy also wants to know the money for one week. Which new line of code would you write in cell 3? Write it on paper first.", "រិទ្ធីក៏ចង់ដឹងចំនួនប្រាក់សម្រាប់មួយសប្តាហ៍ដែរ។ តើអ្នកនឹងសរសេរកូដបន្ទាត់ថ្មីអ្វីក្នុង cell ៣? សូមសរសេរវាលើក្រដាសជាមុន។"],
    quiz: [{
      q: ["What is Python?", "តើ Python ជាអ្វី?"],
      a: [
        ["An AI model", "ម៉ូដែល AI មួយ"],
        ["A programming language", "ភាសាសរសេរកម្មវិធីមួយ"],
        ["A website for students", "គេហទំព័រសម្រាប់និស្សិត"],
      ],
      right: 1,
      hint: ["Not yet. You write code with it. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្នកសរសេរកូដដោយប្រើវា។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Why do we try the code in a notebook first?", "ហេតុអ្វីយើងសាកល្បងកូដក្នុង notebook ជាមុន?"],
      a: [
        ["The real app stays safe, and we see every step", "កម្មវិធីពិតនៅមានសុវត្ថិភាព ហើយយើងឃើញជំហាននីមួយៗ"],
        ["The customers like to read it", "អតិថិជនចូលចិត្តអានវា"],
        ["Claude works only in a notebook", "Claude ដំណើរការតែក្នុង notebook ប៉ុណ្ណោះ"],
      ],
      right: 0,
      hint: ["Not yet. Think of the cook and the new soup. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីចុងភៅ និងស៊ុបថ្មី។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You see: NameError: name 'cars' is not defined. What is the best first step?", "អ្នកឃើញ៖ NameError: name 'cars' is not defined។ តើជំហានដំបូងល្អបំផុតជាអ្វី?"],
      a: [
        ["Buy a new computer", "ទិញកុំព្យូទ័រថ្មី"],
        ["Delete the notebook", "លុប notebook"],
        ["Run the cell where \"cars\" gets its number", "ដំណើរការ cell ដែលកំណត់តម្លៃឱ្យ «cars»"],
      ],
      right: 2,
      hint: ["Not yet. Python does not know this name yet. Where is it written? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Python មិនទាន់ស្គាល់ឈ្មោះនេះទេ។ តើវាត្រូវបានសរសេរនៅឯណា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You change cars from 8 to 12, but the money stays the same. Why?", "អ្នកផ្លាស់ប្តូរ cars ពី ៨ ទៅ ១២ ប៉ុន្តែចំនួនប្រាក់នៅដដែល។ ហេតុអ្វី?"],
      a: [
        ["The price is wrong", "តម្លៃខុស"],
        ["You did not run the cells again", "អ្នកមិនបានដំណើរការ cell ម្តងទៀត"],
        ["Python cannot multiply", "Python មិនចេះគុណ"],
      ],
      right: 1,
      hint: ["Not yet. When does a cell change its result? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ cell ផ្លាស់ប្តូរលទ្ធផលរបស់វានៅពេលណា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What does \"Install dependencies\" do?", "តើ «Install dependencies» ធ្វើអ្វី?"],
      a: [
        ["It asks Claude a question", "វាសួរសំណួរទៅ Claude"],
        ["It makes an API key", "វាបង្កើត API key"],
        ["It brings the ready-made packages that the code needs", "វាយក package ដែលមានស្រាប់មកឱ្យកូដប្រើ"],
      ],
      right: 2,
      hint: ["Not yet. First the tools come into the kitchen. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ដំបូង ឧបករណ៍ត្រូវចូលផ្ទះបាយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Where does the API key belong when you work with a notebook?", "តើ API key គួរទុកនៅឯណា នៅពេលអ្នកធ្វើការជាមួយ notebook?"],
      a: [
        ["In the .env file", "ក្នុងឯកសារ .env"],
        ["In the first cell", "ក្នុង cell ទីមួយ"],
        ["In the name of the notebook", "ក្នុងឈ្មោះ notebook"],
      ],
      right: 0,
      hint: ["Not yet. You may share the notebook with a friend one day. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ថ្ងៃណាមួយ អ្នកអាចចែករំលែក notebook ជាមួយមិត្តភក្តិ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You press \"Restart\". What does the notebook still know?", "អ្នកចុច «Restart»។ តើ notebook នៅចងចាំអ្វី?"],
      a: [
        ["All numbers", "លេខទាំងអស់"],
        ["Nothing from before. You run the cells again", "គ្មានអ្វីពីមុនទេ។ អ្នកត្រូវដំណើរការ cell ម្តងទៀត"],
        ["Only the last answer", "តែចម្លើយចុងក្រោយ"],
      ],
      right: 1,
      hint: ["Not yet. Restart means: begin with an empty head. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Restart មានន័យថា៖ ចាប់ផ្តើមដោយមិនចាំអ្វីទាំងអស់។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Claude Code can write the code for you. Why do you still learn this?", "Claude Code អាចសរសេរកូដជំនួសអ្នក។ ហេតុអ្វីអ្នកនៅតែរៀនវា?"],
      a: [
        ["To write everything by hand", "ដើម្បីសរសេរអ្វីៗទាំងអស់ដោយដៃ"],
        ["Because Claude Code cannot use Python", "ព្រោះ Claude Code មិនអាចប្រើ Python"],
        ["To understand and check its work", "ដើម្បីយល់ និងពិនិត្យការងាររបស់វា"],
      ],
      right: 2,
      hint: ["Not yet. Which D from Part 1 is this? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនេះត្រូវនឹង D ណាមួយពីផ្នែកទី ១? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287725": {
    about: ["Today you send your first question from code to Claude. You do not need to know programming. Yai tells you in tower 1 what to do. In tower 2 you copy and paste, and in tower 3 you see what happens.", "ថ្ងៃនេះ អ្នកនឹងផ្ញើសំណួរដំបូងពីកូដទៅ Claude។ អ្នកមិនចាំបាច់ចេះសរសេរកម្មវិធីទេ។ Yai ប្រាប់អ្នកក្នុងជួរឈរទី ១ ពីអ្វីដែលត្រូវធ្វើ។ ក្នុងជួរឈរទី ២ អ្នកចម្លង និងបិទភ្ជាប់ ហើយក្នុងជួរឈរទី ៣ អ្នកនឹងឃើញអ្វីដែលកើតឡើង។"],
    parts: [], // on the simulator
    remember: [
      ["Every request needs three things: model, max_tokens and messages.", "គ្រប់ request ត្រូវការធាតុបីយ៉ាង៖ model, max_tokens និង messages។"],
      ["The key lives in .env, and .env is in .gitignore.", "Key ស្ថិតនៅក្នុង .env ហើយ .env ស្ថិតនៅក្នុង .gitignore។"],
      ["Red text is a message for you. Read the last words first.", "អត្ថបទពណ៌ក្រហមគឺជាសារសម្រាប់អ្នក។ សូមអានពាក្យចុងក្រោយជាមុន។"],
    ],
    quiz: [{
      q: ["Which three things does every request need?", "តើ request នីមួយៗត្រូវការធាតុបីយ៉ាងអ្វីខ្លះ?"],
      a: [
        ["model, max_tokens, messages", "ធាតុបីយ៉ាងគឺ model, max_tokens, messages"],
        ["model, price, phone number", "ធាតុបីយ៉ាងគឺ model តម្លៃ លេខទូរសព្ទ"],
        ["notebook, GitHub, messages", "ធាតុបីយ៉ាងគឺ notebook, GitHub, messages"],
      ],
      right: 0,
      hint: ["Not yet. Look at cell 4 again. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមមើល cell ៤ ម្តងទៀត។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What does the file .gitignore do?", "តើឯកសារ .gitignore ធ្វើអ្វី?"],
      a: [
        ["It makes the key longer", "វាធ្វើឱ្យ key វែងជាងមុន"],
        ["It sends the key to Claude", "វាផ្ញើ key ទៅ Claude"],
        ["It tells Git which files it must not upload", "វាប្រាប់ Git ថាមិនត្រូវបង្ហោះឯកសារណាខ្លះ"],
      ],
      right: 2,
      hint: ["Not yet. Think of Vanna and GitHub. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមគិតអំពីវណ្ណា និង GitHub។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You see error 404 and \"not_found_error\" with the model name. What do you do?", "អ្នកឃើញកំហុស 404 និង «not_found_error» ជាមួយឈ្មោះម៉ូដែល។ តើអ្នកធ្វើអ្វី?"],
      a: [
        ["Make a new API key", "បង្កើត API key ថ្មី"],
        ["Check the model name and use one that exists now", "ពិនិត្យឈ្មោះម៉ូដែល ហើយប្រើម៉ូដែលដែលមានឥឡូវនេះ"],
        ["Make max_tokens bigger", "ដំឡើង max_tokens"],
      ],
      right: 1,
      hint: ["Not yet. What was not found? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើអ្វីដែលរកមិនឃើញ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You changed the model in cell 3, but the old error comes again in cell 4. Why?", "អ្នកបានប្តូរម៉ូដែលក្នុង cell ៣ ប៉ុន្តែកំហុសចាស់បង្ហាញម្តងទៀតក្នុង cell ៤។ ហេតុអ្វី?"],
      a: [
        ["Claude is asleep", "Claude កំពុងគេង"],
        ["The notebook is too old", "Notebook ចាស់ពេក"],
        ["You did not run cell 3 again", "អ្នកមិនបានដំណើរការ cell ៣ ម្តងទៀត"],
      ],
      right: 2,
      hint: ["Not yet. When does the notebook learn a new value? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ notebook ទទួលស្គាល់តម្លៃថ្មីនៅពេលណា? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Cell 5 looks at every part of the response and prints only the type \"text\". What appears?", "Cell ៥ ពិនិត្យគ្រប់ផ្នែកនៃ response ហើយបង្ហាញតែប្រភេទ «text»។ តើនឹងមានអ្វីបង្ហាញឡើង?"],
      a: [
        ["Only the text of the answer", "តែអត្ថបទនៃចម្លើយប៉ុណ្ណោះ"],
        ["The API key", "API key សម្ងាត់"],
        ["The price of the request", "តម្លៃនៃ request"],
      ],
      right: 0,
      hint: ["Not yet. What did Malis see on her phone? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើម៉ាលីសបានឃើញអ្វីលើទូរសព្ទ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["max_tokens is 1000. Claude needs only 17 tokens. What happens?", "max_tokens គឺ ១០០០។ Claude ត្រូវការតែ ១៧ token ប៉ុណ្ណោះ។ តើនឹងមានអ្វីកើតឡើង?"],
      a: [
        ["Claude adds words until it has 1000", "Claude បន្ថែមពាក្យរហូតដល់ ១០០០ token"],
        ["Claude writes 17 and stops", "Claude សរសេរ ១៧ token ហើយឈប់"],
        ["You see an error", "អ្នកឃើញកំហុស"],
      ],
      right: 1,
      hint: ["Not yet. It is a limit, not a goal. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ វាជាដែនកំណត់ មិនមែនជាគោលដៅទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Claude wrote a wrong price. What helps?", "Claude បានសរសេរតម្លៃខុស។ តើអ្វីជួយបាន?"],
      a: [
        ["Ask the same question again", "សួរសំណួរដដែលម្តងទៀត"],
        ["Give Claude the real price in the request", "ផ្តល់តម្លៃពិតឱ្យ Claude ក្នុង request"],
        ["Write the question in big letters", "សរសេរសំណួរជាអក្សរធំ"],
      ],
      right: 1,
      hint: ["Not yet. Claude knows only what you send. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Claude ដឹងតែអ្វីដែលអ្នកផ្ញើប៉ុណ្ណោះ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Who is \"user\" in the messages?", "តើ «user» ក្នុង messages ជានរណា?"],
      a: [
        ["Claude", "Claude ជាអ្នកឆ្លើយ"],
        ["GitHub", "GitHub ជាកន្លែងទុកកូដ"],
        ["The person or the app that asks", "មនុស្ស ឬកម្មវិធីដែលសួរ"],
      ],
      right: 2,
      hint: ["Not yet. The answer of Claude has the role \"assistant\". Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ចម្លើយរបស់ Claude មាន role «assistant»។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287735": {
    about: ["Claude forgets everything after each answer. In this lesson you see it happen, and then you give your app a memory.", "Claude ភ្លេចអ្វីៗទាំងអស់បន្ទាប់ពីឆ្លើយរួច។ ក្នុងមេរៀននេះ អ្នកនឹងឃើញវាកើតឡើង បន្ទាប់មក អ្នកផ្តល់ការចងចាំឱ្យកម្មវិធីរបស់អ្នក។"],
    parts: [], // on the simulator
    remember: [
      ["The API remembers nothing. Your app keeps the conversation.", "API មិនចងចាំអ្វីទេ។ កម្មវិធីរបស់អ្នករក្សាទុកការសន្ទនា។"],
      ["With every new question, send the whole list again: user, assistant, user.", "រាល់ពេលមានសំណួរថ្មី សូមផ្ញើបញ្ជីទាំងមូលម្តងទៀត៖ user, assistant, user។"],
      ["Every customer has an own list. Never mix them.", "អតិថិជនម្នាក់ៗមានបញ្ជីផ្ទាល់ខ្លួន។ កុំលាយបញ្ចូលគ្នាឱ្យសោះ។"],
    ],
    quiz: [{
      q: ["A customer writes: \"And how much is it?\" Claude answers: \"How much is what?\" What is the best repair?", "អតិថិជនសរសេរ៖ «ចុះវាថ្លៃប៉ុន្មាន?» Claude ឆ្លើយ៖ «អ្វីថ្លៃប៉ុន្មាន?» តើការជួសជុលមួយណាល្អបំផុត?"],
      a: [
        ["Use a stronger model", "ប្រើម៉ូដែលខ្លាំងជាង"],
        ["Make max_tokens bigger", "ដំឡើង max_tokens"],
        ["Send all messages of the conversation with every request", "ផ្ញើសារទាំងអស់នៃការសន្ទនាជាមួយរាល់ request"],
      ],
      right: 2,
      hint: ["Not yet. max_tokens is for what comes out. What must go in? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ max_tokens សម្រាប់អ្វីដែលចេញមក។ តើត្រូវដាក់អ្វីចូល? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The app saves the messages of Malis, but not the answers of Claude. What happens?", "កម្មវិធីរក្សាទុកសាររបស់ម៉ាលីស ប៉ុន្តែមិនរក្សាទុកចម្លើយរបស់ Claude ទេ។ តើនឹងមានអ្វីកើតឡើង?"],
      a: [
        ["Claude does not know what it said before", "Claude មិនដឹងថាខ្លួនបាននិយាយអ្វីពីមុនទេ"],
        ["Nothing, Claude remembers its own answers", "គ្មានអ្វីទេ Claude ចងចាំចម្លើយរបស់វា"],
        ["The app stops with an error", "កម្មវិធីឈប់ដោយមានកំហុស"],
      ],
      right: 0,
      hint: ["Not yet. What is missing on the page? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើអ្វីបាត់ពីទំព័រនេះ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["After 200 messages the answers become slow and expensive. What is a good first step?", "បន្ទាប់ពីសារ ២០០ ចម្លើយក្លាយជាយឺត និងថ្លៃ។ តើជំហានដំបូងដែលល្អគឺអ្វី?"],
      a: [
        ["Send only the last question", "ផ្ញើតែសំណួរចុងក្រោយ"],
        ["Make a short summary of the old messages and keep the newest ones", "សង្ខេបសារចាស់ៗឱ្យខ្លី ហើយរក្សាទុកសារថ្មីៗបំផុត"],
        ["Make a new API key", "បង្កើត API key ថ្មី"],
      ],
      right: 1,
      hint: ["Not yet. Claude must still know what the conversation is about. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Claude នៅតែត្រូវដឹងថាការសន្ទនានិយាយអំពីអ្វី។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Sophal writes, and the app uses the page of Malis. What is the problem?", "សុផលសរសេរមក ហើយកម្មវិធីប្រើទំព័ររបស់ម៉ាលីស។ តើបញ្ហាជាអ្វី?"],
      a: [
        ["No problem, one page saves money", "គ្មានបញ្ហាទេ ទំព័រមួយសន្សំប្រាក់"],
        ["Claude answers in the wrong language", "Claude ឆ្លើយជាភាសាខុស"],
        ["Sophal can get private things of Malis. Every customer needs an own list", "សុផលអាចមើលឃើញព័ត៌មានផ្ទាល់ខ្លួនរបស់ម៉ាលីស។ អតិថិជនម្នាក់ៗត្រូវការបញ្ជីផ្ទាល់ខ្លួន"],
      ],
      right: 2,
      hint: ["Not yet. Whose car would Claude talk about? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ Claude នឹងនិយាយពីរថយន្តរបស់នរណា? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287727": {
    about: ["Rithy's chat has four faults. You do not write code: you look at the problem, choose a repair, and see at once if it works.", "Chat របស់រិទ្ធីមានកំហុសបួន។ អ្នកមិនចាំបាច់សរសេរកូដទេ៖ អ្នកគ្រាន់តែមើលបញ្ហា ជ្រើសរើសការជួសជុល ហើយឃើញភ្លាមថាតើវាដំណើរការឬទេ។"],
    parts: [], // on the simulator
    remember: [
      ["Error 404 with a model name: the model is not there. Error 401: the key is wrong.", "កំហុស ៤០៤ ជាមួយឈ្មោះម៉ូដែល៖ គ្មានម៉ូដែលនោះទេ។ កំហុស ៤០១៖ key មិនត្រឹមត្រូវ។"],
      ["Cut in the middle: look at max_tokens. Forgotten: look at the messages that you send.", "ដាច់នៅកណ្តាល៖ មើល max_tokens។ ភ្លេច៖ មើលសារដែលអ្នកផ្ញើ។"],
      ["A stronger model does not repair a mistake in the app.", "ម៉ូដែលខ្លាំងជាងមិនជួសជុលកំហុសក្នុងកម្មវិធីទេ។"],
    ],
    quiz: [{
      q: ["A chat answers well, but the last sentence often stops in the middle. What do you check first?", "Chat ឆ្លើយបានល្អ ប៉ុន្តែប្រយោគចុងក្រោយតែងតែដាច់នៅកណ្តាល។ តើអ្នកពិនិត្យអ្វីមុនគេ?"],
      a: [
        ["The API key", "API key របស់កម្មវិធី"],
        ["stop_reason and max_tokens", "ពិនិត្យ stop_reason និង max_tokens"],
        ["The name of the customer", "ឈ្មោះអតិថិជន"],
      ],
      right: 1,
      hint: ["Not yet. Which word in the response says why Claude stopped? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើពាក្យមួយណាក្នុង response ប្រាប់ថាហេតុអ្វី Claude ឈប់? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Yesterday the app worked. Today every request gives 404 not_found_error with the model name. What is the best repair?", "ម្សិលមិញ កម្មវិធីដំណើរការ។ ថ្ងៃនេះ រាល់ request ផ្តល់ 404 not_found_error ជាមួយឈ្មោះម៉ូដែល។ តើការជួសជុលមួយណាល្អបំផុត?"],
      a: [
        ["Change to a model that is still active", "ប្តូរទៅម៉ូដែលដែលនៅប្រើបាន"],
        ["Send the request again until it works", "ផ្ញើ request ម្តងទៀតរហូតទាល់តែវាដំណើរការ"],
        ["Send fewer messages", "ផ្ញើសារឱ្យតិចជាងមុន"],
      ],
      right: 0,
      hint: ["Not yet. Old models are retired one day. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ូដែលចាស់ៗនឹងឈប់ប្រើនៅថ្ងៃណាមួយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You want short answers of two sentences. What is best?", "អ្នកចង់បានចម្លើយខ្លីពីរប្រយោគ។ តើអ្វីល្អបំផុត?"],
      a: [
        ["Set max_tokens to 20", "កំណត់ max_tokens ត្រឹម ២០"],
        ["Delete the old messages", "លុបសារចាស់ៗ"],
        ["Ask for two sentences in the instructions", "សុំឱ្យឆ្លើយពីរប្រយោគក្នុងការណែនាំ"],
      ],
      right: 2,
      hint: ["Not yet. One of these only cuts the text. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ មួយក្នុងចំណោមទាំងនេះគ្រាន់តែកាត់អត្ថបទ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["A customer sees the address of another customer in the chat. What is the most likely reason?", "អតិថិជនម្នាក់ឃើញអាសយដ្ឋានរបស់អតិថិជនផ្សេងទៀតក្នុង chat។ តើមូលហេតុដែលទំនងបំផុតជាអ្វី?"],
      a: [
        ["Claude looked into the phone of the other customer", "Claude បានមើលក្នុងទូរសព្ទរបស់អតិថិជនផ្សេងទៀត"],
        ["The app uses one message list for both", "កម្មវិធីប្រើបញ្ជីសារតែមួយសម្រាប់អ្នកទាំងពីរ"],
        ["max_tokens is too big", "max_tokens ធំពេក"],
      ],
      right: 1,
      hint: ["Not yet. Claude knows only what the app sends. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ Claude ដឹងតែអ្វីដែលកម្មវិធីផ្ញើ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["An app sends the full history. After many messages it is slow and expensive. What is best?", "កម្មវិធីផ្ញើប្រវត្តិទាំងមូល។ បន្ទាប់ពីសារជាច្រើន វាយឺត និងថ្លៃ។ តើអ្វីល្អបំផុត?"],
      a: [
        ["Summarize old messages, keep the newest and the important facts", "សង្ខេបសារចាស់ៗ រក្សាទុកសារថ្មីៗបំផុត និងព័ត៌មានសំខាន់ៗ"],
        ["Send only the last message", "ផ្ញើតែសារចុងក្រោយ"],
        ["Use the strongest model", "ប្រើម៉ូដែលខ្លាំងបំផុត"],
      ],
      right: 0,
      hint: ["Not yet. The booking time must not get lost. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ោងកក់មិនត្រូវបាត់ទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Claude does not know the prices of Rithy and guesses. What helps?", "Claude មិនដឹងតម្លៃរបស់រិទ្ធី ហើយទាយ។ តើអ្វីអាចជួយបាន?"],
      a: [
        ["Ask again with big letters", "សួរម្តងទៀតដោយប្រើអក្សរធំ"],
        ["Raise max_tokens", "ដំឡើង max_tokens"],
        ["Put the price list into the request", "ដាក់បញ្ជីតម្លៃចូលក្នុង request"],
      ],
      right: 2,
      hint: ["Not yet. Where can Claude read the price? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ Claude អាចអានតម្លៃនៅកន្លែងណា? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287733": {
    about: ["Customers write to Rithy's chat, and Claude answers wrong things. You choose the rule that helps, and see the answer change. You do not write or copy any code.", "អតិថិជនផ្ញើសារទៅ chat របស់រិទ្ធី ហើយ Claude ឆ្លើយខុស។ អ្នកជ្រើសរើសច្បាប់ដែលជួយ ហើយមើលការផ្លាស់ប្តូរនៃចម្លើយ។ អ្នកមិនចាំបាច់សរសេរ ឬចម្លងកូដទេ។"],
    parts: [], // on the simulator
    remember: [
      ["A system prompt holds the rules for every answer: who Claude is, what it knows, what it may do, and how it speaks.", "System prompt ផ្ទុកច្បាប់សម្រាប់គ្រប់ចម្លើយ៖ Claude ជានរណា វាដឹងអ្វី វាអាចធ្វើអ្វីបាន និងវានិយាយបែបណា។"],
      ["Write clear rules. \"Be good\" is not a rule.", "សូមសរសេរច្បាប់ច្បាស់លាស់។ «ធ្វើឱ្យល្អ» មិនមែនជាច្បាប់ទេ។"],
      ["A rule that must never fail, for example about money, is also checked in code.", "ច្បាប់ដែលមិនអាចខុសបាន ឧទាហរណ៍អំពីប្រាក់ ត្រូវពិនិត្យក្នុងកូដផងដែរ។"],
    ],
    quiz: [{
      q: ["A rule must be true for every customer. Where do you write it?", "ច្បាប់មួយត្រូវអនុវត្តសម្រាប់អតិថិជនគ្រប់គ្នា។ តើអ្នកសរសេរវានៅឯណា?"],
      a: [
        ["In the system prompt", "ក្នុង system prompt"],
        ["In the message of each customer", "ក្នុងសាររបស់អតិថិជនម្នាក់ៗ"],
        ["In the name of the API key", "ក្នុងឈ្មោះ API key"],
      ],
      right: 0,
      hint: ["Not yet. Write once, use for every answer. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សរសេរម្តង ប្រើសម្រាប់គ្រប់ចម្លើយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Which rule is the best one?", "តើច្បាប់មួយណាល្អបំផុត?"],
      a: [
        ["Be careful with complaints", "ប្រុងប្រយ័ត្នចំពោះពាក្យបណ្តឹង"],
        ["Do your best", "ធ្វើឱ្យអស់ពីសមត្ថភាព"],
        ["If a customer complains about damage, say sorry and call Rithy", "បើអតិថិជនតវ៉ាអំពីការខូចខាត សូមសុំទោស ហើយហៅរិទ្ធី"],
      ],
      right: 2,
      hint: ["Not yet. A good rule says when, and what to do. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ច្បាប់ល្អប្រាប់ថានៅពេលណា និងត្រូវធ្វើអ្វី។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["The system prompt says: no refunds over 20 dollars. One time Claude promised 50. What is the best repair?", "System prompt ប្រាប់ថា៖ មិនសងប្រាក់លើសពី ២០ ដុល្លារ។ មានម្តងនោះ Claude បានសន្យា ៥០។ តើការជួសជុលមួយណាល្អបំផុត?"],
      a: [
        ["Write the rule again in big letters", "សរសេរច្បាប់ម្តងទៀតជាអក្សរធំ"],
        ["Let the app check the amount in code before any refund", "ឱ្យកម្មវិធីពិនិត្យទឹកប្រាក់ក្នុងកូដ មុនពេលសងប្រាក់"],
        ["Use a longer system prompt", "ប្រើ system prompt វែងជាង"],
      ],
      right: 1,
      hint: ["Not yet. A system prompt is not a lock. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ System prompt មិនមែនជាសោសុវត្ថិភាពទេ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Claude helps with homework in your shop chat. What is missing in the system prompt?", "Claude ជួយធ្វើកិច្ចការសាលាក្នុង chat របស់ហាងអ្នក។ តើ system prompt ខ្វះអ្វី?"],
      a: [
        ["A longer greeting", "ពាក្យស្វាគមន៍វែងជាង"],
        ["The telephone number of the school", "លេខទូរសព្ទរបស់សាលា"],
        ["What Claude may talk about, and what it does with other questions", "អ្វីដែល Claude អាចនិយាយបាន និងអ្វីដែលវាត្រូវធ្វើចំពោះសំណួរផ្សេង"],
      ],
      right: 2,
      hint: ["Not yet. Nobody told it where its work ends. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ គ្មាននរណាប្រាប់វាថាការងាររបស់វាចប់ត្រឹមណាទេ។ សូមព្យាយាមម្តងទៀត។"],
    }],
  },
  "287731": {
    about: ["You wrote a prompt, and the first answer is good. Is the prompt ready for real customers? In this lesson you learn how to find out.", "អ្នកបានសរសេរ prompt មួយ ហើយចម្លើយដំបូងល្អ។ តើ prompt នេះរួចរាល់សម្រាប់អតិថិជនពិតហើយឬនៅ? ក្នុងមេរៀននេះ អ្នកនឹងរៀនពីរបៀបស្វែងរកចម្លើយ។"],
    parts: [
      {
        words: true,
        title: ["New words in this lesson", "ពាក្យថ្មីក្នុងមេរៀននេះ"],
        text: [
          ["You will hear these words often. You do not need to remember them all now.", "អ្នកនឹងឮពាក្យទាំងនេះញឹកញាប់។ អ្នកមិនចាំបាច់ចាំវាទាំងអស់ឥឡូវនេះទេ។"],
        ],
        list: [
          ["Prompt engineering: ways to make a prompt better.", "Prompt engineering៖ វិធីធ្វើឱ្យ prompt ប្រសើរជាងមុន។"],
          ["Prompt evaluation: testing a prompt and giving it a score.", "Prompt evaluation៖ ការសាកល្បង prompt ហើយឱ្យពិន្ទុវា។"],
          ["Corner case: an unusual message that you did not expect.", "Corner case៖ សារប្លែកដែលអ្នកមិនបានរំពឹងទុក។"],
        ],
      },
      {
        story: true,
        title: ["The key at night", "សោនៅពេលយប់"],
        text: [
          ["Claude sorts the messages for Rithy's night car wash. It answers with one word: BOOKING, QUESTION or PROBLEM. At a PROBLEM, Rithy's phone rings.", "Claude តម្រៀបសារសម្រាប់សេវាលាងរថយន្តពេលយប់របស់រិទ្ធី។ វាឆ្លើយដោយពាក្យតែមួយ៖ BOOKING (ការកក់) QUESTION (សំណួរ) ឬ PROBLEM (បញ្ហា)។ ពេលមាន PROBLEM ទូរសព្ទរបស់រិទ្ធីនឹងរោទ៍។"],
          ["Vanna tests one message: \"I want a wash tonight at 9.\" Claude answers BOOKING. Right! The app goes live.", "វណ្ណាសាកល្បងសារមួយ៖ «ខ្ញុំចង់លាងរថយន្តយប់នេះ ម៉ោង ៩។» Claude ឆ្លើយថា BOOKING។ ត្រឹមត្រូវ! កម្មវិធីចាប់ផ្តើមប្រើជាផ្លូវការ។"],
          ["At night a customer writes: \"Where is my key? I have waited for one hour.\" Claude answers QUESTION. Rithy's phone does not ring, and the customer goes home angry.", "នៅពេលយប់ អតិថិជនម្នាក់សរសេរថា៖ «តើសោរបស់ខ្ញុំនៅឯណា? ខ្ញុំរង់ចាំមួយម៉ោងហើយ។» Claude ឆ្លើយថា QUESTION។ ទូរសព្ទរបស់រិទ្ធីមិនរោទ៍ទេ ហើយអតិថិជនត្រឡប់ទៅផ្ទះទាំងខឹង។"],
        ],
      },
      {
        title: ["Three ways after the first prompt", "វិធីបី បន្ទាប់ពី prompt ដំបូង"],
        text: [
          ["You have written a prompt. What do people do next?", "អ្នកបានសរសេរ prompt មួយហើយ។ តើមនុស្សធ្វើអ្វីបន្ទាប់?"],
        ],
        list: [
          ["Way 1: test it once and say \"good enough\". This is what Vanna did. It can go wrong with real customers.", "វិធីទី ១៖ សាកល្បងម្តង ហើយនិយាយថា «ល្អគ្រប់គ្រាន់ហើយ»។ នេះជាអ្វីដែលវណ្ណាបានធ្វើ។ វាអាចមានបញ្ហាជាមួយអតិថិជនពិត។"],
          ["Way 2: test it a few times and repair one or two corner cases. Better, but customers still write things that you never thought of.", "វិធីទី ២៖ សាកល្បងពីរបីដង ហើយកែ corner case មួយឬពីរ។ ល្អជាងមុន ប៉ុន្តែអតិថិជននៅតែសរសេរអ្វីដែលអ្នកមិនធ្លាប់នឹកឃើញ។"],
          ["Way 3: test it with a list of messages, get a score, repair the prompt and test again. This is the best way.", "វិធីទី ៣៖ សាកល្បងវាជាមួយបញ្ជីសារ ទទួលបានពិន្ទុ កែ prompt ហើយសាកល្បងម្តងទៀត។ នេះជាវិធីល្អបំផុត។"],
        ],
        after: [
          ["Ways 1 and 2 are traps. Almost everybody falls into them, because they are fast. Way 3 takes more time and a little money, but you can trust your prompt more.", "វិធីទី ១ និងទី ២ គឺជាអន្ទាក់។ មនុស្សស្ទើរតែទាំងអស់ធ្លាក់ចូលអន្ទាក់ទាំងនេះ ព្រោះវាលឿន។ វិធីទី ៣ ត្រូវការពេលច្រើនជាង និងប្រាក់បន្តិចបន្តួច ប៉ុន្តែអ្នកអាចទុកចិត្ត prompt របស់អ្នកបានច្រើនជាងមុន។"],
        ],
      },
      {
        title: ["Vanna tries way 3", "វណ្ណាសាកល្បងវិធីទី ៣"],
        text: [
          ["Vanna writes a list of ten messages. Next to each message stands the right answer.", "វណ្ណាសរសេរបញ្ជីសារ ១០។ នៅក្បែរសារនីមួយៗ មានចម្លើយត្រឹមត្រូវ។"],
        ],
        list: [
          ["First test: 6 of 10 are right. Now Vanna knows which four are wrong.", "ការសាកល្បងទី ១៖ ត្រឹមត្រូវ ៦ ក្នុងចំណោម ១០។ ឥឡូវនេះវណ្ណាដឹងថាសារបួនណាខុស។"],
          ["Repair: the prompt now explains what PROBLEM means: \"something is wrong, or the customer is waiting\".", "ការកែ៖ ឥឡូវនេះ prompt ពន្យល់ពីអត្ថន័យនៃ PROBLEM៖ «មានអ្វីមួយខុសប្រក្រតី ឬអតិថិជនកំពុងរង់ចាំ»។"],
          ["Second test, the same ten messages: 9 of 10. The prompt is really better.", "ការសាកល្បងទី ២ ជាមួយសារ ១០ ដដែល៖ ៩ ក្នុងចំណោម ១០។ Prompt ពិតជាប្រសើរជាងមុន។"],
        ],
        after: [
          ["Repairing the prompt is prompt engineering. Counting the right answers is prompt evaluation. You need both.", "ការកែ prompt គឺជា prompt engineering។ ការរាប់ចម្លើយត្រឹមត្រូវគឺជា prompt evaluation។ អ្នកត្រូវការទាំងពីរ។"],
        ],
      },
      {
        title: ["What a test can show you", "អ្វីដែលការសាកល្បងអាចបង្ហាញអ្នក"],
        text: [
          ["A test answers three questions.", "ការសាកល្បងឆ្លើយសំណួរបី។"],
        ],
        list: [
          ["Is the answer the same as the right answer?", "តើចម្លើយដូចនឹងចម្លើយត្រឹមត្រូវទេ?"],
          ["Which of two prompts is better? Give both the same messages and compare the scores.", "ក្នុងចំណោម prompt ទាំងពីរ តើមួយណាល្អជាង? សូមប្រើសារដូចគ្នាសម្រាប់ prompt ទាំងពីរ ហើយប្រៀបធៀបពិន្ទុ។"],
          ["Where are the mistakes? Read the wrong answers: they tell you what to repair.", "តើកំហុសនៅកន្លែងណា? សូមអានចម្លើយខុស៖ វាប្រាប់អ្នកថាត្រូវកែអ្វី។"],
        ],
      },
    ],
    remember: [
      ["Prompt engineering makes a prompt better. Prompt evaluation measures how good it is.", "Prompt engineering ធ្វើឱ្យ prompt ប្រសើរជាងមុន។ Prompt evaluation វាស់ថាវាល្អប៉ុនណា។"],
      ["One good answer proves nothing. Use a list of messages with the right answers, also unusual ones, and count.", "ចម្លើយល្អមួយមិនបញ្ជាក់អ្វីទេ។ សូមប្រើបញ្ជីសារដែលមានចម្លើយត្រឹមត្រូវ រួមទាំងសារប្លែកៗ ហើយរាប់ពិន្ទុ។"],
      ["10 of 10 is not a promise for ever. When a customer finds a new mistake, add it to the list.", "១០ ក្នុងចំណោម ១០ មិនមែនជាការធានាជារៀងរហូតទេ។ ពេលអតិថិជនរកឃើញកំហុសថ្មី សូមបន្ថែមវាទៅក្នុងបញ្ជី។"],
    ],
    exercise: ["Think of one message that a difficult customer could send to Rithy. What is the right answer: BOOKING, QUESTION or PROBLEM? Now you have the first line of your own test list.", "សូមគិតអំពីសារមួយដែលអតិថិជនដែលពិបាកផ្គាប់ចិត្តអាចផ្ញើទៅរិទ្ធី។ តើចម្លើយត្រឹមត្រូវជាអ្វី៖ BOOKING, QUESTION ឬ PROBLEM? ឥឡូវនេះ អ្នកមានបន្ទាត់ដំបូងនៃបញ្ជីសាកល្បងផ្ទាល់ខ្លួនរបស់អ្នកហើយ។"],
    quiz: [{
      q: ["Your new prompt gave one right answer. What do you do before customers use it?", "Prompt ថ្មីរបស់អ្នកបានផ្តល់ចម្លើយត្រឹមត្រូវមួយ។ តើអ្នកធ្វើអ្វី មុនពេលអតិថិជនប្រើវា?"],
      a: [
        ["Nothing, it works", "មិនធ្វើអ្វីទេ វាដំណើរការហើយ"],
        ["Run it on many test messages with known answers, and count", "សាកល្បងវាជាមួយសារសាកល្បងច្រើនដែលមានចម្លើយត្រឹមត្រូវ រួចរាប់ពិន្ទុ"],
        ["Make the prompt longer", "ធ្វើឱ្យ prompt វែងជាងមុន"],
      ],
      right: 1,
      hint: ["Not yet. How do you know that it works for other messages too? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើអ្នកដឹងដោយរបៀបណាថាវាដំណើរការសម្រាប់សារផ្សេងទៀតដែរ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["What is the difference between prompt engineering and prompt evaluation?", "តើ prompt engineering និង prompt evaluation ខុសគ្នាដូចម្តេច?"],
      a: [
        ["They are two names for the same work", "ទាំងពីរជាឈ្មោះសម្រាប់ការងារតែមួយ"],
        ["Engineering is for programmers, evaluation is for customers", "Engineering សម្រាប់អ្នកសរសេរកម្មវិធី evaluation សម្រាប់អតិថិជន"],
        ["Engineering makes the prompt better, evaluation measures it", "Engineering ធ្វើឱ្យ prompt ប្រសើរជាងមុន evaluation វាស់វា"],
      ],
      right: 2,
      hint: ["Not yet. One changes the prompt, the other gives a score. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ មួយកែ prompt មួយទៀតផ្តល់ពិន្ទុ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["You have two versions of a prompt. How do you choose fairly?", "អ្នកមាន prompt ពីរកំណែ។ តើអ្នកជ្រើសរើសដោយយុត្តិធម៌យ៉ាងដូចម្តេច?"],
      a: [
        ["Give both the same test messages and compare the scores", "ប្រើសារសាកល្បងដដែលសម្រាប់ទាំងពីរ ហើយប្រៀបធៀបពិន្ទុ"],
        ["Give each version different messages", "ប្រើសារខុសគ្នាសម្រាប់កំណែនីមួយៗ"],
        ["Take the newer one", "យកកំណែថ្មីជាង"],
      ],
      right: 0,
      hint: ["Not yet. In a fair race, both run the same way. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ក្នុងការប្រណាំងដោយយុត្តិធម៌ កំណែទាំងពីរត្រូវរត់លើផ្លូវតែមួយ។ សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Your test says 10 of 10, but a customer finds a new mistake. What is the best next step?", "ការសាកល្បងរបស់អ្នកបង្ហាញ ១០ ក្នុងចំណោម ១០ ប៉ុន្តែអតិថិជនម្នាក់រកឃើញកំហុសថ្មី។ តើជំហានបន្ទាប់មួយណាល្អបំផុត?"],
      a: [
        ["Ignore it, the score is perfect", "មិនអើពើនឹងវា ព្រោះពិន្ទុល្អឥតខ្ចោះ"],
        ["Add this message to the test list, repair the prompt and run all tests again", "បន្ថែមសារនេះទៅក្នុងបញ្ជីសាកល្បង កែ prompt រួចសាកល្បងម្តងទៀតទាំងអស់"],
        ["Stop testing, because tests do not help", "ឈប់សាកល្បង ព្រោះការសាកល្បងមិនជួយអ្វីទេ"],
      ],
      right: 1,
      hint: ["Not yet. How do you make sure that this mistake never comes back? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើអ្នកធ្វើដូចម្តេច ដើម្បីកុំឱ្យកំហុសនេះកើតឡើងវិញ? សូមព្យាយាមម្តងទៀត។"],
    }, {
      q: ["Your test gives 7 of 10. A friend says: \"Take the three difficult messages off the list, then you have a perfect score.\" What do you say?", "ការសាកល្បងរបស់អ្នកបាន ៧ ក្នុងចំណោម ១០។ មិត្តម្នាក់និយាយថា៖ «ដកសារពិបាកទាំងបីចេញពីបញ្ជីទៅ នោះអ្នកនឹងបានពិន្ទុល្អឥតខ្ចោះ។» តើអ្នកនឹងឆ្លើយថាអ្វី?"],
      a: [
        ["No. I keep them and repair the prompt, because real customers write like this", "ទេ។ ខ្ញុំរក្សាទុកវា ហើយកែ prompt ព្រោះអតិថិជនពិតសរសេរបែបនេះ"],
        ["Good idea, 10 of 10 looks better", "គំនិតល្អ ១០ ក្នុងចំណោម ១០ មើលទៅល្អជាង"],
        ["I take all ten messages off the list", "ខ្ញុំដកសារទាំង ១០ ចេញពីបញ្ជី"],
      ],
      right: 0,
      hint: ["Not yet. Does the customer get a better answer then? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ បើធ្វើដូច្នេះ តើអតិថិជនទទួលបានចម្លើយល្អជាងមុនទេ? សូមព្យាយាមម្តងទៀត។"],
    }],
  },
};

/** The questions by lesson number, and the keys that record a right answer. */
export const QUIZZES: Record<string, Quiz[]> = Object.fromEntries(Object.entries(OUR_LESSONS).flatMap(([id, l]) => (l.quiz ? [[id, l.quiz]] : [])));
export const QUIZ_KEYS = Object.keys(QUIZZES).map((id) => `q${id}`);
