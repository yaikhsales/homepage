import type { Pair } from "@/lib/exam-training";

/** The words around practice 2, [English, Khmer]. The ones both practices use are in ../coffee-shop/words. */
export const SAY = {
  from: ["Message from Dara", "សារពីតារា"],
  news: ["New message from Dara", "សារថ្មីពីតារា"],
  read: ["Read the message from Dara", "អានសារពីតារា"],
  look: ["Look at the desk", "មើលលើតុ"],
  landed: ["Now on the desk", "ឥឡូវនេះនៅលើតុ"],
  fell: ["Fallen off the desk", "ធ្លាក់ចេញពីលើតុ"],
  later: ["This opens when you finish the step.", "ផ្នែកនេះនឹងបើក ពេលអ្នកបញ្ចប់ជំហាន។"],
  live: ["In step 9, a free AI answers your own question. It is not Claude.", "នៅជំហានទី ៩ មាន AI ឥតគិតថ្លៃមួយឆ្លើយសំណួររបស់អ្នក។ វាមិនមែនជា Claude ទេ។"],
  busy: ["The free AI is busy now. Here is an example.", "AI ឥតគិតថ្លៃកំពុងរវល់ឥឡូវនេះ។ នេះជាឧទាហរណ៍មួយ។"],
  link: ["Practice link, it opens nothing", "តំណភ្ជាប់សម្រាប់ហាត់អនុវត្ត មិនអាចចុចបើកបានទេ"],
  first: ["Answer the question first.", "សូមឆ្លើយសំណួរជាមុនសិន។"],
  write: ["Write your question here", "សរសេរសំណួររបស់អ្នកនៅទីនេះ"],
  mine: ["Your question", "សំណួររបស់អ្នក"],
} satisfies Record<string, Pair>;
