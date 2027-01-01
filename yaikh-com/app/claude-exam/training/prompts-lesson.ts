/* Lesson 291895 "Effective prompting techniques": questions and answers instead of reading (Gamini, 2026-12-31: "a question and answer way to explain",
 * because the video just keeps talking). Six weak prompts from the night car wash, then the student's own prompt. Texts: session "Claude Certification
 * class", Khmer checked with Gemini. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";
import type { PersonId } from "./people-words";

type Message = { from: PersonId; text: Pair };
export type PromptCase = { id: string; step: 1 | 2 | 3; tip: Pair; message: Message; weak: Pair; weakResult: Pair; q: Pair; a: Pair[]; right: number; hint: Pair; better: Pair; betterResult: Pair; why: Pair };
export type PromptLesson = {
  labels: Record<"weak" | "result" | "think" | "better" | "why", Pair> & { steps: Record<1 | 2 | 3, Pair> };
  cases: PromptCase[];
  repair: { title: Pair; list: Pair[] };
  own: { live: true; title: Pair; message: Message; task: Pair; tips: Pair; yai: Pair[]; first: Pair; second: Pair; notClaude: Pair; fallback: Pair };
};

export const PROMPTS: PromptLesson = {
  labels: {
    weak: ["Weak prompt", "Prompt ខ្សោយ"],
    result: ["What AI wrote", "អ្វីដែល AI សរសេរ"],
    think: ["Think first. What would you change?", "សូមគិតជាមុនសិន។ តើអ្នកនឹងកែអ្វី?"],
    better: ["Better prompt", "Prompt ល្អជាង"],
    why: ["Why?", "ហេតុអ្វី?"],
    steps: {
      1: ["Step 1. Product", "ជំហានទី ១៖ Product"],
      2: ["Step 2. Process", "ជំហានទី ២៖ Process"],
      3: ["Step 3. Performance", "ជំហានទី ៣៖ Performance"],
    },
  },
  cases: [
    {
      id: "context",
      step: 1,
      tip: ["Tip 1: give context", "គន្លឹះទី ១៖ ផ្តល់ context"],
      message: {
        from: "rithy",
        text: ["Please write a message to the car owners.", "សូមសរសេរសារទៅម្ចាស់រថយន្ត។"],
      },
      weak: ["Write a message to the car owners.", "សូមសរសេរសារទៅម្ចាស់រថយន្ត។"],
      weakResult: ["Dear Sir or Madam, today you get 50% off every car wash!", "ជូនចំពោះលោក លោកស្រី ថ្ងៃនេះលោកអ្នកទទួលបានការបញ្ចុះតម្លៃ ៥០% សម្រាប់ការលាងរថយន្តគ្រប់លើក!"],
      q: ["What did AI not know?", "តើ AI មិនដឹងអ្វី?"],
      a: [
        ["The color of the cars", "ពណ៌របស់រថយន្ត"],
        ["Who we are, what we offer and what the message is about", "យើងជានរណា យើងផ្តល់សេវាអ្វី និងសារនេះនិយាយអំពីអ្វី"],
        ["How to write a letter", "របៀបសរសេរសំបុត្រ"],
      ],
      right: 1,
      hint: ["Not yet. Who told AI about the 50%? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណាបានប្រាប់ AI អំពី ៥០%? សូមព្យាយាមម្តងទៀត។"],
      better: ["Write a short message to car owners in a housing project. We clean cars at night in the car park. Two times are still free tonight. Do not offer a discount.", "សូមសរសេរសារខ្លីទៅម្ចាស់រថយន្តក្នុងបុរីមួយ។ យើងលាងសម្អាតរថយន្តនៅពេលយប់ក្នុងចំណត។ យប់នេះនៅមានម៉ោងទំនេរពីរទៀត។ កុំផ្តល់ការបញ្ចុះតម្លៃ។"],
      betterResult: ["Good evening! Two times are still free tonight to clean your car in the car park. You can book in our app.", "សួស្តី! យប់នេះនៅមានម៉ោងទំនេរពីរទៀត សម្រាប់លាងសម្អាតរថយន្តរបស់អ្នកក្នុងចំណត។ អ្នកអាចកក់ក្នុងកម្មវិធីរបស់យើង។"],
      why: ["When you do not tell AI something, it guesses. Say what you want, for whom and why.", "ពេលអ្នកមិនប្រាប់ AI អំពីអ្វីមួយ វាស្មាន។ សូមប្រាប់ថាអ្នកចង់បានអ្វី សម្រាប់នរណា និងដើម្បីអ្វី។"],
    },
    {
      id: "examples",
      step: 1,
      tip: ["Tip 2: show examples", "គន្លឹះទី ២៖ បង្ហាញឧទាហរណ៍"],
      message: {
        from: "piseth",
        text: ["I write only short notes. But the owners need friendly messages.", "ខ្ញុំសរសេរតែកំណត់ចំណាំខ្លីៗ។ ប៉ុន្តែម្ចាស់រថយន្តត្រូវការសាររួសរាយ។"],
      },
      weak: ["Make this note friendly: Car 18 done, locked.", "សូមធ្វើឱ្យកំណត់ចំណាំនេះរួសរាយ៖ រថយន្ត ១៨ រួចហើយ ចាក់សោហើយ។"],
      weakResult: ["WOW!!! Your amazing car is the most beautiful car in the world!!!", "អស្ចារ្យណាស់!!! រថយន្តរបស់អ្នកស្អាតជាងគេក្នុងពិភពលោក!!!"],
      q: ["How can you show AI the right style?", "តើអ្នកអាចបង្ហាញរចនាបថត្រឹមត្រូវដល់ AI ដោយរបៀបណា?"],
      a: [
        ["Send the same prompt again", "ផ្ញើ prompt ដដែលម្តងទៀត"],
        ["Write \"friendly\" three times", "សរសេរពាក្យ «រួសរាយ» បីដង"],
        ["Give two finished messages as examples", "ផ្តល់សារពីរដែលសរសេររួច ជាឧទាហរណ៍"],
      ],
      right: 2,
      hint: ["Not yet. Is it easier to explain the style or to show it? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើការពន្យល់រចនាបថងាយជាង ឬការបង្ហាញវាងាយជាង? សូមព្យាយាមម្តងទៀត។"],
      better: ["Here are two examples. Note: Car 12 done, locked. Message: Good evening! Your car is clean and locked. Note: Car 15 not done, rain. Message: We are sorry. We could not clean your car because of the rain. Now write the message for this note: Car 18 done, locked.", "នេះជាឧទាហរណ៍ពីរ។ កំណត់ចំណាំ៖ រថយន្ត ១២ រួចហើយ ចាក់សោហើយ។ សារ៖ សួស្តី! រថយន្តរបស់អ្នកស្អាត ហើយបានចាក់សោហើយ។ កំណត់ចំណាំ៖ រថយន្ត ១៥ មិនបានលាង ដោយសារភ្លៀង។ សារ៖ សូមអភ័យទោស។ យើងមិនអាចលាងសម្អាតរថយន្តរបស់អ្នកបានទេ ដោយសារភ្លៀង។ ឥឡូវនេះ សូមសរសេរសារសម្រាប់កំណត់ចំណាំនេះ៖ រថយន្ត ១៨ រួចហើយ ចាក់សោហើយ។"],
      betterResult: ["Good evening! Your car is clean and locked.", "សួស្តី! រថយន្តរបស់អ្នកស្អាត ហើយបានចាក់សោហើយ។"],
      why: ["AI copies the style of your examples. It also copies their mistakes, so check your examples first.", "AI ធ្វើតាមរចនាបថនៃឧទាហរណ៍របស់អ្នក។ វាក៏ធ្វើតាមកំហុសក្នុងឧទាហរណ៍ដែរ ដូច្នេះសូមពិនិត្យឧទាហរណ៍របស់អ្នកជាមុនសិន។"],
    },
    {
      id: "limits",
      step: 1,
      tip: ["Tip 3: set limits for the output", "គន្លឹះទី ៣៖ កំណត់ទម្រង់នៃ output"],
      message: {
        from: "vanna",
        text: ["I need the list for tonight. The cleaners read it on the phone.", "ខ្ញុំត្រូវការបញ្ជីសម្រាប់យប់នេះ។ អ្នកលាងសម្អាតអានវានៅលើទូរសព្ទ។"],
      },
      weak: ["Tell me about the bookings of tonight.", "សូមប្រាប់ខ្ញុំអំពីការកក់សម្រាប់យប់នេះ។"],
      weakResult: ["Tonight is a beautiful night with many cars. Our story starts with car 12, which waits quietly in the dark...", "យប់នេះជាយប់ដ៏ស្រស់ស្អាត ដែលមានរថយន្តជាច្រើន។ រឿងរបស់យើងចាប់ផ្តើមជាមួយរថយន្ត ១២ ដែលរង់ចាំយ៉ាងស្ងប់ស្ងាត់ក្នុងទីងងឹត..."],
      q: ["Which form helps the cleaners?", "តើទម្រង់ណាជួយអ្នកលាងសម្អាត?"],
      a: [
        ["A table with time, car and cleaner", "តារាងដែលមានម៉ោង រថយន្ត និងអ្នកលាងសម្អាត"],
        ["A longer story", "រឿងដែលវែងជាងនេះ"],
        ["A poem", "កំណាព្យមួយ"],
      ],
      right: 0,
      hint: ["Not yet. The cleaners have only a few seconds to read. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ អ្នកលាងសម្អាតមានពេលអានតែប៉ុន្មានវិនាទីប៉ុណ្ណោះ។ សូមព្យាយាមម្តងទៀត។"],
      better: ["Make a table of tonight's bookings with three columns: time, car, cleaner. Sort it by time. Write nothing else.", "សូមធ្វើតារាងនៃការកក់សម្រាប់យប់នេះ ដែលមានបីជួរឈរ៖ ម៉ោង រថយន្ត អ្នកលាងសម្អាត។ សូមតម្រៀបតាមម៉ោង។ កុំសរសេរអ្វីផ្សេងទៀត។"],
      betterResult: ["21:00, car 12, Piseth. 23:00, car 18, Piseth.", "ម៉ោង ២១:០០ រថយន្ត ១២ ពិសិដ្ឋ។ ម៉ោង ២៣:០០ រថយន្ត ១៨ ពិសិដ្ឋ។"],
      why: ["Tell AI the length, the form and the parts that you need.", "សូមប្រាប់ AI អំពីប្រវែង ទម្រង់ និងផ្នែកដែលអ្នកត្រូវការ។"],
    },
    {
      id: "steps",
      step: 2,
      tip: ["Tip 4: break big work into steps", "គន្លឹះទី ៤៖ បែងចែកការងារធំជាជំហានតូចៗ"],
      message: {
        from: "rithy",
        text: ["I want the booking page. When is it ready?", "ខ្ញុំចង់បានទំព័រកក់។ តើវារួចរាល់នៅពេលណា?"],
      },
      weak: ["Build the whole app now.", "សូមបង្កើតកម្មវិធីទាំងមូលឥឡូវនេះ។"],
      weakResult: ["The app is finished! But two owners can book 11 o'clock.", "កម្មវិធីរួចរាល់ហើយ! ប៉ុន្តែម្ចាស់រថយន្តពីរនាក់អាចកក់ម៉ោង ១១ ដូចគ្នា។"],
      q: ["How do you find such a mistake early?", "តើអ្នករកឃើញកំហុសបែបនេះឱ្យបានឆាប់ដោយរបៀបណា?"],
      a: [
        ["Write \"no mistakes, please\"", "សរសេរថា «សូមកុំឱ្យមានកំហុស»"],
        ["Work in small steps and check after each step", "ធ្វើការជាជំហានតូចៗ ហើយពិនិត្យក្រោយជំហាននីមួយៗ"],
        ["Ask for more pages", "សុំទំព័របន្ថែម"],
      ],
      right: 1,
      hint: ["Not yet. When can you check the work, if AI does everything at once? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ បើ AI ធ្វើអ្វីៗទាំងអស់ក្នុងពេលតែមួយ តើអ្នកអាចពិនិត្យការងារនៅពេលណា? សូមព្យាយាមម្តងទៀត។"],
      better: ["First show me a plan for the booking page. Wait for my OK. Then build the page. Then test it: two people book 11 o'clock.", "ដំបូង សូមបង្ហាញផែនការសម្រាប់ទំព័រកក់ដល់ខ្ញុំ។ សូមរង់ចាំការយល់ព្រមពីខ្ញុំ។ បន្ទាប់មក បង្កើតទំព័រនោះ។ រួចសាកល្បងវា៖ មនុស្សពីរនាក់កក់ម៉ោង ១១ ដូចគ្នា។"],
      betterResult: ["Here is my plan with four steps. Is it OK for you?", "នេះជាផែនការរបស់ខ្ញុំ ដែលមាន ៤ ជំហាន។ តើអ្នកយល់ព្រមទេ?"],
      why: ["Small steps are easier to check, and a mistake is easier to repair.", "ជំហានតូចៗងាយពិនិត្យជាង ហើយកំហុសក៏ងាយកែជាងដែរ។"],
    },
    {
      id: "think",
      step: 2,
      tip: ["Tip 5: ask AI to think first", "គន្លឹះទី ៥៖ ឱ្យ AI គិតជាមុនសិន"],
      message: {
        from: "vanna",
        text: ["Piseth is sick. We are only two cleaners tonight. Can we still clean ten cars?", "ពិសិដ្ឋឈឺ។ យប់នេះយើងមានអ្នកលាងសម្អាតតែពីរនាក់ប៉ុណ្ណោះ។ តើយើងនៅអាចលាងសម្អាតរថយន្ត ១០ គ្រឿងបានទេ?"],
      },
      weak: ["Can two cleaners clean ten cars tonight? Answer only yes or no.", "តើអ្នកលាងសម្អាតពីរនាក់អាចលាងសម្អាតរថយន្ត ១០ គ្រឿងនៅយប់នេះបានទេ? សូមឆ្លើយតែ «បាន» ឬ «មិនបាន»។"],
      weakResult: ["Yes.", "បាន។"],
      q: ["AI answered too fast. What was missing?", "AI ឆ្លើយលឿនពេក។ តើខ្វះអ្វី?"],
      a: [
        ["The facts about the time, and a moment to think", "ព័ត៌មានអំពីពេលវេលា និងឱកាសឱ្យវាគិត"],
        ["The word \"please\"", "ពាក្យ «សូម»"],
        ["The names of the ten car owners", "ឈ្មោះម្ចាស់រថយន្តទាំង ១០ នាក់"],
      ],
      right: 0,
      hint: ["Not yet. How long does one car take? Did AI know that? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើរថយន្តមួយគ្រឿងចំណាយពេលប៉ុន្មាន? តើ AI ដឹងរឿងនេះទេ? សូមព្យាយាមម្តងទៀត។"],
      better: ["Two cleaners work from 8 in the evening to 5 in the morning. One car takes one cleaner 2 hours. Think step by step first. Then tell me: can they clean ten cars?", "អ្នកលាងសម្អាតពីរនាក់ធ្វើការពីម៉ោង ៨ យប់ ដល់ម៉ោង ៥ ព្រឹក។ អ្នកលាងសម្អាតម្នាក់ត្រូវការពេល ២ ម៉ោងសម្រាប់រថយន្តមួយគ្រឿង។ សូមគិតមួយជំហានម្តងៗជាមុនសិន។ បន្ទាប់មក សូមប្រាប់ខ្ញុំ៖ តើពួកគេអាចលាងសម្អាតរថយន្ត ១០ គ្រឿងបានទេ?"],
      betterResult: ["Each cleaner has 9 hours. That is enough for 4 cars. Two cleaners can clean 8 cars, so ten cars are too many.", "អ្នកលាងសម្អាតម្នាក់ៗមានពេល ៩ ម៉ោង។ ពេលវេលានេះគ្រប់គ្រាន់សម្រាប់រថយន្ត ៤ គ្រឿង។ ពីរនាក់អាចលាងសម្អាតបាន ៨ គ្រឿង ដូច្នេះ ១០ គ្រឿងច្រើនពេក។"],
      why: ["When AI thinks first, it makes fewer mistakes, and you can check its steps.", "ពេល AI គិតជាមុនសិន វាធ្វើខុសតិចជាង ហើយអ្នកអាចពិនិត្យជំហានរបស់វា។"],
    },
    {
      id: "role",
      step: 3,
      tip: ["Tip 6: give AI a role and a tone", "គន្លឹះទី ៦៖ ផ្តល់ role និងប្រាប់របៀបនិយាយដល់ AI"],
      message: {
        from: "malis",
        text: ["Where is my car key?! I am worried!", "តើសោរថយន្តរបស់ខ្ញុំនៅឯណា?! ខ្ញុំបារម្ភណាស់!"],
      },
      weak: ["Answer Malis.", "សូមឆ្លើយតបទៅម៉ាលីស។"],
      weakResult: ["Keys are kept according to rule number 4.", "សោត្រូវបានរក្សាទុកតាមច្បាប់ទី ៤។"],
      q: ["What should you tell AI?", "តើអ្នកគួរប្រាប់អ្វីដល់ AI?"],
      a: [
        ["The bank card number of Malis", "លេខកាតធនាគាររបស់ម៉ាលីស"],
        ["That it should write a joke", "ថាវាគួរសរសេររឿងកំប្លែង"],
        ["Who it is, and how it should speak to Malis", "ថាវាជានរណា និងត្រូវនិយាយជាមួយម៉ាលីសបែបណា"],
      ],
      right: 2,
      hint: ["Not yet. Malis is worried. How would a good helper answer? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ម៉ាលីសកំពុងបារម្ភ។ តើជំនួយការល្អនឹងឆ្លើយបែបណា? សូមព្យាយាមម្តងទៀត។"],
      better: ["You are the friendly helper at Rithy's car wash. Malis is worried about the car key. The key is in box 12 at the shop. Answer calmly and politely in two sentences.", "អ្នកជាជំនួយការរួសរាយនៅសេវាលាងរថយន្តរបស់រិទ្ធី។ ម៉ាលីសបារម្ភអំពីសោរថយន្ត។ សោស្ថិតនៅក្នុងប្រអប់លេខ ១២ នៅហាង។ សូមឆ្លើយដោយស្ងប់ស្ងាត់ និងគួរសម ក្នុងពីរប្រយោគ។"],
      betterResult: ["Please do not worry, Malis. Your key is safe in box 12 at our shop.", "សូមកុំបារម្ភ ម៉ាលីស។ សោរបស់អ្នកមានសុវត្ថិភាពនៅក្នុងប្រអប់លេខ ១២ នៅហាងរបស់យើង។"],
      why: ["A role tells AI how to speak. But it still needs the facts: without them, it can make up a box number.", "Role ប្រាប់ AI ពីរបៀបនិយាយ។ ប៉ុន្តែវានៅតែត្រូវការព័ត៌មានពិត៖ បើគ្មានព័ត៌មានទេ វាអាចប្រឌិតលេខប្រអប់បាន។"],
    },
  ],
  repair: {
    title: ["The answer is still not good?", "ចម្លើយនៅតែមិនល្អមែនទេ?"],
    list: [
      ["Say what is wrong and what you want.", "សូមប្រាប់ថាខុសត្រង់ណា និងអ្នកចង់បានអ្វី។"],
      ["Give the information that is missing.", "សូមផ្តល់ព័ត៌មានដែលខ្វះ។"],
      ["Ask AI: \"What do you need to know to do this well?\"", "សូមសួរ AI៖ «តើអ្នកត្រូវដឹងអ្វី ដើម្បីធ្វើការងារនេះឱ្យបានល្អ?»"],
      ["Try, compare and change. The first prompt is almost never the best one.", "សូមសាកល្បង ប្រៀបធៀប និងកែ។ prompt ដំបូងស្ទើរតែមិនដែលល្អបំផុតទេ។"],
    ],
  },
  own: {
    live: true,
    title: ["Now write your own prompt", "ឥឡូវនេះ សូមសរសេរ prompt ផ្ទាល់ខ្លួនរបស់អ្នក"],
    message: {
      from: "rithy",
      text: ["Tomorrow night there will be heavy rain, and we cannot work. Please tell the car owners.", "យប់ស្អែកនឹងមានភ្លៀងខ្លាំង ហើយយើងមិនអាចធ្វើការបានទេ។ សូមប្រាប់ម្ចាស់រថយន្ត។"],
    },
    task: ["Write a prompt for this message. AI answers you. Then change your prompt and compare the two answers.", "សូមសរសេរ prompt សម្រាប់សារនេះ។ AI នឹងឆ្លើយអ្នក។ បន្ទាប់មក សូមកែ prompt របស់អ្នក ហើយប្រៀបធៀបចម្លើយទាំងពីរ។"],
    tips: ["Which tips did you use?", "តើអ្នកបានប្រើគន្លឹះណាខ្លះ?"],
    yai: [
      ["Does AI know who reads this message?", "តើ AI ដឹងថានរណាអានសារនេះទេ?"],
      ["What should a car owner do now? Did you tell AI?", "តើម្ចាស់រថយន្តត្រូវធ្វើអ្វីឥឡូវនេះ? តើអ្នកបានប្រាប់ AI ទេ?"],
      ["Is there something in the answer that you did not say?", "តើមានអ្វីក្នុងចម្លើយដែលអ្នកមិនបានប្រាប់ទេ?"],
    ],
    first: ["My first prompt", "Prompt ដំបូងរបស់ខ្ញុំ"],
    second: ["My better prompt", "Prompt ល្អជាងរបស់ខ្ញុំ"],
    notClaude: ["This answer comes from a free AI. It is not Claude.", "ចម្លើយនេះមកពី AI ឥតគិតថ្លៃ។ វាមិនមែនជា Claude ទេ។"],
    fallback: ["The free AI is busy. Here is an example: \"Good evening! We cannot clean cars tomorrow night because of heavy rain. Please choose another night in the app.\"", "AI ឥតគិតថ្លៃកំពុងរវល់។ នេះជាឧទាហរណ៍៖ «សួស្តី! យើងមិនអាចលាងសម្អាតរថយន្តនៅយប់ស្អែកបានទេ ដោយសារភ្លៀងខ្លាំង។ សូមជ្រើសរើសយប់ផ្សេងក្នុងកម្មវិធី។»"],
  },
};
