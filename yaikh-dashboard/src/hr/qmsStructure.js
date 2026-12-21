export const QMS_SECTION_ROWS = [
 {id:"sample", area:"0",leader:"Sample Room Quality Leader",teams:[{label:"Sample Room",unknown:true}]},
 {id:"fabric",area:"1",leader:"Warehouse · Fabric Quality Leader",teams:[{label:"Fabric Warehouse",unknown:true}]},
 {id:"accessory",area:"2",leader:"Warehouse · Accessory Quality Leader",teams:[{label:"Accessory Warehouse",unknown:true}]},
 {id:"cutting",area:"3",leader:"Fabric Inspection & Cutting Quality Leader",teams:[{label:"Cutting checkers",min:3,max:5},{label:"Fabric inspection",unknown:true}]},
 {id:"print",area:"4",leader:"Printing & Embroidery Quality Leader",teams:[{label:"Printing / Embroidery",unknown:true}]},
 ...[[1,4],[5,7]].map(([a,b],g)=>({id:"sewing-"+g,area:"5",leader:`Sewing Quality Leader · L${String(a).padStart(2,"0")}–L${String(b).padStart(2,"0")}`,supervisor:"Senior Quality Supervisor · Internal",note:`${b-a+1} lines × 2–3 checkers per line.`,teams:Array.from({length:b-a+1},(_,l)=>({label:"Line "+String(a+l).padStart(2,"0"),min:2,max:3}))})),
 {id:"finishing-0",area:"6",leader:"Finishing Quality Leader",note:"One leader covers both finishing lines.",teams:[{label:"Finishing lines 1–2",min:6,max:10}]},
 {id:"packing-0",area:"7",leader:"Packaging Quality Leader",teams:[{label:"Packing checkers",min:3,max:5}],note:"Brand QOs follow final quality here."},
 {id:"loading",area:"8",leader:"Loading Quality Leader",teams:[{label:"Loading",unknown:true}]},
 {id:"qa",area:"qa",leader:"QA auditors · department pool",teams:[{label:"QA · about 3 total",min:3,max:3}],note:"Allocate under area leaders; do not count the three again in every section."},
 ...Array.from({length:3},(_,i)=>({id:"qo-"+i,area:"qo",leader:`Brand QO · ${i+1}`,note:"Brand representative · warehouse / packaging / final quality. Brand name and reporting assignment to confirm.",teams:[{label:"QO support workers",min:1,max:2}]}))
];

export const QMS_LEADERS = QMS_SECTION_ROWS.filter(row => !["qa", "qo"].includes(row.area) && !row.shared).map(row => ({
  id: row.id,
  title: row.leader,
  area: row.area,
  coverage: row.id.startsWith("sewing-") ? `${row.teams.length} sewing lines · 2–3 checkers per line` : row.id.startsWith("finishing-") ? `${row.teams[0].label} · 6–10 checkers` : row.id.startsWith("packing-") ? "Packing · 3–5 checkers" : row.id === "cutting" ? "Cutting · 3–5 checkers" : row.id === "loading" ? "1 loading quality leader" : "Area quality coverage",
}));

export const QMS_PLANNING = {
  manager: 1, seniorSupervisors: 1, areaLeaders: 10,
  qaAuditors: 3, brandQos: 3, qoHelpers: "3–6",
  sewingLines: 7, sewingLeaders: 2, finishingLines: 2,
  finishingLeaders: 1, packagingLeaders: 1, loadingLeaders: 1,
};
