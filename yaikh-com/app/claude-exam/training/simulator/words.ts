/* The words of the simulator, the same in every lesson. [English, Khmer]; Khmer checked with Gemini, 2027-01-01. */
import type { Pair } from "@/lib/exam-training";
import type { Part, Who } from "./types";

export const TOWERS: Record<"messages" | "work" | "output" | "code", Pair> = {
  messages: ["Messages", "សារ"], work: ["Your working place", "កន្លែងធ្វើការរបស់អ្នក"], output: ["The output", "លទ្ធផល"], code: ["Code", "កូដ"],
};
export const NOT_REAL: Pair = ["This is a practice editor from Texlink. The key is not real, and the answers are prepared. It costs nothing.", "នេះជាកម្មវិធីសរសេរកូដសម្រាប់អនុវត្តរបស់ Texlink។ Key នេះមិនមែនជា key ពិតទេ ហើយចម្លើយត្រូវបានរៀបចំទុកជាមុន។ វាឥតគិតថ្លៃ។"];
export const SIM = {
  /** Tower 2 on a phone. */ place: ["Working place", "កន្លែងធ្វើការ"], files: ["Files", "ឯកសារ"], newFile: ["New file", "ឯកសារថ្មី"], paste: ["Paste here", "បិទភ្ជាប់ទីនេះ"], replace: ["Replace the old code", "ជំនួសកូដចាស់"], rename: ["Give it a name", "ដាក់ឈ្មោះឱ្យវា"],
  make: ["Make the file", "បង្កើតឯកសារ"], wrongName: ["Not quite this name.", "ឈ្មោះមិនទាន់ត្រឹមត្រូវទេ។"],
  unknown: ["This practice knows only the code of this step. Copy it and paste it again.", "លំហាត់នេះស្គាល់តែកូដសម្រាប់ជំហាននេះប៉ុណ្ណោះ។ សូមចម្លងវា ហើយបិទភ្ជាប់ម្តងទៀត។"],
  restore: ["Put the code of this step back", "ដាក់កូដសម្រាប់ជំហាននេះវិញ"], order: ["Now run the cells in this order: {x}", "ឥឡូវនេះ សូមដំណើរការ cell តាមលំដាប់នេះ៖ {x}"],
  change: ["Change this", "ប្តូរអត្ថបទនេះ"], into: ["to this", "ទៅជាអត្ថបទនេះ"], again: ["Start again", "ចាប់ផ្តើមម្តងទៀត"],
  wait: ["The result appears here.", "លទ្ធផលនឹងបង្ហាញនៅទីនេះ។"], go: ["Your request goes to Claude…", "Request របស់អ្នកកំពុងត្រូវបានផ្ញើទៅ Claude…"], back: ["The answer comes back…", "ចម្លើយកំពុងត្រឡប់មកវិញ…"], yours: ["Your code", "កូដរបស់អ្នក"],
  nothing: ["No text appears. This is fine.", "គ្មានអត្ថបទបង្ហាញទេ។ នេះមិនមែនជាបញ្ហាទេ។"],
  tap: ["Click a part of the response to read what it means.", "សូមចុចលើផ្នែកណាមួយនៃ response ដើម្បីអានអត្ថន័យរបស់វា។"],
  grows: ["Your whole code grows here. Click a line to read what it means. You do not need to remember it.", "កូដទាំងមូលរបស់អ្នកកើនឡើងនៅទីនេះ។ ចុចលើបន្ទាត់មួយ ដើម្បីអានអត្ថន័យរបស់វា។ អ្នកមិនចាំបាច់ចងចាំវាទេ។"],
} satisfies Record<string, Pair>;
export const PHONE: Record<Who, Pair> = { malis: ["Malis's phone", "ទូរសព្ទរបស់ម៉ាលីស"], sophal: ["Sophal's phone", "ទូរសព្ទរបស់សុផល"], customer: ["The customer's phone", "ទូរសព្ទរបស់អតិថិជន"] };
export const PARTS: Record<Part, Pair> = {
  content: ["The answer of Claude. This is the part for the customer.", "ចម្លើយរបស់ Claude។ នេះជាផ្នែកសម្រាប់អតិថិជន។"],
  model: ["Which Claude answered.", "ម៉ូដែល Claude មួយណាដែលបានឆ្លើយ។"],
  role: ["Who wrote this message. \"assistant\" is Claude.", "នរណាបានសរសេរសារនេះ។ «assistant» គឺ Claude។"],
  stop_reason: ["Why Claude stopped. \"end_turn\" means finished, \"max_tokens\" means cut.", "មូលហេតុដែល Claude ឈប់។ «end_turn» មានន័យថាចប់ «max_tokens» មានន័យថាត្រូវបានកាត់។"],
  usage: ["How many tokens went in and came out. This is what you pay for.", "ចំនួន token ដែលចូល និងចេញ។ នេះជាផ្នែកដែលអ្នកត្រូវបង់ប្រាក់។"],
  ThinkingBlock: ["Claude was thinking before it answered. The customer does not see this.", "Claude បានគិតមុនពេលឆ្លើយ។ អតិថិជនមិនឃើញផ្នែកនេះទេ។"],
};
