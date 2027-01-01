/* Texlink's own lessons, for topics of Anthropic's exam guide v1.1 that Claude's courses do not clearly cover.
 * Our words and examples; every rule comes from the guide's task statements named above each lesson. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";
import type { Guide, NotebookTask } from "./notebook-lesson";

/** Code that the student reads line by line: a click on a line shows what it does. `lines` = from, to, counted from 1. */
export type CodeNotes = { file: string; text: string; notes: { lines: [from: number, to: number]; text: Pair }[] };

/** `words` = the box of new words at the start: each line of the list is "word: what it means"; `after` stands under the list.
 *  `story` = the business that a topic plans from its first page to its practice. */
export type Lesson = { parts: { words?: true; story?: true; title?: Pair; text: Pair[]; list?: Pair[]; after?: Pair[]; code?: string | CodeNotes; /** What Claude answers to the code; prepared by us. */ answer?: Pair; notebook?: NotebookTask; guide?: Guide }[]; remember?: Pair[]; exercise?: Pair };

export const LESSONS: Record<string, Lesson> = {
  /* Task statements 1.1 to 1.7 */
  "agent-sdk": {
    parts: [
      {
        title: ["The agent loop", "វដ្តការងាររបស់ agent"],
        text: [
          ["An agent works in a loop. Your code sends a request, and Claude answers. If stop_reason is \"tool_use\", your code runs the tool, adds the result to the conversation and sends it again. If stop_reason is \"end_turn\", the work is finished.", "Agent ធ្វើការជាវដ្ត។ កូដរបស់អ្នកផ្ញើសំណើ ហើយ Claude ឆ្លើយតប។ ប្រសិនបើ stop_reason គឺ \"tool_use\" កូដរបស់អ្នកដំណើរការ tool បន្ថែមលទ្ធផលទៅក្នុងការសន្ទនា ហើយផ្ញើម្តងទៀត។ ប្រសិនបើ stop_reason គឺ \"end_turn\" ការងារបានបញ្ចប់។"],
          ["Do not decide that the work is finished by reading Claude's words, and do not use a fixed number of rounds as the main way to stop. Look at stop_reason.", "កុំសម្រេចថាការងារចប់ដោយអានពាក្យរបស់ Claude ហើយកុំប្រើចំនួនជុំថេរជាវិធីសំខាន់ដើម្បីបញ្ឈប់។ សូមមើល stop_reason។"],
        ],
        code: `while True:
    reply = client.messages.create(model=MODEL, max_tokens=2000,
                                   tools=tools, messages=messages)
    messages.append({"role": "assistant", "content": reply.content})
    if reply.stop_reason != "tool_use":
        break                                  # "end_turn": finished
    results = [run_tool(b) for b in reply.content if b.type == "tool_use"]
    messages.append({"role": "user", "content": results})`,
      },
      {
        title: ["One coordinator, several subagents", "Coordinator មួយ និង subagent ច្រើន"],
        text: [
          ["For a big task, one agent is the coordinator. It divides the work, chooses which subagents it needs, checks their answers and joins them. Subagents report to the coordinator, not to each other.", "សម្រាប់ការងារធំ agent មួយធ្វើជា coordinator។ វាបែងចែកការងារ ជ្រើសរើស subagent ដែលត្រូវការ ពិនិត្យចម្លើយ និងបញ្ចូលចម្លើយទាំងនោះចូលគ្នា។ Subagent រាយការណ៍ទៅ coordinator មិនមែនទៅ subagent ផ្សេងទៀតទេ។"],
          ["A subagent does not see the coordinator's conversation. Write everything it needs in its prompt: the goal, the facts already found and their sources.", "Subagent មើលមិនឃើញការសន្ទនារបស់ coordinator ទេ។ សូមសរសេរអ្វីៗទាំងអស់ដែលវាត្រូវការក្នុង prompt៖ គោលដៅ ព័ត៌មានដែលរកឃើញហើយ និងប្រភពរបស់វា។"],
          ["When the parts do not depend on each other, start the subagents together in one answer. That is faster than one after another.", "ពេលផ្នែកនីមួយៗមិនអាស្រ័យលើគ្នា សូមចាប់ផ្តើម subagent ទាំងអស់ព្រមគ្នាក្នុងចម្លើយតែមួយ។ វាលឿនជាងធ្វើម្តងមួយៗ។"],
        ],
        code: `options = ClaudeAgentOptions(
    allowed_tools=["Read", "Grep", "Agent"],   # the exam guide says "Task", the older name
    agents={
        "fabric-reader": AgentDefinition(
            description="Reads fabric test reports and lists failed tests",
            prompt="List each failed test with its report name and date.",
            tools=["Read", "Grep"],            # only what this job needs
        ),
    },
)`,
      },
      {
        title: ["A rule that must never fail belongs in code", "ច្បាប់ដែលមិនអាចខុសបាន ត្រូវដាក់ក្នុងកូដ"],
        text: [
          ["A prompt guides Claude, but it can still be missed sometimes. For money, identity or law, use a hook. A hook is your own code that runs before or after a tool.", "Prompt ណែនាំ Claude ប៉ុន្តែពេលខ្លះវានៅតែអាចរំលង។ សម្រាប់រឿងលុយ អត្តសញ្ញាណ ឬច្បាប់ សូមប្រើ hook។ Hook គឺជាកូដរបស់អ្នក ដែលដំណើរការមុន ឬក្រោយ tool។"],
          ["PreToolUse can stop a call, for example a refund above $500, and send it to a person. PostToolUse can clean the result, for example make all dates look the same.", "PreToolUse អាចបញ្ឈប់ការហៅ tool ឧទាហរណ៍ ការសងប្រាក់លើសពី ៥០០ ដុល្លារ ហើយបញ្ជូនទៅមនុស្ស។ PostToolUse អាចសម្អាតលទ្ធផល ឧទាហរណ៍ ធ្វើឱ្យកាលបរិច្ឆេទទាំងអស់មានទម្រង់ដូចគ្នា។"],
        ],
        code: `async def refund_limit(data, tool_use_id, context):
    if data["tool_input"].get("amount", 0) > 500:
        return {"hookSpecificOutput": {
            "hookEventName": "PreToolUse",
            "permissionDecision": "deny",
            "permissionDecisionReason": "Above $500. Send it to a manager.",
        }}
    return {}

hooks = {"PreToolUse": [HookMatcher(matcher="mcp__shop__refund", hooks=[refund_limit])]}`,
      },
      {
        title: ["Fixed steps or a changing plan", "ជំហានថេរ ឬផែនការដែលអាចប្រែប្រួល"],
        text: [
          ["If you know the steps before you start, use a fixed chain. Example: check each file alone, then check how the files work together.", "ប្រសិនបើអ្នកដឹងជំហានមុនពេលចាប់ផ្តើម សូមប្រើជំហានថេរតៗគ្នា។ ឧទាហរណ៍៖ ពិនិត្យឯកសារនីមួយៗដាច់ដោយឡែក រួចពិនិត្យថាឯកសារទាំងនោះដំណើរការជាមួយគ្នាយ៉ាងដូចម្តេច។"],
          ["If each answer can change the next step, let the agent make a plan and change it as it learns. Example: finding why an old system is slow.", "ប្រសិនបើចម្លើយនីមួយៗអាចប្តូរជំហានបន្ទាប់ សូមឱ្យ agent បង្កើតផែនការ ហើយកែវាតាមអ្វីដែលវារកឃើញ។ ឧទាហរណ៍៖ ការស្វែងរកមូលហេតុដែលប្រព័ន្ធចាស់ដើរយឺត។"],
        ],
      },
      {
        title: ["Continue, branch or start again", "បន្ត បំបែក ឬចាប់ផ្តើមថ្មី"],
        text: [
          ["Resume a session when most of what it knows is still true, and tell it which files changed. Fork a session to try two ideas from the same starting point.", "បន្ត (resume) session ចាស់ ពេលព័ត៌មានភាគច្រើនរបស់វានៅត្រឹមត្រូវ ហើយប្រាប់វាថាឯកសារណាបានផ្លាស់ប្តូរ។ បំបែក (fork) session ដើម្បីសាកល្បងគំនិតពីរពីចំណុចចាប់ផ្តើមតែមួយ។"],
          ["When the old tool results are out of date, start a new session with a short, clear summary.", "ពេលលទ្ធផល tool ចាស់ហួសសម័យ សូមចាប់ផ្តើម session ថ្មី ជាមួយសេចក្តីសង្ខេបខ្លី និងច្បាស់លាស់។"],
        ],
      },
    ],
    remember: [
      ["Must it hold every time? Use a hook or a check in code, not a stronger prompt.", "តើវាត្រូវតែត្រឹមត្រូវគ្រប់ពេលទេ? សូមប្រើ hook ឬការពិនិត្យក្នុងកូដ មិនមែន prompt ដែលខ្លាំងជាងមុនទេ។"],
      ["If a report misses whole subjects, first look at how the coordinator divided the work.", "ប្រសិនបើរបាយការណ៍ខ្វះប្រធានបទទាំងមូល សូមពិនិត្យជាមុនថា coordinator បានបែងចែកការងារយ៉ាងដូចម្តេច។"],
      ["A person who takes over a case needs a short summary: who, what went wrong, the amount and the next step.", "មនុស្សដែលទទួលករណីបន្ត ត្រូវការសេចក្តីសង្ខេបខ្លី៖ អ្នកណា មានបញ្ហាអ្វី ចំនួនទឹកប្រាក់ និងជំហានបន្ទាប់។"],
    ],
    exercise: ["Build a coordinator with two subagents. Give one subagent no information about the task and see what goes wrong. Then write a complete prompt for it and compare.", "បង្កើត coordinator មួយ ជាមួយ subagent ពីរ។ កុំផ្តល់ព័ត៌មានអំពីការងារដល់ subagent មួយ ហើយមើលថាមានបញ្ហាអ្វី។ បន្ទាប់មក សរសេរ prompt ពេញលេញឱ្យវា ហើយប្រៀបធៀប។"],
  },

  /* Task statements 4.1 to 4.6 and 2.3 (tool_choice) */
  "prompts-and-output": {
    parts: [
      {
        title: ["Say exactly what counts", "ប្រាប់ឱ្យច្បាស់ថាអ្វីត្រូវរាប់បញ្ចូល"],
        text: [
          ["\"Be careful\" or \"report only important problems\" does not help much. Write what to report, what to skip, and what each level of severity means, with an example.", "\"សូមប្រយ័ត្ន\" ឬ \"រាយការណ៍តែបញ្ហាសំខាន់\" មិនជួយច្រើនទេ។ សូមសរសេរថាអ្វីត្រូវរាយការណ៍ អ្វីត្រូវរំលង និងកម្រិតធ្ងន់ធ្ងរនីមួយៗមានន័យដូចម្តេច ដោយមានឧទាហរណ៍។"],
          ["Too many false alarms make people stop trusting all the results. Turn off the noisy type of finding while you improve its prompt.", "ការជូនដំណឹងខុសច្រើនពេក ធ្វើឱ្យមនុស្សលែងជឿលើលទ្ធផលទាំងអស់។ សូមបិទប្រភេទដែលជូនដំណឹងខុសញឹកញាប់ជាបណ្តោះអាសន្ន ខណៈអ្នកកែលម្អ prompt របស់វា។"],
        ],
        code: `Report:  a number in the invoice that does not match the order.
Skip:    spelling, layout, a missing logo.
HIGH:    the total to pay is wrong.   e.g. order $1,200, invoice $12,000
LOW:     a reference is missing, the money is right.`,
      },
      {
        title: ["Show two to four examples", "បង្ហាញឧទាហរណ៍ពីរទៅបួន"],
        text: [
          ["When clear rules still give uneven answers, show examples. Choose the difficult cases, and say why this answer is better than the other possible one.", "ពេលច្បាប់ច្បាស់លាស់នៅតែផ្តល់ចម្លើយមិនស្មើគ្នា សូមបង្ហាញឧទាហរណ៍។ ជ្រើសរើសករណីពិបាក ហើយប្រាប់មូលហេតុដែលចម្លើយនេះល្អជាងចម្លើយមួយទៀតដែលអាចមាន។"],
          ["Examples also show the shape of the answer, and what to do when a document does not contain the information.", "ឧទាហរណ៍ក៏បង្ហាញទម្រង់នៃចម្លើយ និងអ្វីដែលត្រូវធ្វើពេលឯកសារមិនមានព័ត៌មាននោះ។"],
        ],
      },
      {
        title: ["Get data that always has the right shape", "ទទួលទិន្នន័យដែលមានទម្រង់ត្រឹមត្រូវជានិច្ច"],
        text: [
          ["Give Claude a tool with a JSON schema and read the tool's input. Let a field be null when the document may not contain it. If you make it required, Claude may invent a value.", "ផ្តល់ tool ដែលមាន JSON schema ឱ្យ Claude ហើយអានទិន្នន័យដែលវាបញ្ចូលក្នុង tool។ អនុញ្ញាតឱ្យ field មានតម្លៃ null ពេលឯកសារអាចមិនមានព័ត៌មាននោះ។ ប្រសិនបើអ្នកកំណត់ថាត្រូវតែមាន Claude អាចបង្កើតតម្លៃដោយខ្លួនឯង។"],
          ["tool_choice \"auto\": Claude may answer with text. \"any\": it must use one of the tools. A named tool: it must use that one.", "tool_choice \"auto\"៖ Claude អាចឆ្លើយជាអក្សរធម្មតា។ \"any\"៖ វាត្រូវប្រើ tool ណាមួយ។ បញ្ជាក់ឈ្មោះ tool៖ វាត្រូវប្រើ tool នោះ។"],
        ],
        code: `{ "type": "object",
  "properties": {
    "stated_total":     { "type": "number" },
    "calculated_total": { "type": "number" },
    "delivery_date":    { "type": ["string", "null"] },
    "category":         { "enum": ["fabric", "trim", "transport", "other"] },
    "category_detail":  { "type": ["string", "null"] }
  },
  "required": ["stated_total", "calculated_total", "category"] }`,
      },
      {
        title: ["Check, then ask again with the exact error", "ពិនិត្យ រួចសួរម្តងទៀតដោយបញ្ជាក់កំហុស"],
        text: [
          ["A schema stops broken JSON, but not wrong facts. Check in code that the lines add up to the total. If they do not, send the document, the wrong answer and the exact error, and ask again.", "Schema ការពារ JSON ខូច ប៉ុន្តែមិនការពារព័ត៌មានខុសទេ។ សូមពិនិត្យក្នុងកូដថា ចំនួនក្នុងបន្ទាត់បូកគ្នាស្មើនឹងចំនួនសរុប។ បើមិនស្មើ សូមផ្ញើឯកសារ ចម្លើយខុស និងកំហុសជាក់លាក់ ហើយសួរម្តងទៀត។"],
          ["Asking again does not help when the information is not in the document. Then use null, or ask a person.", "ការសួរម្តងទៀតមិនជួយទេ ពេលព័ត៌មានមិនមានក្នុងឯកសារ។ ពេលនោះ សូមប្រើ null ឬសួរមនុស្ស។"],
        ],
      },
      {
        title: ["Batches, and a second reader", "ការងារជា batch និងអ្នកពិនិត្យទីពីរ"],
        text: [
          ["The Message Batches API costs half, but an answer can take up to 24 hours. Use it for night reports, not when someone is waiting. custom_id tells you which answer belongs to which document, so you resend only the ones that failed.", "Message Batches API មានតម្លៃពាក់កណ្តាល ប៉ុន្តែចម្លើយអាចចំណាយពេលរហូតដល់ ២៤ ម៉ោង។ សូមប្រើវាសម្រាប់របាយការណ៍ពេលយប់ មិនមែនពេលមានមនុស្សកំពុងរង់ចាំទេ។ custom_id ប្រាប់ថាចម្លើយណាជារបស់ឯកសារណា ដូច្នេះអ្នកផ្ញើឡើងវិញតែឯកសារដែលបរាជ័យ។"],
          ["Claude checks its own work less well in the same conversation. Use a new, separate Claude session to review. For a big review, check each file first, then how the files fit together.", "Claude ពិនិត្យការងាររបស់ខ្លួនមិនសូវបានល្អទេ ក្នុងការសន្ទនាដដែល។ សូមប្រើ session Claude ថ្មីដាច់ដោយឡែកដើម្បីពិនិត្យ។ សម្រាប់ការពិនិត្យធំ សូមពិនិត្យឯកសារនីមួយៗជាមុន រួចពិនិត្យថាឯកសារទាំងនោះត្រូវគ្នាយ៉ាងដូចម្តេច។"],
        ],
      },
    ],
    remember: [
      ["Right shape does not mean right facts. A schema checks the shape; your code checks the facts.", "ទម្រង់ត្រឹមត្រូវ មិនមែនមានន័យថាព័ត៌មានត្រឹមត្រូវទេ។ Schema ពិនិត្យទម្រង់ ហើយកូដរបស់អ្នកពិនិត្យព័ត៌មាន។"],
      ["Someone is waiting: normal API. Tomorrow is fine: batch.", "មានមនុស្សកំពុងរង់ចាំ៖ ប្រើ API ធម្មតា។ ថ្ងៃស្អែកក៏បាន៖ ប្រើ batch។"],
      ["Several document types and you need data every time: tool_choice \"any\".", "មានឯកសារច្រើនប្រភេទ ហើយត្រូវការទិន្នន័យគ្រប់ពេល៖ ប្រើ tool_choice \"any\"។"],
    ],
    exercise: ["Take five invoices, one without a delivery date. Extract them with the schema above. Does Claude return null for the missing date? Then make the date required and compare.", "យកវិក្កយបត្រប្រាំ ដែលមួយក្នុងនោះគ្មានថ្ងៃដឹកជញ្ជូន។ ទាញទិន្នន័យដោយប្រើ schema ខាងលើ។ តើ Claude ផ្តល់ null សម្រាប់ថ្ងៃដែលខ្វះទេ? បន្ទាប់មក កំណត់ថាថ្ងៃនោះត្រូវតែមាន ហើយប្រៀបធៀប។"],
  },

  /* Task statements 3.1 to 3.6 */
  "claude-code-for-teams": {
    parts: [
      {
        title: ["Where each instruction lives", "ទីតាំងដាក់ការណែនាំនីមួយៗ"],
        text: [
          ["The project's CLAUDE.md is saved with the code, so the whole team gets it. ~/.claude/CLAUDE.md is only for you. If a new teammate does not get a rule, it is probably in somebody's personal file.", "CLAUDE.md របស់គម្រោងត្រូវបានរក្សាទុកជាមួយកូដ ដូច្នេះក្រុមទាំងមូលទទួលបាន។ ~/.claude/CLAUDE.md គឺសម្រាប់តែអ្នក។ ប្រសិនបើសមាជិកថ្មីមិនទទួលបានច្បាប់មួយ ច្បាប់នោះប្រហែលជានៅក្នុងឯកសារផ្ទាល់ខ្លួនរបស់នរណាម្នាក់។"],
          ["CLAUDE.md is always loaded, so keep it for rules that always apply. A skill opens only when it is needed.", "CLAUDE.md ត្រូវបានផ្ទុកជានិច្ច ដូច្នេះសូមទុកវាសម្រាប់ច្បាប់ដែលប្រើគ្រប់ពេល។ Skill បើកតែពេលត្រូវការ។"],
        ],
      },
      {
        title: ["Rules for certain files only", "ច្បាប់សម្រាប់តែឯកសារជាក់លាក់"],
        text: [
          ["A file in .claude/rules/ can name the files it is for. It loads only when Claude works with matching files. This is best when the same type of file is in many folders, such as tests.", "ឯកសារក្នុង .claude/rules/ អាចបញ្ជាក់ថាវាសម្រាប់ឯកសារណា។ វាផ្ទុកតែពេល Claude ធ្វើការជាមួយឯកសារដែលត្រូវគ្នា។ វិធីនេះល្អបំផុត ពេលឯកសារប្រភេទដូចគ្នានៅក្នុងថតច្រើន ដូចជាឯកសារ test។"],
        ],
        code: `---
paths:
  - "**/*.test.ts"
---
# Test rules (this file: .claude/rules/tests.md)
Use the shared test data in tests/data. Never call the live database.`,
      },
      {
        title: ["Skills and commands", "Skill និង command"],
        text: [
          ["Put team skills in .claude/skills/ inside the project, and your own in ~/.claude/skills/. In SKILL.md, context: fork runs the skill separately, so long output does not fill your conversation. allowed-tools sets the tools for the skill, and argument-hint shows what to type.", "ដាក់ skill របស់ក្រុមក្នុង .claude/skills/ នៃគម្រោង ហើយ skill ផ្ទាល់ខ្លួនក្នុង ~/.claude/skills/។ ក្នុង SKILL.md context: fork ដំណើរការ skill ដាច់ដោយឡែក ដូច្នេះលទ្ធផលវែងៗមិនបំពេញការសន្ទនារបស់អ្នកទេ។ allowed-tools កំណត់ tool សម្រាប់ skill ហើយ argument-hint បង្ហាញអ្វីដែលត្រូវវាយបញ្ចូល។"],
        ],
      },
      {
        title: ["Plan first, or do it now", "រៀបចំផែនការជាមុន ឬធ្វើភ្លាម"],
        text: [
          ["Use plan mode for a big change, many files, or when there are several good ways. For a small, clear fix in one file, work directly.", "ប្រើ plan mode សម្រាប់ការផ្លាស់ប្តូរធំ ឯកសារច្រើន ឬពេលមានវិធីល្អច្រើន។ សម្រាប់ការកែតូច និងច្បាស់លាស់ក្នុងឯកសារតែមួយ សូមធ្វើដោយផ្ទាល់។"],
          ["If words are not clear enough, show two or three examples of input and output. Or write the tests first and give Claude the tests that fail.", "ប្រសិនបើពាក្យមិនច្បាស់គ្រប់គ្រាន់ សូមបង្ហាញឧទាហរណ៍ពីរ ឬបី នៃទិន្នន័យចូល និងលទ្ធផល។ ឬសរសេរ test ជាមុន ហើយផ្តល់ test ដែលបរាជ័យឱ្យ Claude។"],
        ],
      },
      {
        title: ["Claude Code in automatic checks", "Claude Code ក្នុងការពិនិត្យស្វ័យប្រវត្តិ"],
        text: [
          ["In a pipeline nobody can answer questions, so use -p. Ask for JSON with a schema, so that another program can read the result and post comments.", "ក្នុង pipeline គ្មាននរណាអាចឆ្លើយសំណួរទេ ដូច្នេះសូមប្រើ -p។ ស្នើសុំ JSON ជាមួយ schema ដើម្បីឱ្យកម្មវិធីផ្សេងអាចអានលទ្ធផល និងបង្ហោះមតិ។"],
          ["When you check again after a change, include the earlier findings and ask only for new or still open problems.", "ពេលពិនិត្យម្តងទៀតក្រោយការផ្លាស់ប្តូរ សូមបញ្ចូលបញ្ហាដែលបានរកឃើញមុន ហើយស្នើសុំតែបញ្ហាថ្មី ឬបញ្ហាដែលមិនទាន់ដោះស្រាយ។"],
        ],
        code: `claude -p "Review this change for security problems" \\
  --output-format json --json-schema "$(cat findings.schema.json)"`,
      },
    ],
    remember: [
      ["Whole team: in the project. Only me: in my home folder.", "សម្រាប់ក្រុមទាំងមូល៖ ដាក់ក្នុងគម្រោង។ សម្រាប់តែខ្ញុំ៖ ដាក់ក្នុងថតផ្ទាល់ខ្លួន (home)។"],
      ["Same type of file in many folders: a rule with paths, not many CLAUDE.md files.", "ឯកសារប្រភេទដូចគ្នាក្នុងថតច្រើន៖ ប្រើច្បាប់ដែលមាន paths មិនមែន CLAUDE.md ច្រើនទេ។"],
      ["A pipeline that hangs is probably waiting for an answer: use -p.", "Pipeline ដែលគាំង ប្រហែលជាកំពុងរង់ចាំចម្លើយ៖ សូមប្រើ -p។"],
    ],
    exercise: ["In a small project, write a CLAUDE.md and one rule for test files only. Ask Claude Code to change a test, then a normal file. Check that the rule is used only for the test.", "ក្នុងគម្រោងតូចមួយ សូមសរសេរ CLAUDE.md និងច្បាប់មួយសម្រាប់តែឯកសារ test។ ស្នើ Claude Code ឱ្យកែ test មួយ រួចកែឯកសារធម្មតាមួយ។ ពិនិត្យថាច្បាប់នោះប្រើតែសម្រាប់ test។"],
  },

  /* Task statements 2.2 and 5.1 to 5.6 */
  "errors-and-people": {
    parts: [
      {
        title: ["An error must say what to do next", "សារកំហុសត្រូវប្រាប់ថាត្រូវធ្វើអ្វីបន្ទាប់"],
        text: [
          ["\"Failed\" does not help an agent. Say what type of error it is, whether to try again, and what was already tried.", "\"បរាជ័យ\" មិនជួយ agent ទេ។ សូមប្រាប់ថាវាជាកំហុសប្រភេទអ្វី គួរសាកម្តងទៀតឬទេ និងអ្វីដែលបានសាកល្បងរួចហើយ។"],
          ["\"I could not look\" and \"I looked and found nothing\" are different. The first may need another try. The second is a correct answer.", "\"ខ្ញុំមិនអាចស្វែងរកបាន\" និង \"ខ្ញុំបានស្វែងរក ប៉ុន្តែរកមិនឃើញ\" ខុសគ្នា។ ទីមួយអាចត្រូវសាកម្តងទៀត។ ទីពីរជាចម្លើយត្រឹមត្រូវ។"],
        ],
        code: `{ "isError": true,
  "errorCategory": "transient",
  "isRetryable": true,
  "message": "The stock system did not answer in 10 seconds.",
  "tried": "stock for style 4471",
  "partial": { "warehouse_A": 320 } }`,
      },
      {
        title: ["When one subagent fails", "ពេល subagent មួយបរាជ័យ"],
        text: [
          ["The subagent first tries to solve a short problem itself. If it cannot, it tells the coordinator what failed and what it did find. The coordinator continues, and the report says which part is missing.", "Subagent សាកដោះស្រាយបញ្ហាបណ្តោះអាសន្នដោយខ្លួនឯងជាមុន។ បើមិនបាន វាប្រាប់ coordinator ថាអ្វីបរាជ័យ និងអ្វីដែលវារកឃើញ។ Coordinator បន្តការងារ ហើយរបាយការណ៍បញ្ជាក់ថាផ្នែកណាខ្វះ។"],
          ["Two mistakes: hiding the error as an empty result, and stopping everything because one part failed.", "កំហុសពីរ៖ លាក់កំហុសដោយបង្ហាញជាលទ្ធផលទទេ និងបញ្ឈប់ការងារទាំងអស់ដោយសារផ្នែកមួយបរាជ័យ។"],
        ],
      },
      {
        title: ["When to give the case to a person", "ពេលណាត្រូវប្រគល់ករណីទៅមនុស្ស"],
        text: [
          ["Hand over when the customer asks for a person, when the rules do not cover the request, or when the agent cannot make progress.", "ប្រគល់ទៅមនុស្ស ពេលអតិថិជនសុំនិយាយជាមួយមនុស្ស ពេលច្បាប់មិនបាននិយាយអំពីសំណើនោះ ឬពេល agent មិនអាចបន្តទៅមុខបាន។"],
          ["An angry message or a low confidence score alone is not a good reason. If two customers have the same name, ask for one more detail. Do not guess.", "សារខឹង ឬពិន្ទុទំនុកចិត្តទាបតែមួយមុខ មិនមែនជាមូលហេតុល្អទេ។ ប្រសិនបើអតិថិជនពីរនាក់មានឈ្មោះដូចគ្នា សូមសួរព័ត៌មានមួយទៀត។ កុំទាយ។"],
        ],
      },
      {
        title: ["Do not lose facts in long work", "កុំឱ្យបាត់ព័ត៌មានក្នុងការងារវែង"],
        text: [
          ["Keep amounts, dates and order numbers in a short list of facts, and send the list with every request. A summary can lose them. Keep only the fields you need from a long tool result.", "រក្សាចំនួនទឹកប្រាក់ កាលបរិច្ឆេទ និងលេខបញ្ជាទិញក្នុងបញ្ជីខ្លីមួយ ហើយផ្ញើវាជាមួយសំណើនីមួយៗ។ សេចក្តីសង្ខេបអាចធ្វើឱ្យបាត់ព័ត៌មានទាំងនេះ។ សូមរក្សាតែ field ដែលត្រូវការពីលទ្ធផល tool វែងៗ។"],
          ["Claude can miss things in the middle of a very long text. Put the main findings at the beginning and use clear headings.", "Claude អាចរំលងព័ត៌មាននៅកណ្តាលអត្ថបទវែងខ្លាំង។ សូមដាក់ចំណុចសំខាន់នៅខាងដើម ហើយប្រើចំណងជើងច្បាស់លាស់។"],
        ],
      },
      {
        title: ["Trust, but measure", "ទុកចិត្ត ប៉ុន្តែត្រូវវាស់វែង"],
        text: [
          ["\"97% correct\" can hide one type of document that is often wrong. Measure each type and each field before people stop checking. Keep checking a sample from every group.", "\"ត្រឹមត្រូវ ៩៧%\" អាចលាក់ឯកសារមួយប្រភេទដែលខុសញឹកញាប់។ សូមវាស់ប្រភេទនីមួយៗ និង field នីមួយៗ មុនពេលមនុស្សឈប់ពិនិត្យ។ សូមបន្តពិនិត្យគំរូពីគ្រប់ក្រុម។"],
          ["Keep every fact together with its source and date. If two good sources disagree, show both.", "រក្សាព័ត៌មាននីមួយៗជាមួយប្រភព និងកាលបរិច្ឆេទរបស់វា។ ប្រសិនបើប្រភពល្អពីរមិនស្របគ្នា សូមបង្ហាញទាំងពីរ។"],
        ],
      },
    ],
    remember: [
      ["A customer who clearly asks for a person gets one now, without more questions first.", "អតិថិជនដែលសុំមនុស្សយ៉ាងច្បាស់ ត្រូវបានភ្ជាប់ទៅមនុស្សភ្លាម ដោយមិនសួរបន្ថែមជាមុន។"],
      ["Never show a failed search as \"no results\".", "កុំបង្ហាញការស្វែងរកដែលបរាជ័យថាជា \"គ្មានលទ្ធផល\"។"],
      ["Different numbers may come from different years. Look at the dates first.", "លេខខុសគ្នាអាចមកពីឆ្នាំខុសគ្នា។ សូមមើលកាលបរិច្ឆេទជាមុន។"],
    ],
    exercise: ["Make one of your tools fail on purpose. First return only \"Failed\", then return the error above. Compare what the agent does.", "ធ្វើឱ្យ tool មួយរបស់អ្នកបរាជ័យដោយចេតនា។ ដំបូង ផ្តល់តែពាក្យ \"Failed\" រួចផ្តល់សារកំហុសដូចខាងលើ។ ប្រៀបធៀបអ្វីដែល agent ធ្វើ។"],
  },
};
