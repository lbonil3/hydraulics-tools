/* Design-file, storm-frequency, and passage panels. Loaded after the form exists. */
(function(){
const C=window.Culvert, S=window.Studio, Storms=window.Storms, HY=window.HY8File;
if(!C||!S||!Storms||!HY) return;
function card(id, html){
  if(document.getElementById(id)) return document.getElementById(id);
  const el=document.createElement('div'); el.className='card studio'; el.id=id; el.innerHTML=html;
  const slot=document.getElementById('tools')||document.getElementById('summary');
  slot.before(el); return el;
}
function num(id){const e=document.getElementById(id); return e?parseFloat(e.value):NaN;}
function money(n){return isFinite(n)?'$'+Math.round(n).toLocaleString('en-US'):'—';}

card('hy8card', `<h3>HY-8 project file</h3>
<p class="muted">Read or write an HY-8 7.6 project file.</p>
<details class="method"><summary>Method notes</summary><p>Crossings, culverts, shape, material, inverts, discharge range, and tailwater. Only a circular concrete inlet-edge code 6 maps to a chart here. Other codes stay as a note unless this page saved the file.</p></details>
<div class="studiorow"><button type="button" id="hy8in">Import .hy8</button><button type="button" id="hy8out">Export .hy8</button><input id="hy8file" type="file" accept=".hy8,.txt,text/plain" hidden></div>
<div id="hy8pick"></div><p class="muted" id="hy8note"></p>`);

card('stormcard', `<h3>Storms</h3>
<p class="muted">Six return periods against the allowable headwater.</p>
<details class="method"><summary>Method notes</summary><p>Rational handoff uses TxDOT Eq. 4-21 and the county IDF table. Pick the design return period from HDM Table 4-2. The 100-year row is the check flood. The storm-sewer button sums one inflow per inlet.</p></details>
<div class="studiorow"><label>Design return period <select id="designRp"><option>2</option><option>5</option><option>10</option><option>25</option><option selected>50</option><option>100</option></select></label>
<button type="button" id="stormRational">Rational handoff</button><button type="button" id="stormNet">Storm-sewer sum</button><button type="button" id="stormJson">Import JSON</button><input id="stormfile" type="file" accept="application/json,.json" hidden></div>
<div id="stormbody"></div>`);

card('aopcard', `<h3>Fish passage</h3>
<p class="muted">Span, embedment, and the HEC-26 screen.</p>
<details class="method"><summary>Method notes</summary><p>USFS Stream Simulation and HEC-26 Chapter 6. Defaults are span at least bankfull width and embedment at least 30% of the rise. Not a species design. The width ratio uses one barrel.</p></details>
<div class="costrow">
<label>Bankfull width (ft) <input id="aopBank" type="number" step="0.1" value="6"></label>
<label>Embedment (ft) <input id="aopEmbed" type="number" step="0.05" value="1.5"></label>
<label>Min span / bankfull <input id="aopRatio" type="number" step="0.05" value="1"></label>
<label>Min embedment / rise <input id="aopFrac" type="number" step="0.05" value="0.30"></label>
</div>
<button type="button" id="aopbtn">Check passage</button>
<div id="aopbody"></div>`);

card('sealcard', `<h3>Report seal</h3>
<p class="muted">Name and license printed on the PDF.</p>
<div class="costrow">
<label>Project <input id="sealProject" type="text" value=""></label>
<label>Engineer <input id="sealName" type="text" value=""></label>
<label>Firm <input id="sealFirm" type="text" value=""></label>
<label>License no. <input id="sealLic" type="text" value=""></label>
</div>`);

function sealSave(){const o={project:sealProject.value,name:sealName.value,firm:sealFirm.value,lic:sealLic.value}; try{localStorage.setItem('culvert.seal',JSON.stringify(o));}catch(e){} window.SEAL=o; if(window.refreshPrintSheet)refreshPrintSheet();}
try{const s=JSON.parse(localStorage.getItem('culvert.seal')||'null'); if(s){sealProject.value=s.project||''; sealName.value=s.name||''; sealFirm.value=s.firm||''; sealLic.value=s.lic||'';}}catch(e){}
document.getElementById('sealcard').addEventListener('input', sealSave); sealSave();

function loadCrossing(project, index){
  const c=project.crossings[index]; if(!c||!c.culverts.length) return;
  const v=c.culverts[0];
  const shape=v.shape||'circular';
  const set=(id,val)=>{const e=document.getElementById(id); if(e&&val!=null&&val!==''){e.value=val; e.dispatchEvent(new Event('input',{bubbles:true}));}};
  set('shape', shape);
  set('n', v.n);
  if(v.material) set('material', v.material);
  set('span', shape==='box'?v.span:v.rise);
  set('rise', v.rise);
  set('barrels', v.barrels||1);
  if(isFinite(v.length)) set('length', +v.length.toFixed(2));
  if(isFinite(v.invIn)) set('invIn', v.invIn);
  if(isFinite(v.invOut)) set('invOut', v.invOut);
  if(v.inletId) set('inlet', v.inletId);
  if(c.qDesign>0) set('Q', c.qDesign);
  if(c.qMin>=0) set('Qmin', c.qMin);
  if(c.qMax>0) set('Qmax', c.qMax);
  const tw=c.tailwater||{};
  if(tw.mode==='const'&&isFinite(tw.elev)){set('twMode','const'); set('twElev', tw.elev);}
  else if(tw.mode==='trap'&&tw.channel){set('twMode','trap'); set('chB',tw.channel.b); set('chZ1',tw.channel.z1); set('chZ2',tw.channel.z2); set('chS',tw.channel.S); set('chInv',tw.channel.inv);}
  else if(tw.mode==='rating'&&tw.curve){set('twMode','rating'); set('chRating', tw.curve.map(p=>p.flow+','+p.elev).join('\n'));}
  state.extras=(c.culverts.slice(1)||[]).filter(x=>x.shape).map(x=>({shape:x.shape,span:x.span,rise:x.rise,length:x.length,invIn:x.invIn,invOut:x.invOut,n:x.n,inlet:x.inletId||''}));
  try{localStorage.setItem('culvert.extras', JSON.stringify(state.extras));}catch(e){}
  if(window.Barrels) Barrels.draw();
  if(window.run) run();
  const unknown=c.culverts.filter(x=>!x.shape).length;
  const edge=v.edge!=null&&!v.inletId?' Inlet edge code '+v.edge+' was not mapped to a chart, so the current inlet was left as it is.':'';
  hy8note.textContent=(project.title?project.title+' · ':'')+c.name+': '+v.barrels+' × '+(v.shape||'unrecognized shape')+' '+(v.material||'')+', '+((v.rise||0).toFixed?v.rise.toFixed(2):v.rise)+' rise. '+(unknown?unknown+' culvert(s) with a shape this page does not analyze were skipped.':'')+edge;
}

let lastProject=null;
hy8in.onclick=()=>hy8file.click();
hy8file.onchange=()=>{const f=hy8file.files&&hy8file.files[0]; if(!f) return; const reader=new FileReader(); reader.onload=()=>{try{lastProject=HY.parse(String(reader.result)); if(!lastProject.crossings.length){hy8note.textContent='No crossings in that file.'; return;}
  const pick=document.getElementById('hy8pick');
  if(lastProject.crossings.length>1){pick.innerHTML='<label>Crossing <select id="hy8which">'+lastProject.crossings.map((c,i)=>`<option value="${i}">${c.name}</option>`).join('')+'</select></label>'; hy8which.onchange=()=>loadCrossing(lastProject,+hy8which.value);} else pick.innerHTML='';
  loadCrossing(lastProject,0);
}catch(err){hy8note.textContent='Could not read that file. '+err.message;}}; reader.readAsText(f);};
hy8out.onclick=()=>{
  const L=window.LAST; if(!L||!L.p){hy8note.textContent='Run a design before exporting.'; return;}
  const p=L.p, r=L.r;
  const main={name:'Culvert 1', shape:p.shape==='box'?'box':'circular', material:p.material==='cmp'?'cmp':'concrete', span:p.span, rise:p.rise, n:p.n, barrels:p.barrels||1, embed:num('aopEmbed')||0, inletId:p.inlet&&p.inlet.id, invIn:p.invIn, invOut:p.invOut, length:p.length, staIn:0, staOut:p.length};
  const extras=(state.extras||[]).map((e,i)=>({name:'Culvert '+(i+2), shape:e.shape==='box'?'box':'circular', material:'concrete', span:+e.span, rise:+e.rise, n:+e.n, barrels:1, inletId:e.inlet, invIn:+e.invIn, invOut:+e.invOut, length:+e.length, staIn:0, staOut:+e.length}));
  const tw={mode:p.twMode==='rating'?'rating':p.twMode==='trap'?'trap':'const', elev:p.twElev};
  if(p.twMode==='trap') tw.channel={b:num('chB'), z1:num('chZ1'), z2:num('chZ2'), S:num('chS'), inv:num('chInv')};
  if(p.twMode==='rating'&&document.getElementById('chRating')) tw.curve=document.getElementById('chRating').value.split(/\n/).map(l=>l.split(/[, \t]+/).map(Number)).filter(a=>a.length>=2&&a.every(isFinite)).map(a=>({flow:a[0],elev:a[1]}));
  const text=HY.write({title:(window.SEAL&&SEAL.project)||'Culvert Studio', designer:(window.SEAL&&SEAL.name)||'', units:state.units, crossings:[{name:'Crossing 1', qMin:num('Qmin'), qDesign:p.Q, qMax:num('Qmax'), tailwater:tw, culverts:[main].concat(extras)}]});
  const blob=new Blob([text],{type:'text/plain'}); const a=document.createElement('a'); a.href=URL.createObjectURL(blob); a.download='culvert-studio.hy8'; a.click();
  hy8note.textContent='Saved culvert-studio.hy8. '+(r? 'Design HW '+r.HW.toFixed(2)+'.':'');
};

function stormTable(list, note){
  const body=document.getElementById('stormbody'); if(!body) return;
  const designRp=+designRpSelect();
  const allow=num('allowHW');
  const judged=Storms.judge(list, allow, designRp);
  const u=state.units==='US'?'ft':'m';
  const role=r=>r.role==='design'?'<span class="pill">Design</span>':r.role==='check'?'<span class="pill check">Check</span>':'';
  body.innerHTML=(note?'<p class="muted">'+note+'</p>':'')+(judged.length?`<table class="size fit"><tr><th>Storm</th><th>Q</th><th></th><th>HW el (${u})</th><th></th></tr>`+judged.map(r=>`<tr><td>${r.rp?r.rp+'-yr':'Event'}</td><td>${isFinite(r.Q)?r.Q.toFixed(1):'—'}</td><td>${role(r)}</td><td>${r.result&&isFinite(r.result.EL)?r.result.EL.toFixed(2):'—'}</td><td class="${r.status}">${r.status==='pass'?'PASS':r.status==='fail'?'FAIL':r.status==='check'?'CHECK':'—'}</td></tr>`).join('')+'</table>':'');
}
function designRpSelect(){return (document.getElementById('designRp')||{}).value||50;}
function runStorms(flows, note){
  const L=window.LAST; if(!L||!L.p){stormbody.innerHTML='<p class="muted">Run a culvert first, then load the storms.</p>'; return;}
  const list=flows.map(f=>{let result=null; try{result=C.analyze(Object.assign({}, L.p, {Q:f.Q}));}catch(e){} return {rp:f.rp, Q:f.Q, result};});
  stormTable(list, note);
}
function idfRows(h){
  const table=h.ser==='AMS'?window.IDF_AMS:window.IDF_PDS;
  if(!table) return null;
  const hit=table.find(r=>r[0]===h.county&&r[1]===h.zone)||table.find(r=>r[0]===h.county);
  return hit?hit.slice(2,8):null;
}
function ensureIdf(){
  if(window.IDF_PDS) return Promise.resolve();
  return new Promise((resolve,reject)=>{const s=document.createElement('script'); s.src='../rational/idf-data.js'; s.onload=()=>resolve(); s.onerror=()=>reject(new Error('County IDF table did not load.')); document.head.appendChild(s);});
}
stormRational.onclick=()=>{
  let h=null; try{h=JSON.parse(localStorage.getItem('hydro.handoff')||'null');}catch(e){}
  const info=Storms.fromHandoff(h);
  if(!info){stormbody.innerHTML='<p class="muted">No rational handoff is saved in this browser. In the rational tool, use Send to culvert tool, or import a JSON file of storms.</p>'; return;}
  if(info.storms&&info.storms.length){runStorms(info.storms, 'Flows from the handoff list.'); return;}
  if(!(info.C>=0)||!(info.A>0)||!(info.tc>0)){if(info.Q>0) runStorms([{rp:info.designRp||50,Q:info.Q}].concat(info.Q100>0?[{rp:100,Q:info.Q100}]:[]), 'The handoff has a design flow and a 100-year check, not the full series. County, C, area, and Tc are needed to compute the other return periods.'); return;}
  ensureIdf().then(()=>{
    const rows=idfRows(info);
    if(!rows){stormbody.innerHTML='<p class="muted">No IDF row for '+(info.county||'that county')+'.</p>'; return;}
    const peaks=Storms.peaksFromRational({C:info.C,A:info.A,tc:info.tc,rows});
    runStorms(peaks, (info.county||'')+' '+(info.zone||'')+' '+(info.ser||'PDS')+', Tc '+info.tc+' min, C '+info.C+', A '+info.A+' ac. Q = C·i·A.');
  }).catch(err=>{stormbody.innerHTML='<p class="muted">'+err.message+'</p>';});
};
stormNet.onclick=()=>{
  let net=null; try{net=JSON.parse(localStorage.getItem('storm-network-v1')||'null');}catch(e){}
  const got=Storms.fromNetwork(net);
  if(!got){stormbody.innerHTML='<p class="muted">No storm-sewer network is saved in this browser.</p>'; return;}
  runStorms([{rp:null,Q:got.Q}], got.note);
};
stormJson.onclick=()=>stormfile.click();
stormfile.onchange=()=>{const f=stormfile.files&&stormfile.files[0]; if(!f) return; const reader=new FileReader(); reader.onload=()=>{try{const j=JSON.parse(String(reader.result)); const info=Storms.fromHandoff(j.storms?j:j); const list=(j.storms||info&&info.storms||[]).filter(s=>s.Q>0); if(!list.length){stormbody.innerHTML='<p class="muted">JSON needs a storms array of {rp, Q}.</p>'; return;} runStorms(list, 'Imported '+list.length+' storms.');}catch(err){stormbody.innerHTML='<p class="muted">Could not read JSON. '+err.message+'</p>';}}; reader.readAsText(f);};

aopbtn.onclick=()=>{
  const L=window.LAST; const box=document.getElementById('aopbody'); if(!L||!L.r){box.innerHTML='<p class="muted">Run a culvert first.</p>'; return;}
  const a=S.aopCheck({span:L.p.shape==='box'?L.p.span:L.p.rise, barrels:L.p.barrels||1, rise:L.r.D, bankfull:+aopBank.value, embed:+aopEmbed.value, widthMin:+aopRatio.value, embedMin:+aopFrac.value});
  let fish='';
  const q=num('Qfish');
  if(document.getElementById('fishOn')&&fishOn.value==='on'&&q>0){try{const rs=C.analyze(Object.assign({}, L.p,{Q:q})); const fc=S.fishCheck(rs); fish=`<tr><td>HEC-26 velocity</td><td>${fc.V.toFixed(2)} vs ${fc.vmax.toFixed(2)}</td><td class="${fc.vPass?'pass':'fail'}">${fc.vPass?'PASS':'FAIL'}</td></tr><tr><td>HEC-26 depth</td><td>${fc.depth.toFixed(2)} vs ${fc.dmin.toFixed(2)}</td><td class="${fc.dPass?'pass':'fail'}">${fc.dPass?'PASS':'FAIL'}</td></tr>`;}catch(e){}}
  else fish='<tr><td>HEC-26</td><td>Not run</td><td class="info">Not run</td></tr>';
  box.innerHTML=`<table class="size"><tr><th>Check</th><th>Value</th><th></th></tr>
  <tr><td>Span / bankfull</td><td>${isFinite(a.ratio)?a.ratio.toFixed(2):'—'} vs ${a.widthMin.toFixed(2)}</td><td class="${a.widthPass?'pass':'fail'}">${a.widthPass?'PASS':'FAIL'}</td></tr>
  <tr><td>Embedment / rise</td><td>${isFinite(a.frac)?(a.frac*100).toFixed(0)+'%':'—'} vs ${(a.embedMin*100).toFixed(0)}%</td><td class="${a.embedPass?'pass':'fail'}">${a.embedPass?'PASS':'FAIL'}</td></tr>
  ${fish}</table>${document.getElementById('fishOn')&&fishOn.value==='on'?'':'<p class="muted">Turn on Fish passage and enter a flow.</p>'}`;
};
function mountTabs(){
  const rail=document.getElementById('rail'); if(!rail||document.getElementById('railtabs')) return;
  const groups=[
    ['results','Results',['summary','txcard']],
    ['design','Design',['sizecard']],
    ['storms','Storms',['stormcard']],
    ['passage','Passage',['aopcard']],
    ['compare','Compare',['cmpcard']],
    ['hy8','HY-8',['hy8card']],
    ['report','Report',['reportcard','sealcard']]
  ];
  const nav=document.createElement('nav'); nav.id='railtabs';
  nav.innerHTML=groups.map((g,i)=>`<button type="button" data-tab="${g[0]}" class="${i?'':'on'}">${g[1]}</button>`).join('');
  rail.prepend(nav);
  groups.forEach((g,i)=>{
    const panel=document.createElement('div'); panel.className='railpanel'; panel.dataset.panel=g[0]; if(i) panel.hidden=true;
    g[2].forEach(id=>{const n=document.getElementById(id); if(n) panel.appendChild(n);});
    if(g[0]==='results'){
      const val=document.getElementById('valcard');
      if(val){const det=document.createElement('details'); det.className='method'; det.id='valfold'; det.innerHTML='<summary>Validation vs HY-8</summary>'; det.appendChild(val); panel.appendChild(det);}
      const tools=document.getElementById('tools'); if(tools){const det=document.createElement('details'); det.className='method'; det.innerHTML='<summary>Sections and notes</summary>'; det.appendChild(tools); panel.appendChild(det);}
    }
    rail.appendChild(panel);
  });
  nav.addEventListener('click',e=>{const b=e.target.closest('button[data-tab]'); if(!b) return; nav.querySelectorAll('button').forEach(x=>x.classList.toggle('on',x===b)); rail.querySelectorAll('.railpanel').forEach(p=>{p.hidden=p.dataset.panel!==b.dataset.tab;});});
}
mountTabs();
})();
