/* Chat exercise: repair the app. Anthropic's lesson 287727 as our practice: one file with steps, the simulator does the rest. The answers and the
 * numbers of tokens are invented. Texts: session "Claude Certification class", Khmer checked with Gemini. [English, Khmer]. */
import type { Lesson } from "./types";

export const L287727: Lesson = {
  files: [".env", ".gitignore"],
  begin: {
    file: "broken_chat.ipynb",
    cells: {
      1: "from dotenv import load_dotenv\nfrom anthropic import Anthropic\n\nload_dotenv()\nclient = Anthropic()\n\ndef add_user_message(messages, text):\n    messages.append({\"role\": \"user\", \"content\": text})\n\ndef add_assistant_message(messages, text):\n    messages.append({\"role\": \"assistant\", \"content\": text})",
      2: "model = \"claude-sonnet-4-20250514\"\nlimit = 10\n\ndef chat(messages):\n    answer = client.messages.create(\n        model=model,\n        max_tokens=limit,\n        messages=messages,\n    )\n    for block in answer.content:\n        if block.type == \"text\":\n            return block.text",
      3: "malis = []\nfor text in [\"My car is a red Toyota.\", \"What colour is my car?\"]:\n    add_user_message(malis, text)\n    answer = chat(malis[-1:])\n    add_assistant_message(malis, answer)\n    print(\"Claude:\", answer)",
      4: "sophal = malis\nadd_user_message(sophal, \"What colour is my car?\")\nprint(\"Claude:\", chat(sophal))",
    },
  },
  needs: {
  },
  stages: [
    {
      id: "repair",
      title: ["Four faults", "កំហុសបួន"],
      steps: [
        {
          id: "error",
          say: [
            ["Hello! Rithy's chat is broken, and customers are waiting. All code is already here. Your job is to repair it. This is what you see:", "សួស្តី! Chat របស់រិទ្ធីខូច ហើយអតិថិជនកំពុងរង់ចាំ។ កូដទាំងអស់មានស្រាប់ហើយ។ ការងាររបស់អ្នកគឺជួសជុលវា។ នេះជាអ្វីដែលអ្នកឃើញ៖"],
            ["Which repair do you try?", "តើអ្នកសាកល្បងការជួសជុលមួយណា?"],
          ],
          do: {
            type: "fix",
            show: 3,
            before: "NotFoundError: Error code: 404 - {'type': 'error', 'error': {'type': 'not_found_error', 'message': 'model: claude-sonnet-4-20250514'}}",
            choices: [
              {
                label: ["Make a new API key", "បង្កើត API key ថ្មី"],
                then: ["The same red text. The key was fine. A wrong key gives error 401, not 404.", "អត្ថបទពណ៌ក្រហមដដែល។ Key គ្មានបញ្ហាទេ។ Key ខុសផ្តល់កំហុស ៤០១ មិនមែន ៤០៤ ទេ។"],
                edits: [],
                go: false,
                out: "NotFoundError: Error code: 404 - {'type': 'error', 'error': {'type': 'not_found_error', 'message': 'model: claude-sonnet-4-20250514'}}",
              },
              {
                label: ["Use a model that exists today", "ប្រើម៉ូដែលដែលនៅមានសព្វថ្ងៃ"],
                then: ["The red text is gone. The old model was retired, so nobody was there to answer. But look at the answers now.", "អត្ថបទពណ៌ក្រហមបាត់ហើយ។ ម៉ូដែលចាស់ឈប់ដំណើរការហើយ ដូច្នេះគ្មាននរណាឆ្លើយទេ។ ប៉ុន្តែសូមមើលចម្លើយឥឡូវនេះ។"],
                edits: [
                  {
                    cell: 2,
                    from: "claude-sonnet-4-20250514",
                    to: "claude-haiku-4-5",
                  },
                ],
                go: true,
                out: "Claude: Nice, a red Toyota! How can I help\nClaude: I do not know the colour of your car.",
              },
              {
                label: ["Allow longer answers", "អនុញ្ញាតចម្លើយវែងជាង"],
                then: ["The same red text. Claude did not even begin to write.", "អត្ថបទពណ៌ក្រហមដដែល។ Claude មិនទាន់ចាប់ផ្តើមសរសេរផង។"],
                edits: [
                  {
                    cell: 2,
                    from: "limit = 10",
                    to: "limit = 1000",
                  },
                ],
                go: false,
                out: "NotFoundError: Error code: 404 - {'type': 'error', 'error': {'type': 'not_found_error', 'message': 'model: claude-sonnet-4-20250514'}}",
              },
            ],
          },
          phone: {
            who: "malis",
            asked: "What colour is my car?",
          },
        },
        {
          id: "cut",
          say: [
            ["Claude answers again, but the sentences stop too early. Malis asks: \"Help with what?\" Which repair do you try?", "Claude ឆ្លើយតបវិញហើយ ប៉ុន្តែប្រយោគដាច់លឿនពេក។ ម៉ាលីសសួរ៖ «ជួយរឿងអ្វី?» តើអ្នកសាកល្បងការជួសជុលមួយណា?"],
          ],
          do: {
            type: "fix",
            show: 3,
            before: "Claude: Nice, a red Toyota! How can I help\nClaude: I do not know the colour of your car.",
            choices: [
              {
                label: ["Raise the limit from 10 to 1000", "ដំឡើងដែនកំណត់ពី ១០ ទៅ ១០០០"],
                then: ["Whole sentences! The limit was cutting the answers. Somebody wanted to save money in the wrong place.", "ប្រយោគពេញលេញហើយ! ដែនកំណត់បានកាត់ចម្លើយ។ មាននរណាម្នាក់ចង់សន្សំប្រាក់ខុសកន្លែង។"],
                edits: [
                  {
                    cell: 2,
                    from: "limit = 10",
                    to: "limit = 1000",
                  },
                ],
                go: true,
                out: "Claude: Nice, a red Toyota! How can I help you?\nClaude: I do not know the colour of your car. Can you tell me?",
              },
              {
                label: ["Write in the message: please finish your sentence", "សរសេរក្នុងសារ៖ សូមបញ្ចប់ប្រយោគរបស់អ្នក"],
                then: ["Still cut. Claude does not see the limit, so asking does not help.", "នៅតែដាច់។ Claude មើលមិនឃើញដែនកំណត់ទេ ដូច្នេះការស្នើសុំមិនជួយទេ។"],
                edits: [],
                go: false,
                out: "Claude: Nice, a red Toyota! How can I help\nClaude: I do not know the colour of your car.",
              },
              {
                label: ["Run it one more time", "ដំណើរការវាម្តងទៀត"],
                then: ["The same again. The limit is still 10.", "ដដែលម្តងទៀត។ ដែនកំណត់នៅតែ ១០។"],
                edits: [],
                go: false,
                out: "Claude: Nice, a red Toyota! How can I help\nClaude: I do not know the colour of your car.",
              },
            ],
          },
          phone: {
            who: "malis",
            asked: "What colour is my car?",
          },
        },
        {
          id: "forget",
          say: [
            ["The sentences are complete now. But read the second answer. Malis told Claude the colour one line before! Which repair do you try?", "ឥឡូវនេះ ប្រយោគពេញលេញហើយ។ ប៉ុន្តែសូមអានចម្លើយទីពីរ។ ម៉ាលីសបានប្រាប់ពណ៌ដល់ Claude តែមួយបន្ទាត់មុន! តើអ្នកសាកល្បងការជួសជុលមួយណា?"],
          ],
          do: {
            type: "fix",
            show: 3,
            before: "Claude: Nice, a red Toyota! How can I help you?\nClaude: I do not know the colour of your car. Can you tell me?",
            choices: [
              {
                label: ["Use the stronger model Sonnet", "ប្រើម៉ូដែល Sonnet ដែលខ្លាំងជាង"],
                then: ["The same problem, and it costs more. A strong model also cannot know what nobody sent.", "បញ្ហាដដែល ហើយថ្លៃជាង។ ម៉ូដែលខ្លាំងក៏មិនអាចដឹងអ្វីដែលគ្មាននរណាផ្ញើដែរ។"],
                edits: [
                  {
                    cell: 2,
                    from: "claude-haiku-4-5",
                    to: "claude-sonnet-5-6",
                  },
                ],
                go: false,
                out: "Claude: Nice, a red Toyota! How can I help you?\nClaude: I do not know the colour of your car. Can you tell me?",
              },
              {
                label: ["Write: Claude, please remember everything", "សរសេរ៖ Claude សូមចងចាំអ្វីៗទាំងអស់"],
                then: ["It sounds good, but it does not help. Claude cannot remember what it never received.", "វាស្តាប់ទៅល្អ ប៉ុន្តែវាមិនជួយទេ។ Claude មិនអាចចងចាំអ្វីដែលវាមិនធ្លាប់ទទួលបានទេ។"],
                edits: [],
                go: false,
                out: "Claude: Nice, a red Toyota! How can I help you?\nClaude: I do not know the colour of your car. Can you tell me?",
              },
              {
                label: ["Send the whole page, not only the last message", "ផ្ញើទំព័រទាំងមូល មិនមែនតែសារចុងក្រោយទេ"],
                then: ["Red! In the code, malis[-1:] means: only the last line of the page. Now the whole page goes to Claude.", "ពណ៌ក្រហម! ក្នុងកូដ malis[-1:] មានន័យថា៖ តែបន្ទាត់ចុងក្រោយនៃទំព័រ។ ឥឡូវនេះ ទំព័រទាំងមូលត្រូវបានផ្ញើទៅ Claude។"],
                edits: [
                  {
                    cell: 3,
                    from: "malis[-1:]",
                    to: "malis",
                  },
                ],
                go: true,
                out: "Claude: Nice, a red Toyota! How can I help you?\nClaude: Your car is red.",
              },
            ],
          },
          phone: {
            who: "malis",
            asked: "What colour is my car?",
          },
        },
        {
          id: "mixed",
          say: [
            ["Malis is happy. Now Sophal writes: \"What colour is my car?\" His car is white! Which repair do you try?", "ម៉ាលីសសប្បាយចិត្ត។ ឥឡូវនេះ សុផលសរសេរ៖ «តើរថយន្តរបស់ខ្ញុំពណ៌អ្វី?» រថយន្តរបស់គាត់ពណ៌ស! តើអ្នកសាកល្បងការជួសជុលមួយណា?"],
          ],
          do: {
            type: "fix",
            show: 4,
            before: "Claude: Your car is red.",
            choices: [
              {
                label: ["Write: do not make mistakes with colours", "សរសេរ៖ កុំឱ្យច្រឡំពណ៌"],
                then: ["Still red. Claude read the page correctly, but it was the page of Malis.", "នៅតែក្រហម។ Claude អានទំព័របានត្រឹមត្រូវ ប៉ុន្តែវាជាទំព័ររបស់ម៉ាលីស។"],
                edits: [],
                go: false,
                out: "Claude: Your car is red.",
              },
              {
                label: ["Give Sophal an own, empty page", "ផ្តល់ទំព័រទទេផ្ទាល់ខ្លួនមួយឱ្យសុផល"],
                then: ["Now Claude asks politely and tells nothing about Malis. Every customer needs an own page.", "ឥឡូវនេះ Claude សួរដោយគួរសម ហើយមិនប្រាប់អ្វីអំពីម៉ាលីសទេ។ អតិថិជនម្នាក់ៗត្រូវការទំព័រផ្ទាល់ខ្លួន។"],
                edits: [
                  {
                    cell: 4,
                    from: "sophal = malis",
                    to: "sophal = []",
                  },
                ],
                go: true,
                out: "Claude: I do not know the colour of your car. Can you tell me?",
              },
              {
                label: ["Lower the limit again", "បន្ថយដែនកំណត់ម្តងទៀត"],
                then: ["Still the car of Malis. The length of the answer is not the problem here.", "នៅតែជារថយន្តរបស់ម៉ាលីស។ ប្រវែងចម្លើយមិនមែនជាបញ្ហានៅទីនេះទេ។"],
                edits: [
                  {
                    cell: 2,
                    from: "limit = 1000",
                    to: "limit = 10",
                  },
                ],
                go: false,
                out: "Claude: Your car is red.",
              },
            ],
          },
          phone: {
            who: "sophal",
            asked: "What colour is my car?",
          },
        },
      ],
    },
  ],
  notes: {
    1: [
      { find: "client = Anthropic()", text: ["Open the line to Claude.", "បើកការតភ្ជាប់ទៅ Claude។"] },
      { find: "def add_user_message", text: ["Write down what the customer says.", "កត់ទុកអ្វីដែលអតិថិជននិយាយ។"] },
      { find: "def add_assistant_message", text: ["Write down what Claude says.", "កត់ទុកអ្វីដែល Claude និយាយ។"] },
    ],
    2: [
      { find: "model =", text: ["Which Claude answers.", "Claude មួយណាដែលឆ្លើយ។"] },
      { find: "limit =", text: ["The longest answer that we allow, in tokens.", "ចម្លើយវែងបំផុតដែលយើងអនុញ្ញាត គិតជា token។"] },
      { find: "messages=messages", text: ["What Claude gets to read.", "អ្វីដែល Claude ត្រូវអាន។"] },
    ],
    3: [
      { find: "malis = []", text: ["An empty page for Malis.", "ទំព័រទទេសម្រាប់ម៉ាលីស។"] },
      { find: "for text in", text: ["Malis writes two messages, one after the other.", "ម៉ាលីសសរសេរសារពីរ ជាប់ៗគ្នា។"] },
      { find: "answer = chat(malis", text: ["Send the page to Claude. Look carefully at what stands in the brackets.", "ផ្ញើទំព័រទៅ Claude។ សូមមើលដោយប្រុងប្រយ័ត្នថានៅក្នុងវង់ក្រចកមានអ្វី។"] },
    ],
    4: [
      { find: "sophal =", text: ["Which page does Sophal get?", "តើសុផលទទួលបានទំព័រមួយណា?"] },
    ],
  },
  done: ["Well done! Four faults, four repairs. This is the daily work of a developer, and also the style of the exam questions.", "ធ្វើបានល្អ! កំហុសបួន ការជួសជុលបួន។ នេះជាការងារប្រចាំថ្ងៃរបស់អ្នកអភិវឌ្ឍកម្មវិធី ហើយក៏ជារបៀបសំណួរប្រឡងដែរ។"],
};
