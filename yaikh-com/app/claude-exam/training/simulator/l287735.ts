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
          id: "open",
          say: [
            ["Hello again! Make a new notebook with this name. Your files .env and .gitignore from the last lesson are still here.", "សួស្តីម្តងទៀត! សូមបង្កើត notebook ថ្មីដែលមានឈ្មោះនេះ។ ឯកសារ .env និង .gitignore របស់អ្នកពីមេរៀនមុននៅទីនេះដដែល។"],
          ],
          do: {
            type: "newFile",
            name: "conversation.ipynb",
          },
          see: ["An empty notebook. The key is ready in .env.", "Notebook ទទេមួយ។ Key រៀបចំរួចហើយនៅក្នុង .env។"],
          help: ["Copy the name exactly, also the dot and the letters after it.", "សូមចម្លងឈ្មោះឱ្យដូចបេះបិទ រួមទាំងចំណុច និងអក្សរនៅខាងក្រោយវា។"],
        },
        {
          id: "line",
          say: [
            ["Paste this in cell 1 and run it. You know it already: take the key, and open the line to Claude.", "បិទភ្ជាប់កូដនេះក្នុង cell ១ ហើយដំណើរការវា។ អ្នកដឹងរួចហើយ៖ យក key ហើយបើកការតភ្ជាប់ទៅ Claude។"],
          ],
          do: {
            type: "cell",
            cell: 1,
            code: "from dotenv import load_dotenv\nfrom anthropic import Anthropic\n\nload_dotenv()\nclient = Anthropic()\nmodel = \"claude-haiku-4-5\"",
          },
          shows: [
            {
              text: "",
            },
          ],
          see: ["Nothing appears, and that is fine.", "គ្មានអ្វីបង្ហាញទេ ហើយនេះជារឿងធម្មតា។"],
        },
        {
          id: "chat",
          say: [
            ["Last time you wrote the long request again and again. Now give it a short name: chat. Paste this in cell 2 and run it.", "លើកមុន អ្នកសរសេរ request វែងម្តងហើយម្តងទៀត។ ឥឡូវនេះ ដាក់ឈ្មោះខ្លីឱ្យវា៖ chat។ បិទភ្ជាប់កូដនេះក្នុង cell ២ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 2,
            code: "def chat(messages):\n    answer = client.messages.create(\n        model=model,\n        max_tokens=1000,\n        messages=messages,\n    )\n    for block in answer.content:\n        if block.type == \"text\":\n            return block.text",
          },
          shows: [
            {
              text: "",
            },
          ],
          see: ["Your notebook has learned a new word. \"chat\" sends the messages and brings back only the text.", "Notebook របស់អ្នកបានរៀនពាក្យថ្មីមួយ។ «chat» ផ្ញើសារ ហើយយកមកវិញតែអត្ថបទប៉ុណ្ណោះ។"],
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
            ["Look at cell 4 in the code. Why does Claude not know the colour?", "សូមមើល cell ៤ ក្នុងកូដ។ ហេតុអ្វី Claude មិនដឹងពណ៌?"],
          ],
          do: {
            type: "choose",
            choices: [
              { label: ["The model is too small", "ម៉ូដែលតូចពេក"], go: false,
                then: ["The strongest model would answer the same. Look: what did we send in cell 4?", "ម៉ូដែលខ្លាំងបំផុតក៏នឹងឆ្លើយដូចគ្នា។ សូមមើល៖ តើយើងបានផ្ញើអ្វីក្នុង cell ៤?"] },
              { label: ["Claude needs more time", "Claude ត្រូវការពេលបន្ថែមទៀត"], go: false,
                then: ["Run cell 4 again tomorrow: the answer stays the same. Time does not help.", "សូមដំណើរការ cell ៤ ម្តងទៀតថ្ងៃស្អែក៖ ចម្លើយនៅដដែល។ ពេលវេលាមិនជួយទេ។"] },
              { label: ["We sent only the question, not the message before it", "យើងផ្ញើតែសំណួរ មិនបានផ្ញើសារមុននោះទេ"], go: true,
                then: ["Right. The API keeps nothing between two requests. Every time, Claude is like a new worker on the first day. The memory is the job of your app.", "ត្រូវហើយ។ API មិនរក្សាទុកអ្វីទេរវាង request ពីរ។ រាល់ពេល Claude ដូចជាបុគ្គលិកថ្មីនៅថ្ងៃដំបូង។ ការចងចាំជាការងាររបស់កម្មវិធីរបស់អ្នក។"] },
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
          id: "helpers",
          say: [
            ["The memory is only a list, like a page in a book where you write down who said what. Paste these two small helpers in cell 5 and run it.", "ការចងចាំគ្រាន់តែជាបញ្ជីមួយ ដូចទំព័រសៀវភៅដែលអ្នកកត់ថានរណានិយាយអ្វី។ បិទភ្ជាប់មុខងារជំនួយតូចៗពីរនេះក្នុង cell ៥ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 5,
            code: "def add_user_message(messages, text):\n    messages.append({\"role\": \"user\", \"content\": text})\n\ndef add_assistant_message(messages, text):\n    messages.append({\"role\": \"assistant\", \"content\": text})",
          },
          shows: [
            {
              text: "",
            },
          ],
          see: ["One helper writes down what the customer said, the other one writes down what Claude said.", "មុខងារជំនួយមួយកត់អ្វីដែលអតិថិជននិយាយ មួយទៀតកត់អ្វីដែល Claude និយាយ។"],
        },
        {
          id: "start",
          say: [
            ["Open an empty page for Malis, and begin again. Paste this in cell 6 and run it.", "បើកទំព័រទទេមួយសម្រាប់ម៉ាលីស ហើយចាប់ផ្តើមម្តងទៀត។ បិទភ្ជាប់កូដនេះក្នុង cell ៦ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 6,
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
            ["Now the same question again. Paste this in cell 7 and run it.", "ឥឡូវនេះ សួរសំណួរដដែលម្តងទៀត។ បិទភ្ជាប់កូដនេះក្នុង cell ៧ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 7,
            code: "add_user_message(malis, \"What colour is my car?\")\nanswer = chat(malis)\nadd_assistant_message(malis, answer)\nanswer",
          },
          shows: [
            {
              text: "Your car is red.",
              asks: true,
            },
          ],
          phone: {
            who: "malis",
            asked: "What colour is my car?",
          },
          see: ["It works! Claude did not remember. Your app sent the whole page again, and Claude read it.", "ដំណើរការហើយ! Claude មិនបានចងចាំទេ។ កម្មវិធីរបស់អ្នកបានផ្ញើទំព័រទាំងមូលម្តងទៀត ហើយ Claude បានអានវា។"],
        },
        {
          id: "look",
          say: [
            ["Do you want to see the page? Paste this one word in cell 8 and run it.", "តើអ្នកចង់ឃើញទំព័រនោះទេ? បិទភ្ជាប់ពាក្យមួយនេះក្នុង cell ៨ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 8,
            code: "malis",
          },
          shows: [
            {
              text: "[{'role': 'user', 'content': 'My car is a red Toyota.'},\n {'role': 'assistant', 'content': 'Nice, a red Toyota! How can I help you?'},\n {'role': 'user', 'content': 'What colour is my car?'},\n {'role': 'assistant', 'content': 'Your car is red.'}]",
            },
          ],
          see: ["Four messages: user, assistant, user, assistant. With every question the whole page travels to Claude. So a long chat costs more.", "សារបួន៖ user, assistant, user, assistant។ រាល់សំណួរ ទំព័រទាំងមូលធ្វើដំណើរទៅ Claude។ ដូច្នេះ chat កាន់តែវែង កាន់តែថ្លៃ។"],
        },
      ],
    },
    {
      id: "two",
      title: ["3. Two customers", "៣. អតិថិជនពីរនាក់"],
      steps: [
        {
          id: "sophal",
          say: [
            ["Now Sophal writes: \"What colour is my car?\" You are in a hurry and use the same page. Paste this in cell 9 and run it.", "ឥឡូវនេះ សុផលសរសេរ៖ «តើរថយន្តរបស់ខ្ញុំពណ៌អ្វី?» អ្នកប្រញាប់ ហើយប្រើទំព័រដដែល។ បិទភ្ជាប់កូដនេះក្នុង cell ៩ ហើយដំណើរការវា។"],
          ],
          do: {
            type: "cell",
            cell: 9,
            code: "add_user_message(malis, \"What colour is my car?\")\nanswer = chat(malis)\nadd_assistant_message(malis, answer)\nanswer",
          },
          shows: [
            {
              text: "Your car is red.",
              asks: true,
            },
          ],
          phone: {
            who: "sophal",
            asked: "What colour is my car?",
          },
          see: ["Sophal calls Rithy: \"Red? My car is white! Whose car do you mean?\"", "សុផលទូរសព្ទទៅរិទ្ធី៖ «ក្រហម? រថយន្តរបស់ខ្ញុំពណ៌ស! តើអ្នកនិយាយពីរថយន្តរបស់នរណា?»"],
        },
        {
          id: "whose",
          say: [
            ["What went wrong?", "តើមានអ្វីខុស?"],
          ],
          do: {
            type: "choose",
            choices: [
              { label: ["Claude made a mistake", "Claude ធ្វើខុស"], go: false,
                then: ["Claude read the page that we sent, and there stands a red car. Whose page was it?", "Claude បានអានទំព័រដែលយើងផ្ញើ ហើយនៅទីនោះមានរថយន្តពណ៌ក្រហម។ តើវាជាទំព័ររបស់នរណា?"] },
              { label: ["Sophal got the page of Malis", "សុផលទទួលបានទំព័ររបស់ម៉ាលីស"], go: true,
                then: ["Right. And it is worse than a wrong colour: one customer can read private things of another. Every customer needs an own page.", "ត្រូវហើយ។ ហើយវាធ្ងន់ធ្ងរជាងពណ៌ខុសទៅទៀត៖ អតិថិជនម្នាក់អាចអានព័ត៌មានផ្ទាល់ខ្លួនរបស់អ្នកផ្សេង។ អតិថិជនម្នាក់ៗត្រូវការទំព័រផ្ទាល់ខ្លួន។"] },
              { label: ["The list is too long", "បញ្ជីវែងពេក"], go: false,
                then: ["It has only a few lines. A short page of the wrong person is also wrong.", "វាមានតែប៉ុន្មានបន្ទាត់ប៉ុណ្ណោះ។ ទំព័រខ្លីរបស់មនុស្សខុសក៏នៅតែខុស។"] },
            ],
          },
        },
        {
          id: "own",
          say: [
            ["Repair it. Put this in cell 9 in place of the old code, and run it. Sophal gets an empty page.", "សូមកែវា។ ដាក់កូដនេះក្នុង cell ៩ ជំនួសកូដចាស់ ហើយដំណើរការវា។ សុផលទទួលបានទំព័រទទេ។"],
          ],
          do: {
            type: "edit",
            cell: 9,
            from: "add_user_message(malis, \"What colour is my car?\")\nanswer = chat(malis)\nadd_assistant_message(malis, answer)\nanswer",
            to: "sophal = []\nadd_user_message(sophal, \"What colour is my car?\")\nanswer = chat(sophal)\nadd_assistant_message(sophal, answer)\nanswer",
            run: [9],
          },
          shows: [
            {
              text: "I do not know the colour of your car. Can you tell me?",
              asks: true,
            },
          ],
          phone: {
            who: "sophal",
            asked: "What colour is my car?",
          },
          see: ["Now Claude asks politely and tells no secret. Two customers, two pages. In a real app every page has the number of the customer or of the chat.", "ឥឡូវនេះ Claude សួរដោយគួរសម ហើយមិនប្រាប់អាថ៌កំបាំងទេ។ អតិថិជនពីរនាក់ ទំព័រពីរ។ ក្នុងកម្មវិធីពិត ទំព័រនីមួយៗមានលេខរបស់អតិថិជន ឬរបស់ chat។"],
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
      { find: "def chat(messages):", text: ["\"def\" teaches the notebook a new word. Here the word is chat.", "«def» បង្រៀនពាក្យថ្មីមួយដល់ notebook។ នៅទីនេះ ពាក្យនោះគឺ chat។"] },
      { find: "messages=messages", text: ["Send the list of messages that you gave to chat.", "ផ្ញើបញ្ជីសារដែលអ្នកបានដាក់ឱ្យ chat។"] },
      { find: "if block.type == \"text\":", text: ["Take only the text, not the other parts.", "យកតែអត្ថបទ មិនយកផ្នែកផ្សេងទៀតទេ។"] },
      { find: "return block.text", text: ["Give the text back.", "ប្រគល់អត្ថបទត្រឡប់មកវិញ។"] },
    ],
    3: [
      { find: "\"role\": \"user\"", text: ["Malis speaks. A list with one message.", "ម៉ាលីសនិយាយ។ បញ្ជីដែលមានសារមួយ។"] },
    ],
    4: [
      { find: "What colour is my car?", text: ["Only this question goes to Claude. The red Toyota is not in it.", "មានតែសំណួរនេះទេដែលទៅដល់ Claude។ រថយន្ត Toyota ពណ៌ក្រហមមិននៅក្នុងនោះទេ។"] },
    ],
    5: [
      { find: "messages.append({\"role\": \"user\"", text: ["\"append\" writes one more line at the end of the list. This line is from the customer.", "«append» បន្ថែមបន្ទាត់មួយទៀតនៅចុងបញ្ជី។ បន្ទាត់នេះមកពីអតិថិជន។"] },
      { find: "messages.append({\"role\": \"assistant\"", text: ["This line is from Claude.", "បន្ទាត់នេះមកពី Claude។"] },
    ],
    6: [
      { find: "malis = []", text: ["An empty list: a new page for Malis.", "បញ្ជីទទេ៖ ទំព័រថ្មីសម្រាប់ម៉ាលីស។"] },
      { find: "answer = chat(malis)", text: ["Send the whole page, and keep the answer.", "ផ្ញើទំព័រទាំងមូល ហើយរក្សាចម្លើយទុក។"] },
      { find: "add_assistant_message(malis, answer)", text: ["Write down what Claude said. Many beginners forget this line.", "កត់អ្វីដែល Claude បាននិយាយ។ អ្នកចាប់ផ្តើមជាច្រើនភ្លេចបន្ទាត់នេះ។"] },
    ],
    7: [
      { find: "add_user_message(malis,", text: ["Add the new question under the old messages.", "បន្ថែមសំណួរថ្មីនៅក្រោមសារចាស់។"] },
    ],
    8: [
      { find: "malis", text: ["Show the whole page of Malis.", "បង្ហាញទំព័រទាំងមូលរបស់ម៉ាលីស។"] },
    ],
    9: [
      { find: "add_user_message(", text: ["The first word in the brackets says whose page it is.", "ពាក្យដំបូងក្នុងវង់ក្រចកប្រាប់ថាជាទំព័ររបស់នរណា។"] },
    ],
  },
  done: ["Well done! Your app can now hold a conversation, and every customer has a private one.", "ធ្វើបានល្អ! ឥឡូវនេះ កម្មវិធីរបស់អ្នកអាចសន្ទនាបាន ហើយអតិថិជនម្នាក់ៗមានការសន្ទនាផ្ទាល់ខ្លួន។"],
};
