/* Phase 3: side-by-side comparison of culvert options (size, shape, barrels, inlet). Options are input snapshots kept in localStorage. */
(function(){const KEY='culvert.options',f=(x,d=2)=>isFinite(x)?(+x).toFixed(d):'—';
const ids=()=>F.map(r=>r[0]).filter(id=>document.getElementById(id));
const load=()=>{try{return JSON.parse(localStorage.getItem(KEY)||'[]')}catch(e){return[]}},store=a=>localStorage.setItem(KEY,JSON.stringify(a));
function evalNow(){state.Qtot=val('Q');const p=params();p.S=(p.invIn-p.invOut)/p.length;if(!p.inlet||!(p.Q>0))return null;
 const ro=roadObj(p),Qt=p.Q;let bal=null;if(ro&&!ro.bad){bal=balQ(Qt,elOf,ro);p.Q=bal.Qc;}const r=C.analyze(p);const ck=checkFlood(ro);
 const EL=bal&&bal.over?bal.EL:r.EL;
 const desc=(p.section?Shapes.label(p.shape)+' '+f(p.span,1)+'×'+f(p.rise,1):p.shape==='box'?'Box '+f(p.span,1)+'×'+f(p.rise,1):'Pipe '+f(p.rise*(state.units==='US'?12:1000),0)+(state.units==='US'?'in':'mm'));
 const inl=$('#inlet');
 const price=window.StudioCosts||(window.Studio&&Studio.DEFAULT_COSTS);
 const cost=window.Studio&&price?Studio.optionCost({shape:p.shape,material:p.material,barrels:p.barrels,span:p.shape==='box'?p.span:p.rise,rise:p.rise}, price, p.length):NaN;
 return{desc,N:p.barrels,inlet:inl&&inl.selectedOptions[0]?inl.selectedOptions[0].text.split(' — ')[0]:'',Q:Qt,EL,HW:EL-p.invIn,invIn:p.invIn,span:p.span,rise:p.rise,shape:p.shape,D:r.D,HWD:(EL-p.invIn)/r.D,control:r.control,Vout:r.Vout,Qr:bal?bal.Qr:0,ckEL:ck?ck.EL:null,ckOver:ck?ck.over:false,units:state.units,allow:val('allowHW'),cost};}
function mini(r){const W=240,H=92,x0=48,x1=168,D=Math.max(r.D||r.rise||1,0.2),hw=Math.max(0.2,r.HW||D),top=Math.max(hw,D)*1.35;
 const Y=z=>H-16-(z/top)*(H-28); const yi=Y(0),yc=Y(D),yw=Y(Math.min(hw,top));
 return `<svg class="mini" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profile sketch"><rect width="${W}" height="${H}" fill="#e7f2f8"/><path d="M0 ${yi} L${x0} ${yi} L${x0+18} ${Y(top*0.92)} L${x1-18} ${Y(top*0.92)} L${x1} ${yi+6} L${W} ${yi+6} L${W} ${H} L0 ${H}Z" fill="#c4a574"/><path d="M${x0} ${yi} L${x1} ${yi+6} L${x1} ${yc+4} L${x0} ${yc}Z" fill="#d5d8dc" stroke="#2c3136" stroke-width="2"/><path d="M8 ${yw} L${x0-2} ${yw} L${x0+8} ${Math.min(yi-2,yw+8)} L${x1-6} ${Math.min(yi+4, yw+10)} L${W-8} ${Math.min(yi+2,yw+6)} L${W-8} ${yi+6} L${x1} ${yi+6} L${x0} ${yi} L8 ${yi}Z" fill="#7eb6e6" opacity=".85"/></svg>`;}
function snap(){const o={};ids().forEach(id=>o[id]=document.getElementById(id).value);return o;}
function apply(v){['shape','material','size','inlet'].concat(ids()).forEach(id=>{const e=document.getElementById(id);if(e&&id in v){e.value=v[id];e.dispatchEvent(new Event('input',{bubbles:true}));}});
 ids().forEach(id=>{const e=document.getElementById(id);if(e&&id in v)e.value=v[id];});run();}
function draw(){const a=load(),box=document.getElementById('cmpbody');if(!box)return;const L=state.units==='US'?'ft':'m',V=state.units==='US'?'ft/s':'m/s';
 if(!a.length){box.innerHTML='<p class="muted">No options saved yet. Save two or three barrels to compare headwater, outlet velocity, and cost. A fourth save replaces the oldest.</p>';return;}
 const shown=a.slice(0,3);
 const lim=(window.Culvert&&Culvert.criteriaIn)?Culvert.criteriaIn(window.state&&state.criteria,state.units==='US').hwDMax:1.5;
 const cheap=shown.reduce((b,o,i)=>o.r&&isFinite(o.r.cost)&&(b<0||o.r.cost<shown[b].r.cost)?i:b,-1);
 box.innerHTML=`<div class="cmpgrid">${shown.map((o,i)=>{const r=o.r||{}; const bad=(isFinite(r.allow)&&r.EL>r.allow)||r.HWD>lim;
  return `<article class="cmpopt${i===cheap?' cheap':''}"><h4>${o.name}</h4>${mini(r)}<dl><dt>Barrel</dt><dd>${r.desc||'—'}, ${r.N||1}</dd><dt>HW elevation</dt><dd${bad?' class="fail"':''}>${f(r.EL)} ${L}</dd><dt>HW/D</dt><dd>${f(r.HWD)} · ${r.control||''}</dd><dt>Outlet velocity</dt><dd>${f(r.Vout)} ${V}</dd><dt>Cost</dt><dd>${isFinite(r.cost)?'$'+Math.round(r.cost).toLocaleString('en-US'):'—'}</dd></dl><p><button data-ld="${i}">Load</button> <button data-rm="${i}">Remove</button></p></article>`;}).join('')}</div>
 <p class="muted">Up to three options. The marked card is the lowest saved cost. Red headwater is above the allowable elevation or the HW/D limit (${lim}). Load an option to edit it, then save again.</p>`;}
function init(){const anchor=document.getElementById('inletcard');if(!anchor||document.getElementById('cmpcard'))return;
 const c=document.createElement('div');c.className='card';c.id='cmpcard';
 c.innerHTML='<h3>Compare options</h3><p class="muted">Two or three saved designs, with a profile sketch, headwater, outlet velocity, and cost. Identical barrels share the flow equally. Different barrels at one crossing are the additional-barrel list, not this comparison.</p><button id="cmpsave">Save current as option</button> <button id="cmpclear">Clear all</button><div id="cmpbody"></div>';
 anchor.after(c);
 c.addEventListener('click',e=>{const t=e.target,a=load();
  if(t.id==='cmpsave'){const r=evalNow();if(!r)return;if(a.length>=3)a.shift();a.push({name:'Option '+String.fromCharCode(65+a.length%26),v:snap(),r});a.forEach((o,i)=>o.name='Option '+String.fromCharCode(65+i));store(a);draw();run();}
  else if(t.id==='cmpclear'){store([]);draw();run();}
  else if(t.dataset.rm!=null){a.splice(+t.dataset.rm,1);a.forEach((o,i)=>o.name='Option '+String.fromCharCode(65+i));store(a);draw();run();}
  else if(t.dataset.ld!=null){apply(a[+t.dataset.ld].v);}});
 draw();window.CMP={evalNow,load,draw};}

function report(){const R=document.getElementById('report');if(!R||!R.innerHTML||R.querySelector('.rcmp'))return;const a=load();if(!a.length)return;const L=state.units==='US'?'ft':'m',V=state.units==='US'?'ft/s':'m/s';
 const h=`<h4 class="rcmp">Options compared</h4><table class="rt">${a.map(o=>{const r=o.r||{};return`<tr><th>${o.name}</th><td>${r.desc}, ${r.N} barrel${r.N>1?'s':''}, ${r.inlet}: HW El. ${f(r.EL)} ${L} (HW/D ${f(r.HWD)}, ${r.control} control), V<sub>out</sub> ${f(r.Vout)} ${V}, overtopping ${r.Qr>0?f(r.Qr,1):'none'}${r.ckEL!=null?`, check flood El. ${f(r.ckEL)} ${L}`:''}</td></tr>`}).join('')}</table><p class="rnote">Saved option snapshots; each barrel of a multi-barrel option carries an equal share of the flow.</p>`;
 const an=[...R.querySelectorAll('h4')].find(x=>/Design checks/.test(x.textContent));if(an)an.insertAdjacentHTML('beforebegin',h);else R.insertAdjacentHTML('beforeend',h);if(window.ReportPDF)ReportPDF.prep();}
const prevDP=window.drawProfile;window.drawProfile=function(...x){const o=prevDP?prevDP.apply(this,x):undefined;try{report();}catch(e){}return o;};
init();})();
