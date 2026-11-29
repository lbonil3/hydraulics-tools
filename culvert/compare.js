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
 const tw=p.twMode==='const'?Math.max(0,(p.twElev||0)-p.invOut):0;
 return{desc,N:p.barrels,inlet:inl&&inl.selectedOptions[0]?inl.selectedOptions[0].text.split(' — ')[0]:'',Q:Qt,EL,HW:EL-p.invIn,invIn:p.invIn,span:p.span,rise:p.rise,shape:p.shape,D:r.D,tw,HWD:(EL-p.invIn)/r.D,control:r.control,Vout:r.Vout,Qr:bal?bal.Qr:0,ckEL:ck?ck.EL:null,ckOver:ck?ck.over:false,units:state.units,allow:val('allowHW'),cost};}
function mini(r, top){
 const W=260,H=112,x0=78,x1=182,D=Math.max(r.D||r.rise||1,0.4),hw=Math.max(0,r.HW||0),tw=Math.max(0,r.tw||0);
 const Y=z=>H-16-(Math.max(0,z)/top)*(H-30), yi=Y(0), yo=Y(Math.max(0.04*top,0.3)), yc=Y(D), yco=Y(D-0.12), road=Y(top*0.9);
 const yw=Y(Math.min(hw, top*0.98)), ytw=Y(Math.min(tw, top*0.5));
 const barrel=r.shape==='circular'
  ? `<ellipse cx="${(x0+x1)/2}" cy="${(yi+yc)/2}" rx="${(x1-x0)/2}" ry="${Math.abs(yi-yc)/2}" fill="#f7f8f9" stroke="#2c3136" stroke-width="2"/>`
  : `<path d="M${x0} ${yi} L${x1} ${yo} L${x1} ${yco} L${x0} ${yc}Z" fill="#f7f8f9" stroke="#2c3136" stroke-width="2"/>`;
 const ybIn=r.shape==='circular'?yc+(yi-yc)*0.15:yc, ybOut=r.shape==='circular'?yco+(yo-yco)*0.15:yco;
 const water=`<path d="M6 ${yw} L${x0-2} ${yw} L${x0+6} ${Math.min(yi-1,(yw+ybIn)/2)} L${x0} ${yi} L6 ${yi}Z" fill="#8ec8ef"/>
  <path d="M${x0+1} ${ybIn} L${x1-1} ${ybOut} L${x1-1} ${Math.min(yco+1,(yw+yco)/2)} L${x0+1} ${Math.min(yc+1,(yw+yc)/2)}Z" fill="#7eb6e6" opacity=".9"/>
  <path d="M${x1} ${ytw} L${W-6} ${ytw} L${W-6} ${yo} L${x1} ${yo}Z" fill="#8ec8ef"/>
  <path d="M6 ${yw} L${x0-2} ${yw}" fill="none" stroke="#0c3f73" stroke-width="1.4"/>
  <path d="M${x1+1} ${ytw} L${W-6} ${ytw}" fill="none" stroke="#0c3f73" stroke-width="1.4"/>`;
 return `<svg class="mini" viewBox="0 0 ${W} ${H}" role="img" aria-label="Profile sketch"><rect width="${W}" height="${H}" fill="#0b0d10"/><path d="M0 ${yi+1} L${x0} ${yi} L${x0+16} ${road} L${x1-16} ${road} L${x1} ${yo} L${W} ${yo+1} L${W} ${H} L0 ${H}Z" fill="#14181e" stroke="#d5dde6" stroke-width="1"/>${barrel.replace('#f7f8f9','#0c1014').replace('#2c3136','#e7eef5')}${water.replace(/#8ec8ef/g,'#1cb0d0').replace('#7eb6e6','#1cb0d0').replace(/#0c3f73/g,'#3ec6ff')}<path d="M${x0+16} ${road} L${x1-16} ${road}" stroke="#9aa6b2" stroke-width="1"/></svg>`;}
function snap(){const o={};ids().forEach(id=>o[id]=document.getElementById(id).value);return o;}
function apply(v){['shape','material','size','inlet'].concat(ids()).forEach(id=>{const e=document.getElementById(id);if(e&&id in v){e.value=v[id];e.dispatchEvent(new Event('input',{bubbles:true}));}});
 ids().forEach(id=>{const e=document.getElementById(id);if(e&&id in v)e.value=v[id];});run();}
function draw(){const a=load(),box=document.getElementById('cmpbody');if(!box)return;const L=state.units==='US'?'ft':'m',V=state.units==='US'?'ft/s':'m/s';
 if(!a.length){box.innerHTML='<p class="muted">Save two or three designs.</p>';return;}
 const shown=a.slice(0,3);
 const lim=(window.Culvert&&Culvert.criteriaIn)?Culvert.criteriaIn(window.state&&state.criteria,state.units==='US').hwDMax:1.5;
 const cheap=shown.reduce((b,o,i)=>o.r&&isFinite(o.r.cost)&&(b<0||o.r.cost<shown[b].r.cost)?i:b,-1);
 const top=Math.max(2, ...shown.map(o=>{const r=o.r||{}; return Math.max(r.HW||0, r.D||r.rise||0, r.tw||0);}))*1.25;
 box.innerHTML=`<div class="cmpgrid">${shown.map((o,i)=>{const r=o.r||{}; const bad=(isFinite(r.allow)&&r.EL>r.allow)||r.HWD>lim;
  return `<article class="cmpopt${i===cheap?' cheap':''}"><h4>${o.name}</h4>${mini(r, top)}<dl><dt>Barrel</dt><dd>${r.desc||'—'}, ${r.N||1}</dd><dt>HW elevation</dt><dd${bad?' class="fail"':''}>${f(r.EL)} ${L}</dd><dt>HW/D</dt><dd>${f(r.HWD)} · ${r.control||''}</dd><dt>Outlet velocity</dt><dd>${f(r.Vout)} ${V}</dd><dt>Cost</dt><dd>${isFinite(r.cost)?'$'+Math.round(r.cost).toLocaleString('en-US'):'—'}</dd></dl><p><button data-ld="${i}">Load</button> <button data-rm="${i}">Remove</button></p></article>`;}).join('')}</div>
 <p class="muted">Same vertical scale. Green border is the lowest cost.</p>`;}
function init(){const anchor=document.getElementById('inletcard');if(!anchor||document.getElementById('cmpcard'))return;
 const c=document.createElement('div');c.className='card';c.id='cmpcard';
 c.innerHTML='<h3>Compare options</h3><p class="muted">Up to three saved designs, on one scale.</p><details class="method"><summary>Method notes</summary><p>Identical barrels share the flow equally. Different barrels at one crossing use the additional-barrel list, not this comparison. A fourth save drops the oldest.</p></details><button id="cmpsave">Save current as option</button> <button id="cmpclear">Clear all</button><div id="cmpbody"></div>';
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
