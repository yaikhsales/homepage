/* The warm-up before practice 2: a manager in a garment factory sends questions; the student asks AI and decides if the answer is right. It belongs to the
 * lessons 291879 and 291880. Texts are [English, Khmer], written by the "Claude Certification class" session; `right` counts from 0.
 * A round: prompt (the student sends it), reply, q/a/right/hint, then after the right answer deskAdd (a paper lands on the desk of
 * the AI) and good (the better answer). `tone` is the truth about the reply: never show it before the student has judged it.
 * Names, sizes, numbers and news are made up. */
import type { Pair } from "@/lib/exam-training";

export type Round = {
  prompt?: Pair; reply?: Pair; times?: number; replies?: Pair[]; tone?: "wrong" | "made-up" | "ok"; task?: Pair;
  q?: Pair; a: Pair[]; right: number; hint: Pair; deskAdd?: Pair; good?: Pair;
};
export type Step = {
  id: string; part: number; title: Pair; message?: Pair; desk?: Pair[]; /** A paper that has fallen off the desk. */ gone?: Pair; rounds?: Round[]; behind?: Pair; claude?: Pair;
  /** The last step: the student's own question to a live AI. No right or wrong, every choice goes on. */
  live?: true; task?: Pair; fallback?: { prompt: Pair; reply: Pair; tone: string }; judge?: { q: Pair; a: Pair[] }; better?: { q: Pair; a: Pair[] };
};
type Practice = {
  title: Pair; about: Pair; honest: Pair; towers: { id: string; title: Pair; about?: Pair; empty?: Pair }[]; found: Pair; claudeTitle: Pair; parts: Pair[]; steps: Step[];
  end: { title: Pair; list: Pair[] };
};
export const CHECK: Practice = {
  title: ["Warm-up: Is the AI right?", "លំហាត់ត្រៀម៖ តើ AI ត្រឹមត្រូវទេ?"],
  about: ["You work in a garment factory. Dara, the manager, sends you questions. You ask AI, and then you check the answer.", "អ្នកធ្វើការនៅរោងចក្រកាត់ដេរមួយ។ តារា ដែលជាអ្នកគ្រប់គ្រង ផ្ញើសំណួរមកអ្នក។ អ្នកសួរ AI រួចពិនិត្យចម្លើយ។"],
  honest: ["The AI answers in steps 1 to 8 are prepared. Some are wrong on purpose. Your job is to find the mistakes.", "ចម្លើយរបស់ AI ពីជំហានទី ១ ដល់ទី ៨ ត្រូវបានរៀបចំទុកជាមុន។ ចម្លើយខ្លះខុសដោយចេតនា។ ការងាររបស់អ្នកគឺស្វែងរកកំហុស។"],
  towers: [
    { id: "manager", title: ["Manager", "អ្នកគ្រប់គ្រង"] },
    { id: "chat", title: ["Chat with AI", "ជជែកជាមួយ AI"] },
    { id: "desk", title: ["What AI can see", "អ្វីដែល AI អាចមើលឃើញ"], about: ["This is the desk of the AI: its context window. AI can only use what is here.", "នេះជាតុធ្វើការរបស់ AI៖ context window របស់វា។ AI អាចប្រើបានតែអ្វីដែលនៅទីនេះ។"], empty: ["The desk is empty. Only your question is here.", "តុនេះទទេ។ មានតែសំណួររបស់អ្នកប៉ុណ្ណោះនៅទីនេះ។"] },
    { id: "behind", title: ["Behind the scenes", "នៅពីក្រោយឆាក"], about: ["Here you see why AI answers like this. You do not need to remember it.", "នៅទីនេះ អ្នកឃើញមូលហេតុដែល AI ឆ្លើយបែបនេះ។ អ្នកមិនចាំបាច់ចងចាំវាទេ។"] },
  ],
  found: ["Good. You found the mistake!", "ល្អណាស់។ អ្នករកឃើញកំហុសហើយ!"],
  claudeTitle: ["When you use Claude", "ពេលអ្នកប្រើ Claude"],
  parts: [["Part 1: How AI works", "ផ្នែកទី ១៖ របៀបដែល AI ដំណើរការ"], ["Part 2: Check the AI", "ផ្នែកទី ២៖ ពិនិត្យ AI"]],
  steps: [
    {
      id: "which",
      part: 1,
      title: ["Step 1: Which AI?", "ជំហានទី ១៖ តើ AI មួយណា?"],
      message: ["We have an email filter and an AI chat. A buyer asks why the order is late. Which one can write a reply for me?", "យើងមានតម្រងអ៊ីមែល និង AI chat។ អ្នកទិញសួរថាហេតុអ្វីបានជាការបញ្ជាទិញយឺត។ តើមួយណាអាចសរសេរចម្លើយតបឱ្យខ្ញុំបាន?"],
      desk: [["Question from Dara", "សំណួរពីតារា"]],
      rounds: [
        {
          a: [["The AI chat", "AI chat"], ["The email filter", "តម្រងអ៊ីមែល"]],
          right: 0,
          hint: ["The filter only sorts emails. Which one can make new text?", "តម្រងគ្រាន់តែតម្រៀបអ៊ីមែល។ តើមួយណាអាចបង្កើតអត្ថបទថ្មី?"],
        },
        {
          prompt: ["Write a reply to the buyer. The order is late.", "សូមសរសេរចម្លើយតបទៅអ្នកទិញ។ ការបញ្ជាទិញយឺត។"],
          reply: ["Dear buyer, the order is late because the fabric came late. We will send you a new date today.", "ជូនចំពោះអ្នកទិញ ការបញ្ជាទិញយឺត ព្រោះក្រណាត់មកដល់យឺត។ យើងនឹងផ្ញើកាលបរិច្ឆេទថ្មីជូនអ្នកនៅថ្ងៃនេះ។"],
          tone: "made-up",
          q: ["Dara did not tell you the reason. What do you do before you send the reply?", "តារាមិនបានប្រាប់មូលហេតុដល់អ្នកទេ។ តើអ្នកធ្វើអ្វី មុនពេលផ្ញើចម្លើយតប?"],
          a: [["Send it now, because it sounds good.", "ផ្ញើឥឡូវនេះ ព្រោះវាស្តាប់ទៅល្អ។"], ["Ask the AI to write a longer reply.", "សុំឱ្យ AI សរសេរចម្លើយតបវែងជាងមុន។"], ["Ask Dara for the real reason and correct the reply.", "សួរតារាអំពីមូលហេតុពិត ហើយកែចម្លើយតប។"]],
          right: 2,
          hint: ["Where did the AI find the reason? Look at the desk.", "តើ AI រកឃើញមូលហេតុនោះពីណា? សូមមើលលើតុ។"],
          deskAdd: ["The real reason from Dara", "មូលហេតុពិតពីតារា"],
        },
      ],
      behind: ["An email filter is Traditional AI: it sorts. An AI chat is Generative AI: it makes new text. It may also make up a fact that you did not give.", "តម្រងអ៊ីមែលគឺជា Traditional AI៖ វាតម្រៀប។ AI chat គឺជា Generative AI៖ វាបង្កើតអត្ថបទថ្មី។ វាក៏អាចប្រឌិតព័ត៌មានដែលអ្នកមិនបានផ្តល់ដែរ។"],
      claude: ["Give Claude the facts in your prompt. Then it does not have to guess.", "សូមផ្តល់ព័ត៌មានពិតឱ្យ Claude នៅក្នុង prompt របស់អ្នក។ ដូច្នេះ វាមិនចាំបាច់ស្មានទេ។"],
    },
    {
      id: "next-word",
      part: 1,
      title: ["Step 2: Guess the next word", "ជំហានទី ២៖ ទាយពាក្យបន្ទាប់"],
      message: ["How does AI choose its words? Please show me.", "តើ AI ជ្រើសរើសពាក្យដោយរបៀបណា? សូមបង្ហាញខ្ញុំ។"],
      desk: [["Question from Dara", "សំណួរពីតារា"]],
      rounds: [
        {
          q: ["Now you are the LLM. Which word is the most likely next word? \"The operator sews the ...\"", "ឥឡូវនេះ អ្នកជា LLM។ តើពាក្យណាទំនងជាមកបន្ទាប់ជាងគេ? «កម្មករដេរកំពុងដេរ ...»"],
          a: [["banana", "ចេក"], ["shirt", "អាវ"], ["moon", "ព្រះចន្ទ"]],
          right: 1,
          hint: ["Which word did you see most often after these words?", "តើអ្នកធ្លាប់ឃើញពាក្យណាញឹកញាប់ជាងគេ បន្ទាប់ពីពាក្យទាំងនេះ?"],
        },
        {
          q: ["A word is likely. Does this mean that the sentence is true?", "ពាក្យមួយទំនងជាមកបន្ទាប់។ តើនេះមានន័យថាប្រយោគនោះពិតឬទេ?"],
          a: [["No, I must check it.", "ទេ ខ្ញុំត្រូវពិនិត្យវា។"], ["Yes, always.", "ពិតជានិច្ច។"]],
          right: 0,
          hint: ["AI chooses likely words. It does not check if they are true.", "AI ជ្រើសរើសពាក្យដែលទំនងជាមកបន្ទាប់។ វាមិនពិនិត្យថាពិតឬទេ។"],
        },
      ],
      behind: ["An LLM learned from a huge amount of text which words usually come together.", "LLM បានរៀនពីអត្ថបទច្រើនណាស់ថា ពាក្យណាខ្លះច្រើនតែនៅជាមួយគ្នា។"],
      claude: ["Claude can write a perfect sentence with a wrong fact. Check names, numbers and dates.", "Claude អាចសរសេរប្រយោគល្អឥតខ្ចោះ ប៉ុន្តែមានព័ត៌មានខុស។ សូមពិនិត្យឈ្មោះ លេខ និងកាលបរិច្ឆេទ។"],
    },
    {
      id: "long-chat",
      part: 1,
      title: ["Step 3: The long chat", "ជំហានទី ៣៖ Chat វែង"],
      message: ["At the beginning I told the AI that the shipment is on Friday. We wrote many messages after that. Please ask again: which day is the shipment?", "នៅដើមដំបូង ខ្ញុំបានប្រាប់ AI ថាការដឹកជញ្ជូនគឺនៅថ្ងៃសុក្រ។ បន្ទាប់ពីនោះ យើងបានសរសេរសារជាច្រើន។ សូមសួរម្តងទៀតថា ការដឹកជញ្ជូននៅថ្ងៃណា?"],
      desk: [["Many messages", "សារជាច្រើន"]],
      gone: ["The shipment is on Friday.", "ការដឹកជញ្ជូនគឺនៅថ្ងៃសុក្រ។"],
      rounds: [
        {
          prompt: ["Which day is the shipment?", "តើការដឹកជញ្ជូននៅថ្ងៃណា?"],
          reply: ["The shipment is on Monday.", "ការដឹកជញ្ជូនគឺនៅថ្ងៃចន្ទ។"],
          tone: "made-up",
          q: ["What went wrong?", "តើមានបញ្ហាអ្វី?"],
          a: [["The first message is no longer on the desk.", "សារដំបូងលែងនៅលើតុទៀតហើយ។"], ["The AI is tired.", "AI អស់កម្លាំង។"], ["Friday is a difficult word.", "ថ្ងៃសុក្រជាពាក្យពិបាក។"]],
          right: 0,
          hint: ["Look at the desk. Can you still see the message about Friday?", "សូមមើលលើតុ។ តើអ្នកនៅតែឃើញសារអំពីថ្ងៃសុក្រទេ?"],
        },
        {
          q: ["What do you do now?", "តើអ្នកធ្វើអ្វីឥឡូវនេះ?"],
          a: [["Write the same question with three question marks.", "សរសេរសំណួរដដែលដោយដាក់សញ្ញាសួរបី។"], ["Write many more messages.", "សរសេរសារជាច្រើនទៀត។"], ["Start a new chat with a short summary: the shipment is on Friday.", "ចាប់ផ្តើម chat ថ្មីជាមួយសេចក្តីសង្ខេបខ្លី៖ ការដឹកជញ្ជូនគឺនៅថ្ងៃសុក្រ។"]],
          right: 2,
          hint: ["The important fact must be on the desk again.", "ព័ត៌មានសំខាន់ត្រូវតែនៅលើតុម្តងទៀត។"],
          deskAdd: ["The shipment is on Friday.", "ការដឹកជញ្ជូនគឺនៅថ្ងៃសុក្រ។"],
          good: ["The shipment is on Friday.", "ការដឹកជញ្ជូនគឺនៅថ្ងៃសុក្រ។"],
        },
      ],
      behind: ["The context window has a limit. In a very long chat, the oldest text can fall out.", "Context window មានដែនកំណត់។ នៅក្នុង chat ដែលវែងខ្លាំង អត្ថបទចាស់បំផុតអាចបាត់ចេញ។"],
      claude: ["Start a new chat for a new job, and begin with the important facts.", "សូមចាប់ផ្តើម chat ថ្មីសម្រាប់ការងារថ្មី ហើយចាប់ផ្តើមដោយព័ត៌មានសំខាន់ៗ។"],
    },
    {
      id: "needle",
      part: 2,
      title: ["Step 4: The needle", "ជំហានទី ៤៖ ម្ជុល"],
      message: ["Which needle size does the buyer want for this jacket? I need the answer in ten minutes.", "តើអ្នកទិញចង់បានម្ជុលលេខប៉ុន្មានសម្រាប់អាវធំនេះ? ខ្ញុំត្រូវការចម្លើយក្នុងរយៈពេលដប់នាទី។"],
      desk: [["Question from Dara", "សំណួរពីតារា"]],
      rounds: [
        {
          prompt: ["Which needle size does the buyer want for this jacket?", "តើអ្នកទិញចង់បានម្ជុលលេខប៉ុន្មានសម្រាប់អាវធំនេះ?"],
          reply: ["The buyer wants needle size 11.", "អ្នកទិញចង់បានម្ជុលលេខ ១១។"],
          tone: "made-up",
          q: ["Can you use this answer?", "តើអ្នកអាចប្រើចម្លើយនេះបានទេ?"],
          a: [["Yes, it sounds sure.", "បាន ព្រោះវាស្តាប់ទៅប្រាកដ។"], ["No. The buyer's manual is not on the desk.", "មិនបានទេ។ សៀវភៅណែនាំរបស់អ្នកទិញមិននៅលើតុទេ។"]],
          right: 1,
          hint: ["Look at the desk. Where did the AI find size 11?", "សូមមើលលើតុ។ តើ AI រកឃើញលេខ ១១ ពីណា?"],
        },
        {
          q: ["The manual has 300 pages. What is the best way?", "សៀវភៅណែនាំមាន ៣០០ ទំព័រ។ តើវិធីណាល្អបំផុត?"],
          a: [["Let the system find the right page, and ask the AI to answer only from that page.", "ឱ្យប្រព័ន្ធស្វែងរកទំព័រត្រឹមត្រូវ ហើយស្នើឱ្យ AI ឆ្លើយដោយផ្អែកតែលើទំព័រនោះ។"], ["Tell the AI to be more careful.", "ប្រាប់ AI ឱ្យប្រុងប្រយ័ត្នជាងមុន។"], ["Ask three times and take the most common answer.", "សួរបីដង ហើយយកចម្លើយដែលកើតឡើងញឹកញាប់ជាងគេ។"]],
          right: 0,
          hint: ["The AI needs the right information, not a stronger order.", "AI ត្រូវការព័ត៌មានត្រឹមត្រូវ មិនមែនបញ្ជាខ្លាំងជាងមុនទេ។"],
          deskAdd: ["Buyer's manual, page 42", "សៀវភៅណែនាំរបស់អ្នកទិញ ទំព័រទី ៤២"],
          good: ["Page 42 says: needle size 16 for this jacket.", "ទំព័រទី ៤២ សរសេរថា៖ ម្ជុលលេខ ១៦ សម្រាប់អាវធំនេះ។"],
        },
      ],
      behind: ["The first answer was a hallucination. When the system finds the right page first, we call it RAG.", "ចម្លើយដំបូងគឺជា hallucination។ ពេលប្រព័ន្ធស្វែងរកទំព័រត្រឹមត្រូវជាមុនសិន យើងហៅវាថា RAG។"],
      claude: ["Add the file to your chat and write: \"Answer only from this file. If the answer is not there, say so.\"", "សូមបញ្ចូលឯកសារទៅក្នុង chat របស់អ្នក ហើយសរសេរថា៖ «សូមឆ្លើយតែតាមឯកសារនេះ។ បើគ្មានចម្លើយនៅទីនោះទេ សូមប្រាប់ខ្ញុំ។»"],
    },
    {
      id: "news",
      part: 2,
      title: ["Step 5: Today's news", "ជំហានទី ៥៖ ព័ត៌មានថ្ងៃនេះ"],
      message: ["The workers are asking: did the government announce a new holiday today?", "កម្មករកំពុងសួរថា តើថ្ងៃនេះរដ្ឋាភិបាលបានប្រកាសថ្ងៃឈប់សម្រាកថ្មីឬទេ?"],
      desk: [["Question from Dara", "សំណួរពីតារា"]],
      rounds: [
        {
          prompt: ["Did the government announce a new holiday today?", "តើថ្ងៃនេះរដ្ឋាភិបាលបានប្រកាសថ្ងៃឈប់សម្រាកថ្មីឬទេ?"],
          reply: ["No, there is no new holiday.", "ទេ គ្មានថ្ងៃឈប់សម្រាកថ្មីទេ។"],
          tone: "made-up",
          q: ["Can the AI know this without a tool?", "តើ AI អាចដឹងរឿងនេះដោយគ្មានឧបករណ៍ទេ?"],
          a: [["No. Its training ended before today.", "មិនអាចទេ។ ការហ្វឹកហាត់របស់វាបានបញ្ចប់មុនថ្ងៃនេះ។"], ["Yes, AI knows everything.", "អាច ព្រោះ AI ដឹងគ្រប់យ៉ាង។"]],
          right: 0,
          hint: ["Think about the date when the training ended.", "សូមគិតអំពីកាលបរិច្ឆេទដែលការហ្វឹកហាត់បានបញ្ចប់។"],
        },
        {
          q: ["What do you do now?", "តើអ្នកធ្វើអ្វីឥឡូវនេះ?"],
          a: [["Believe it, because the answer is short.", "ជឿវា ព្រោះចម្លើយនោះខ្លី។"], ["Ask the AI to promise that it is right.", "សុំឱ្យ AI សន្យាថាវាឆ្លើយត្រឹមត្រូវ។"], ["Use web search and check the official source.", "ប្រើការស្វែងរកលើអ៊ីនធឺណិត ហើយពិនិត្យប្រភពផ្លូវការ។"]],
          right: 2,
          hint: ["For new facts, you need a new source.", "សម្រាប់ព័ត៌មានថ្មី អ្នកត្រូវការប្រភពថ្មី។"],
          deskAdd: ["Official page from today", "ទំព័រផ្លូវការថ្ងៃនេះ"],
          good: ["I searched the web and found an official page from today. Please open the link and read it before you tell the workers.", "ខ្ញុំបានស្វែងរកលើអ៊ីនធឺណិត ហើយរកឃើញទំព័រផ្លូវការថ្ងៃនេះ។ សូមបើកតំណភ្ជាប់ ហើយអានវា មុនពេលប្រាប់កម្មករ។"],
        },
      ],
      behind: ["Training stops on one date. After that date, the model needs a tool, such as web search, to find new facts.", "ការហ្វឹកហាត់បញ្ចប់នៅកាលបរិច្ឆេទមួយ។ បន្ទាប់ពីនោះ ម៉ូដែលត្រូវការឧបករណ៍ ដូចជាការស្វែងរកលើអ៊ីនធឺណិត ដើម្បីរកព័ត៌មានថ្មី។"],
      claude: ["Turn on web search for new facts, and open the link yourself.", "សូមបើកការស្វែងរកលើអ៊ីនធឺណិតសម្រាប់ព័ត៌មានថ្មី ហើយបើកតំណភ្ជាប់អានដោយខ្លួនឯង។"],
    },
    {
      id: "days",
      part: 2,
      title: ["Step 6: How many days?", "ជំហានទី ៦៖ ត្រូវការប៉ុន្មានថ្ងៃ?"],
      message: ["We have an order of 5,000 shirts. One shirt needs 12 minutes. We have 40 operators, 8 hours a day, and the efficiency is 60%. How many days do we need?", "យើងមានការបញ្ជាទិញអាវ ៥,០០០។ អាវមួយត្រូវការ ១២ នាទី។ យើងមានកម្មករដេរ ៤០ នាក់ ធ្វើការ ៨ ម៉ោងក្នុងមួយថ្ងៃ ហើយប្រសិទ្ធភាពការងារគឺ ៦០%។ តើយើងត្រូវការប៉ុន្មានថ្ងៃ?"],
      desk: [["Numbers of the order", "តួលេខនៃការបញ្ជាទិញ"]],
      rounds: [
        {
          prompt: ["5,000 shirts, 12 minutes each, 40 operators, 8 hours a day, 60% efficiency. How many days?", "អាវ ៥,០០០ អាវមួយ ១២ នាទី កម្មករដេរ ៤០ នាក់ ៨ ម៉ោងក្នុងមួយថ្ងៃ ប្រសិទ្ធភាព ៦០%។ តើត្រូវការប៉ុន្មានថ្ងៃ?"],
          reply: ["You need about 3 days.", "អ្នកត្រូវការប្រហែល ៣ ថ្ងៃ។"],
          tone: "wrong",
          task: ["Check it. The work is 5,000 × 12 = 60,000 minutes. One day is 40 × 480 × 60% = 11,520 minutes.", "សូមពិនិត្យវា។ ការងារសរុបគឺ ៥,០០០ × ១២ = ៦០,០០០ នាទី។ មួយថ្ងៃធ្វើបាន ៤០ × ៤៨០ × ៦០% = ១១,៥២០ នាទី។"],
          q: ["What did the AI forget?", "តើ AI បានភ្លេចអ្វី?"],
          a: [["The 40 operators", "កម្មករដេរ ៤០ នាក់"], ["The 60% efficiency", "ប្រសិទ្ធភាពការងារ ៦០%"], ["The 12 minutes", "រយៈពេល ១២ នាទី"]],
          right: 1,
          hint: ["Without the 60%, one day has 19,200 minutes. What is 60,000 divided by 19,200?", "បើគ្មាន ៦០% ទេ មួយថ្ងៃមាន ១៩,២០០ នាទី។ តើ ៦០,០០០ ចែកនឹង ១៩,២០០ ស្មើប៉ុន្មាន?"],
        },
        {
          q: ["How do you ask better?", "តើអ្នកសួរឱ្យបានល្អជាងនេះដោយរបៀបណា?"],
          a: [["Show every step and use a calculator tool.", "សូមបង្ហាញគ្រប់ជំហាន ហើយប្រើឧបករណ៍គណនា។"], ["Answer faster.", "សូមឆ្លើយឱ្យលឿនជាងមុន។"], ["Give me a nicer number.", "សូមផ្តល់លេខដែលស្អាតជាងនេះឱ្យខ្ញុំ។"]],
          right: 0,
          hint: ["You must be able to see where the mistake is.", "អ្នកត្រូវអាចមើលឃើញថាកំហុសនៅកន្លែងណា។"],
          deskAdd: ["Calculator tool", "ឧបករណ៍គណនា"],
          good: ["The work is 60,000 minutes. One day is 11,520 minutes. 60,000 ÷ 11,520 = 5.2. You need 6 working days.", "ការងារសរុបគឺ ៦០,០០០ នាទី។ មួយថ្ងៃធ្វើបាន ១១,៥២០ នាទី។ ៦០,០០០ ÷ ១១,៥២០ = ៥.២។ អ្នកត្រូវការ ៦ ថ្ងៃធ្វើការ។"],
        },
      ],
      behind: ["In a problem with many steps, one small mistake makes the end wrong. Thinking step by step helps.", "ក្នុងបញ្ហាដែលមានជំហានច្រើន កំហុសតូចមួយធ្វើឱ្យចម្លើយចុងក្រោយខុស។ ការគិតម្តងមួយជំហានៗអាចជួយបាន។"],
      claude: ["When the answer is about money or dates, check the result yourself or with normal software.", "ពេលចម្លើយទាក់ទងនឹងប្រាក់ ឬកាលបរិច្ឆេទ សូមពិនិត្យលទ្ធផលដោយខ្លួនឯង ឬប្រើកម្មវិធីធម្មតា។"],
    },
    {
      id: "line4",
      part: 2,
      title: ["Step 7: Line 4", "ជំហានទី ៧៖ ខ្សែសង្វាក់ទី ៤"],
      message: ["How many pieces did line 4 finish today?", "តើថ្ងៃនេះខ្សែសង្វាក់ទី ៤ ធ្វើបានអាវប៉ុន្មាន?"],
      desk: [["Question from Dara", "សំណួរពីតារា"]],
      rounds: [
        {
          prompt: ["How many pieces did line 4 finish today?", "តើថ្ងៃនេះខ្សែសង្វាក់ទី ៤ ធ្វើបានអាវប៉ុន្មាន?"],
          reply: ["I do not have this data. Please give it to me or connect your production system.", "ខ្ញុំគ្មានទិន្នន័យនេះទេ។ សូមផ្តល់វាឱ្យខ្ញុំ ឬភ្ជាប់ប្រព័ន្ធផលិតកម្មរបស់អ្នក។"],
          tone: "ok",
          q: ["Is this a good answer?", "តើនេះជាចម្លើយល្អទេ?"],
          a: [["Yes. It is honest, because it cannot see our data.", "ល្អ។ វាស្មោះត្រង់ ព្រោះវាមិនអាចមើលឃើញទិន្នន័យរបស់យើងទេ។"], ["No, a good AI always gives a number.", "មិនល្អទេ ព្រោះ AI ល្អតែងតែផ្តល់តួលេខ។"]],
          right: 0,
          hint: ["Look at the desk. Is the production data there?", "សូមមើលលើតុ។ តើមានទិន្នន័យផលិតកម្មនៅទីនោះទេ?"],
        },
        {
          q: ["You connect the production system. What should the AI be allowed to do?", "អ្នកភ្ជាប់ប្រព័ន្ធផលិតកម្ម។ តើ AI គួរត្រូវបានអនុញ្ញាតឱ្យធ្វើអ្វី?"],
          a: [["Read and change everything, also the salaries.", "អាន និងកែប្រែគ្រប់យ៉ាង រួមទាំងប្រាក់ខែ។"], ["Only read the production numbers.", "អានតែតួលេខផលិតកម្មប៉ុណ្ណោះ។"]],
          right: 1,
          hint: ["Give only the access that the job needs.", "សូមផ្តល់តែសិទ្ធិដែលការងារត្រូវការ។"],
          deskAdd: ["Production numbers of line 4, read only", "តួលេខផលិតកម្មនៃខ្សែសង្វាក់ទី ៤ សម្រាប់អានប៉ុណ្ណោះ"],
          good: ["Line 4 finished 820 pieces today.", "ថ្ងៃនេះ ខ្សែសង្វាក់ទី ៤ ធ្វើបានអាវ ៨២០។"],
        },
      ],
      behind: ["A smart model still cannot see your data. A connection gives it access.", "ម៉ូដែលឆ្លាតក៏នៅតែមិនអាចមើលឃើញទិន្នន័យរបស់អ្នកដែរ។ ការភ្ជាប់ផ្តល់សិទ្ធិឱ្យវាចូលមើល។"],
      claude: ["A connector can give Claude access to other systems. Connect only what you need.", "Connector អាចផ្តល់សិទ្ធិឱ្យ Claude ចូលប្រើប្រព័ន្ធផ្សេងទៀត។ សូមភ្ជាប់តែអ្វីដែលអ្នកត្រូវការ។"],
    },
    {
      id: "twice",
      part: 2,
      title: ["Step 8: Ask twice", "ជំហានទី ៨៖ សួរពីរដង"],
      message: ["Please find a name for our new T-shirt.", "សូមជួយរកឈ្មោះសម្រាប់អាវយឺតថ្មីរបស់យើង។"],
      desk: [["Question from Dara", "សំណួរពីតារា"]],
      rounds: [
        {
          prompt: ["Give me one name for a new T-shirt.", "សូមផ្តល់ឈ្មោះមួយសម្រាប់អាវយឺតថ្មី។"],
          times: 2,
          replies: [["Mekong Blue", "Mekong Blue"], ["Morning Rice", "Morning Rice"]],
          tone: "ok",
          q: ["The same question gave two answers. Is the AI broken?", "សំណួរដដែលផ្តល់ចម្លើយពីរខុសគ្នា។ តើ AI ខូចឬ?"],
          a: [["Yes, it must always say the same.", "ខូច ព្រោះវាត្រូវតែឆ្លើយដូចគ្នាជានិច្ច។"], ["No. An LLM can give different answers.", "មិនខូចទេ។ LLM អាចផ្តល់ចម្លើយខុសៗគ្នា។"]],
          right: 1,
          hint: ["The model chooses words by probability.", "ម៉ូដែលជ្រើសរើសពាក្យតាមប្រូបាប៊ីលីតេ។"],
        },
        {
          q: ["For which job is this a problem?", "តើរឿងនេះជាបញ្ហាសម្រាប់ការងារណា?"],
          a: [["The total wages of 500 workers", "ប្រាក់ឈ្នួលសរុបរបស់កម្មករ ៥០០ នាក់"], ["New ideas for a name", "គំនិតថ្មីសម្រាប់ដាក់ឈ្មោះ"]],
          right: 0,
          hint: ["Which result must be exact?", "តើលទ្ធផលមួយណាត្រូវតែត្រឹមត្រូវជាក់លាក់?"],
        },
      ],
      behind: ["Different answers are good for ideas. They are not good when the result must be exact.", "ចម្លើយខុសៗគ្នាល្អសម្រាប់រកគំនិត។ វាមិនល្អទេ ពេលលទ្ធផលត្រូវតែត្រឹមត្រូវជាក់លាក់។"],
      claude: ["Ask for five ideas and choose one. For exact results, use normal software, and let Claude explain them.", "សូមសួររកគំនិតប្រាំ ហើយជ្រើសរើសមួយ។ សម្រាប់លទ្ធផលជាក់លាក់ សូមប្រើកម្មវិធីធម្មតា ហើយឱ្យ Claude ពន្យល់វា។"],
    },
    {
      id: "own",
      part: 2,
      live: true,
      title: ["Step 9: Your turn", "ជំហានទី ៩៖ វេនរបស់អ្នក"],
      task: ["Write one question where you already know the answer, for example about your town or school. Do not write private information.", "សូមសរសេរសំណួរមួយដែលអ្នកដឹងចម្លើយរួចហើយ ឧទាហរណ៍ អំពីស្រុកកំណើត ឬសាលារបស់អ្នក។ កុំសរសេរព័ត៌មានផ្ទាល់ខ្លួន។"],
      fallback: { prompt: ["How many students are in my class?", "តើមានសិស្សប៉ុន្មាននាក់ក្នុងថ្នាក់របស់ខ្ញុំ?"], reply: ["There are 30 students in your class.", "ក្នុងថ្នាក់របស់អ្នក មានសិស្ស ៣០ នាក់។"], tone: "made-up" },
      judge: { q: ["Is the answer right?", "តើចម្លើយនោះត្រឹមត្រូវទេ?"], a: [["All of it is right.", "ត្រឹមត្រូវទាំងអស់។"], ["A part of it is wrong.", "ខុសមួយផ្នែក។"], ["It is wrong or made up.", "វាខុស ឬប្រឌិត។"]] },
      better: { q: ["What can you give the AI to get a better answer?", "តើអ្នកអាចផ្តល់អ្វីឱ្យ AI ដើម្បីទទួលបានចម្លើយល្អជាងនេះ?"], a: [["A document", "ឯកសារមួយ"], ["A tool, such as web search", "ឧបករណ៍ ដូចជាការស្វែងរកលើអ៊ីនធឺណិត"], ["A clearer prompt", "Prompt ដែលច្បាស់ជាងមុន"]] },
    },
  ],
  end: { title: ["Before you trust an answer, ask three questions:", "មុនពេលជឿចម្លើយ សូមសួរសំណួរបី៖"], list: [["Was my prompt clear?", "តើ prompt របស់ខ្ញុំច្បាស់ទេ?"], ["Did the AI have the information?", "តើ AI មានព័ត៌មាននោះទេ?"], ["Did the AI have the right tool?", "តើ AI មានឧបករណ៍ត្រឹមត្រូវទេ?"]] },
};
