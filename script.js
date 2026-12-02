/* =========================================================================
   DATA LAYER
   ========================================================================= */
const LS_KEY = "biasharastart_fees_v1";
const LS_CHECK = "biasharastart_checklist_v1";

const COUNTIES = [
 ["Nairobi",1],["Mombasa",1],
 ["Kiambu",2],["Kisumu",2],["Nakuru",2],["Uasin Gishu",2],["Kajiado",2],["Machakos",2],["Kilifi",2],["Kakamega",2],["Nyeri",2],["Meru",2],
 ["Kwale",3],["Tana River",3],["Lamu",3],["Taita-Taveta",3],["Garissa",3],["Wajir",3],["Mandera",3],["Marsabit",3],["Isiolo",3],
 ["Tharaka-Nithi",3],["Embu",3],["Kitui",3],["Makueni",3],["Nyandarua",3],["Kirinyaga",3],["Murang'a",3],["Turkana",3],["West Pokot",3],
 ["Samburu",3],["Trans Nzoia",3],["Elgeyo-Marakwet",3],["Nandi",3],["Baringo",3],["Laikipia",3],["Narok",3],["Kericho",3],["Bomet",3],
 ["Vihiga",3],["Bungoma",3],["Busia",3],["Siaya",3],["Homa Bay",3],["Migori",3],["Kisii",3],["Nyamira",3]
];
const TIER_MULT = {1:1.4, 2:1.1, 3:0.8};
const TIER_NAME = {1:"Tier 1 — highest cost", 2:"Tier 2 — mid cost", 3:"Tier 3 — lower cost (default)"};

const TIER_FACTORS = { bare:0.65, recommended:1.0, comfortable:1.35 };

// ---- default editable common (national) government items ----
const DEFAULT_COMMON = [
 {id:"reg_sole", label:"Business name registration (Sole Proprietorship)", small:950, medium:950, large:950, kind:"official", scales:false, appliesTo:["sole"],
   source:"eCitizen / Business Registration Service (BRS)", note:"Covers name search + registration filed online via eCitizen. Confirm current amount on the BRS eCitizen portal before paying."},
 {id:"reg_partner", label:"Partnership registration", small:2000, medium:2000, large:2000, kind:"official", scales:false, appliesTo:["partnership"],
   source:"eCitizen / BRS", note:"Statement of Particulars filing for a partnership. Confirm on eCitizen."},
 {id:"reg_ltd", label:"Private limited company registration", small:10650, medium:10650, large:10650, kind:"official", scales:false, appliesTo:["ltd"],
   source:"eCitizen / BRS", note:"Company incorporation (Articles + registration + name reservation) for a standard share-capital company via eCitizen. Larger nominal share capital can raise stamp duty."},
 {id:"kra_pin", label:"KRA PIN registration", small:0, medium:0, large:0, kind:"official", scales:false, appliesTo:["sole","partnership","ltd"],
   source:"Kenya Revenue Authority — iTax", note:"Free. Required before you can register for turnover tax, VAT, or open a business bank account."},
 {id:"sbp", label:"Single Business Permit (county trade licence)", small:8000, medium:15000, large:30000, kind:"estimate", scales:true, county:true, appliesTo:["sole","partnership","ltd"],
   source:"Typical range across County Finance Acts", note:"Every county sets its own bands by business category, floor area and location zone. This is a planning estimate — get the exact figure from your County Revenue / Trade Office."},
 {id:"health_cert", label:"Public Health / food handling certificate", small:2000, medium:3500, large:6000, kind:"estimate", scales:true, county:true, appliesTo:["sole","partnership","ltd"],
   source:"County Public Health Office", note:"Required for any business handling food or serving the public directly (restaurants, food stalls, barbershops, salons). Includes medical exam / food handler's certificate for staff."},
 {id:"fire_cert", label:"Fire safety / fire clearance certificate", small:3000, medium:6000, large:12000, kind:"estimate", scales:true, county:true, appliesTo:["sole","partnership","ltd"],
   source:"County Fire & Rescue Services", note:"Needed for premises open to the public or storing flammable stock. Cost scales with floor area and fire-fighting equipment required."},
];

// ---- business type definitions ----
const BIZ = {
 restaurant: {icon:"🍔", name:"Restaurant / eatery",
   sizeDesc:{small:"Up to ~20 seats, simple menu", medium:"20–60 seats, full kitchen", large:"60+ seats or multiple outlets"},
   rent:{small:25000, medium:55000, large:120000}, depositMonths:3,
   renovation:{small:60000, medium:150000, large:350000},
   equipment:[
     {label:"Cooking equipment (cookers, gas, sinks)", small:60000, medium:130000, large:280000},
     {label:"Fridge / freezer", small:35000, medium:70000, large:150000},
     {label:"Furniture (tables, chairs, counter)", small:45000, medium:90000, large:200000},
   ],
   stock:{label:"Initial food & beverage stock", small:30000, medium:65000, large:140000},
   branding:{small:15000, medium:25000, large:45000},
   marketing:{small:10000, medium:20000, large:45000},
   licenses:[
     {label:"Liquor licence (if serving alcohol)", small:15000, medium:25000, large:45000, kind:"estimate", county:true,
       source:"County Alcoholic Drinks Control Committee", note:"Only needed if you'll sell alcohol. Varies by county and premises category."},
   ],
   checklist:["Register with the county Public Health office for a food handler's medical certificate for every staff member who handles food","Get a fire safety inspection and clearance certificate before opening","Display your Single Business Permit and health certificate where customers can see them","Apply for a NEMA licence only if you generate significant liquid/solid waste or use industrial cooking equipment"]
 },
 retail: {icon:"🛒", name:"Retail shop",
   sizeDesc:{small:"Small kiosk/shop, 1 attendant", medium:"Mini-mart, few staff", large:"Supermarket-scale outlet"},
   rent:{small:18000, medium:40000, large:100000}, depositMonths:3,
   renovation:{small:30000, medium:70000, large:180000},
   equipment:[
     {label:"Shelving & display units", small:25000, medium:60000, large:150000},
     {label:"POS system / till", small:15000, medium:35000, large:80000},
     {label:"Security (grills, CCTV)", small:15000, medium:35000, large:80000},
   ],
   stock:{label:"Initial merchandise stock", small:80000, medium:220000, large:600000},
   branding:{small:12000, medium:20000, large:40000},
   marketing:{small:8000, medium:15000, large:35000},
   licenses:[],
   checklist:["Register for Turnover Tax (or VAT if turnover exceeds the VAT threshold) with KRA","Get weights & measures verification from Kenya Bureau of Standards if you sell by weight","Keep supplier invoices/receipts for at least 5 years for tax purposes"]
 },
 barbershop: {icon:"💈", name:"Barbershop / salon",
   sizeDesc:{small:"1–2 chairs", medium:"3–5 chairs, few staff", large:"Full salon, multiple stations"},
   rent:{small:15000, medium:32000, large:70000}, depositMonths:3,
   renovation:{small:35000, medium:80000, large:180000},
   equipment:[
     {label:"Barber/salon chairs", small:30000, medium:70000, large:160000},
     {label:"Clippers, trimmers & tools", small:20000, medium:40000, large:80000},
     {label:"Mirrors, sinks & fittings", small:20000, medium:45000, large:100000},
   ],
   stock:{label:"Initial products (shampoos, chemicals, blades)", small:12000, medium:25000, large:55000},
   branding:{small:12000, medium:20000, large:40000},
   marketing:{small:8000, medium:15000, large:30000},
   licenses:[],
   checklist:["Get a Public Health certificate — barbershops/salons handle skin contact and need hygiene clearance","Ensure sterilisation equipment for blades/tools is in place before your health inspection","Consider a beauty/cosmetology practitioner certificate for advanced salon services"]
 },
 clothes: {icon:"👗", name:"Clothes / fashion business",
   sizeDesc:{small:"Online or small stall", medium:"Boutique storefront", large:"Multi-line store or wholesale"},
   rent:{small:16000, medium:38000, large:90000}, depositMonths:3,
   renovation:{small:20000, medium:55000, large:130000},
   equipment:[
     {label:"Racks, mannequins, fitting area", small:20000, medium:45000, large:110000},
     {label:"POS & packaging setup", small:8000, medium:18000, large:40000},
   ],
   stock:{label:"Initial clothing/fashion stock", small:60000, medium:160000, large:420000},
   branding:{small:15000, medium:28000, large:55000},
   marketing:{small:12000, medium:25000, large:55000},
   licenses:[],
   checklist:["Register a trademark for your brand name/logo if you plan to scale (Kenya Industrial Property Institute)","If importing stock, budget for import duty and KEBS Pre-Export Verification of Conformity (PVoC) where applicable","Set up an M-Pesa Till or Paybill for retail payments"]
 },
 software: {icon:"🧑‍💻", name:"Software / online business",
   sizeDesc:{small:"Solo/freelance", medium:"Small team, co-working space", large:"Registered office, several staff"},
   rent:{small:0, medium:15000, large:60000}, depositMonths:2,
   renovation:{small:0, medium:10000, large:40000},
   equipment:[
     {label:"Laptop / workstation(s)", small:70000, medium:180000, large:450000},
     {label:"Software licences, domain & hosting (first year)", small:15000, medium:35000, large:90000},
   ],
   stock:{label:"n/a (service business)", small:0, medium:0, large:0},
   branding:{small:15000, medium:25000, large:50000},
   marketing:{small:15000, medium:35000, large:80000},
   licenses:[],
   checklist:["Register for Turnover Tax or VAT depending on projected annual revenue","If selling internationally, understand withholding tax on digital service payments","Draft basic client contracts / terms of service before taking on paid work","Consider Data Protection Act registration with the ODPC if you process personal data at scale"]
 },
 carwash: {icon:"🚗", name:"Car wash",
   sizeDesc:{small:"Manual wash, 1-2 bays", medium:"Few bays, some equipment", large:"Full auto/valet centre"},
   rent:{small:20000, medium:45000, large:100000}, depositMonths:3,
   renovation:{small:60000, medium:150000, large:350000},
   equipment:[
     {label:"Pressure washers & vacuum units", small:60000, medium:140000, large:320000},
     {label:"Water storage / borehole or tank setup", small:40000, medium:90000, large:220000},
   ],
   stock:{label:"Initial detergents & consumables", small:10000, medium:22000, large:50000},
   branding:{small:12000, medium:20000, large:40000},
   marketing:{small:8000, medium:15000, large:35000},
   licenses:[
     {label:"NEMA effluent/wastewater licence", small:8000, medium:15000, large:30000, kind:"estimate", county:false,
       source:"National Environment Management Authority (NEMA)", note:"Car washes discharge wastewater and may need a NEMA licence, especially near water sources. Confirm requirement with your local NEMA office."},
   ],
   checklist:["Confirm your county's water source rules — using a borehole may require a WRA (Water Resources Authority) permit","Install a basic oil/grease trap before wastewater leaves the premises","Get NEMA guidance on effluent discharge if you're near a river or drainage system"]
 },
 poultry: {icon:"🐔", name:"Poultry farming",
   sizeDesc:{small:"Up to ~200 birds", medium:"200–1000 birds", large:"1000+ birds, commercial scale"},
   rent:{small:5000, medium:15000, large:40000}, depositMonths:2,
   renovation:{small:40000, medium:120000, large:350000},
   equipment:[
     {label:"Chicken housing / coop construction", small:50000, medium:140000, large:400000},
     {label:"Feeders, drinkers & brooders", small:15000, medium:40000, large:100000},
   ],
   stock:{label:"Day-old chicks + starter feed", small:35000, medium:100000, large:280000},
   branding:{small:5000, medium:10000, large:20000},
   marketing:{small:5000, medium:12000, large:25000},
   licenses:[
     {label:"Veterinary/livestock movement & health certification", small:3000, medium:6000, large:12000, kind:"official", county:false,
       source:"Directorate of Veterinary Services / County Veterinary Office", note:"Covers vaccination records and movement permits needed to sell birds or eggs commercially."},
   ],
   checklist:["Register your farm with the County Veterinary Office for disease surveillance","Keep vaccination and mortality records — buyers and inspectors may ask for these","Plan a biosecurity routine (footbaths, visitor limits) before your first batch arrives","For 1000+ birds, budget for a NEMA licence given waste management requirements"]
 },
 airbnb: {icon:"🏠", name:"Airbnb / short-term rental",
   sizeDesc:{small:"1 unit/room", medium:"2–4 units", large:"5+ units or a small guesthouse"},
   rent:{small:35000, medium:80000, large:200000}, depositMonths:3,
   renovation:{small:40000, medium:100000, large:250000},
   equipment:[
     {label:"Furniture & appliances", small:120000, medium:280000, large:650000},
     {label:"Linen, kitchenware & amenities", small:25000, medium:55000, large:130000},
   ],
   stock:{label:"Consumables (toiletries, cleaning supplies) — first stock", small:8000, medium:18000, large:40000},
   branding:{small:8000, medium:15000, large:30000},
   marketing:{small:12000, medium:25000, large:55000},
   licenses:[
     {label:"County short-term rental / single business permit for hospitality", small:8000, medium:15000, large:30000, kind:"estimate", county:true,
       source:"County Government hospitality/tourism levy", note:"Several counties (e.g. Nairobi) now charge a specific short-term-rental levy or require hospitality classification separate from a general trade permit."},
   ],
   checklist:["Check whether your county or estate/landlord allows short-term letting before listing","Register with the Tourism Regulatory Authority if operating at guesthouse scale","Get contents/landlord insurance that covers short-term guests","Set up a cleaning turnover plan between guests"]
 },
 manufacturing: {icon:"🏭", name:"Small manufacturing / production",
   sizeDesc:{small:"Workshop, manual production", medium:"Small factory, some machines", large:"Factory-scale, multiple lines"},
   rent:{small:35000, medium:90000, large:220000}, depositMonths:3,
   renovation:{small:100000, medium:280000, large:700000},
   equipment:[
     {label:"Production machinery", small:250000, medium:700000, large:2000000},
     {label:"Safety gear & workshop fittings", small:30000, medium:70000, large:160000},
   ],
   stock:{label:"Raw materials — initial batch", small:80000, medium:220000, large:600000},
   branding:{small:15000, medium:28000, large:55000},
   marketing:{small:12000, medium:25000, large:55000},
   licenses:[
     {label:"KEBS Standardisation Mark / Diamond Mark", small:25000, medium:45000, large:90000, kind:"official", county:false,
       source:"Kenya Bureau of Standards (KEBS)", note:"Required for many manufactured goods sold to the public. Fee depends on product category and audit scope."},
     {label:"NEMA EIA/licence for industrial operations", small:20000, medium:45000, large:100000, kind:"estimate", county:false,
       source:"National Environment Management Authority (NEMA)", note:"Manufacturing usually needs an Environmental Impact Assessment or licence depending on scale and emissions/waste profile."},
   ],
   checklist:["Get a KEBS product permit before packaging goods for retail sale","Complete a NEMA environmental licence application before installing machinery","Register with the Directorate of Occupational Safety and Health Services (DOSHS) once you have employees","Plan workshop fire safety and machine-guarding compliance ahead of your first inspection"]
 },
};
const BIZ_ORDER = ["restaurant","retail","barbershop","clothes","software","carwash","poultry","airbnb","manufacturing"];

const STAFF_ONBOARD_PER_HEAD = 6000;
const WORKING_CAPITAL_MONTHLY_ESTIMATE = {utilities:5000, misc:4000};

/* =========================================================================
   PERSISTENCE
   ========================================================================= */
function loadFees(){
  try{
    const raw = localStorage.getItem(LS_KEY);
    if(raw) return JSON.parse(raw);
  }catch(e){}
  return {common: DEFAULT_COMMON, biz: BIZ};
}
function saveFees(data){
  localStorage.setItem(LS_KEY, JSON.stringify(data));
}
let FEES = loadFees();
// deep-merge safety: if structure from an old version is missing keys, fall back to defaults for those
function ensureFeeShape(){
  if(!FEES.common) FEES.common = DEFAULT_COMMON;
  if(!FEES.biz) FEES.biz = BIZ;
}
ensureFeeShape();

let CHECK_STATE = {};
try{ CHECK_STATE = JSON.parse(localStorage.getItem(LS_CHECK) || "{}"); }catch(e){ CHECK_STATE = {}; }
function saveCheck(){ localStorage.setItem(LS_CHECK, JSON.stringify(CHECK_STATE)); }

/* =========================================================================
   STATE
   ========================================================================= */
let state = {
  step:1, bizType:null, county:null, structure:"sole", size:null,
  premises:"rent", employees:0, sales:0, capital:0, actualRent:null, customCosts:[],
  computed:null, selectedTier:"recommended"
};

function fmt(n){
  n = Math.round(n||0);
  return "KSh " + n.toLocaleString("en-KE");
}
function toast(msg){
  const t=document.getElementById("toast");
  t.textContent=msg; t.classList.add("show");
  clearTimeout(window.__toastT);
  window.__toastT=setTimeout(()=>t.classList.remove("show"),2200);
}

/* =========================================================================
   NAV / TABS
   ========================================================================= */
document.getElementById("tabNav").addEventListener("click", e=>{
  const b = e.target.closest("button[data-view]");
  if(!b) return;
  document.querySelectorAll("nav.tabs button").forEach(x=>x.classList.remove("active"));
  b.classList.add("active");
  document.querySelectorAll(".view").forEach(v=>v.classList.remove("active"));
  document.getElementById("view-"+b.dataset.view).classList.add("active");
  window.scrollTo({top:0,behavior:"smooth"});
  if(b.dataset.view==="checklist") renderChecklist();
  if(b.dataset.view==="gov") renderGovTable();
  if(b.dataset.view==="equip") renderEquip();
  if(b.dataset.view==="gapview") renderGapView();
  if(b.dataset.view==="county") renderCountyList();
  if(b.dataset.view==="admin") renderAdmin();
  if(b.dataset.view==="plans") renderPlans();
});
function goToView(name){
  document.querySelector('nav.tabs button[data-view="'+name+'"]').click();
}

/* =========================================================================
   WIZARD: build step 1 & 3 UI
   ========================================================================= */
function buildBizGrid(){
  const g = document.getElementById("bizTypeGrid");
  g.innerHTML = BIZ_ORDER.map(key=>{
    const b = FEES.biz[key];
    return `<button class="choice" data-key="${key}">
      <span class="ic">${b.icon}</span>
      <span class="lb">${b.name}</span>
    </button>`;
  }).join("") + `<button class="choice" data-key="__other">
      <span class="ic">➕</span><span class="lb">Other</span>
      <span class="sub">Use Retail as a base template</span>
    </button>`;
  g.addEventListener("click", e=>{
    const c = e.target.closest(".choice"); if(!c) return;
    g.querySelectorAll(".choice").forEach(x=>x.classList.remove("sel"));
    c.classList.add("sel");
    state.bizType = c.dataset.key==="__other" ? "retail" : c.dataset.key;
    document.getElementById("btnNext").disabled=false;
  });
}
function buildCountySelect(){
  const sel = document.getElementById("countySel");
  sel.innerHTML = `<option value="">Choose county…</option>` + COUNTIES.map(c=>`<option value="${c[0]}" data-tier="${c[1]}">${c[0]}</option>`).join("");
  sel.addEventListener("change", ()=>{
    state.county = sel.value || null;
    const opt = sel.options[sel.selectedIndex];
    const tier = opt.dataset.tier;
    document.getElementById("countyTierHint").textContent = state.county ? `${TIER_NAME[tier]} — rent & permit estimates scale ×${TIER_MULT[tier]}` : "";
    validateNext();
  });
  document.getElementById("structSel").addEventListener("change", e=>{ state.structure = e.target.value; });
}
function buildSizeGrid(){
  const g = document.getElementById("sizeGrid");
  function render(){
    const b = FEES.biz[state.bizType] || FEES.biz.retail;
    const sizes=["small","medium","large"];
    g.innerHTML = sizes.map(s=>`<button class="choice" data-size="${s}" style="text-align:center;">
        <span class="lb" style="text-transform:capitalize;font-size:1.05rem;">${s}</span>
        <span class="sub">${b.sizeDesc[s]}</span>
      </button>`).join("");
    g.querySelectorAll(".choice").forEach(c=>{
      c.addEventListener("click", ()=>{
        g.querySelectorAll(".choice").forEach(x=>x.classList.remove("sel"));
        c.classList.add("sel");
        state.size = c.dataset.size;
        validateNext();
      });
      if(state.size && c.dataset.size===state.size) c.classList.add("sel");
    });
  }
  buildSizeGrid._render = render;
}
buildSizeGrid();

/* =========================================================================
   WIZARD: step control
   ========================================================================= */
const TOTAL_STEPS = 4;
function renderProgress(){
  const p = document.getElementById("progressBar");
  p.innerHTML="";
  for(let i=1;i<=TOTAL_STEPS;i++){
    const s=document.createElement("i");
    if(i<state.step) s.className="done";
    else if(i===state.step) s.className="now";
    p.appendChild(s); const b=document.createElement("b"); s.appendChild(b);
  }
}
function showStep(n){
  state.step=n;
  document.querySelectorAll(".step").forEach(s=> s.classList.toggle("active", +s.dataset.step===n));
  document.getElementById("btnBack").disabled = n===1;
  document.getElementById("btnNext").textContent = n===TOTAL_STEPS ? "Calculate my budget →" : "Continue →";
  if(n===3) buildSizeGrid._render();
  validateNext();
  renderProgress();
}
function validateNext(){
  const btn=document.getElementById("btnNext");
  if(state.step===1) btn.disabled = !state.bizType;
  else if(state.step===2) btn.disabled = !state.county;
  else if(state.step===3) btn.disabled = !state.size;
  else btn.disabled=false;
}
document.getElementById("btnNext").addEventListener("click", ()=>{
  // pull step4 inputs continuously, so also read them if visible
  syncStep4();
  if(state.step===2 && !state.county){ toast("Pick a county to continue"); return; }
  if(state.step===3 && !state.size){ toast("Pick a business size to continue"); return; }
  if(state.step<TOTAL_STEPS){ showStep(state.step+1); }
  else { computeAndRender(); }
});
document.getElementById("btnBack").addEventListener("click", ()=>{
  if(state.step>1) showStep(state.step-1);
});
function syncStep4(){
  state.premises = document.getElementById("premisesSel").value;
  state.employees = +document.getElementById("empInput").value || 0;
  state.sales = +document.getElementById("salesInput").value || 0;
  state.capital = +document.getElementById("capitalInput").value || 0;
  const rentVal = +document.getElementById("actualRentInput").value || 0;
  state.actualRent = rentVal>0 ? rentVal : null;
  document.getElementById("actualRentField").style.display = state.premises==="rent" ? "block" : "none";
}
["premisesSel","empInput","salesInput","capitalInput","actualRentInput"].forEach(id=>{
  document.getElementById(id).addEventListener("input", syncStep4);
});

function renderCustomCostList(){
  const el = document.getElementById("customCostList");
  if(!state.customCosts.length){ el.innerHTML=""; return; }
  el.innerHTML = state.customCosts.map((c,i)=>`
    <div class="cost-chip">
      <span>${c.label}</span>
      <span style="display:flex;align-items:center;gap:10px;">
        <b>${fmt(c.amount)}</b>
        <button type="button" data-i="${i}" title="Remove">✕</button>
      </span>
    </div>`).join("");
  el.querySelectorAll("button[data-i]").forEach(b=>{
    b.addEventListener("click", ()=>{
      state.customCosts.splice(+b.dataset.i,1);
      renderCustomCostList();
    });
  });
}
document.getElementById("btnAddCustomCost").addEventListener("click", ()=>{
  const labelEl = document.getElementById("customCostLabel");
  const amtEl = document.getElementById("customCostAmount");
  const label = labelEl.value.trim();
  const amount = +amtEl.value||0;
  if(!label || amount<=0){ toast("Add a label and an amount first"); return; }
  state.customCosts.push({label, amount});
  labelEl.value=""; amtEl.value="";
  renderCustomCostList();
});

document.getElementById("btnRestart").addEventListener("click", ()=>{
  state = {step:1, bizType:null, county:null, structure:"sole", size:null, premises:"rent", employees:0, sales:0, capital:0, actualRent:null, customCosts:[], computed:null, selectedTier:"recommended"};
  document.querySelectorAll("#bizTypeGrid .choice, #sizeGrid .choice").forEach(x=>x.classList.remove("sel"));
  document.getElementById("countySel").value="";
  document.getElementById("structSel").value="sole";
  document.getElementById("premisesSel").value="rent";
  ["empInput","salesInput","capitalInput","actualRentInput","customCostLabel","customCostAmount"].forEach(id=>document.getElementById(id).value="");
  document.getElementById("actualRentField").style.display="none";
  renderCustomCostList();
  document.getElementById("resultsWrap").style.display="none";
  document.getElementById("emptyCalc").style.display="block";
  document.getElementById("capitalBadgeWrap").style.display="none";
  showStep(1);
  window.scrollTo({top:0,behavior:"smooth"});
});

/* =========================================================================
   COMPUTE ENGINE
   ========================================================================= */
function countyTier(name){
  const c = COUNTIES.find(x=>x[0]===name);
  return c ? c[1] : 3;
}

function computeItems(){
  const biz = FEES.biz[state.bizType];
  const size = state.size;
  const ctier = countyTier(state.county);
  const cmult = TIER_MULT[ctier];
  const items = []; // {category,label,base,fixed,kind,source,note}

  // ---- registration & national gov items ----
  FEES.common.forEach(it=>{
    if(it.appliesTo && !it.appliesTo.includes(state.structure)) return;
    let base = it[size];
    if(it.county) base = base * cmult;
    items.push({category:"Registration & government fees", label:it.label, base, fixed:!it.scales, kind:it.kind, source:it.source, note:it.note});
  });

  // ---- business-specific licences ----
  (biz.licenses||[]).forEach(it=>{
    let base = it[size];
    if(it.county) base = base * cmult;
    items.push({category:"Business-specific licences", label:it.label, base, fixed:false, kind:it.kind, source:it.source, note:it.note});
  });

  // ---- premises ----
  const estimatedRent = biz.rent[size] * cmult;
  const monthlyRent = state.actualRent!=null ? state.actualRent : estimatedRent;
  const rentIsConfirmed = state.actualRent!=null;
  if(state.premises==="rent"){
    items.push({category:"Premises", label:`Rent deposit + first month (${biz.depositMonths} months total)`, base: monthlyRent*biz.depositMonths, fixed:true, kind: rentIsConfirmed ? "confirmed" : "estimate",
      source: rentIsConfirmed ? "You provided this figure" : "Typical Kenyan landlord terms",
      note: rentIsConfirmed
        ? `You told us your actual monthly rent is ${fmt(monthlyRent)}. This is used as-is (× ${biz.depositMonths} months for deposit + advance), instead of our market estimate.`
        : `Landlords commonly ask for ${biz.depositMonths} months upfront (deposit + advance rent). Estimated monthly rent for a ${size} ${biz.name.toLowerCase()} in this county tier is about ${fmt(monthlyRent)} — enter your actual figure in step 4 if you already know it.`});
  } else if(state.premises==="own"){
    items.push({category:"Premises", label:"Rent (none — premises already owned)", base:0, fixed:true, kind:"estimate", source:"Your input", note:"No rent budgeted since you already own the premises. Remember to still budget for renovation below."});
  } else {
    items.push({category:"Premises", label:"Rent (none — home-based)", base:0, fixed:true, kind:"estimate", source:"Your input", note:"No separate rent budgeted for a home-based setup."});
  }
  items.push({category:"Premises", label:"Renovation / fit-out", base:biz.renovation[size], fixed:false, kind:"estimate",
    source:"Market estimate", note:"Painting, partitioning, plumbing/electrical work and basic fit-out to make the space usable. Home-based or already-fitted premises can bring this close to zero."});

  // ---- equipment ----
  biz.equipment.forEach(eq=>{
    items.push({category:"Equipment", label:eq.label, base:eq[size], fixed:false, kind:"estimate", source:"Market estimate", note:"Based on typical new-equipment prices from Kenyan suppliers/hardware & equipment dealers. Buying second-hand can bring this down significantly."});
  });

  // ---- stock ----
  if(biz.stock[size] > 0){
    items.push({category:"Stock / inventory", label:biz.stock.label, base:biz.stock[size], fixed:false, kind:"estimate", source:"Market estimate", note:"First batch of stock/materials to open with. Recurring restocking is a monthly running cost, not a startup cost — see the Monthly Profit Calculator."});
  }

  // ---- branding & marketing ----
  items.push({category:"Branding", label:"Signage & branding", base:biz.branding[size], fixed:false, kind:"estimate", source:"Market estimate", note:"Signboard, basic interior branding, uniforms/aprons where relevant."});
  items.push({category:"Marketing", label:"Launch marketing", base:biz.marketing[size], fixed:false, kind:"estimate", source:"Market estimate", note:"Opening promotions, flyers/social media ads, and a simple listing on Google Maps/social platforms."});

  // ---- staff onboarding ----
  if(state.employees>0){
    items.push({category:"Staff", label:`Staff onboarding (${state.employees} employee${state.employees>1?"s":""} × ${fmt(STAFF_ONBOARD_PER_HEAD)})`, base: state.employees*STAFF_ONBOARD_PER_HEAD, fixed:false, kind:"estimate",
      source:"Market estimate", note:"Covers recruitment, uniforms/PPE and initial training per employee. Ongoing monthly wages belong in your Monthly Profit Calculator, not startup capital."});
  }

  // ---- costs you already know ----
  state.customCosts.forEach(c=>{
    items.push({category:"Costs you added", label:c.label, base:c.amount, fixed:true, kind:"confirmed",
      source:"You provided this figure", note:"You told us this cost directly, so it's used exactly as entered in every budget tier — it isn't scaled up for Comfortable or down for Bare minimum."});
  });

  // ---- working capital ----
  const estMonthlyWage = state.employees * 15000;
  const monthlyOpCost = monthlyRent + estMonthlyWage + WORKING_CAPITAL_MONTHLY_ESTIMATE.utilities + WORKING_CAPITAL_MONTHLY_ESTIMATE.misc;
  items.push({category:"Working capital", label:"Emergency / working capital buffer", base: monthlyOpCost, fixed:false, kind:"estimate",
    source:"Derived from your inputs", note:`Roughly one month of estimated running costs (rent ${fmt(monthlyRent)}${rentIsConfirmed?" — your figure":""} + estimated wages ${fmt(estMonthlyWage)} + utilities ${fmt(WORKING_CAPITAL_MONTHLY_ESTIMATE.utilities)} + misc ${fmt(WORKING_CAPITAL_MONTHLY_ESTIMATE.misc)}). The Recommended and Comfortable tiers multiply this to give you more runway before the business breaks even.`,
    isWorkingCapital:true});

  return items;
}

function tierTotal(items, tierKey){
  const f = TIER_FACTORS[tierKey];
  return items.reduce((sum,it)=> sum + (it.fixed ? it.base : it.base*f), 0);
}

function computeAndRender(){
  syncStep4();
  const items = computeItems();
  state.computed = {items};
  document.getElementById("emptyCalc").style.display="none";
  const wrap = document.getElementById("resultsWrap");
  wrap.style.display="block";

  const biz = FEES.biz[state.bizType];
  document.getElementById("resultsTitle").textContent = `Starting a ${state.size} ${biz.name.toLowerCase()} in ${state.county}`;
  document.getElementById("resultsSub").textContent = `${state.employees} employee${state.employees===1?"":"s"} · ${state.premises==="rent"?"renting premises":state.premises==="own"?"own premises":"home-based"} · structure: ${state.structure==="sole"?"sole proprietorship":state.structure}`;

  renderTiers(items);
  renderGapBanner(items);
  renderLedger(items, state.selectedTier);
  updateCapitalBadge();
  wrap.scrollIntoView({behavior:"smooth", block:"start"});
}

function drawTierChart(items, tiers){
  const box = document.getElementById("tierChart"); if(!box) return;
  const vals = tiers.map(t=>({t, v:Math.round(tierTotal(items, t.key))}));
  const max = Math.max.apply(null, vals.map(x=>x.v)) || 1;
  box.innerHTML = vals.map(x=>`<div class="tc-row ${state.selectedTier===x.t.key?'sel':''}"><span>${x.t.name}</span><div class="tc-bar"><div class="tc-fill" style="width:${Math.max(3,Math.round(x.v/max*100))}%"></div></div><span class="tc-amt">KSh ${x.v.toLocaleString("en-KE")}</span></div>`).join("");
}
function renderTiers(items){
  const grid = document.getElementById("tierGrid");
  const tiers = [
    {key:"bare", cls:"bare", name:"Bare minimum", desc:"Start as cheaply as possible"},
    {key:"recommended", cls:"rec", name:"Recommended", desc:"Realistic amount to start properly"},
    {key:"comfortable", cls:"comf", name:"Comfortable", desc:"Enough working capital to breathe"},
  ];
  grid.innerHTML = tiers.map(t=>{
    const total = tierTotal(items, t.key);
    return `<div class="tier ${t.cls} ${state.selectedTier===t.key?'sel':''}" data-tier="${t.key}">
      <div class="tname"><span class="dot"></span>${t.name}</div>
      <div class="tdesc">${t.desc}</div>
      <div class="tamt"><sup>KSh</sup> ${Math.round(total).toLocaleString("en-KE")}</div>
    </div>`;
  }).join("");
  drawTierChart(items, tiers);
  grid.querySelectorAll(".tier").forEach(el=>{
    el.addEventListener("click", ()=>{
      state.selectedTier = el.dataset.tier;
      renderTiers(items);
      renderGapBanner(items);
      renderLedger(items, state.selectedTier);
    });
  });
}

function renderGapBanner(items){
  const el = document.getElementById("gapBanner");
  const total = tierTotal(items, state.selectedTier);
  const gap = total - (state.capital||0);
  const tierLabel = {bare:"bare minimum",recommended:"recommended",comfortable:"comfortable"}[state.selectedTier];
  if(!state.capital){
    el.innerHTML = `<div class="gap-banner">You haven't entered how much capital you already have. Go back to step 4 to see your funding gap, or check the <b>Funding Gap</b> tab.</div>`;
    return;
  }
  if(gap<=0){
    el.innerHTML = `<div class="gap-banner ok">✅ Your capital of <b>${fmt(state.capital)}</b> covers the ${tierLabel} budget of <b>${fmt(total)}</b>, with <b>${fmt(-gap)}</b> to spare.</div>`;
  } else {
    el.innerHTML = `<div class="gap-banner">You have <b>${fmt(state.capital)}</b> but the ${tierLabel} budget needs about <b>${fmt(total)}</b> → funding gap of <b>${fmt(gap)}</b>.</div>`;
  }
}

function renderLedger(items, tierKey){
  document.getElementById("tierLabelInline").textContent = {bare:"Bare minimum",recommended:"Recommended",comfortable:"Comfortable"}[tierKey];
  const f = TIER_FACTORS[tierKey];
  const cats = {};
  items.forEach(it=>{
    (cats[it.category] = cats[it.category]||[]).push(it);
  });
  let grandTotal = 0;
  let html="";
  Object.keys(cats).forEach(cat=>{
    let catTotal=0;
    const rows = cats[cat].map((it,idx)=>{
      const amt = it.fixed ? it.base : it.base*f;
      catTotal += amt;
      const uid = cat.replace(/\s+/g,'_')+"_"+idx;
      return `<div class="litem">
        <div class="litem-row">
          <div class="litem-main">
            <div class="litem-label">${it.label}</div>
            <span class="litem-badge ${it.kind}">${it.kind==="official"?"Official":it.kind==="confirmed"?"Your figure":"Estimate"}</span>
          </div>
          <div class="litem-amt">${fmt(amt)}</div>
          <button class="litem-why" data-target="ex_${uid}">Why?</button>
        </div>
        <div class="litem-explain" id="ex_${uid}">${it.note}<span class="src">Source: ${it.source}</span></div>
      </div>`;
    }).join("");
    grandTotal += catTotal;
    html += `<div class="ledger">
      <div class="ledger-cat"><span>${cat}</span><span class="mono">${fmt(catTotal)}</span></div>
      ${rows}
    </div>`;
  });
  html += `<div class="ledger"><div class="ledger-total"><span>Estimated startup capital (${{bare:"bare minimum",recommended:"recommended",comfortable:"comfortable"}[tierKey]})</span><span class="mono">${fmt(grandTotal)}</span></div></div>`;
  document.getElementById("ledgerOut").innerHTML = html;
  document.getElementById("ledgerOut").querySelectorAll(".litem-why").forEach(btn=>{
    btn.addEventListener("click", ()=>{
      const ex = document.getElementById(btn.dataset.target);
      ex.classList.toggle("open");
      btn.textContent = ex.classList.contains("open") ? "Hide" : "Why?";
    });
  });
}

function updateCapitalBadge(){
  const wrap = document.getElementById("capitalBadgeWrap");
  if(!state.computed){ wrap.style.display="none"; return; }
  wrap.style.display="block";
  const total = tierTotal(state.computed.items, state.selectedTier);
  const gap = total - (state.capital||0);
  document.getElementById("capitalBadge").textContent = state.capital
    ? (gap>0 ? `Gap: ${fmt(gap)}` : `Fully funded`)
    : `Budget: ${fmt(total)}`;
}

/* =========================================================================
   DOWNLOAD: free CSV export
   ========================================================================= */
function downloadCSV(){
  if(!state.computed){ toast("Run the calculator first"); return; }
  const biz = FEES.biz[state.bizType];
  const tierKey = state.selectedTier;
  const f = TIER_FACTORS[tierKey];
  const rows = [["Category","Item","Type","Amount (KSh)","Source"]];
  state.computed.items.forEach(it=>{
    const amt = Math.round(it.fixed ? it.base : it.base*f);
    rows.push([it.category, it.label, it.kind, amt, it.source]);
  });
  rows.push(["","TOTAL ("+tierKey+")","", Math.round(tierTotal(state.computed.items, tierKey)), ""]);
  const csv = rows.map(r=>r.map(v=>`"${String(v).replace(/"/g,'""')}"`).join(",")).join("\n");
  const blob = new Blob([csv], {type:"text/csv"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download = `biasharastart-${state.bizType}-${tierKey}.csv`; a.click();
  URL.revokeObjectURL(url);
  toast("CSV downloaded");
}
document.getElementById("btnDownloadCSV").addEventListener("click", downloadCSV);

/* =========================================================================
   SHARE VIA WHATSAPP
   ========================================================================= */
document.getElementById("btnShareWA").addEventListener("click", ()=>{
  if(!state.computed){ toast("Run the calculator first"); return; }
  const biz = FEES.biz[state.bizType];
  const items = state.computed.items;
  const lines = [
    `*BiasharaStart KE — ${state.size} ${biz.name}, ${state.county}*`,
    `🟢 Bare minimum: ${fmt(tierTotal(items,"bare"))}`,
    `🟡 Recommended: ${fmt(tierTotal(items,"recommended"))}`,
    `🔵 Comfortable: ${fmt(tierTotal(items,"comfortable"))}`,
  ];
  if(state.capital){
    const gap = tierTotal(items, state.selectedTier) - state.capital;
    lines.push(gap>0 ? `Funding gap (${state.selectedTier}): ${fmt(gap)}` : `Fully funded at the ${state.selectedTier} tier ✅`);
  }
  lines.push("", "Planned with BiasharaStart KE.");
  const url = "https://wa.me/?text=" + encodeURIComponent(lines.join("\n"));
  window.open(url, "_blank", "noopener");
});

/* =========================================================================
   SAVED PLANS (compare businesses)
   ========================================================================= */
const LS_PLANS = "biasharastart_plans_v1";
function loadPlans(){
  try{ return JSON.parse(localStorage.getItem(LS_PLANS) || "[]"); }catch(e){ return []; }
}
function savePlansArr(arr){
  const prev = loadPlans();
  localStorage.setItem(LS_PLANS, JSON.stringify(arr));
  if(window.BSCloud) BSCloud.pushDiff(prev, arr);
}

document.getElementById("btnSavePlan").addEventListener("click", ()=>{
  if(!state.computed){ toast("Run the calculator first"); return; }
  const biz = FEES.biz[state.bizType];
  const defaultName = `${biz.name} — ${state.county} (${state.size})`;
  const name = prompt("Name this plan:", defaultName);
  if(name===null) return;
  const items = state.computed.items;
  const plan = {
    id: "p_"+Date.now(),
    name: name.trim() || defaultName,
    savedAt: new Date().toISOString(),
    snap: {
      bizType: state.bizType, county: state.county, structure: state.structure, size: state.size,
      premises: state.premises, employees: state.employees, sales: state.sales, capital: state.capital,
      actualRent: state.actualRent, customCosts: JSON.parse(JSON.stringify(state.customCosts||[]))
    },
    totals: { bare: Math.round(tierTotal(items,"bare")), recommended: Math.round(tierTotal(items,"recommended")), comfortable: Math.round(tierTotal(items,"comfortable")) },
    bizName: biz.name, size: state.size, county: state.county
  };
  const arr = loadPlans();
  arr.push(plan);
  savePlansArr(arr);
  toast("Plan saved — see 📁 My Plans");
});

function applyPlan(plan){
  const s = plan.snap;
  state.bizType = s.bizType; state.county = s.county; state.structure = s.structure; state.size = s.size;
  state.premises = s.premises; state.employees = s.employees; state.sales = s.sales; state.capital = s.capital;
  state.actualRent = s.actualRent; state.customCosts = JSON.parse(JSON.stringify(s.customCosts||[]));
  state.selectedTier = "recommended";

  // reflect into wizard UI
  document.querySelectorAll("#bizTypeGrid .choice").forEach(c=>c.classList.toggle("sel", c.dataset.key===s.bizType));
  document.getElementById("countySel").value = s.county || "";
  document.getElementById("countySel").dispatchEvent(new Event("change"));
  document.getElementById("structSel").value = s.structure;
  buildSizeGrid._render();
  document.querySelectorAll("#sizeGrid .choice").forEach(c=>c.classList.toggle("sel", c.dataset.size===s.size));
  document.getElementById("premisesSel").value = s.premises;
  document.getElementById("empInput").value = s.employees||0;
  document.getElementById("salesInput").value = s.sales||"";
  document.getElementById("capitalInput").value = s.capital||"";
  document.getElementById("actualRentInput").value = s.actualRent||"";
  document.getElementById("actualRentField").style.display = s.premises==="rent" ? "block" : "none";
  renderCustomCostList();

  goToView("calc");
  showStep(4);
  computeAndRender();
  toast("Plan loaded");
}

function deletePlan(id){
  const arr = loadPlans().filter(p=>p.id!==id);
  savePlansArr(arr);
  renderPlans();
}

function renderPlans(){
  const out = document.getElementById("plansOut");
  const arr = loadPlans();
  if(!arr.length){
    out.innerHTML = `<div class="empty"><b>No saved plans yet</b>Run the calculator, then click "💾 Save this plan" to keep it here for comparison.</div>`;
    return;
  }
  let html = arr.map(p=>`
    <div class="plan-card">
      <div>
        <div class="pname">${p.name}</div>
        <div class="pmeta">${p.bizName} · ${p.county} · ${p.size} · saved ${new Date(p.savedAt).toLocaleDateString("en-KE")}</div>
      </div>
      <div style="display:flex;align-items:center;gap:18px;">
        <div style="text-align:right;">
          <div class="pmeta">Recommended</div>
          <div class="pamt">${fmt(p.totals.recommended)}</div>
        </div>
        <div class="plan-actions">
          <button class="btn ghost sm" data-open="${p.id}">Open</button>
          <button class="btn ghost sm" data-del="${p.id}" style="color:var(--clay);">Delete</button>
        </div>
      </div>
    </div>
  `).join("");

  if(arr.length>=2){
    const cheapest = arr.reduce((a,b)=> a.totals.recommended<b.totals.recommended ? a : b);
    html += `<div class="card" style="margin-top:20px;">
      <div class="section-label">Side-by-side (Recommended tier)</div>
      <div style="overflow-x:auto;">
      <table class="compare-table">
        <thead><tr><th>Plan</th><th>Bare minimum</th><th>Recommended</th><th>Comfortable</th></tr></thead>
        <tbody>
          ${arr.map(p=>`<tr class="${p.id===cheapest.id?'best':''}">
            <td>${p.name}${p.id===cheapest.id?' 🏆':''}</td>
            <td class="amt">${fmt(p.totals.bare)}</td>
            <td class="amt">${fmt(p.totals.recommended)}</td>
            <td class="amt">${fmt(p.totals.comfortable)}</td>
          </tr>`).join("")}
        </tbody>
      </table>
      </div>
      <p class="fhint" style="margin-top:10px;">🏆 marks the lowest Recommended-tier capital requirement among your saved plans.</p>
    </div>`;
  }
  out.innerHTML = html;

  out.querySelectorAll("[data-open]").forEach(b=>{
    b.addEventListener("click", ()=>{
      const p = loadPlans().find(x=>x.id===b.dataset.open);
      if(p) applyPlan(p);
    });
  });
  out.querySelectorAll("[data-del]").forEach(b=>{
    b.addEventListener("click", ()=>{
      if(confirm("Delete this saved plan?")) deletePlan(b.dataset.del);
    });
  });
}

/* =========================================================================
   DOWNLOAD: paid PDF report (payment gate lives here)
   ========================================================================= */
const PDF_PRICE = 49; // KSh — where a real payment amount would be configured
let pdfUnlockedForThisResult = false;

document.getElementById("btnDownloadPDF").addEventListener("click", ()=>{
  if(!state.computed){ toast("Run the calculator first"); return; }
  document.getElementById("payAmount").textContent = PDF_PRICE;
  document.getElementById("payStatus").className = "pay-status";
  document.getElementById("payStatus").textContent = "";
  document.getElementById("mpesaPhone").value = "";
  document.getElementById("payModal").style.display = "flex";
});
document.getElementById("payModalClose").addEventListener("click", ()=>{
  document.getElementById("payModal").style.display = "none";
});
document.getElementById("payModal").addEventListener("click", e=>{
  if(e.target.id==="payModal") document.getElementById("payModal").style.display = "none";
});

document.getElementById("btnPayNow").addEventListener("click", ()=>{
  const phone = document.getElementById("mpesaPhone").value.trim();
  const statusEl = document.getElementById("payStatus");
  if(!phone){ toast("Enter the M-Pesa number to continue"); return; }
  const btn = document.getElementById("btnPayNow");
  btn.disabled = true;
  statusEl.className = "pay-status wait";
  statusEl.innerHTML = `<span class="spinner"></span>Sending STK push to ${phone}…`;

  // --- PAYMENT INTEGRATION POINT -------------------------------------------
  // Replace this simulated delay + auto-success with a real call to your
  // payment gateway (e.g. M-Pesa Daraja STK Push), then poll or webhook back
  // to confirm the transaction before calling unlockAndDownloadPDF().
  setTimeout(()=>{
    statusEl.className = "pay-status ok";
    statusEl.textContent = "✅ Payment received — preparing your PDF…";
    pdfUnlockedForThisResult = true;
    setTimeout(()=>{
      document.getElementById("payModal").style.display = "none";
      btn.disabled = false;
      generateAndPrintReport();
    }, 700);
  }, 1400);
  // -------------------------------------------------------------------------
});

function generateAndPrintReport(){
  const biz = FEES.biz[state.bizType];
  const tierKey = state.selectedTier;
  const f = TIER_FACTORS[tierKey];
  const items = state.computed.items;
  const cats = {};
  items.forEach(it=>{ (cats[it.category]=cats[it.category]||[]).push(it); });
  const dateStr = new Date().toLocaleDateString("en-KE", {year:"numeric", month:"long", day:"numeric"});

  let body = `
    <div style="border-bottom:2px solid #111;padding-bottom:14px;margin-bottom:16px;">
      <div style="font-size:.7rem;text-transform:uppercase;letter-spacing:.1em;color:#555;">BiasharaStart KE — Startup Budget Report</div>
      <h1 style="margin:6px 0 2px;font-size:1.6rem;">Starting a ${state.size} ${biz.name.toLowerCase()} in ${state.county}</h1>
      <div style="font-size:.82rem;color:#444;">Generated ${dateStr} · ${state.employees} employee${state.employees===1?"":"s"} · ${state.premises==="rent"?"renting premises":state.premises==="own"?"own premises":"home-based"} · ${state.structure==="sole"?"sole proprietorship":state.structure} · Budget tier: <b>${{bare:"Bare minimum",recommended:"Recommended",comfortable:"Comfortable"}[tierKey]}</b></div>
    </div>
    <div style="display:flex;gap:14px;margin-bottom:6px;">
      ${["bare","recommended","comfortable"].map(k=>`
        <div style="flex:1;border:1.5px solid #111;border-radius:6px;padding:10px;">
          <div style="font-size:.68rem;text-transform:uppercase;letter-spacing:.06em;color:#555;">${{bare:"Bare minimum",recommended:"Recommended",comfortable:"Comfortable"}[k]}</div>
          <div style="font-weight:700;font-size:1.15rem;margin-top:3px;">KSh ${Math.round(tierTotal(items,k)).toLocaleString("en-KE")}</div>
        </div>`).join("")}
    </div>
  `;
  if(state.capital){
    const gap = tierTotal(items,tierKey) - state.capital;
    body += `<p style="font-size:.85rem;margin:10px 0 0;">You have <b>${fmt(state.capital)}</b> — ${gap>0 ? `funding gap of <b>${fmt(gap)}</b> against the ${tierKey} tier.` : `this fully covers the ${tierKey} tier, with ${fmt(-gap)} to spare.`}</p>`;
  }

  Object.keys(cats).forEach(cat=>{
    let catTotal = 0;
    const rows = cats[cat].map(it=>{
      const amt = it.fixed ? it.base : it.base*f;
      catTotal += amt;
      const badgeText = it.kind==="official"?"Official":it.kind==="confirmed"?"Your figure":"Estimate";
      return `<div class="pr-row"><span>${it.label}<span class="pr-badge">${badgeText}</span></span><span>${fmt(amt)}</span></div>`;
    }).join("");
    body += `<div class="pr-cat">${cat} — ${fmt(catTotal)}</div>${rows}`;
  });
  body += `<div class="pr-total"><span>Estimated startup capital (${{bare:"bare minimum",recommended:"recommended",comfortable:"comfortable"}[tierKey]})</span><span>${fmt(tierTotal(items,tierKey))}</span></div>`;
  body += `<p style="font-size:.72rem;color:#555;margin-top:18px;line-height:1.6;">This is a planning estimate, not legal, tax or financial advice. Figures marked Official reflect known government fee structures as last confirmed by this app's administrator; figures marked Estimate are realistic market ranges, not quotes; figures marked Your figure were entered directly by you. Confirm current amounts with eCitizen, KRA, NEMA, KEBS, SHA, NSSF and your County Government before committing capital. Generated by BiasharaStart KE.</p>`;

  document.getElementById("printReport").innerHTML = body;
  window.print();
}

/* =========================================================================
   CHECKLIST VIEW
   ========================================================================= */
const COMMON_CHECKLIST = [
  {t:"Register your business", d:"Choose a structure (sole proprietorship, partnership, or limited company) and register via eCitizen / the Business Registration Service."},
  {t:"Get a KRA PIN", d:"Free via iTax. Needed to register for tax, open a business bank account, and apply for most permits."},
  {t:"Apply for your Single Business Permit", d:"From your County Revenue/Trade Office — required before you legally open to the public."},
  {t:"Open a business bank account or dedicated mobile money till", d:"Keep business money separate from personal money from day one."},
  {t:"Register for the right tax regime", d:"Turnover Tax (3% of gross sales) for most small businesses, or VAT/PAYE if you cross the relevant thresholds or hire staff."},
  {t:"Register with NSSF and SHA once you hire your first employee", d:"Employer registration is free; monthly contributions follow statutory rates."},
];
function renderChecklist(){
  const out = document.getElementById("checklistOut");
  if(!state.bizType){
    out.innerHTML = `<div class="empty"><b>Run the calculator first</b>Your tailored checklist (food handling certs, NEMA, KEBS, etc.) will appear here once you've picked a business type.</div>` + renderChecklistGroup("General for every business", COMMON_CHECKLIST, "general");
    return;
  }
  const biz = FEES.biz[state.bizType];
  out.innerHTML =
    renderChecklistGroup(`General for every business`, COMMON_CHECKLIST, "general") +
    renderChecklistGroup(`Specific to your ${biz.name.toLowerCase()}`, biz.checklist.map(t=>({t})), "specific");
}
function renderChecklistGroup(title, list, prefix){
  return `<div class="check-group"><h3>${title}</h3>${
    list.map((it,i)=>{
      const id = prefix+"_"+i;
      const checked = !!CHECK_STATE[id];
      return `<div class="check-item ${checked?'done':''}" data-id="${id}">
        <input type="checkbox" id="chk_${id}" ${checked?"checked":""}>
        <div><label for="chk_${id}">${it.t}</label>${it.d?`<div class="d">${it.d}</div>`:""}</div>
      </div>`;
    }).join("")
  }</div>`;
}
document.getElementById("checklistOut").addEventListener("change", e=>{
  if(e.target.type!=="checkbox") return;
  const row = e.target.closest(".check-item");
  const id = row.dataset.id;
  CHECK_STATE[id] = e.target.checked;
  row.classList.toggle("done", e.target.checked);
  saveCheck();
});

/* =========================================================================
   GOVERNMENT COSTS VIEW
   ========================================================================= */
function renderGovTable(){
  const t = document.getElementById("govTable");
  let rows = FEES.common.map(it=>{
    const range = it.small===it.medium && it.medium===it.large ? fmt(it.small) : `${fmt(it.small)} – ${fmt(it.large)}`;
    return `<tr><td>${it.label}</td><td>${range}</td><td><span class="stamp ${it.kind==='official'?'o':'e'}">${it.kind==='official'?'Official':'Estimate'}</span></td><td>${it.source}</td></tr>`;
  }).join("");
  if(state.bizType){
    const biz = FEES.biz[state.bizType];
    (biz.licenses||[]).forEach(it=>{
      const range = it.small===it.medium && it.medium===it.large ? fmt(it.small) : `${fmt(it.small)} – ${fmt(it.large)}`;
      rows += `<tr><td>${it.label} <span class="mono" style="font-size:.7rem;color:var(--ink-soft)">(${biz.name})</span></td><td>${range}</td><td><span class="stamp ${it.kind==='official'?'o':'e'}">${it.kind==='official'?'Official':'Estimate'}</span></td><td>${it.source}</td></tr>`;
    });
  }
  t.innerHTML = `<thead><tr><th>Fee / requirement</th><th>Small → Large range</th><th>Type</th><th>Source</th></tr></thead><tbody>${rows}</tbody>`;
}

/* =========================================================================
   EQUIPMENT & STOCK VIEW
   ========================================================================= */
function renderEquip(){
  const out = document.getElementById("equipOut");
  if(!state.bizType || !state.size){
    out.innerHTML = `<div class="empty"><b>No business selected yet</b>Run the calculator to see a tailored equipment & stock list here.</div>`;
    return;
  }
  const biz = FEES.biz[state.bizType];
  const size = state.size;
  const rows = biz.equipment.map(eq=>`<tr><td>${eq.label}</td><td class="mono">${fmt(eq[size])}</td></tr>`).join("");
  const stockRow = biz.stock[size]>0 ? `<tr><td>${biz.stock.label}</td><td class="mono">${fmt(biz.stock[size])}</td></tr>` : "";
  const renoRow = `<tr><td>Renovation / fit-out</td><td class="mono">${fmt(biz.renovation[size])}</td></tr>`;
  const total = biz.equipment.reduce((s,e)=>s+e[size],0) + biz.stock[size] + biz.renovation[size];
  out.innerHTML = `
    <p class="lede" style="color:var(--ink-soft)">For a <b>${size}</b> ${biz.name.toLowerCase()}:</p>
    <div class="card" style="overflow-x:auto;">
      <table class="gov"><thead><tr><th>Item</th><th>Estimated cost</th></tr></thead>
      <tbody>${renoRow}${rows}${stockRow}</tbody></table>
      <div class="ledger-total" style="margin:-1px -22px -22px;border-radius:0 0 2px 2px;">
        <span>Equipment, fit-out & initial stock total</span><span class="mono">${fmt(total)}</span>
      </div>
    </div>
    <div class="disclaimer">These are Recommended-tier market prices for new items. Buying second-hand/refurbished equipment, or negotiating supplier credit, can bring this down toward the Bare Minimum figure shown in the Calculator.</div>
  `;
}

/* =========================================================================
   PROFIT CALCULATOR
   ========================================================================= */
function prefillProfitFromState(){
  if(state.sales) document.getElementById("p_sales").value = state.sales;
  if(state.computed){
    const biz = FEES.biz[state.bizType];
    const ctier = countyTier(state.county);
    document.getElementById("p_rent").value = Math.round(biz.rent[state.size]*TIER_MULT[ctier]);
    document.getElementById("p_wagebill").value = state.employees*15000;
  }
}
document.getElementById("btnCalcProfit").addEventListener("click", ()=>{
  const sales = +document.getElementById("p_sales").value||0;
  const cogsPct = +document.getElementById("p_cogs").value||0;
  const rent = +document.getElementById("p_rent").value||0;
  const wages = +document.getElementById("p_wagebill").value||0;
  const util = +document.getElementById("p_utilities").value||0;
  const other = +document.getElementById("p_other").value||0;
  const taxPct = +document.getElementById("p_tax").value||0;

  const cogs = sales*cogsPct/100;
  const tax = sales*taxPct/100;
  const totalCosts = cogs+rent+wages+util+other+tax;
  const profit = sales-totalCosts;

  const box = document.getElementById("profitBox");
  box.className = "result-box " + (profit<0?"warn":"");
  box.innerHTML = `<div class="k">Estimated monthly net profit</div><div class="v">${fmt(profit)}</div>`;

  document.getElementById("profitBreakdown").innerHTML = `
    <div class="section-label" style="margin-bottom:10px;">Breakdown</div>
    <div class="result-line"><span>Sales</span><span class="mono">${fmt(sales)}</span></div>
    <div class="result-line"><span>− Cost of goods (${cogsPct}%)</span><span class="mono">${fmt(cogs)}</span></div>
    <div class="result-line"><span>− Rent</span><span class="mono">${fmt(rent)}</span></div>
    <div class="result-line"><span>− Staff wages</span><span class="mono">${fmt(wages)}</span></div>
    <div class="result-line"><span>− Utilities</span><span class="mono">${fmt(util)}</span></div>
    <div class="result-line"><span>− Other running costs</span><span class="mono">${fmt(other)}</span></div>
    <div class="result-line"><span>− Estimated tax (${taxPct}%)</span><span class="mono">${fmt(tax)}</span></div>
    <div class="result-line" style="border-bottom:none;font-weight:800;padding-top:10px;"><span>Net profit</span><span class="mono">${fmt(profit)}</span></div>
  `;
});

/* =========================================================================
   BREAK-EVEN CALCULATOR
   ========================================================================= */
document.getElementById("btnCalcBE").addEventListener("click", ()=>{
  const fixed = +document.getElementById("b_fixed").value||0;
  const price = +document.getElementById("b_price").value||0;
  const varCost = +document.getElementById("b_var").value||0;
  const margin = price-varCost;
  const box = document.getElementById("beBox");
  const bd = document.getElementById("beBreakdown");
  if(margin<=0){
    box.className="result-box warn";
    box.innerHTML = `<div class="k">Customers needed per month to break even</div><div class="v">Not possible</div>`;
    bd.innerHTML = `<p style="margin:0;color:var(--ink-soft)">Your price per sale (${fmt(price)}) doesn't cover your cost per sale (${fmt(varCost)}). Raise your price or reduce the cost to deliver each sale before this can break even.</p>`;
    return;
  }
  const units = Math.ceil(fixed/margin);
  const revenue = units*price;
  box.className="result-box";
  box.innerHTML = `<div class="k">Customers / sales needed per month to break even</div><div class="v">${units.toLocaleString("en-KE")}</div>`;
  bd.innerHTML = `
    <div class="section-label" style="margin-bottom:10px;">Breakdown</div>
    <div class="result-line"><span>Fixed monthly costs</span><span class="mono">${fmt(fixed)}</span></div>
    <div class="result-line"><span>Margin per sale (price − variable cost)</span><span class="mono">${fmt(margin)}</span></div>
    <div class="result-line"><span>Break-even revenue</span><span class="mono">${fmt(revenue)}</span></div>
    <div class="result-line" style="border-bottom:none;"><span>≈ per working day (26 days)</span><span class="mono">${Math.ceil(units/26)} sales</span></div>
  `;
});

/* =========================================================================
   FUNDING GAP VIEW
   ========================================================================= */
function renderGapView(){
  const out = document.getElementById("gapOut");
  if(!state.computed){
    out.innerHTML = `<div class="empty"><b>Run the calculator first</b>Your funding gap compares what you have against each budget tier — it needs your business details to compute.</div>`;
    return;
  }
  const items = state.computed.items;
  const rows = ["bare","recommended","comfortable"].map(k=>{
    const total = tierTotal(items,k);
    const gap = total-(state.capital||0);
    const label = {bare:"Bare minimum",recommended:"Recommended",comfortable:"Comfortable"}[k];
    return `<div class="result-line"><span>${label} (${fmt(total)})</span><span class="mono" style="color:${gap>0?'var(--clay)':'var(--forest)'}">${gap>0?`Gap ${fmt(gap)}`:`Covered (+${fmt(-gap)})`}</span></div>`;
  }).join("");
  const currentGap = Math.max(0, Math.round(tierTotal(items, state.selectedTier) - (state.capital||0)));
  out.innerHTML = `
    <div class="card">
      <div class="section-label">You have</div>
      <div class="tamt display" style="font-size:1.8rem;margin-bottom:16px;">${fmt(state.capital||0)}</div>
      ${rows}
    </div>

    <div class="gap-tool-grid">
      <div class="card">
        <div class="section-label">How long to save the gap</div>
        <div class="field">
          <label for="g_gapAmt">Gap to close (KSh)</label>
          <input type="number" id="g_gapAmt" min="0" value="${currentGap}">
        </div>
        <div class="field">
          <label for="g_monthlySave">How much can you save per month?</label>
          <input type="number" id="g_monthlySave" min="0" placeholder="e.g. 15000">
        </div>
        <button class="btn primary sm" id="btnCalcSavings">Calculate timeline</button>
        <div class="result-box" id="savingsBox" style="margin-top:14px;"><div class="k">Time to close the gap</div><div class="v">—</div></div>
      </div>

      <div class="card">
        <div class="section-label">Loan repayment estimate</div>
        <div class="field">
          <label for="g_loanAmt">Amount to borrow (KSh)</label>
          <input type="number" id="g_loanAmt" min="0" value="${currentGap}">
        </div>
        <div class="row2">
          <div class="field">
            <label for="g_loanRate">Interest rate (% per year)</label>
            <input type="number" id="g_loanRate" min="0" value="16">
          </div>
          <div class="field">
            <label for="g_loanTerm">Repayment term (months)</label>
            <input type="number" id="g_loanTerm" min="1" value="12">
          </div>
        </div>
        <button class="btn primary sm" id="btnCalcLoan">Calculate repayment</button>
        <div class="result-box" id="loanBox" style="margin-top:14px;"><div class="k">Estimated monthly repayment</div><div class="v">—</div></div>
        <div id="loanBreakdown" style="margin-top:10px;font-size:.85rem;color:var(--ink-soft);"></div>
      </div>
    </div>
    <p class="fhint" style="margin-top:8px;">SACCO and bank asset/business loan rates in Kenya commonly range roughly 12–18% per year — adjust to match a quote you've actually received.</p>

    <div class="card" style="margin-top:16px;">
      <div class="section-label" style="margin-bottom:12px;">Ways to close a gap</div>
      <ul style="margin:0;padding-left:20px;line-height:1.9;color:var(--ink-soft);font-size:.92rem;">
        <li>Start at the <b>Bare minimum</b> tier and reinvest early profit toward Recommended-tier equipment</li>
        <li>SACCO or table-banking/chama loans are commonly used for small business capital in Kenya</li>
        <li>Youth/Women/Uwezo Fund and County enterprise funds — eligibility depends on your county and demographic</li>
        <li>Supplier credit — some equipment and stock suppliers allow staged payment</li>
        <li>Bank or digital lender asset-financing for specific equipment, rather than borrowing the full amount as cash</li>
      </ul>
    </div>
  `;

  document.getElementById("btnCalcSavings").addEventListener("click", ()=>{
    const gap = +document.getElementById("g_gapAmt").value||0;
    const monthly = +document.getElementById("g_monthlySave").value||0;
    const box = document.getElementById("savingsBox");
    if(monthly<=0){ box.innerHTML = `<div class="k">Time to close the gap</div><div class="v">Enter a monthly amount</div>`; return; }
    const months = Math.ceil(gap/monthly);
    const target = new Date(); target.setMonth(target.getMonth()+months);
    const targetStr = target.toLocaleDateString("en-KE", {year:"numeric", month:"long"});
    box.innerHTML = `<div class="k">Time to close the gap</div><div class="v">${months} month${months===1?"":"s"}</div>`;
    box.insertAdjacentHTML("beforeend", `<div style="font-size:.8rem;opacity:.85;margin-top:6px;">≈ ${targetStr}, saving ${fmt(monthly)}/month</div>`);
  });

  document.getElementById("btnCalcLoan").addEventListener("click", ()=>{
    const P = +document.getElementById("g_loanAmt").value||0;
    const annualRate = +document.getElementById("g_loanRate").value||0;
    const n = +document.getElementById("g_loanTerm").value||1;
    const r = annualRate/100/12;
    const box = document.getElementById("loanBox");
    const bd = document.getElementById("loanBreakdown");
    if(P<=0 || n<=0){ box.innerHTML = `<div class="k">Estimated monthly repayment</div><div class="v">Enter an amount &amp; term</div>`; bd.innerHTML=""; return; }
    const payment = r===0 ? P/n : P*r*Math.pow(1+r,n)/(Math.pow(1+r,n)-1);
    const totalRepaid = payment*n;
    const totalInterest = totalRepaid-P;
    box.innerHTML = `<div class="k">Estimated monthly repayment</div><div class="v">${fmt(payment)}</div>`;
    bd.innerHTML = `
      <div class="result-line"><span>Total repaid over ${n} months</span><span class="mono">${fmt(totalRepaid)}</span></div>
      <div class="result-line" style="border-bottom:none;"><span>Total interest</span><span class="mono">${fmt(totalInterest)}</span></div>
    `;
  });
}

/* =========================================================================
   COUNTY VIEW
   ========================================================================= */
function renderCountyList(){
  const out = document.getElementById("countyListOut");
  const byTier = {1:[],2:[],3:[]};
  COUNTIES.forEach(c=>byTier[c[1]].push(c[0]));
  out.innerHTML = [1,2,3].map(t=>`
    <div style="margin-bottom:14px;">
      <div style="font-weight:800;margin-bottom:6px;display:flex;align-items:center;gap:6px;"><i class="tier-dot t${t}" style="width:9px;height:9px;border-radius:50%;display:inline-block;"></i>${TIER_NAME[t]}</div>
      <div>${byTier[t].map(n=>`<span class="county-badge">${n}</span>`).join("")}</div>
    </div>
  `).join("");
}

/* =========================================================================
   ADMIN VIEW
   ========================================================================= */
let adminMode = "common";
document.getElementById("admin-common").addEventListener("click", ()=>{ adminMode="common"; renderAdmin(); });
document.getElementById("admin-biz").addEventListener("click", ()=>{ adminMode="biz"; renderAdmin(); });

function renderAdmin(){
  document.getElementById("admin-common").classList.toggle("on", adminMode==="common");
  document.getElementById("admin-biz").classList.toggle("on", adminMode==="biz");
  document.getElementById("adminCommonPanel").style.display = adminMode==="common"?"block":"none";
  document.getElementById("adminBizPanel").style.display = adminMode==="biz"?"block":"none";
  if(adminMode==="common") renderAdminCommon(); else renderAdminBiz();
}
function renderAdminCommon(){
  const p = document.getElementById("adminCommonPanel");
  p.innerHTML = `<div class="editrow head"><span>Fee / requirement</span><span>Small (KSh)</span><span>Medium (KSh)</span><span>Large (KSh)</span></div>` +
    FEES.common.map((it,i)=>`
      <div class="editrow">
        <span>${it.label} <span class="stamp ${it.kind==='official'?'o':'e'}" style="margin-left:6px;">${it.kind}</span></span>
        <input type="number" data-i="${i}" data-f="small" value="${it.small}">
        <input type="number" data-i="${i}" data-f="medium" value="${it.medium}">
        <input type="number" data-i="${i}" data-f="large" value="${it.large}">
      </div>
    `).join("") +
    `<div style="margin-top:16px;"><button class="btn primary sm" id="btnSaveCommon">Save changes</button></div>`;
  p.querySelector("#btnSaveCommon").addEventListener("click", ()=>{
    p.querySelectorAll("input").forEach(inp=>{
      FEES.common[+inp.dataset.i][inp.dataset.f] = +inp.value||0;
    });
    saveFees(FEES);
    toast("National fee updates saved"); refreshFootFeeStatus();
    if(state.computed) computeAndRender();
  });
}
function renderAdminBiz(){
  const p = document.getElementById("adminBizPanel");
  const sel = state.bizType || BIZ_ORDER[0];
  let html = `<div class="field" style="max-width:320px;"><label>Business type to edit</label>
    <select id="adminBizSel">${BIZ_ORDER.map(k=>`<option value="${k}" ${k===sel?"selected":""}>${FEES.biz[k].name}</option>`).join("")}</select></div>`;
  const biz = FEES.biz[sel];
  html += `<div class="section-label">Rent (monthly, before county multiplier)</div>
    <div class="editrow head"><span>Item</span><span>Small</span><span>Medium</span><span>Large</span></div>
    <div class="editrow"><span>Monthly rent</span>
      <input type="number" id="rent_small" value="${biz.rent.small}">
      <input type="number" id="rent_medium" value="${biz.rent.medium}">
      <input type="number" id="rent_large" value="${biz.rent.large}"></div>
    <div class="editrow"><span>Renovation / fit-out</span>
      <input type="number" id="reno_small" value="${biz.renovation.small}">
      <input type="number" id="reno_medium" value="${biz.renovation.medium}">
      <input type="number" id="reno_large" value="${biz.renovation.large}"></div>`;
  html += `<div class="section-label" style="margin-top:16px;">Equipment</div><div class="editrow head"><span>Item</span><span>Small</span><span>Medium</span><span>Large</span></div>`;
  html += biz.equipment.map((eq,i)=>`<div class="editrow"><span>${eq.label}</span>
      <input type="number" data-eq="${i}" data-f="small" value="${eq.small}">
      <input type="number" data-eq="${i}" data-f="medium" value="${eq.medium}">
      <input type="number" data-eq="${i}" data-f="large" value="${eq.large}"></div>`).join("");
  html += `<div class="section-label" style="margin-top:16px;">Stock, branding & marketing</div><div class="editrow head"><span>Item</span><span>Small</span><span>Medium</span><span>Large</span></div>
    <div class="editrow"><span>${biz.stock.label}</span>
      <input type="number" id="stock_small" value="${biz.stock.small}">
      <input type="number" id="stock_medium" value="${biz.stock.medium}">
      <input type="number" id="stock_large" value="${biz.stock.large}"></div>
    <div class="editrow"><span>Branding</span>
      <input type="number" id="brand_small" value="${biz.branding.small}">
      <input type="number" id="brand_medium" value="${biz.branding.medium}">
      <input type="number" id="brand_large" value="${biz.branding.large}"></div>
    <div class="editrow"><span>Marketing</span>
      <input type="number" id="mkt_small" value="${biz.marketing.small}">
      <input type="number" id="mkt_medium" value="${biz.marketing.medium}">
      <input type="number" id="mkt_large" value="${biz.marketing.large}"></div>`;
  if((biz.licenses||[]).length){
    html += `<div class="section-label" style="margin-top:16px;">Business-specific licences</div><div class="editrow head"><span>Item</span><span>Small</span><span>Medium</span><span>Large</span></div>`;
    html += biz.licenses.map((li,i)=>`<div class="editrow"><span>${li.label}</span>
      <input type="number" data-lic="${i}" data-f="small" value="${li.small}">
      <input type="number" data-lic="${i}" data-f="medium" value="${li.medium}">
      <input type="number" data-lic="${i}" data-f="large" value="${li.large}"></div>`).join("");
  }
  html += `<div style="margin-top:16px;"><button class="btn primary sm" id="btnSaveBiz">Save changes</button></div>`;
  p.innerHTML = html;

  p.querySelector("#adminBizSel").addEventListener("change", e=>{ state.bizType = e.target.value; renderAdminBiz(); });
  p.querySelector("#btnSaveBiz").addEventListener("click", ()=>{
    const b = FEES.biz[sel];
    ["small","medium","large"].forEach(s=>{
      b.rent[s] = +document.getElementById("rent_"+s).value||0;
      b.renovation[s] = +document.getElementById("reno_"+s).value||0;
      b.stock[s] = +document.getElementById("stock_"+s).value||0;
      b.branding[s] = +document.getElementById("brand_"+s).value||0;
      b.marketing[s] = +document.getElementById("mkt_"+s).value||0;
    });
    p.querySelectorAll("input[data-eq]").forEach(inp=>{ b.equipment[+inp.dataset.eq][inp.dataset.f] = +inp.value||0; });
    p.querySelectorAll("input[data-lic]").forEach(inp=>{ b.licenses[+inp.dataset.lic][inp.dataset.f] = +inp.value||0; });
    saveFees(FEES);
    toast("Business item updates saved"); refreshFootFeeStatus();
    if(state.computed) computeAndRender();
  });
}

document.getElementById("btnExport").addEventListener("click", ()=>{
  const blob = new Blob([JSON.stringify(FEES,null,2)], {type:"application/json"});
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href=url; a.download="biasharastart-fees-backup.json"; a.click();
  URL.revokeObjectURL(url);
  toast("Exported JSON");
});
document.getElementById("btnImport").addEventListener("click", ()=>{
  const ta = document.getElementById("importArea");
  const btn = document.getElementById("btnLoadImport");
  const show = ta.style.display==="none";
  ta.style.display = show?"block":"none";
  btn.style.display = show?"inline-flex":"none";
});
document.getElementById("btnLoadImport").addEventListener("click", ()=>{
  try{
    const data = JSON.parse(document.getElementById("importArea").value);
    if(!data.common || !data.biz) throw new Error("bad shape");
    FEES = data; saveFees(FEES);
    toast("Import loaded"); renderAdmin(); refreshFootFeeStatus();
    if(state.computed) computeAndRender();
  }catch(e){ toast("Couldn't read that JSON"); }
});
document.getElementById("btnResetDefaults").addEventListener("click", ()=>{
  if(!confirm("Reset ALL fees and prices to the built-in defaults? This can't be undone.")) return;
  FEES = {common: JSON.parse(JSON.stringify(DEFAULT_COMMON)), biz: JSON.parse(JSON.stringify(BIZ))};
  saveFees(FEES);
  toast("Reset to defaults"); refreshFootFeeStatus();
  renderAdmin();
  if(state.computed) computeAndRender();
});

/* =========================================================================
   FOOTER: quick links + back to top + fee-data status
   ========================================================================= */
document.querySelectorAll("[data-goto]").forEach(btn=>{
  btn.addEventListener("click", ()=> goToView(btn.dataset.goto));
});
document.getElementById("backTop").addEventListener("click", ()=>{
  window.scrollTo({top:0, behavior:"smooth"});
});
function refreshFootFeeStatus(){
  const el = document.getElementById("footFeeVersion");
  if(!el) return;
  el.textContent = localStorage.getItem(LS_KEY) ? "Edited by admin" : "Built-in defaults";
  el.title = localStorage.getItem(LS_KEY) ? "Loaded from this browser's saved edits" : "";
}
refreshFootFeeStatus();

/* =========================================================================
   DARK MODE
   ========================================================================= */
const LS_THEME = "biasharastart_theme";   /* "light" | "dark" | "system" */
const darkMQ = window.matchMedia ? matchMedia("(prefers-color-scheme: dark)") : null;
function getThemePref(){
  try{ return localStorage.getItem(LS_THEME) || "system"; }catch(e){ return "system"; }
}
function applyTheme(pref){
  const isDark = pref === "dark" || (pref === "system" && darkMQ && darkMQ.matches);
  document.documentElement.setAttribute("data-theme", isDark ? "dark" : "light");
  document.getElementById("themeLabel").textContent = isDark ? "🌙 Dark mode" : "☀️ Light mode";
  document.getElementById("themeSwitch").setAttribute("aria-checked", String(isDark));
  /* keep the Appearance picker cards in step */
  document.querySelectorAll("[data-acx-theme-choice]").forEach(c=>{
    const on = c.getAttribute("data-acx-theme-choice") === pref;
    c.classList.toggle("acx-theme-active", on);
    const ck = c.querySelector(".acx-theme-check"); if(ck) ck.style.display = on ? "block" : "none";
  });
}
function setThemePref(pref){
  try{ localStorage.setItem(LS_THEME, pref); }catch(e){}
  applyTheme(pref);
}
/* used by acacia-appearance.js (same API as Inventory's AcaciaTheme) */
window.AcaciaTheme = { get: getThemePref, set: function(p){ applyTheme(p || getThemePref()); } };
applyTheme(getThemePref());
if(darkMQ && darkMQ.addEventListener) darkMQ.addEventListener("change", ()=>{ if(getThemePref()==="system") applyTheme("system"); });
document.addEventListener("click", e=>{
  const c = e.target.closest ? e.target.closest("[data-acx-theme-choice]") : null;
  if(c) setThemePref(c.getAttribute("data-acx-theme-choice"));
});
document.getElementById("themeSwitch").addEventListener("click", ()=>{
  const isDark = document.documentElement.getAttribute("data-theme") === "dark";
  setThemePref(isDark ? "light" : "dark");
});

/* =========================================================================
   INIT
   ========================================================================= */
buildBizGrid();
buildCountySelect();
renderProgress();
showStep(1);
syncStep4();


/* =========================================================================
   EXTRAS: keyboard, remembered choices, collapsible sidebar, admin PIN
   ========================================================================= */
(function(){
  /* Enter = Continue (not while typing in a multi-line box or on a button/select) */
  document.addEventListener("keydown", e=>{
    if(e.key!=="Enter" || e.shiftKey) return;
    const t = e.target, tag = (t.tagName||"").toLowerCase();
    if(tag==="textarea" || tag==="select" || tag==="a") return;
    if(tag==="button" && !t.classList.contains("choice")) return;
    if(!document.getElementById("view-calc").classList.contains("active")) return;
        const n = document.getElementById("btnNext");
    if(n && !n.disabled && n.offsetParent){ e.preventDefault(); n.click(); }
  });

  /* remember last county and size on this device */
  const LK="biasharastart_last";
  const getLast=()=>{ try{return JSON.parse(localStorage.getItem(LK)||"{}")||{};}catch(e){return {};} };
  const setLast=o=>{ try{localStorage.setItem(LK,JSON.stringify(Object.assign(getLast(),o)));}catch(e){} };
  const cs=document.getElementById("countySel"), last=getLast();
  if(last.county && [...cs.options].some(o=>o.value===last.county)){
    cs.value=last.county; cs.dispatchEvent(new Event("change"));
  }
  cs.addEventListener("change",()=>{ if(cs.value) setLast({county:cs.value}); });
  document.getElementById("sizeGrid").addEventListener("click",e=>{
    const c=e.target.closest("[data-size]"); if(c) setLast({size:c.dataset.size});
  });
  if(last.size){ state.size=last.size; }

  /* collapsible sidebar */
  const shell=document.querySelector(".app-shell"), SK="biasharastart_sb_hidden";
  const setHidden=h=>{ shell.classList.toggle("sb-hidden",h); try{localStorage.setItem(SK,h?"1":"");}catch(e){} };
  try{ if(localStorage.getItem(SK)) shell.classList.add("sb-hidden"); }catch(e){}
  document.getElementById("sbHide").addEventListener("click",()=>setHidden(true));
  document.getElementById("sbShow").addEventListener("click",()=>setHidden(false));

  /* admin PIN (device-level lock: it stops casual edits, it is not server security) */
  const PK="biasharastart_admin_pin";
  async function hash(p){
    try{ const b=await crypto.subtle.digest("SHA-256",new TextEncoder().encode("bs:"+p));
      return [...new Uint8Array(b)].map(x=>x.toString(16).padStart(2,"0")).join(""); }
    catch(e){ return btoa(unescape(encodeURIComponent("bs:"+p))); }
  }
  async function gate(){
    if(sessionStorage.getItem("biasharastart_admin_ok")) return true;
    let saved=null; try{saved=localStorage.getItem(PK);}catch(e){}
    if(!saved){
      const p=prompt("Set an admin PIN (4+ characters) to protect Update Fees:");
      if(!p || p.length<4){ toast("Admin stays locked: a PIN of 4+ characters is needed"); return false; }
      try{localStorage.setItem(PK,await hash(p));}catch(e){}
    } else {
      const p=prompt("Enter admin PIN:");
      if(!p || await hash(p)!==saved){ toast("Wrong PIN"); return false; }
    }
    sessionStorage.setItem("biasharastart_admin_ok","1"); return true;
  }
  let passing=false;
  document.getElementById("tabNav").addEventListener("click", async e=>{
    const b=e.target.closest("button[data-view]");
    if(!b || b.dataset.view!=="admin" || passing) return;
    e.stopPropagation();
    if(await gate()){ passing=true; b.click(); passing=false; }
  }, true);
})();

if("serviceWorker" in navigator && location.protocol!=="file:"){
  window.addEventListener("load",()=>navigator.serviceWorker.register("sw.js").catch(()=>{}));
}

/* Install app button */
(function(){
  const btn=document.getElementById("btnInstall"); if(!btn) return;
  const standalone = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone;
  if(standalone) return;
  let dp=null;
  window.addEventListener("beforeinstallprompt",e=>{ e.preventDefault(); dp=e; btn.style.display=""; });
  window.addEventListener("appinstalled",()=>{ btn.style.display="none"; toast("App installed"); });
  if(/iphone|ipad|ipod/i.test(navigator.userAgent)) btn.style.display="";
  btn.addEventListener("click",async()=>{
    if(dp){ dp.prompt(); await dp.userChoice; dp=null; btn.style.display="none"; }
    else alert("On iPhone: tap the Share button in Safari, then 'Add to Home Screen'.");
  });
})();
