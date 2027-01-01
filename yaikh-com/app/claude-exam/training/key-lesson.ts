/* Lesson 296766 "Getting an API key" as a small practice (Gamini, 2027-01-01: "a practical API key getting process, but it is not the real API key").
 * `then` = what happens after a choice; `go` = the student can go on. Nothing is called right or wrong. Facts: platform.claude.com/docs, get-api-key and
 * manage-claude/api-keys, 2027-01-01. Texts: session "Claude Certification class", Khmer checked with Gemini. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";

export type KeyChoice = { label: Pair; go: boolean; then: Pair };
export type KeyStep = { id: string; ask: Pair; empty?: Pair; button?: Pair; answer?: Pair; message?: { from: Pair; text: Pair }; choices?: KeyChoice[]; again?: Pair };
export type KeyLesson = {
  labels: Record<"keys" | "practice" | "name" | "expires" | "deleted" | "works" | "here", Pair> & { /** In the order of the choices of the step "place". */ places: Pair[] };
  notReal: Pair; screens: { id: string; title: Pair; steps: KeyStep[] }[]; later: { title: Pair; list: Pair[] }; done: Pair;
};

export const KEY_LESSON: KeyLesson = {
  labels: {
    keys: ["Your keys", "Key របស់អ្នក"],
    practice: ["Practice", "សម្រាប់អនុវត្ត"],
    name: ["Name", "ឈ្មោះ"],
    expires: ["Expires", "ផុតកំណត់"],
    deleted: ["Deleted", "បានលុប"],
    works: ["Works", "កំពុងដំណើរការ"],
    here: ["The key is here", "Key នៅទីនេះ"],
    places: [
      ["The server", "Server"],
      ["The app on the phone", "កម្មវិធីលើទូរសព្ទ"],
      ["GitHub", "GitHub"],
      ["The team's Telegram group", "ក្រុម Telegram របស់ក្រុមការងារ"],
    ],
  },
  notReal: ["This is a practice screen from Texlink. It is not Anthropic's website, and the key is not real. It costs nothing.", "នេះជាអេក្រង់អនុវត្តរបស់ Texlink។ វាមិនមែនជាគេហទំព័ររបស់ Anthropic ទេ ហើយ key នេះមិនមែនជា key ពិតទេ។ វាមិនអស់ប្រាក់ទេ។"],
  screens: [
    {
      id: "make",
      title: ["1. Make the key", "១. បង្កើត key"],
      steps: [
        {
          id: "open",
          ask: ["Your list of keys is empty. What do you press?", "បញ្ជី key របស់អ្នកនៅទទេ។ តើអ្នកចុចប៊ូតុងណា?"],
          empty: ["No keys yet", "មិនទាន់មាន key ទេ"],
          button: ["Create key", "បង្កើត key"],
        },
        {
          id: "name",
          ask: ["Give the key a name. In six months you have ten keys. Which name helps you then?", "ដាក់ឈ្មោះឱ្យ key។ ប្រាំមួយខែក្រោយ អ្នកនឹងមាន key ដប់។ តើឈ្មោះមួយណានឹងជួយអ្នកនៅពេលនោះ?"],
          choices: [
            { label: ["test", "ឈ្មោះ test"], go: false,
              then: ["Six months later you see three keys with the name \"test\". Which one can you delete? You do not know.", "ប្រាំមួយខែក្រោយ អ្នកឃើញ key បីដែលមានឈ្មោះ «test»។ តើអ្នកអាចលុបមួយណាបាន? អ្នកមិនដឹងទេ។"] },
            { label: ["car-wash-server", "ឈ្មោះ car-wash-server"], go: true,
              then: ["You see at once which app uses this key, and where it is.", "អ្នកអាចឃើញភ្លាមថាកម្មវិធីមួយណាប្រើ key នេះ ហើយវានៅឯណា។"] },
            { label: ["rithy", "ឈ្មោះ rithy"], go: false,
              then: ["Rithy now has two apps. Which one uses this key? You have to search.", "ឥឡូវនេះ រិទ្ធីមានកម្មវិធីពីរ។ តើកម្មវិធីមួយណាប្រើ key នេះ? អ្នកត្រូវស្វែងរក។"] },
          ],
        },
        {
          id: "expires",
          ask: ["How long should this key work? You cannot change it later.", "តើ key នេះគួរប្រើបានរយៈពេលប៉ុន្មាន? អ្នកមិនអាចប្តូរវាពេលក្រោយបានទេ។"],
          choices: [
            { label: ["3 hours", "៣ ម៉ោង"], go: false,
              then: ["At 1 o'clock at night the key ends. The chat of the car wash does not answer any more.", "នៅម៉ោង ១ យប់ key នឹងផុតកំណត់។ Chat របស់សេវាលាងរថយន្តនឹងលែងឆ្លើយតបទៀតហើយ។"] },
            { label: ["30 days", "៣០ ថ្ងៃ"], go: true,
              then: ["Good for a first test. Write the date in your calendar, and make a new key before it ends.", "ល្អសម្រាប់ការសាកល្បងដំបូង។ សូមកត់ថ្ងៃក្នុងប្រតិទិនរបស់អ្នក ហើយបង្កើត key ថ្មីមុនពេលវាផុតកំណត់។"] },
            { label: ["Never", "គ្មានថ្ងៃផុតកំណត់"], go: true,
              then: ["It works, but a key that gets out also works forever, until somebody deletes it. Professionals change their keys from time to time.", "វាដំណើរការ ប៉ុន្តែ key ដែលលេចធ្លាយក៏ដំណើរការជារៀងរហូតដែរ រហូតដល់មាននរណាម្នាក់លុបវា។ អ្នកជំនាញប្តូរ key របស់ពួកគេម្តងម្កាល។"] },
          ],
        },
        {
          id: "copy",
          ask: ["Here is your key. Look well: you see the whole key only this one time.", "នេះជា key របស់អ្នក។ សូមមើលឱ្យច្បាស់៖ អ្នកឃើញ key ទាំងមូលតែម្តងនេះប៉ុណ្ណោះ។"],
          choices: [
            { label: ["Copy the key", "ចម្លង key"], go: true,
              then: ["Copied. Now it needs a safe place.", "បានចម្លងហើយ។ ឥឡូវនេះវាត្រូវការកន្លែងមានសុវត្ថិភាព។"] },
            { label: ["Close the window", "បិទផ្ទាំងនេះ"], go: false,
              then: ["Now you see only the first and last letters. Nobody can show you the whole key again. Delete it and make a new one.", "ឥឡូវនេះ អ្នកឃើញតែអក្សរដំបូង និងចុងក្រោយប៉ុណ្ណោះ។ គ្មាននរណាអាចបង្ហាញ key ទាំងមូលដល់អ្នកម្តងទៀតបានទេ។ សូមលុបវា ហើយបង្កើត key ថ្មី។"] },
          ],
          again: ["Make a new key", "បង្កើត key ថ្មី"],
        },
      ],
    },
    {
      id: "keep",
      title: ["2. Keep it safe", "២. រក្សាវាឱ្យមានសុវត្ថិភាព"],
      steps: [
        {
          id: "place",
          ask: ["Where do you put the key?", "តើអ្នកដាក់ key នៅឯណា?"],
          choices: [
            { label: ["In the settings of the server", "ក្នុងការកំណត់របស់ server"], go: true,
              then: ["The app works, and no customer can see the key. The usual name there is ANTHROPIC_API_KEY. The SDK finds it by itself.", "កម្មវិធីដំណើរការ ហើយគ្មានអតិថិជនណាអាចមើលឃើញ key ទេ។ ឈ្មោះធម្មតានៅទីនោះគឺ ANTHROPIC_API_KEY។ SDK រកវាឃើញដោយខ្លួនឯង។"] },
            { label: ["Inside the app on the phone", "ក្នុងកម្មវិធីលើទូរសព្ទ"], go: false,
              then: ["500 car owners have the app, so 500 phones have your key. One of them knows how to open it.", "ម្ចាស់រថយន្ត ៥០០ នាក់មានកម្មវិធីនេះ ដូច្នេះទូរសព្ទ ៥០០ គ្រឿងមាន key របស់អ្នក។ មានម្នាក់ក្នុងចំណោមពួកគេចេះបើកមើលវា។"] },
            { label: ["In the code on GitHub", "ក្នុងកូដលើ GitHub"], go: false,
              then: ["The project is public. Programs search GitHub for keys, day and night.", "គម្រោងនេះជាសាធារណៈ។ មានកម្មវិធីស្វែងរក key លើ GitHub ទាំងយប់ទាំងថ្ងៃ។"] },
            { label: ["In the Telegram group of the team", "ក្នុងក្រុម Telegram របស់ក្រុមការងារ"], go: false,
              then: ["Later a new person joins the group and reads the old messages. Now they have the key too.", "ក្រោយមក មានមនុស្សថ្មីម្នាក់ចូលក្រុម ហើយអានសារចាស់ៗ។ ឥឡូវនេះ គាត់ក៏មាន key នោះដែរ។"] },
          ],
        },
        {
          id: "try",
          ask: ["The key is on the server. Try the app: \"Can you wash my car tonight?\"", "Key នៅលើ server ហើយ។ សូមសាកល្បងកម្មវិធី៖ «តើអាចលាងរថយន្តរបស់ខ្ញុំយប់នេះបានទេ?»"],
          button: ["Send", "ផ្ញើ"],
          answer: ["Yes, we wash cars at night. What time can we start?", "បាន យើងលាងរថយន្តនៅពេលយប់។ តើយើងអាចចាប់ផ្តើមនៅម៉ោងប៉ុន្មាន?"],
        },
        {
          id: "leak",
          message: {
            from: ["Vanna", "វណ្ណា"],
            text: ["Sorry! I put our code on GitHub, and the key was in it. I deleted the file after five minutes. Is everything fine now?", "សុំទោស! ខ្ញុំបានដាក់កូដរបស់យើងលើ GitHub ហើយ key នៅក្នុងនោះ។ ខ្ញុំបានលុបឯកសារក្រោយប្រាំនាទី។ តើឥឡូវនេះលែងមានបញ្ហាហើយឬ?"],
          },
          ask: ["What do you do first?", "តើអ្នកធ្វើអ្វីមុនគេ?"],
          choices: [
            { label: ["Nothing, the file is deleted", "មិនបាច់ធ្វើអ្វីទេ ព្រោះឯកសារត្រូវបានលុបហើយ"], go: false,
              then: ["GitHub keeps the old versions, and five minutes are enough to copy a key. Do not wait until somebody else stops it.", "GitHub រក្សាកំណែចាស់ៗទុក ហើយប្រាំនាទីគ្រប់គ្រាន់ដើម្បីចម្លង key។ កុំរង់ចាំឱ្យអ្នកដទៃបញ្ឈប់វា។"] },
            { label: ["Wait and look at the bill next month", "រង់ចាំ ហើយមើលវិក្កយបត្រនៅខែក្រោយ"], go: false,
              then: ["Strangers use your key for a whole month, and Rithy pays.", "មនុស្សចម្លែកប្រើ key របស់អ្នកពេញមួយខែ ហើយរិទ្ធីជាអ្នកបង់ប្រាក់។"] },
            { label: ["Delete this key and make a new one", "លុប key នេះ ហើយបង្កើត key ថ្មី"], go: true,
              then: ["The old key is dead at once. Put the new key on the server, and the app works again. Then look at the usage of the last hours.", "Key ចាស់លែងដំណើរការភ្លាម។ សូមដាក់ key ថ្មីលើ server ហើយកម្មវិធីនឹងដំណើរការឡើងវិញ។ បន្ទាប់មក សូមមើលការប្រើប្រាស់ក្នុងប៉ុន្មានម៉ោងចុងក្រោយ។"] },
          ],
        },
      ],
    },
  ],
  later: {
    title: ["When you make a real key one day", "នៅថ្ងៃដែលអ្នកបង្កើត key ពិត"],
    list: [
      ["A real key of Claude comes from the Claude Console. It begins with \"sk-ant-\".", "Key ពិតរបស់ Claude មកពី Claude Console។ វាចាប់ផ្តើមដោយ «sk-ant-»។"],
      ["The real screen looks different from this one and has some more choices.", "អេក្រង់ពិតមើលទៅខុសពីអេក្រង់នេះ ហើយមានជម្រើសខ្លះទៀត។"],
      ["Using a real key costs money. You do not need one for our lessons.", "ការប្រើ key ពិតត្រូវចំណាយប្រាក់។ អ្នកមិនត្រូវការវាសម្រាប់មេរៀនរបស់យើងទេ។"],
    ],
  },
  done: ["Well done. You made a key, kept it safe and saved Rithy's money.", "ធ្វើបានល្អ។ អ្នកបានបង្កើត key រក្សាវាឱ្យមានសុវត្ថិភាព និងបានជួយសន្សំប្រាក់របស់រិទ្ធី។"],
};
