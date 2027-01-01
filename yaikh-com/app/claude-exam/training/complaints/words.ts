import type { Pair } from "@/lib/exam-training";

/** The words around practice 2, [English, Khmer]. The ones both practices use are in ../coffee-shop/words and ../people-words. */
export const SAY = {
  lookFirst: ["First look at your app. What did the helper say, and what could it see?", "ជាដំបូង សូមមើលកម្មវិធីរបស់អ្នក។ តើជំនួយការបាននិយាយអ្វី ហើយវាអាចមើលឃើញអ្វី?"],
  screenFirst: ["First look at your app. What does Vanna's screen show?", "ជាដំបូង សូមមើលកម្មវិធីរបស់អ្នក។ តើអេក្រង់របស់វណ្ណាបង្ហាញអ្វី?"],
  changed: ["I changed the app.", "ខ្ញុំបានកែកម្មវិធីហើយ។"],
  sokhaChat: ["Sokha's chat with the helper", "ការជជែករបស់សុខាជាមួយជំនួយការ"],
  yourChat: ["Your chat with the helper", "ការជជែករបស់អ្នកជាមួយជំនួយការ"],
  one: ["Customer 1", "អតិថិជនទី ១"],
  two: ["Customer 2", "អតិថិជនទី ២"],
  screen: ["Vanna's screen", "អេក្រង់របស់វណ្ណា"],
  order: ["Bopha: 1 iced coffee, 4,000 riel", "បុប្ផា៖ កាហ្វេទឹកកក ១ កែវ ៤,០០០ រៀល"],
  card: ["Bank card number", "លេខកាតធនាគារ"],
  notReal: ["This number is made up. Never type a real card number here.", "លេខនេះមិនមែនជាលេខពិតទេ។ កុំវាយលេខកាតពិតនៅទីនេះ។"],
  fell: ["Fallen out of the context window", "ធ្លាក់ចេញពី context window"],
  later: ["This opens when you finish the step.", "ផ្នែកនេះនឹងបើក ពេលអ្នកបញ្ចប់ជំហាន។"],
  busy: ["The free AI is busy now. Here is an example.", "AI ឥតគិតថ្លៃកំពុងរវល់ឥឡូវនេះ។ នេះជាឧទាហរណ៍មួយ។"],
  trial: ["In this trial, the answer is prepared.", "ក្នុងការសាកល្បងនេះ ចម្លើយត្រូវបានរៀបចំទុកជាមុន។"],
  prepared: ["The answers in steps 1 to 8 are prepared.", "ចម្លើយពីជំហានទី ១ ដល់ទី ៨ ត្រូវបានរៀបចំទុកជាមុន។"],
  write: ["Write your question here", "សរសេរសំណួររបស់អ្នកនៅទីនេះ"],
  page: ["Shop's information page", "ទំព័រព័ត៌មានរបស់ហាង"],
  noChat: ["Your conversation with AI will appear here.", "ការសន្ទនារបស់អ្នកជាមួយ AI នឹងបង្ហាញនៅទីនេះ។"],
} satisfies Record<string, Pair>;

/** What the live helper of the last step knows. The student sees it and the free AI gets it (lib/practice-coach.ts). */
export const SHOP_PAGE: Pair[] = [
  ["Open every day from 6 in the morning, closed on holidays", "បើករៀងរាល់ថ្ងៃចាប់ពីម៉ោង ៦ ព្រឹក បិទនៅថ្ងៃឈប់សម្រាក"],
  ["Iced coffee: 4,000 riel", "កាហ្វេទឹកកក៖ ៤,០០០ រៀល"],
  ["Iced milk coffee: 5,000 riel", "កាហ្វេទឹកដោះគោទឹកកក៖ ៥,០០០ រៀល"],
  ["Green tea: 4,000 riel", "តែបៃតង៖ ៤,០០០ រៀល"],
  ["Passion soda: 5,000 riel", "សូដាផាសិន៖ ៥,០០០ រៀល"],
  ["5 cups or more: 10% off", "៥ កែវឡើងទៅ៖ បញ្ចុះតម្លៃ ១០%"],
  ["No delivery", "គ្មានសេវាដឹកជញ្ជូន"],
];
