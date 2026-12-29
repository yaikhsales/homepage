/* /claude-exam — "Claude Certification Exam" in the top menu (Gamini, 2026-12-29).
 *
 * What the Claude certification exams are and where to register. Facts come ONLY from Anthropic's own announcement
 * (SOURCE below, dated 23 July 2026, read 2026-12-29). Prices, pass marks and question counts are left out on purpose:
 * that page does not give them and other sites disagree. Yai does not run or sell these exams. */
import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ClaudeMark from "@/components/claude-mark";

const SOURCE = "https://www.claude.com/blog/four-role-based-claude-certifications";
const PARTNERS = "https://claude.com/partners";

export const metadata = {
  title: "Claude Certification Exam",
  description: "The four Claude certification exams by Anthropic: who each one is for, who can take them and where to register.",
};

type T3 = { km: string; en: string; zh: string };
const EXAMS: Array<{ name: string; level: T3; who: T3 }> = [
  { name: "Claude Certified Associate: Foundations", level: { km: "មូលដ្ឋាន", en: "Foundation", zh: "基础" },
    who: { km: "សម្រាប់អ្នកធ្វើការលើគម្រោងដែលប្រើ Claude ទាំងផ្នែកអាជីវកម្ម និងបច្ចេកទេស", en: "For anyone working on Claude projects, business or technical", zh: "适合参与 Claude 项目的业务或技术人员" } },
  { name: "Claude Certified Developer: Foundations", level: { km: "មូលដ្ឋាន", en: "Foundation", zh: "基础" },
    who: { km: "សម្រាប់វិស្វករដែលបង្កើតកម្មវិធីជាមួយ Claude", en: "For engineers who build applications with Claude", zh: "适合用 Claude 开发应用的工程师" } },
  { name: "Claude Certified Architect: Foundations", level: { km: "មូលដ្ឋាន", en: "Foundation", zh: "基础" },
    who: { km: "សម្រាប់អ្នករចនា និងបង្កើតប្រព័ន្ធភ្នាក់ងារជាមួយ Claude", en: "For architects who design and build agent systems with Claude", zh: "适合用 Claude 设计和搭建智能体系统的架构师" } },
  { name: "Claude Certified Architect: Professional", level: { km: "កម្រិតខ្ពស់", en: "Professional", zh: "专业" },
    who: { km: "កម្រិតខ្ពស់ សម្រាប់ប្រព័ន្ធសហគ្រាសធំៗ បន្ទាប់ពីកម្រិតមូលដ្ឋាន", en: "The advanced level for large enterprise systems, after a foundation exam", zh: "面向大型企业系统的高级认证，先通过基础级" } },
];
const STEPS: Array<{ title: T3; text: T3 }> = [
  { title: { km: "ចូលជាដៃគូ", en: "Be a partner", zh: "成为合作伙伴" },
    text: { km: "ការប្រឡងនេះសម្រាប់សមាជិក Claude Partner Network។ ការចូលជាសមាជិកគឺឥតគិតថ្លៃ។", en: "Exams are open to members of the Claude Partner Network. Membership is free.", zh: "考试面向 Claude Partner Network 成员，加入免费。" } },
  { title: { km: "រៀនត្រៀម", en: "Prepare", zh: "备考" },
    text: { km: "វគ្គត្រៀមប្រឡងនីមួយៗមាននៅ Anthropic Partner Academy ដោយឥតគិតថ្លៃសម្រាប់ដៃគូ។", en: "Each exam has a course in the Anthropic Partner Academy, free for partners.", zh: "每项考试在 Anthropic Partner Academy 都有备考课程，对合作伙伴免费。" } },
  { title: { km: "ប្រឡង", en: "Take the exam", zh: "参加考试" },
    text: { km: "Pearson រៀបចំការប្រឡងដោយមានអ្នកឃ្លាំមើល។ ត្រូវបញ្ជាក់អត្តសញ្ញាណមុនចាប់ផ្តើម។", en: "Pearson runs it with supervision. Your identity is checked before you start.", zh: "由 Pearson 监考，开考前需核验身份。" } },
  { title: { km: "ទទួលផ្លាកសញ្ញា", en: "Get the badge", zh: "获得徽章" },
    text: { km: "អ្នកប្រឡងជាប់ទទួលបានផ្លាកសញ្ញាឌីជីថលតាម Credly។", en: "Those who pass receive a digital badge through Credly.", zh: "通过者可获得 Credly 数字徽章。" } },
];

const Three = ({ t, big }: { t: T3; big?: boolean }) => (
  <>
    <span lang="km" className={`block font-bold leading-relaxed text-white ${big ? "text-[17px]" : "text-[15px]"}`}>{t.km}</span>
    <span className={`block leading-snug text-white/90 ${big ? "text-[17px] font-bold" : "text-[15px]"}`}>{t.en}</span>
    <span lang="zh" className="mt-0.5 block text-[13px] text-white/70">{t.zh}</span>
  </>
);

export default function ClaudeExamPage() {
  return (
    <main className="relative min-h-screen overflow-hidden mesh-hero grain text-white px-4 py-6 sm:px-6 sm:py-10">
      <div className="relative mx-auto max-w-5xl pb-24">
        <header className="flex items-center gap-4">
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src="/images/yai-logo.jpg" alt="Yai" className="h-14 w-14 rounded-full shadow-lg" />
          <h1 className="leading-tight">
            <span lang="km" className="block text-xl font-bold leading-relaxed">ការប្រឡងវិញ្ញាបនបត្រ Claude</span>
            <span className="block text-3xl font-extrabold sm:text-4xl"><ClaudeMark className="mr-2.5 h-8 w-8 align-[-4px]" />Claude Certification Exam</span>
            <span lang="zh" className="block text-sm text-white/75">Claude 认证考试</span>
          </h1>
        </header>

        <section className="mt-8 grid gap-4 sm:grid-cols-2">
          {EXAMS.map((e) => (
            <article key={e.name} className="rounded-2xl border border-white/20 bg-white/10 p-5">
              <p className="text-[13px] font-bold text-yai-orange"><span lang="km">{e.level.km}</span> · {e.level.en} · <span lang="zh">{e.level.zh}</span></p>
              <h2 className="mb-3 mt-1 text-xl font-extrabold leading-snug">{e.name}</h2>
              <Three t={e.who} />
            </article>
          ))}
        </section>

        <ol className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {STEPS.map((s, i) => (
            <li key={s.title.en} className="rounded-2xl border border-white/20 bg-black/20 p-5">
              <span className="mb-3 grid h-9 w-9 place-items-center rounded-full bg-yai-orange text-lg font-extrabold">{i + 1}</span>
              <Three t={s.title} big />
              <div className="mt-3 border-t border-white/15 pt-3"><Three t={s.text} /></div>
            </li>
          ))}
        </ol>

        <div className="mt-8 flex flex-wrap gap-3">
          <a href={PARTNERS} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-3 rounded-full bg-yai-orange px-7 py-3 shadow-lg transition hover:bg-yai-orange/90">
            <span className="leading-tight"><span lang="km" className="block text-[14px] font-bold">ចុះឈ្មោះជាមួយ Anthropic</span><span className="block text-[17px] font-extrabold">Register with Anthropic</span></span>
            <ArrowUpRight size={20} aria-hidden />
          </a>
          <Link href="/events" className="inline-flex items-center rounded-full border border-white/40 px-7 py-3 transition hover:bg-white/10">
            <span className="leading-tight"><span lang="km" className="block text-[14px] font-bold">ព្រឹត្តិការណ៍របស់ Yai</span><span className="block text-[17px] font-extrabold">Yai events</span></span>
          </Link>
        </div>

        <p className="mt-8 max-w-3xl text-[14px] leading-relaxed text-white/75">
          <span lang="km" className="block">ការប្រឡងទាំងនេះរៀបចំដោយ Anthropic មិនមែន Yai ទេ។ សូមពិនិត្យតម្លៃ និងលក្ខខណ្ឌចុងក្រោយជាមួយ Anthropic។</span>
          These exams are run by Anthropic, not by Yai. Check the latest price and rules with Anthropic. Source:{" "}
          <a href={SOURCE} target="_blank" rel="noopener noreferrer" className="underline hover:text-white">Anthropic, 23 July 2026</a>.
        </p>
        <Link href="/" className="mt-6 inline-block text-[15px] font-semibold text-white/80 underline hover:text-white"><span lang="km">ត្រឡប់ទៅទំព័រដើម</span> · Back to home</Link>
      </div>
    </main>
  );
}
