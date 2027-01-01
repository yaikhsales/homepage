/* Lesson 287725 "Making a request" as a practice (Gamini, 2027-01-01: "on the left side the chat will tell you, now you copy this one to here … and it
 * can see the result"). Three towers, the form for every lesson with code ("Even zero
 * knowledge of coding"): Yai tells, the student does it in a pretend editor, the result stands on the right. Nothing really runs: `shows` = what each cell shows in this step.
 * Facts: platform.claude.com/docs, 2027-01-01 (Claude Sonnet 4 is retired; Claude Sonnet 5.6 answers with a thinking block before the text). The answers
 * and the numbers of tokens are invented. Texts: session "Claude Certification class", Khmer checked with Gemini. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";
import type { KeyChoice } from "./key-lesson";

export type Part = "content" | "model" | "role" | "stop_reason" | "usage" | "ThinkingBlock";
export type Show = { text: string; error?: boolean };
export type RequestStep = {
  id: string; say: Pair[]; /** On a phone the editor stands below the chat, not on the right. */ sayPhone?: Pair[]; see?: Pair; help?: Pair; /** Malis's phone shows the last result. */ phone?: boolean;
  do: { type: "newFile"; name: string; /** To paste in the new file. */ text?: string } | { type: "file"; file: string; text: string } | { type: "cell"; cell: number; code: string }
    | { type: "edit"; cell: number; from: string; to: string; run: number[] } | { type: "choose"; choices: KeyChoice[] };
  /** For "cell" and "edit": one for each cell that runs, in this order. */ shows?: Show[];
};
export type RequestLesson = {
  /** In place of `about`, on a phone. */ aboutPhone: Pair; notReal: Pair; /** Left, middle, right. */ towers: Pair[];
  /** The output before the first run, and while a request is on its way. */ screen: Record<"wait" | "go" | "back" | "code" | "nothing" | "tap", Pair>;
  /** What a click on a part of the response says. */ parts: Record<Part, Pair>; labels: Record<"files" | "newFile" | "copy" | "paste" | "run" | "rename" | "make" | "wrongName" | "unknown" | "restore" | "order" | "change" | "into" | "phone" | "again", Pair>;
  stages: { id: string; title: Pair; steps: RequestStep[] }[]; done: Pair;
};

/** "{practiceKey}" in a text stands for the key that the page makes. */
export const REQUEST_LESSON: RequestLesson = {
  aboutPhone: ["Today you send your first question from code to Claude. You do not need to know programming. Yai tells you in the chat what to do, and you do it in the editor below, one small step at a time.", "ថ្ងៃនេះ អ្នកនឹងផ្ញើសំណួរដំបូងពីកូដទៅ Claude។ អ្នកមិនចាំបាច់ចេះសរសេរកម្មវិធីទេ។ Yai ប្រាប់អ្នកក្នុង chat ថាត្រូវធ្វើអ្វី ហើយអ្នកធ្វើវាក្នុងកម្មវិធីសរសេរកូដនៅខាងក្រោម ម្តងមួយជំហានតូច។"],
  notReal: ["This is a practice editor from Texlink. The key is not real, and the answers are prepared. It costs nothing.", "នេះជាកម្មវិធីសរសេរកូដសម្រាប់អនុវត្តរបស់ Texlink។ Key នេះមិនមែនជា key ពិតទេ ហើយចម្លើយត្រូវបានរៀបចំទុកជាមុន។ វាឥតគិតថ្លៃ។"],
  towers: [
    ["Yai tells you", "Yai ប្រាប់អ្នក"],
    ["You do it", "អ្នកអនុវត្តតាម"],
    ["What happens", "អ្វីដែលកើតឡើង"],
  ],
  screen: {
    wait: ["The result appears here.", "លទ្ធផលនឹងបង្ហាញនៅទីនេះ។"],
    go: ["Your request goes to Claude…", "Request របស់អ្នកកំពុងត្រូវបានផ្ញើទៅ Claude…"],
    back: ["The answer comes back…", "ចម្លើយកំពុងត្រឡប់មកវិញ…"],
    code: ["Your code", "កូដរបស់អ្នក"],
    nothing: ["No text appears. This is fine.", "គ្មានអត្ថបទបង្ហាញទេ។ នេះមិនមែនជាបញ្ហាទេ។"],
    tap: ["Click a part of the response to read what it means.", "សូមចុចលើផ្នែកណាមួយនៃ response ដើម្បីអានអត្ថន័យរបស់វា។"],
  },
  parts: {
    content: ["The answer of Claude. This is the part for the customer.", "ចម្លើយរបស់ Claude។ នេះជាផ្នែកសម្រាប់អតិថិជន។"],
    model: ["Which Claude answered.", "ម៉ូដែល Claude មួយណាដែលបានឆ្លើយ។"],
    role: ["Who wrote this message. \"assistant\" is Claude.", "នរណាបានសរសេរសារនេះ។ «assistant» គឺ Claude។"],
    stop_reason: ["Why Claude stopped. \"end_turn\" means finished, \"max_tokens\" means cut.", "មូលហេតុដែល Claude ឈប់។ «end_turn» មានន័យថាចប់ «max_tokens» មានន័យថាត្រូវបានកាត់។"],
    usage: ["How many tokens went in and came out. This is what you pay for.", "ចំនួន token ដែលចូល និងចេញ។ នេះជាផ្នែកដែលអ្នកត្រូវបង់ប្រាក់។"],
    ThinkingBlock: ["Claude was thinking before it answered. The customer does not see this.", "Claude បានគិតមុនពេលឆ្លើយ។ អតិថិជនមិនឃើញផ្នែកនេះទេ។"],
  },
  labels: {
    files: ["Files", "ឯកសារ"],
    newFile: ["New file", "ឯកសារថ្មី"],
    copy: ["Copy", "ចម្លង"],
    paste: ["Paste here", "បិទភ្ជាប់ទីនេះ"],
    run: ["Run", "ដំណើរការ"],
    rename: ["Give it a name", "ដាក់ឈ្មោះឱ្យវា"],
    make: ["Make the file", "បង្កើតឯកសារ"],
    wrongName: ["Not quite this name.", "ឈ្មោះមិនទាន់ត្រឹមត្រូវទេ។"],
    unknown: ["This practice knows only the code of this step. Copy it and paste it again.", "លំហាត់នេះស្គាល់តែកូដសម្រាប់ជំហាននេះប៉ុណ្ណោះ។ សូមចម្លងវា ហើយបិទភ្ជាប់ម្តងទៀត។"],
    restore: ["Put the code of this step back", "ដាក់កូដសម្រាប់ជំហាននេះវិញ"],
    order: ["Now run the cells in this order: {x}", "ឥឡូវនេះ សូមដំណើរការ cell តាមលំដាប់នេះ៖ {x}"],
    change: ["Change this", "ប្តូរអត្ថបទនេះ"],
    into: ["to this", "ទៅជាអត្ថបទនេះ"],
    phone: ["Malis's phone", "ទូរសព្ទរបស់ម៉ាលីស"],
    again: ["Start again", "ចាប់ផ្តើមម្តងទៀត"],
  },
  stages: [
    {
      id: "setup",
      title: ["1. Prepare the kitchen", "១. រៀបចំផ្ទះបាយ"],
      steps: [
        {
          id: "notebook",
          say: [
            ["Hello! Your editor is in the middle. It is empty. Press \"New file\" and give the file this name.", "សួស្តី! កម្មវិធីសរសេរកូដរបស់អ្នកនៅកណ្តាល។ វាមិនទាន់មានអ្វីទេ។ សូមចុច «ឯកសារថ្មី» ហើយដាក់ឈ្មោះនេះឱ្យឯកសារ។"],
          ],
          sayPhone: [
            ["Hello! Your editor is below. It is empty. Press \"New file\" and give the file this name.", "សួស្តី! កម្មវិធីសរសេរកូដរបស់អ្នកនៅខាងក្រោម។ វាមិនទាន់មានអ្វីទេ។ សូមចុច «ឯកសារថ្មី» ហើយដាក់ឈ្មោះនេះឱ្យឯកសារ។"],
          ],
          do: {
            type: "newFile",
            name: "first_request.ipynb",
          },
          see: ["A notebook with empty cells opens. The ending .ipynb tells the computer: this is a notebook.", "Notebook ដែលមាន cell ទទេបានបើកហើយ។ កន្ទុយ .ipynb ប្រាប់កុំព្យូទ័រថា នេះជា notebook។"],
          help: ["Copy the name exactly, also the dot and the letters after it.", "សូមចម្លងឈ្មោះឱ្យដូចបេះបិទ រួមទាំងចំណុច និងអក្សរនៅខាងក្រោយវា។"],
        },
        {
          id: "install",
          say: [
            ["Now bring the tools into the kitchen. Copy this line, paste it in cell 1, and run the cell.", "ឥឡូវនេះ យកឧបករណ៍ចូលផ្ទះបាយ។ ចម្លងបន្ទាត់នេះ បិទភ្ជាប់វាក្នុង cell ១ ហើយដំណើរការ cell នោះ។"],
          ],
          do: {
            type: "cell",
            cell: 1,
            code: "%pip install \"anthropic<1\" python-dotenv",
          },
          shows: [
            {
              text: "Successfully installed anthropic python-dotenv",
            },
          ],
          see: ["Two packages are installed: \"anthropic\" talks to Claude, and \"python-dotenv\" reads the secret file. The \"<1\" means: an older version, the same as in the course.", "Package ពីរត្រូវបានដំឡើង៖ «anthropic» ប្រើសម្រាប់ទាក់ទង Claude ហើយ «python-dotenv» អានឯកសារសម្ងាត់។ សញ្ញា «<1» មានន័យថា៖ កំណែចាស់ជាង ដូចក្នុងវគ្គសិក្សា។"],
        },
      ],
    },
    {
      id: "key",
      title: ["2. Hide the key", "២. លាក់ key"],
      steps: [
        {
          id: "env",
          say: [
            ["The key needs a secret place. Make one more new file. Its name is strange: it begins with a dot.", "Key ត្រូវការកន្លែងសម្ងាត់។ សូមបង្កើតឯកសារថ្មីមួយទៀត។ ឈ្មោះរបស់វាចម្លែកបន្តិច៖ វាចាប់ផ្តើមដោយចំណុច។"],
          ],
          do: {
            type: "newFile",
            name: ".env",
          },
          see: ["An empty secret file.", "ឯកសារសម្ងាត់ទទេមួយ។"],
          help: ["The name is only .env, with the dot and with nothing after it. The code looks for exactly this name.", "ឈ្មោះគឺ .env ប៉ុណ្ណោះ ដោយមានចំណុច និងគ្មានអ្វីនៅខាងក្រោយ។ កូដស្វែងរកឈ្មោះនេះឱ្យដូចបេះបិទ។"],
        },
        {
          id: "putkey",
          say: [
            ["Here is your practice key. Copy the whole line and paste it in the file .env.", "នេះជា key សម្រាប់អនុវត្តរបស់អ្នក។ សូមចម្លងបន្ទាត់ទាំងមូល ហើយបិទភ្ជាប់វាក្នុងឯកសារ .env។"],
          ],
          do: {
            type: "file",
            file: ".env",
            text: "ANTHROPIC_API_KEY=\"{practiceKey}\"",
          },
          see: ["The name on the left must be exactly like this, in big letters. The SDK looks for this name.", "ឈ្មោះនៅខាងឆ្វេងត្រូវតែដូចនេះបេះបិទ ជាអក្សរធំ។ SDK ស្វែងរកឈ្មោះនេះ។"],
        },
        {
          id: "gitignore",
          say: [
            ["Do you remember Vanna? The key was on GitHub. Make a third file, so that this does not happen to you.", "តើអ្នកនៅចាំវណ្ណាទេ? Key ធ្លាប់នៅលើ GitHub។ សូមបង្កើតឯកសារទីបី ដើម្បីកុំឱ្យរឿងនេះកើតឡើងលើអ្នក។"],
            ["Then paste this one word in it.", "បន្ទាប់មក សូមបិទភ្ជាប់ពាក្យមួយនេះក្នុងនោះ។"],
          ],
          do: {
            type: "newFile",
            name: ".gitignore",
            text: ".env",
          },
          see: ["This is a list for Git: never upload these files. The file .env is now on the list.", "នេះជាបញ្ជីសម្រាប់ Git៖ កុំបង្ហោះឯកសារទាំងនេះជាដាច់ខាត។ ឥឡូវនេះ ឯកសារ .env ស្ថិតនៅក្នុងបញ្ជីហើយ។"],
          help: ["The name is .gitignore, with the dot and in one word.", "ឈ្មោះគឺ .gitignore ដោយមានចំណុច និងសរសេរជាប់គ្នា។"],
        },
        {
          id: "load",
          say: [
            ["Go back to the notebook. Paste this in cell 2 and run it. It takes the key out of the secret file.", "ត្រឡប់ទៅ notebook វិញ។ បិទភ្ជាប់នេះក្នុង cell ២ ហើយដំណើរការវា។ វាយក key ចេញពីឯកសារសម្ងាត់។"],
          ],
          do: {
            type: "cell",
            cell: 2,
            code: "from dotenv import load_dotenv\n\nload_dotenv()",
          },
          shows: [
            {
              text: "True",
            },
          ],
          see: ["\"True\" means: the file was found. The key itself is not shown. Good!", "«True» មានន័យថា រកឃើញឯកសារហើយ។ Key ផ្ទាល់មិនត្រូវបានបង្ហាញទេ។ ល្អណាស់!"],
        },
      ],
    },
    {
      id: "ask",
      title: ["3. Ask Claude", "៣. សួរ Claude"],
      steps: [
        {
          id: "client",
          say: [
            ["Open the line to Claude. Paste this in cell 3 and run it. The model name is the one from the video.", "បើកខ្សែទៅ Claude។ បិទភ្ជាប់នេះក្នុង cell ៣ ហើយដំណើរការវា។ ឈ្មោះម៉ូដែលគឺដូចក្នុងវីដេអូ។"],
          ],
          do: {
            type: "cell",
            cell: 3,
            code: "from anthropic import Anthropic\n\nclient = Anthropic()\nmodel = \"claude-sonnet-4-20250514\"",
          },
          shows: [
            {
              text: "",
            },
          ],
          see: ["Nothing appears, and that is fine. The line is open, but nobody has asked anything yet.", "គ្មានអ្វីបង្ហាញទេ ហើយនេះជារឿងធម្មតា។ ខ្សែបានបើកហើយ ប៉ុន្តែមិនទាន់មាននរណាសួរអ្វីនៅឡើយទេ។"],
        },
        {
          id: "first",
          say: [
            ["Now the big moment. Paste this in cell 4 and run it. You ask Claude the question of Malis.", "ឥឡូវនេះជាពេលសំខាន់។ បិទភ្ជាប់នេះក្នុង cell ៤ ហើយដំណើរការវា។ អ្នកសួរ Claude នូវសំណួររបស់ម៉ាលីស។"],
          ],
          do: {
            type: "cell",
            cell: 4,
            code: "message = client.messages.create(\n    model=model,\n    max_tokens=1000,\n    messages=[\n        {\n            \"role\": \"user\",\n            \"content\": \"You answer for a night car wash. \"\n                       \"A customer asks: Can you wash my car tonight?\",\n        }\n    ],\n)\nmessage",
          },
          shows: [
            {
              text: "NotFoundError: Error code: 404 - {'type': 'error', 'error': {'type': 'not_found_error', 'message': 'model: claude-sonnet-4-20250514'}}",
              error: true,
            },
          ],
          see: ["Red text! Do not worry. Every developer sees this often. Read the last words.", "អត្ថបទពណ៌ក្រហម! កុំបារម្ភ។ អ្នកសរសេរកូដគ្រប់រូបជួបរឿងនេះជាញឹកញាប់។ សូមអានពាក្យចុងក្រោយ។"],
        },
        {
          id: "why",
          say: [
            ["What does the red text tell you?", "តើអត្ថបទពណ៌ក្រហមប្រាប់អ្នកអ្វី?"],
          ],
          do: {
            type: "choose",
            choices: [
              { label: ["The key is wrong", "Key ខុស"], go: false,
                then: ["With a wrong key the number is 401 and the text speaks of \"authentication\". Look again: which word stands after \"message\"?", "បើ key ខុស លេខគឺ 401 ហើយអត្ថបទបង្ហាញពាក្យ «authentication»។ សូមមើលម្តងទៀត៖ តើពាក្យអ្វីនៅបន្ទាប់ពី «message»?"] },
              { label: ["This model is not there any more", "ម៉ូដែលនេះលែងមានហើយ"], go: true,
                then: ["Right. 404 means \"not found\". The video is older, and Claude Sonnet 4 is retired now. Models change, so the name stands in one place only.", "ត្រូវហើយ។ 404 មានន័យថា «រកមិនឃើញ»។ វីដេអូនេះចាស់ជាងមុន ហើយឥឡូវនេះ Claude Sonnet 4 លែងមានហើយ។ ម៉ូដែលផ្លាស់ប្តូរ ដូច្នេះឈ្មោះវាមានតែនៅកន្លែងមួយប៉ុណ្ណោះ។"] },
              { label: ["The internet is broken", "អ៊ីនធឺណិតខូច"], go: false,
                then: ["Without internet there is no answer at all. Here somebody answered: \"not found\".", "បើគ្មានអ៊ីនធឺណិត នឹងគ្មានចម្លើយទាល់តែសោះ។ នៅទីនេះមានចម្លើយមកថា៖ «រកមិនឃើញ»។"] },
            ],
          },
        },
        {
          id: "haiku",
          say: [
            ["Change only the model name in cell 3. Then run cell 3, and after it cell 4.", "សូមប្តូរតែឈ្មោះម៉ូដែលក្នុង cell ៣។ បន្ទាប់មក ដំណើរការ cell ៣ រួច cell ៤។"],
          ],
          do: {
            type: "edit",
            cell: 3,
            from: "claude-sonnet-4-20250514",
            to: "claude-haiku-4-5",
            run: [3, 4],
          },
          shows: [
            {
              text: "",
            },
            {
              text: "Message(\n  content=[TextBlock(text='Yes, we can wash your car tonight! What time is good for you?', type='text')],\n  model='claude-haiku-4-5',\n  role='assistant',\n  stop_reason='end_turn',\n  usage=Usage(input_tokens=29, output_tokens=17))",
            },
          ],
          see: ["Claude answered your code! It brings back a whole package: the text, the model, why it stopped, and the tokens you pay for.", "Claude បានឆ្លើយតបទៅកូដរបស់អ្នក! វាបញ្ជូនកញ្ចប់ទាំងមូលត្រឡប់មកវិញ៖ អត្ថបទ ម៉ូដែល មូលហេតុដែលវាឈប់ និង token ដែលអ្នកត្រូវបង់ប្រាក់។"],
          help: ["Still red? You changed the name, but the notebook does not know it yet. Run cell 3 first, then cell 4.", "នៅតែក្រហម? អ្នកបានប្តូរឈ្មោះហើយ ប៉ុន្តែ notebook មិនទាន់ដឹងទេ។ សូមដំណើរការ cell ៣ ជាមុន បន្ទាប់មក cell ៤។"],
        },
        {
          id: "text",
          say: [
            ["Malis does not want to read all this. Paste this in cell 5 and run it. It takes only the text out of the package.", "ម៉ាលីសមិនចង់អានទាំងអស់នេះទេ។ បិទភ្ជាប់នេះក្នុង cell ៥ ហើយដំណើរការវា។ វាយកតែអត្ថបទចេញពីកញ្ចប់។"],
          ],
          do: {
            type: "cell",
            cell: 5,
            code: "for block in message.content:\n    if block.type == \"text\":\n        print(block.text)",
          },
          shows: [
            {
              text: "Yes, we can wash your car tonight! What time is good for you?",
            },
          ],
          phone: true,
          see: ["Look at the phone: this is what Malis sees. The code looks at every part of the package and shows only the text. You have made your first request!", "សូមមើលទូរសព្ទ៖ នេះជាអ្វីដែលម៉ាលីសឃើញ។ កូដមើលគ្រប់ផ្នែកនៃកញ្ចប់ ហើយបង្ហាញតែអត្ថបទ។ អ្នកបានធ្វើ request ដំបូងរបស់អ្នកហើយ!"],
        },
      ],
    },
    {
      id: "play",
      title: ["4. Change it", "៤. ផ្លាស់ប្តូរវា"],
      steps: [
        {
          id: "cut",
          say: [
            ["Rithy wants to save money. He says: \"Make it 10 tokens!\" Change 1000 to 10 in cell 4. Then run cell 4 and cell 5.", "រិទ្ធីចង់សន្សំប្រាក់។ គាត់និយាយថា៖ «ដាក់ត្រឹម ១០ token!» សូមប្តូរ 1000 ទៅជា 10 ក្នុង cell ៤ រួចដំណើរការ cell ៤ និង cell ៥។"],
          ],
          do: {
            type: "edit",
            cell: 4,
            from: "max_tokens=1000",
            to: "max_tokens=10",
            run: [4, 5],
          },
          shows: [
            {
              text: "Message(\n  content=[TextBlock(text='Yes, we can wash your car tonight! What', type='text')],\n  model='claude-haiku-4-5',\n  role='assistant',\n  stop_reason='max_tokens',\n  usage=Usage(input_tokens=29, output_tokens=10))",
            },
            {
              text: "Yes, we can wash your car tonight! What",
            },
          ],
          phone: true,
          see: ["The answer is cut in the middle. Look at stop_reason in cell 4: it says max_tokens. The limit only cuts. It does not make Claude write shorter.", "ចម្លើយត្រូវបានកាត់ពាក់កណ្តាល។ សូមមើល stop_reason ក្នុង cell ៤៖ វាបង្ហាញថា max_tokens។ ដែនកំណត់គ្រាន់តែកាត់ប៉ុណ្ណោះ។ វាមិនធ្វើឱ្យ Claude សរសេរខ្លីជាងមុនទេ។"],
        },
        {
          id: "back",
          say: [
            ["Malis cannot read half a sentence. Put 1000 back, and run cell 4 and cell 5.", "ម៉ាលីសមិនអាចយល់ប្រយោគពាក់កណ្តាលបានទេ។ សូមដាក់ 1000 ដូចដើមវិញ រួចដំណើរការ cell ៤ និង cell ៥។"],
          ],
          do: {
            type: "edit",
            cell: 4,
            from: "max_tokens=10",
            to: "max_tokens=1000",
            run: [4, 5],
          },
          shows: [
            {
              text: "Message(\n  content=[TextBlock(text='Yes, we can wash your car tonight! What time is good for you?', type='text')],\n  model='claude-haiku-4-5',\n  role='assistant',\n  stop_reason='end_turn',\n  usage=Usage(input_tokens=29, output_tokens=17))",
            },
            {
              text: "Yes, we can wash your car tonight! What time is good for you?",
            },
          ],
          phone: true,
          see: ["The whole sentence is back.", "ប្រយោគទាំងមូលត្រឡប់មកវិញហើយ។"],
        },
        {
          id: "sonnet",
          say: [
            ["Rithy asks: \"Is there a stronger Claude?\" Yes, Sonnet. Change the model name in cell 3. Then run cells 3, 4 and 5.", "រិទ្ធីសួរ៖ «តើមាន Claude ដែលខ្លាំងជាងនេះទេ?» មាន គឺ Sonnet។ សូមប្តូរឈ្មោះម៉ូដែលក្នុង cell ៣។ បន្ទាប់មក ដំណើរការ cell ៣, ៤ និង ៥។"],
          ],
          do: {
            type: "edit",
            cell: 3,
            from: "claude-haiku-4-5",
            to: "claude-sonnet-5-6",
            run: [3, 4, 5],
          },
          shows: [
            {
              text: "",
            },
            {
              text: "Message(\n  content=[ThinkingBlock(signature='...', thinking='', type='thinking'),\n           TextBlock(text='Yes, of course! Please send us your parking number and a time, and we will wash your car while you sleep.', type='text')],\n  model='claude-sonnet-5-6',\n  role='assistant',\n  stop_reason='end_turn',\n  usage=Usage(input_tokens=29, output_tokens=82))",
            },
            {
              text: "Yes, of course! Please send us your parking number and a time, and we will wash your car while you sleep.",
            },
          ],
          phone: true,
          see: ["One word changed, and another Claude answers. Look at cell 4: there is a new part, ThinkingBlock. Sonnet can think before it answers. Cell 5 skips this part, because it shows only text. You pay for the thinking too, so for a simple question Haiku is often enough.", "ប្តូរតែមួយពាក្យ ហើយ Claude មួយទៀតឆ្លើយ។ សូមមើល cell ៤៖ មានផ្នែកថ្មីមួយ គឺ ThinkingBlock។ Sonnet អាចគិតមុនពេលឆ្លើយ ហើយ cell ៥ រំលងផ្នែកនេះ ព្រោះវាបង្ហាញតែអត្ថបទ។ អ្នកក៏ត្រូវបង់ប្រាក់សម្រាប់ការគិតនោះដែរ ដូច្នេះសម្រាប់សំណួរងាយ Haiku ជារឿយៗគ្រប់គ្រាន់ហើយ។"],
        },
        {
          id: "price",
          say: [
            ["Now a new customer writes. Change the question in cell 4, and run cell 4 and cell 5.", "ឥឡូវនេះ អតិថិជនថ្មីម្នាក់សរសេរមក។ សូមប្តូរសំណួរក្នុង cell ៤ ហើយដំណើរការ cell ៤ និង cell ៥។"],
          ],
          do: {
            type: "edit",
            cell: 4,
            from: "Can you wash my car tonight?",
            to: "How much does it cost?",
            run: [4, 5],
          },
          shows: [
            {
              text: "Message(\n  content=[ThinkingBlock(signature='...', thinking='', type='thinking'),\n           TextBlock(text='A car wash usually costs between 5 and 15 dollars.', type='text')],\n  model='claude-sonnet-5-6',\n  role='assistant',\n  stop_reason='end_turn',\n  usage=Usage(input_tokens=27, output_tokens=71))",
            },
            {
              text: "A car wash usually costs between 5 and 15 dollars.",
            },
          ],
          phone: true,
          see: ["Rithy calls you: \"What? My price is 5 dollars, not 15!\"", "រិទ្ធីទូរសព្ទមកអ្នក៖ «ម៉េច? តម្លៃរបស់ខ្ញុំគឺ ៥ ដុល្លារ មិនមែន ១៥ ដុល្លារទេ!»"],
        },
        {
          id: "guess",
          say: [
            ["Why did Claude write this?", "ហេតុអ្វីបានជា Claude សរសេរបែបនេះ?"],
          ],
          do: {
            type: "choose",
            choices: [
              { label: ["The model is too weak", "ម៉ូដែលខ្សោយពេក"], go: false,
                then: ["The strongest model does not know Rithy's price either. Where could it read it?", "ម៉ូដែលខ្លាំងបំផុតក៏មិនដឹងតម្លៃរបស់រិទ្ធីដែរ។ តើវាអាចអានតម្លៃនោះនៅឯណា?"] },
              { label: ["Nobody told Claude the price", "គ្មាននរណាប្រាប់តម្លៃដល់ Claude ទេ"], go: true,
                then: ["Right. Claude knows only what you send. So it guessed. In the lesson \"System prompts\" you give it the rules and prices of the shop.", "ត្រូវហើយ។ Claude ដឹងតែអ្វីដែលអ្នកផ្ញើទៅប៉ុណ្ណោះ ដូច្នេះវាទាយ។ ក្នុងមេរៀន «System prompts» អ្នកនឹងផ្តល់ច្បាប់ និងតម្លៃរបស់ហាងឱ្យវា។"] },
              { label: ["max_tokens was too small", "max_tokens តូចពេក"], go: false,
                then: ["Then the sentence would be cut. This sentence is complete, but it is wrong.", "បើ max_tokens តូចពេក ប្រយោគនឹងត្រូវបានកាត់។ ប្រយោគនេះពេញលេញ ប៉ុន្តែវាខុស។"] },
            ],
          },
        },
        {
          id: "upload",
          say: [
            ["Last step. You want to show your work on GitHub. Which file must stay at home?", "ជំហានចុងក្រោយ។ អ្នកចង់បង្ហាញការងាររបស់អ្នកលើ GitHub។ តើឯកសារមួយណាត្រូវទុកនៅផ្ទះ?"],
          ],
          do: {
            type: "choose",
            choices: [
              { label: ["first_request.ipynb", "Notebook៖ first_request.ipynb"], go: false,
                then: ["The notebook can go. There is no key in it, because the key is in another file.", "Notebook អាចបង្ហោះបាន។ គ្មាន key ក្នុងនោះទេ ព្រោះ key នៅក្នុងឯកសារផ្សេង។"] },
              { label: [".gitignore", "បញ្ជី៖ .gitignore"], go: false,
                then: ["This list can go. It helps your team to hide the same files.", "បញ្ជីនេះអាចបង្ហោះបាន។ វាជួយក្រុមការងាររបស់អ្នកលាក់ឯកសារដូចគ្នា។"] },
              { label: [".env", "ឯកសារសម្ងាត់៖ .env"], go: true,
                then: ["Right. The key is in it. Your .gitignore keeps it at home by itself.", "ត្រូវហើយ។ Key នៅក្នុងនោះ។ .gitignore របស់អ្នករក្សាវានៅផ្ទះដោយស្វ័យប្រវត្តិ។"] },
            ],
          },
        },
      ],
    },
  ],
  done: ["You did it! Your own code asked Claude, and a customer read the answer. On a real computer the steps are the same.", "អ្នកធ្វើបានហើយ! កូដរបស់អ្នកផ្ទាល់បានសួរ Claude ហើយអតិថិជនបានអានចម្លើយ។ លើកុំព្យូទ័រពិត ជំហានគឺដូចគ្នា។"],
};
