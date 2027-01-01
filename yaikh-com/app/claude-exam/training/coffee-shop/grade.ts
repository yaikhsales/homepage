/* Step 3: the student may answer AI's five questions in their own words. Clear answers are understood here, at once and on
 * the student's own computer; only the unclear ones go to the live AI. */
const ZERO = 0x17e0;
const plain = (x: string) => x.toLowerCase().replace(/[\u17e0-\u17e9]/g, (d) => String(d.charCodeAt(0) - ZERO)).replace(/[,.\u200b](?=\d{3})/g, "").replace(/\u200b/g, "");
const has = (x: string, ...r: RegExp[]) => r.filter((e) => e.test(x)).length;

/** true = right, false = wrong, null = not sure. */
export function grade(question: number, answer: string): boolean | null {
  const x = plain(answer);
  if (has(x, /\b(not|no|don'?t|isn'?t|never|without)\b|មិន/)) return /not sure|don'?t know|no idea|មិនប្រាកដ|មិនដឹង/.test(x) ? false : null;
  switch (question) {
    case 0: return has(x, /customer|website|អតិថិជន|គេហទំព័រ/) ? null : has(x, /sokha|owner|seller|សុខា|ម្ចាស់|អ្នកលក់/) ? true : null;
    case 1: return has(x, /logo|more customer|advert|facebook|ឡូហ្គោ|អតិថិជនបន្ថែម/) ? false : has(x, /\badd|total|count|calculat|\bsum|by hand|បូក|សរុប|គណនា|គិតលុយ|រាប់លុយ/) ? true : null;
    case 2: {
      const drinks = has(x, /iced coffee|black coffee|កាហ្វេទឹកកក/, /milk|ទឹកដោះគោ/, /tea|តែ/, /soda|passion|សូដា|ផាសិន/), prices = has(x, /4000|\b4\s?k\b|4 ?ពាន់/, /5000|\b5\s?k\b|5 ?ពាន់/);
      return drinks >= 4 && prices === 2 ? true : /choose for me|you choose|ជ្រើសរើសឱ្យ/.test(x) ? false : null;
    }
    case 3: return has(x, /cup|how many|number|កែវ/, /total|money|សរុប|លុយ|ប្រាក់/, /best|most|popular|ដាច់/) >= 2 ? true : null;
    case 4: { const good = has(x, /khmer|ខ្មែរ/, /riel|រៀល/), bad = has(x, /english|dollar|usd|\$|អង់គ្លេស|ដុល្លារ/); return good === 2 && !bad ? true : bad && !good ? false : null; }
    default: return null;
  }
}
