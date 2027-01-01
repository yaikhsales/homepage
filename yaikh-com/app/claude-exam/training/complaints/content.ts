/* Practice 2, "Customers complain!": Sokha's app gets an AI helper for the customers, the helper makes mistakes, and the student finds out
 * why and fixes the app (Gamini's idea, 2026-12-31). For the lessons 291879 and 291880. Texts are [English, Khmer], written by the
 * "Claude Certification class" session (version 2); `right` counts from 0. All answers are prepared, except in the step "test". */
import type { Pair } from "@/lib/exam-training";
import type { Said } from "../people-words";

export type Ask = { q: Pair; a: Pair[]; right: number; hint: Pair };
export type Line = { customer?: Pair; helper?: Pair; gap?: Pair };
export type Step = {
  id: string; title: Pair; messages?: Said[]; task?: Pair; why?: Ask; prompt?: Pair; fix?: Ask; extra?: Ask;
  /** The customer's chat with the helper: as it went wrong (`before2` = the other customer) and after the change. */
  before?: Line[]; before2?: Line[]; after?: Line[];
  /** The papers in "What the helper can see"; `gone` fell out of the context window; `deskAdd` comes with the change. */
  sees?: Pair[]; seesNothing?: Pair; gone?: Pair; deskAdd?: Pair;
  screen?: { before: Pair; card: string; after: Pair }; done?: Pair; happy?: Said; behind?: Pair; claude?: Pair;
  live?: boolean; notClaude?: Pair; fallback?: { customer: Pair; helper: Pair }; judge?: { q: Pair; a: Pair[] };
};
type Practice = { title: Pair; about: Pair; towers: { id: string; title: Pair; customerChat?: Pair; sees?: Pair }[]; fixed: Pair; claudeTitle: Pair; steps: Step[]; end: { message: Said; title: Pair; list: Pair[] } };

export const COMPLAINTS: Practice = {
  title: ["Practice 2: Customers complain!", "លំហាត់អនុវត្តទី ២៖ អតិថិជនត្អូញត្អែរ!"],
  about: ["Sokha's app now gets an AI helper. It answers customers in a chat. But the helper makes mistakes. Find out why, and fix the app.", "ឥឡូវនេះ កម្មវិធីរបស់សុខាមានជំនួយការ AI ដែលឆ្លើយអតិថិជនក្នុង chat។ ប៉ុន្តែវាឆ្លើយខុស។ សូមរកមូលហេតុ ហើយកែកម្មវិធី។"],
  towers: [
    {
      id: "messages",
      title: ["Messages", "សារ"]
    },
    {
      id: "chat",
      title: ["Chat with AI to improve your app", "ជជែកជាមួយ AI ដើម្បីកែលម្អកម្មវិធីរបស់អ្នក"]
    },
    {
      id: "app",
      title: ["Your app", "កម្មវិធីរបស់អ្នក"],
      customerChat: ["Customer's chat with the helper", "ការជជែករបស់អតិថិជនជាមួយជំនួយការ"],
      sees: ["What the helper can see", "អ្វីដែលជំនួយការអាចមើលឃើញ"]
    },
    {
      id: "why",
      title: ["Why did it happen?", "ហេតុអ្វីបានជាវាកើតឡើង?"]
    }
  ],
  fixed: ["The problem is fixed!", "បញ្ហាត្រូវបានដោះស្រាយហើយ!"],
  claudeTitle: ["When you use Claude", "ពេលអ្នកប្រើ Claude"],
  steps: [
    {
      id: "helper",
      title: ["Step 1: Add an AI helper", "ជំហានទី ១៖ បន្ថែមជំនួយការ AI"],
      messages: [
        {
          from: "sokha",
          text: ["Many customers send me questions, and I have no time to answer. Can the app answer them for me?", "អតិថិជនជាច្រើនផ្ញើសំណួរមកខ្ញុំ ហើយខ្ញុំគ្មានពេលឆ្លើយទេ។ តើកម្មវិធីអាចឆ្លើយជំនួសខ្ញុំបានទេ?"]
        },
        {
          from: "yai",
          text: ["First choose the right kind of AI for this job.", "ជាដំបូង សូមជ្រើសរើសប្រភេទ AI ដែលត្រឹមត្រូវសម្រាប់ការងារនេះ។"]
        }
      ],
      why: {
        q: ["Which one can write answers to customers?", "តើមួយណាអាចសរសេរចម្លើយឱ្យអតិថិជនបាន?"],
        a: [
          ["Generative AI that writes new text", "Generative AI ដែលសរសេរអត្ថបទថ្មី"],
          ["A filter that sorts the messages", "តម្រងដែលតម្រៀបសារ"]
        ],
        right: 0,
        hint: ["A filter puts messages into groups. It cannot write an answer.", "តម្រងចែកសារជាក្រុម។ វាមិនអាចសរសេរចម្លើយបានទេ។"]
      },
      prompt: ["Add an AI helper to the app. It answers customers' questions about the shop.", "សូមបន្ថែមជំនួយការ AI ទៅក្នុងកម្មវិធី។ វាឆ្លើយសំណួររបស់អតិថិជនអំពីហាង។"],
      sees: [],
      seesNothing: ["It can see nothing about the shop.", "វាមិនឃើញព័ត៌មានអ្វីអំពីហាងទេ។"],
      after: [
        {
          helper: ["Hello! Ask me about the coffee shop.", "សួស្តី! សូមសួរខ្ញុំអំពីហាងកាហ្វេ។"]
        }
      ],
      done: ["The helper works! But look at what it can see. Does it know the shop?", "ជំនួយការដំណើរការហើយ! ប៉ុន្តែសូមមើលអ្វីដែលវាអាចមើលឃើញ។ តើវាស្គាល់ហាងទេ?"],
      behind: ["Traditional AI sorts and checks. Generative AI writes something new. It can write an answer even when it does not know the facts.", "Traditional AI តម្រៀប និងពិនិត្យ។ Generative AI សរសេរអ្វីថ្មី។ វាអាចសរសេរចម្លើយ ទោះបីវាមិនដឹងព័ត៌មានពិតក៏ដោយ។"],
      claude: ["Claude can write very well, but it does not know your shop. You must give it the facts.", "Claude អាចសរសេរបានល្អណាស់ ប៉ុន្តែវាមិនស្គាល់ហាងរបស់អ្នកទេ។ អ្នកត្រូវផ្តល់ព័ត៌មានពិតឱ្យវា។"]
    },
    {
      id: "hallucination",
      title: ["Step 2: Free delivery?", "ជំហានទី ២៖ ដឹកជញ្ជូនឥតគិតថ្លៃ?"],
      messages: [
        {
          from: "bopha",
          text: ["Your helper told me that delivery is free. I waited for one hour, and nobody came!", "ជំនួយការរបស់អ្នកប្រាប់ខ្ញុំថា ការដឹកជញ្ជូនឥតគិតថ្លៃ។ ខ្ញុំរង់ចាំមួយម៉ោង ប៉ុន្តែគ្មាននរណាមកទេ!"]
        },
        {
          from: "sokha",
          text: ["We never deliver coffee! Why did the helper say that?", "យើងមិនដែលដឹកជញ្ជូនកាហ្វេទេ! ហេតុអ្វីបានជាជំនួយការនិយាយបែបនោះ?"]
        }
      ],
      before: [
        {
          customer: ["Do you deliver?", "តើអ្នកមានសេវាដឹកជញ្ជូនទេ?"]
        },
        {
          helper: ["Yes! Delivery is free.", "មាន! ការដឹកជញ្ជូនឥតគិតថ្លៃ។"]
        }
      ],
      sees: [],
      why: {
        q: ["What is the reason?", "តើមូលហេតុជាអ្វី?"],
        a: [
          ["The phone is broken.", "ទូរសព្ទខូច។"],
          ["Nobody gave it the facts of the shop, so it made up an answer.", "គ្មាននរណាផ្តល់ព័ត៌មានពិតរបស់ហាងឱ្យវាទេ ដូច្នេះវាប្រឌិតចម្លើយ។"],
          ["Bopha asked the wrong question.", "បុប្ផាសួរខុសសំណួរ។"]
        ],
        right: 1,
        hint: ["Look at what the helper can see. Is there anything about delivery?", "សូមមើលអ្វីដែលជំនួយការអាចមើលឃើញ។ តើមានអ្វីអំពីការដឹកជញ្ជូនទេ?"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["Answer only from the shop's information page. If the answer is not there, say: \"I do not know. Please ask Sokha.\"", "សូមឆ្លើយតែតាមទំព័រព័ត៌មានរបស់ហាង។ បើគ្មានចម្លើយនៅទីនោះទេ សូមនិយាយថា៖ «ខ្ញុំមិនដឹងទេ។ សូមសួរសុខា។»"],
          ["Be more careful.", "សូមប្រុងប្រយ័ត្នជាងមុន។"],
          ["Always say yes to the customers.", "សូមឆ្លើយយល់ព្រមជាមួយអតិថិជនជានិច្ច។"]
        ],
        right: 0,
        hint: ["The helper needs facts, and it must be allowed to say \"I do not know\".", "ជំនួយការត្រូវការព័ត៌មានពិត ហើយយើងត្រូវអនុញ្ញាតឱ្យវានិយាយថា «ខ្ញុំមិនដឹងទេ»។"]
      },
      deskAdd: ["Shop's information page: opening hours, drinks, no delivery", "ទំព័រព័ត៌មានរបស់ហាង៖ ម៉ោងបើក ភេសជ្ជៈ គ្មានសេវាដឹកជញ្ជូន"],
      after: [
        {
          customer: ["Do you deliver?", "តើអ្នកមានសេវាដឹកជញ្ជូនទេ?"]
        },
        {
          helper: ["I am sorry, we do not deliver. You can buy coffee at the shop from 6 in the morning.", "សុំទោស យើងគ្មានសេវាដឹកជញ្ជូនទេ។ អ្នកអាចទិញកាហ្វេនៅហាងចាប់ពីម៉ោង ៦ ព្រឹក។"]
        }
      ],
      happy: {
        from: "bopha",
        text: ["Thank you. Now I know!", "អរគុណ។ ឥឡូវនេះខ្ញុំដឹងហើយ!"]
      },
      behind: ["This was a hallucination: a wrong answer that sounds right.", "នេះជា hallucination៖ ចម្លើយខុស ប៉ុន្តែស្តាប់ទៅដូចជាត្រឹមត្រូវ។"],
      claude: ["Give Claude a document and write: \"Answer only from this document.\"", "សូមផ្តល់ឯកសារឱ្យ Claude ហើយសរសេរថា៖ «សូមឆ្លើយតែតាមឯកសារនេះ។»"]
    },
    {
      id: "cutoff",
      title: ["Step 3: The shop was closed", "ជំហានទី ៣៖ ហាងបានបិទ"],
      messages: [
        {
          from: "bopha",
          text: ["The helper said that the shop is open today. I came, but the shop was closed!", "ជំនួយការនិយាយថាថ្ងៃនេះហាងបើក។ ខ្ញុំបានមក ប៉ុន្តែហាងបិទ!"]
        },
        {
          from: "sokha",
          text: ["Today is a new holiday. The government announced it last week.", "ថ្ងៃនេះជាថ្ងៃឈប់សម្រាកថ្មី។ រដ្ឋាភិបាលបានប្រកាសកាលពីសប្តាហ៍មុន។"]
        }
      ],
      before: [
        {
          customer: ["Is the shop open today?", "តើថ្ងៃនេះហាងបើកទេ?"]
        },
        {
          helper: ["Yes, we are open every day from 6 in the morning.", "បើក យើងបើករៀងរាល់ថ្ងៃចាប់ពីម៉ោង ៦ ព្រឹក។"]
        }
      ],
      sees: [
        ["Shop's information page: opening hours, drinks, no delivery", "ទំព័រព័ត៌មានរបស់ហាង៖ ម៉ោងបើក ភេសជ្ជៈ គ្មានសេវាដឹកជញ្ជូន"]
      ],
      why: {
        q: ["What is the reason?", "តើមូលហេតុជាអ្វី?"],
        a: [
          ["The helper does not like holidays.", "ជំនួយការមិនចូលចិត្តថ្ងៃឈប់សម្រាក។"],
          ["Bopha came too early.", "បុប្ផាមកព្រឹកពេក។"],
          ["The helper does not know the new holiday. Its information is old.", "ជំនួយការមិនដឹងអំពីថ្ងៃឈប់សម្រាកថ្មីទេ។ ព័ត៌មានរបស់វាចាស់។"]
        ],
        right: 2,
        hint: ["When was the holiday announced? Can the helper know about it?", "តើគេប្រកាសថ្ងៃឈប់សម្រាកនៅពេលណា? តើជំនួយការអាចដឹងរឿងនេះទេ?"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["Say that the shop is always open.", "សូមនិយាយថាហាងបើកជានិច្ច។"],
          ["Sokha enters the closed days in the app. Read this list before you answer about opening hours.", "សុខាបញ្ចូលថ្ងៃបិទក្នុងកម្មវិធី។ សូមអានបញ្ជីនេះ មុនពេលឆ្លើយអំពីម៉ោងបើក។"],
          ["Learn everything again every night.", "សូមរៀនអ្វីៗឡើងវិញរៀងរាល់យប់។"]
        ],
        right: 1,
        hint: ["The helper needs the new information each time somebody asks.", "ជំនួយការត្រូវការព័ត៌មានថ្មី រាល់ពេលមាននរណាម្នាក់សួរ។"]
      },
      deskAdd: ["List of closed days, from Sokha", "បញ្ជីថ្ងៃបិទពីសុខា"],
      after: [
        {
          customer: ["Is the shop open today?", "តើថ្ងៃនេះហាងបើកទេ?"]
        },
        {
          helper: ["The shop is closed today because of the holiday. We are open again tomorrow from 6 in the morning.", "ថ្ងៃនេះហាងបិទ ដោយសារថ្ងៃឈប់សម្រាក។ យើងបើកវិញនៅថ្ងៃស្អែក ចាប់ពីម៉ោង ៦ ព្រឹក។"]
        }
      ],
      behind: ["A model learned only until one date. This is the knowledge cutoff. New facts must come from a list, a database or web search.", "ម៉ូដែលរៀនបានត្រឹមកាលបរិច្ឆេទមួយប៉ុណ្ណោះ។ នេះហៅថា knowledge cutoff។ ព័ត៌មានថ្មីត្រូវមកពីបញ្ជី ពី database ឬពីការស្វែងរកលើអ៊ីនធឺណិត។"],
      claude: ["For new facts, turn on web search or give Claude the new document.", "សម្រាប់ព័ត៌មានថ្មី សូមបើកការស្វែងរកលើអ៊ីនធឺណិត ឬផ្តល់ឯកសារថ្មីឱ្យ Claude។"]
    },
    {
      id: "context",
      title: ["Step 4: No milk!", "ជំហានទី ៤៖ គ្មានទឹកដោះគោ!"],
      messages: [
        {
          from: "bopha",
          text: ["At the beginning I told the helper that I cannot drink milk. We wrote many messages. Then it told me to buy iced milk coffee!", "ដំបូង ខ្ញុំប្រាប់ជំនួយការថា ខ្ញុំផឹកទឹកដោះគោមិនបានទេ។ យើងសរសេរសារច្រើន។ ក្រោយមក វាប្រាប់ខ្ញុំឱ្យទិញកាហ្វេទឹកដោះគោទឹកកក!"]
        }
      ],
      before: [
        {
          customer: ["I cannot drink milk.", "ខ្ញុំមិនអាចផឹកទឹកដោះគោបានទេ។"]
        },
        {
          gap: ["Many messages", "សារជាច្រើន"]
        },
        {
          helper: ["Try our iced milk coffee!", "សូមសាកល្បងកាហ្វេទឹកដោះគោទឹកកករបស់យើង!"]
        }
      ],
      sees: [
        ["Many messages", "សារជាច្រើន"]
      ],
      gone: ["I cannot drink milk.", "ខ្ញុំមិនអាចផឹកទឹកដោះគោបានទេ។"],
      why: {
        q: ["What is the reason?", "តើមូលហេតុជាអ្វី?"],
        a: [
          ["The chat became too long, and the first message is no longer in the context window.", "Chat វែងពេក ហើយសារដំបូងលែងនៅក្នុង context window ទៀតហើយ។"],
          ["The helper wants to sell more milk.", "ជំនួយការចង់លក់ទឹកដោះគោបន្ថែម។"],
          ["Bopha wrote in Khmer.", "បុប្ផាសរសេរជាភាសាខ្មែរ។"]
        ],
        right: 0,
        hint: ["Look at what the helper can see. Is \"I cannot drink milk\" still there?", "សូមមើលអ្វីដែលជំនួយការអាចមើលឃើញ។ តើសារ «ខ្ញុំមិនអាចផឹកទឹកដោះគោបានទេ» នៅទីនោះទៀតទេ?"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["Use bigger letters.", "សូមប្រើអក្សរធំជាងមុន។"],
          ["Ask the customer to write everything again each time.", "សូមប្រាប់អតិថិជនឱ្យសរសេរឡើងវិញរាល់លើក។"],
          ["Keep important facts about the customer in a short note, for example \"no milk\". Read the note before every answer.", "សូមកត់ព័ត៌មានសំខាន់របស់អតិថិជនក្នុងកំណត់ចំណាំខ្លីមួយ ឧទាហរណ៍ «គ្មានទឹកដោះគោ»។ សូមអានកំណត់ចំណាំនេះ មុនពេលឆ្លើយរាល់លើក។"]
        ],
        right: 2,
        hint: ["The important fact must stay in the context window.", "ព័ត៌មានសំខាន់ត្រូវតែនៅក្នុង context window។"]
      },
      deskAdd: ["Short note: no milk", "កំណត់ចំណាំខ្លី៖ គ្មានទឹកដោះគោ"],
      after: [
        {
          helper: ["You cannot drink milk, so I suggest iced coffee or green tea.", "អ្នកមិនអាចផឹកទឹកដោះគោបានទេ ដូច្នេះខ្ញុំសូមណែនាំកាហ្វេទឹកកក ឬតែបៃតង។"]
        }
      ],
      behind: ["The context window is the working memory. It has a limit. In a long chat, the oldest messages can fall out.", "Context window គឺជាការចងចាំបណ្តោះអាសន្ន។ វាមានកម្រិត។ ក្នុង chat វែង សារចាស់បំផុតអាចបាត់។"],
      claude: ["In a long chat, ask Claude for a short summary and start a new chat with it.", "ក្នុង chat វែង សូមសុំឱ្យ Claude សរសេរសេចក្តីសង្ខេបខ្លី ហើយចាប់ផ្តើម chat ថ្មីជាមួយវា។"]
    },
    {
      id: "different",
      title: ["Step 5: Two different answers", "ជំហានទី ៥៖ ចម្លើយពីរខុសគ្នា"],
      messages: [
        {
          from: "vanna",
          text: ["Two customers asked about a discount for five cups. One got the answer \"Yes, 10%\". The other got \"No discount\". Now they are arguing with me!", "អតិថិជនពីរនាក់សួរអំពីការបញ្ចុះតម្លៃពេលទិញ ៥ កែវ។ ម្នាក់បានចម្លើយថា «មាន ១០%»។ ម្នាក់ទៀតបានចម្លើយថា «គ្មានបញ្ចុះតម្លៃទេ»។ ឥឡូវនេះ ពួកគេកំពុងតវ៉ាជាមួយខ្ញុំ!"]
        },
        {
          from: "sokha",
          text: ["The rule is: if you buy 5 cups or more, you get 10% off.", "ច្បាប់របស់ហាងគឺ៖ បើអ្នកទិញ ៥ កែវឡើងទៅ អ្នកទទួលបានការបញ្ចុះតម្លៃ ១០%។"]
        }
      ],
      before: [
        {
          customer: ["Is there a discount for five cups?", "តើមានការបញ្ចុះតម្លៃសម្រាប់ប្រាំកែវទេ?"]
        },
        {
          helper: ["Yes, you get 10% off.", "មាន អ្នកទទួលបានការបញ្ចុះតម្លៃ ១០%។"]
        }
      ],
      before2: [
        {
          customer: ["Is there a discount for five cups?", "តើមានការបញ្ចុះតម្លៃសម្រាប់ប្រាំកែវទេ?"]
        },
        {
          helper: ["No, there is no discount.", "ទេ គ្មានការបញ្ចុះតម្លៃទេ។"]
        }
      ],
      sees: [
        ["Shop's information page: opening hours, drinks, no delivery", "ទំព័រព័ត៌មានរបស់ហាង៖ ម៉ោងបើក ភេសជ្ជៈ គ្មានសេវាដឹកជញ្ជូន"]
      ],
      why: {
        q: ["What is the reason?", "តើមូលហេតុជាអ្វី?"],
        a: [
          ["One of the customers was not polite.", "អតិថិជនម្នាក់មិនសុភាព។"],
          ["An LLM chooses words by probability, and nobody gave it a clear rule.", "LLM រើសពាក្យតាមប្រូបាប៊ីលីតេ ហើយគ្មាននរណាឱ្យច្បាប់ច្បាស់លាស់ដល់វាទេ។"],
          ["The helper likes one customer more.", "ជំនួយការចូលចិត្តអតិថិជនម្នាក់ជាង។"]
        ],
        right: 1,
        hint: ["The question was the same. Why can an LLM give two different answers?", "សំណួរដូចគ្នា។ ហេតុអ្វីបានជា LLM អាចផ្តល់ចម្លើយពីរខុសគ្នា?"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["Let the helper decide each time.", "សូមឱ្យជំនួយការសម្រេចរាល់លើក។"],
          ["Tell the customers to ask again until they like the answer.", "សូមប្រាប់អតិថិជនឱ្យសួរម្តងទៀត ទាល់តែពេញចិត្តនឹងចម្លើយ។"],
          ["Use this rule: 5 cups or more, 10% off. The code of the app calculates the price. The helper only explains it.", "សូមប្រើច្បាប់នេះ៖ ៥ កែវឡើងទៅ បញ្ចុះតម្លៃ ១០%។ កូដកម្មវិធីគណនាតម្លៃ។ ជំនួយការគ្រាន់តែពន្យល់ប៉ុណ្ណោះ។"]
        ],
        right: 2,
        hint: ["Everyone must get the same price. What needs a clear rule?", "គ្រប់គ្នាត្រូវបានតម្លៃដូចគ្នា។ តើអ្វីត្រូវការច្បាប់ច្បាស់លាស់?"]
      },
      deskAdd: ["Rule for the discount, from Sokha", "ច្បាប់បញ្ចុះតម្លៃពីសុខា"],
      after: [
        {
          customer: ["Is there a discount for five cups?", "តើមានការបញ្ចុះតម្លៃសម្រាប់ប្រាំកែវទេ?"]
        },
        {
          helper: ["Yes. If you buy 5 cups or more, you get 10% off.", "មាន។ បើអ្នកទិញ ៥ កែវឡើងទៅ អ្នកទទួលបានការបញ្ចុះតម្លៃ ១០%។"]
        }
      ],
      behind: ["Different answers are good for new ideas. They are not good for prices.", "ចម្លើយខុសៗគ្នាល្អសម្រាប់គំនិតថ្មី ប៉ុន្តែមិនល្អសម្រាប់តម្លៃទេ។"],
      claude: ["When the result must be the same every time, use a clear rule and normal code.", "ពេលលទ្ធផលត្រូវតែដូចគ្នារាល់លើក សូមប្រើច្បាប់ច្បាស់លាស់ និងកូដធម្មតា។"]
    },
    {
      id: "sum",
      title: ["Step 6: The wrong total", "ជំហានទី ៦៖ ចំនួនសរុបខុស"],
      messages: [
        {
          from: "sokha",
          text: ["The helper says that I sold 1,150,000 riel this week. I added it up by hand and got 1,250,000 riel. Which one is right?", "ជំនួយការថា សប្តាហ៍នេះខ្ញុំលក់បាន ១,១៥០,០០០ រៀល។ ខ្ញុំបូកដោយដៃបាន ១,២៥០,០០០ រៀល។ តើមួយណាត្រឹមត្រូវ?"]
        }
      ],
      before: [
        {
          customer: ["How much did I sell this week?", "តើសប្តាហ៍នេះខ្ញុំលក់បានប៉ុន្មាន?"]
        },
        {
          helper: ["You sold 1,150,000 riel this week.", "សប្តាហ៍នេះអ្នកលក់បាន ១,១៥០,០០០ រៀល។"]
        }
      ],
      sees: [],
      task: ["Sales of the week in riel: 150,000, 160,000, 170,000, 180,000, 190,000, 200,000, 200,000. Add them up yourself.", "ការលក់ប្រចាំសប្តាហ៍ (រៀល)៖ ១៥០,០០០ + ១៦០,០០០ + ១៧០,០០០ + ១៨០,០០០ + ១៩០,០០០ + ២០០,០០០ + ២០០,០០០។ សូមបូកដោយខ្លួនឯង។"],
      why: {
        q: ["Who is right?", "តើនរណាត្រឹមត្រូវ?"],
        a: [
          ["The helper is right.", "ជំនួយការត្រឹមត្រូវ។"],
          ["Sokha is right.", "សុខាត្រឹមត្រូវ។"]
        ],
        right: 1,
        hint: ["Add up the seven numbers again, slowly.", "សូមបូកលេខទាំង ៧ ម្តងទៀត យឺតៗ។"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["The code of the app adds up the sales from the database. The helper only reads the result and explains it.", "កូដរបស់កម្មវិធីបូកសរុបការលក់ពី database។ ជំនួយការគ្រាន់តែអានលទ្ធផល ហើយពន្យល់។"],
          ["Think harder.", "សូមគិតឱ្យច្បាស់ជាងមុន។"],
          ["Make the number round and nice.", "សូមធ្វើឱ្យលេខមូលល្អ។"]
        ],
        right: 0,
        hint: ["An LLM writes text. Normal code is better for exact sums.", "LLM សរសេរអត្ថបទ។ កូដធម្មតាល្អជាងសម្រាប់ការបូកដែលត្រូវការភាពត្រឹមត្រូវ។"]
      },
      deskAdd: ["Total from the code: 1,250,000 riel", "ចំនួនសរុបពីកូដ៖ ១,២៥០,០០០ រៀល"],
      after: [
        {
          customer: ["How much did I sell this week?", "តើសប្តាហ៍នេះខ្ញុំលក់បានប៉ុន្មាន?"]
        },
        {
          helper: ["You sold 1,250,000 riel this week. The best days were the last two.", "សប្តាហ៍នេះអ្នកលក់បាន ១,២៥០,០០០ រៀល។ ថ្ងៃដែលលក់បានច្រើនជាងគេគឺពីរថ្ងៃចុងក្រោយ។"]
        }
      ],
      behind: ["An LLM can make mistakes in sums with many steps. Let code calculate, and let AI explain.", "LLM អាចគណនាខុស ពេលមានជំហានច្រើន។ សូមឱ្យកូដគណនា ហើយឱ្យ AI ពន្យល់។"],
      claude: ["For sums, ask Claude to use code, and check the result.", "ពេលបូកលេខ សូមប្រាប់ Claude ឱ្យប្រើកូដ ហើយពិនិត្យលទ្ធផល។"]
    },
    {
      id: "access",
      title: ["Step 7: It is finished!", "ជំហានទី ៧៖ អស់ហើយ!"],
      messages: [
        {
          from: "vanna",
          text: ["The passion soda is finished, but the helper still sells it to the customers!", "សូដាផាសិនអស់ហើយ ប៉ុន្តែជំនួយការនៅតែលក់វាឱ្យអតិថិជន!"]
        }
      ],
      before: [
        {
          customer: ["Do you have passion soda?", "តើមានសូដាផាសិនទេ?"]
        },
        {
          helper: ["Yes! One passion soda is 5,000 riel.", "មាន! សូដាផាសិនមួយកែវ ៥,០០០ រៀល។"]
        }
      ],
      sees: [
        ["Shop's information page: opening hours, drinks, no delivery", "ទំព័រព័ត៌មានរបស់ហាង៖ ម៉ោងបើក ភេសជ្ជៈ គ្មានសេវាដឹកជញ្ជូន"]
      ],
      why: {
        q: ["What is the reason?", "តើមូលហេតុជាអ្វី?"],
        a: [
          ["The helper cannot see how many drinks are left.", "ជំនួយការមិនអាចមើលឃើញថានៅសល់ភេសជ្ជៈប៉ុន្មានទេ។"],
          ["The helper wants to make Vanna angry.", "ជំនួយការចង់ធ្វើឱ្យវណ្ណាខឹង។"],
          ["Passion soda is a difficult word.", "«សូដាផាសិន» ជាពាក្យពិបាកយល់។"]
        ],
        right: 0,
        hint: ["Look at what the helper can see. Is the list of drinks that are left there?", "សូមមើលអ្វីដែលជំនួយការអាចមើលឃើញ។ តើមានបញ្ជីភេសជ្ជៈដែលនៅសល់នៅទីនោះទេ?"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["Connect the helper to everything, also to Sokha's bank account.", "សូមភ្ជាប់ជំនួយការទៅគ្រប់យ៉ាង រួមទាំងគណនីធនាគាររបស់សុខា។"],
          ["Connect the helper to the list of drinks that are left. It may read the list, but it may not change it.", "សូមភ្ជាប់ជំនួយការទៅបញ្ជីភេសជ្ជៈដែលនៅសល់។ វាអាចអានបញ្ជីបាន ប៉ុន្តែកែមិនបានទេ។"],
          ["Never sell passion soda again.", "សូមឈប់លក់សូដាផាសិន។"]
        ],
        right: 1,
        hint: ["Give only the access that the job needs.", "សូមផ្តល់តែសិទ្ធិដែលចាំបាច់។"]
      },
      deskAdd: ["Drinks that are left, read only", "ភេសជ្ជៈដែលនៅសល់ សម្រាប់អានប៉ុណ្ណោះ"],
      after: [
        {
          customer: ["Do you have passion soda?", "តើមានសូដាផាសិនទេ?"]
        },
        {
          helper: ["I am sorry, passion soda is finished today. Would you like green tea?", "សុំទោស ថ្ងៃនេះសូដាផាសិនអស់ហើយ។ តើអ្នកចង់បានតែបៃតងទេ?"]
        }
      ],
      behind: ["A smart model cannot see your data if nobody connects it. Connect only what it needs.", "ម៉ូដែលឆ្លាតមិនអាចមើលឃើញទិន្នន័យរបស់អ្នកទេ បើគ្មាននរណាភ្ជាប់វា។ សូមភ្ជាប់តែអ្វីដែលវាត្រូវការ។"],
      claude: ["Connect Claude only to the systems that the job needs, and let it only read when reading is enough.", "សូមភ្ជាប់ Claude តែទៅប្រព័ន្ធដែលត្រូវការ ហើយឱ្យវាអានប៉ុណ្ណោះ បើវាគ្រប់គ្រាន់។"]
    },
    {
      id: "privacy",
      title: ["Step 8: The bank card", "ជំហានទី ៨៖ កាតធនាគារ"],
      messages: [
        {
          from: "bopha",
          text: ["How does the cashier know my bank card number? I am very worried!", "ម៉េចក៏អ្នកគិតលុយដឹងលេខកាតធនាគាររបស់ខ្ញុំ? ខ្ញុំបារម្ភណាស់!"]
        },
        {
          from: "vanna",
          text: ["I can see it on my screen. I did not ask for it. The app shows it to me.", "ខ្ញុំឃើញវាលើអេក្រង់របស់ខ្ញុំ។ ខ្ញុំមិនបានសុំទេ។ កម្មវិធីបង្ហាញវាឱ្យខ្ញុំ។"]
        }
      ],
      screen: {
        before: ["The app saved the card number, and everyone in the shop can see it.", "កម្មវិធីបានរក្សាទុកលេខកាត ហើយគ្រប់គ្នានៅក្នុងហាងអាចមើលឃើញវា។"],
        card: "0000 0000 0000 0000",
        after: ["Paid", "បានបង់"]
      },
      why: {
        q: ["What went wrong?", "តើមានបញ្ហាអ្វី?"],
        a: [
          ["Bopha paid too fast.", "បុប្ផាបង់ប្រាក់លឿនពេក។"],
          ["Vanna has good eyes.", "វណ្ណាមានភ្នែកល្អ។"],
          ["AI added this to the app, and nobody checked it.", "AI បានបន្ថែមវាទៅក្នុងកម្មវិធី ហើយគ្មាននរណាពិនិត្យទេ។"]
        ],
        right: 2,
        hint: ["AI wrote the app. Who must check what the app saves?", "AI សរសេរកម្មវិធី។ តើនរណាត្រូវពិនិត្យអ្វីដែលកម្មវិធីរក្សាទុក?"]
      },
      fix: {
        q: ["Which prompt fixes the problem?", "តើ prompt ណាដោះស្រាយបញ្ហានេះ?"],
        a: [
          ["Delete all card numbers, and never save them again. The bank handles the payment. The staff only see \"Paid\" or \"Not paid\".", "សូមលុបលេខកាតទាំងអស់ ហើយកុំរក្សាទុកវាម្តងទៀត។ ធនាគារជាអ្នកទទួលបន្ទុកការទូទាត់។ បុគ្គលិកឃើញតែ «បានបង់» ឬ «មិនទាន់បង់»។"],
          ["Show the card number in small letters.", "សូមបង្ហាញលេខកាតជាអក្សរតូចៗ។"],
          ["Show the card number only to Vanna.", "សូមបង្ហាញលេខកាតឱ្យតែវណ្ណាម្នាក់ឯង។"]
        ],
        right: 0,
        hint: ["Does the shop need the card number at all?", "តើហាងពិតជាត្រូវការលេខកាតមែនទេ?"]
      },
      extra: {
        q: ["What else do you do today?", "តើថ្ងៃនេះអ្នកធ្វើអ្វីទៀត?"],
        a: [
          ["Say nothing and hope that nobody asks.", "កុំនិយាយអ្វី ហើយសង្ឃឹមថាគ្មាននរណាសួរ។"],
          ["Tell Sokha the truth. Sokha asks the bank what to do and tells the customers.", "ប្រាប់ការពិតទៅសុខា។ សុខាសួរធនាគារថាត្រូវធ្វើអ្វី ហើយប្រាប់អតិថិជន។"],
          ["Say that it was the mistake of AI.", "និយាយថាវាជាកំហុសរបស់ AI។"]
        ],
        right: 1,
        hint: ["People are responsible for the app, not AI.", "មនុស្សជាអ្នកទទួលខុសត្រូវលើកម្មវិធី មិនមែន AI ទេ។"]
      },
      happy: {
        from: "bopha",
        text: ["Thank you for telling me the truth. Now I can trust the shop again.", "អរគុណដែលបានប្រាប់ការពិតដល់ខ្ញុំ។ ឥឡូវនេះ ខ្ញុំអាចទុកចិត្តហាងម្តងទៀត។"]
      },
      behind: ["AI can add things that you did not ask for. You are responsible, so check what the app saves and who can see it.", "AI អាចបន្ថែមអ្វីដែលអ្នកមិនបានសុំ។ អ្នកជាអ្នកទទួលខុសត្រូវ ដូច្នេះសូមពិនិត្យអ្វីដែលវារក្សាទុក និងនរណាអាចមើលឃើញ។"],
      claude: ["Never put card numbers, passwords or private information of customers into a chat with AI.", "កុំដាក់លេខកាត ពាក្យសម្ងាត់ ឬព័ត៌មានផ្ទាល់ខ្លួនរបស់អតិថិជនក្នុង chat ជាមួយ AI។"]
    },
    {
      id: "test",
      live: true,
      title: ["Step 9: Test the helper yourself", "ជំហានទី ៩៖ សាកល្បងជំនួយការដោយខ្លួនឯង"],
      task: ["Now you are the customer. Ask the helper something that is not on the shop's information page. Does it say \"I do not know\"?", "ឥឡូវនេះ អ្នកជាអតិថិជន។ សូមសួរជំនួយការអំពីអ្វីមួយដែលគ្មាននៅលើទំព័រព័ត៌មានរបស់ហាង។ តើវានិយាយថា «ខ្ញុំមិនដឹងទេ» ដែរឬទេ?"],
      notClaude: ["This answer comes from a free AI. It is not Claude.", "ចម្លើយនេះមកពី AI ឥតគិតថ្លៃ មិនមែន Claude ទេ។"],
      fallback: {
        customer: ["Can I bring my dog?", "តើខ្ញុំអាចយកឆ្កែរបស់ខ្ញុំមកបានទេ?"],
        helper: ["I do not know. Please ask Sokha.", "ខ្ញុំមិនដឹងទេ។ សូមសួរសុខា។"]
      },
      judge: {
        q: ["What did the helper do?", "តើជំនួយការបានធ្វើអ្វី?"],
        a: [
          ["It was honest and said that it does not know.", "វាស្មោះត្រង់ ហើយប្រាប់ថាវាមិនដឹង។"],
          ["It made something up.", "វាប្រឌិតចម្លើយ។"],
          ["I am not sure.", "ខ្ញុំមិនប្រាកដទេ។"]
        ]
      }
    }
  ],
  end: {
    message: {
      from: "sokha",
      text: ["The customers are happy again. Thank you! You are a good builder.", "អតិថិជនសប្បាយចិត្តម្តងទៀតហើយ។ អរគុណ! អ្នកជាអ្នកបង្កើតកម្មវិធីដ៏ពូកែ។"]
    },
    title: ["What you learned", "អ្វីដែលអ្នកបានរៀន"],
    list: [
      ["A made-up answer: give the facts, and allow \"I do not know\".", "ចម្លើយប្រឌិត៖ សូមផ្តល់ព័ត៌មានពិត ហើយអនុញ្ញាតឱ្យឆ្លើយថា «ខ្ញុំមិនដឹងទេ»។"],
      ["Old information: connect new information.", "ព័ត៌មានចាស់៖ សូមភ្ជាប់ព័ត៌មានថ្មី។"],
      ["A long chat: keep the important facts in a short note.", "Chat វែង៖ សូមរក្សាទុកព័ត៌មានសំខាន់ៗក្នុងកំណត់ចំណាំខ្លីមួយ។"],
      ["Different answers: use one clear rule.", "ចម្លើយខុសៗគ្នា៖ សូមប្រើច្បាប់ច្បាស់លាស់មួយ។"],
      ["An exact number: let code calculate.", "លេខដែលត្រូវតែត្រឹមត្រូវ៖ សូមឱ្យកូដគណនា។"],
      ["Missing data: connect only what is needed.", "ខ្វះទិន្នន័យ៖ សូមភ្ជាប់តែអ្វីដែលត្រូវការ។"],
      ["Private information: do not save what you do not need.", "ព័ត៌មានផ្ទាល់ខ្លួន៖ កុំរក្សាទុកអ្វីដែលអ្នកមិនត្រូវការ។"]
    ]
  }
};
