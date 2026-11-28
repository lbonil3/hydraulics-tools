/* Engineering profile and inlet section. Elevations and the barrel length use the computed geometry.
   The embankment side slope is the drawing input fillZ (default 3H:1V) and is not a hydraulic coefficient.
   Wall thickness is drawn at about 8% of the rise so the material reads; it is not a structural design thickness. */
(function(){
const fx=(x,d)=>isFinite(x)?(+x).toFixed(d==null?2:d):'—';
function lib(){
 if(typeof window!=='undefined'&&window.Culvert) return window.Culvert;
 if(typeof globalThis!=='undefined'&&globalThis.Culvert) return globalThis.Culvert;
 return null;
}
/* Shared with flowview.js scene(): same width, height, barrel x, and elevation mapping. */
const PW=900, PH=424, PX0=206, PX1=694, PTOP=36, PBOT=96;
function alignFrame(svgBox, hostBox, vbW, vbH){
 const W=svgBox.width, H=svgBox.height, s=Math.min(W/Math.max(vbW,1e-6), H/Math.max(vbH,1e-6));
 const w=vbW*s, h=vbH*s;
 return {x:(svgBox.left-hostBox.left)+(W-w)/2, y:(svgBox.top-hostBox.top)+(H-h)/2, w, h, s};
}
function scene(p,r,allow,ro){
 const C=lib();
 const zc=ro&&C?C.crestMin(ro):p.invIn+r.D*1.6;
 const zmin=Math.min(p.invOut,p.invIn)-r.D*0.85, zmax=Math.max(r.EL,isFinite(allow)?allow:-1e9,p.invIn+r.D*1.8,zc)+r.D*0.35;
 const W=PW,H=PH,x0=PX0,x1=PX1;
 const Y=z=>H-PBOT-(z-zmin)/(zmax-zmin)*(H-PTOP-PBOT);
 const scX=(x1-x0)/Math.max(p.length,1e-6), scY=(H-PTOP-PBOT)/Math.max(zmax-zmin,1e-6);
 return {zc,zmin,zmax,W,H,x0,x1,Y,scX,scY,vex:scY/scX};
}
function embankment(p,r,allow,ro,S){
 S=S||scene(p,r,allow,ro);
 const Y=S.Y, x0=S.x0, x1=S.x1, zc=S.zc;
 const frame={l:52,t:8,r:892,b:362};
 const yi=Y(p.invIn), yo=Y(p.invOut), ti=Y(p.invIn+r.D), to=Y(p.invOut+r.D), road=Y(zc);
 const fillZ=Math.max(0.5,+p.fillZ||3);
 const Lr=ro&&ro.Lr?ro.Lr:(r.US?40:12);
 let roadL=x0+Math.max(24,(x1-x0-Lr*S.scX)/2), roadR=Math.min(x1-8,roadL+Lr*S.scX);
 if(roadR-roadL<36){roadL=x0+70; roadR=x1-70;}
 const upRun=fillZ*(zc-p.invIn)*S.scX, dnRun=fillZ*(zc-p.invOut)*S.scX;
 let toeU=Math.max(frame.l+8, roadL-upRun), toeD=Math.min(frame.r-8, roadR+dnRun);
 toeU=Math.min(toeU, x0-4); toeD=Math.max(toeD, x1+4);
 toeU=Math.max(frame.l+8, toeU); toeD=Math.min(frame.r-8, toeD);
 return {S,Y,x0,x1,W:S.W,zc,frame,yi,yo,ti,to,road,roadL,roadR,toeU,toeD,frameL:frame.l,frameR:frame.r};
}
function liveWater(g){
 const segs=[], yOn=(x,xA,yA,xB,yB)=>{
  const lo=Math.min(xA,xB), hi=Math.max(xA,xB);
  if(x<=lo) return xA<=xB?yA:yB;
  if(x>=hi) return xA<=xB?yB:yA;
  return yA+(yB-yA)*(x-xA)/(xB-xA);
 };
 const crownAt=x=>{const u=(x-g.x0)/Math.max(g.x1-g.x0,1); return (g.ti!=null?g.ti:g.yi)*(1-u)+(g.to!=null?g.to:g.yo)*u;};
 const invertAt=x=>{const u=(x-g.x0)/Math.max(g.x1-g.x0,1); return g.yi*(1-u)+g.yo*u;};
 const inBarrel=(x,ys,yb)=>x>g.x0+0.4&&x<g.x1-0.4&&yb>crownAt(x)+0.4&&ys<invertAt(x)-0.4;
 const groundU=x=>x<=g.toeU?g.yi:yOn(x,g.toeU,g.yi,g.roadL,g.road);
 const groundD=x=>x>=g.toeD?g.yo:yOn(x,g.roadR,g.road,g.toeD,g.yo);
 const left=g.left!=null?g.left:Math.max(8, g.x0-Math.min(120, 0.28*(g.x1-g.x0)));
 const faceU=Math.min(g.x0, g.roadL);
 const up=[];
 for(let i=0;i<=40;i++){
  const x=left+(faceU-left)*i/40, bed=groundU(Math.min(x, g.roadL));
  if(!(bed>g.yHW+0.6)){
   if(up.length){
    const p0=up[up.length-1], den=(p0.yb-g.yHW)+(g.yHW-bed);
    const xi=Math.min(faceU, den?p0.x+(x-p0.x)*(p0.yb-g.yHW)/den:x);
    if(!inBarrel(xi, g.yHW, g.yHW+0.6)) up.push({x:xi, ys:g.yHW, yb:g.yHW+0.6, v:g.vUp||1, a:1});
   }
   break;
  }
  if(inBarrel(x, g.yHW, bed)) break;
  up.push({x, ys:g.yHW, yb:bed, v:g.vUp||1, a:1});
 }
 if(up.length>1){up.kind='hw'; segs.push(up);}
 const depth0=g.road-g.yHW, yCap=Math.max(g.yHW, isFinite(g.yEGL)?g.yEGL:-1e9);
 if(depth0>0.35){
  const face=[], fv=g.vUp||1;
  for(let i=0;i<=16;i++){
   const x=g.x0+(g.roadL-g.x0)*i/16, bed=groundU(Math.min(x, g.roadL));
   if(bed>crownAt(x)-0.4||!(bed>g.yHW+0.35)||inBarrel(x, g.yHW, bed)) continue;
   face.push({x, ys:g.yHW, yb:bed, v:fv, a:0.9});
  }
  if(face.length>1){face.kind='sheet'; segs.push(face);}
  const sheet=[], n=14, v=g.vUp||1;
  const push=(x,ys,yb)=>{
   ys=Math.max(ys, yCap);
   if(x>g.x0+0.4&&x<g.x1-0.4&&yb>crownAt(x)-0.4) return;
   if(!(yb>ys+0.3)||inBarrel(x,ys,yb)) return;
   sheet.push({x, ys, yb, v, a:0.9});
  };
  for(let i=0;i<=n;i++){
   const u=i/n, x=g.roadL+(g.roadR-g.roadL)*u;
   push(x, g.yHW+depth0*0.62*u, g.road);
  }
  const yFace=g.yHW+depth0*0.62;
  for(let i=1;i<=n;i++){
   const u=i/n, x=g.roadR+(g.toeD-g.roadR)*u, bed=groundD(x);
   if(x>g.x0+0.4&&x<g.x1-0.4&&bed>crownAt(x)-0.4) break;
   push(x, yFace+(bed-yFace)*u, bed);
  }
  if(sheet.length>1){sheet.kind='sheet'; segs.push(sheet);}
 }
 if(g.barrel&&g.barrel.length>1){g.barrel.kind='barrel'; segs.push(g.barrel);}
 const right=g.right!=null?g.right:Math.min((g.W||900)-10, Math.max(g.toeD, g.x1)+80);
 const faceD=Math.max(g.x1, g.roadR);
 const dn=[];
 for(let i=0;i<=40;i++){
  const x=faceD+(right-faceD)*i/40, bed=groundD(x);
  if(!(bed>g.yTW+0.6)||inBarrel(x, g.yTW, bed)) continue;
  const t=i/40, fade=t<0.62?1:Math.max(0.2, 1-(t-0.62)/0.38);
  dn.push({x, ys:g.yTW, yb:bed, v:g.vDn||1, a:fade});
 }
 if(dn.length>1){dn.kind='tw'; segs.push(dn);}
 return segs;
}
function endKind(p){const id=(p.inlet&&p.inlet.id)||'', name=(p.inlet&&p.inlet.name)||'';
 if(/mit/.test(id)||/miter/i.test(name)) return 'miter';
 if(/_pr|project/i.test(id)||/project/i.test(name)) return 'project';
 return 'headwall';}
function measure(text, fs){const n=String(text).length; return n*fs*0.62+Math.max(0,n-1)*fs*0.02;}
function hudHtml(p,r,bal,apron,allow){
 const Lu=r.US?'FT':'M', Qu=r.US?'CFS':'M3/S', Vu=r.US?'FT/S':'M/S';
 const q=bal?bal.Qc+bal.Qr:(p.Q!=null?p.Q:r.Q);
 const g=r.g||(r.US?32.2:9.81);
 const Fr=r.yout>0.05?r.Vout/Math.sqrt(g*r.yout):NaN;
 const qr=bal&&bal.Qr?bal.Qr:0;
 const apronCls=apron&&apron.cls?String(apron.cls):(apron&&apron.over?'OVER':'—');
 const num=(k,v,d,u,mark)=>`<span class="v" data-k="${k}" data-n="${isFinite(v)?v:''}" data-d="${d}" data-u="${u||''}">${mark||''}<span class="num">${isFinite(v)?(+v).toFixed(d):'—'}</span>${u?`<small>${u}</small>`:''}</span>`;
 const rows=[
  ['Q',num('Q',q,q>=100?1:2,Qu)],
  ['HW',num('HW',r.EL,2,Lu)],
  ['HW/D',num('HWD',r.HW/r.D,2,'')],
  ['CTRL',`<span class="v">${String(r.control||'').toUpperCase()}</span>`],
  ['VOUT',num('VOUT',r.Vout,2,Vu)],
  ['FR',num('FR',Fr,2,'')],
  ['DC',num('DC',r.dc,2,Lu)],
  ['DN',num('DN',r.yn,2,Lu)],
  ['TW',num('TW',p.twMode==='const'?Math.max(p.twElev,p.invOut):NaN,2,Lu)],
  ['APRON',`<span class="v">${apronCls}</span>`],
  ['QR',num('QR',qr,1,Qu)],
  [p.shape==='circular'?'RISE':'D', num(p.shape==='circular'?'RISE':'D', r.D, 2, Lu, p.shape==='circular'?'<i class="circ" aria-hidden="true"></i>':'')]
 ];
 let chip='PASS', cc='pf-pass';
 if(isFinite(allow)&&r.EL>allow+0.05){chip='FAIL';cc='pf-fail';}
 else if((isFinite(allow)&&r.EL>allow-0.5)||(bal&&bal.over)||r.HW/r.D>1.5){chip='WARN';cc='pf-warn';}
 const sum=`Q ${fx(q)} ${Qu}  →  HW EL ${fx(r.EL)} ${Lu}  ·  ${String(r.control||'').toUpperCase()} CONTROL`;
 return `<p class="pfsum"><span class="pfchip ${cc}">${chip}</span><span class="pfsumt">${sum}</span><svg id="pfspk" class="pfspk" viewBox="0 0 140 26" aria-hidden="true"></svg></p><div class="pfgrid">`+rows.map(([k,v])=>`<div class="kv"><span class="k">${k}</span>${v}</div>`).join('')+'</div>';
}
function buildProfile(p,r,allow,ro,bal){
 const C=lib(), E=embankment(p,r,allow,ro), S=E.S, Y=E.Y, x0=E.x0, x1=E.x1, L=r.US?'ft':'m';
 const zc=E.zc, frame=E.frame, yi=E.yi, yo=E.yo, road=E.road, roadL=E.roadL, roadR=E.roadR, toeU=E.toeU, toeD=E.toeD;
 const ti=Y(p.invIn+r.D), to=Y(p.invOut+r.D);
 const twEl=p.twMode==='const'?Math.max(p.twElev,p.invOut):p.invOut;
 const invAt=x=>p.invIn-(p.invIn-p.invOut)*x/p.length;
 const PX=x=>x0+S.scX*x, PZ=(x,y)=>Y(invAt(x)+Math.min(y,r.D));
 const prof=r.profile||[[0,Math.min(r.D,r.dc)],[p.length,Math.min(r.D,r.yout)]];
 const hglPts=(r.hgl||[]).map(q=>[PX(q[0]), Y(invAt(q[0])+q[1])]);
 const eglPts=(r.hgl||[]).map(q=>[PX(q[0]), Y(invAt(q[0])+q[2])]);
 const hgl=hglPts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
 const egl=eglPts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
 const t=Math.max(4,Math.min(9,r.D*S.scY*0.08));
 const kind=endKind(p);
 const apron=C?C.riprapApron({US:r.US,Q:r.Q,D:r.D,TW:p.twMode==='none'?0:r.TW,yn:r.yn,supercritical:isFinite(r.dc)&&r.yout<r.dc}):{L:r.D*4};
 const apx=Math.max(18,Math.min(120,(apron.L||r.D*4)*S.scX));
 const surf=prof.map(q=>[PX(q[0]), PZ(q[0], q[1])]);
 const bed=prof.map(q=>[PX(q[0]), Y(invAt(q[0]))]);
 const sta=prof.map(q=>q[0]/Math.max(p.length,1e-6));
 const areaAt=y=>{const yy=Math.max(0.05, Math.min(y, r.D)); try{const G=C&&C.geom(p.shape==='circular'?'circular':'box', r.B, r.D, yy); if(G&&G.A>0) return G.A;}catch(e){} return Math.max(r.B||r.D,0.05)*(yy>=r.D-1e-6?r.D:yy);};
 const vel=prof.map(q=>(r.Qhyd||r.Q)/areaAt(q[1]));
 const chain=pts=>pts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
 const water=chain(surf)+' L'+bed.slice().reverse().map(q=>`${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' L')+' Z';
 const barrel=`M${x0} ${yi} L${x1} ${yo} L${x1} ${to} L${x0} ${ti} Z`;
 const partial=prof.some(q=>q[1]<r.D-0.05);
 const Uu=L.toUpperCase();
 let grid='';
 for(let gx=frame.l;gx<frame.r;gx+=40) grid+=`<line x1="${gx}" y1="${frame.t}" x2="${gx}" y2="${frame.b}" stroke="#e7eef5" stroke-opacity=".06" stroke-width="1"/>`;
 for(let gy=frame.t;gy<frame.b;gy+=20) grid+=`<line x1="${frame.l}" y1="${gy}" x2="${frame.r}" y2="${gy}" stroke="#e7eef5" stroke-opacity=".06" stroke-width="1"/>`;
 const emb=`M${toeU} ${yi} L${roadL} ${road} L${roadR} ${road} L${toeD} ${yo} L${x1} ${yo} L${x0} ${yi} Z`;
 let s=`<defs>
  <pattern id="hatch" width="8" height="8" patternUnits="userSpaceOnUse"><path d="M0 8 L8 0 M8 8 L0 0" fill="none" stroke="#e7eef5" stroke-opacity=".16" stroke-width=".45"/></pattern>
  <pattern id="conchatch" width="6" height="6" patternUnits="userSpaceOnUse"><path d="M0 6 L6 0 M6 6 L0 0" fill="none" stroke="#d5dde6" stroke-opacity=".5" stroke-width=".45"/></pattern>
  <pattern id="apronh" width="9" height="8" patternUnits="userSpaceOnUse"><circle cx="2" cy="3" r="1.15" fill="none" stroke="#c5d0dc" stroke-opacity=".55" stroke-width=".6"/><circle cx="6.5" cy="6" r="0.9" fill="none" stroke="#9aa6b2" stroke-opacity=".45" stroke-width=".55"/><path d="M0 8 L3 5" fill="none" stroke="#9aa6b2" stroke-opacity=".35" stroke-width=".45"/></pattern>
  <pattern id="scan" width="900" height="3" patternUnits="userSpaceOnUse"><line x1="0" y1="0" x2="900" y2="0" stroke="#e7eef5" stroke-opacity=".045" stroke-width="1"/></pattern>
  <filter id="wglow" x="-30%" y="-80%" width="160%" height="260%"><feGaussianBlur stdDeviation="1.1" result="b"/><feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>
  <marker id="a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 1.5 L8 5 L0 8.5 Z" fill="#c5d0dc"/></marker>
  <clipPath id="pfframe"><rect x="${frame.l}" y="${frame.t}" width="${frame.r-frame.l}" height="${frame.b-frame.t}"/></clipPath>
  <clipPath id="pfbarrel"><path d="${barrel}"/></clipPath>
 </defs>
 <rect width="${S.W}" height="${S.H}" fill="#0b0d10"/>
 <g clip-path="url(#pfframe)">${grid}
 <path d="${emb}" fill="#14181e"/>
 <path d="${emb}" fill="url(#hatch)"/>
 <path d="M${frame.l} ${yi+6} L${toeU} ${yi} L${x0} ${yi} L${x1} ${yo} L${toeD} ${yo} L${frame.r} ${yo+4} L${frame.r} ${frame.b} L${frame.l} ${frame.b} Z" fill="#10141a"/>
 <path d="M${frame.l} ${yi} L${toeU} ${yi}" fill="none" stroke="#6d7886" stroke-width="1"/>
 <path data-part="embank" d="M${toeU} ${yi} L${roadL} ${road} L${roadR} ${road} L${toeD} ${yo}" fill="none" stroke="#d5dde6" stroke-width="1.1"/>
 <path d="M${toeD} ${yo} L${frame.r} ${yo}" fill="none" stroke="#6d7886" stroke-width="1"/>
 <rect data-part="pave" x="${roadL}" y="${(road-8).toFixed(1)}" width="${Math.max(8,roadR-roadL).toFixed(1)}" height="5.2" fill="#1c2430" stroke="#3a4656" stroke-width="0.5"/>
 <rect x="${roadL}" y="${(road-8).toFixed(1)}" width="${Math.max(8,roadR-roadL).toFixed(1)}" height="2.2" fill="#d5dde6"/>
 <path d="${barrel}" fill="#0b0d10"/>
 <path data-part="water" data-full="${partial?'0':'1'}" d="${water}" clip-path="url(#pfbarrel)" fill="#1cb0d0" fill-opacity=".42"/>
 <g clip-path="url(#pfbarrel)">
  <path d="${hgl}" fill="none" stroke="#9aa6b2" stroke-width="1" stroke-dasharray="5 3"/>
  <path d="${egl}" fill="none" stroke="#e6a23c" stroke-width="1" stroke-dasharray="1.5 2.6"/>
 </g>
 <path data-part="wall" d="M${x0} ${yi+t} L${x1} ${yo+t} M${x0} ${ti-t} L${x1} ${to-t} M${x0} ${ti-t} L${x0} ${yi+t} M${x1} ${to-t} L${x1} ${yo+t}" fill="none" stroke="#9aa6b2" stroke-width="1"/>
 <path data-part="wall" d="M${x0} ${yi} L${x1} ${yo} M${x0} ${ti} L${x1} ${to}" fill="none" stroke="#e7eef5" stroke-width="1.05"/>
 <path data-part="crown" d="M${x0} ${ti} L${x1} ${to}" fill="none" stroke="#9aa6b2" stroke-opacity=".45" stroke-width=".8"/>
 </g>`;
 const hwEnd=Math.max(frame.l+28, x0-36);
 const twEnd=Math.min(frame.r-28, x1+52);
 s+=`<g id="pfskin" filter="url(#wglow)">
  <path d="M${frame.l+8} ${Y(r.EL)} L${hwEnd} ${Y(r.EL)} C${x0-16} ${Y(r.EL)} ${x0-6} ${PZ(0, prof[0][1])} ${x0} ${PZ(0, prof[0][1])}" fill="none" stroke="#3ec6ff" stroke-width="1.25"/>
  <path data-part="ws" d="${chain(surf)}" fill="none" stroke="#3ec6ff" stroke-width="1.35"/>
  <g class="livemotion">${[0.28,0.55,0.78].map((f,i)=>{const pts=surf.map((q,k)=>[q[0]-28, q[1]+(bed[k][1]-q[1])*f]); const dur=(0.9+i*0.38).toFixed(2); return `<path class="streak" style="animation-duration:${dur}s" d="${chain(pts)}" fill="none" stroke="#e7f7ff" stroke-opacity="${(0.35+i*0.1).toFixed(2)}" stroke-width="0.8" stroke-dasharray="8 18" stroke-linecap="round"/>`;}).join('')}</g>
  <path data-part="tw" d="M${x1} ${Y(twEl)} L${twEnd} ${Y(twEl)}" fill="none" stroke="#3ec6ff" stroke-width="1.25"/>
  <g class="livemotion">
   <path class="inletdrop" d="M${(x0-28).toFixed(1)} ${Y(r.EL).toFixed(1)} C${(x0-8).toFixed(1)} ${Y(r.EL).toFixed(1)} ${(x0-4).toFixed(1)} ${PZ(0,prof[0][1]).toFixed(1)} ${(x0+18).toFixed(1)} ${(PZ(0,prof[0][1])+6).toFixed(1)}" fill="none" stroke="#b9ecff" stroke-width="0.8" stroke-dasharray="3 7"/>
   <path class="inletdrop d2" d="M${(x0-22).toFixed(1)} ${(Y(r.EL)+5).toFixed(1)} C${(x0-4).toFixed(1)} ${(Y(r.EL)+4).toFixed(1)} ${x0} ${(PZ(0,prof[0][1])+3).toFixed(1)} ${(x0+26).toFixed(1)} ${(PZ(0,prof[0][1])+8).toFixed(1)}" fill="none" stroke="#b9ecff" stroke-width="0.6" stroke-dasharray="2 8"/>
   ${[0,0.7,1.4].map(d=>`<circle class="twrip" style="animation-delay:${d}s" cx="${twEnd.toFixed(1)}" cy="${Y(twEl).toFixed(1)}" r="7" fill="none" stroke="#3ec6ff" stroke-width="0.7"/>`).join('')}
  </g>
 </g>`;
 function endWall(x, crown, invert, dir){
  const top=crown-16, bot=invert+8;
  const xL=dir<0?x-13:x-1, xR=dir<0?x+1:x+13;
  const slab=`M${xL} ${top} L${xR} ${top} L${xR} ${bot} L${xL} ${bot} Z`;
  const wy=dir<0?-1:1;
  const wings=[
    `M${dir<0?xL:xR} ${crown-2} L${(dir<0?xL:xR)+wy*26} ${crown+16} L${(dir<0?xL:xR)+wy*4} ${crown+8} Z`,
    `M${dir<0?xL:xR} ${invert+2} L${(dir<0?xL:xR)+wy*22} ${invert+14} L${(dir<0?xL:xR)+wy*3} ${invert+6} Z`
  ];
  return {slab, wings, box:{l:Math.min(xL,xL+wy*26)-2, t:top-2, r:Math.max(xR,xR+wy*26)+2, b:bot+2}};
 }
 if(kind==='headwall'){
  const inn=endWall(x0, ti, yi, -1), out=endWall(x1, to, yo, 1);
  s+=`<g data-part="inlet" stroke="#d5dde6" stroke-width="1" fill="url(#conchatch)">
   <path d="${inn.slab}"/>${inn.wings.map(d=>`<path d="${d}"/>`).join('')}
   <path d="${out.slab}"/>${out.wings.map(d=>`<path d="${d}"/>`).join('')}
  </g>`;
 } else if(kind==='miter'){
  s+=`<path data-part="inlet" d="M${x0} ${ti} L${x0-20} ${yi} L${x0} ${yi} Z" fill="url(#conchatch)" stroke="#d5dde6" stroke-width="1"/>`;
 } else {
  s+=`<path data-part="inlet" d="M${x0-12} ${ti} L${x0} ${ti} L${x0} ${yi} L${x0-12} ${yi} Z" fill="url(#conchatch)" stroke="#d5dde6" stroke-width="1"/>`;
 }
 s+=`<path d="M${x1} ${yo} L${Math.min(frame.r-8,x1+apx)} ${yo} L${Math.min(frame.r-8,x1+apx)} ${yo+7} L${x1} ${yo+7} Z" fill="url(#apronh)" stroke="#9aa6b2" stroke-width="1"/>`;
 s+=`<rect data-part="frame" x="${frame.l}" y="${frame.t}" width="${frame.r-frame.l}" height="${frame.b-frame.t}" fill="none" stroke="#8b97a6" stroke-width="1"/>`;
 const placed=[], segs=[], blocks=[];
 const addSeg=(ax,ay,bx,by,pad)=>{if([ax,ay,bx,by].every(isFinite)) segs.push({x1:ax,y1:ay,x2:bx,y2:by,pad:pad==null?2:pad});};
 const addChain=(pts,pad)=>{for(let i=1;i<pts.length;i++) addSeg(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],pad);};
 addSeg(frame.l,yi,toeU,yi,3); addSeg(toeU,yi,roadL,road,3); addSeg(roadL,road-6,roadR,road-6,2); addSeg(roadR,road,toeD,yo,3); addSeg(toeD,yo,frame.r,yo,3);
 addSeg(x1,yo,frame.r,yo,3);
 addSeg(x0,ti,x1,to,2); addSeg(x0,yi,x1,yo,2); addSeg(x0,ti-t,x1,to-t,2);
 addSeg(x1,Y(twEl),twEnd,Y(twEl),2);
 addSeg(frame.l+8,Y(r.EL),hwEnd,Y(r.EL),2);
 addChain(surf,3);
 const bez=(a,b,c,d)=>{const o=[];for(let i=0;i<=8;i++){const u=i/8,v=1-u;o.push([v*v*v*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u*u*u*d[0], v*v*v*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u*u*u*d[1]]);}return o;};
 addChain(bez([hwEnd,Y(r.EL)],[x0-18,Y(r.EL)],[x0-8,PZ(0,prof[0][1])],[x0,PZ(0,prof[0][1])]),2);
 const inBarrel=(x,y)=>{if(x<x0+4||x>x1-4)return false; const f=(x-x0)/(x1-x0); return y>ti+(to-ti)*f+t/2 && y<yi+(yo-yi)*f-t/2;};
 addChain(hglPts.filter(q=>inBarrel(q[0],q[1])),2);
 addChain(eglPts.filter(q=>inBarrel(q[0],q[1])),2);
 if(kind==='headwall'){
  blocks.push({l:x0-40,t:ti-22,r:x0+8,b:yi+16},{l:x1-8,t:to-22,r:x1+42,b:yo+16});
 }
 blocks.push({l:x1-2,t:yo-2,r:Math.min(frame.r-4,x1+apx+2),b:yo+14});
 const FS=12, dimY=336, dimTextY=352, stationY=378, legendY=408;
 const boxOf=(text,x,y,anchor,fs)=>{const w=measure(text,fs); let l=anchor==='end'?x-w:anchor==='middle'?x-w/2:x; return {l,r:l+w,t:y-(fs+1),b:y+3,x,y,anchor,text,fs};};
 const hits=b=>{
  if(b.l<frame.l+4||b.r>frame.r-4||b.t<frame.t+2||b.b>dimY-6) return true;
  for(const q of placed) if(b.l<q.r+3&&b.r>q.l-3&&b.t<q.b+3&&b.b>q.t-3) return true;
  for(const rct of blocks) if(b.l<rct.r&&b.r>rct.l&&b.t<rct.b&&b.b>rct.t) return true;
  for(const g of segs){const n=Math.max(4,Math.ceil(Math.hypot(g.x2-g.x1,g.y2-g.y1)/6)), pad=g.pad;
   for(let i=0;i<=n;i++){const x=g.x1+(g.x2-g.x1)*i/n, y=g.y1+(g.y2-g.y1)*i/n; if(x>=b.l-pad&&x<=b.r+pad&&y>=b.t-pad&&y<=b.b+pad) return true;}}
  return false;
 };
 const fitOrSkip=(text,cands,fs)=>{
  fs=fs||10;
  for(const c of cands){const b=boxOf(text,c.x,c.y,c.anchor||'start',fs); if(!hits(b)){placed.push(b); return b;}}
  return null;
 };
 const fit=(text,cands,fs)=>{
  fs=fs||FS; const tries=[];
  cands.forEach(c=>tries.push(c));
  cands.slice(0,4).forEach(c=>{for(let k=0;k<20;k++) tries.push({x:c.x+((k%5)-2)*14, y:c.y+Math.floor(k/5)*12-8, anchor:c.anchor||'start'});});
  for(const c of tries){const b=boxOf(text,c.x,c.y,c.anchor||'start',fs); if(!hits(b)){placed.push(b); return b;}}
  for(let y=frame.t+28;y<dimY-18;y+=14){const b=boxOf(text,frame.r-12,y,'end',fs); if(!hits(b)){placed.push(b); return b;}}
  const c0=cands[0]||{x:frame.l+16,y:frame.t+28,anchor:'start'};
  const b=boxOf(text,c0.x,c0.y,c0.anchor||'start',fs); placed.push(b); return b;
 };
 const chip=b=>`<rect x="${(b.l-3).toFixed(1)}" y="${(b.t-1).toFixed(1)}" width="${(b.r-b.l+6).toFixed(1)}" height="${(b.b-b.t+3).toFixed(1)}" rx="1.5" fill="#12161c" stroke="#2a3340" stroke-width="0.6"/>`;
 const ink=(b,fill)=>`${chip(b)}<text class="tel" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" text-anchor="${b.anchor}" font-size="${b.fs}" fill="${fill||'#e7eef5'}">${b.text}</text>`;
 const title=boxOf('CULVERT PROFILE // ELEVATION', frame.l+10, 24, 'start', 11); placed.push(title);
 let notes=`<text class="tel" data-part="title" x="${title.x}" y="${title.y}" font-size="11" fill="#9aa6b2">${title.text}</text>`;
 const elevs=[];
 const span=Math.max(S.zmax-S.zmin,1e-6);
 const step=(()=>{const raw=span/4, p10=Math.pow(10,Math.floor(Math.log10(raw))), n=raw/p10; return (n<=1.5?1:n<=3.2?2:n<=7.5?5:10)*p10;})();
 for(let z=Math.ceil(S.zmin/step)*step; z<S.zmax-step*0.15; z+=step){
  const y=Y(z); if(y<title.b+8||y>frame.b-14) continue;
  if(elevs.some(e=>Math.abs(e.y-y)<18)) continue;
  const b=boxOf(fx(z, z>=100?1:2), frame.l-8, y+3, 'end', 10);
  if(b.t<title.t-2&&b.r>title.l) continue;
  elevs.push(b); placed.push(b);
  notes+=`<line x1="${frame.l}" y1="${y.toFixed(1)}" x2="${frame.l+5}" y2="${y.toFixed(1)}" stroke="#8b97a6" stroke-width="1"/>`;
  notes+=`<text class="tel" data-part="elev" x="${b.x}" y="${b.y}" text-anchor="end" font-size="10" fill="#9aa6b2">${b.text}</text>`;
 }
 const stations=[];
 for(let i=0;i<=4;i++){
  const ft=p.length*i/4, x=PX(ft);
  const label=r.US?`${Math.floor(Math.round(ft)/100)}+${String(Math.abs(Math.round(ft))%100).padStart(2,'0')}`:fx(ft,0);
  const b=boxOf(label, x, stationY, 'middle', 10);
  stations.push(b); placed.push(b);
  notes+=`<line x1="${x.toFixed(1)}" y1="${frame.b}" x2="${x.toFixed(1)}" y2="${frame.b+5}" stroke="#8b97a6" stroke-width="1"/>`;
  notes+=`<text class="tel" data-part="sta" x="${b.x.toFixed(1)}" y="${b.y}" text-anchor="middle" font-size="10" fill="#9aa6b2">${label}</text>`;
 }
 let dimText=`L  ${fx(p.length,1)} ${Uu}    S  ${fx(r.S*100)}%    INV  ${fx(p.invIn)}–${fx(p.invOut)}`;
 const vex=`    V:H  ${fx(S.vex,1)}:1`;
 if(measure(dimText+vex,10)<(x1-x0)-8) dimText+=vex;
 const dimB=boxOf(dimText,(x0+x1)/2,dimTextY,'middle',10); placed.push(dimB);
 addSeg(x0,dimY,x1,dimY,2);
 const legend=[{k:'HGL',dash:'6 3',color:'#9aa6b2'},{k:'EGL',dash:'1.4 2.4',color:'#e6a23c'},{k:'dc',dash:'4 3',color:'#3ec6ff'},{k:'dn',dash:'2 3',color:'#c5d0dc'},{k:'WATER',swatch:1,color:'#3ec6ff'}];
 const lg=legend.map(it=>{const lw=it.swatch?12:18, tw=measure(it.k,10); return Object.assign({lw,tw,w:lw+6+tw}, it);});
 const lgGap=18, lgTotal=lg.reduce((s,it)=>s+it.w,0)+lgGap*(lg.length-1);
 let lx=(S.W-lgTotal)/2;
 lg.forEach(it=>{
  const y=legendY, mid=y-3.5, tx=lx+it.lw+6;
  if(it.swatch) notes+=`<rect x="${lx.toFixed(1)}" y="${(mid-3.5).toFixed(1)}" width="12" height="7" fill="#1cb0d0" fill-opacity=".75" stroke="#3ec6ff" stroke-width=".6"/>`;
  else notes+=`<line x1="${lx.toFixed(1)}" x2="${(lx+it.lw).toFixed(1)}" y1="${mid.toFixed(1)}" y2="${mid.toFixed(1)}" stroke="${it.color}" stroke-width="1.5" stroke-dasharray="${it.dash}"/>`;
  const b=boxOf(it.k, tx, y, 'start', 10); placed.push(b);
  notes+=`<text class="tel" data-part="legend" x="${tx.toFixed(1)}" y="${y}" font-size="10" fill="#d5dde6">${it.k}</text>`;
  lx+=it.w+lgGap;
 });
 let allowB=null;
 if(isFinite(allow)){const ax=Math.max(frame.l+70, hwEnd-20), ax2=Math.max(ax+36, x0-16); addSeg(ax,Y(allow),ax2,Y(allow),3);
  allowB=fit(`ALLOW  ${fx(allow)} ${Uu}`,[{x:frame.r-12,y:40,anchor:'end'},{x:frame.r-12,y:56,anchor:'end'},{x:(roadL+roadR)/2,y:Math.max(40,road-18),anchor:'middle'}]);}
 const dLab=fit(`${p.shape==='circular'?'RISE':'D'}  ${fx(r.D)} ${Uu}`,[{x:x0+18,y:Math.max(frame.t+36, ti-16),anchor:'start'},{x:x0+28,y:ti-18,anchor:'start'},{x:frame.r-12,y:78,anchor:'end'}]);
 const twName=p.twMode==='const'?`TW  ${fx(twEl)} ${Uu}`:'TW  FREE';
 const twLab=fit(twName,[{x:twEnd-4,y:Y(twEl)-16,anchor:'end'},{x:twEnd-4,y:Y(twEl)-30,anchor:'end'},{x:frame.r-12,y:Y(twEl)-16,anchor:'end'}]);
 const roadLab=fit(ro?`CREST  ${fx(zc)} ${Uu}`:`ROAD  OFF`,[{x:(roadL+roadR)/2,y:Math.max(frame.t+36,road-16),anchor:'middle'},{x:(roadL+roadR)/2,y:Math.min(dimY-20,road+22),anchor:'middle'}]);
 if(bal&&bal.over){
  const ob=fit(`OVERTOP  ${fx(bal.Qr)} ${r.US?'CFS':'M3/S'}`,[{x:(roadL+roadR)/2,y:Math.max(frame.t+36,Y(r.EL)-12),anchor:'middle'}]);
  notes+=ink(ob,'#e6a23c');
 }
 const dcLine=isFinite(r.dc)?{y:PZ(0,Math.min(r.dc,r.D)),xA:x0+14,xB:x0+52}:null;
 if(dcLine) addSeg(dcLine.xA,dcLine.y,dcLine.xB,dcLine.y,3);
 const dnLine=isFinite(r.yn)?{y1:PZ(0,Math.min(r.yn,r.D)),y2:PZ(p.length,Math.min(r.yn,r.D)),xa:x0+70,xb:x1-80}:null;
 if(dnLine) addSeg(dnLine.xa,dnLine.y1,dnLine.xb,dnLine.y2,3);
 if(r.steep&&r.yout+0.05<r.dc&&!r.jump){
  const text=`DRAWDOWN  ${fx(r.yout)} ${Uu}`;
  const surfAt=x=>{const ft=Math.max(0,Math.min(p.length,(x-x0)/Math.max(S.scX,1e-6))); let d=prof[0][1]; for(let i=1;i<prof.length;i++){if(ft<=prof[i][0]){const a=prof[i-1],bpt=prof[i],u=(ft-a[0])/Math.max(bpt[0]-a[0],1e-9); d=a[1]+(bpt[1]-a[1])*u; break;} d=prof[i][1];} return PZ(ft,d);};
  const crownAt=x=>ti+(to-ti)*(x-x0)/Math.max(x1-x0,1)+t/2+4;
  const invertAt=x=>yi+(yo-yi)*(x-x0)/Math.max(x1-x0,1)-t/2-4;
  const spot=drawdownSpot({x0,x1,text,surf:surfAt,crown:crownAt,invert:invertAt});
  const cands=[spot];
  for(const inset of [120,160,200,250,300,360]) for(const drop of [22,34,46,58]) cands.push({x:x1-inset,y:surfAt(x1-inset)+drop,anchor:'end'});
  let b=null;
  for(const c of cands){const bx=boxOf(text,c.x,c.y,'end',FS); if(bx.r<=x1-52&&bx.l>x0+16&&bx.t>crownAt((bx.l+bx.r)/2)+2&&bx.b<invertAt((bx.l+bx.r)/2)-2&&bx.t>surfAt(Math.min(bx.r,x1-8))+4&&!hits(bx)){placed.push(bx); b=bx; break;}}
  if(!b){const bx=boxOf(text,Math.min(spot.x,x1-70),spot.y,'end',FS); if(bx.r>x1-52){const dx=bx.r-(x1-52); bx.x-=dx; bx.l-=dx; bx.r-=dx;} if(!hits(bx)){placed.push(bx); b=bx;}}
  if(b) notes+=ink(b,'#3ec6ff');
 }
 if(dcLine){
  const y=dcLine.y, xA=dcLine.xA, xB=dcLine.xB;
  const text=`DC  ${fx(r.dc)} ${Uu}`, cands=[];
  for(let yy=frame.t+40; yy<Math.min(Y(r.EL)-8, ti-8); yy+=8) cands.push({x:frame.l+16,y:yy,anchor:'start'});
  cands.push({x:x0+70,y:Math.max(frame.t+40, ti+18),anchor:'start'});
  const b=fit(text,cands);
  notes+=`<line x1="${xA}" x2="${xB}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#3ec6ff" stroke-dasharray="4 3" stroke-width="1"/>`+ink(b,'#3ec6ff');
 }
 if(dnLine){
  const y1=dnLine.y1, y2=dnLine.y2, xa=dnLine.xa, xb=dnLine.xb;
  const text=`DN  ${fx(r.yn)} ${Uu}`, cands=[];
  for(const f of [0.22,0.35,0.5,0.68]){
   const x=xa+(xb-xa)*f, yy=y1+(y2-y1)*f;
   cands.push({x,y:Math.min(yy+36, dimY-18),anchor:'middle'},{x,y:Math.max(yy-18, ti+16),anchor:'middle'});
  }
  const b=fit(text,cands);
  notes+=`<line x1="${xa}" x2="${xb}" y1="${y1.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#c5d0dc" stroke-dasharray="2 3" stroke-width="1"/>`+ink(b,'#e7eef5');
 }
 if(r.jump){
  const jx=PX(r.jump.x), yA=PZ(r.jump.x,r.jump.y1), yB=PZ(r.jump.x,r.jump.y2);
  addSeg(jx,Math.min(yA,yB),jx,Math.max(yA,yB),2);
  const text=`JUMP  ${fx(r.jump.x)} ${Uu}`;
  const b=fit(text,[{x:jx-10,y:Math.min(yA,yB)-10,anchor:'end'},{x:jx+10,y:Math.min(yA,yB)-10,anchor:'start'}]);
  notes+=`<path d="M${jx.toFixed(1)} ${yA.toFixed(1)} Q${(jx+16).toFixed(1)} ${((yA+yB)/2).toFixed(1)} ${jx.toFixed(1)} ${yB.toFixed(1)}" fill="#c0392b" opacity=".28" stroke="#c0392b" stroke-width="1.2"/>`+ink(b,'#e6a23c');
 }
 const ripText=`APRON  ${fx(apron.L,0)} ${Uu}`;
 const rip=fit(ripText,[
  {x:Math.min(frame.r-12, x1+apx/2), y:Math.max(yo-14, frame.t+40), anchor:'middle'},
  {x:Math.min(frame.r-12, x1+Math.min(apx,70)), y:yo-16, anchor:'end'},
  {x:frame.r-12, y:Math.min(dimY-18, yo-8), anchor:'end'}
 ]);
 notes+=ink(rip,'#c5d0dc');
 const invInB=fitOrSkip(`IN ${fx(p.invIn)}`,[{x:x0-16,y:yi+22,anchor:'end'},{x:frame.l+8,y:yi+20,anchor:'start'},{x:x0+8,y:yi-14,anchor:'start'}],10);
 if(invInB) notes+=ink(invInB,'#c5d0dc');
 const invOutB=fitOrSkip(`OUT ${fx(p.invOut)}`,[{x:x1+8,y:yo+20,anchor:'start'},{x:x1-8,y:yo-16,anchor:'end'},{x:frame.r-12,y:yo+18,anchor:'end'}],10);
 if(invOutB) notes+=ink(invOutB,'#c5d0dc');
 const slopeB=fitOrSkip(`${fx(r.S*100)}%`,[{x:(x0+x1)/2,y:Math.min(yi,yo)-14,anchor:'middle'},{x:x0+80,y:yi-12,anchor:'start'}],10);
 if(slopeB) notes+=`<g data-part="slope"><line x1="${(slopeB.l-14).toFixed(1)}" y1="${(slopeB.y-3).toFixed(1)}" x2="${(slopeB.l-2).toFixed(1)}" y2="${(slopeB.y-1).toFixed(1)}" stroke="#c5d0dc" stroke-width="0.7" marker-end="url(#a)"/>${ink(slopeB,'#c5d0dc')}</g>`;
 function tagEnd(text, q, color){
  if(!q) return;
  const b=fitOrSkip(text,[{x:q[0]+10,y:q[1]-2,anchor:'start'},{x:q[0]-10,y:q[1]-2,anchor:'end'},{x:q[0]+10,y:q[1]+14,anchor:'start'},{x:q[0]-10,y:q[1]+14,anchor:'end'}],11);
  if(b) notes+=ink(b,color);
 }
 if(hglPts.length) tagEnd('HGL', hglPts[hglPts.length-1], '#c5d0dc');
 if(eglPts.length) tagEnd('EGL', eglPts[eglPts.length-1], '#e6a23c');
 const depthAir=Math.min(r.D, isFinite(r.yout)?r.yout:prof[prof.length-1][1]);
 const air=r.D-depthAir;
 if(air>0.15){
  const line1='AIR GAP', line2=`${fx(air)} ${Uu}`, fsA=10;
  const wA=Math.max(measure(line1,fsA), measure(line2,fsA))+8, hA=fsA*2+8;
  const crownAt=x=>ti+(to-ti)*(x-x0)/Math.max(x1-x0,1);
  const offSlope=b=>{
   const n=100, pad=10;
   for(let i=0;i<=n;i++){
    const u=i/n, x=roadR+(toeD-roadR)*u, y=road+(yo-road)*u;
    if(x>=b.l-pad&&x<=b.r+pad&&y>=b.t-pad&&y<=b.b+pad) return false;
   }
   return true;
  };
  let ab=null;
  for(const dx of [12,20,30,42]){
   for(const lift of [14,20,28]){
    const x=x1-dx, bottom=crownAt(x)-t-lift;
    const b={l:x-wA,r:x,t:bottom-hA,b:bottom,x,y:bottom-3,anchor:'end',text:`${line1} ${line2}`,fs:fsA};
    if(offSlope(b)&&!hits(b)){ab=b; placed.push(b); break;}
   }
   if(ab) break;
  }
  if(ab) notes+=chip(ab)+`<text class="tel" x="${ab.r.toFixed(1)}" y="${(ab.t+fsA+1).toFixed(1)}" text-anchor="end" font-size="${fsA}" fill="#9aa6b2">${line1}</text><text class="tel" x="${ab.r.toFixed(1)}" y="${(ab.b-4).toFixed(1)}" text-anchor="end" font-size="${fsA}" fill="#9aa6b2">${line2}</text>`;
 }
 const barFt=r.US?20:5, barPx=Math.max(28, Math.min(90, barFt*S.scX)), barX=70, barY=394;
 const barT=`${barFt} ${Uu}`, barB=boxOf(barT, barX+barPx/2, barY-8, 'middle', 9);
 const barHit=placed.some(q=>barB.l<q.r+2&&barB.r>q.l-2&&barB.t<q.b+2&&barB.b>q.t-2);
 if(!barHit&&barB.l>54&&barB.r<x0-10&&barB.b<S.H-4){placed.push(barB); notes+=`<g data-part="scale"><line x1="${barX}" x2="${(barX+barPx).toFixed(1)}" y1="${barY}" y2="${barY}" stroke="#c5d0dc" stroke-width="1"/><line x1="${barX}" x2="${barX}" y1="${barY-3}" y2="${barY+3}" stroke="#c5d0dc" stroke-width="1"/><line x1="${(barX+barPx).toFixed(1)}" x2="${(barX+barPx).toFixed(1)}" y1="${barY-3}" y2="${barY+3}" stroke="#c5d0dc" stroke-width="1"/>${ink(barB,'#c5d0dc')}</g>`;}
 const x50=PX(p.length*0.25), crown50=ti+(to-ti)*0.25;
 const flowB=fitOrSkip('FLOW',[{x:x50,y:crown50-20,anchor:'middle'},{x:x50,y:crown50-36,anchor:'middle'},{x:(frame.l+x0)/2,y:Math.min(yi-8,(Y(r.EL)+yi)/2),anchor:'middle'}],11);
 if(flowB) notes+=`<g data-part="flowarrow"><line x1="${(flowB.l-18).toFixed(1)}" y1="${(flowB.y-4).toFixed(1)}" x2="${(flowB.l-3).toFixed(1)}" y2="${(flowB.y-4).toFixed(1)}" stroke="#3ec6ff" stroke-width="0.8" marker-end="url(#a)"/>${ink(flowB,'#3ec6ff')}</g>`;
 const twGap=twLab.b<Y(twEl)-4&&twLab.r<frame.r-16;
 if(twGap) notes+=`<line x1="${Math.min(twEnd, twLab.r).toFixed(1)}" y1="${(twLab.b+1).toFixed(1)}" x2="${Math.min(twEnd, twLab.r).toFixed(1)}" y2="${(Y(twEl)-1).toFixed(1)}" stroke="#3ec6ff" stroke-width="0.7"/>`;
 notes+=ink(twLab,'#3ec6ff')+ink(dLab,'#c5d0dc')+ink(roadLab,'#c5d0dc');
 if(allowB) notes+=`<line data-part="allow" x1="${Math.max(frame.l+70, hwEnd-20)}" x2="${Math.max(frame.l+106, x0-16)}" y1="${Y(allow)}" y2="${Y(allow)}" stroke="#e6a23c" stroke-dasharray="5 3" stroke-width="1"/>`+ink(allowB,'#e6a23c');
 const axis=`<line x1="${frame.l}" y1="${frame.t}" x2="${frame.l}" y2="${frame.b}" stroke="#8b97a6" stroke-width="1"/>`;
 const sweep=`<g class="sweepcur" style="--run:${(x1-x0).toFixed(1)}px"><line x1="${x0}" y1="${frame.t+4}" x2="${x0}" y2="${frame.b-4}" stroke="#3ec6ff" stroke-width="0.6" stroke-opacity=".8"/></g>`;
 s+=`<rect class="scanveil" x="${frame.l}" y="${frame.t}" width="${frame.r-frame.l}" height="${frame.b-frame.t}" fill="url(#scan)" pointer-events="none"/>
 <g id="pfdim"><line data-part="length" x1="${x0}" y1="${dimY}" x2="${x1}" y2="${dimY}" stroke="#c5d0dc" stroke-width="0.8" marker-end="url(#a)" marker-start="url(#a)"/>
 <text class="tel" data-part="dim" x="${dimB.x.toFixed(1)}" y="${dimB.y.toFixed(1)}" text-anchor="middle" font-size="10" fill="#c5d0dc">${dimText}</text></g>
 ${axis}${sweep}<g id="pfnotes">${notes}</g>`;
 const probe={W:S.W,H:S.H,x0,x1,length:p.length,zmin:S.zmin,zmax:S.zmax,D:r.D,US:!!r.US,g:r.g||(r.US?32.2:9.81),Q:r.Qhyd||r.Q,B:r.B||r.D,shape:p.shape,prof,invIn:p.invIn,invOut:p.invOut};
 return {svg:s, hud:hudHtml(p,r,bal,apron,allow), texts:placed, segs, W:S.W, H:S.H, fs:FS, frame, probe,
  vis:{EL:r.EL,HW:r.HW,yout:r.yout,profile:r.profile,hgl:r.hgl,invIn:p.invIn,invOut:p.invOut,TW:r.TW},
  flow:{vbW:S.W,vbH:S.H,surf,bed,sta,vel,jumpU:r.jump?r.jump.x/Math.max(p.length,1e-6):null}};
}
let morphRAF=0, shown=null, goal=null, morphStamp=0;
function cloneVis(p,r){return {p:{invIn:p.invIn,invOut:p.invOut,length:p.length}, r:{EL:r.EL,HW:r.HW,yout:r.yout,Vout:r.Vout,profile:(r.profile||[]).map(q=>q.slice()),hgl:(r.hgl||[]).map(q=>q.slice())}};}
function resample(series, n){
 if(!series||series.length<2) return series||[];
 const x0=series[0][0], x1=series[series.length-1][0], out=[];
 for(let i=0;i<n;i++){
  const x=x0+(x1-x0)*i/Math.max(n-1,1);
  let a=series[0], b=series[series.length-1];
  for(let k=1;k<series.length;k++){if(x<=series[k][0]){a=series[k-1]; b=series[k]; break;}}
  const u=(x-a[0])/Math.max(b[0]-a[0],1e-9), row=[x];
  for(let c=1;c<Math.max(a.length,b.length);c++) row.push((a[c]==null?b[c]:a[c])+((b[c]==null?a[c]:b[c])-(a[c]==null?b[c]:a[c]))*u);
  out.push(row);
 }
 return out;
}
function mixVis(a,b,t,p,r){
 const pp=Object.assign({}, p, {invIn:a.p.invIn+(b.p.invIn-a.p.invIn)*t, invOut:a.p.invOut+(b.p.invOut-a.p.invOut)*t});
 const rr=Object.assign({}, r, {EL:a.r.EL+(b.r.EL-a.r.EL)*t, HW:a.r.HW+(b.r.HW-a.r.HW)*t, yout:a.r.yout+(b.r.yout-a.r.yout)*t, Vout:a.r.Vout+(b.r.Vout-a.r.Vout)*t});
 if(a.r.profile&&b.r.profile&&a.r.profile.length>1&&b.r.profile.length>1){
  const n=Math.max(a.r.profile.length, b.r.profile.length), A=resample(a.r.profile,n), B=resample(b.r.profile,n);
  rr.profile=B.map((q,i)=>[q[0], A[i][1]+(q[1]-A[i][1])*t]);
 }
 if(a.r.hgl&&b.r.hgl&&a.r.hgl.length>1&&b.r.hgl.length>1){
  const n=Math.max(a.r.hgl.length, b.r.hgl.length), A=resample(a.r.hgl,n), B=resample(b.r.hgl,n);
  rr.hgl=B.map((q,i)=>q.map((v,c)=>c?A[i][c]+(v-A[i][c])*t:v));
 }
 return {p:pp,r:rr};
}
function paintHud(html){
 const hud=document.getElementById('pfhud'); if(!hud) return;
 const prev=hud._nums||{}, next={};
 hud.innerHTML=html;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('still');
 hud.querySelectorAll('[data-n]').forEach(el=>{
  const k=el.dataset.k, to=+el.dataset.n, d=+el.dataset.d||2; next[k]=to;
  const num=el.querySelector('.num'); if(!num||!isFinite(to)) return;
  const from=prev[k];
  if(reduce||!isFinite(from)||Math.abs(from-to)<0.015){num.textContent=to.toFixed(d); return;}
  const t0=performance.now();
  const step=now=>{const u=Math.min(1,(now-t0)/320), e=1-Math.pow(1-u,3); num.textContent=(from+(to-from)*e).toFixed(d); if(u<1) requestAnimationFrame(step);};
  requestAnimationFrame(step);
 });
 hud._nums=next;
}
function commitProfile(built){
 const svg=document.getElementById('profile'); if(!svg) return built;
 if(built.vis) window.CulvertFrame=built.vis;
 svg.setAttribute('viewBox', `0 0 ${PW} ${PH}`);
 svg.innerHTML=built.svg;
 svg._flow=built.flow;
 svg._probe=built.probe;
 const o=svg._anno;
 if(o){
  const skin=svg.querySelector('#pfskin'), notes=svg.querySelector('#pfnotes');
  while(o.firstChild) o.removeChild(o.firstChild);
  if(skin) o.appendChild(skin);
  if(notes) o.appendChild(notes);
 }
 paintHud(built.hud);
 return built;
}
function drawProfile(p,r,allow,ro,bal){
 const built=buildProfile(p,r,allow,ro,bal);
 if(typeof document==='undefined') return built;
 const svg=document.getElementById('profile');
 if(!svg) return built;
 const reduce=matchMedia('(prefers-reduced-motion: reduce)').matches||document.body.classList.contains('still');
 const vis=cloneVis(p,r);
 goal={p,r,allow,ro,bal,vis};
 if(reduce||!shown){cancelAnimationFrame(morphRAF); morphRAF=0; shown=vis; return commitProfile(built);}
 if(!morphRAF){morphStamp=performance.now(); morphRAF=requestAnimationFrame(morphStep);}
 return built;
}
function morphStep(now){
 morphRAF=0;
 if(!goal||!shown) return;
 const dt=Math.max(0, Math.min(48, now-morphStamp));
 morphStamp=now;
 const k=1-Math.exp(-dt/150);
 const mixed=mixVis(shown, goal.vis, k, goal.p, goal.r);
 const err=Math.abs(mixed.r.EL-goal.vis.r.EL)+Math.abs((mixed.r.yout||0)-(goal.vis.r.yout||0));
 shown=err<0.03?mixVis(shown, goal.vis, 1, goal.p, goal.r):mixed;
 commitProfile(buildProfile(Object.assign({}, goal.p, shown.p), shown.r, goal.allow, goal.ro, goal.bal));
 if(err>=0.03) morphRAF=requestAnimationFrame(morphStep);
}
function drawX(p,r){
 const W=300,H=320, barrels=r.crossing?r.crossing.parts:(null);
 const list=barrels?barrels.map(pt=>({B:pt.r?pt.r.B:r.B,D:pt.r?pt.r.D:r.D,shape:pt.r&&pt.r.B!==pt.r.D?'box':'circular',HW:pt.HW,Q:pt.Q})):null;
 const N=list?list.length:(r.N||1);
 const Bs=list?list.map(b=>b.B):Array(N).fill(r.B), Ds=list?list.map(b=>b.D):Array(N).fill(r.D);
 const gap0=Math.max.apply(null,Bs)*0.28, totW=Bs.reduce((s,b)=>s+b,0)+(N-1)*gap0, maxD=Math.max.apply(null,Ds);
 const sc=Math.min(250/Math.max(totW,1e-6),190/Math.max(maxD,1e-6)), yb=250;
 let x=(W-totW*sc)/2, hw0=Math.min((list?list[0].HW:r.HW), maxD*1.5)*sc;
 let s=`<rect width="${W}" height="${H}" fill="#e7eef2"/><rect x="0" y="${yb-hw0}" width="${W}" height="${hw0}" fill="#8ec8ef" opacity=".28"/>`;
 const metal=p.material==='cmp'||p.material==='spiral';
 for(let k=0;k<N;k++){const B=Bs[k]*sc, Dh=Ds[k]*sc, hw=Math.min((list?list[k].HW:r.HW),Ds[k]*1.5)*sc, wall=Math.max(3,Dh*0.08);
  if((list?list[k].shape:p.shape)==='box'||(!list&&p.shape==='box')){
   s+=`<rect x="${x-wall}" y="${yb-Dh-wall}" width="${B+2*wall}" height="${Dh+wall}" fill="${metal?'#b7bcc2':'#c5c8cc'}" stroke="#333"/>
    <rect x="${x}" y="${yb-Dh}" width="${B}" height="${Dh}" fill="#f4f7f8" stroke="#333"/>
    <rect x="${x}" y="${yb-Math.min(hw,Dh)}" width="${B}" height="${Math.min(hw,Dh)}" fill="#4a90d9" opacity=".55"/>`;
  } else {
   s+=`<circle cx="${x+B/2}" cy="${yb-Dh/2}" r="${Dh/2+wall}" fill="${metal?'#b7bcc2':'#d5d8dc'}" stroke="#333"/>
    <circle cx="${x+B/2}" cy="${yb-Dh/2}" r="${Dh/2}" fill="#f4f7f8" stroke="#333"/>
    <clipPath id="w${k}"><circle cx="${x+B/2}" cy="${yb-Dh/2}" r="${Dh/2-0.5}"/></clipPath>
    <rect clip-path="url(#w${k})" x="${x}" y="${yb-Math.min(hw,Dh)}" width="${B}" height="${Dh}" fill="#4a90d9" opacity=".6"/>`;
   if(metal) s+=`<circle cx="${x+B/2}" cy="${yb-Dh/2}" r="${Dh/2-2}" fill="none" stroke="#6d737a" stroke-width="1.2" stroke-dasharray="2 2"/>`;
  }
  x+=B+gap0*sc;}
 s+=`<line x1="8" x2="${W-8}" y1="${yb-(list?list[0].HW:r.HW)*sc}" y2="${yb-(list?list[0].HW:r.HW)*sc}" stroke="#0c3f73" stroke-width="1.5"/>
  <text x="8" y="${yb-(list?list[0].HW:r.HW)*sc-4}" font-size="16" fill="#0c3f73">HW ${fx(list?list[0].HW:r.HW)}</text>
  <text x="${W/2}" y="${yb+28}" text-anchor="middle" font-size="16">${N} barrel${N>1?'s':''} · ${metal?'corrugated metal':'concrete'} · wall shown schematically</text>`;
 document.getElementById('xsec').innerHTML=s;
}
function drawdownSpot(g){
 const text=g.text, w=Math.ceil(text.length*6.9)+2;
 const box=(x,y)=>{const l=x-w-2; return {l,r:l+w+4,t:y-15,b:y+4,x,y,anchor:'end'};};
 const wing=g.x1-52;
 for(const inset of [110,150,190,240,280]){
  const x=g.x1-inset;
  for(const drop of [28,40,52]){
   const y=g.surf(x)+drop, b=box(x,y);
   if(b.r<=wing&&b.l>g.x0+16&&b.t>g.crown(b.r)+2&&b.b<g.invert(b.l)-2&&b.t>g.surf(b.r)+6) return {x,y,anchor:'end',l:b.l,r:b.r,t:b.t,b:b.b};
  }
 }
 const x=g.x1-160, y=g.surf(x)+36, b=box(x,y);
 return {x,y,anchor:'end',l:b.l,r:Math.min(b.r,wing),t:b.t,b:b.b};
}
if(typeof window!=='undefined'){window.drawProfile=drawProfile; window.drawX=drawX; window.CulvertLabels={drawdownSpot, alignFrame, embankment, liveWater};}
if(typeof module!=='undefined'&&module.exports) module.exports={drawdownSpot, buildProfile, scene, alignFrame, embankment, liveWater, mixVis};
})();
