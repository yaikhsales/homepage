# ym CE v2 survey (structure only — no real data)

## Page chrome (all CE pages)
White title strip (page title, 18px semibold) · light gray body · "BACK" small pill (demo: omit) · CE Copilot purple pill right edge.

## Operation Video hub /cesystem/standard-time/operation-video
- chip "● CE STANDARD TIME · OPERATION VIDEO" (blue), H1 "AI Vision Operation Modules", sub "Select an AI Vision analysis module to study, track and review worker motions in real time."
- dashed white box with 4 cards (tag chip top-left + "Open →" top-right, big illustration, title, 3-line desc):
  1 MOTION & IE STUDY (blue) — AI Motion — "Real-time hand tracking, 2-handed process chart & IE time study" → /analysis
  2 WORK HOUR VIDEO (green) — Video — "Cycle time of every video: working-hours curve, scatter vs SMV, benchmark & PK compare" → /work-hours
  3 POSTURE & ACTION (amber) — AI Standing — "Worker posture analysis, ergonomics, sitting vs standing time tracking" → /ai-standing
  4 EMOTION & ATTENTION (violet) — AI Feeling — "Facial expression analysis, worker attention & emotion tracking" → /ai-feeling

## AI Motion /operation-video/analysis  "AI Motion Analysis & IE Time Study"
- chips: "YAI VISION CORE" + "● MediaPipe & YOLO Local Engine Active"; buttons right: Pop Out to Screen 2 · Split View · ⚡ Studio Fullscreen (orange)
- LEFT (white, 270px) VIDEO LIBRARY + "+ Add"(orange):
  - Video Storage box: ⚙ Storage, ☁ Sync MinIO; MinIO: ievideo (Unlimited) Console↗; Server bar MB; drive F:/Y IE GB free; counts total / MinIO / local
  - tabs: IE Mobile (n) | ST Ops (n); search "Search operation, code, machine..."
  - IE Mobile: "IE Recordings" Sync Phone · Pair Phone · Install App · Select All; filter chips My Videos / All Team / <IE name>; empty "No IE mobile recordings … Sync Now"
  - ST Ops: "ST Operations" Select All; rows: checkbox, icon, "ST-<code> - <op> (<n>.mp4)", "<code> · <machine> · <garment>", "● On Server"; buttons Preview · ⚡ Analyze Mode (orange) · cloud · archive · edit · delete
- top bar: "OPERATION" tag + "Ready for Motion Analysis — Select a video from library" | Awaiting Video · YOLO2026: ON · MediaPipe: ON
- CENTER dark stage: Live camera · Upload video(orange) · ☑Hand tracking · ☑YAI AI · ☐Mirror · 🧠 Auto IE · 🔈 Sound AI · 🚀 Float · 🖥 Screen 2 · ⛶ Fullscreen · Start capture (green)/Stop capture (red)
  - empty: "No Video Loaded — Click Analyze Mode on any video…"; footer "Active Zones: None" | "Needle: Idle" | "No hands in frame"
  - loaded: ANALYZING… badge, "Hand tracking active (GPU)", zone box "Needle Plate: ACTIVE (25.9)", player bar ▶ 0:00/0:12, speeds 0.25x 0.5x 1x 1.5x 2x, ☑Loop ☐Next video ☑Exact; "0% · frame 0/364 · 30 fps"; Analyse on Browser | GX10; Screen 2; Fullscreen; footer "Needle: 25.9 (Active)" "Tracking: right"
- RIGHT dark: STATION TIME STUDY (SMV / SAM) [Setup] 🔄Reset Study · Compact · 🚀Float
  - fields Operation Name (e.g. Attach collar), Machine (SNLS, Bartack…), Part/Garment (Front, Back, Sleeve…), Rating % 100, Allowance % 15
  - 8 tiles: SMV/SAM (min) · PIECES/HOUR · CYCLES DONE · AVG CYCLE (s) · MIN/MAX · CONSISTENCY (CV%) · OBSERVED TIME (OT min) · BASIC TIME (BT min)
  - "● CeSystem Sync Ready" + Sync CeSMV (green)
  - GSD STANDARD & EFFICIENCY: ⚡ Build with Yai Ai · + Code · ƒ Formulas; empty steps text
  - TWO-HANDED PROCESS BREAKDOWN: badge Total 12.1s · 0.202min · 336 TMU; columns L/H DESC | O → D ▽ | O → D ▽ | R/H DESC; rows "[GSD code] description (TMU)" s · min · TMU (%) ; zigzag line chart; Σ Left/Right Hand Total, Active, Idle/Delay
  - Review & Save Study (orange full width)
- BELOW stage: IE ACTION & MOTION TIMELINE (n SEGMENTS): ⚡Clean & Merge · ✂ Split at 0:12 · 🧠 Teach AI · ✓ Confirm All · 🗑; coloured segment bar (Pick indigo, Sew blue, Adjust green, Place teal) with seconds, 0:00 … Current … end
  - FACTORY SECTION ANALYSIS (AITU 4-ACTION) 4 cards PICK(拿料)/SEW(车缝)/ADJUST(对位)/PLACE(放料): % , seconds, "▶ Click to play", interval chips
  - 💡 AI DIAGNOSTIC SUGGESTION [ADJUST]: text
  - 3 tiles TOTAL MEASURED · VALUE-ADDED (VA) green · WASTE & DELAY (NVA) red
  - table: TIME INTERVAL (click to watch) | DUR | DETECTED ACTION (AI) chip | ACTUAL ACTION (IE match) select | STATUS Check | ×

## Video (Work Hour Video) /operation-video/work-hours
- chip "● OPERATION VIDEO · WORK HOUR VIDEO" green; H1 "Process Videos"; sub "Every recorded cycle of a process (operations with the same name and machine are one process). Open one to see its working-hours curve, scatter vs SMV, benchmark video and PK compare."
- search "Search code, operation, machine..."; amber notice "N IE Mobile videos are not linked to an operation yet, so they are not shown here. Link them to an operation in AI Motion."
- white table: OPERATION (code bold + name) | MACHINE | VIDEOS (n + "n not checked" orange) | FASTEST | MEDIAN | BENCHMARK | SMV (s) | LAST VIDEO (yyyy-mm-dd hh:mm); footnote "Cycle time = first Pick to last Place of the IE-verified timeline. SMV comes from the operation's current study."
- detail /work-hours/<id>: code (green small) + H1 op name; chips machine · section(Sewing) · garment · n videos
  - 2 cards: "Process Benchmark Video — the best way to do this operation" (empty text + "Use the fastest (25.7 s)" btn) | "Process Standard Video — the video the current SMV was studied from" ("SMV 28.8 s, but it was not studied from one of these videos." + orange "Study it in AI Motion ›")
  - "Video Working Hours Curve" date from→to; line chart Fast(green)/Medium(blue)/Slow(orange)/SMV dashed; y Cycle Time (s); x days; note "Per day: Fast = quickest video, Medium = median, Slow = slowest. Click a day to see its videos in the scatter plot."
  - "Working Hours Scatter Plot" day select (All days/dates) · Video (dark) · Clear PK Bar (dark); dots per worker colour + SMV dashed; x time of day; note "Each dot is one video (one cycle). Dashed line = SMV. Star = benchmark. Click a dot for Play, Benchmark, Delete, AI analysis or PK."
  - "All videos" legend Pick/Sew/Adjust/Place; table PK ☐ | RECORDED | WORKER | CYCLE (s + "video length, not checked") | TIMELINE (stacked bar or "Not checked yet: open in AI Motion") | PICK | SEW | ADJUST | PLACE | Play | AI

## AI Standing /operation-video/ai-standing
- top white band: "Select Camera" full-width select "-- Choose a Camera --" (IP cameras: name (ip)) + "Total Cameras: N" (demo: fake camera names, 10.x IPs)
- orange small caps "CE STANDARD TIME · OPERATION VIDEO", H1 "AI Standing"; (amber warning about missing credentials — demo: omit)
- dark card "● Live / Video action scene" sub "Real-time scene detection from camera/video. Station VLM labels below come from AI Vision station cameras."; right: [Live camera|Upload media] seg, ☐Back cam, Conf [0.25], Pop Out Screen 2, Fullscreen, ▶ Start analysis (green)
  - left black stage "Live Camera Ready — Click ▶ Start analysis to open your device camera (webcam, laptop, phone) or select an IP Camera from the dropdown above."
  - right LIVE INTELLIGENCE ("Detect scene") panel "No frame analyzed yet. Click Start analysis to stream detections."; STREAM METRICS: FRAMES SENT (orange), LATENCY (green)
- white card "Station activity" sub "Live station classification from AI Vision." Refresh; 3 tiles DATE / ACTIVE STATIONS / ACTIVITY LABELS; KNOWN ACTIVITIES chips; STATION SUMMARY (table or empty "No station cameras reporting yet …")

## AI Feeling /operation-video/ai-feeling
- same camera band + header "AI Feeling"
- dark card "● Live / Video pose & feeling" sub "Real-time pose / falling and emotion analysis from live camera or uploaded video."; controls + mode select [Pose / Falling | Feeling / Emotion], Conf 0.35; LIVE INTELLIGENCE with mode badge; STREAM METRICS
- white "Still photo analysis" tabs [Pose / Falling](orange) [Feeling / Emotion]; each: text "One-shot pose / falling check from a still photo." Select Photo (file, JPEG/PNG/WebP max 10MB), Confidence 0.35 "(0.05 – 0.95)", Analyze Pose (orange) | right preview box "Photo preview & inspection results"; emotion: "One-shot emotion / feeling from a face photo." Analyze Emotion

## Standard Time Library /standard-time/standard-time-library  (title strip "Multi Motion Analysis")
- toolbar: search "Search op code, operation, garment…" + Search(blue) · All Categories (Joining, Hemming, Attaching, Finishing, Pressing, Cutting, Checking, Packing, Other) · All Departments (Sewing, Cutting, Finishing, Embroidery, Printing, Quality Control, Packing, Washing) | right: ▦ Analyse Videos (purple) · + Add Standard Time (blue)
- table: ☐ | OP CODE (blue chip) | OPERATION | CATEGORY | DEPARTMENT | MACHINE | GARMENT | FREQ. (x1) | OBS # ("1 cycle" chip) | OBS. TIME (min + s) | ALLOW% | SMV (green min + "⚡ AI Study" tag, or "Pending AI" gray) | P/H (amber) | DATE (● dd Mon yyyy) | VIDEO (play icon, "+n") | ACTION Time Study (purple) · Edit (green) · Delete (red)
- Analyse Videos with nothing checked → alert "No valid videos selected. Please check rows that have uploaded videos."
- Add Operation modal: Op Code* (auto next code) · Operation* (e.g. Attach Collar) · Category · Department · Garment Type (+Settings: T-Shirt, Polo Shirt, Hoodie / Sweatshirt, Pants / Trousers, Shorts, Jacket / Outerwear, Dress) · Machine (+Settings: SNLS, DNLS, 3-Thread Overlock, 4-Thread Overlock, 5-Thread Safety Stitch, Flatlock / Interlock (3-Needle), Chain Stitch, FOA, Bartack, Button Hole, Button Attach, Blind Stitch / Hemmer) · Fabric Type (Knit - Single Jersey, Knit - 1x1 Rib, Knit - Interlock, Knit - Fleece, Woven - Twill, Woven - Denim, Woven - Poplin) · Seam Type (Flatlock seam, Overlock seam (4-thread), Single needle lockstitch seam, Double needle lockstitch seam, Bound seam, French seam) · Frequency / Garment (1) · Videos (multiple) · Method Description; Cancel · Save Operation
- Time Study Session — <code> modal: amber warning "Saving will create a new measurement record and archive the previous one (if any)."; Cycle Readings (min each) "n readings · avg: x min": rows [n | video select | 0.0000 | ✕]; + Add Reading; Obs. Time (min) · Allowance % 15 · SMV (result, green) · Pieces / Hour (amber) · Observed By · Study Date · Notes; Cancel · Save Measurement

## IE Master Settings /settings — "IE Master Catalog & Taxonomy"
- breadcrumb Dashboard V2 / Standard Time / IE Master Catalog; sub "Configure master Garment Parts, Operations, Machines, Measurements, and Specs that dynamically sync across all CeSystem AI Video, SMV, and Production modules."
- header buttons: ⚡ AI Motion Analysis · 🧩 GSD Code Master · ↺ Restore Defaults · + Add Item (orange)
- category pills with counts: 🌐 All Items 72 · 🏷️ Garment Parts 14 · ✂️ Operations 12 · 🧵 Machines 12 · 📏 Specs & Tolerances 8 · 👕 Garment Types 7 · 🧶 Fabrics 7 · 🪡 Seam Types 6 · ⏱️ Allowances 5 · 🔢 Op Code Format 1 · 🧩 GSD Code Master 11
- "Category: <pill> — description"; filter input right
- table: # · CODE (mono chip) · SETTING NAME · CATEGORY (chip) · DEPARTMENT · SPECIFICATIONS / NOTES · STATUS (Active green / ● Active Default) · ACTIONS (edit, delete icons)
- footer "Showing n configured items" | store name | "CeSystem Standard Time V2"
- content = generic industry taxonomy (parts FP/BP/COL…, ops OP-JOIN…, machines with ISO stitch class, SPI/seam allowance/tolerance, garment types, fabrics, seam types, allowances 15/5/4/3 + rating 100, op code format)
## GSD Code Master /settings/gsd-codes
- buttons ⚡ AI Motion Analysis · ⬇ Export CSV · ⬆ Import from table · + Add Code
- 3 step cards: 1 Enter official values (1 TMU = 0.036 s) · 2 Verify · 3 Analyse (Provisional until verified)
- filter pills All codes n · ✓ Verified · ● Unverified · Inactive; category select (Get / Pick, Place / Align, Sewing / Machine, Machine control, Trim / Cut, Dispose / Aside, Body / Move, Other); search
- table CODE (blue) · DESCRIPTION (+ "machine time" tag, gray note) · CATEGORY chip · TMU · SECONDS · MINUTES · STATUS · ACTIONS Edit · Disable · Delete

## Product Development /production/product-development (ym list currently EMPTY)
- title "Product Development"; BACK; search "Search buyer, style, PO number" + Search; + New Style (blue)
- empty: "No styles found — Click New Style at the top to create one."
- Add New Style modal: CORE INFO Buyer Brand* · Buyer Style No.* · Factory Style No. · Order / PO No. · Order Quantity* · No. of Colorways (1) | GARMENT DETAILS Garment Type (T-Shirt, Polo Shirt, Woven Shirt, Blouse, Jacket, Trousers, Shorts, Dress, Skirt, Outerwear, Underwear, Swimwear, Other) · Fabric Type (Knit, Woven, Denim, Fleece, Lace, Mesh, Terry, Other) · Fabric Composition · Fabric Weight · Size Range | NOTES PD Details | Cancel · Save Style
- flow: style → operation versions → Approve version → auto-creates an Operation Breakdown
## Operation Breakdown /production/operation-breakdown (title "Production Operations"; EMPTY)
- search breakdowns; empty "No breakdowns yet — Approve a Product Development operation version to automatically create a breakdown here."
## Line Balancing /production/line-balancing → redirects to operation breakdown with toast "No Operation Breakdowns with items found. Add operations first." (needs a breakdown)
## Machine Layout /machine/machine-layout — "Machine Layout Explorer"
- + Add Line (green); 3-col grid of LINE n cards (✎ rename) with Attendance (green) · Assign Line (violet); table LEFT | # | # | RIGHT, rows 1..15 left / 16..30 right (line 2 has 16/32)
- Assign Line page (/n/assign-line): "Step 1: Click a machine cell to assign a machine. Step 2: Drag a worker onto a row that has a machine." Cancel · Confirm; table WORKER | OUTER | # | # | INNER | WORKER ("drop here", "+ Pick machine"); right panel Workers search + line select (01..30 Line, Inline QC, QC Line) list with avatar, ID, email, line chip
- Attendance page (/n/attendance): "Real-time Dashboard — Monitor station occupancy and operator scan history." date + Sync Records; STATION LAYOUT MAP (● LIVE STATIONS) WORKER | OUTER STATION | # | # | INNER STATION | WORKER; ATTENDANCE LOG "n total entries today" (empty "No activity today")
## Machine Inventory /machine/machine-inventory (EMPTY)
- search "machine code, name, type…"; Machine Types (amber) · + Add Machine (blue); table MACHINE CODE · NAME · TYPE · LOCATION · STATUS · ACTION
- Add New Machine: Machine Code* · Machine Name · Machine Type (-- None --) · Status (Active, Inactive, Maintenance); Cancel · Create
- Manage Machine Types modal: search, Add Type, NAME list, "n total types"
