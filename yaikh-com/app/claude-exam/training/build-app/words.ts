import type { Pair } from "@/lib/exam-training";

/** Our own labels around practice 4, [English, Khmer]. */
export const SAY = {
  toBuild: ["Start building", "ចាប់ផ្តើមបង្កើត"],
  look: ["Look at the app again", "មើលកម្មវិធីម្តងទៀត"],
  notYet: ["Your rounds and what you found will appear here.", "ចំនួនជុំ និងអ្វីដែលអ្នករកឃើញ នឹងបង្ហាញនៅទីនេះ។"],
  finish: ["Finish the practice", "បញ្ចប់លំហាត់"],
  optional: ["You can write your answers here, but you do not have to.", "អ្នកអាចសរសេរចម្លើយនៅទីនេះ ប៉ុន្តែមិនចាំបាច់ក៏បាន។"],
  onDevice: ["Your texts stay on this device.", "អត្ថបទរបស់អ្នកត្រូវបានរក្សាទុកតែនៅលើឧបករណ៍នេះប៉ុណ្ណោះ។"],
  noProject: ["You have no own project on this device. You can take any small job that you like.", "អ្នកគ្មានគម្រោងផ្ទាល់ខ្លួននៅលើឧបករណ៍នេះទេ។ អ្នកអាចយកការងារតូចណាមួយដែលអ្នកចូលចិត្ត។"],
  drawn: ["These are drawings, not real photos.", "ទាំងនេះជារូបគំនូរ មិនមែនជារូបថតពិតទេ។"],
  phoneOf: ["Whose screen do you want to see?", "តើអ្នកចង់មើលអេក្រង់របស់នរណា?"],
  /** The answer of AI about the photo page when nobody asked for a short one. The change of the booking page is hidden at the end. */
  long: [
    "The page is ready. I thought about many things. Photos are very important for a car wash. A good photo has enough light. The page has a title, a picture and a text under the picture. The title is blue, because blue is a calm color. The picture has round corners, because round corners look friendly. I tried three sizes for the text and chose the middle one. I also looked at the space around the picture. By the way, I also changed the booking page a little. Please try it.",
    "ទំព័ររួចរាល់ហើយ។ ខ្ញុំបានគិតអំពីរឿងជាច្រើន។ រូបថតសំខាន់ណាស់សម្រាប់សេវាលាងរថយន្ត។ រូបថតល្អត្រូវមានពន្លឺគ្រប់គ្រាន់។ ទំព័រនេះមានចំណងជើង រូបភាព និងអត្ថបទនៅក្រោមរូបភាព។ ចំណងជើងមានពណ៌ខៀវ ព្រោះពណ៌ខៀវជាពណ៌ស្ងប់ស្ងាត់។ រូបភាពមានជ្រុងមូល ព្រោះជ្រុងមូលមើលទៅរួសរាយ។ ខ្ញុំបានសាកល្បងអត្ថបទបីទំហំ ហើយជ្រើសរើសទំហំមធ្យម។ ខ្ញុំក៏បានពិនិត្យចន្លោះជុំវិញរូបភាពដែរ។ ម្យ៉ាងទៀត ខ្ញុំក៏បានកែទំព័រកក់បន្តិច។ សូមសាកល្បងវា។",
  ],
} satisfies Record<string, Pair>;

/** The words inside the app that the student builds. */
export const APP = {
  name: ["Night car wash", "លាងរថយន្តពេលយប់"],
  booking: ["Bookings", "ការកក់"], keys: ["Keys", "សោ"], photos: ["Photos", "រូបថត"],
  choose: ["Choose a time", "សូមជ្រើសរើសម៉ោង"], book: ["Book this time", "កក់ម៉ោងនេះ"], taken: ["Taken", "មានអ្នកកក់ហើយ"], booked: ["Your booking is saved.", "ការកក់របស់អ្នកត្រូវបានរក្សាទុក។"], all: ["All bookings", "ការកក់ទាំងអស់"],
  hotel: ["Hotel rooms", "បន្ទប់សណ្ឋាគារ"], room: ["Room {x} with breakfast", "បន្ទប់ {x} រួមទាំងអាហារពេលព្រឹក"], bookRoom: ["Book a room", "កក់បន្ទប់"],
  myKey: ["My car key", "សោរថយន្តរបស់ខ្ញុំ"], now: ["Now: Piseth is cleaning car 12.", "ឥឡូវនេះ៖ ពិសិដ្ឋកំពុងលាងសម្អាតរថយន្ត ១២។"], keyReady: ["Your key is ready.", "សោរបស់អ្នករួចរាល់ហើយ។"], cleaning: ["Cleaning. Your key is not ready yet.", "កំពុងលាងសម្អាត។ សោរបស់អ្នកមិនទាន់រួចរាល់ទេ។"],
  down: ["I am coming down", "ខ្ញុំកំពុងចុះមក"], sent: ["The shop has your message.", "ហាងបានទទួលសាររបស់អ្នកហើយ។"], allKeys: ["All keys", "សោទាំងអស់"], tonight: ["The keys for tonight", "សោសម្រាប់យប់នេះ"],
  key: ["Key", "សោ"], car: ["Car", "រថយន្ត"], time: ["Time", "ម៉ោង"], owner: ["Name", "ឈ្មោះ"], state: ["Now", "ឥឡូវនេះ"], ready: ["Ready", "រួចរាល់"], isCleaning: ["Cleaning", "កំពុងលាងសម្អាត"],
  myCar: ["My car: car 12, white", "រថយន្តរបស់ខ្ញុំ៖ លេខ ១២ ពណ៌ស"], before: ["Before", "មុន"], after: ["After", "ក្រោយ"], photo: ["Photo", "រូបថត"], others: ["Photos of all cars", "រូបថតរថយន្តទាំងអស់"], carNo: ["Car {x}", "រថយន្ត {x}"],
} satisfies Record<string, Pair>;

/** The hours of the car wash, and the ones that AI guesses when nobody tells it. */
export const NIGHT: Pair[] = [["8:00 PM", "ម៉ោង ៨ យប់"], ["9:00 PM", "ម៉ោង ៩ យប់"], ["10:00 PM", "ម៉ោង ១០ យប់"], ["11:00 PM", "ម៉ោង ១១ យប់"], ["12:00 at night", "ម៉ោង ១២ យប់"], ["1:00 AM", "ម៉ោង ១ យប់"], ["2:00 AM", "ម៉ោង ២ យប់"], ["3:00 AM", "ម៉ោង ៣ យប់"]];
export const DAY: Pair[] = [["8:00 AM", "ម៉ោង ៨ ព្រឹក"], ["9:00 AM", "ម៉ោង ៩ ព្រឹក"], ["10:00 AM", "ម៉ោង ១០ ព្រឹក"], ["11:00 AM", "ម៉ោង ១១ ព្រឹក"], ["2:00 PM", "ម៉ោង ២ រសៀល"], ["3:00 PM", "ម៉ោង ៣ រសៀល"], ["4:00 PM", "ម៉ោង ៤ រសៀល"], ["5:00 PM", "ម៉ោង ៥ ល្ងាច"]];
