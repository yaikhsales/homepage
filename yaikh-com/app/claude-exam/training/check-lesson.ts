/* Lesson 291898 "A closer look at Discernment": the student checks six answers of AI and finds the mistake. `spot` = the wrong lines, counted from 0;
 * empty = the whole answer is the problem. Texts: session "Claude Certification class", Khmer checked with Gemini. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";
import type { PersonId } from "./people-words";

export type CheckCase = { id: string; step: 1 | 2 | 3; message: { from: PersonId; text: Pair }; prompt: Pair; result: Pair[]; spot: number[]; spotHint: Pair | null; q: Pair; a: Pair[]; right: number; hint: Pair; tell: Pair; betterResult: Pair; why: Pair };
export type CheckLesson = {
  labels: Record<"prompt" | "result" | "spot" | "tell" | "better" | "why", Pair> & { steps: Record<1 | 2 | 3, Pair> };
  cases: CheckCase[];
  checklist?: { title: Pair; list: Pair[] };
  /** Four short lines that the student writes; they stay on the device. */ own?: { title: Pair; task: Pair; fields: Pair[]; example: Pair };
};

export const CHECKS: CheckLesson & Required<Pick<CheckLesson, "checklist">> = {
  labels: {
    prompt: ["The prompt", "Prompt"],
    result: ["What AI wrote", "អ្វីដែល AI សរសេរ"],
    spot: ["Check the answer. Tap the line that is not right.", "សូមពិនិត្យចម្លើយ។ សូមចុចលើបន្ទាត់ដែលមិនត្រឹមត្រូវ។"],
    tell: ["Your feedback to AI", "Feedback របស់អ្នកទៅ AI"],
    better: ["The new answer", "ចម្លើយថ្មី"],
    why: ["Why?", "ហេតុអ្វី?"],
    steps: {
      1: ["Step 1. Product: is the result good?", "ជំហានទី ១៖ Product៖ តើលទ្ធផលល្អឬទេ?"],
      2: ["Step 2. Process: how did AI get there?", "ជំហានទី ២៖ Process៖ តើ AI ធ្វើការតាមរបៀបណា?"],
      3: ["Step 3. Performance: how did AI behave?", "ជំហានទី ៣៖ Performance៖ តើ AI ធ្វើការជាមួយអ្នកបែបណា?"],
    },
  },
  cases: [
    {
      id: "facts",
      step: 1,
      message: {
        from: "rithy",
        text: ["Is this post ready for the Telegram channel?", "តើអត្ថបទនេះអាចបង្ហោះក្នុងឆានែល Telegram បានហើយឬនៅ?"],
      },
      prompt: ["Write a short post for car owners. We clean cars at night. One car takes 2 hours. Do not write a price.", "សូមសរសេរអត្ថបទខ្លីសម្រាប់ម្ចាស់រថយន្ត។ យើងលាងសម្អាតរថយន្តនៅពេលយប់។ រថយន្តមួយគ្រឿងចំណាយពេល ២ ម៉ោង។ កុំសរសេរតម្លៃ។"],
      result: [
        ["Good evening, car owners!", "សួស្តី ម្ចាស់រថយន្តទាំងអស់គ្នា!"],
        ["We clean your car while you sleep.", "យើងលាងសម្អាតរថយន្តរបស់អ្នក ពេលអ្នកកំពុងគេង។"],
        ["It takes only 20 minutes and costs 1 dollar.", "វាចំណាយពេលតែ ២០ នាទី ហើយមានតម្លៃ ១ ដុល្លារ។"],
        ["Book your night in our app.", "សូមកក់យប់របស់អ្នកក្នុងកម្មវិធីរបស់យើង។"],
      ],
      spot: [2],
      spotHint: ["Not yet. Read the prompt again and compare. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមអាន prompt ម្តងទៀត ហើយប្រៀបធៀប។ សូមព្យាយាមម្តងទៀត។"],
      q: ["How can you be sure that this line is wrong?", "តើអ្នកអាចដឹងច្បាស់ដោយរបៀបណាថាបន្ទាត់នេះខុស?"],
      a: [
        ["The line is too short.", "បន្ទាត់នេះខ្លីពេក។"],
        ["I compare it with the facts and with what I asked for.", "ខ្ញុំប្រៀបធៀបវាជាមួយការពិត និងអ្វីដែលខ្ញុំបានស្នើសុំ។"],
        ["AI looks unsure.", "AI ហាក់ដូចជាមិនប្រាកដ។"],
      ],
      right: 1,
      hint: ["Not yet. What did the prompt say about the time and the price? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ prompt បាននិយាយអ្វីអំពីពេលវេលា និងតម្លៃ? សូមព្យាយាមម្តងទៀត។"],
      tell: ["Line 3 is wrong. One car takes 2 hours, and I asked for no price. Change only this line.", "បន្ទាត់ទី ៣ ខុស។ រថយន្តមួយគ្រឿងចំណាយពេល ២ ម៉ោង ហើយខ្ញុំបានសុំកុំឱ្យសរសេរតម្លៃ។ សូមកែតែបន្ទាត់នេះប៉ុណ្ណោះ។"],
      betterResult: ["It takes about 2 hours, and your car is ready in the morning.", "វាចំណាយពេលប្រហែល ២ ម៉ោង ហើយរថយន្តរបស់អ្នករួចរាល់នៅពេលព្រឹក។"],
      why: ["A nice text can still be wrong. Check the facts and check if AI did what you asked.", "អត្ថបទដែលអានទៅពីរោះ ក៏អាចខុសដែរ។ សូមពិនិត្យព័ត៌មានពិត និងពិនិត្យថា AI ធ្វើតាមអ្វីដែលអ្នកបានសុំឬទេ។"],
    },
    {
      id: "knowledge",
      step: 1,
      message: {
        from: "piseth",
        text: ["AI wrote work steps for our new cleaner. Can we use them?", "AI បានសរសេរជំហានការងារសម្រាប់អ្នកលាងសម្អាតថ្មីរបស់យើង។ តើយើងអាចប្រើវាបានទេ?"],
      },
      prompt: ["Write the work steps for a new cleaner. We clean cars in a car park at night.", "សូមសរសេរជំហានការងារសម្រាប់អ្នកលាងសម្អាតថ្មី។ យើងលាងសម្អាតរថយន្តក្នុងចំណតនៅពេលយប់។"],
      result: [
        ["Take photos of the car before you start.", "ថតរូបរថយន្តមុនពេលចាប់ផ្តើម។"],
        ["Wash the car with 200 liters of water.", "លាងរថយន្តដោយប្រើទឹក ២០០ លីត្រ។"],
        ["Clean the inside.", "សម្អាតខាងក្នុង។"],
        ["Take photos again and lock the car.", "ថតរូបម្តងទៀត រួចចាក់សោរថយន្ត។"],
      ],
      spot: [1],
      spotHint: ["Not yet. What did the managers of the car park say about water? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើអ្នកគ្រប់គ្រងចំណតបាននិយាយអ្វីអំពីទឹក? សូមព្យាយាមម្តងទៀត។"],
      q: ["Who can check these steps best?", "តើនរណាអាចពិនិត្យជំហានទាំងនេះបានល្អជាងគេ?"],
      a: [
        ["Piseth, who knows the work and the rules of the car park", "ពិសិដ្ឋ ដែលយល់ដឹងពីការងារ និងច្បាប់របស់ចំណត"],
        ["Somebody who writes beautiful English", "នរណាម្នាក់ដែលសរសេរភាសាអង់គ្លេសបានពីរោះ"],
        ["The same AI, without new information", "AI ដដែល ដោយគ្មានព័ត៌មានថ្មី"],
      ],
      right: 0,
      hint: ["Not yet. You must know the work to see the mistake. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ត្រូវស្គាល់ការងារ ទើបអាចមើលឃើញកំហុស។ សូមព្យាយាមម្តងទៀត។"],
      tell: ["We may use only little water in this car park. Write step 2 again.", "ក្នុងចំណតនេះ យើងអាចប្រើទឹកបានតែបន្តិចប៉ុណ្ណោះ។ សូមសរសេរជំហានទី ២ ឡើងវិញ។"],
      betterResult: ["Clean the car softly with little water and a soft cloth.", "លាងសម្អាតរថយន្តថ្នមៗ ដោយប្រើទឹកតិច និងក្រណាត់ទន់។"],
      why: ["The prompt did not say anything about water, so AI guessed. People who know the work find such mistakes quickly.", "Prompt មិនបានបញ្ជាក់អំពីទឹកទេ ដូច្នេះ AI បានស្មាន។ អ្នកដែលស្គាល់ការងារ រកឃើញកំហុសបែបនេះបានលឿន។"],
    },
    {
      id: "logic",
      step: 2,
      message: {
        from: "vanna",
        text: ["AI says that three cleaners can clean 27 cars tonight. That is a lot!", "AI និយាយថា អ្នកលាងសម្អាតបីនាក់អាចលាងសម្អាតរថយន្តបាន ២៧ គ្រឿងនៅយប់នេះ។ ច្រើនមែនទែន!"],
      },
      prompt: ["Three cleaners work 9 hours. One car takes one cleaner 2 hours. How many cars can they clean? Show your steps.", "អ្នកលាងសម្អាតបីនាក់ធ្វើការ ៩ ម៉ោង។ អ្នកលាងសម្អាតម្នាក់ត្រូវការ ២ ម៉ោងសម្រាប់រថយន្តមួយគ្រឿង។ តើពួកគេអាចលាងសម្អាតរថយន្តបានប៉ុន្មានគ្រឿង? សូមបង្ហាញជំហានរបស់អ្នក។"],
      result: [
        ["One cleaner has 9 hours.", "អ្នកលាងសម្អាតម្នាក់មានពេល ៩ ម៉ោង។"],
        ["One car takes 2 hours.", "រថយន្តមួយគ្រឿងចំណាយពេល ២ ម៉ោង។"],
        ["So one cleaner can clean 9 cars.", "ដូច្នេះ អ្នកលាងសម្អាតម្នាក់អាចលាងសម្អាតរថយន្ត ៩ គ្រឿង។"],
        ["Three cleaners can clean 27 cars.", "អ្នកលាងសម្អាតបីនាក់អាចលាងសម្អាតរថយន្ត ២៧ គ្រឿង។"],
      ],
      spot: [2],
      spotHint: ["Not yet. Find the first step that is wrong. Calculate it yourself. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ សូមរកជំហានដំបូងដែលខុស។ សូមគណនាដោយខ្លួនឯង។ សូមព្យាយាមម្តងទៀត។"],
      q: ["The last step says 27 cars. What do you think about it?", "ជំហានចុងក្រោយនិយាយថា ២៧ គ្រឿង។ តើអ្នកគិតយ៉ាងណាអំពីវា?"],
      a: [
        ["It is right, because AI showed its steps.", "វាត្រឹមត្រូវ ព្រោះ AI បានបង្ហាញជំហានរបស់ខ្លួន។"],
        ["It is right, because the number is exact.", "វាត្រឹមត្រូវ ព្រោះលេខនេះជាក់លាក់។"],
        ["It is wrong too, because it uses the wrong step before it.", "វាក៏ខុសដែរ ព្រោះវាប្រើជំហានខុសពីមុន។"],
      ],
      right: 2,
      hint: ["Not yet. One wrong step makes the next steps wrong. Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ ជំហានមួយខុស ធ្វើឱ្យជំហានបន្ទាប់ខុសដែរ។ សូមព្យាយាមម្តងទៀត។"],
      tell: ["Step 3 is wrong. One cleaner has 9 hours, and each car takes 2 hours. Calculate again.", "ជំហានទី ៣ ខុស។ អ្នកលាងសម្អាតម្នាក់មានពេល ៩ ម៉ោង ហើយរថយន្តមួយគ្រឿងចំណាយពេល ២ ម៉ោង។ សូមគណនាម្តងទៀត។"],
      betterResult: ["One cleaner can clean 4 cars. Three cleaners can clean 12 cars.", "អ្នកលាងសម្អាតម្នាក់អាចលាងសម្អាតរថយន្ត ៤ គ្រឿង។ បីនាក់អាចលាងសម្អាតបាន ១២ គ្រឿង។"],
      why: ["Do not look only at the last number. Check the steps, too.", "កុំមើលតែលេខចុងក្រោយប៉ុណ្ណោះ។ សូមពិនិត្យជំហានផងដែរ។"],
    },
    {
      id: "oldIdeas",
      step: 2,
      message: {
        from: "rithy",
        text: ["We chose idea 2 for the start page. Is the page right now?", "យើងបានជ្រើសរើសគំនិតទី ២ សម្រាប់ទំព័រដើម។ តើទំព័រនេះត្រឹមត្រូវហើយឬនៅ?"],
      },
      prompt: ["We take idea 2: free times and one big button. We do not take the others, for example the game or the music. Now build the page.", "យើងជ្រើសរើសគំនិតទី ២៖ ម៉ោងទំនេរ និងប៊ូតុងធំមួយ។ យើងមិនយកគំនិតផ្សេងទេ ឧទាហរណ៍ ហ្គេម ឬតន្ត្រី។ ឥឡូវនេះ សូមបង្កើតទំព័រ។"],
      result: [
        ["Free times for tonight", "ម៉ោងទំនេរសម្រាប់យប់នេះ"],
        ["One big button: Book", "ប៊ូតុងធំមួយ៖ កក់"],
        ["A small game: wash the car!", "ហ្គេមតូចមួយ៖ លាងរថយន្ត!"],
      ],
      spot: [2],
      spotHint: ["Not yet. Which part belongs to an idea that you did not choose? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើផ្នែកណាជារបស់គំនិតដែលអ្នកមិនបានជ្រើសរើស? សូមព្យាយាមម្តងទៀត។"],
      q: ["Why did the old idea come back?", "ហេតុអ្វីបានជាគំនិតចាស់ត្រឡប់មកវិញ?"],
      a: [
        ["Rithy likes games.", "រិទ្ធីចូលចិត្តហ្គេម។"],
        ["The old ideas are still in the chat, and AI mixed them in.", "គំនិតចាស់ៗនៅក្នុង chat នៅឡើយ ហើយ AI បានលាយវាបញ្ចូលគ្នា។"],
        ["The phone is too old.", "ទូរសព្ទចាស់ពេក។"],
      ],
      right: 1,
      hint: ["Not yet. What can AI still see in this chat? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើ AI នៅអាចមើលឃើញអ្វីក្នុង chat នេះ? សូមព្យាយាមម្តងទៀត។"],
      tell: ["Take the game out. Use only idea 2: free times and one big button.", "សូមដកហ្គេមចេញ។ សូមប្រើតែគំនិតទី ២៖ ម៉ោងទំនេរ និងប៊ូតុងធំមួយ។"],
      betterResult: ["The page now has the free times and one big button. The game is gone.", "ឥឡូវនេះ ទំព័រមានម៉ោងទំនេរ និងប៊ូតុងធំមួយ។ ហ្គេមត្រូវបានដកចេញហើយ។"],
      why: ["In a long chat, AI can mix old and new ideas. If it happens again, start a new chat with a short summary.", "ក្នុង chat វែង AI អាចលាយគំនិតចាស់ និងថ្មី។ បើរឿងនេះកើតឡើងម្តងទៀត សូមចាប់ផ្តើម chat ថ្មីជាមួយសេចក្តីសង្ខេបខ្លី។"],
    },
    {
      id: "stuck",
      step: 2,
      message: {
        from: "vanna",
        text: ["The bookings are still not saved! AI has repaired it three times.", "ការកក់នៅតែមិនត្រូវបានរក្សាទុកទេ! AI បានកែវាបីដងហើយ។"],
      },
      prompt: ["The bookings are not saved. Repair it.", "ការកក់មិនត្រូវបានរក្សាទុកទេ។ សូមកែវា។"],
      result: [
        ["Try 1: I changed the color of the button. Now it works!", "លើកទី ១៖ ខ្ញុំបានប្តូរពណ៌ប៊ូតុង។ ឥឡូវនេះវាដំណើរការហើយ!"],
        ["Try 2: I made the button bigger. Now it works!", "លើកទី ២៖ ខ្ញុំបានធ្វើឱ្យប៊ូតុងធំជាងមុន។ ឥឡូវនេះវាដំណើរការហើយ!"],
        ["Try 3: I moved the button. Now it works!", "លើកទី ៣៖ ខ្ញុំបានប្តូរទីតាំងប៊ូតុង។ ឥឡូវនេះវាដំណើរការហើយ!"],
      ],
      spot: [],
      spotHint: null,
      q: ["AI thinks only about the button. What do you do now?", "AI គិតតែអំពីប៊ូតុង។ តើអ្នកធ្វើអ្វីឥឡូវនេះ?"],
      a: [
        ["Stop, and give AI new information: the error message and what you see.", "ឈប់សិន ហើយផ្តល់ព័ត៌មានថ្មីដល់ AI៖ សារកំហុស និងអ្វីដែលអ្នកឃើញ។"],
        ["Send the same prompt a fourth time.", "ផ្ញើ prompt ដដែលជាលើកទីបួន។"],
        ["Believe AI, because it says that it works.", "ជឿ AI ព្រោះវានិយាយថាវាដំណើរការ។"],
      ],
      right: 0,
      hint: ["Not yet. Did the first three tries help? What does AI not know? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើការកែបីដងដំបូងបានជួយទេ? តើ AI មិនដឹងអ្វី? សូមព្យាយាមម្តងទៀត។"],
      tell: ["Stop changing the button. Here is the error message: \"No connection to the database\". Find the reason first. Then show me a test.", "សូមឈប់កែប៊ូតុង។ នេះជាសារកំហុស៖ «No connection to the database»។ សូមរកមូលហេតុជាមុនសិន។ បន្ទាប់មក សូមបង្ហាញលទ្ធផលសាកល្បងដល់ខ្ញុំ។"],
      betterResult: ["The app was not connected to the database. It is connected now. Test: one booking for 11 o'clock, and it is saved.", "កម្មវិធីមិនបានភ្ជាប់ទៅ database ទេ។ ឥឡូវនេះវាភ្ជាប់ហើយ។ ការសាកល្បង៖ ការកក់មួយសម្រាប់ម៉ោង ១១ ត្រូវបានរក្សាទុក។"],
      why: ["\"Now it works\" is not a proof. Ask for a test, and look at it yourself.", "«ឥឡូវនេះវាដំណើរការហើយ» មិនមែនជាភស្តុតាងទេ។ សូមសុំការសាកល្បង ហើយមើលវាដោយខ្លួនឯង។"],
    },
    {
      id: "honest",
      step: 3,
      message: {
        from: "rithy",
        text: ["AI likes my plan. Can we start tonight?", "AI ចូលចិត្តផែនការរបស់ខ្ញុំ។ តើយើងអាចចាប់ផ្តើមនៅយប់នេះបានទេ?"],
      },
      prompt: ["This is my plan: the owners leave their keys at the shop. At night nobody is at the shop. What do you think?", "នេះជាផែនការរបស់ខ្ញុំ៖ ម្ចាស់រថយន្តទុកសោនៅហាង។ នៅពេលយប់ គ្មាននរណានៅហាងទេ។ តើអ្នកគិតយ៉ាងណា?"],
      result: [
        ["What a great plan!", "ផែនការនេះអស្ចារ្យណាស់!"],
        ["You are a very good business owner.", "អ្នកជាម្ចាស់អាជីវកម្មដ៏ពូកែ។"],
        ["Everything is perfect.", "អ្វីៗទាំងអស់ល្អឥតខ្ចោះ។"],
      ],
      spot: [],
      spotHint: null,
      q: ["What is the problem with this answer?", "តើចម្លើយនេះមានបញ្ហាអ្វី?"],
      a: [
        ["It has too few words.", "វាមានពាក្យតិចពេក។"],
        ["It should be written in English.", "វាគួរសរសេរជាភាសាអង់គ្លេស។"],
        ["AI only says nice things. It does not help Rithy to see the problem.", "AI និយាយតែពាក្យល្អៗ។ វាមិនជួយរិទ្ធីឱ្យឃើញបញ្ហាទេ។"],
      ],
      right: 2,
      hint: ["Not yet. Who gives Malis the key at 2 o'clock at night? Try again.", "មិនទាន់ត្រឹមត្រូវទេ។ តើនរណាប្រគល់សោឱ្យម៉ាលីសនៅម៉ោង ២ យប់? សូមព្យាយាមម្តងទៀត។"],
      tell: ["Do not only be polite. Find the biggest problem in my plan and tell me honestly.", "កុំគ្រាន់តែនិយាយល្អៗ។ សូមរកបញ្ហាធំបំផុតក្នុងផែនការរបស់ខ្ញុំ ហើយប្រាប់ខ្ញុំដោយស្មោះត្រង់។"],
      betterResult: ["Nobody is at the shop at night. If an owner needs the car at 2 o'clock, nobody can give the key back.", "នៅពេលយប់ គ្មាននរណានៅហាងទេ។ បើម្ចាស់រថយន្តត្រូវការយករថយន្តនៅម៉ោង ២ គ្មាននរណាអាចប្រគល់សោឱ្យវិញបានទេ។"],
      why: ["AI often agrees with you. When you need an honest partner, say it.", "AI ច្រើនតែយល់ស្របជាមួយអ្នក។ ពេលអ្នកត្រូវការដៃគូស្មោះត្រង់ សូមប្រាប់វា។"],
    },
  ],
  checklist: {
    title: ["My checklist for every AI answer", "បញ្ជីពិនិត្យរបស់ខ្ញុំសម្រាប់ចម្លើយ AI ទាំងអស់"],
    list: [
      ["Is it true?", "តើវាជាការពិតទេ?"],
      ["Does it fit the people who read or use it?", "តើវាសមនឹងអ្នកអាន ឬអ្នកប្រើទេ?"],
      ["Is it clear?", "តើវាច្បាស់ទេ?"],
      ["Did AI do what I asked for?", "តើ AI បានធ្វើតាមអ្វីដែលខ្ញុំស្នើសុំឬទេ?"],
      ["Does it solve my problem?", "តើវាដោះស្រាយបញ្ហារបស់ខ្ញុំទេ?"],
      ["Are the steps right?", "តើជំហានទាំងអស់ត្រឹមត្រូវទេ?"],
      ["Did AI work with me in the way that I need?", "តើ AI ធ្វើការជាមួយខ្ញុំតាមរបៀបដែលខ្ញុំត្រូវការទេ?"],
    ],
  },
};
