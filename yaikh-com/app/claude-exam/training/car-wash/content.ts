/* Practice 3, "The night car wash", after the lessons about Delegation: Gamini's business idea (2026-12-31). The student makes the plan:
 * nothing is called right or wrong, there are no points and no model plan. The test night (night.ts) shows what the plan does.
 * Texts are [English, Khmer], written by the "Claude Certification class" session; all replies are prepared.
 * Not decided by Gamini: what Rithy promises when something is missing. So the texts promise nothing. */
import type { Pair } from "@/lib/exam-training";

export type Person = "malis" | "vanna" | "piseth" | "sophal" | "rithy";
/** `needsTool` = can only get a job when the student chose this tool in part 2. */
export type Who = Person | { id: "together" | "agent" | "code" | "nobody"; text: Pair; needsTool?: "ai" | "code" };
export type Place = "people" | "together" | "ai" | "agent" | "code";
export type Result = "good" | "slow" | "problem";
type Named = { id: string; text: Pair };
type Practice = {
  title: Pair; intro: Pair; about: Pair; prepared: Pair; towers: Record<"messages" | "plan" | "app" | "night", Pair>; people: Record<Person, { name: Pair; role: Pair }>;
  part1: { title: Pair; task: Pair; idea: Pair[]; known: Pair; own: Pair; ownReply: Pair; questions: { q: Pair; rithy: Pair }[]; goal: { task: Pair; yai: Pair }; order: { task: Pair; steps: Named[]; /** The night cannot start without these. */ mustHave: string[] } };
  part2: { title: Pair; task: Pair; tools: { id: string; name: Pair; good: Pair; difficult: Pair }[] };
  part3: { title: Pair; task: Pair; jobs: Named[]; who: Who[]; screens: { task: Pair; info: Named[] } };
  part4: { title: Pair; events: { id: string; event: Pair; yai: Pair; texts: Record<string, Pair> }[] } & Record<"start" | "worked" | "problem" | "change" | "again" | "allGood", Pair>;
  part5: { title: Pair; about: Pair; when: { q: Pair; a: Pair[] }; first: { q: Pair; a: Pair[] }; tooMuch: Pair; result: Pair; remember: Pair; upgrades: { id: string; job: Pair; message: Pair; results: Record<string, [Result, Pair]>; yai: Pair }[] };
  /** Part 6, the student's own small project; `places` = who can do a job there. */
  own: { title: Pair; task: Pair; ideas: Pair[]; fields: Record<"goal" | "success" | "jobs" | "who" | "why", Pair>; yai: Pair[]; reflect: { title: Pair; list: Pair[] }; save: Pair; saved: Pair; private: Pair; board: Pair; places: Record<Place, Pair> };
  end: { plan: Pair; title: Pair; list: Pair[] };
};

export const CAR_WASH: Practice = {
  intro: ["In this practice you plan a real project step by step. Save your plan. You will use it again in the next topics.", "ក្នុងលំហាត់អនុវត្តនេះ អ្នករៀបចំផែនការគម្រោងពិតមួយជាជំហានៗ។ សូមរក្សាទុកផែនការរបស់អ្នក។ អ្នកនឹងប្រើវាម្តងទៀតក្នុងប្រធានបទបន្ទាប់។"],
  title: ["Practice 3: The night car wash", "លំហាត់អនុវត្តទី ៣៖ សេវាលាងរថយន្តពេលយប់"],
  about: ["Rithy has an idea, and you make the plan. There is no right or wrong answer here. At the end, you test your plan for one night.", "រិទ្ធីមានគំនិតមួយ ហើយអ្នកជាអ្នករៀបចំផែនការ។ នៅទីនេះគ្មានចម្លើយត្រូវ ឬខុសទេ។ នៅចុងបញ្ចប់ អ្នកសាកល្បងផែនការរបស់អ្នករយៈពេលមួយយប់។"],
  prepared: ["The replies in this practice are prepared.", "ចម្លើយនៅក្នុងលំហាត់នេះត្រូវបានរៀបចំទុកជាមុន។"],
  towers: {
    messages: ["Messages", "សារ"],
    plan: ["Your plan", "ផែនការរបស់អ្នក"],
    app: ["Your app", "កម្មវិធីរបស់អ្នក"],
    night: ["Test night", "យប់សាកល្បង"]
  },
  part1: {
    title: ["Part 1: Understand the problem", "ផ្នែកទី ១៖ យល់ដឹងអំពីបញ្ហា"],
    task: ["Ask Rithy what you need to know. Then put the night in order.", "សូមសួររិទ្ធីអំពីអ្វីដែលអ្នកត្រូវដឹង។ បន្ទាប់មក សូមរៀបចំការងារពេលយប់តាមលំដាប់។"],
    idea: [
      ["I want to open a small shop in a car park for 500 to 600 cars. I will sell car wash products. Can you make an app for me?", "ខ្ញុំចង់បើកហាងតូចមួយនៅក្នុងចំណតសម្រាប់រថយន្ត ៥០០ ទៅ ៦០០ គ្រឿង។ ខ្ញុំនឹងលក់ផលិតផលលាងរថយន្ត។ តើអ្នកអាចបង្កើតកម្មវិធីឱ្យខ្ញុំបានទេ?"],
      ["The shop is very small. The real money comes from cleaning the cars at night, while the owners sleep.", "ហាងនេះតូចណាស់។ ប្រាក់ចំណូលសំខាន់បានមកពីការលាងសម្អាតរថយន្តនៅពេលយប់ ពេលម្ចាស់រថយន្តកំពុងគេង។"]
    ],
    known: ["What I know", "អ្វីដែលខ្ញុំដឹង"],
    own: ["Write your own question", "សរសេរសំណួររបស់អ្នក"],
    ownReply: ["I must think about that. Please write it in your notes.", "ខ្ញុំត្រូវគិតអំពីរឿងនេះសិន។ សូមកត់ទុកក្នុងកំណត់ចំណាំរបស់អ្នក។"],
    questions: [
      {
        q: ["What is your goal for the first month?", "តើគោលដៅរបស់អ្នកសម្រាប់ខែដំបូងគឺជាអ្វី?"],
        rithy: ["I want 100 car owners in the app.", "ខ្ញុំចង់បានម្ចាស់រថយន្ត ១០០ នាក់នៅក្នុងកម្មវិធី។"]
      },
      {
        q: ["Why does the team need the car key?", "ហេតុអ្វីបានជាក្រុមការងារត្រូវការសោរថយន្ត?"],
        rithy: ["If we clean without the key, the alarm can go off. So the owner gives us the key.", "បើយើងលាងសម្អាតដោយគ្មានសោ សំឡេងរោទិ៍អាចលាន់ឡើង។ ដូច្នេះម្ចាស់រថយន្តប្រគល់សោឱ្យយើង។"]
      },
      {
        q: ["Are you allowed to clean cars there?", "តើអ្នកត្រូវបានអនុញ្ញាតឱ្យលាងសម្អាតរថយន្តនៅទីនោះទេ?"],
        rithy: ["The managers of the housing project say yes, but we must be quiet and use little water.", "អ្នកគ្រប់គ្រងបុរីយល់ព្រម ប៉ុន្តែយើងត្រូវធ្វើស្ងាត់ៗ និងប្រើទឹកតិច។"]
      },
      {
        q: ["How can the owner follow the work?", "តើម្ចាស់រថយន្តអាចតាមដានការងារដោយរបៀបណា?"],
        rithy: ["By live video or photos in the app. We must not show the cars of other people.", "តាមវីដេអូផ្ទាល់ ឬរូបថតក្នុងកម្មវិធី។ យើងមិនត្រូវបង្ហាញរថយន្តរបស់អ្នកដទៃទេ។"]
      },
      {
        q: ["What happens if the owner needs the car at night?", "បើម្ចាស់រថយន្តត្រូវការរថយន្តនៅពេលយប់ តើត្រូវធ្វើដូចម្តេច?"],
        rithy: ["Then the key must be ready quickly. Somebody is always at the shop.", "ពេលនោះ សោត្រូវតែរៀបចំរួចរាល់ភ្លាមៗ។ មានមនុស្សនៅហាងជានិច្ច។"]
      },
      {
        q: ["What do you do if something is missing?", "បើបាត់របស់អ្វីមួយ តើអ្នកធ្វើអ្វី?"],
        rithy: ["I look at the photos and talk to the owner. I decide myself.", "ខ្ញុំមើលរូបថត ហើយនិយាយជាមួយម្ចាស់រថយន្ត។ ខ្ញុំសម្រេចដោយខ្លួនឯង។"]
      },
      {
        q: ["How many cars can you clean in one night?", "តើអ្នកអាចលាងសម្អាតរថយន្តបានប៉ុន្មានគ្រឿងក្នុងមួយយប់?"],
        rithy: ["Ten cars. But many places stay free, because the owners forget to book.", "ដប់គ្រឿង។ ប៉ុន្តែម៉ោងជាច្រើននៅទំនេរ ព្រោះម្ចាស់រថយន្តភ្លេចកក់។"]
      }
    ],
    goal: {
      task: ["Write your goal in one sentence.", "សូមសរសេរគោលដៅរបស់អ្នកក្នុងមួយប្រយោគ។"],
      yai: ["Does your goal have a number and a time?", "តើគោលដៅរបស់អ្នកមានតួលេខ និងកំណត់ពេលទេ?"]
    },
    order: {
      task: ["Put the night in order. You can leave steps out.", "សូមរៀបចំការងារពេលយប់តាមលំដាប់។ អ្នកអាចមិនប្រើជំហានខ្លះក៏បាន។"],
      steps: [
        {
          id: "book",
          text: ["The owner books a time", "ម្ចាស់រថយន្តកក់ម៉ោង"]
        },
        {
          id: "valuables",
          text: ["The owner takes out valuable things", "ម្ចាស់រថយន្តយករបស់មានតម្លៃចេញ"]
        },
        {
          id: "keyIn",
          text: ["The owner gives the key", "ម្ចាស់រថយន្តប្រគល់សោ"]
        },
        {
          id: "before",
          text: ["Take photos before the cleaning", "ថតរូបមុនពេលលាងសម្អាត"]
        },
        {
          id: "clean",
          text: ["Clean the car with live video", "លាងសម្អាតរថយន្តជាមួយវីដេអូផ្ទាល់"]
        },
        {
          id: "after",
          text: ["Take photos after the cleaning", "ថតរូបក្រោយពេលលាងសម្អាត"]
        },
        {
          id: "lock",
          text: ["Lock the car", "ចាក់សោរថយន្ត"]
        },
        {
          id: "keyBack",
          text: ["Give the key back", "ប្រគល់សោឱ្យម្ចាស់រថយន្តវិញ"]
        }
      ],
      mustHave: ["book", "clean"]
    }
  },
  part2: {
    title: ["Part 2: Choose your tools", "ផ្នែកទី ២៖ ជ្រើសរើសឧបករណ៍របស់អ្នក"],
    task: ["What does this business need? Read the good side and the difficult side, and then choose.", "តើអាជីវកម្មនេះត្រូវការអ្វីខ្លះ? សូមអានចំណុចល្អ និងចំណុចលំបាក រួចជ្រើសរើស។"],
    tools: [
      {
        id: "phone",
        name: ["App on the phone", "កម្មវិធីនៅលើទូរសព្ទ"],
        good: ["The owners can use it everywhere.", "ម្ចាស់រថយន្តអាចប្រើវាបានគ្រប់ទីកន្លែង។"],
        difficult: ["They must register first.", "ពួកគេត្រូវចុះឈ្មោះជាមុនសិន។"]
      },
      {
        id: "kiosk",
        name: ["Big screen at the shop (kiosk)", "អេក្រង់ធំនៅហាង (kiosk)"],
        good: ["It is easy for people who are at the shop.", "វាងាយស្រួលសម្រាប់អ្នកដែលនៅហាង។"],
        difficult: ["It costs money, and it cannot help an owner who is at home.", "វាត្រូវចំណាយប្រាក់ ហើយមិនអាចជួយម្ចាស់រថយន្តដែលនៅផ្ទះបានទេ។"]
      },
      {
        id: "tablet",
        name: ["Tablet at the shop", "ថេប្លេតនៅហាង"],
        good: ["It is cheap, and good for writing down the keys.", "វាមានតម្លៃថោក ហើយល្អសម្រាប់កត់ត្រាសោ។"],
        difficult: ["Somebody must use it every time.", "ត្រូវមានមនុស្សប្រើវារាល់លើក។"]
      },
      {
        id: "keyBox",
        name: ["Key box with numbers", "ប្រអប់សោមានលេខ"],
        good: ["It is simple and cheap.", "វាសាមញ្ញ ហើយមានតម្លៃថោក។"],
        difficult: ["Somebody must watch it all night.", "ត្រូវមានមនុស្សមើលថែវាពេញមួយយប់។"]
      },
      {
        id: "locker",
        name: ["Locker that opens with a code", "ទូសោដែលបើកដោយលេខកូដ"],
        good: ["The owner can take the key at any time.", "ម្ចាស់រថយន្តអាចយកសោបានគ្រប់ពេល។"],
        difficult: ["It costs more, and it can break down.", "វាមានតម្លៃថ្លៃជាង ហើយអាចខូច។"]
      },
      {
        id: "ai",
        name: ["AI agent", "AI agent"],
        good: ["It can answer at night and offer free times.", "វាអាចឆ្លើយនៅពេលយប់ ហើយប្រាប់អំពីម៉ោងទំនេរ។"],
        difficult: ["It needs clear rules and can make mistakes.", "វាត្រូវការច្បាប់ច្បាស់លាស់ ហើយអាចធ្វើខុស។"]
      },
      {
        id: "code",
        name: ["Normal code with a database", "កូដធម្មតាជាមួយ database"],
        good: ["The result is the same every time.", "លទ្ធផលដូចគ្នារាល់លើក។"],
        difficult: ["It cannot understand photos or free text.", "វាមិនអាចយល់រូបថត ឬសារដែលសរសេរដោយសេរីទេ។"]
      }
    ]
  },
  part3: {
    title: ["Part 3: Who does what?", "ផ្នែកទី ៣៖ នរណាធ្វើអ្វី?"],
    task: ["Give each job to somebody. Every job needs one name.", "សូមប្រគល់ការងារនីមួយៗឱ្យនរណាម្នាក់។ ការងារនីមួយៗត្រូវមានឈ្មោះអ្នកទទួលខុសត្រូវម្នាក់។"],
    jobs: [
      {
        id: "bookings",
        text: ["Save the bookings", "រក្សាទុកការកក់"]
      },
      {
        id: "schedule",
        text: ["Arrange the schedule for tonight", "រៀបចំកាលវិភាគសម្រាប់យប់នេះ"]
      },
      {
        id: "offer",
        text: ["Offer free times to the car owners", "ប្រាប់ម្ចាស់រថយន្តអំពីម៉ោងទំនេរ"]
      },
      {
        id: "keys",
        text: ["Take care of the keys", "កាន់សោ"]
      },
      {
        id: "clean",
        text: ["Take photos and clean the car", "ថតរូប និងលាងសម្អាតរថយន្ត"]
      },
      {
        id: "tell",
        text: ["Tell the shop that an owner is coming down", "ប្រាប់ហាងថាម្ចាស់រថយន្តកំពុងចុះមក"]
      },
      {
        id: "missing",
        text: ["Decide what to do if something is missing", "សម្រេចថាត្រូវធ្វើអ្វី បើបាត់របស់អ្វីមួយ"]
      }
    ],
    who: [
      "malis",
      "vanna",
      "piseth",
      "sophal",
      "rithy",
      {
        id: "together",
        text: ["You and AI together", "អ្នក និង AI រួមគ្នា"],
        needsTool: "ai"
      },
      {
        id: "agent",
        text: ["AI agent, inside your rules", "AI agent ក្រោមច្បាប់របស់អ្នក"],
        needsTool: "ai"
      },
      {
        id: "code",
        text: ["Normal code", "កូដធម្មតា"],
        needsTool: "code"
      },
      {
        id: "nobody",
        text: ["Nobody yet", "មិនទាន់មាននរណាទេ"]
      }
    ],
    screens: {
      task: ["What does each person see on the screen?", "តើមនុស្សម្នាក់ៗមើលឃើញអ្វីនៅលើអេក្រង់?"],
      info: [
        {
          id: "myBooking",
          text: ["My booking", "ការកក់របស់ខ្ញុំ"]
        },
        {
          id: "myPhotos",
          text: ["Photos and live video of my car", "រូបថត និងវីដេអូផ្ទាល់របស់រថយន្តខ្ញុំ"]
        },
        {
          id: "allPhotos",
          text: ["Photos of all cars", "រូបថតរថយន្តទាំងអស់"]
        },
        {
          id: "allBookings",
          text: ["All bookings for tonight", "ការកក់ទាំងអស់យប់នេះ"]
        },
        {
          id: "nextCar",
          text: ["My next car", "រថយន្តបន្ទាប់របស់ខ្ញុំ"]
        },
        {
          id: "comingDown",
          text: ["Button: \"I am coming down\"", "ប៊ូតុង៖ «ខ្ញុំកំពុងចុះមក»"]
        },
        {
          id: "keyList",
          text: ["List of keys", "បញ្ជីសោ"]
        },
        {
          id: "income",
          text: ["Income of tonight", "ចំណូលយប់នេះ"]
        }
      ]
    }
  },
  part4: {
    title: ["Part 4: The test night", "ផ្នែកទី ៤៖ យប់សាកល្បង"],
    start: ["Start the night", "ចាប់ផ្តើមយប់សាកល្បង"],
    worked: ["Your plan worked here.", "ផែនការរបស់អ្នកដំណើរការល្អនៅត្រង់នេះ។"],
    problem: ["Your plan has a problem here.", "ផែនការរបស់អ្នកមានបញ្ហានៅត្រង់នេះ។"],
    change: ["Change my plan", "កែផែនការរបស់ខ្ញុំ"],
    again: ["Run the night again", "សាកល្បងមួយយប់ទៀត"],
    allGood: ["Your plan worked for the whole night!", "ផែនការរបស់អ្នកដំណើរការល្អពេញមួយយប់!"],
    events: [
      {
        id: "free",
        event: ["Three times are still free tonight.", "យប់នេះនៅសល់ម៉ោងទំនេរបី។"],
        yai: ["Who tells the owners about free times? Did the owners agree to get messages?", "តើនរណាប្រាប់ម្ចាស់រថយន្តអំពីម៉ោងទំនេរ? តើម្ចាស់រថយន្តបានយល់ព្រមទទួលសារទេ?"],
        texts: {
          ai: ["The AI agent writes to the owners who agreed to get messages. Two of them book.", "AI agent ផ្ញើសារទៅម្ចាស់រថយន្តដែលបានយល់ព្រមទទួលសារ។ មានពីរនាក់កក់។"],
          person: ["The messages are written by hand. It takes one hour, and one owner books.", "មនុស្សសរសេរសារដោយដៃ។ វាចំណាយពេលមួយម៉ោង ហើយមានម្ចាស់រថយន្តម្នាក់កក់។"],
          code: ["Everyone gets the same message. One owner books.", "គ្រប់គ្នាទទួលសារដូចគ្នា។ មានម្ចាស់រថយន្តម្នាក់កក់។"],
          nobody: ["Nobody tells the owners. The three times stay free.", "គ្មាននរណាប្រាប់ម្ចាស់រថយន្តទេ។ ម៉ោងទាំងបីនៅតែទំនេរ។"]
        }
      },
      {
        id: "sick",
        event: ["Piseth is sick tonight.", "យប់នេះពិសិដ្ឋឈឺ។"],
        yai: ["Who knows things that the app does not know?", "តើនរណាដឹងរឿងដែលកម្មវិធីមិនដឹង?"],
        texts: {
          together: ["AI makes a new schedule. Vanna checks it, and every car has a cleaner.", "AI បង្កើតកាលវិភាគថ្មី។ វណ្ណាពិនិត្យវា ហើយរថយន្តទាំងអស់មានអ្នកលាងសម្អាត។"],
          agent: ["AI does not know that Piseth is sick. Three cars have no cleaner.", "AI មិនដឹងថាពិសិដ្ឋឈឺទេ។ រថយន្តបីគ្រឿងគ្មានអ្នកលាងសម្អាត។"],
          person: ["The new schedule is made by hand. It works, but it takes one hour.", "មនុស្សរៀបចំកាលវិភាគថ្មីដោយដៃ។ វាដំណើរការ ប៉ុន្តែចំណាយពេលមួយម៉ោង។"],
          nobody: ["Nobody changes the schedule. Three cars have no cleaner.", "គ្មាននរណាកែកាលវិភាគទេ។ រថយន្តបីគ្រឿងគ្មានអ្នកលាងសម្អាត។"]
        }
      },
      {
        id: "double",
        event: ["Two owners want 11 o'clock.", "ម្ចាស់រថយន្តពីរនាក់ចង់បានម៉ោង ១១។"],
        yai: ["What gives the same result every time?", "តើអ្វីផ្តល់លទ្ធផលដូចគ្នារាល់លើក?"],
        texts: {
          code: ["The first owner gets the time. The second owner sees other free times.", "អ្នកទីមួយកក់បានម៉ោងនោះ។ អ្នកទីពីរឃើញម៉ោងទំនេរផ្សេងទៀត។"],
          other: ["Both owners get 11 o'clock. One car is not cleaned.", "ទាំងពីរនាក់កក់បានម៉ោង ១១។ រថយន្តមួយគ្រឿងមិនបានលាងសម្អាតទេ។"]
        }
      },
      {
        id: "alarm",
        event: ["The cleaning starts at 11 o'clock.", "ការលាងសម្អាតចាប់ផ្តើមនៅម៉ោង ១១។"],
        yai: ["Who has the key at 11 o'clock at night?", "តើនរណាមានសោនៅម៉ោង ១១ យប់?"],
        texts: {
          key: ["The team has the key, and everything is quiet.", "ក្រុមការងារមានសោ ហើយអ្វីៗស្ងប់ស្ងាត់។"],
          noKey: ["The team has no key. The alarm goes off, and the neighbors wake up!", "ក្រុមការងារគ្មានសោ។ សំឡេងរោទិ៍លាន់ឡើង ហើយអ្នកជិតខាងភ្ញាក់!"]
        }
      },
      {
        id: "phone",
        event: ["There is a phone on the seat of Malis's car.", "មានទូរសព្ទនៅលើកៅអីរថយន្តរបស់ម៉ាលីស។"],
        yai: ["Who can see the photos of this car?", "តើនរណាអាចមើលឃើញរូបថតរថយន្តនេះ?"],
        texts: {
          private: ["Only Malis and the team see the photo.", "មានតែម៉ាលីស និងក្រុមការងារប៉ុណ្ណោះដែលឃើញរូបថត។"],
          public: ["Other car owners can see the photo too. Malis is angry.", "ម្ចាស់រថយន្តផ្សេងទៀតក៏អាចឃើញរូបថតដែរ។ ម៉ាលីសខឹង។"],
          unseen: ["Malis cannot see the photo and does not know about the phone.", "ម៉ាលីសមិនអាចមើលឃើញរូបថត ហើយមិនដឹងអំពីទូរសព្ទទេ។"]
        }
      },
      {
        id: "down",
        event: ["It is 2 o'clock at night. Malis needs the car now and comes down.", "ឥឡូវនេះម៉ោង ២ យប់។ ម៉ាលីសត្រូវការរថយន្តភ្លាម ហើយកំពុងចុះមក។"],
        yai: ["How does the shop know that an owner is coming down?", "តើហាងដឹងដោយរបៀបណាថាម្ចាស់រថយន្តកំពុងចុះមក?"],
        texts: {
          ready: ["The shop gets the message. The key is ready.", "ហាងទទួលបានសារ។ សោរួចរាល់ហើយ។"],
          locker: ["Malis opens the locker with the code and takes the key.", "ម៉ាលីសបើកទូសោដោយលេខកូដ ហើយយកសោ។"],
          wait: ["Nobody knows that Malis is coming. Malis waits for 20 minutes.", "គ្មាននរណាដឹងថាម៉ាលីសកំពុងចុះមកទេ។ ម៉ាលីសរង់ចាំ ២០ នាទី។"]
        }
      },
      {
        id: "sunglasses",
        event: ["Malis says: \"My sunglasses are gone!\"", "ម៉ាលីសនិយាយថា៖ «វ៉ែនតាការពារកម្តៅថ្ងៃរបស់ខ្ញុំបាត់ហើយ!»"],
        yai: ["How do you know what was in the car before? Who decides?", "តើអ្នកដឹងដោយរបៀបណាថាមានអ្វីក្នុងរថយន្តពីមុន? តើនរណាជាអ្នកសម្រេច?"],
        texts: {
          rithy: ["Rithy looks at the photos from before the cleaning and talks to Malis.", "រិទ្ធីមើលរូបថតមុនពេលលាងសម្អាត ហើយនិយាយជាមួយម៉ាលីស។"],
          together: ["AI quickly finds the photos from before the cleaning. Rithy looks at them, talks to Malis and decides.", "AI រកឃើញរូបថតមុនពេលលាងសម្អាតបានយ៉ាងលឿន។ រិទ្ធីមើលរូបថតទាំងនោះ និយាយជាមួយម៉ាលីស ហើយសម្រេចចិត្ត។"],
          other: ["{x} looks at the photos from before the cleaning and talks to Malis. But Rithy wants to decide this personally.", "{x}មើលរូបថតមុនពេលលាងសម្អាត ហើយនិយាយជាមួយម៉ាលីស។ ប៉ុន្តែរិទ្ធីចង់សម្រេចចិត្តលើរឿងនេះដោយខ្លួនឯង។"],
          noPhotos: ["There are no photos from before the cleaning. Nobody knows what happened.", "គ្មានរូបថតមុនពេលលាងសម្អាតទេ។ គ្មាននរណាដឹងថាមានអ្វីកើតឡើងទេ។"],
          agent: ["AI promised money to Malis, and Rithy did not know about it.", "AI បានសន្យាផ្តល់ប្រាក់ឱ្យម៉ាលីស ហើយរិទ្ធីមិនដឹងអំពីរឿងនេះទេ។"],
          nobody: ["Nobody answers Malis. Malis tells all the neighbors.", "គ្មាននរណាឆ្លើយម៉ាលីសទេ។ ម៉ាលីសប្រាប់អ្នកជិតខាងទាំងអស់។"]
        }
      }
    ]
  },
  part5: {
    title: ["Part 5: Let the app grow", "ផ្នែកទី ៥៖ ធ្វើឱ្យកម្មវិធីរីកចម្រើន"],
    about: ["Your simple app works: free times and bookings. Now plan what comes next.", "កម្មវិធីសាមញ្ញរបស់អ្នកដំណើរការហើយ៖ ម៉ោងទំនេរ និងការកក់។ ឥឡូវនេះ សូមរៀបចំផែនការសម្រាប់ជំហានបន្ទាប់។"],
    when: {
      q: ["When do you want to add it?", "តើអ្នកចង់បន្ថែមមុខងារនេះនៅពេលណា?"],
      a: [
        ["Now", "ឥឡូវនេះ"],
        ["Next", "បន្ទាប់"],
        ["Later", "ពេលក្រោយ"]
      ]
    },
    first: {
      q: ["What must work well first?", "តើអ្វីត្រូវដំណើរការល្អជាមុនសិន?"],
      a: [
        ["Bookings", "ការកក់"],
        ["Keys", "សោ"],
        ["Photos", "រូបថត"],
        ["Trust of the car owners", "ទំនុកចិត្តម្ចាស់រថយន្ត"],
        ["Many registered car owners", "ម្ចាស់រថយន្តចុះឈ្មោះច្រើន"]
      ]
    },
    tooMuch: ["Can your team do all of this in the first month?", "តើក្រុមការងាររបស់អ្នកអាចធ្វើការងារទាំងអស់នេះក្នុងខែដំបូងបានទេ?"],
    upgrades: [
      {
        id: "photoCheck",
        job: ["Look at the photos and say what the car may need", "មើលរូបថត ហើយប្រាប់ថារថយន្តអាចត្រូវការអ្វី"],
        message: ["The photos show an old tire.", "រូបថតបង្ហាញសំបកកង់ចាស់មួយ។"],
        results: {
          together: [
            "good",
            ["AI sees it in the photo, and Piseth checks the tire. Malis gets the message: \"Please have your tire checked.\"", "AI ឃើញវាក្នុងរូបថត ហើយពិសិដ្ឋពិនិត្យសំបកកង់។ ម៉ាលីសទទួលបានសារ៖ «សូមយករថយន្តទៅពិនិត្យសំបកកង់។»"]
          ],
          agent: [
            "problem",
            ["AI writes to Malis: \"Your engine oil is bad.\" But nobody can see that in a photo.", "AI ផ្ញើសារទៅម៉ាលីស៖ «ប្រេងម៉ាស៊ីនរបស់អ្នកមិនល្អទេ។» ប៉ុន្តែគ្មាននរណាអាចមើលឃើញរឿងនេះក្នុងរូបថតទេ។"]
          ],
          person: [
            "slow",
            ["Piseth sees the tire, but does not have time to look at every photo.", "ពិសិដ្ឋឃើញសំបកកង់ ប៉ុន្តែគ្មានពេលមើលរូបថតទាំងអស់ទេ។"]
          ],
          code: [
            "problem",
            ["Normal code cannot understand a photo. Nobody tells Malis.", "កូដធម្មតាមិនអាចយល់រូបថតទេ។ គ្មាននរណាប្រាប់ម៉ាលីសទេ។"]
          ],
          nobody: [
            "problem",
            ["Nobody looks at the photos. Malis does not know about the tire.", "គ្មាននរណាមើលរូបថតទេ។ ម៉ាលីសមិនដឹងអំពីសំបកកង់ទេ។"]
          ]
        },
        yai: ["What can AI see in a photo? Who checks it before the owner reads it?", "តើ AI អាចមើលឃើញអ្វីក្នុងរូបថត? តើនរណាពិនិត្យវា មុនពេលម្ចាស់រថយន្តអាន?"]
      },
      {
        id: "workshop",
        job: ["Find workshops nearby and offer a time for a repair", "ស្វែងរកយានដ្ឋាននៅជិត ហើយផ្តល់ម៉ោងជួសជុល"],
        message: ["Malis writes: \"My brakes make a noise.\"", "ម៉ាលីសសរសេរថា៖ «ហ្វ្រាំងរថយន្តរបស់ខ្ញុំមានសំឡេងចម្លែក។»"],
        results: {
          together: [
            "good",
            ["AI offers two times at workshops from Rithy's list. Malis chooses one, and a mechanic checks the brakes.", "AI ផ្តល់ម៉ោងពីរនៅយានដ្ឋានក្នុងបញ្ជីរបស់រិទ្ធី។ ម៉ាលីសជ្រើសរើសមួយ ហើយជាងពិនិត្យហ្វ្រាំង។"]
          ],
          agent: [
            "problem",
            ["AI offers a workshop that does not exist. Malis drives there and finds nothing.", "AI ណែនាំយានដ្ឋានមួយដែលមិនមានពិត។ ម៉ាលីសបើករថយន្តទៅ ប៉ុន្តែរកមិនឃើញទេ។"]
          ],
          person: [
            "slow",
            ["Rithy calls the workshops. It works, but it takes a long time.", "រិទ្ធីទូរសព្ទទៅយានដ្ឋាន។ វាដំណើរការ ប៉ុន្តែចំណាយពេលយូរ។"]
          ],
          code: [
            "slow",
            ["Normal code shows the list of workshops. Malis must choose without help.", "កូដធម្មតាបង្ហាញបញ្ជីយានដ្ឋាន។ ម៉ាលីសត្រូវជ្រើសរើសដោយគ្មានជំនួយ។"]
          ],
          nobody: [
            "problem",
            ["Nobody helps Malis with the brakes.", "គ្មាននរណាជួយម៉ាលីសរឿងហ្វ្រាំងទេ។"]
          ]
        },
        yai: ["Who checks the list of workshops? Can AI hear or see if brakes are good?", "តើនរណាពិនិត្យបញ្ជីយានដ្ឋាន? តើ AI អាចស្តាប់ ឬមើលដឹងថាហ្វ្រាំងល្អឬទេ?"]
      },
      {
        id: "parts",
        job: ["Sell parts for cars, for example wipers", "លក់គ្រឿងបន្លាស់រថយន្ត ឧទាហរណ៍ ផ្លែជូតកញ្ចក់"],
        message: ["The photos show old wipers.", "រូបថតបង្ហាញផ្លែជូតកញ្ចក់ចាស់។"],
        results: {
          together: [
            "good",
            ["AI finds the right wipers in the shop's list. Piseth checks them, and Malis decides.", "AI ស្វែងរកផ្លែជូតកញ្ចក់ដែលត្រឹមត្រូវក្នុងបញ្ជីហាង។ ពិសិដ្ឋពិនិត្យមើល ហើយម៉ាលីសជាអ្នកសម្រេចចិត្ត។"]
          ],
          agent: [
            "problem",
            ["AI sells Malis wipers that do not fit the car.", "AI លក់ផ្លែជូតកញ្ចក់ដែលមិនត្រូវនឹងរថយន្តឱ្យម៉ាលីស។"]
          ],
          person: [
            "slow",
            ["Piseth tells Malis about the wipers. It works, but Piseth has ten cars tonight.", "ពិសិដ្ឋប្រាប់ម៉ាលីសអំពីផ្លែជូតកញ្ចក់។ វាដំណើរការ ប៉ុន្តែពិសិដ្ឋមានរថយន្តដប់គ្រឿងនៅយប់នេះ។"]
          ],
          code: [
            "slow",
            ["Normal code shows the same parts to everyone.", "កូដធម្មតាបង្ហាញគ្រឿងបន្លាស់ដូចគ្នាឱ្យគ្រប់គ្នា។"]
          ],
          nobody: [
            "problem",
            ["Nobody tells Malis about the wipers.", "គ្មាននរណាប្រាប់ម៉ាលីសអំពីផ្លែជូតកញ្ចក់ទេ។"]
          ]
        },
        yai: ["Who knows which part fits this car? Who decides to buy it?", "តើនរណាដឹងថាគ្រឿងបន្លាស់ណាត្រូវនឹងរថយន្តនេះ? តើនរណាជាអ្នកសម្រេចចិត្តទិញ?"]
      },
      {
        id: "sell",
        job: ["Help owners to rent out or sell their cars", "ជួយម្ចាស់រថយន្តដាក់រថយន្តឱ្យគេជួល ឬលក់"],
        message: ["A car owner wants to sell a car.", "ម្ចាស់រថយន្តម្នាក់ចង់លក់រថយន្ត។"],
        results: {
          together: [
            "good",
            ["AI writes the text for the sale. The owner checks it, and Rithy asks which papers are needed.", "AI សរសេរអត្ថបទលក់។ ម្ចាស់រថយន្តពិនិត្យមើល ហើយរិទ្ធីសួរថាតើត្រូវការឯកសារអ្វីខ្លះ។"]
          ],
          agent: [
            "problem",
            ["AI promises the same car to two buyers.", "AI សន្យាលក់រថយន្តដដែលឱ្យអ្នកទិញពីរនាក់។"]
          ],
          person: [
            "slow",
            ["Rithy writes everything by hand. It works, but it takes a long time.", "រិទ្ធីសរសេរអ្វីៗទាំងអស់ដោយដៃ។ វាដំណើរការ ប៉ុន្តែចំណាយពេលយូរ។"]
          ],
          code: [
            "slow",
            ["Normal code shows the car in a list, but the owner must write the text alone.", "កូដធម្មតាបង្ហាញរថយន្តក្នុងបញ្ជី ប៉ុន្តែម្ចាស់រថយន្តត្រូវសរសេរអត្ថបទដោយខ្លួនឯង។"]
          ],
          nobody: [
            "problem",
            ["Nobody helps the owner with the sale.", "គ្មាននរណាជួយម្ចាស់រថយន្តក្នុងការលក់ទេ។"]
          ]
        },
        yai: ["Who may make a promise to a buyer? Which rules must you know first?", "តើនរណាអាចសន្យាជាមួយអ្នកទិញ? តើអ្នកត្រូវដឹងច្បាប់អ្វីខ្លះជាមុនសិន?"]
      }
    ],
    result: ["My plan for the next versions", "ផែនការរបស់ខ្ញុំសម្រាប់កំណែបន្ទាប់"],
    remember: ["A good plan starts small and can grow.", "ផែនការល្អចាប់ផ្តើមពីតូច ហើយអាចរីកចម្រើនបាន។"]
  },
  end: {
    plan: ["This is your plan: the process, the tools, the people and the screens.", "នេះជាផែនការរបស់អ្នក៖ ដំណើរការ ឧបករណ៍ មនុស្ស និងអេក្រង់។"],
    title: ["What you learned", "អ្វីដែលអ្នកបានរៀន"],
    list: [
      ["Understand the goal and the work: Problem Awareness.", "យល់អំពីគោលដៅ និងការងារ៖ Problem Awareness។"],
      ["Know what AI can do well and what it does badly: Platform Awareness. For a real app, you choose the other tools too.", "ដឹងថា AI ធ្វើអ្វីបានល្អ និងធ្វើអ្វីមិនបានល្អ៖ Platform Awareness។ សម្រាប់កម្មវិធីពិត អ្នកក៏ជ្រើសរើសឧបករណ៍ផ្សេងទៀតដែរ។"],
      ["Divide the work: Task Delegation.", "បែងចែកការងារ៖ Task Delegation។"],
      ["People stay responsible for trust, money and safety.", "មនុស្សនៅតែទទួលខុសត្រូវចំពោះទំនុកចិត្ត ប្រាក់ និងសុវត្ថិភាព។"],
      ["In the next topic you learn how to tell AI exactly what to build for this app.", "ក្នុងប្រធានបទបន្ទាប់ អ្នកនឹងរៀនប្រាប់ AI ឱ្យច្បាស់ថាត្រូវបង្កើតអ្វីសម្រាប់កម្មវិធីនេះ។"]
    ]
  },
  own: {
    title: ["Part 6: Your own project", "ផ្នែកទី ៦៖ គម្រោងផ្ទាល់ខ្លួនរបស់អ្នក"],
    task: ["Now plan a small project that you like. You can finish it in about one hour.", "ឥឡូវនេះ សូមរៀបចំផែនការគម្រោងតូចមួយដែលអ្នកចូលចិត្ត។ អ្នកអាចធ្វើវាចប់ក្នុងរយៈពេលប្រហែលមួយម៉ោង។"],
    ideas: [
      ["A booking page for a small shop", "ទំព័រកក់សម្រាប់ហាងតូចមួយ"],
      ["A post that explains your work or your studies", "អត្ថបទពន្យល់អំពីការងារ ឬការសិក្សារបស់អ្នក"],
      ["A comparison of three products before you buy one", "ការប្រៀបធៀបផលិតផលបី មុនពេលទិញមួយ"],
      ["A plan to learn something new", "ផែនការសម្រាប់រៀនអ្វីដែលថ្មី"],
      ["My own idea", "គំនិតផ្ទាល់ខ្លួនរបស់ខ្ញុំ"]
    ],
    fields: {
      goal: ["What do you want at the end?", "តើអ្នកចង់បានអ្វីនៅចុងបញ្ចប់?"],
      success: ["How will you know that it is good?", "តើអ្នកនឹងដឹងដោយរបៀបណាថាវាល្អ?"],
      jobs: ["Break the project into three to six jobs.", "សូមបែងចែកគម្រោងជាការងារពី ៣ ទៅ ៦ ផ្នែក។"],
      who: ["Who does this job?", "តើនរណាធ្វើការងារនេះ?"],
      why: ["Why?", "ហេតុអ្វី?"]
    },
    yai: [
      ["Which job needs something that only you know?", "តើការងារណាត្រូវការអ្វីដែលមានតែអ្នកប៉ុណ្ណោះដែលដឹង?"],
      ["Which job can AI do faster? How will you check it?", "តើការងារណាដែល AI អាចធ្វើបានលឿនជាង? តើអ្នកនឹងពិនិត្យវាដោយរបៀបណា?"],
      ["Is one job too big? Can you break it into two?", "តើមានការងារណាធំពេកទេ? តើអ្នកអាចបែងចែកវាជាពីរបានទេ?"]
    ],
    reflect: {
      title: ["Think about your plan", "សូមគិតអំពីផែនការរបស់អ្នក"],
      list: [
        ["What was new for you?", "តើមានអ្វីថ្មីសម្រាប់អ្នក?"],
        ["What will be the most difficult job?", "តើការងារណានឹងពិបាកជាងគេ?"],
        ["What do you still need to know?", "តើអ្នកនៅត្រូវដឹងអ្វីទៀត?"]
      ]
    },
    save: ["Save my plan", "រក្សាទុកផែនការរបស់ខ្ញុំ"],
    saved: ["Your plan is saved on this device.", "ផែនការរបស់អ្នកត្រូវបានរក្សាទុកនៅលើឧបករណ៍នេះ។"],
    private: ["Do not write private information about other people.", "សូមកុំសរសេរព័ត៌មានផ្ទាល់ខ្លួនរបស់អ្នកដទៃ។"],
    board: ["Who does what?", "តើនរណាធ្វើអ្វី?"],
    places: {
      people: ["Only people", "មនុស្សប៉ុណ្ណោះ"],
      together: ["You and AI together", "អ្នក និង AI រួមគ្នា"],
      ai: ["AI does it, you check", "AI ធ្វើ ហើយអ្នកពិនិត្យ"],
      agent: ["AI agent, inside your rules", "AI agent ក្រោមច្បាប់របស់អ្នក"],
      code: ["Normal code", "កូដធម្មតា"]
    }
  },
  people: {
    rithy: {
      name: ["Rithy", "រិទ្ធី"],
      role: ["Owner of the business", "ម្ចាស់អាជីវកម្ម"]
    },
    malis: {
      name: ["Malis", "ម៉ាលីស"],
      role: ["Car owner", "ម្ចាស់រថយន្ត"]
    },
    piseth: {
      name: ["Piseth", "ពិសិដ្ឋ"],
      role: ["Cleaning team", "ក្រុមលាងសម្អាត"]
    },
    vanna: {
      name: ["Vanna", "វណ្ណា"],
      role: ["Planner", "អ្នករៀបចំផែនការ"]
    },
    sophal: {
      name: ["Sophal", "សុផល"],
      role: ["Key keeper", "អ្នកកាន់សោ"]
    }
  }
};
