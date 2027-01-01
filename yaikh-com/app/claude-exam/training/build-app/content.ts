/* Practice 4, "Build the night car wash app" (lesson 291901, the Description-Discernment loop). What the student leaves out of the prompt is what AI
 * gets wrong; one more mistake (`surprise`) comes even after a perfect prompt. Texts: session "Claude Certification class", Khmer checked with
 * Gemini. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";
import type { PersonId } from "../people-words";

type Message = { from: PersonId; text: Pair };
export type Kind = "product" | "process" | "performance";
/** `flaw` says what is wrong in the app without this detail; the student sees these words only after finding it. */
export type Detail = { id: string; kind: Kind | "surprise"; card: Pair | null; flaw: Pair; complaint: Message; feedback: Pair };
export type Task = { id: string; title: Pair; message: Message; start: Pair; details: Detail[]; surprise: Detail };
type Practice = {
  title: Pair; about: Pair; prepared: Pair;
  loop: { title: Pair; steps: Pair[] };
  towers: Record<"messages" | "chat" | "app" | "notes", Pair>;
  plan: Record<"title" | "text" | "none", Pair>;
  labels: Record<"make" | "own" | "send" | "ready" | "changed" | "try" | "found" | "feedback" | "accept" | "round" | "back" | "next", Pair> & { kinds: Record<Kind, Pair> };
  vague: { text: Pair; reply: Pair }[];
  already: Pair; vagueYai: Pair;
  tasks: Task[];
  happy: { task: string; from: PersonId; text: Pair }[];
  yai: Record<"tooEarly" | "noFlawSeen" | "surprise", Pair>;
  log: Record<"title" | "rounds" | "byMe" | "byCustomer", Pair>;
  own: { title: Pair; task: Pair; fields: Pair[]; private: Pair };
  reflect: { title: Pair; list: Pair[] };
  end: { message: Message; list: Pair[] };
};

export const BUILD: Practice = {
  title: ["Practice 4: Build the night car wash app", "លំហាត់អនុវត្តទី ៤៖ បង្កើតកម្មវិធីលាងរថយន្តពេលយប់"],
  about: ["You have a plan. Now you build the app with AI: explain, check, explain better and check again.", "អ្នកមានផែនការហើយ។ ឥឡូវនេះ អ្នកបង្កើតកម្មវិធីជាមួយ AI៖ ពន្យល់ ពិនិត្យ ពន្យល់ឱ្យច្បាស់ជាងមុន ហើយពិនិត្យម្តងទៀត។"],
  prepared: ["The answers of AI in this practice are prepared.", "ចម្លើយរបស់ AI ក្នុងលំហាត់នេះត្រូវបានរៀបចំទុកជាមុន។"],
  loop: {
    title: ["The loop", "វដ្តការងារ"],
    steps: [
      ["Explain", "ពន្យល់"],
      ["Check", "ពិនិត្យ"],
      ["Give feedback", "ផ្តល់ feedback"],
      ["Decide", "សម្រេចចិត្ត"],
    ],
  },
  towers: {
    messages: ["Messages", "សារ"],
    chat: ["Chat with AI to build your app", "ជជែកជាមួយ AI ដើម្បីបង្កើតកម្មវិធីរបស់អ្នក"],
    app: ["Your app", "កម្មវិធីរបស់អ្នក"],
    notes: ["My checks", "ការពិនិត្យរបស់ខ្ញុំ"],
  },
  plan: {
    title: ["Look at your plan first", "សូមមើលផែនការរបស់អ្នកជាមុនសិន"],
    text: ["This is your plan from practice 3. You can change it now.", "នេះជាផែនការរបស់អ្នកពីលំហាត់អនុវត្តទី ៣។ អ្នកអាចកែផែនការនេះឥឡូវនេះ។"],
    none: ["You have no saved plan on this device. You can start with Rithy's plan.", "អ្នកមិនមានផែនការដែលបានរក្សាទុកនៅលើឧបករណ៍នេះទេ។ អ្នកអាចចាប់ផ្តើមជាមួយផែនការរបស់រិទ្ធី។"],
  },
  labels: {
    make: ["Put your prompt together. What do you want to tell AI?", "សូមរៀបចំ prompt របស់អ្នក។ តើអ្នកចង់ប្រាប់អ្វីដល់ AI?"],
    kinds: {
      product: ["What to build", "ត្រូវបង្កើតអ្វី"],
      process: ["How to work", "ធ្វើការដោយរបៀបណា"],
      performance: ["How to behave", "ធ្វើការជាមួយអ្នកបែបណា"],
    },
    own: ["Add your own sentence", "បន្ថែមប្រយោគផ្ទាល់ខ្លួនរបស់អ្នក"],
    send: ["Send", "ផ្ញើ"],
    ready: ["AI: The page is ready. Please try it.", "AI៖ ទំព័ររួចរាល់ហើយ។ សូមសាកល្បង។"],
    changed: ["AI: I changed it. Please check again.", "AI៖ ខ្ញុំបានកែរួចហើយ។ សូមពិនិត្យម្តងទៀត។"],
    try: ["Try the app like a car owner. What do you see?", "សូមសាកប្រើកម្មវិធី ក្នុងនាមជាម្ចាស់រថយន្ត។ តើអ្នកឃើញអ្វី?"],
    found: ["I found something", "ខ្ញុំរកឃើញអ្វីមួយ"],
    feedback: ["What do you tell AI now?", "ឥឡូវនេះ តើអ្នកប្រាប់អ្វីដល់ AI?"],
    accept: ["I am happy with this page", "ខ្ញុំពេញចិត្តនឹងទំព័រនេះ"],
    round: ["Round", "ជុំទី"],
    back: ["Go back to the chat", "ត្រឡប់ទៅ chat វិញ"],
    next: ["Next page of the app", "ទំព័របន្ទាប់របស់កម្មវិធី"],
  },
  vague: [
    {
      text: ["Make it better.", "សូមកែឱ្យកាន់តែប្រសើរ។"],
      reply: ["AI: I changed the color. The rest is the same.", "AI៖ ខ្ញុំបានប្តូរពណ៌។ ផ្នែកផ្សេងទៀតនៅដដែល។"],
    },
    {
      text: ["Do it again.", "សូមធ្វើម្តងទៀត។"],
      reply: ["AI: Here is the page again. Nothing is different.", "AI៖ នេះជាទំព័រម្តងទៀត។ គ្មានអ្វីប្រែប្រួលទេ។"],
    },
  ],
  already: ["AI: This is already right on the page.", "AI៖ ចំណុចនេះត្រឹមត្រូវនៅលើទំព័ររួចហើយ។"],
  vagueYai: ["Did AI know what was wrong?", "តើ AI ដឹងថាកំហុសនៅត្រង់ណាទេ?"],
  tasks: [
    {
      id: "booking",
      title: ["Page 1: Bookings", "ទំព័រទី ១៖ ការកក់"],
      message: {
        from: "rithy",
        text: ["Let's start with the booking page. The car owners come home at 8 in the evening, and we work until 5 in the morning.", "យើងចាប់ផ្តើមពីទំព័រកក់។ ម្ចាស់រថយន្តមកដល់ផ្ទះម៉ោង ៨ យប់ ហើយយើងធ្វើការរហូតដល់ម៉ោង ៥ ព្រឹក។"],
      },
      start: ["Make a booking page for Rithy's night car wash.", "សូមបង្កើតទំព័រកក់សម្រាប់សេវាលាងរថយន្តពេលយប់របស់រិទ្ធី។"],
      details: [
        {
          id: "phone",
          kind: "product",
          card: ["It is for the phone, with big buttons.", "វាសម្រាប់ទូរសព្ទ ហើយមានប៊ូតុងធំៗ។"],
          flaw: ["The page is made for a computer. On the phone, the letters are too small.", "ទំព័រនេះរចនាសម្រាប់កុំព្យូទ័រ។ នៅលើទូរសព្ទ អក្សរតូចពេក។"],
          complaint: {
            from: "malis",
            text: ["I cannot read the page on my phone.", "ខ្ញុំអានទំព័រនេះនៅលើទូរសព្ទរបស់ខ្ញុំមិនបានទេ។"],
          },
          feedback: ["The letters are too small on the phone. Make the page for the phone, with big buttons.", "អក្សរតូចពេកនៅលើទូរសព្ទ។ សូមរចនាទំព័រនេះសម្រាប់ទូរសព្ទ ដោយមានប៊ូតុងធំៗ។"],
        },
        {
          id: "languages",
          kind: "product",
          card: ["Write it in Khmer and English.", "សូមសរសេរវាជាភាសាខ្មែរ និងអង់គ្លេស។"],
          flaw: ["The page is only in English.", "ទំព័រនេះមានតែភាសាអង់គ្លេសប៉ុណ្ណោះ។"],
          complaint: {
            from: "malis",
            text: ["My mother wants to book, but she reads only Khmer.", "ម្តាយរបស់ខ្ញុំចង់កក់ ប៉ុន្តែគាត់អានបានតែភាសាខ្មែរ។"],
          },
          feedback: ["The page is only in English. Add Khmer.", "ទំព័រនេះមានតែភាសាអង់គ្លេស។ សូមបន្ថែមភាសាខ្មែរ។"],
        },
        {
          id: "once",
          kind: "product",
          card: ["One time can be booked only once.", "ម៉ោងនីមួយៗអាចកក់បានតែម្តងប៉ុណ្ណោះ។"],
          flaw: ["The same time can be booked twice.", "ម៉ោងដដែលអាចកក់បានពីរដង។"],
          complaint: {
            from: "vanna",
            text: ["Two owners have booked 11 o'clock. What do I do now?", "ម្ចាស់រថយន្តពីរនាក់បានកក់ម៉ោង ១១ យប់។ តើខ្ញុំធ្វើអ្វីឥឡូវនេះ?"],
          },
          feedback: ["I booked 11 o'clock two times. A time that is taken must be closed.", "ខ្ញុំបានកក់ម៉ោង ១១ យប់ ពីរដង។ ម៉ោងដែលមានអ្នកកក់ហើយ ត្រូវតែបិទ។"],
        },
        {
          id: "plan",
          kind: "process",
          card: ["First show me a plan and wait for my OK.", "ដំបូង សូមបង្ហាញផែនការដល់ខ្ញុំ ហើយរង់ចាំការយល់ព្រមពីខ្ញុំ។"],
          flaw: ["AI also made a page for hotel rooms. Nobody asked for it.", "AI ក៏បានបង្កើតទំព័រសម្រាប់បន្ទប់សណ្ឋាគារដែរ។ គ្មាននរណាបានប្រាប់ឱ្យធ្វើទេ។"],
          complaint: {
            from: "rithy",
            text: ["Why can people book a hotel room in my app?", "ហេតុអ្វីបានជាមនុស្សអាចកក់បន្ទប់សណ្ឋាគារក្នុងកម្មវិធីរបស់ខ្ញុំ?"],
          },
          feedback: ["Take out the page for hotel rooms. Next time, show me a plan first.", "សូមលុបទំព័របន្ទប់សណ្ឋាគារចេញ។ លើកក្រោយ សូមបង្ហាញផែនការដល់ខ្ញុំជាមុនសិន។"],
        },
        {
          id: "ask",
          kind: "performance",
          card: ["Ask me when something is not clear.", "សូមសួរខ្ញុំ ពេលមានអ្វីមិនច្បាស់។"],
          flaw: ["The times are from 8 in the morning to 5 in the afternoon. AI guessed them.", "ម៉ោងគឺពីម៉ោង ៨ ព្រឹក ដល់ម៉ោង ៥ ល្ងាច។ AI បានស្មានដោយខ្លួនឯង។"],
          complaint: {
            from: "piseth",
            text: ["Somebody booked 10 o'clock in the morning. But we work at night!", "មាននរណាម្នាក់បានកក់ម៉ោង ១០ ព្រឹក។ ប៉ុន្តែយើងធ្វើការនៅពេលយប់!"],
          },
          feedback: ["The times are wrong. We work from 8 in the evening to 5 in the morning. Ask me if you do not know something.", "ម៉ោងទាំងនេះខុស។ យើងធ្វើការពីម៉ោង ៨ យប់ ដល់ម៉ោង ៥ ព្រឹក។ បើអ្នកមិនដឹងអ្វីមួយ សូមសួរខ្ញុំ។"],
        },
      ],
      surprise: {
        id: "missingTime",
        kind: "surprise",
        card: null,
        flaw: ["12 o'clock at night is missing in the list.", "គ្មានម៉ោង ១២ យប់ក្នុងបញ្ជីទេ។"],
        complaint: {
          from: "malis",
          text: ["I want to book 12 o'clock at night, but I cannot find it.", "ខ្ញុំចង់កក់ម៉ោង ១២ យប់ ប៉ុន្តែខ្ញុំរកវាមិនឃើញទេ។"],
        },
        feedback: ["12 o'clock at night is missing. Add it and check the whole list.", "គ្មានម៉ោង ១២ យប់ទេ។ សូមបន្ថែមម៉ោងនេះ ហើយពិនិត្យបញ្ជីទាំងមូល។"],
      },
    },
    {
      id: "keys",
      title: ["Page 2: Keys", "ទំព័រទី ២៖ សោ"],
      message: {
        from: "rithy",
        text: ["Now the keys. When an owner comes down at night, the key must be ready.", "ឥឡូវនេះ យើងនិយាយអំពីសោ។ ពេលម្ចាស់រថយន្តចុះមកនៅពេលយប់ សោត្រូវតែរួចរាល់។"],
      },
      start: ["Make a page for the car keys.", "សូមបង្កើតទំព័រសម្រាប់សោរថយន្ត។"],
      details: [
        {
          id: "keyInfo",
          kind: "product",
          card: ["Show the key number, the car and the time for each key.", "សូមបង្ហាញលេខសោ រថយន្ត និងម៉ោង សម្រាប់សោនីមួយៗ។"],
          flaw: ["The list shows only names. Nobody can see which key belongs to which car.", "បញ្ជីបង្ហាញតែឈ្មោះ។ គ្មាននរណាដឹងថាសោណាជារបស់រថយន្តណាទេ។"],
          complaint: {
            from: "sophal",
            text: ["Which key is for car 12? I have looked for ten minutes!", "តើសោណាសម្រាប់រថយន្ត ១២? ខ្ញុំបានរកអស់ ១០ នាទីហើយ!"],
          },
          feedback: ["The list shows only names. Add the key number, the car and the time.", "បញ្ជីបង្ហាញតែឈ្មោះ។ សូមបន្ថែមលេខសោ រថយន្ត និងម៉ោង។"],
        },
        {
          id: "button",
          kind: "product",
          card: ["The owner can press \"I am coming down\".", "ម្ចាស់រថយន្តអាចចុចប៊ូតុង «ខ្ញុំកំពុងចុះមក»។"],
          flaw: ["The owner cannot tell the shop that they are coming.", "ម្ចាស់រថយន្តមិនអាចប្រាប់ហាងថាពួកគេកំពុងចុះមកទេ។"],
          complaint: {
            from: "malis",
            text: ["I came down at 2 o'clock, and nobody knew about it. I waited for 20 minutes.", "ខ្ញុំបានចុះមកនៅម៉ោង ២ ហើយគ្មាននរណាដឹងទេ។ ខ្ញុំបានរង់ចាំ ២០ នាទី។"],
          },
          feedback: ["The owner needs a button: \"I am coming down\". Then the shop gets a message.", "ម្ចាស់រថយន្តត្រូវការប៊ូតុង៖ «ខ្ញុំកំពុងចុះមក»។ បន្ទាប់មក ហាងទទួលបានសារ។"],
        },
        {
          id: "testCase",
          kind: "process",
          card: ["Test it with a car that is not ready yet.", "សូមសាកល្បងវាជាមួយរថយន្តដែលមិនទាន់លាងរួច។"],
          flaw: ["The app says \"Your key is ready\", but Piseth is still cleaning the car.", "កម្មវិធីបង្ហាញសារថា «សោរបស់អ្នករួចរាល់ហើយ» ប៉ុន្តែពិសិដ្ឋកំពុងលាងសម្អាតរថយន្តនៅឡើយ។"],
          complaint: {
            from: "piseth",
            text: ["Malis is here for the key, but the car is still wet!", "ម៉ាលីសមកយកសោ ប៉ុន្តែរថយន្តនៅសើម!"],
          },
          feedback: ["The key is not ready while we clean the car. Show \"Cleaning\", and test this case.", "សោមិនទាន់រួចរាល់ទេ ពេលយើងកំពុងលាងសម្អាតរថយន្ត។ សូមបង្ហាញ «កំពុងលាងសម្អាត» ហើយសាកល្បងករណីនេះ។"],
        },
        {
          id: "risks",
          kind: "performance",
          card: ["Tell me honestly what can go wrong.", "សូមប្រាប់ខ្ញុំដោយស្មោះត្រង់ថាអាចមានបញ្ហាអ្វី។"],
          flaw: ["Every car owner can open the list of all keys.", "ម្ចាស់រថយន្តទាំងអស់អាចបើកមើលបញ្ជីសោទាំងអស់។"],
          complaint: {
            from: "malis",
            text: ["I can see where the keys of all my neighbors are. Is that safe?", "ខ្ញុំអាចមើលឃើញកន្លែងដាក់សោរបស់អ្នកជិតខាងទាំងអស់។ តើរបៀបនេះមានសុវត្ថិភាពដែរឬទេ?"],
          },
          feedback: ["Only the team may see the list of keys. An owner sees only their own key.", "មានតែក្រុមការងារប៉ុណ្ណោះដែលអាចមើលបញ្ជីសោ។ ម្ចាស់រថយន្តម្នាក់ៗមើលឃើញតែសោរបស់ខ្លួនប៉ុណ្ណោះ។"],
        },
      ],
      surprise: {
        id: "wrongKey",
        kind: "surprise",
        card: null,
        flaw: ["Key 7 is on the list two times, for two different cars.", "សោលេខ ៧ មានពីរដងក្នុងបញ្ជី សម្រាប់រថយន្តពីរផ្សេងគ្នា។"],
        complaint: {
          from: "sophal",
          text: ["Two cars have key number 7. I almost gave Malis the wrong key!", "រថយន្តពីរមានសោលេខ ៧។ ខ្ញុំស្ទើរតែប្រគល់សោខុសឱ្យម៉ាលីស!"],
        },
        feedback: ["Key 7 is there two times. Each key number may be used only once.", "សោលេខ ៧ មានពីរដង។ លេខសោនីមួយៗអាចប្រើបានតែម្តងប៉ុណ្ណោះ។"],
      },
    },
    {
      id: "photos",
      title: ["Page 3: Photos", "ទំព័រទី ៣៖ រូបថត"],
      message: {
        from: "rithy",
        text: ["The last page: photos. The owners want to see their car before and after the cleaning.", "ទំព័រចុងក្រោយ៖ រូបថត។ ម្ចាស់រថយន្តចង់ឃើញរថយន្តរបស់ខ្លួនមុន និងក្រោយពេលលាងសម្អាត។"],
      },
      start: ["Make a page for the photos of the cars.", "សូមបង្កើតទំព័រសម្រាប់រូបថតរថយន្ត។"],
      details: [
        {
          id: "beforeAfter",
          kind: "product",
          card: ["Show the photos before and after, with the time.", "សូមបង្ហាញរូបថតមុន និងក្រោយ រួមទាំងម៉ោងថត។"],
          flaw: ["There is only one photo, and it has no time.", "មានរូបថតតែមួយសន្លឹក ហើយគ្មានម៉ោង។"],
          complaint: {
            from: "malis",
            text: ["Was this scratch there before the cleaning? I cannot see it.", "តើស្នាមឆ្កូតនេះមានមុនពេលលាងសម្អាតទេ? ខ្ញុំមើលមិនឃើញទេ។"],
          },
          feedback: ["I need two photos, before and after, and the time of each one.", "ខ្ញុំត្រូវការរូបថតពីរ មុន និងក្រោយ ហើយមានម៉ោងសម្រាប់រូបថតនីមួយៗ។"],
        },
        {
          id: "private",
          kind: "product",
          card: ["Only the owner of the car and the team can see the photos.", "មានតែម្ចាស់រថយន្ត និងក្រុមការងារប៉ុណ្ណោះដែលអាចមើលរូបថត។"],
          flaw: ["Everybody can see the photos of all cars.", "មនុស្សទាំងអស់អាចមើលរូបថតរបស់រថយន្តទាំងអស់។"],
          complaint: {
            from: "malis",
            text: ["My neighbor saw the photo of my phone on the seat!", "អ្នកជិតខាងរបស់ខ្ញុំបានឃើញរូបថតដែលមានទូរសព្ទរបស់ខ្ញុំនៅលើកៅអី!"],
          },
          feedback: ["Everybody can see all photos. Show them only to the owner of the car and to the team.", "មនុស្សទាំងអស់អាចមើលរូបថតទាំងអស់។ សូមបង្ហាញតែដល់ម្ចាស់រថយន្ត និងក្រុមការងារ។"],
        },
        {
          id: "real",
          kind: "process",
          card: ["Use only the real photos from the team. Never make a picture.", "សូមប្រើតែរូបថតពិតពីក្រុមការងារ។ កុំបង្កើតរូបភាពឡើយ។"],
          flaw: ["The photo \"after\" is a picture made by AI. The car has another color.", "រូបថត «ក្រោយ» ជារូបភាពដែល AI បង្កើតឡើង។ រថយន្តមានពណ៌ផ្សេង។"],
          complaint: {
            from: "malis",
            text: ["This is not my car. My car is white!", "នេះមិនមែនជារថយន្តរបស់ខ្ញុំទេ។ រថយន្តរបស់ខ្ញុំពណ៌ស!"],
          },
          feedback: ["This is a made-up picture. Use only the photos that the team takes.", "នេះជារូបភាពមិនពិត។ សូមប្រើតែរូបថតដែលក្រុមការងារថត។"],
        },
        {
          id: "short",
          kind: "performance",
          card: ["Be short. Tell me everything that you changed.", "សូមសរសេរខ្លី។ សូមប្រាប់ខ្ញុំអំពីការកែប្រែទាំងអស់ដែលអ្នកបានធ្វើ។"],
          flaw: ["AI also changed the booking page, and wrote it only at the end of a very long text.", "AI ក៏បានកែទំព័រកក់ដែរ ហើយសរសេរចំណុចនេះតែនៅចុងអត្ថបទដ៏វែងមួយ។"],
          complaint: {
            from: "vanna",
            text: ["The button for bookings is gone! Who changed it?", "ប៊ូតុងសម្រាប់កក់បាត់ហើយ! តើនរណាបានកែវា?"],
          },
          feedback: ["Put the booking page back. Change only the photo page, and tell me in one short list what you changed.", "សូមធ្វើឱ្យទំព័រកក់ដូចដើមវិញ។ សូមកែតែទំព័ររូបថត ហើយប្រាប់ខ្ញុំជាបញ្ជីខ្លីថាអ្នកបានកែអ្វី។"],
        },
      ],
      surprise: {
        id: "swapped",
        kind: "surprise",
        card: null,
        flaw: ["The photos are in the wrong order: the clean car is under \"before\".", "រូបថតដាក់ខុសលំដាប់៖ រថយន្តស្អាតស្ថិតនៅក្រោមផ្នែក «មុន»។"],
        complaint: {
          from: "piseth",
          text: ["It looks like I made the car dirty!", "មើលទៅហាក់ដូចជាខ្ញុំធ្វើឱ្យរថយន្តប្រឡាក់!"],
        },
        feedback: ["Before and after are in the wrong order. Use the time of the photos.", "រូបថតមុន និងក្រោយដាក់ខុសលំដាប់។ សូមប្រើម៉ោងរបស់រូបថត។"],
      },
    },
  ],
  happy: [
    {
      task: "booking",
      from: "vanna",
      text: ["The bookings for tonight are right. Thank you!", "ការកក់សម្រាប់យប់នេះត្រឹមត្រូវហើយ។ អរគុណ!"],
    },
    {
      task: "keys",
      from: "sophal",
      text: ["I found the key in ten seconds!", "ខ្ញុំរកសោឃើញក្នុងរយៈពេល ១០ វិនាទី!"],
    },
    {
      task: "photos",
      from: "malis",
      text: ["My car looks great, and I can see every photo. Thank you!", "រថយន្តរបស់ខ្ញុំស្អាតណាស់ ហើយខ្ញុំអាចមើលរូបថតទាំងអស់របស់វា។ អរគុណ!"],
    },
  ],
  yai: {
    tooEarly: ["A customer found something. How can you find it before the customer?", "អតិថិជនម្នាក់បានរកឃើញអ្វីមួយ។ តើអ្នកអាចរកកំហុសឃើញមុនអតិថិជនដោយរបៀបណា?"],
    noFlawSeen: ["Use your checklist: the result, the steps and the behavior.", "សូមប្រើបញ្ជីពិនិត្យរបស់អ្នក៖ លទ្ធផល ជំហាន និងរបៀបដែល AI ធ្វើការជាមួយអ្នក។"],
    surprise: ["Your prompt was good, and AI still made a mistake. Why do you always check?", "Prompt របស់អ្នកល្អ ហើយ AI នៅតែធ្វើខុស។ ហេតុអ្វីបានជាអ្នកត្រូវពិនិត្យជានិច្ច?"],
  },
  log: {
    title: ["What I did", "អ្វីដែលខ្ញុំបានធ្វើ"],
    rounds: ["Rounds for this page", "ចំនួនជុំសម្រាប់ទំព័រនេះ"],
    byMe: ["I found it myself", "ខ្ញុំរកឃើញដោយខ្លួនឯង"],
    byCustomer: ["A customer found it", "អតិថិជនរកឃើញ"],
  },
  own: {
    title: ["Now your own project", "ឥឡូវនេះ គម្រោងផ្ទាល់ខ្លួនរបស់អ្នក"],
    task: ["Open your own plan from practice 3. Take one job, work on it in an AI chat and write down what happened.", "សូមបើកផែនការផ្ទាល់ខ្លួនរបស់អ្នកពីលំហាត់អនុវត្តទី ៣។ សូមយកការងារមួយ ធ្វើក្នុង AI chat ហើយកត់ត្រាអ្វីដែលបានកើតឡើង។"],
    fields: [
      ["What did I tell AI?", "តើខ្ញុំបានប្រាប់អ្វីដល់ AI?"],
      ["What was good, and what was not?", "តើអ្វីល្អ ហើយអ្វីមិនល្អ?"],
      ["What did I change in my prompt?", "តើខ្ញុំបានកែអ្វីក្នុង prompt របស់ខ្ញុំ?"],
      ["What did I add or decide myself?", "តើខ្ញុំបានបន្ថែម ឬសម្រេចអ្វីដោយខ្លួនឯង?"],
    ],
    private: ["Do not write private information in the chat.", "កុំសរសេរព័ត៌មានផ្ទាល់ខ្លួនក្នុង chat។"],
  },
  reflect: {
    title: ["Think about your work", "សូមគិតអំពីការងាររបស់អ្នក"],
    list: [
      ["Which prompts gave the best results?", "តើ prompt ណាផ្តល់លទ្ធផលល្អជាងគេ?"],
      ["What was more work: explaining or checking? Why?", "តើមួយណាត្រូវការការខិតខំច្រើនជាង៖ ការពន្យល់ ឬការពិនិត្យ? ហេតុអ្វី?"],
      ["What did you change in your plan?", "តើអ្នកបានកែអ្វីខ្លះក្នុងផែនការរបស់អ្នក?"],
    ],
  },
  end: {
    message: {
      from: "rithy",
      text: ["The app works, and the first ten cars are booked for tonight. Thank you!", "កម្មវិធីដំណើរការហើយ ហើយរថយន្ត ១០ គ្រឿងដំបូងត្រូវបានកក់សម្រាប់យប់នេះ។ អរគុណ!"],
    },
    list: [
      ["Good explaining makes the loop shorter.", "ការពន្យល់ល្អធ្វើឱ្យវដ្តការងារខ្លីជាងមុន។"],
      ["Checking is always needed, also after a good prompt.", "ការពិនិត្យត្រូវការជានិច្ច ទោះបី prompt ល្អក៏ដោយ។"],
      ["You decide when the work is good enough. You are responsible for it.", "អ្នកជាអ្នកសម្រេចថាការងារល្អគ្រប់គ្រាន់នៅពេលណា។ អ្នកទទួលខុសត្រូវចំពោះវា។"],
    ],
  },
};

/** `told` = what AI knows by now: the cards of the first prompt and the feedback. Gives what is wrong in the app now, the surprise last. */
export const flaws = (task: Task, told: string[]): Detail[] => [...task.details, task.surprise].filter((x) => !told.includes(x.id));
