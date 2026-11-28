/* Live shallow-water picture on the profile. Visualization only: the HDS-5 numbers stay the design result.
   WebGL2 draws the colored surface when it can; otherwise the same picture is a canvas. */
(function(){
const C=window.Culvert, F=window.FlowSim;
if(!C||!F) return;
const RM=matchMedia('(prefers-reduced-motion: reduce)');
let st=null, sig='', playing=!RM.matches, colorOn=false, particlesOn=false, quality='normal', glMode=false;
let raf=0, seen=true, parts=[], vmax=1;
const card=document.querySelector('#profile')&&document.querySelector('#profile').closest('.card');
if(!card) return;
const bar=document.createElement('div'); bar.id='flowbar';
bar.innerHTML='<button type="button" id="flowplay" title="Pause the flow picture">Pause</button> <button type="button" id="flowreset" title="Reset the flow picture">Reset</button> <label title="Picture quality">Q <select id="flowqual"><option value="draft">Draft</option><option value="normal" selected>Normal</option></select></label> <label title="Color the water by velocity"><input type="checkbox" id="flowcolor"> Vel</label> <button type="button" id="flowinfo" title="Visualization, not the design result">i</button> <span id="flowread"></span>';
const ctl=document.getElementById('pctl');
if(ctl) ctl.appendChild(bar); else card.appendChild(bar);
const read=document.getElementById('flowread');
function cells(){return (quality==='draft'||matchMedia('(max-width:700px)').matches)?48:96;}
function specOf(L){
  const p=L.p, r=L.r, shape=p.shape==='circular'?'circular':'box';
  return {US:r.US!==false, shape, B:r.B, D:r.D, L:p.length, n:p.n, invIn:p.invIn, invOut:p.invOut, Q:r.Q*(p.barrels||1), barrels:p.barrels||1, tw:Math.max(0, r.TW||0), inlet:p.inlet, Ke:(r.inlet&&r.inlet.Ke)||0.5, cells:cells()};
}
function keyOf(s){return [s.shape,s.B,s.D,s.L,s.n,s.invIn,s.invOut,s.Q,s.tw,s.Ke,s.cells,s.inlet&&s.inlet.id].join('|');}
function warm(sim, ref){
  for(let k=0;k<8;k++){
    F.advance(sim, 8);
    const s=F.sample(sim);
    const hwE=Math.abs(s.hw-ref.HW)/Math.max(Math.abs(ref.HW),1e-6);
    const vE=Math.abs(s.vout-ref.Vout)/Math.max(Math.abs(ref.Vout),1e-6);
    if(sim.t>=48&&hwE<=F.TOL.hw&&vE<=F.TOL.vout){sim.steady=true; return;}
  }
  sim.steady=true;
}
function reset(keepPlay){
  const L=window.LAST; if(!L||!L.r) return;
  const s=specOf(L); sig=keyOf(s); st=F.create(s); parts=[];
  warm(st, L.r);
  if(RM.matches&&!keepPlay) playing=false;
  paintBtns();
}
function paintBtns(){const b=document.getElementById('flowplay'); if(b) b.textContent=playing?'Pause':'Play';}
document.getElementById('flowplay').onclick=()=>{playing=!playing; paintBtns();};
document.getElementById('flowreset').onclick=()=>{reset(true); if(!RM.matches) playing=true; paintBtns();};
document.getElementById('flowqual').onchange=e=>{quality=e.target.value; reset(true);};
document.getElementById('flowcolor').onchange=e=>{colorOn=e.target.checked;};
const flowParts=document.getElementById('flowparts'); if(flowParts) flowParts.onchange=e=>{particlesOn=e.target.checked; parts=[];};
if(card&&'IntersectionObserver' in window){new IntersectionObserver(es=>{seen=es.some(x=>x.isIntersecting);}).observe(card);}
function eased(r){
  const f=window.CulvertFrame;
  if(!f) return r;
  return Object.assign({}, r, {EL:isFinite(f.EL)?f.EL:r.EL, HW:isFinite(f.HW)?f.HW:r.HW, yout:isFinite(f.yout)?f.yout:r.yout, profile:f.profile||r.profile});
}
function scene(which, L){
  const p=L.p, r=eased(L.r), allow=L.allow, ro=L.ro;
  if(which==='phone'){
    const D=r.D, zc=ro?C.crestMin(ro):p.invIn+D*1.6, tw=p.twMode==='const'?Math.max(p.twElev,p.invOut):p.invOut;
    const zmin=Math.min(p.invOut,p.invIn)-0.45*D, zmax=Math.max(r.EL,zc,isFinite(allow)?allow:-1e9,p.invIn+D,tw)+0.3*D;
    const W=340,H=230,x0=70,x1=270;
    return {W,H,x0,x1,Y:z=>14+(zmax-z)/(zmax-zmin)*(H-28)};
  }
  const zc=ro?C.crestMin(ro):p.invIn+r.D*1.6;
  const zmin=Math.min(p.invOut,p.invIn)-r.D*0.85, zmax=Math.max(r.EL,isFinite(allow)?allow:-1e9,p.invIn+r.D*1.8,zc)+r.D*0.35;
  const W=900,H=424,x0=206,x1=694, top=36, bot=96;
  const Y=z=>H-bot-(z-zmin)/(zmax-zmin)*(H-top-bot);
  const prism=window.CulvertLabels&&CulvertLabels.embankment?CulvertLabels.embankment(p, r, allow, ro):null;
  return {W,H,x0,x1,Y,prism};
}
function color(v){
  const t=Math.max(0, Math.min(1, v/Math.max(vmax, 1)));
  const r=t<0.5? Math.round(12+t*40) : Math.round(32+(t-0.5)*430);
  const g=t<0.5? Math.round(70+t*250) : Math.round(195-(t-0.5)*150);
  const b=t<0.5? Math.round(150+t*40) : Math.round(170-(t-0.5)*150);
  return [Math.max(0,Math.min(255,r)), Math.max(0,Math.min(255,g)), Math.max(0,Math.min(255,b))];
}
function hostFor(svg){
  let host=svg.parentElement;
  if(!host||!host.classList.contains('flowhost')){
    host=document.createElement('div'); host.className='flowhost'; host.style.position='relative';
    svg.before(host); host.appendChild(svg);
  }
  let c=svg._flowcv;
  if(!c){c=document.createElement('canvas'); c.className='flowcv flowpic'; c.setAttribute('aria-hidden','true'); host.appendChild(c); svg._flowcv=c; document.body.classList.add('flowsim');}
  return c;
}
function scaleMax(){return Math.max(vmax, 1);}
function fmtTick(v, max){return max>=20? v.toFixed(0) : v.toFixed(1);}
function paintBar(canvas, max){
  const g=canvas.getContext('2d'), w=canvas.width, h=canvas.height;
  for(let x=0;x<w;x++){
    const c=color((x/(w-1))*max);
    g.fillStyle=`rgb(${c[0]},${c[1]},${c[2]})`;
    g.fillRect(x,0,1,h);
  }
}
function paintLegend(svg, unit){
  const host=svg.parentElement;
  if(!host||!host.classList.contains('flowhost')) return;
  const card=host.parentElement||host;
  let wrap=card.querySelector(':scope > .flowkeys');
  if(!wrap){wrap=document.createElement('div'); wrap.className='flowkeys'; host.after(wrap);}
  let el=wrap.querySelector('.flowlegend');
  if(!el){
    el=document.createElement('div');
    el.className='flowlegend';
    el.innerHTML='<div class="flowleg-title"></div><canvas class="flowscale" width="336" height="20" aria-hidden="true"></canvas><div class="flowticks"></div>';
    wrap.appendChild(el);
  }
  el.hidden=!colorOn;
  host.classList.toggle('flowkey', colorOn);
  if(!colorOn) return;
  const max=scaleMax();
  const ticks=[0,0.25,0.5,0.75,1].map(t=>fmtTick(t*max, max));
  const title=`Velocity (${unit})`;
  const sig=title+'|'+ticks.join('|');
  if(el.dataset.sig===sig) return;
  el.dataset.sig=sig;
  el.dataset.min=ticks[0];
  el.dataset.max=ticks[ticks.length-1];
  el.querySelector('.flowleg-title').textContent=title;
  paintBar(el.querySelector('.flowscale'), max);
  el.querySelector('.flowticks').innerHTML=ticks.map(t=>`<span>${t}</span>`).join('');
  el.setAttribute('role','img');
  el.setAttribute('aria-label', `${title}, ${ticks[0]} to ${ticks[ticks.length-1]}`);
}
function fitCanvas(svg, c){
  const vb=svg.viewBox&&svg.viewBox.baseVal, vw=vb&&vb.width?vb.width:900, vh=vb&&vb.height?vb.height:424;
  const host=c.parentElement, sr=svg.getBoundingClientRect(), hr=host.getBoundingClientRect();
  const frame=(window.CulvertLabels&&CulvertLabels.alignFrame?CulvertLabels.alignFrame:function(s,h,bw,bh){const W=s.width,H=s.height,sc=Math.min(W/bw,H/bh),w=bw*sc,ht=bh*sc;return {x:(s.left-h.left)+(W-w)/2,y:(s.top-h.top)+(H-ht)/2,w,h:ht,s:sc};})({left:sr.left,top:sr.top,width:sr.width,height:sr.height},{left:hr.left,top:hr.top,width:hr.width,height:hr.height},vw,vh);
  const dpr=Math.min(2, window.devicePixelRatio||1);
  c.style.position='absolute'; c.style.left=frame.x+'px'; c.style.top=frame.y+'px'; c.style.width=frame.w+'px'; c.style.height=frame.h+'px';
  if(c.width!==Math.round(frame.w*dpr)||c.height!==Math.round(frame.h*dpr)){c.width=Math.round(frame.w*dpr); c.height=Math.round(frame.h*dpr); c._gl=undefined;}
  const NS='http://www.w3.org/2000/svg';
  let o=svg._anno;
  if(!o||!o.parentNode){o=document.createElementNS(NS,'svg'); o.setAttribute('class','flowanno'); o.setAttribute('preserveAspectRatio','none'); c.parentElement.appendChild(o); svg._anno=o;}
  o.setAttribute('viewBox', svg.getAttribute('viewBox')||`0 0 ${vw} ${vh}`);
  o.style.position='absolute'; o.style.left=frame.x+'px'; o.style.top=frame.y+'px'; o.style.width=frame.w+'px'; o.style.height=frame.h+'px';
  const skin=svg.querySelector('#pfskin')||o.querySelector('#pfskin');
  const notes=svg.querySelector('#pfnotes')||o.querySelector('#pfnotes');
  if(skin&&skin.parentNode!==o) o.appendChild(skin);
  if(notes&&notes.parentNode!==o) o.appendChild(notes);
  return {dpr, sx:frame.w/vw, sy:frame.h/vh};
}
function glOf(c){
  if(c._gl===null) return null;
  if(c._gl) return c._gl;
  const gl=c.getContext('webgl2', {alpha:true, premultipliedAlpha:false});
  if(!gl){c._gl=null; return null;}
  const vs=gl.createShader(gl.VERTEX_SHADER); gl.shaderSource(vs,'attribute vec2 p; attribute vec4 c; varying vec4 v; void main(){v=c; gl_Position=vec4(p,0.0,1.0);}'); gl.compileShader(vs);
  const fs=gl.createShader(gl.FRAGMENT_SHADER); gl.shaderSource(fs,'precision mediump float; varying vec4 v; void main(){gl_FragColor=v;}'); gl.compileShader(fs);
  if(!gl.getShaderParameter(vs, gl.COMPILE_STATUS)||!gl.getShaderParameter(fs, gl.COMPILE_STATUS)){c._gl=null; return null;}
  const prog=gl.createProgram(); gl.attachShader(prog,vs); gl.attachShader(prog,fs); gl.bindAttribLocation(prog,0,'p'); gl.bindAttribLocation(prog,1,'c'); gl.linkProgram(prog);
  if(!gl.getProgramParameter(prog, gl.LINK_STATUS)){c._gl=null; return null;}
  gl.useProgram(prog);
  const buf=gl.createBuffer();
  c._gl={gl, buf}; glMode=true; return c._gl;
}
function drawStrip(gl, buf, sc, pts){
  if(pts.length<2) return;
  const W=sc.W, H=sc.H, data=[];
  pts.forEach(pt=>{const x=pt.x/W*2-1, yb=1-pt.yb/H*2, ys=1-pt.ys/H*2, col=colorOn?color(pt.v):[28,176,208];
    const a=(pt.a==null?1:pt.a)*(colorOn?0.72:0.62);
    data.push(x,ys,col[0]/255,col[1]/255,col[2]/255,a, x,yb,Math.min(1,col[0]/255+0.15),Math.min(1,col[1]/255+0.18),Math.min(1,col[2]/255+0.2),a);});
  gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(data), gl.DYNAMIC_DRAW);
  gl.drawArrays(gl.TRIANGLE_STRIP, 0, data.length/6);
}
function drawGL(c, sc, segs, dots){
  const G=glOf(c); if(!G) return false;
  const {gl,buf}=G, W=sc.W, H=sc.H;
  gl.viewport(0,0,c.width,c.height); gl.clearColor(0,0,0,0); gl.clear(gl.COLOR_BUFFER_BIT); gl.enable(gl.BLEND); gl.blendFunc(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA);
  gl.bindBuffer(gl.ARRAY_BUFFER, buf);
  gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0,2,gl.FLOAT,false,24,0);
  gl.enableVertexAttribArray(1); gl.vertexAttribPointer(1,4,gl.FLOAT,false,24,8);
  segs.forEach(pts=>drawStrip(gl, buf, sc, pts));
  if(particlesOn){const dotsData=[], sx=3.2*2/W, sy=0.7*2/H;
  (dots||[]).forEach(d=>{const x=d.x/W*2-1, y=1-d.y/H*2;
    [[-sx,-sy],[sx,-sy],[sx,sy],[-sx,-sy],[sx,sy],[-sx,sy]].forEach(o=>dotsData.push(x+o[0], y+o[1], 0.75,0.93,1,0.55));});
  if(dotsData.length){gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(dotsData), gl.DYNAMIC_DRAW); gl.drawArrays(gl.TRIANGLES, 0, dotsData.length/6);}}
  return true;
}
function fillSeg(g, pts, sx, sy){
  if(pts.length<2) return;
  g.beginPath();
  g.moveTo(pts[0].x*sx, pts[0].ys*sy);
  for(let i=1;i<pts.length;i++) g.lineTo(pts[i].x*sx, pts[i].ys*sy);
  for(let i=pts.length-1;i>=0;i--) g.lineTo(pts[i].x*sx, pts[i].yb*sy);
  g.closePath();
  if(colorOn){
    const x0=pts[0].x*sx, x1=pts[pts.length-1].x*sx;
    const grd=g.createLinearGradient(x0,0,Math.max(x1, x0+1),0);
    let prev=-0.001;
    pts.forEach(pt=>{let t=(pt.x*sx-x0)/Math.max(x1-x0,1); t=Math.max(prev+0.0008, Math.min(0.999, t)); prev=t; const c=color(pt.v); const a=((pt.a==null?1:pt.a)*0.72).toFixed(3); grd.addColorStop(t, `rgba(${c[0]},${c[1]},${c[2]},${a})`);});
    g.fillStyle=grd;
  } else g.fillStyle='rgba(28,176,208,0.55)';
  g.fill();
}
function draw2d(g, segs, dots, sx, sy){
  segs.forEach(pts=>fillSeg(g, pts, sx, sy));
  if(!particlesOn) return;
  g.strokeStyle='rgba(190,230,245,0.55)'; g.lineWidth=1;
  dots.forEach(d=>{g.beginPath(); g.moveTo(d.x*sx-5, d.y*sy); g.lineTo(d.x*sx+5, d.y*sy); g.stroke();});
}
function profY(profile, x, D, fallback){
  if(!profile||profile.length<2) return Math.min(Math.max(fallback,0.05), D);
  if(x<=profile[0][0]) return Math.min(D, Math.max(0.05, profile[0][1]));
  for(let i=1;i<profile.length;i++) if(x<=profile[i][0]){
    const a=profile[i-1], b=profile[i], t=(x-a[0])/Math.max(b[0]-a[0],1e-9);
    return Math.min(D, Math.max(0.05, a[1]+(b[1]-a[1])*t));
  }
  const last=profile[profile.length-1];
  return Math.min(D, Math.max(0.05, last[1]));
}
function segments(sc, s, D, invIn, invOut, length, tw, profile, hw){
  const fr=window.CulvertFrame;
  if(fr&&fr.profile) profile=fr.profile;
  if(fr&&isFinite(fr.HW)) hw=fr.HW;
  const scX=(sc.x1-sc.x0)/Math.max(length,1e-6);
  const hwD=Math.min(Math.max(hw||s.hw,0.05), D*3);
  const yHW=sc.Y(invIn+hwD);
  const vEnt=Math.abs(s.q[0])/Math.max(s.h[0],0.2);
  const barrel=[];
  let vm=Math.max(1, vEnt);
  for(let i=0;i<s.N;i++){
    const xft=Math.min(length, Math.max(0,(i+0.5)*s.dx));
    const hd=Math.min(D, profY(profile, xft, D, Math.min(s.h[i], D)));
    const v=Math.abs(s.q[i])/Math.max(s.h[i],0.05);
    vm=Math.max(vm, v);
    const bedEl=invIn-(invIn-invOut)*xft/Math.max(length,1e-6);
    const ys=sc.Y(bedEl+hd), crown=sc.Y(bedEl+D);
    barrel.push({x:sc.x0+scX*xft, ys:Math.max(ys, crown), yb:sc.Y(bedEl), v});
  }
  const yTW=sc.Y(invOut+Math.max(tw||0, 0.08));
  const hgl=fr&&fr.hgl&&fr.hgl.length?fr.hgl:null;
  const yEGL=hgl?sc.Y(invIn+hgl[0][2]):yHW;
  const vOut=Math.abs(s.q[s.N-1])/Math.max(s.h[s.N-1],0.05);
  vmax=vm;
  const P=sc.prism;
  if(P&&window.CulvertLabels&&CulvertLabels.liveWater) return CulvertLabels.liveWater(Object.assign({yHW, yTW, yEGL, barrel, vUp:vEnt*0.2, vDn:vOut, W:sc.W}, P));
  return [barrel];
}
function advect(s, dt, length){
  const phone=matchMedia('(max-width:700px)').matches, rows=4, per=phone?7:12, n=rows*per;
  if(parts.length!==n){parts=[]; for(let r=0;r<rows;r++) for(let i=0;i<per;i++) parts.push({u:(i+0.35)/per, f:0.16+0.68*(r+0.5)/rows});}
  parts.forEach(p=>{
    const x=Math.max(0, Math.min(0.999, p.u))*s.N;
    const i=Math.max(0, Math.min(s.N-1, Math.floor(x)));
    const speed=Math.max(0, s.q[i]/Math.max(s.h[i],0.05))*(0.72+0.55*p.f);
    p.u+=dt*speed/Math.max(length,1);
    if(p.u>=1) p.u-=1;
  });
}
function dots(sc, s, D, length, profile){
  const scX=(sc.x1-sc.x0)/Math.max(length,1e-6), out=[];
  parts.forEach(p=>{
    const xf=Math.max(0, Math.min(0.999, p.u))*s.N;
    const i=Math.max(0, Math.min(s.N-2, Math.floor(xf)));
    const t=xf-i;
    const bed=s.zb[i]*(1-t)+s.zb[i+1]*t;
    const xft=Math.min(length, xf*s.dx);
    const hd=profY(profile, xft, D, Math.min(s.h[i], D)*(1-t)+Math.min(s.h[i+1], D)*t);
    out.push({x:sc.x0+scX*xft, y:sc.Y(bed+p.f*hd), r:sc.W<400?1.6:2});
  });
  return out;
}
function report(s, r){
  const hwE=Math.abs(s.hw-r.HW)/Math.max(Math.abs(r.HW),1e-6), vE=Math.abs(s.vout-r.Vout)/Math.max(Math.abs(r.Vout),1e-6);
  const L=r.US?'ft':'m', V=r.US?'ft/s':'m/s';
  if(!report.trail||report.sig!==sig) report.trail=[];
  report.sig=sig;
  report.trail.push({t:s.t,hw:s.hw,v:s.vout});
  report.trail=report.trail.filter(p=>s.t-p.t<5);
  const old=report.trail[0];
  const settled=!!(st&&st.steady)||(s.t>28&&old&&s.t-old.t>3.5&&Math.abs(s.hw-old.hw)<0.06&&Math.abs(s.vout-old.v)<0.2);
  const agree=hwE<=F.TOL.hw&&vE<=F.TOL.vout;
  const msg=`Sim headwater ${s.hw.toFixed(2)} ${L} vs design ${r.HW.toFixed(2)} ${L} (${(hwE*100).toFixed(0)}%). Outlet velocity ${s.vout.toFixed(2)} vs ${r.Vout.toFixed(2)} ${V} (${(vE*100).toFixed(0)}%). ${settled?(agree?'Within the 15% / 20% visualization tolerance.':'Outside the 15% / 20% visualization tolerance — the design values above are HDS-5.'):'Still filling.'} ${glMode?'WebGL2':'Canvas'} surface.`;
  read.textContent=msg;
  const info=document.getElementById('flowinfo'); if(info) info.title=msg;
}
function frame(){
  raf=requestAnimationFrame(frame);
  const L=window.LAST;
  if(!L||!L.r||!seen) return;
  const want=keyOf(specOf(L));
  if(!st||want!==sig) reset(false);
  if(!st) return;
  if(playing) F.advance(st, matchMedia('(max-width:700px)').matches?0.08:0.18);
  const s=F.sample(st);
  if(playing&&particlesOn) advect(s, matchMedia('(max-width:700px)').matches?0.1:0.18, L.p.length);
  const phone=matchMedia('(max-width:700px)').matches;
  ['desk','phone'].forEach(which=>{
    const svg=document.getElementById(which==='desk'?'profile':'mprofile');
    if(!svg||!svg.clientWidth) return;
    const sc=scene(which, L);
    const c=hostFor(svg);
    const fit=fitCanvas(svg, c);
    const segs=segments(sc, s, L.r.D, L.p.invIn, L.p.invOut, L.p.length, L.r.TW||0, L.r.profile, L.r.HW);
    const ds=particlesOn?dots(sc, s, L.r.D, L.p.length, L.r.profile):[];
    if(phone||!drawGL(c, sc, segs, ds)){
      const g=c.getContext('2d'); if(!g) return;
      g.setTransform(fit.dpr,0,0,fit.dpr,0,0); g.clearRect(0,0,c.width/fit.dpr,c.height/fit.dpr);
      draw2d(g, segs, ds, fit.sx, fit.sy);
    }
    paintLegend(svg, L.r.US?'ft/s':'m/s');
  });
  report(s, L.r);
}
paintBtns();
raf=requestAnimationFrame(frame);
window.FlowView={reset, get playing(){return playing;}};
})();
