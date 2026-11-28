/* Engineering profile and inlet section. Elevations and the barrel length use the computed geometry.
   The embankment side slope is the drawing input fillZ (default 3H:1V) and is not a hydraulic coefficient.
   Wall thickness is drawn at about 8% of the rise so the material reads; it is not a structural design thickness. */
(function(){
const fx=(x,d)=>isFinite(x)?(+x).toFixed(d==null?2:d):'—';
function scene(p,r,allow,ro){
 const zc=ro?C.crestMin(ro):p.invIn+r.D*1.6;
 const zmin=Math.min(p.invOut,p.invIn)-r.D*0.85, zmax=Math.max(r.EL,isFinite(allow)?allow:-1e9,p.invIn+r.D*1.8,zc)+r.D*0.35;
 const W=900,H=340,x0=200,x1=700;
 const Y=z=>H-30-(z-zmin)/(zmax-zmin)*(H-60);
 const scX=(x1-x0)/Math.max(p.length,1e-6), scY=(H-60)/Math.max(zmax-zmin,1e-6);
 return {zc,zmin,zmax,W,H,x0,x1,Y,scX,scY,vex:scY/scX};
}
function endKind(p){const id=(p.inlet&&p.inlet.id)||'', name=(p.inlet&&p.inlet.name)||'';
 if(/mit/.test(id)||/miter/i.test(name)) return 'miter';
 if(/_pr|project/i.test(id)||/project/i.test(name)) return 'project';
 return 'headwall';}
function drawProfile(p,r,allow,ro,bal){
 const S=scene(p,r,allow,ro), Y=S.Y, x0=S.x0, x1=S.x1, L=r.US?'ft':'m';
 const fillZ=Math.max(0.5,+p.fillZ||3), zc=S.zc;
 const yi=Y(p.invIn), yo=Y(p.invOut), ti=Y(p.invIn+r.D), to=Y(p.invOut+r.D), road=Y(zc);
 const twEl=p.twMode==='const'?Math.max(p.twElev,p.invOut):p.invOut;
 const invAt=x=>p.invIn-(p.invIn-p.invOut)*x/p.length;
 const PX=x=>x0+S.scX*x, PZ=(x,y)=>Y(invAt(x)+Math.min(y,r.D));
 const prof=r.profile||[[0,Math.min(r.D,r.dc)],[p.length,Math.min(r.D,r.yout)]];
 const ws=prof.map((q,i)=>`${i?'L':'M'}${PX(q[0]).toFixed(1)} ${PZ(q[0],q[1]).toFixed(1)}`).join(' ');
 const hglPts=(r.hgl||[]).map(q=>[PX(q[0]), Y(invAt(q[0])+q[1])]);
 const eglPts=(r.hgl||[]).map(q=>[PX(q[0]), Y(invAt(q[0])+q[2])]);
 const hgl=hglPts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
 const egl=eglPts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
 const t=Math.max(3.5,Math.min(12,r.D*S.scY*0.08));
 const kind=endKind(p), metal=p.material==='cmp'||p.material==='spiral'||/cmp|m_/.test((p.inlet&&p.inlet.id)||'');
 const Lr=ro&&ro.Lr?ro.Lr:(r.US?40:12);
 let roadL=x0+Math.max(24,(x1-x0-Lr*S.scX)/2), roadR=Math.min(x1-8,roadL+Lr*S.scX);
 if(roadR-roadL<36){roadL=x0+70; roadR=x1-70;}
 const upRun=fillZ*(zc-p.invIn)*S.scX, dnRun=fillZ*(zc-p.invOut)*S.scX;
 const toeU=Math.max(28,roadL-upRun), toeD=Math.min(872,roadR+dnRun);
 const apron=C.riprapApron({US:r.US,Q:r.Q,D:r.D,TW:p.twMode==='none'?0:r.TW,yn:r.yn,supercritical:isFinite(r.dc)&&r.yout<r.dc});
 const apx=Math.max(18,Math.min(160,(apron.L||r.D*4)*S.scX));
 const copeU=Math.max(ti-8, road+16), copeD=Math.max(to-8, road+16);
 const surf=prof.map(q=>[PX(q[0]), PZ(q[0], q[1])]);
 const bed=prof.map(q=>[PX(q[0]), Y(invAt(q[0]))]);
 const sta=prof.map(q=>q[0]/Math.max(p.length,1e-6));
 const areaAt=y=>{const yy=Math.max(0.05, Math.min(y, r.D)); try{const G=C.geom(p.shape==='circular'?'circular':'box', r.B, r.D, yy); if(G&&G.A>0) return G.A;}catch(e){} return Math.max(r.B||r.D,0.05)*(yy>=r.D-1e-6?r.D:yy);};
 const vel=prof.map(q=>(r.Qhyd||r.Q)/areaAt(q[1]));
 const chain=pts=>pts.map((q,i)=>`${i?'L':'M'}${q[0].toFixed(1)} ${q[1].toFixed(1)}`).join(' ');
 const barrel=`M${x0} ${yi} L${x1} ${yo} L${x1} ${to} L${x0} ${ti} Z`;
 let grid='';
 for(let gx=40;gx<S.W;gx+=40) grid+=`<line x1="${gx}" y1="6" x2="${gx}" y2="${S.H-6}" stroke="#e7eef5" stroke-opacity=".07" stroke-width="1"/>`;
 for(let gy=20;gy<S.H;gy+=20) grid+=`<line x1="6" y1="${gy}" x2="${S.W-6}" y2="${gy}" stroke="#e7eef5" stroke-opacity=".07" stroke-width="1"/>`;
 const emb=`M0 ${yi} L${x0} ${yi} L${x0} ${copeU} L${roadL} ${road} L${roadR} ${road} L${x1} ${copeD} L${x1} ${yo} L${S.W} ${yo} L${S.W} ${S.H} L0 ${S.H} Z`;
 let s=`<defs>
  <pattern id="hatch" width="7" height="7" patternUnits="userSpaceOnUse"><path d="M0 7 L7 0" fill="none" stroke="#e7eef5" stroke-opacity=".16" stroke-width=".6"/></pattern>
  <pattern id="apronh" width="5" height="5" patternUnits="userSpaceOnUse"><path d="M0 5 L5 0" fill="none" stroke="#9aa6b2" stroke-opacity=".35" stroke-width=".6"/></pattern>
  <marker id="a" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="4" markerHeight="4" orient="auto-start-reverse"><path d="M0 1.5 L8 5 L0 8.5 Z" fill="#c5d0dc"/></marker>
  <clipPath id="pfbarrel"><path d="${barrel}"/></clipPath>
 </defs>
 <rect width="${S.W}" height="${S.H}" fill="#0b0d10"/>
 ${grid}
 <path d="${emb}" fill="#14181e"/>
 <path d="${emb}" fill="url(#hatch)"/>
 <path d="M0 ${yi+6} L${x0} ${yi} L${x1} ${yo} L${S.W} ${yo+4} L${S.W} ${S.H} L0 ${S.H} Z" fill="#10141a"/>
 <path d="M0 ${yi} L${x0} ${yi} M${x0} ${copeU} L${roadL} ${road} L${roadR} ${road} L${x1} ${copeD} M${x1} ${yo} L${S.W} ${yo}" fill="none" stroke="#d5dde6" stroke-width="1"/>
 <line x1="${roadL}" x2="${roadR}" y1="${road-3}" y2="${road-3}" stroke="#9aa6b2" stroke-width="1"/>`;
 if(bal&&bal.over){const yE=Y(r.EL);s+=`<path d="M${roadL} ${yE} L${roadR} ${Math.min(road-1,(yE+road)/2)} L${roadR} ${road} L${roadL} ${road} Z" fill="#e6a23c" opacity=".28"/>
  <text class="tel" x="${(roadL+roadR)/2}" y="${Math.max(16,yE-8)}" text-anchor="middle" fill="#e6a23c">OVERTOP  ${fx(bal.Qr)} ${r.US?'CFS':'M3/S'}</text>`;}
 s+=`<path d="${barrel}" fill="#0c1014"/>
 <g clip-path="url(#pfbarrel)">
  <path d="${hgl}" fill="none" stroke="#9aa6b2" stroke-width="1" stroke-dasharray="5 3"/>
  <path d="${egl}" fill="none" stroke="#e6a23c" stroke-width="1" stroke-dasharray="2 3"/>
 </g>
 <g id="pfskin">
  <path d="M168 ${Y(r.EL)} L${Math.max(168,x0-36)} ${Y(r.EL)} C${x0-16} ${Y(r.EL)} ${x0-8} ${PZ(0, prof[0][1])} ${x0} ${PZ(0, prof[0][1])}" fill="none" stroke="#3ec6ff" stroke-width="1.25"/>
  <path data-part="ws" d="${chain(surf)}" fill="none" stroke="#3ec6ff" stroke-width="1.25"/>
 </g>
 <path data-part="barrel" d="M${x0} ${yi} L${x1} ${yo} M${x0} ${ti} L${x1} ${to}" fill="none" stroke="#e7eef5" stroke-width="1.15"/>`;
 if(kind==='headwall') s+=`<g data-part="inlet" fill="none" stroke="#d5dde6" stroke-width="1">
  <path d="M${x0-10} ${ti-16} L${x0+6} ${ti-16} L${x0+6} ${yi+6} L${x0-10} ${yi+6} Z"/>
  <path d="M${x0-8} ${ti-4} L${x0-26} ${ti+14}"/>
  <path d="M${x0+4} ${ti-4} L${x0+20} ${ti+14}"/>
  <path d="M${x1-6} ${to-16} L${x1+10} ${to-16} L${x1+10} ${yo+6} L${x1-6} ${yo+6} Z"/>
  <path d="M${x1-4} ${to-4} L${x1-22} ${to+14}"/>
  <path d="M${x1+8} ${to-4} L${x1+24} ${to+14}"/>
 </g>`;
 else if(kind==='miter') s+=`<path data-part="inlet" d="M${x0} ${ti} L${x0-18} ${yi} L${x0} ${yi} Z" fill="none" stroke="#d5dde6" stroke-width="1"/>`;
 else s+=`<path data-part="inlet" d="M${x0} ${ti} L${x0-14} ${ti} L${x0-14} ${yi} L${x0} ${yi}" fill="none" stroke="#d5dde6" stroke-width="1"/>`;
 s+=`<path data-part="tw" d="M${x1} ${Y(twEl)} L${S.W-16} ${Y(twEl)}" fill="none" stroke="#3ec6ff" stroke-width="1.25"/>
 <path d="M${x1} ${yo} L${x1+apx} ${yo} L${x1+apx} ${yo+8} L${x1} ${yo+8} Z" fill="url(#apronh)" stroke="#9aa6b2" stroke-width="1"/>`;
 const placed=[], segs=[], blocks=[];
 const addSeg=(ax,ay,bx,by,pad)=>{if([ax,ay,bx,by].every(isFinite)) segs.push({x1:ax,y1:ay,x2:bx,y2:by,pad:pad==null?2:pad});};
 const addChain=(pts,pad)=>{for(let i=1;i<pts.length;i++) addSeg(pts[i-1][0],pts[i-1][1],pts[i][0],pts[i][1],pad);};
 addSeg(0,yi,x0,yi,3); addSeg(x1,yo,S.W,yo,3);
 addSeg(x0,copeU,roadL,road,3); addSeg(roadL,road-12,roadR,road-12,2); addSeg(roadR,road,x1,copeD,3);
 addSeg(x0,ti,x1,to,t/2+1); addSeg(x0,yi,x1,yo,t/2+1);
 addSeg(x1,Y(twEl),S.W-16,Y(twEl),2);
 addSeg(16,Y(r.EL),Math.max(16,x0-48),Y(r.EL),2);
 addChain(surf,2);
 const bez=(a,b,c,d)=>{const o=[];for(let i=0;i<=8;i++){const u=i/8,v=1-u;o.push([v*v*v*a[0]+3*v*v*u*b[0]+3*v*u*u*c[0]+u*u*u*d[0], v*v*v*a[1]+3*v*v*u*b[1]+3*v*u*u*c[1]+u*u*u*d[1]]);}return o;};
 addChain(bez([Math.max(16,x0-48),Y(r.EL)],[x0-18,Y(r.EL)],[x0-10,PZ(0,prof[0][1])],[x0,PZ(0,prof[0][1])]),2);
 const inBarrel=(x,y)=>{if(x<x0+4||x>x1-4)return false; const f=(x-x0)/(x1-x0); return y>ti+(to-ti)*f+t/2 && y<yi+(yo-yi)*f-t/2;};
 addChain(hglPts.filter(q=>inBarrel(q[0],q[1])),2);
 addChain(eglPts.filter(q=>inBarrel(q[0],q[1])),2);
 if(kind==='headwall'){
  blocks.push({l:x0-14,t:ti-22,r:x0+8,b:yi+12},{l:x1-8,t:to-22,r:x1+16,b:yo+12});
  [[x0-8,ti-8,x0-34,ti+16],[x0-34,ti+16,x0-8,ti+22],[x0+4,ti-8,x0+30,ti+16],[x0+30,ti+16,x0+4,ti+22],[x1-4,to-8,x1-30,to+16],[x1-30,to+16,x1-4,to+22],[x1+8,to-8,x1+34,to+16],[x1+34,to+16,x1+8,to+22]].forEach(g=>addSeg(g[0],g[1],g[2],g[3],2));
 }
 blocks.push({l:x1-1,t:yo-2,r:x1+apx+2,b:yo+14});
 addSeg(x0,yo+26,x1,yo+26,2);
 const FS=11;
 const boxOf=(text,x,y,anchor)=>{const w=Math.ceil(text.length*6.6)+4; let l=anchor==='end'?x-w:anchor==='middle'?x-w/2:x; return {l:l-2,r:l+w+2,t:y-12,b:y+3,x,y,anchor,text};};
 const hits=b=>{
  if(b.l<8||b.r>S.W-8||b.t<1||b.b>S.H-4) return true;
  for(const p of placed) if(b.l<p.r&&b.r>p.l&&b.t<p.b&&b.b>p.t) return true;
  for(const rct of blocks) if(b.l<rct.r&&b.r>rct.l&&b.t<rct.b&&b.b>rct.t) return true;
  for(const g of segs){const n=Math.max(4,Math.ceil(Math.hypot(g.x2-g.x1,g.y2-g.y1)/4)), pad=g.pad;
   for(let i=0;i<=n;i++){const x=g.x1+(g.x2-g.x1)*i/n, y=g.y1+(g.y2-g.y1)*i/n; if(x>=b.l-pad&&x<=b.r+pad&&y>=b.t-pad&&y<=b.b+pad) return true;}}
  return false;
 };
 const fit=(text,cands)=>{
  for(const c of cands){const b=boxOf(text,c.x,c.y,c.anchor||'start'); if(!hits(b)){placed.push(b); return b;}}
  const c=cands[0]||{x:24,y:24,anchor:'start'};
  for(let k=0;k<24;k++){const b=boxOf(text,c.x+(k%5)*10,c.y+Math.floor(k/5)*8,c.anchor||'start'); if(!hits(b)){placed.push(b); return b;}}
  const b=boxOf(text,c.x,c.y,c.anchor||'start'); placed.push(b); return b;
 };
 const chip=b=>`<rect x="${(b.l-3).toFixed(1)}" y="${(b.t-2).toFixed(1)}" width="${(b.r-b.l+6).toFixed(1)}" height="${(b.b-b.t+4).toFixed(1)}" rx="1.5" fill="#12161c" stroke="#2a3340" stroke-width="0.6"/>`;
 const ink=(b,fill,backed)=>`${backed?chip(b):''}<text class="tel" x="${b.x.toFixed(1)}" y="${b.y.toFixed(1)}" text-anchor="${b.anchor}" font-size="${FS}" fill="${fill||'#e7eef5'}">${b.text}</text>`;
 const lead=(b,tx,ty,color)=>{
  const ax=Math.max(b.l,Math.min(b.r,tx)), ay=Math.max(b.t,Math.min(b.b,ty));
  const dx=tx-ax, dy=ty-ay, len=Math.hypot(dx,dy)||1;
  if(len<16) return '';
  const x0=ax+dx/len*7, y0=ay+dy/len*7;
  return `<line x1="${x0.toFixed(1)}" y1="${y0.toFixed(1)}" x2="${tx.toFixed(1)}" y2="${ty.toFixed(1)}" stroke="${color}" stroke-width="0.7"/><circle cx="${tx.toFixed(1)}" cy="${ty.toFixed(1)}" r="1.3" fill="${color}"/>`;
 };
 const inAir=(b)=>{const topAt=x=>ti+(to-ti)*(x-x0)/(x1-x0)+t/2+2, botAt=x=>yi+(yo-yi)*(x-x0)/(x1-x0)-t/2-2; return b.l>x0+8&&b.r<x1-8&&b.t>topAt(b.l)&&b.t>topAt(b.r)&&b.b<botAt(b.l)&&b.b<botAt(b.r);};
 const Uu=L.toUpperCase(), Qu=r.US?'CFS':'M3/S', Vu=r.US?'FT/S':'M/S';
 const hud=boxOf('HUD', 12, 16, 'start'); hud.r=158; hud.b=78; placed.push(hud);
 let allowB=null;
 if(isFinite(allow)){const ax=170, ax2=Math.max(ax+28, x0-12); addSeg(ax,Y(allow),ax2,Y(allow),3); allowB=fit(`ALLOW  ${fx(allow)} ${Uu}`,[{x:S.W-150,y:18,anchor:'end'},{x:S.W-150,y:34,anchor:'end'}]);}
 const dLab=fit(`D  ${fx(r.D)} ${Uu}`,[{x:S.W-14,y:18,anchor:'end'}]);
 const twLab=fit(p.twMode==='const'?`TW  ${fx(twEl)} ${Uu}`:'TW  FREE',[{x:S.W-14,y:Math.min(Y(twEl)-16,40),anchor:'end'},{x:S.W-14,y:36,anchor:'end'}]);
 const roadLab=fit(ro?`CREST  ${fx(zc)} ${Uu}`:`ROAD  OFF`,[{x:(roadL+roadR)/2,y:Math.max(18,road-16),anchor:'middle'}]);
 let notes='';
 if(isFinite(r.dc)){
  const y=PZ(0,Math.min(r.dc,r.D)), xA=x0+12, xB=x0+48; addSeg(xA,y,xB,y,2);
  const text=`DC  ${fx(r.dc)} ${Uu}`, cands=[];
  const skyLo=(allowB?allowB.b:hw.b)+8, skyHi=Math.min(Y(r.EL), isFinite(allow)?Y(allow):Y(r.EL))-14;
  for(let yy=Math.ceil(skyLo+12); yy<=skyHi; yy+=4) cands.push({x:18,y:yy,anchor:'start'});
  const b=fit(text,cands.length?cands:[{x:18,y:skyLo+14,anchor:'start'}]);
  const kneeX=Math.max(b.r+10, x0-36), kneeY=b.y-6, tipX=(xA+xB)/2;
  notes+=`<line x1="${xA}" x2="${xB}" y1="${y.toFixed(1)}" y2="${y.toFixed(1)}" stroke="#3ec6ff" stroke-dasharray="4 3" stroke-width="1"/>
  <polyline points="${(b.r+8).toFixed(1)},${kneeY.toFixed(1)} ${kneeX.toFixed(1)},${kneeY.toFixed(1)} ${tipX.toFixed(1)},${y.toFixed(1)}" fill="none" stroke="#3ec6ff" stroke-width="0.7"/>
  <circle cx="${tipX.toFixed(1)}" cy="${y.toFixed(1)}" r="1.3" fill="#3ec6ff"/>`+ink(b,'#3ec6ff',1);
 }
 if(isFinite(r.yn)){
  const y1=PZ(0,Math.min(r.yn,r.D)), y2=PZ(p.length,Math.min(r.yn,r.D)), xa=x0+64, xb=x1-64; addSeg(xa,y1,xb,y2,2);
  const text=`DN  ${fx(r.yn)} ${Uu}`, cands=[];
  for(const f of [0.36,0.48,0.60,0.28]){
   const x=xa+(xb-xa)*f, yy=y1+(y2-y1)*f;
   cands.push({x,y:yy+40,anchor:'middle'},{x,y:yy+52,anchor:'middle'});
  }
  const b=fit(text,cands);
  notes+=`<line x1="${xa}" x2="${xb}" y1="${y1.toFixed(1)}" y2="${y2.toFixed(1)}" stroke="#c5d0dc" stroke-dasharray="2 3" stroke-width="1"/>`+ink(b,'#e7eef5',1);
 }
 if(r.jump){
  const jx=PX(r.jump.x), yA=PZ(r.jump.x,r.jump.y1), yB=PZ(r.jump.x,r.jump.y2);
  addSeg(jx,Math.min(yA,yB),jx,Math.max(yA,yB),2);
  const text=`JUMP  ${fx(r.jump.x)} ${Uu}`;
  const cands=[{x:jx-8,y:Math.min(yA,yB)-8,anchor:'end'},{x:jx+8,y:Math.min(yA,yB)-8,anchor:'start'},{x:jx,y:Math.max(yA,yB)+16,anchor:'middle'}].filter(c=>inAir(boxOf(text,c.x,c.y,c.anchor)));
  const b=fit(text,cands.length?cands:[{x:jx,y:Math.min(yA,yB)-10,anchor:'middle'}]);
  notes+=`<path d="M${jx.toFixed(1)} ${yA.toFixed(1)} Q${(jx+18).toFixed(1)} ${((yA+yB)/2).toFixed(1)} ${jx.toFixed(1)} ${yB.toFixed(1)}" fill="#c0392b" opacity=".25" stroke="#c0392b" stroke-width="1.4"/>`+ink(b,'#c0392b',1);
 } else if(r.steep&&r.yout+0.05<r.dc){
  const text=`YOUT  ${fx(r.yout)} ${Uu}`;
  const surfAt=x=>{const ft=Math.max(0,Math.min(p.length,(x-x0)/Math.max(S.scX,1e-6))); let d=prof[0][1]; for(let i=1;i<prof.length;i++){if(ft<=prof[i][0]){const a=prof[i-1],bpt=prof[i],u=(ft-a[0])/Math.max(bpt[0]-a[0],1e-9); d=a[1]+(bpt[1]-a[1])*u; break;} d=prof[i][1];} return PZ(ft,d);};
  const crownAt=x=>ti+(to-ti)*(x-x0)/Math.max(x1-x0,1)+t/2+4;
  const invertAt=x=>yi+(yo-yi)*(x-x0)/Math.max(x1-x0,1)-t/2-4;
  const spot=drawdownSpot({x0,x1,text,surf:surfAt,crown:crownAt,invert:invertAt});
  const cands=[spot];
  for(const inset of [120,160,210,260]) for(const drop of [30,42,54]) cands.push({x:x1-inset,y:surfAt(x1-inset)+drop,anchor:'end'});
  let b=null;
  for(const c of cands){const bx=boxOf(text,c.x,c.y,'end'); if(bx.r<=x1-52&&bx.l>x0+16&&bx.t>crownAt((bx.l+bx.r)/2)+2&&bx.b<invertAt((bx.l+bx.r)/2)-2&&!hits(bx)){placed.push(bx); b=bx; break;}}
  if(!b){b=boxOf(text,spot.x,spot.y,'end'); if(b.r>x1-52){const dx=b.r-(x1-52); b.x-=dx; b.l-=dx; b.r-=dx;} placed.push(b);}
  notes+=ink(b,'#3ec6ff',1);
 }
 const ripText=`APRON  ${fx(apron.L,0)} ${Uu}`;
 const rip=fit(ripText,[
  {x:x1+apx/2,y:Math.min(S.H-10,yo+46),anchor:'middle'},
  {x:x1+apx/2,y:Math.min(S.H-10,yo+58),anchor:'middle'},
  {x:Math.min(S.W-12,x1+apx+8),y:Math.max(twLab.b+16,Y(twEl)-16),anchor:'end'}
 ]);
 if(rip.t>yo+16) notes+=chip(rip);
 else notes+=lead(rip, x1+apx/2, yo,'#9aa6b2');
 notes+=ink(rip,'#c5d0dc');
 const dimText=`L  ${fx(p.length,1)} ${Uu}    S  ${fx(r.S*100)}%    INV  ${fx(p.invIn)}–${fx(p.invOut)}    V:H  ${fx(S.vex,1)}:1`;
 const dimB=fit(dimText,[{x:(x0+x1)/2,y:yo+46,anchor:'middle'},{x:(x0+x1)/2,y:yo+56,anchor:'middle'}]);
 const hudLines=[
  `Q  ${fx(r.Q, r.Q>=100?0:1)} ${Qu}`,
  `HW  ${fx(r.EL)} ${Uu}`,
  `HW/D  ${fx(r.HW/r.D)}`,
  `CONTROL  ${(r.control||'').toUpperCase()}`,
  `VOUT  ${fx(r.Vout)} ${Vu}`
 ];
 const hudSvg=`<rect x="10" y="8" width="148" height="68" rx="2" fill="#0b0d10" stroke="#2a3340" stroke-width="0.7"/>`+hudLines.map((ln,i)=>`<text class="tel" x="18" y="${22+i*12}" fill="${i===3&&r.control==='Outlet'?'#e6a23c':'#e7eef5'}">${ln}</text>`).join('');
 s+=`<g id="pfdim"><line data-part="length" x1="${x0}" y1="${yo+22}" x2="${x1}" y2="${yo+22}" stroke="#c5d0dc" stroke-width="0.75" marker-end="url(#a)" marker-start="url(#a)"/>
 <text class="tel" x="${dimB.x.toFixed(1)}" y="${dimB.y.toFixed(1)}" text-anchor="middle" font-size="${FS}" fill="#c5d0dc">${dimText}</text></g>
 <g id="pfnotes">${notes}
 <g data-part="hw">${hudSvg}</g>
 ${allowB?`<line data-part="allow" x1="170" x2="${Math.max(198,x0-12)}" y1="${Y(allow)}" y2="${Y(allow)}" stroke="#e6a23c" stroke-dasharray="5 3" stroke-width="1"/>`+ink(allowB,'#e6a23c',1):''}
 ${ink(dLab,'#9aa6b2')}${lead(twLab, S.W-20, Y(twEl), '#3ec6ff')}${ink(twLab,'#3ec6ff',1)}${ink(roadLab,'#c5d0dc')}</g>`;
 const svg=document.getElementById('profile');
 svg.innerHTML=s;
 svg._flow={vbW:S.W,vbH:S.H,surf,bed,sta,vel,jumpU:r.jump?r.jump.x/Math.max(p.length,1e-6):null};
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
if(typeof window!=='undefined'){window.drawProfile=drawProfile; window.drawX=drawX; window.CulvertLabels={drawdownSpot};}
if(typeof module!=='undefined'&&module.exports) module.exports={drawdownSpot};
})();
