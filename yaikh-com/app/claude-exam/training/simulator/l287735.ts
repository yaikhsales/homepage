/* Multi-Turn conversations: do it yourself. Anthropic's lesson 287735 as our practice: one file with steps, the simulator does the rest. The answers and the
 * numbers of tokens are invented. Texts: session "Claude Certification class", Khmer checked with Gemini. [English, Khmer]. */
import type { Lesson } from "./types";

export const L287735: Lesson = {
  files: [".env", ".gitignore"],
  needs: {
  },
  stages: [
    {
      id: "forget",
      title: ["1. Claude forgets", "១. Claude ភ្លេច"],
      steps: [
        {
          id: "ready",
          say: [
            ["Hello again! I have prepared cells 1 and 2 for you: the key, the line to Claude and three small helpers. Press \"Run\" on both.", "សួស្តីម្តងទៀត! ខ្ញុំបានរៀបចំ cell ១ និង ២ សម្រាប់អ្នក៖ key ការតភ្ជាប់ទៅ Claude និងមុខងារជំនួយតូចៗបី។ សូមចុច «ដំណើរការ» លើ cell ទាំងពីរ។"],
          ],
          do: {
            type: "ready",
            file: "conversation.ipynb",
            cells: {
              1: "from dotenv import load_dotenv\nfrom anthropic import Anthropic\n\nload_dotenv()\nclient = Anthropic()\nmodel = \"claude-haiku-4-5\"",
              2: "def add_user_message(messages, text):\n    messages.append({\"role\": \"user\", \"content\": text})\n\ndef add_assistant_message(messages, text):\n    messages.append({\"role\": \"assistant\", \"content\": text})\n\ndef chat(messages):\n    answer = client.messages.create(\n        model=model,\n        max_tokens=1000,\n        messages=messages,\n    )\n    for block in answer.content:\n        if block.type == \"text\":\n            return block.text",
            },
            run: [1, 2],
          },
          shows: [
            {
              text: "",
            },
            {
              text: "",
            },
          ],
          see: ["Ready. No text appears, and that is fine.", "រួចរាល់ហើយ។ គ្មានអត្ថបទបង្ហាញទេ ហើយនេះជារឿងធម្មតា។"],
        },
        {
          id: "tell",
          say: [
            ["Malis writes to the car wash. Paste her message in cell 3 and run it.", "ម៉ាលីសសរសេរទៅសេវាលាងរថយន្ត។ បិទភ្ជាប់សាររបស់គាត់ក្នុង cell ៣ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 3,
            code: "chat([{\"role\": \"user\", \"content\": \"My car is a red Toyota.\"}])",
          },
          shows: [
            {
              text: "Nice, a red Toyota! How can I help you?",
              asks: true,
            },
          ],
          phone: {
            who: "malis",
            asked: "My car is a red Toyota.",
          },
          see: ["Claude understood: a red Toyota.", "Claude យល់ហើយ៖ Toyota ពណ៌ក្រហម។"],
        },
        {
          id: "test",
          say: [
            ["Now ask about it. Paste this in cell 4 and run it. What do you think Claude will say?", "ឥឡូវនេះ សូមសួរអំពីវា។ បិទភ្ជាប់កូដនេះក្នុង cell ៤ ហើយដំណើរការវា។ តើអ្នកគិតថា Claude នឹងឆ្លើយអ្វី?"],
          ],
          do: {
            type: "cell",
            cell: 4,
            code: "chat([{\"role\": \"user\", \"content\": \"What colour is my car?\"}])",
          },
          shows: [
            {
              text: "I do not know the colour of your car. Can you tell me?",
              asks: true,
            },
          ],
          phone: {
            who: "malis",
            asked: "What colour is my car?",
          },
          see: ["Malis is angry: \"I told you one second ago!\"", "ម៉ាលីសខឹង៖ «ខ្ញុំទើបតែប្រាប់អ្នកអម្បាញ់មិញ!»"],
        },
        {
          id: "why",
          say: [
            ["Look at cell 4. Why does Claude not know the colour?", "សូមមើល cell ៤។ ហេតុអ្វី Claude មិនដឹងពណ៌?"],
          ],
          do: {
            type: "choose",
            choices: [
              { label: ["The model is too small", "ម៉ូដែលតូចពេក"], go: false,
                then: ["The strongest model would answer the same. Look: what did we send in cell 4?", "ម៉ូដែលខ្លាំងបំផុតក៏នឹងឆ្លើយដូចគ្នា។ សូមមើល៖ តើយើងបានផ្ញើអ្វីក្នុង cell ៤?"] },
              { label: ["We sent only the question, not the message before it", "យើងផ្ញើតែសំណួរ មិនបានផ្ញើសារមុននោះទេ"], go: true,
                then: ["Right. Claude keeps nothing between two requests. Every time, it is like a new worker on the first day. The memory is the job of your app.", "ត្រូវហើយ។ Claude មិនរក្សាទុកអ្វីទេរវាង request ពីរ។ រាល់ពេល វាដូចជាបុគ្គលិកថ្មីនៅថ្ងៃដំបូង។ ការចងចាំជាការងាររបស់កម្មវិធីរបស់អ្នក។"] },
            ],
          },
        },
      ],
    },
    {
      id: "memory",
      title: ["2. Give the app a memory", "២. ផ្តល់ការចងចាំឱ្យកម្មវិធី"],
      steps: [
        {
          id: "start",
          say: [
            ["The memory is only a list, like a page in a book: who said what. Open a page for Malis. Paste this in cell 5 and run it.", "ការចងចាំគ្រាន់តែជាបញ្ជីមួយ ដូចទំព័រសៀវភៅ៖ នរណានិយាយអ្វី។ បើកទំព័រមួយសម្រាប់ម៉ាលីស។ សូមបិទភ្ជាប់កូដនេះក្នុង cell ៥ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 5,
            code: "malis = []\nadd_user_message(malis, \"My car is a red Toyota.\")\nanswer = chat(malis)\nadd_assistant_message(malis, answer)\nanswer",
          },
          shows: [
            {
              text: "Nice, a red Toyota! How can I help you?",
              asks: true,
            },
          ],
          phone: {
            who: "malis",
            asked: "My car is a red Toyota.",
          },
          see: ["The same answer as before. But now both sentences are written down.", "ចម្លើយដូចមុន។ ប៉ុន្តែឥឡូវនេះ ប្រយោគទាំងពីរត្រូវបានកត់ទុក។"],
        },
        {
          id: "again",
          say: [
            ["Ask the same question again. Paste this in cell 6 and run it. You see the whole page of Malis.", "សួរសំណួរដដែលម្តងទៀត។ បិទភ្ជាប់កូដនេះក្នុង cell ៦ ហើយដំណើរការវា។ អ្នកឃើញទំព័រទាំងមូលរបស់ម៉ាលីស។"],
          ],
          do: {
            type: "cell",
            cell: 6,
            code: "add_user_message(malis, \"What colour is my car?\")\nanswer = chat(malis)\nadd_assistant_message(malis, answer)\nmalis",
          },
          shows: [
            {
              text: "[{'role': 'user', 'content': 'My car is a red Toyota.'},\n {'role': 'assistant', 'content': 'Nice, a red Toyota! How can I help you?'},\n {'role': 'user', 'content': 'What colour is my car?'},\n {'role': 'assistant', 'content': 'Your car is red.'}]",
              asks: true,
            },
          ],
          phone: {
            who: "malis",
            asked: "What colour is my car?",
            text: "Your car is red.",
          },
          see: ["It works! Claude did not remember. Your app sent the whole page again, and Claude read it: user, assistant, user.", "ដំណើរការហើយ! Claude មិនបានចងចាំទេ។ កម្មវិធីរបស់អ្នកបានផ្ញើទំព័រទាំងមូលម្តងទៀត ហើយ Claude បានអានវា៖ user, assistant, user។"],
        },
      ],
    },
  ],
  notes: {
    1: [
      { find: "load_dotenv()", text: ["Read the key from the file .env.", "អាន key ពីឯកសារ .env។"] },
      { find: "client = Anthropic()", text: ["Open the line to Claude.", "បើកការតភ្ជាប់ទៅ Claude។"] },
      { find: "model =", text: ["The name of the model, in one place.", "ឈ្មោះម៉ូដែល នៅកន្លែងតែមួយ។"] },
    ],
    2: [
      { find: "messages.append({\"role\": \"user\"", text: ["\"append\" writes one more line at the end of the list. This line is from the customer.", "«append» បន្ថែមបន្ទាត់មួយទៀតនៅចុងបញ្ជី។ បន្ទាត់នេះមកពីអតិថិជន។"] },
      { find: "messages.append({\"role\": \"assistant\"", text: ["This line is from Claude.", "បន្ទាត់នេះមកពី Claude។"] },
      { find: "def chat(messages):", text: ["\"def\" teaches the notebook a new word. Here the word is chat.", "«def» បង្រៀនពាក្យថ្មីមួយដល់ notebook។ នៅទីនេះ ពាក្យនោះគឺ chat។"] },
      { find: "messages=messages", text: ["Send the list of messages that you gave to chat.", "ផ្ញើបញ្ជីសារដែលអ្នកបានដាក់ឱ្យ chat។"] },
      { find: "if block.type == \"text\":", text: ["Take only the text, not the other parts.", "យកតែអត្ថបទ មិនយកផ្នែកផ្សេងទៀតទេ។"] },
    ],
    3: [
      { find: "\"role\": \"user\"", text: ["Malis speaks. A list with one message.", "ម៉ាលីសនិយាយ។ បញ្ជីដែលមានសារមួយ។"] },
    ],
    4: [
      { find: "What colour is my car?", text: ["Only this question goes to Claude. The red Toyota is not in it.", "មានតែសំណួរនេះទេដែលទៅដល់ Claude។ រថយន្ត Toyota ពណ៌ក្រហមមិននៅក្នុងនោះទេ។"] },
    ],
    5: [
      { find: "malis = []", text: ["An empty list: a new page for Malis.", "បញ្ជីទទេ៖ ទំព័រថ្មីសម្រាប់ម៉ាលីស។"] },
      { find: "answer = chat(malis)", text: ["Send the whole page, and keep the answer.", "ផ្ញើទំព័រទាំងមូល ហើយរក្សាចម្លើយទុក។"] },
      { find: "add_assistant_message(malis, answer)", text: ["Write down what Claude said. Many beginners forget this line.", "កត់អ្វីដែល Claude បាននិយាយ។ អ្នកចាប់ផ្តើមជាច្រើនភ្លេចបន្ទាត់នេះ។"] },
    ],
    6: [
      { find: "add_user_message(malis,", text: ["Add the new question under the old messages.", "បន្ថែមសំណួរថ្មីនៅក្រោមសារចាស់។"] },
    ],
  },
  done: ["Well done! Your app can now hold a conversation.", "ធ្វើបានល្អ! ឥឡូវនេះ កម្មវិធីរបស់អ្នកអាចរក្សាការសន្ទនាបានហើយ។"],
};
