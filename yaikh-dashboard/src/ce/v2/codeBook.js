// CE v2 · what each motion code means, in our own words (Gamini, 2027-01-01: "like the accounting codes: for this code, this is the
// explanation, but this explanation we give by a picture or a short video"). One line for each code:
//   code | group | motion | what the hands do | name | explanation: English | Khmer | Chinese
// The code names of GSD stand here only as pointers; the words and the times are ours, nothing is taken from a GSD table or
// text. The Khmer and Chinese names come from ceDict.js, where the English name is the key. For an IE to check.
import { ceTranslate } from "./ceI18n";

export const GROUPS = ["Take and match", "Line up and adjust", "Fold and open", "Cut", "Put aside", "Machine handling", "Take", "Place", "Body, legs and eyes", "Sewing", "Other"];
const [MATCH, LINE, FOLD, CUT, AWAY, MACH, TAKE, PLACE, BODY, SEW, OTHER] = GROUPS;
const BY_MOTION = { reach: TAKE, grasp: TAKE, move: PLACE, position: PLACE, guide: SEW, hold: MACH, control: MACH, cut: CUT, release: AWAY, body: BODY, inspect: BODY, idle: OTHER };
/** The group a code stands in; a code from an older save is placed by its motion. */
export const groupOf = (c) => (GROUPS.includes(c.cat) ? c.cat : BY_MOTION[c.k] || OTHER);

export const MAX_CLIPS = 6;

const parse = (raw) => raw.trim().split("\n").map((l) => { const [code, cat, k, of, name, en, km, zh] = l.split("|").map((x) => x.trim()); return { code, cat: GROUPS[Number(cat)], k, of: of ? of.split(" ") : [], name, en, km, zh }; });
const BOOK = {
  GSD: parse(`
MG2T|0|grasp|reach grasp move position|Take two parts together and match them|Both hands go out at the same time, each takes a part, and the two edges are put together.|ដៃទាំងពីរឈោងទៅព្រមគ្នា ដៃម្ខាងយកផ្នែកមួយ ហើយផ្គូផ្គងគែមទាំងពីរចូលគ្នា។|双手同时伸出，各取一片，把两边对在一起。
MG2S|0|grasp|reach grasp move reach grasp move position|Take two parts one by one and match them|The worker takes the first part and lays it down, then takes the second part, puts it on the first and lines up the edges with both hands.|កម្មករយកផ្នែកទីមួយមកដាក់ រួចយកផ្នែកទីពីរមកដាក់ពីលើ ហើយតម្រឹមគែមដោយដៃទាំងពីរ។|工人先取第一片放好，再取第二片叠在上面，用双手把边对齐。
FOOT|0|move|move position|Bring the work to the needle|The matched work is brought under the machine foot, ready to sew.|យកផ្នែកដែលផ្គូផ្គងរួច ទៅដាក់ក្រោមជើងម៉ាស៊ីន ត្រៀមដេរ។|把对好的裁片送到压脚下，准备车缝。
MAPE|0|grasp|reach grasp move position|Add a part that is easy to take|One hand takes a part that is easy to get, for example from a holder, and adds it to the work at the needle.|ដៃម្ខាងយកផ្នែកដែលងាយយក ឧទាហរណ៍ពីប្រដាប់ដាក់ ហើយបន្ថែមទៅលើការងារនៅត្រង់ម្ជុល។|一只手取一片容易拿的裁片（例如放在架上的），加到针位的裁片上。
MAP1|0|grasp|reach grasp move position|Take a part and add it to the work|One hand takes another part and puts it on the work, while the other hand keeps the work in place.|ដៃម្ខាងយកផ្នែកមួយទៀតមកដាក់លើការងារ ខណៈដៃម្ខាងទៀតទប់ការងារឱ្យនៅនឹង។|一只手再取一片放到裁片上，另一只手按住裁片不动。
MAP2|0|grasp|reach grasp move grasp position|Take a part, use both hands to add it|One hand takes the part, for example a label, the other hand takes hold of it too, and both hands place it on the work.|ដៃម្ខាងយកផ្នែក ឧទាហរណ៍ស្លាក ដៃម្ខាងទៀតជួយកាន់ ហើយដៃទាំងពីរដាក់វាលើការងារ។|一只手取裁片（例如商标），另一只手接住，双手一起放到裁片上。
AM2P|1|position|grasp position|Line up two edges|Sewing stops. Both hands take the two parts again and put their edges together for the next run.|ឈប់ដេរ។ ដៃទាំងពីរចាប់ផ្នែកទាំងពីរម្តងទៀត ហើយតម្រឹមគែមចូលគ្នាសម្រាប់ដេរវគ្គបន្ទាប់។|停车后，双手重新拿住两片，把边对齐，准备下一段车缝。
AJPT|1|position|grasp position|Line up one edge|Sewing stops. One hand takes the top part and puts its edge back in place.|ឈប់ដេរ។ ដៃម្ខាងចាប់ផ្នែកខាងលើ ហើយដាក់គែមវាឱ្យត្រង់កន្លែងវិញ។|停车后，一只手拿住上层裁片，把边重新放正。
ARPN|1|move|grasp move position control|Lift the work and set it again|The foot goes up, the work is taken out or turned round, and it is put under the needle again.|លើកជើងម៉ាស៊ីន យកការងារចេញ ឬបង្វិល រួចដាក់ចូលក្រោមម្ជុលវិញ។|抬起压脚，把裁片取出或转向，再重新放到针下。
APSH|1|move|grasp move|Slide the work into place|The hand stays flat on the work and slides it on the table, without lifting it.|បាតដៃសង្កត់លើការងារ ហើយរុញវាលើតុ ដោយមិនលើកឡើង។|手平放在裁片上，在台面上滑动到位，不抬起。
FFLD|2|position|grasp move position|Fold the part|The edge or the whole part is folded over, for example for a hem or a label.|បត់គែម ឬផ្នែកទាំងមូល ឧទាហរណ៍ សម្រាប់ជាយ ឬស្លាក។|把裁片的边或整片折过来，例如下摆折边或商标对折。
FCRS|2|position|grasp move hold|Press a crease with the fingers|The folded edge is pressed between the fingers, so the crease stays.|សង្កត់គែមដែលបត់ដោយម្រាមដៃ ដើម្បីឱ្យស្នាមបត់នៅជាប់។|用手指压住折好的边，使折痕保持。
FUNF|2|move|grasp move|Open the part and lay it out|The folded or hanging part is opened and laid flat where it will be sewn.|លាតផ្នែកដែលបត់ ឬព្យួរ ហើយដាក់ឱ្យរាបនៅកន្លែងត្រូវដេរ។|把折着或挂着的裁片展开，平放在要车缝的位置。
TCUT|3|cut|reach grasp position cut release|Pick up scissors, cut, put them down|The hand takes the scissors, makes the first cut and puts them back.|ដៃយកកន្ត្រៃ កាត់លើកទីមួយ ហើយទុកវាវិញ។|手拿起剪刀，剪第一刀，再放回。
TCAT|3|cut|position cut|Make one cut|One more cut with the scissors already in the hand.|កាត់ម្តងទៀត ដោយកន្ត្រៃនៅក្នុងដៃរួចហើយ។|剪刀已在手中，再剪一刀。
TBLD|3|cut|grasp move|Pull the thread over a fixed blade|The thread is pulled across a blade that is fixed to the machine.|ទាញអំបោះឆ្លងកាត់កាំបិតដែលភ្ជាប់ជាមួយម៉ាស៊ីន។|把线拉过固定在机器上的刀片。
TDCH|3|cut|grasp position cut release|Cut parts out of a chain|Small parts sewn one after another are cut apart and put on the pile.|កាត់ផ្នែកតូចៗដែលដេរតគ្នា ឱ្យដាច់ពីគ្នា ហើយដាក់លើគំនរ។|把连续车在一起的小裁片剪开，放到堆上。
AS1H|4|release|grasp move release|Put the work away with one hand|One hand takes the finished work and puts it on the pile or back on the hanger line.|ដៃម្ខាងយកការងារដែលរួច ទៅដាក់លើគំនរ ឬត្រឡប់ទៅខ្សែព្យួរវិញ។|一只手把做好的裁片放到堆上，或送回吊挂线。
AS2H|4|release|grasp move release|Put the work away with both hands|Both hands lift the finished work and lay it neatly on the pile.|ដៃទាំងពីរលើកការងារដែលរួច ទៅដាក់លើគំនរឱ្យមានរបៀប។|双手抬起做好的裁片，整齐放到堆上。
MS1A|5|control|control control|First stitches to hold the seam|A few stitches are sewn to hold the parts. The exact place of the stop does not matter.|ដេរពីរបីថ្នេរដើម្បីទប់ផ្នែក។ កន្លែងឈប់មិនចាំបាច់ត្រូវច្បាស់លាស់ទេ។|先车几针固定裁片，停针位置不需要很准。
MS1B|5|control|control position control|A few stitches, stop near the mark|A few stitches are sewn and the machine stops close to the mark.|ដេរពីរបីថ្នេរ ហើយឈប់ជិតសញ្ញា។|车几针，在记号附近停下。
MS1C|5|control|control position control|A few stitches, stop exactly on the mark|A few stitches are sewn and the needle must stop exactly on the mark.|ដេរពីរបីថ្នេរ ហើយម្ជុលត្រូវឈប់ចំសញ្ញា។|车几针，针必须正好停在记号上。
MHDW|5|control|reach grasp move release|Turn the hand wheel|The hand turns the wheel of the machine to raise or lower the needle.|ដៃបង្វិលកង់ម៉ាស៊ីន ដើម្បីលើក ឬទម្លាក់ម្ជុល។|用手转动机器手轮，抬起或放下针。
MBTB|5|control|reach control control|Backtack with the lever|At the start of the seam the hand presses the lever, and the machine sews back a few stitches.|នៅដើមថ្នេរ ដៃសង្កត់ដងឃ្នាស់ ហើយម៉ាស៊ីនដេរថយក្រោយពីរបីថ្នេរ។|起缝时用手按倒缝杆，机器倒车几针。
MBTE|5|control|reach control control|Backtack with the lever at the end|At the end of the seam the hand presses the lever, and the machine sews back a few stitches.|នៅចុងថ្នេរ ដៃសង្កត់ដងឃ្នាស់ ហើយម៉ាស៊ីនដេរថយក្រោយពីរបីថ្នេរ។|收尾时用手按倒缝杆，机器倒车几针。
GP1E|6|grasp|reach grasp|Take one part that is easy to take|One hand takes a part that lies alone and is easy to hold.|ដៃម្ខាងយកផ្នែកដែលនៅដាច់ដោយឡែក ហើយងាយកាន់។|一只手取一片单独放着、容易拿的裁片。
GP1H|6|grasp|reach grasp|Take one part with one hand|One hand goes to a part that lies among others, on a pile or a hanger, and takes hold of it.|ដៃម្ខាងឈោងទៅយកផ្នែកមួយក្នុងចំណោមផ្នែកផ្សេងៗ នៅលើគំនរ ឬលើប្រដាប់ព្យួរ។|一只手伸向堆中或挂架上的一片裁片，把它拿住。
GP2H|6|grasp|reach grasp|Take one part with both hands|Both hands take hold of one part, because it is big or soft.|ដៃទាំងពីរចាប់ផ្នែកតែមួយ ព្រោះវាធំ ឬទន់។|裁片较大或较软，用双手一起拿住。
GPCO|6|grasp|reach|Touch the part, no grasp|The hand only touches the part or the button. The fingers do not close.|ដៃគ្រាន់តែប៉ះផ្នែក ឬប៊ូតុង។ ម្រាមដៃមិនក្តាប់ទេ។|手只接触裁片或按钮，手指不抓握。
GPOH|6|grasp|grasp|Take the part from the other hand|One hand takes the part that the other hand is holding.|ដៃម្ខាងយកផ្នែកពីដៃម្ខាងទៀត។|一只手从另一只手中接过裁片。
GPAG|6|grasp|grasp|Hold the part better|The part is already in the hand. The fingers move a little to hold it better.|ផ្នែកនៅក្នុងដៃរួចហើយ។ ម្រាមដៃរំកិលបន្តិច ដើម្បីកាន់ឱ្យបានល្អជាង។|裁片已在手中，手指稍微移动，拿得更稳。
PPAL|7|move|move|Bring the part close to its place|The part is brought to about the right place. It does not need to be exact.|យកផ្នែកមកជិតកន្លែងរបស់វា។ មិនចាំបាច់ត្រូវចំទេ។|把裁片放到大概的位置，不需要很准。
PPOH|7|move|move release|Give the part to the other hand|One hand gives the part to the other hand.|ដៃម្ខាងហុចផ្នែកទៅដៃម្ខាងទៀត។|一只手把裁片交给另一只手。
PPST|7|release|move release|Put the part on the pile|The part is already in the hand and is laid neatly on the pile.|ផ្នែកនៅក្នុងដៃរួចហើយ គ្រាន់តែដាក់លើគំនរឱ្យមានរបៀប។|裁片已在手中，整齐放到堆上。
PPL1|7|position|position|Place the part exactly|The part must go exactly to one point, for example the edge at the needle.|ត្រូវដាក់ផ្នែកឱ្យចំកន្លែងមួយ ឧទាហរណ៍ គែមត្រង់ម្ជុល។|裁片必须准确放到一个点，例如针位的边。
PPL2|7|position|position position|Place both ends of the part exactly|First one end is placed exactly, then the other end.|ដាក់ចុងម្ខាងឱ្យចំកន្លែងជាមុន រួចដាក់ចុងម្ខាងទៀត។|先把一端准确放好，再放好另一端。
F|8|control|control|Press the pedal with the foot|A short move of the foot or the knee, on the pedal or the knee lift. The body stays in place.|ចលនាខ្លីនៃជើង ឬជង្គង់ លើឈ្នាន់ ឬដងលើកជើងម៉ាស៊ីន។ ខ្លួននៅនឹងកន្លែង។|脚或膝盖的短动作，踩踏板或顶膝提杆，身体不移动。
P|8|body|body|One step|One step of the leg. Count one each time a foot touches the floor.|ជំហានមួយ។ រាប់មួយរាល់ពេលជើងប៉ះដី។|走一步。脚每着地一次算一次。
B|8|body|body body|Bend down and come up|The body bends until the hands can reach below the knees, and comes up again.|ឱនខ្លួនរហូតដៃអាចទៅដល់ក្រោមជង្គង់ ហើយងើបឡើងវិញ។|弯腰到手能碰到膝盖以下，再直起身。
SIT|8|body|body|Sit down|The worker goes from standing to sitting on the chair.|កម្មករអង្គុយចុះលើកៅអី ពីការឈរ។|工人从站立到坐下。
STD|8|body|body|Stand up|The worker gets up from the chair and stands straight.|កម្មករក្រោកពីកៅអី ហើយឈរត្រង់។|工人从椅子上站起来，站直。
E|8|inspect|inspect|Look at the work|The eyes stop on one point to see if it is right, or move to another place.|ភ្នែកសម្លឹងមើលចំណុចមួយ ថាត្រឹមត្រូវឬអត់ ឬងាកមើលកន្លែងផ្សេង។|眼睛看一个点判断是否正确，或转看另一处。
S (cm)|9|guide|guide|Sew one run without a stop|The time is calculated from the seam, the stitches and the machine, not from a video.|ពេលវេលាគណនាពីថ្នេរ ចំនួនថ្នេរ និងម៉ាស៊ីន មិនមែនពីវីដេអូទេ។|时间由缝长、针数和机器计算，不看视频。`),
  OWN: parse(`
1010|6|reach|reach|Reach for the part|The hand goes out to the part. It does not hold it yet.|ដៃឈោងទៅរកផ្នែក តែមិនទាន់ចាប់ទេ។|手伸向裁片，还没有拿住。
1020|6|grasp|reach grasp|Take one piece|One hand takes one piece from the pile or the hanger.|ដៃម្ខាងយកមួយដុំ ពីគំនរ ឬប្រដាប់ព្យួរ។|一只手从堆中或挂架上取一片。
1030|6|grasp|reach grasp move|Take the bundle|Both hands take the whole bundle and bring it to the table.|ដៃទាំងពីរយកបាច់ទាំងមូល មកដាក់លើតុ។|双手把整扎裁片拿到台面上。
2010|7|move|move|Bring it to the machine|The piece is brought close to the machine foot.|យកដុំការងារមកជិតជើងម៉ាស៊ីន។|把裁片拿到压脚附近。
2020|7|position|position|Put the edge in place|The edge is put exactly at the needle.|ដាក់គែមឱ្យចំម្ជុល។|把边准确放到针位。
2030|1|position|grasp position|Match the marks|The two edges or the two marks are put together.|ផ្គូផ្គងគែមទាំងពីរ ឬសញ្ញាទាំងពីរ។|把两边或两个记号对在一起。
3020|5|hold|hold|Hold the part while sewing|The hand keeps the part flat while the machine sews.|ដៃទប់ផ្នែកឱ្យរាប ខណៈម៉ាស៊ីនកំពុងដេរ។|车缝时用手把裁片按平。
4010|5|control|control|Press the button|A finger or the foot starts the machine.|ម្រាមដៃ ឬជើង បើកម៉ាស៊ីន។|用手指或脚启动机器。
5010|3|cut|position cut|Cut the thread by hand|The thread is cut with the scissors in the hand.|កាត់អំបោះដោយកន្ត្រៃក្នុងដៃ។|用手中的剪刀剪线。
6010|4|release|grasp move release|Put it on the pile|The finished piece is put away.|ទុកដុំការងារដែលរួច ទៅលើគំនរ។|把做好的裁片放到一边。
7010|8|body|body|Turn to the next table|The worker turns or takes one step to the next table.|កម្មករងាក ឬឈានមួយជំហានទៅតុបន្ទាប់។|工人转身或走一步到下一张台。
8010|8|inspect|inspect|Check the work|The eyes look over the seam to see if it is right.|ភ្នែកពិនិត្យមើលថ្នេរ ថាត្រឹមត្រូវឬអត់។|用眼睛检查缝线是否正确。
8090|10|idle|idle|Wait or lost time|No work is done: waiting for parts, thread or the machine.|មិនមានការងារ៖ រង់ចាំផ្នែក អំបោះ ឬម៉ាស៊ីន។|没有工作：等裁片、等线或等机器。
3010|9|guide|guide|Sew|The time is calculated from the seam, the stitches and the machine, not from a video.|ពេលវេលាគណនាពីថ្នេរ ចំនួនថ្នេរ និងម៉ាស៊ីន មិនមែនពីវីដេអូទេ។|时间由缝长、针数和机器计算，不看视频。`),
};
export const bookCodes = (set) => BOOK[set] || [];
/** The entry of a code. A code made from another standard's code (`ref`: [set, code]) shares that one's words and clips. */
export const entryOf = (set, c) => { const [s, x] = c.ref || [set, c.code]; return bookCodes(s).find((e) => e.code === x) || null; };
/** Name and explanation in Khmer, English and Chinese; what a person wrote wins. */
export const wordsOf = (set, c) => { const e = entryOf(set, c), own = c.say || {}, name = c.desc || (e && e.name) || "", t = (lang) => { const v = ceTranslate(lang, name); return v === name ? "" : v; };
  return { km: { name: t("km"), text: e ? e.km : "", ...own.km }, en: { name, text: e ? e.en : "", ...own.en }, zh: { name: t("zh"), text: e ? e.zh : "", ...own.zh } }; };
/** The examples people attached to a code, six at most. */
export const clipsOf = (c) => (Array.isArray(c.clips) ? c.clips : []);
/** What the hands do, as basic motions. */
export const handsOf = (set, c) => { const e = entryOf(set, c); return c.of || (e && e.of) || [c.k]; };
/** Our own time for a code: the average length of its clips, in TMU; null without a video clip. */
export const clipTmu = (clips) => { const l = clips.filter((x) => x.len > 0); return l.length ? Math.round(l.reduce((t, x) => t + x.len, 0) / l.length / 0.036) : null; };
