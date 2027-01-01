/* Our lesson "Before the code: Python and Jupyter Notebook" (Gamini, 2027-01-01: "What is Jupyter notebook? We need to have the connection", and "an
 * interactive guide … if we give the command one by one only, they will do"): the practice notebook, where nothing really runs, and the guide with one
 * step at a time. Facts: python.org, docs.python.org, jupyter.org, packaging.python.org, 2027-01-01. The output and the error text are Python's own.
 * Texts: session "Claude Certification class", Khmer checked with Gemini. [English, Khmer]. */
import type { Pair } from "@/lib/exam-training";

/** Two cells. In the first the student chooses the number of cars; the second needs the first. "{x}" in the output is the money. */
export type NotebookTask = {
  file: string; values: number[]; price: number;
  one: { code: string; ran: Pair }; two: { code: string; output: string; error: string; errorNote: Pair; ran: Pair };
  restart: Pair; restarted: Pair; /** The number was changed, but the cells did not run again. */ changed: Pair;
};
/** `see` = what should be on the screen now; `help` = tips, one after the other, when it is not. */
export type GuideStep = { id: string; do: Pair; link?: { url: string; label: Pair }; copy?: string; see: Pair; help: Pair[] };
export type Guide = { start: Pair; done: Pair; other: Pair; safe: Pair; /** After the last tip. */ stuck: Pair; /** And where to go meanwhile; not for a student who is there already. */ goOn: Pair; paths: { id: string; label: Pair; steps: GuideStep[] }[] };

export const NOTEBOOK: NotebookTask = {
  file: "tonight.ipynb",
  values: [8, 10, 12],
  price: 5,
  one: {
    code: "# Tonight\ncars = 8\nprice = 5",
    ran: ["No text appears, but now the notebook knows both numbers.", "គ្មានអត្ថបទបង្ហាញឡើងទេ ប៉ុន្តែឥឡូវនេះ notebook ចងចាំលេខទាំងពីរ។"],
  },
  two: {
    code: "# Money\nprint(\"Money tonight:\", cars * price, \"dollars\")",
    output: "Money tonight: {x} dollars",
    error: "NameError: name 'cars' is not defined",
    errorNote: ["This red text is not a disaster. Python says: I do not know \"cars\" yet. Run cell 1 first, then cell 2 again.", "អត្ថបទពណ៌ក្រហមនេះមិនមែនជារឿងធ្ងន់ធ្ងរទេ។ Python ប្រាប់ថា៖ ខ្ញុំមិនទាន់ស្គាល់ «cars» ទេ។ សូមដំណើរការ cell ១ ជាមុន បន្ទាប់មក cell ២ ម្តងទៀត។"],
    ran: ["Now it works. Change the number of cars in cell 1. Does the money change by itself?", "ឥឡូវនេះវាដំណើរការហើយ។ សូមប្តូរចំនួនរថយន្តក្នុង cell ១។ តើចំនួនប្រាក់ផ្លាស់ប្តូរដោយខ្លួនឯងទេ?"],
  },
  restart: ["Restart", "ចាប់ផ្តើមឡើងវិញ"],
  restarted: ["After a restart the notebook has forgotten everything. Run the cells again from the top.", "ក្រោយពេលចាប់ផ្តើមឡើងវិញ notebook ភ្លេចអ្វីៗទាំងអស់។ សូមដំណើរការ cell ម្តងទៀតពីខាងលើ។"],
  changed: ["The money is still the old number. A cell only changes when you run it again: first cell 1, then cell 2.", "ចំនួនប្រាក់នៅតែជាលេខចាស់។ Cell ផ្លាស់ប្តូរតែពេលអ្នកដំណើរការវាម្តងទៀត៖ ដំបូង cell ១ បន្ទាប់មក cell ២។"],
};

export const PYTHON_GUIDE: Guide = {
  start: ["What do you have in front of you?", "តើអ្នកកំពុងប្រើអ្វី?"],
  done: ["I see this", "ខ្ញុំឃើញដូចនេះ"],
  other: ["I see something else", "ខ្ញុំឃើញអ្វីផ្សេង"],
  safe: ["Only copy commands from a page that you trust. A command can change your computer.", "សូមចម្លងពាក្យបញ្ជាតែពីទំព័រដែលអ្នកទុកចិត្ត។ ពាក្យបញ្ជាអាចផ្លាស់ប្តូរកុំព្យូទ័ររបស់អ្នក។"],
  stuck: ["This step does not work on your computer yet. That is not your mistake. Take a picture of your screen and send it to us on Telegram.", "ជំហាននេះមិនទាន់ដំណើរការលើកុំព្យូទ័ររបស់អ្នកទេ។ នេះមិនមែនជាកំហុសរបស់អ្នកទេ។ សូមថតរូបអេក្រង់របស់អ្នក ហើយផ្ញើមកយើងតាម Telegram។"],
  goOn: ["You do not have to wait: press \"Choose again\" and take \"I do not want to install anything\".", "អ្នកមិនចាំបាច់រង់ចាំទេ៖ សូមចុច «ជ្រើសរើសម្តងទៀត» ហើយជ្រើសរើស «ខ្ញុំមិនចង់ដំឡើងអ្វីទេ»។"],
  paths: [
    {
      id: "windows",
      label: ["A Windows computer", "កុំព្យូទ័រ Windows"],
      steps: [
        {
          id: "download",
          do: ["Click here. On the page, press \"Download Python install manager\".", "ចុចទីនេះ។ ក្នុងទំព័រនោះ សូមចុច «Download Python install manager»។"],
          link: {
            url: "https://www.python.org/downloads/",
            label: ["Open python.org", "បើក python.org"],
          },
          see: ["A new file in your Downloads folder.", "មានឯកសារថ្មីមួយក្នុង folder Downloads របស់អ្នក។"],
          help: [
            ["Look at the address. It must be python.org, not another website.", "សូមមើលអាសយដ្ឋាន។ វាត្រូវតែជា python.org មិនមែនគេហទំព័រផ្សេងទេ។"],
          ],
        },
        {
          id: "install",
          do: ["Double-click the file and press \"Install\".", "ចុចពីរដងលើឯកសារ ហើយចុច «Install»។"],
          see: ["The window says that it is installed.", "ផ្ទាំងនោះបង្ហាញថាវាត្រូវបានដំឡើងរួចរាល់ហើយ។"],
          help: [
            ["Windows does not open the file: open the Microsoft Store, search for \"Python install manager\" and press \"Install\" there.", "ប្រសិនបើ Windows មិនបើកឯកសារ៖ សូមបើក Microsoft Store ស្វែងរក «Python install manager» ហើយចុច «Install» នៅទីនោះ។"],
          ],
        },
        {
          id: "terminal",
          do: ["Press the Windows key, write terminal, and press Enter.", "ចុច key Windows វាយ terminal ហើយចុច Enter។"],
          see: ["A dark window where you can write.", "ផ្ទាំងងងឹតមួយដែលអ្នកអាចសរសេរបាន។"],
          help: [
            ["You find no terminal: write powershell instead.", "អ្នករកមិនឃើញ terminal៖ សូមវាយ powershell ជំនួសវិញ។"],
          ],
        },
        {
          id: "check",
          do: ["Copy this command, paste it in the terminal and press Enter. It asks: is Python here?", "ចម្លងពាក្យបញ្ជានេះ បិទភ្ជាប់វាក្នុង terminal ហើយចុច Enter។ វាសួរថា៖ តើមាន Python នៅទីនេះទេ?"],
          copy: "py --version",
          see: ["The word Python and a number. The first time, it may install Python before, so wait a little. If it asks a question, write y and press Enter.", "ពាក្យ Python និងលេខមួយ។ លើកដំបូង វាអាចដំឡើង Python ជាមុន ដូច្នេះសូមរង់ចាំបន្តិច។ បើវាសួរសំណួរ សូមវាយ y ហើយចុច Enter។"],
          help: [
            ["Close the terminal, open a new one and try the same command again.", "បិទ terminal រួចបើកថ្មីម្តងទៀត ហើយសាកល្បងពាក្យបញ្ជាដដែល។"],
            ["It still does not know the command: restart the computer, and do this step again.", "វានៅតែមិនស្គាល់ពាក្យបញ្ជា៖ សូមបិទបើកកុំព្យូទ័រឡើងវិញ ហើយធ្វើជំហាននេះម្តងទៀត។"],
          ],
        },
        {
          id: "pip",
          do: ["Copy this command, paste it in the terminal and press Enter. It installs Jupyter Notebook.", "ចម្លងពាក្យបញ្ជានេះ បិទភ្ជាប់វាក្នុង terminal ហើយចុច Enter។ វាដំឡើង Jupyter Notebook។"],
          copy: "py -m pip install notebook",
          see: ["Many lines run down. This can take a few minutes. At the end you see \"Successfully installed\".", "មានបន្ទាត់ជាច្រើនរត់ចុះក្រោម។ វាអាចចំណាយពេលពីរបីនាទី។ នៅចុងក្រោយ អ្នកឃើញ «Successfully installed»។"],
          help: [
            ["Nothing moves for a long time: check your internet, press Ctrl and C together, and run the command again.", "គ្មានអ្វីផ្លាស់ប្តូរយូរ៖ សូមពិនិត្យអ៊ីនធឺណិត ចុច Ctrl និង C ព្រមគ្នា ហើយដំណើរការពាក្យបញ្ជាម្តងទៀត។"],
            ["Close the terminal, open a new one and try the same command again.", "បិទ terminal រួចបើកថ្មីម្តងទៀត ហើយសាកល្បងពាក្យបញ្ជាដដែល។"],
          ],
        },
        {
          id: "start",
          do: ["Copy this command, paste it and press Enter. It starts the notebook.", "ចម្លងពាក្យបញ្ជានេះ បិទភ្ជាប់វា ហើយចុច Enter។ វាចាប់ផ្តើម notebook។"],
          copy: "py -m notebook",
          see: ["A page with your folders opens in the browser. Leave the terminal open: it keeps the notebook alive.", "ទំព័រមួយដែលមាន folder របស់អ្នកបើកក្នុង browser។ សូមទុក terminal ឱ្យបើក៖ វាធ្វើឱ្យ notebook បន្តដំណើរការ។"],
          help: [
            ["No page opens: look in the terminal for an address that begins with http://localhost and open it in your browser.", "គ្មានទំព័របើក៖ សូមរកអាសយដ្ឋានដែលចាប់ផ្តើមដោយ http://localhost នៅក្នុង terminal រួចបើកវាក្នុង browser របស់អ្នក។"],
          ],
        },
        {
          id: "new",
          do: ["In this page press \"New\", then choose \"Notebook\". If it asks for a kernel, choose \"Python 3\".", "ក្នុងទំព័រនេះ សូមចុច «New» រួចជ្រើសរើស «Notebook»។ បើវាសួររក kernel សូមជ្រើសរើស «Python 3»។"],
          see: ["An empty notebook with one cell.", "Notebook ទទេមួយដែលមាន cell មួយ។"],
          help: [
            ["You do not see \"New\": look at the top right of the list of files.", "អ្នកមិនឃើញ «New»៖ សូមមើលផ្នែកខាងលើស្តាំនៃបញ្ជីឯកសារ។"],
          ],
        },
        {
          id: "code",
          do: ["Copy this code, paste it in the cell, and press Shift and Enter together.", "ចម្លងកូដនេះ បិទភ្ជាប់វាក្នុង cell ហើយចុច Shift និង Enter ព្រមគ្នា។"],
          copy: "cars = 8\nprice = 5\nprint(\"Money tonight:\", cars * price, \"dollars\")",
          see: ["Money tonight: 40 dollars. You ran your first code!", "Money tonight: 40 dollars។ អ្នកបានដំណើរការកូដដំបូងរបស់អ្នក!"],
          help: [
            ["Red text appears: one sign is probably missing. Delete everything in the cell, and copy the code again.", "អត្ថបទពណ៌ក្រហមបង្ហាញឡើង៖ ប្រហែលជាបាត់សញ្ញាមួយ។ សូមលុបអ្វីៗទាំងអស់ក្នុង cell រួចចម្លងកូដម្តងទៀត។"],
          ],
        },
        {
          id: "stop",
          do: ["Finished? Go to the terminal and press Ctrl and C together. If it asks, write y and press Enter.", "រួចរាល់ហើយឬនៅ? ចូលទៅ terminal ហើយចុច Ctrl និង C ព្រមគ្នា។ បើវាសួរ សូមវាយ y ហើយចុច Enter។"],
          see: ["The terminal is free again. Your notebook is saved as a file on your computer.", "Terminal ទំនេរវិញហើយ។ Notebook របស់អ្នកត្រូវបានរក្សាទុកជាឯកសារក្នុងកុំព្យូទ័ររបស់អ្នក។"],
          help: [
            ["It does not stop: press Ctrl and C one more time.", "វាមិនឈប់៖ សូមចុច Ctrl និង C ម្តងទៀត។"],
          ],
        },
      ],
    },
    {
      id: "mac",
      label: ["A Mac", "កុំព្យូទ័រ Mac"],
      steps: [
        {
          id: "download",
          do: ["Click here. On the page, press the yellow button \"Download Python\".", "ចុចទីនេះ។ ក្នុងទំព័រនោះ សូមចុចប៊ូតុងពណ៌លឿង «Download Python»។"],
          link: {
            url: "https://www.python.org/downloads/",
            label: ["Open python.org", "បើក python.org"],
          },
          see: ["A new file in your Downloads folder. Its name ends with .pkg.", "មានឯកសារថ្មីមួយក្នុង folder Downloads របស់អ្នក។ ឈ្មោះរបស់វាបញ្ចប់ដោយ .pkg។"],
          help: [
            ["Look at the address. It must be python.org, not another website.", "សូមមើលអាសយដ្ឋាន។ វាត្រូវតែជា python.org មិនមែនគេហទំព័រផ្សេងទេ។"],
          ],
        },
        {
          id: "install",
          do: ["Double-click the file. Press \"Continue\", \"Agree\" and \"Install\", then \"Close\" at the end.", "ចុចពីរដងលើឯកសារ។ ចុច «Continue», «Agree» និង «Install» រួចចុច «Close» នៅចុងក្រោយ។"],
          see: ["A folder with the name Python opens. Double-click \"Install Certificates.command\" in it, and wait until it is finished.", "Folder ដែលមានឈ្មោះ Python បើក។ សូមចុចពីរដងលើ «Install Certificates.command» ក្នុងនោះ ហើយរង់ចាំរហូតដល់វាចប់។"],
          help: [
            ["No folder opens: look in Applications for the folder Python.", "គ្មាន folder បើក៖ សូមរក folder Python នៅក្នុង Applications។"],
          ],
        },
        {
          id: "terminal",
          do: ["Press Command and Space together, write terminal, and press Enter.", "ចុច Command និង Space ព្រមគ្នា វាយ terminal ហើយចុច Enter។"],
          see: ["A window where you can write.", "ផ្ទាំងមួយដែលអ្នកអាចសរសេរបាន។"],
          help: [
            ["Nothing opens: look in Applications, then Utilities, then Terminal.", "គ្មានអ្វីបើក៖ សូមរកក្នុង Applications បន្ទាប់មក Utilities បន្ទាប់មក Terminal។"],
          ],
        },
        {
          id: "check",
          do: ["Copy this command, paste it in the terminal and press Enter. It asks: is Python here?", "ចម្លងពាក្យបញ្ជានេះ បិទភ្ជាប់វាក្នុង terminal ហើយចុច Enter។ វាសួរថា៖ តើមាន Python នៅទីនេះទេ?"],
          copy: "python3 --version",
          see: ["The word Python and a number.", "ពាក្យ Python និងលេខមួយ។"],
          help: [
            ["Close the terminal, open a new one and try the same command again.", "បិទ terminal រួចបើកថ្មីម្តងទៀត ហើយសាកល្បងពាក្យបញ្ជាដដែល។"],
            ["It still does not know the command: restart the computer, and do this step again.", "វានៅតែមិនស្គាល់ពាក្យបញ្ជា៖ សូមបិទបើកកុំព្យូទ័រឡើងវិញ ហើយធ្វើជំហាននេះម្តងទៀត។"],
          ],
        },
        {
          id: "pip",
          do: ["Copy this command, paste it in the terminal and press Enter. It installs Jupyter Notebook.", "ចម្លងពាក្យបញ្ជានេះ បិទភ្ជាប់វាក្នុង terminal ហើយចុច Enter។ វាដំឡើង Jupyter Notebook។"],
          copy: "python3 -m pip install notebook",
          see: ["Many lines run down. This can take a few minutes. At the end you see \"Successfully installed\".", "មានបន្ទាត់ជាច្រើនរត់ចុះក្រោម។ វាអាចចំណាយពេលពីរបីនាទី។ នៅចុងក្រោយ អ្នកឃើញ «Successfully installed»។"],
          help: [
            ["Nothing moves for a long time: check your internet, press Ctrl and C together, and run the command again.", "គ្មានអ្វីផ្លាស់ប្តូរយូរ៖ សូមពិនិត្យអ៊ីនធឺណិត ចុច Ctrl និង C ព្រមគ្នា ហើយដំណើរការពាក្យបញ្ជាម្តងទៀត។"],
            ["Close the terminal, open a new one and try the same command again.", "បិទ terminal រួចបើកថ្មីម្តងទៀត ហើយសាកល្បងពាក្យបញ្ជាដដែល។"],
          ],
        },
        {
          id: "start",
          do: ["Copy this command, paste it and press Enter. It starts the notebook.", "ចម្លងពាក្យបញ្ជានេះ បិទភ្ជាប់វា ហើយចុច Enter។ វាចាប់ផ្តើម notebook។"],
          copy: "python3 -m notebook",
          see: ["A page with your folders opens in the browser. Leave the terminal open: it keeps the notebook alive.", "ទំព័រមួយដែលមាន folder របស់អ្នកបើកក្នុង browser។ សូមទុក terminal ឱ្យបើក៖ វាធ្វើឱ្យ notebook បន្តដំណើរការ។"],
          help: [
            ["No page opens: look in the terminal for an address that begins with http://localhost and open it in your browser.", "គ្មានទំព័របើក៖ សូមរកអាសយដ្ឋានដែលចាប់ផ្តើមដោយ http://localhost នៅក្នុង terminal រួចបើកវាក្នុង browser របស់អ្នក។"],
          ],
        },
        {
          id: "new",
          do: ["In this page press \"New\", then choose \"Notebook\". If it asks for a kernel, choose \"Python 3\".", "ក្នុងទំព័រនេះ សូមចុច «New» រួចជ្រើសរើស «Notebook»។ បើវាសួររក kernel សូមជ្រើសរើស «Python 3»។"],
          see: ["An empty notebook with one cell.", "Notebook ទទេមួយដែលមាន cell មួយ។"],
          help: [
            ["You do not see \"New\": look at the top right of the list of files.", "អ្នកមិនឃើញ «New»៖ សូមមើលផ្នែកខាងលើស្តាំនៃបញ្ជីឯកសារ។"],
          ],
        },
        {
          id: "code",
          do: ["Copy this code, paste it in the cell, and press Shift and Enter together.", "ចម្លងកូដនេះ បិទភ្ជាប់វាក្នុង cell ហើយចុច Shift និង Enter ព្រមគ្នា។"],
          copy: "cars = 8\nprice = 5\nprint(\"Money tonight:\", cars * price, \"dollars\")",
          see: ["Money tonight: 40 dollars. You ran your first code!", "Money tonight: 40 dollars។ អ្នកបានដំណើរការកូដដំបូងរបស់អ្នក!"],
          help: [
            ["Red text appears: one sign is probably missing. Delete everything in the cell, and copy the code again.", "អត្ថបទពណ៌ក្រហមបង្ហាញឡើង៖ ប្រហែលជាបាត់សញ្ញាមួយ។ សូមលុបអ្វីៗទាំងអស់ក្នុង cell រួចចម្លងកូដម្តងទៀត។"],
          ],
        },
        {
          id: "stop",
          do: ["Finished? Go to the terminal and press Ctrl and C together. If it asks, write y and press Enter.", "រួចរាល់ហើយឬនៅ? ចូលទៅ terminal ហើយចុច Ctrl និង C ព្រមគ្នា។ បើវាសួរ សូមវាយ y ហើយចុច Enter។"],
          see: ["The terminal is free again. Your notebook is saved as a file on your computer.", "Terminal ទំនេរវិញហើយ។ Notebook របស់អ្នកត្រូវបានរក្សាទុកជាឯកសារក្នុងកុំព្យូទ័ររបស់អ្នក។"],
          help: [
            ["It does not stop: press Ctrl and C one more time.", "វាមិនឈប់៖ សូមចុច Ctrl និង C ម្តងទៀត។"],
          ],
        },
      ],
    },
    {
      id: "browser",
      label: ["I do not want to install anything", "ខ្ញុំមិនចង់ដំឡើងអ្វីទេ"],
      steps: [
        {
          id: "try",
          do: ["Click here. On the page, choose \"Jupyter Notebook\".", "ចុចទីនេះ។ ក្នុងទំព័រនោះ សូមជ្រើសរើស «Jupyter Notebook»។"],
          link: {
            url: "https://jupyter.org/try",
            label: ["Open jupyter.org", "បើក jupyter.org"],
          },
          see: ["A notebook opens in your browser. The first time, it may take a minute.", "Notebook មួយបើកក្នុង browser របស់អ្នក។ លើកដំបូង វាអាចចំណាយពេលមួយនាទី។"],
          help: [
            ["It does not load: try again on a computer, with good internet.", "វាមិនដំណើរការ៖ សូមសាកល្បងម្តងទៀតលើកុំព្យូទ័រដែលមានអ៊ីនធឺណិតល្អ។"],
          ],
        },
        {
          id: "new",
          do: ["Press \"File\", then \"New\", then \"Notebook\". If it asks for a kernel, choose Python.", "ចុច «File» បន្ទាប់មក «New» បន្ទាប់មក «Notebook»។ បើវាសួររក kernel សូមជ្រើសរើស Python។"],
          see: ["An empty notebook with one cell.", "Notebook ទទេមួយដែលមាន cell មួយ។"],
          help: [
            ["You can also use an empty cell in the notebook that is already open.", "អ្នកក៏អាចប្រើ cell ទទេក្នុង notebook ដែលបើករួចហើយបានដែរ។"],
          ],
        },
        {
          id: "code",
          do: ["Copy this code, paste it in the cell, and press Shift and Enter together.", "ចម្លងកូដនេះ បិទភ្ជាប់វាក្នុង cell ហើយចុច Shift និង Enter ព្រមគ្នា។"],
          copy: "cars = 8\nprice = 5\nprint(\"Money tonight:\", cars * price, \"dollars\")",
          see: ["Money tonight: 40 dollars. You ran your first code!", "Money tonight: 40 dollars។ អ្នកបានដំណើរការកូដដំបូងរបស់អ្នក!"],
          help: [
            ["Red text appears: one sign is probably missing. Delete everything in the cell, and copy the code again.", "អត្ថបទពណ៌ក្រហមបង្ហាញឡើង៖ ប្រហែលជាបាត់សញ្ញាមួយ។ សូមលុបអ្វីៗទាំងអស់ក្នុង cell រួចចម្លងកូដម្តងទៀត។"],
          ],
        },
      ],
    },
  ],
};
