/* Published HY-8 comparisons. Every reference number is copied from FHWA HDS-5, 3rd ed.
   (FHWA-HIF-12-026, 2012), Design Guideline 1, which prints the HY-8 result next to the
   nomograph solution. This file does not launch HY-8 and does not invent a reference value.
   https://www.fhwa.dot.gov/engineering/hydraulics/pubs/12026/hif12026.pdf */
(function(root){
const SRC='FHWA HDS-5, 3rd ed., FHWA-HIF-12-026 (2012), https://www.fhwa.dot.gov/engineering/hydraulics/pubs/12026/hif12026.pdf';
// Pass when the absolute difference is within 0.10 ft (or cfs, or ft/s) or within 5%.
function close(got, pub, absTol, pctTol){
  if(!isFinite(pub)) return true;
  const d=Math.abs(got-pub);
  return d<=absTol || d/Math.max(Math.abs(pub),1e-6)<=pctTol;
}
function tw7(Q){
  const r=[[400,2.6],[600,3.1],[800,3.8],[1000,4.1]];
  if(Q<=r[0][0]) return r[0][1];
  for(let i=1;i<r.length;i++) if(Q<=r[i][0]){const a=r[i-1],b=r[i]; return a[1]+(b[1]-a[1])*(Q-a[0])/(b[0]-a[0]);}
  return r[r.length-1][1];
}
function cases(){
  return [
    {id:'rcp54', name:'54 in concrete pipe, groove end with headwall', shape:'circular', inlet:'c_gr_hw',
      D:4.5, n:0.012, Q:200, L:200, invIn:100, invOut:98, tw:3.5,
      pub:{EL:107.9, HW:7.9, Vout:14.9, control:'Inlet'},
      cite:'HDS-5 DG 1.3.2, printed page DG1.4',
      source:SRC+' — Design Guideline 1, DG 1.3.2 HY-8 Solution (printed page DG1.4). Inlet is the groove-end pipe; Chart 1 scale 2 (groove end with headwall) is the chart that reproduces the printed HY-8 headwater.'},
    {id:'cmp72', name:'72 in CMP, 45° bevel', shape:'circular', inlet:'c_bv45',
      D:6, n:0.024, Q:200, L:200, invIn:100, invOut:98, tw:3.5,
      pub:{EL:105.8, HW:5.8, control:'Inlet'},
      cite:'HDS-5 DG 1.3 steps 2–5, printed pages DG1.2–DG1.3',
      source:SRC+' — Design Guideline 1, DG 1.3 steps 2–5 (printed pages DG1.2–DG1.3). Nomograph Elhi 105.8 ft, Elho 105.5 ft, inlet control. DG 1.3.2 says the hand solution is duplicated in HY-8. Manning n 0.024 is the HDS-5 value for 2⅔×½ in corrugations named in the example.'},
    {id:'cmp60', name:'60 in CMP, 45° bevel in headwall, outlet control', shape:'circular', inlet:'c_bv45',
      D:5, n:0.024, Q:200, L:200, invIn:100, invOut:98, tw:3.5,
      pub:{EL:108.9, HW:8.9, control:'Outlet'},
      // The printed Elho is a nomograph reading. The form's own Eq. (7) gives H 5.94 ft where it
      // prints 6.3 ft, and ho computes to 4.52 ft where it prints 4.6 ft: 0.44 ft in all.
      hwTolFt:0.50,
      tolNote:'Headwater tolerance is 0.50 ft for this row because the printed value is a nomograph reading: the Culvert Design Form\'s own Eq. (7) with ke 0.2 and n 0.024 gives H = 5.94 ft where the form prints 6.3 ft, and ho computes to 4.52 ft where it prints 4.6 ft, so the computed headwater sits about 0.44 ft below the printed one. test.js checks H against Eq. (7) to 0.02 ft.',
      cite:'HDS-5 DG 1.3 step 6 and Culvert Design Form, printed pages DG1.3–DG1.4',
      source:SRC+' — Design Guideline 1, DG 1.3 step 6 and the Culvert Design Form (printed pages DG1.3–DG1.4): 60 in CMP, 45° bevel in headwall, ke 0.2, Elho = 108.9 ft, above the allowable headwater, so outlet control governs. This is the hand (nomograph) solution; HDS-5 prints no HY-8 run for this pipe.'},
    {id:'box5', name:'5×5 ft concrete box, square-edge headwall', shape:'box', inlet:'b_90',
      B:5, D:5, n:0.012, Q:300, L:250, invIn:100, invOut:95, tw:4.0,
      pub:{EL:109.65, HW:9.65, Vout:19.61, control:'Inlet'},
      cite:'HDS-5 DG 1.4.2, printed pages DG1.9–DG1.10',
      source:SRC+' — Design Guideline 1, DG 1.4.2 HY-8 Solution (printed pages DG1.9–DG1.10): inlet control, HWi 9.65 ft, Elhi 109.65 ft, outlet velocity 19.61 ft/s, square edges.'},
    {id:'box6', name:'6×5 ft concrete box, square-edge headwall', shape:'box', inlet:'b_90',
      B:6, D:5, n:0.012, Q:300, L:250, invIn:100, invOut:95, tw:4.0,
      pub:{EL:107.9, HW:7.9, control:'Inlet'},
      cite:'HDS-5 DG 1.4 steps 3–5, printed page DG1.8',
      source:SRC+' — Design Guideline 1, DG 1.4 steps 3–5 (printed page DG1.8): Elhi 107.9 ft, Elho 103.2 ft, inlet control. Outlet velocity is not printed for this trial.'},
    {id:'box7', name:'7×7 ft concrete box with roadway overtopping', shape:'box', inlet:'b_90', kind:'overtop',
      B:7, D:7, n:0.012, L:200, invIn:100, invOut:90,
      pub:{EL:116.49, HW:16.49, control:'Inlet', Qc:816.23, Qr:183.52, Qover:798.5, Qtotal:1000},
      cite:'HDS-5 DG 1.5.2, printed page DG1.14',
      source:SRC+' — Design Guideline 1, DG 1.5.2 HY-8 Solution (printed page DG1.14). At a combined 1,000 cfs, HY-8 puts 816.23 cfs in the culvert and 183.52 cfs over the gravel roadway; inlet control, HWi 16.49 ft, Elhi 116.49 ft. Overtopping begins at 798.5 cfs. Tailwater is the printed rating (2.6, 3.1, 3.8, 4.1 ft at 400, 600, 800, 1,000 cfs).'}
  ];
}
function analyzeOne(C, c){
  const inlet=C.INLETS[c.shape==='box'?'box':'circular'].find(i=>i.id===c.inlet);
  const base={units:'US', shape:c.shape, span:c.B||c.D, rise:c.D, barrels:1, length:c.L, invIn:c.invIn, invOut:c.invOut, n:c.n, inlet, twMode:'const'};
  if(c.kind==='overtop'){
    const spec=q=>Object.assign({}, base, {Q:q, twElev:c.invOut+tw7(1000)});
    const road={segs:[[0,116],[200,116]], Lr:200, surface:'gravel', twElev:c.invOut+4.1, US:true};
    const bal=C.balance(c.pub.Qtotal, q=>C.analyze(spec(q)).EL, road);
    const r=C.analyze(spec(bal.Qc));
    let lo=700, hi=900;
    for(let i=0;i<40;i++){const m=(lo+hi)/2; const EL=C.analyze(Object.assign({}, base, {Q:m, twElev:c.invOut+tw7(m)})).EL; if(EL>116) hi=m; else lo=m;}
    return {r, EL:bal.EL, HW:bal.EL-c.invIn, control:r.control, Vout:r.Vout, Qc:bal.Qc, Qr:bal.Qr, Qover:lo};
  }
  const r=C.analyze(Object.assign({}, base, {Q:c.Q, twElev:c.invOut+c.tw}));
  return {r, EL:r.EL, HW:r.HW, control:r.control, Vout:r.Vout};
}
function compareAll(C){
  return cases().map(c=>{
    const g=analyzeOne(C, c), p=c.pub;
    const metrics=[];
    function add(label, got, pub, unit){
      if(pub==null||!isFinite(pub)) return;
      const absTol=label==='Headwater depth'&&c.hwTolFt!=null?c.hwTolFt:0.10;
      const d=got-pub, ok=close(got, pub, absTol, 0.05);
      metrics.push({label, got, pub, diff:d, pct:d/Math.max(Math.abs(pub),1e-6)*100, unit, ok});
    }
    add('Headwater depth', g.HW, p.HW, 'ft');
    add('Outlet velocity', g.Vout, p.Vout, 'ft/s');
    add('Culvert discharge', g.Qc, p.Qc, 'cfs');
    add('Roadway discharge', g.Qr, p.Qr, 'cfs');
    add('Overtopping onset', g.Qover, p.Qover, 'cfs');
    const controlOk=!p.control||g.control===p.control;
    const pass=metrics.every(m=>m.ok)&&controlOk;
    const note=[p.control&&g.control!==p.control?('Computed control is '+g.control+'; the published control is '+p.control+'.'):'', c.tolNote||''].filter(Boolean).join(' ');
    return {id:c.id, name:c.name, cite:c.cite, source:c.source, pub:p, got:{EL:g.EL, HW:g.HW, Vout:g.Vout, control:g.control, Qc:g.Qc, Qr:g.Qr, Qover:g.Qover}, metrics, controlOk, note, pass};
  });
}
const api={cases, compareAll, close, SRC};
if(typeof module!=='undefined'&&module.exports) module.exports=api;
root.HY8Val=api;
})(typeof window!=='undefined'?window:global);
