/* Practice 1: who writes before Sokha in a step, and what Yai says there. `start` = the step begins; the other keys = when that thing
 * happens ("short" … "mistake" = the app that came out of the prompt). Steps from "aba" on belong to parts 2 and 3. */
import type { Pair } from "@/lib/exam-training";
import type { Said } from "../people-words";

export const YAI_STEPS: Record<string, { people?: Said[]; start: Pair } & Record<string, Pair | Said[] | undefined>> = {
  plan: {
    start: ["First make a plan. Give each job to the right one: Sokha, you, or AI.", "ជាដំបូង សូមធ្វើផែនការ។ សូមចែកការងារនីមួយៗឱ្យត្រូវមនុស្ស៖ សុខា អ្នក ឬ AI។"],
    wrong: ["Not yet. Ask yourself: who can really do this job?", "មិនទាន់ត្រឹមត្រូវទេ។ សូមសួរខ្លួនឯងថា៖ តើនរណាអាចធ្វើការងារនេះបានពិតប្រាកដ?"]
  },
  full: {
    start: ["Choose a prompt and send it. Then look at the app that AI makes.", "សូមជ្រើសរើស prompt មួយ ហើយផ្ញើវា។ បន្ទាប់មក សូមមើលកម្មវិធីដែល AI បង្កើត។"],
    short: ["This prompt is too short, so AI had to guess. Look at the drinks and the prices in your app. Are they right?", "Prompt នេះខ្លីពេក ដូច្នេះ AI ត្រូវស្មាន។ សូមមើលភេសជ្ជៈ និងតម្លៃនៅក្នុងកម្មវិធីរបស់អ្នក។ តើត្រឹមត្រូវទេ?"],
    toomuch: ["This prompt asks for too many things. Read Sokha's message again. What does Sokha really need?", "Prompt នេះសុំរឿងច្រើនពេក។ សូមអានសាររបស់សុខាម្តងទៀត។ តើសុខាត្រូវការអ្វីពិតប្រាកដ?"],
    guess: ["AI does not know Sokha. Tell it what the shop sells and what the app must show.", "AI មិនស្គាល់សុខាទេ។ សូមប្រាប់វាថាហាងលក់អ្វី ហើយកម្មវិធីត្រូវបង្ហាញអ្វីខ្លះ។"],
    mistake: ["This prompt is clear. Look how different the app is now.", "Prompt នេះច្បាស់លាស់។ សូមមើលថាកម្មវិធីខុសពីមុនយ៉ាងណា។"]
  },
  qa: {
    start: ["Now try the other way. Ask AI to ask you questions.", "ឥឡូវនេះ សូមសាកល្បងវិធីមួយទៀត។ សូមស្នើឱ្យ AI សួរសំណួរអ្នក។"],
    wrong: ["This answer does not match Sokha's message. Read the message again, and then answer.", "ចម្លើយនេះមិនត្រូវនឹងសាររបស់សុខាទេ។ សូមអានសារម្តងទៀត រួចឆ្លើយ។"],
    done: ["You only answered five questions, and now you have a full prompt.", "អ្នកគ្រាន់តែឆ្លើយ ៥ សំណួរ ហើយឥឡូវនេះអ្នកបាន prompt ពេញលេញហើយ។"]
  },
  check: {
    start: ["Do not trust the app yet. First add up the money yourself.", "កុំទាន់ជឿកម្មវិធីភ្លាម។ ជាដំបូង សូមបូកលុយដោយខ្លួនឯងសិន។"],
    wrongTotal: ["Check again. How much is one iced milk coffee?", "សូមពិនិត្យម្តងទៀត។ តើកាហ្វេទឹកដោះគោទឹកកកមួយតម្លៃប៉ុន្មាន?"],
    wrongFix: ["AI cannot see what you see. Tell it what is wrong and what is right.", "AI មិនអាចឃើញអ្វីដែលអ្នកឃើញទេ។ សូមប្រាប់វាថាអ្វីខុស និងអ្វីត្រឹមត្រូវ។"],
    done: ["You found the mistake. Always test the app before you give it to a customer.", "អ្នករកឃើញកំហុសហើយ។ សូមសាកល្បងកម្មវិធីជានិច្ច មុនពេលឱ្យអតិថិជនប្រើ។"]
  },
  forgot: {
    people: [
      {
        from: "bopha",
        text: ["Hello! I have no cash today. Can I pay by KHQR?", "សួស្តី! ថ្ងៃនេះខ្ញុំគ្មានសាច់ប្រាក់ទេ។ តើខ្ញុំអាចបង់តាម KHQR បានទេ?"]
      }
    ],
    start: ["Customers often remember something later. This is normal. First plan the change.", "អតិថិជនច្រើនតែនឹកឃើញអ្វីមួយនៅពេលក្រោយ។ នេះជារឿងធម្មតា។ ជាដំបូង សូមរៀបចំផែនការសម្រាប់ការផ្លាស់ប្តូរ។"],
    wrongPrompt: ["Be careful. Say what must change, and also what must stay the same.", "សូមប្រុងប្រយ័ត្ន។ សូមប្រាប់ថាអ្វីត្រូវផ្លាស់ប្តូរ ហើយអ្វីត្រូវរក្សាទុកដដែល។"],
    wrongChange: ["Look at this change again. Did Sokha ask for it?", "សូមមើលការផ្លាស់ប្តូរនេះម្តងទៀត។ តើសុខាបានសុំវាទេ?"],
    done: ["Part 1 is finished. You made an app, found a mistake and changed the app for your customer. Well done!", "ផ្នែកទី ១ បានបញ្ចប់។ អ្នកបានបង្កើតកម្មវិធី រកឃើញកំហុស និងកែកម្មវិធីសម្រាប់អតិថិជនរបស់អ្នក។ ធ្វើបានល្អណាស់!"]
  },
  aba: {
    people: [
      {
        from: "bopha",
        text: ["Hello! I buy coffee here every morning. Can I pay with an ABA QR code?", "សួស្តី! ខ្ញុំទិញកាហ្វេនៅទីនេះរៀងរាល់ព្រឹក។ តើខ្ញុំអាចស្កេនបង់តាម ABA QR បានទេ?"]
      }
    ],
    start: ["A customer asks for something new. Plan first: what do the staff do, and what does the app do?", "អតិថិជនសុំអ្វីថ្មីមួយ។ សូមរៀបចំផែនការជាមុនសិន៖ តើបុគ្គលិកធ្វើអ្វី ហើយកម្មវិធីធ្វើអ្វី?"]
  },
  database: {
    people: [
      {
        from: "vanna",
        text: ["I am sorry! My phone fell into the water. All the sales of today were on it.", "សុំទោស! ទូរសព្ទខ្ញុំធ្លាក់ចូលទឹក។ ទិន្នន័យលក់ថ្ងៃនេះនៅក្នុងហ្នឹងទាំងអស់។"]
      }
    ],
    start: ["The sales need a safe place. Think about what you must save and what you must not save.", "ទិន្នន័យលក់ត្រូវការកន្លែងមានសុវត្ថិភាព។ សូមគិតថាអ្នកត្រូវរក្សាទុកអ្វី ហើយមិនត្រូវរក្សាទុកអ្វី។"]
  },
  github: {
    start: ["Now keep the source code in a safe place. Read about every file before you accept it.", "ឥឡូវនេះ សូមរក្សាទុក source code នៅកន្លែងមានសុវត្ថិភាព។ សូមអានព័ត៌មានអំពីឯកសារនីមួយៗ មុនពេលយល់ព្រម។"]
  },
  hosting: {
    people: [
      {
        from: "vanna",
        text: ["I want to sell drinks with the app, but I cannot open it on my phone.", "ខ្ញុំចង់លក់ភេសជ្ជៈដោយប្រើកម្មវិធី ប៉ុន្តែខ្ញុំមិនអាចបើកវានៅលើទូរសព្ទរបស់ខ្ញុំទេ។"]
      }
    ],
    start: ["Now the app goes online. If you see an error, stay calm and read it first.", "ឥឡូវនេះ យើងដាក់កម្មវិធីលើអ៊ីនធឺណិត។ បើអ្នកឃើញសារកំហុស កុំបារម្ភ សូមអានវាជាមុនសិន។"]
  },
  devices: {
    people: [
      {
        from: "vanna",
        text: ["I have an Android phone, and my friend has an iPhone. Can we both use the app?", "ខ្ញុំមានទូរសព្ទ Android ហើយមិត្តរបស់ខ្ញុំមាន iPhone។ តើយើងទាំងពីរអាចប្រើកម្មវិធីនេះបានទេ?"]
      }
    ],
    start: ["Look at which phones and computers the people use. Then decide what to build first.", "សូមមើលថាពួកគេប្រើទូរសព្ទ និងកុំព្យូទ័រអ្វីខ្លះ។ បន្ទាប់មក សូមសម្រេចថាត្រូវបង្កើតអ្វីមុន។"]
  },
  users: {
    people: [
      {
        from: "vanna",
        text: ["Today I pressed a wrong button, and the price of green tea changed! What should I do?", "ថ្ងៃនេះខ្ញុំចុចប៊ូតុងខុស ហើយតម្លៃតែបៃតងបានផ្លាស់ប្តូរ! តើខ្ញុំគួរធ្វើដូចម្តេច?"]
      }
    ],
    start: ["Not everyone needs to do everything. Think about the job of each person.", "មិនមែនគ្រប់គ្នាត្រូវធ្វើអ្វីៗទាំងអស់ទេ។ សូមគិតអំពីការងាររបស់មនុស្សម្នាក់ៗ។"]
  },
  protect: {
    people: [
      {
        from: "bopha",
        text: ["Does the app keep my name or my bank information?", "តើកម្មវិធីរក្សាទុកឈ្មោះ ឬព័ត៌មានធនាគាររបស់ខ្ញុំទេ?"]
      }
    ],
    start: ["This is about people's money and privacy. Tell the truth, and keep only what you need.", "រឿងនេះទាក់ទងនឹងលុយ និងភាពឯកជនរបស់មនុស្ស។ សូមនិយាយការពិត ហើយរក្សាទុកតែអ្វីដែលចាំបាច់។"]
  },
  handover: {
    start: ["This is the last check. Test everything yourself before you say that it is ready.", "នេះជាការពិនិត្យចុងក្រោយ។ សូមសាកល្បងអ្វីៗដោយខ្លួនឯង មុនពេលប្រាប់ថារួចរាល់។"]
  }
};

/** At the very end the student can ask this. Prices: Anthropic's page, 2026-12-31, without tax. */
export const REAL_CLAUDE: { ask: Pair; answer: Pair[] } = {
  ask: ["When can I use the real Claude Code?", "តើពេលណាខ្ញុំអាចប្រើ Claude Code ពិតប្រាកដ?"],
  answer: [
    ["You now know how to work with it. The real Claude Code needs a paid plan, for example Claude Pro. It costs $20 a month, or $17 a month if you pay for a whole year.", "ឥឡូវនេះ អ្នកចេះពីរបៀបធ្វើការជាមួយវាហើយ។ Claude Code ពិតប្រាកដត្រូវការគម្រោងបង់ប្រាក់ ឧទាហរណ៍ Claude Pro។ វាមានតម្លៃ $20 ក្នុងមួយខែ ឬ $17 ក្នុងមួយខែ បើអ្នកបង់សម្រាប់ពេញមួយឆ្នាំ។"],
    ["You do not have to buy it for this course. Finish the lessons first, and talk with your family before you pay for anything.", "អ្នកមិនចាំបាច់ទិញវាសម្រាប់វគ្គសិក្សានេះទេ។ សូមបញ្ចប់មេរៀនជាមុនសិន ហើយពិភាក្សាជាមួយគ្រួសាររបស់អ្នក មុនពេលបង់ប្រាក់។"],
    ["With a free Claude account you can already chat with Claude and try to make small apps. You must be 18 or older.", "ជាមួយគណនី Claude ឥតគិតថ្លៃ អ្នកអាចជជែកជាមួយ Claude និងសាកល្បងបង្កើតកម្មវិធីតូចៗបានហើយ។ អ្នកត្រូវមានអាយុ ១៨ ឆ្នាំឡើងទៅ។"]
  ]
};
