# CE module: clone plan, ym.yaikh.com → yaikh.com/experience

Prepared 19 Dec 2026.

## 0. What was checked, and what was blocked

| Source | Status |
|---|---|
| **ym.yaikh.com CE (live system)** | **Blocked.** ym asks for the YAIKH app QR login or a password, and Chrome has no ym session. I did not sign in. The "ym" column below therefore comes from Gamini's screenshot of the ym CE menu, i.e. which tiles show *Open →* and which say *Coming Soon*. I did not click through the pages. |
| ym source code | Not in the yaikhsales repos (ym runs on Laravel). Only its video backend, `ie-app-backend`, is there: FastAPI + MinIO, holding the IE phone app's recordings. |
| yaikh.com/experience CE (demo) | Hub checked live; code read (`yaikh-dashboard/src/ce/*`, 20 screens). |
| mac.tl (M4) | Has a bundled copy of the demo CE screens and the ym icon set, but **no CE server, data or API**. |

**Urgent finding:** every demo screen that reads the simulated factory is down right now. That is all 20 CE screens, plus MRP, YWIP, FC, 4DP and others. `/api/m1/sim/view` returns 503 because `M1_LLM_URL` points to `m1-guard-production.up.railway.app`, which answers "Application not found": the `m1-guard` Railway service has no live deployment.

**To finish the survey:** Gamini scans the ym QR once in the fork's own Chrome tab. The fork then walks every tile read-only (no Save, Submit or Delete, no downloads, structure only), about 3–4 h.

## 1. Module map: ym vs demo

ym arranges CE in 4 columns: **Standard Time · Production · People · Machine**. The demo uses 5 columns (AIVM · Product Development · Production · Machine · Product Costing) with the same icons.

| ym column | Module | ym | Demo today |
|---|---|---|---|
| Standard Time | Operation Video (motion video capture & review) | **Open** | AVMA hub + Station Study, simulated |
| Standard Time | Standard Time Library (time & motion study) | **Open** | Operation Library (generic table) |
| Standard Time | IE Master Settings (parts, operations, machines & specs) | **Configure** | IE Master drill-down (read-only) |
| Production | Product Development (AI motion & skill analysis) | **Open** | Unit Plan (generic table) |
| Production | Garment Analysis | Coming soon | Built |
| Production | Operation Breakdown | **Open** | Built (printable sheet) |
| Production | Line Balancing | **Open** | Built |
| Production | Style Costing / Cost Centers / CPM | Coming soon | Built |
| People | Cut-Sew-Pack Productivity, Team Performance, Skill Inventory, Learning Curve, Downtimes | Coming soon | Built (floor lenses) |
| Machine | Machine Layout, Machine Inventory | **Open** | Layout built; Inventory is a generic table |
| Machine | Machine Allocation, Line Plan, Machine Requirement | Coming soon | Built (lenses) |

**Takeaway:** the demo already has a screen for all 20 tiles, and is ahead of ym on the 11 that say Coming Soon. What ym has and the demo lacks is the **real workflows behind its 9 live tiles**: video upload and review, editing the Standard Time Library, IE Master configuration, and Product Development. The demo's screens are read-only over the simulator, which is down today.

**What "clone ym" means:**
1. Give the demo CE its **own data store**, so it no longer depends on the M1 simulator.
2. Copy ym's **working forms** for the live tiles.
3. Arrange the hub in ym's **4 columns**.

## 2. Per-module plan

★ = to be confirmed in the survey.

1. **Operation Video** (8 h)
   - **ym ★:** record or upload a video, review it frame by frame, time each element, and get SMV = observed × rating + allowance.
   - **Build:**
     - Video list with sample clips.
     - An element-timing screen: mark start/stop, set rating and allowance, save the SMV to the Standard Time Library.
   - **Not yet:** visitor uploads (needs storage and a nightly wipe) and real AI motion analysis (an M4 job). Until then, sample clips show precomputed results.
2. **Standard Time Library** (5 h)
   - **Build:** `ce_operations` with about 150 fake operations (T-shirt, polo, hoodie, jogger, yoga set, jacket).
   - **Features:** search, filters, add/edit form, Excel export, link to the video.
3. **IE Master Settings** (5 h)
   - **Build:** tabs for Parts · Operations · Machines & Specs · Allowances.
   - **Access:** editable for IE, read-only for others.
4. **Product Development** (4 h)
   - **Build:** a style list taken from the **YPI tech-pack orders** (YA…), each with a status (new → analysed → line planned → costed), total SAM and operators needed.
5. **Garment Analysis → Operation Breakdown → Line Planning → Line Balancing** (8 h)
   - **Build:** rewire each screen to its own data, with saving that works and Print/PDF/Excel.
6. **CPM, Style Costing, Cost Centers** (6 h)
   - **Build:** CPM = month's factory cost ÷ earned minutes. The labour cost comes from **Payroll / Payroll Bill**. Style Costing = SAM × CPM, compared with FOB.
7. **People: Productivity, Team Performance, Skill Inventory, Learning Curve, Downtimes** (8 h)
   - **Build:** one line-output feed with hourly output, earned minutes and downtime.
   - **What it feeds:**
     - **Payroll Incentive** reads its earned hours from it.
     - **YQMS** supplies DHU.
     - **Attendance** supplies available minutes.
     - **Performance Evaluation** supplies skill grades.
8. **Machine: Inventory, Allocation, Layout, Line Plan, Requirement** (6 h)
   - **Build:** `ce_machines` with about 420 fake machines across 32 lines.
   - **Requirement** = the next style's operations against the machines already on the line.

## 3. Order

| Phase | What | Hours |
|---|---|---|
| P1 | CE data foundation (own store + fake-data generator, linked to YPI orders, the 363 workforce and 32 lines). All 20 screens work again without the M1. | 6 |
| P2 | ym's live tiles: Operation Video, Standard Time Library, IE Master Settings, Product Development | 22 |
| P3 | Development chain: save and print for real | 8 |
| P4 | People + output feed → Payroll Incentive, YQMS, Attendance | 8 |
| P5 | Machine | 6 |
| P6 | Costing from Payroll cost | 6 |
| P7 | Hub in ym's 4 columns, CE PA (page chips + facts), phone layout, spec to the M4 | 4 |
| | **Total** | **about 60 h** |

## 4. Risks

- **ym is Yorkmars' live system.** Copy structure only. All demo data is generated (TEST FACTORY CO LTD, fake names, YA… styles).
- **Visitor video uploads and AI motion analysis** need storage and the M4 worker. Until then they're out of scope; sample clips are used instead.
- **The other simulator screens** (MRP, YWIP, FC, 4DP…) stay down until m1-guard is fixed. P1 fixes CE only.
- **mac.tl** needs its own `/api/ce/<unit>/…` module afterwards: per unit, empty start.
- **A live API key is written in plain text** in `ie-app-backend/docs/LARAVEL_INTEGRATION.md` (yaikhsales GitHub). It should be rotated and removed.
