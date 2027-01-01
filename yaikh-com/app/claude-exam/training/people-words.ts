/* The people who write to the student in our practices, and what Yai, the trainer, says in every step. [English, Khmer], written by the
 * "Claude Certification class" session from Gamini's idea (2026-12-31). The apps are only named: nothing is sent and nothing is connected. */
import type { Pair } from "@/lib/exam-training";

export type PersonId = "sokha" | "vanna" | "bopha" | "rithy" | "malis" | "piseth" | "sophal" | "yai";
export type Said = { from: PersonId; text: Pair };
export const PEOPLE: Record<PersonId, { name: Pair; app: "Telegram" | "WhatsApp" | "Facebook" | "Yai"; about: Pair }> = {
  sokha: {
    name: ["Sokha", "សុខា"],
    app: "Telegram",
    about: ["Owner of the coffee shop", "ម្ចាស់ហាងកាហ្វេ"]
  },
  vanna: {
    name: ["Vanna", "វណ្ណា"],
    app: "WhatsApp",
    about: ["Works in the coffee shop", "ធ្វើការនៅក្នុងហាងកាហ្វេ"]
  },
  bopha: {
    name: ["Bopha", "បុប្ផា"],
    app: "Facebook",
    about: ["Buys coffee here", "ទិញកាហ្វេនៅទីនេះ"]
  },
  rithy: {
    name: ["Rithy", "រិទ្ធី"],
    app: "Telegram",
    about: ["Owner of the business", "ម្ចាស់អាជីវកម្ម"]
  },
  malis: {
    name: ["Malis", "ម៉ាលីស"],
    app: "Facebook",
    about: ["Car owner", "ម្ចាស់រថយន្ត"]
  },
  piseth: {
    name: ["Piseth", "ពិសិដ្ឋ"],
    app: "WhatsApp",
    about: ["Cleaning team", "ក្រុមលាងសម្អាត"]
  },
  sophal: {
    name: ["Sophal", "សុផល"],
    app: "WhatsApp",
    about: ["Key keeper", "អ្នកកាន់សោ"]
  },
  yai: {
    name: ["Yai", "Yai"],
    app: "Yai",
    about: ["Your trainer", "គ្រូបង្វឹករបស់អ្នក"]
  }
};

export const LABELS = {
  chatTitle: ["Chat with AI to build your app", "ជជែកជាមួយ AI ដើម្បីបង្កើតកម្មវិធីរបស់អ្នក"],
  practice: ["This is only practice. These are not real Telegram, WhatsApp or Facebook messages.", "នេះគ្រាន់តែជាលំហាត់អនុវត្តប៉ុណ្ណោះ។ ទាំងនេះមិនមែនជាសារ Telegram, WhatsApp ឬ Facebook ពិតប្រាកដទេ។"],
  seen: ["Yes, I see it.", "បាទ/ចាស ខ្ញុំឃើញហើយ។"],
  again: ["Show me again.", "សូមបង្ហាញខ្ញុំម្តងទៀត។"]
} satisfies Record<string, Pair>;

export const YAI = {
  hello: ["Hello! I am Yai, your trainer. I will tell you what to do next. Press Start when you are ready.", "សួស្តី! ខ្ញុំឈ្មោះ Yai ជាគ្រូបង្វឹករបស់អ្នក។ ខ្ញុំនឹងប្រាប់អ្នកថាត្រូវធ្វើអ្វីបន្ទាប់។ សូមចុច «ចាប់ផ្តើម» ពេលអ្នករួចរាល់។"],
  newMessage: ["You have a new message. Read it first.", "អ្នកមានសារថ្មីមួយ។ សូមអានវាជាមុនសិន។"],
  toChat: ["Good. Now go to the chat with AI.", "ល្អណាស់។ ឥឡូវនេះ សូមទៅជជែកជាមួយ AI។"],
  toApp: ["Now look at your app. Did you see the change?", "ឥឡូវនេះ សូមមើលកម្មវិធីរបស់អ្នក។ តើអ្នកឃើញការផ្លាស់ប្តូរទេ?"],
  good: ["Very good! Let us go on.", "ល្អណាស់! យើងបន្តទៅមុខទៀត។"]
} satisfies Record<string, Pair>;
