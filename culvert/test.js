const {INLETS,analyze,normal,roadFlow,balance,weirCoef,ktFactor,conj,momentum}=require('./calc.js').Culvert;
const pick=(s,id)=>INLETS[s].find(i=>i.id===id);
let ok=true;
function chk(name,got,ref,tol){const e=Math.abs(got-ref)/ref*100;const pass=e<=tol;ok=ok&&pass;
 console.log(`${pass?'PASS':'FAIL'}  ${name}: computed ${got.toFixed(3)} vs published ${ref} (${e.toFixed(1)}% diff, tol ${tol}%)`);}
// 1) HDS-5-style design example (reproduced in Nashville SWMM Vol.2 Ex. 5-2, nomograph Chart 8 based):
//    6x5 ft concrete box, Q=300 cfs, S=1%, L=200 ft, inlet invert 100 -> HWi/D = 1.58, ELhi = 107.9
let r=analyze({units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),Q:300,twMode:'const',twElev:101.5});
chk('6x5 box 300 cfs HWi/D',r.ratio,1.58,2); chk('6x5 box ELhi (ft)',r.ELhi,107.9,0.5);
// 2) Same example: 5x5 box ELhi = 109.6
r=analyze({units:'US',shape:'box',span:5,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),Q:300,twMode:'none'});
chk('5x5 box 300 cfs ELhi (ft)',r.ELhi,109.6,0.5);
// 3) Nashville SWMM Ex. 5-1: 72-in CMP, Q=200 cfs, S=0.01, normal depth 4.32 ft (n=0.024)
chk('72-in CMP normal depth (ft)',normal('circular',6,6,200,0.024,0.01,1.486),4.32,3);
// 4) Equation form check vs published calculator (HDS-5 Chart 8 30-75 flare, Form 1): 6x4 box,150 cfs,S=1% HW=4.336
r=analyze({units:'US',shape:'box',span:6,rise:4,barrels:1,length:100,invIn:100,invOut:99,n:0.012,inlet:pick('box','b_30'),Q:150,twMode:'none'});
chk('6x4 box 150 cfs HWi (ft)',r.HWi,4.336,0.5);
// ---- Roadway overtopping ----
// 5) TxDOT Hydraulic Design Manual, Ch.8 Roadway Overtopping example: C=3.0, L=10 ft, HWr=2 ft -> Q = 84.8 cfs
chk('Weir eq. TxDOT example Q (cfs)',roadFlow(102,{segs:[[0,100],[10,100]],Lr:10,surface:'custom',Cd:3.0,twElev:null,US:true}).Q,84.8,0.2);
// 6) Same in SI via HDS-5 Eq 3.9 SI factor 0.552: Cd=3.0*0.552, L=3.048 m, HWr=0.6096 m -> 84.8 cfs = 2.401 m3/s
chk('Weir eq. SI conversion (m3/s)',roadFlow(0.6096,{segs:[[0,0],[3.048,0]],Lr:3.048,surface:'custom',Cd:3.0,twElev:null,US:false}).Q,2.401,0.5);
// 7) Coefficients vs values read from HDS-5 Fig. 3.11 (at labelled gridlines; reading accuracy ~±0.01)
chk('Fig 3.11B gravel Cr at HWr=0',weirCoef(0,40,'gravel'),2.50,0.5);
chk('Fig 3.11B paved Cr at HWr=2 ft',weirCoef(2,40,'paved'),3.03,0.5);
chk('Fig 3.11B gravel Cr at HWr=2 ft',weirCoef(2,40,'gravel'),2.96,0.7);
chk('Fig 3.11A paved Cr at HWr/Lr=0.32',weirCoef(3.2,10,'paved'),3.09,0.5);
chk('Fig 3.11C paved kt at ht/HWr=0.90',ktFactor(0.90,'paved'),0.93,2);
chk('Fig 3.11C kt free flow at 0.6',ktFactor(0.6,'gravel'),1.0,0.1);
// 8) Balance conservation: culvert + road = total, HW above crest
{const base={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),twMode:'const',twElev:101.5};
 const el=q=>analyze({...base,Q:q}).EL, road={segs:[[0,110],[300,110]],Lr:40,surface:'paved',twElev:101.5,US:true};
 const b=balance(450,el,road);console.log(`  balance @450 cfs: culvert ${b.Qc.toFixed(2)} + road ${b.Qr.toFixed(2)} = ${(b.Qc+b.Qr).toFixed(2)}, HW El ${b.EL.toFixed(3)}, ${b.iter} iterations`);
 chk('Balance continuity (cfs)',b.Qc+b.Qr,450,0.02);
 chk('Balance: culvert HW at Qc equals weir HW',el(b.Qc),b.EL,0.001);}
// 9) HY-8 8.0.1.2 comparison (values copied into this file; the external comparison note is not part of the repo): 6x5 box, road crest 108, length 100, Lr 30, paved
{const base={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),twMode:'const',twElev:101.5};
 const el=q=>analyze({...base,Q:q}).EL, road={segs:[[0,108],[100,108]],Lr:30,surface:'paved',twElev:101.5,US:true};
 let a=analyze({...base,Q:300}); chk('HY-8 OC HW @300',a.HWo,5.82,2); chk('HY-8 outlet depth @300',a.yout,3.24,2); chk('HY-8 outlet V @300',a.Vout,15.43,2);
 a=analyze({...base,Q:323.61}); chk('HY-8 OC HW @323.6',a.HWo,6.45,2); chk('HY-8 outlet depth @323.6',a.yout,3.43,2); chk('HY-8 outlet V @323.6',a.Vout,15.71,2);
 chk('HY-8 HW El @300',balance(300,el,road).EL-100,7.90,2);
 const b=balance(450,el,road); chk('HY-8 HW El @450',b.EL-100,8.56,2); chk('HY-8 culvert Q @450',b.Qc,323.61,2); chk('HY-8 road Q @450',b.Qr,126.31,2);
 let lo=200,hi=400;for(let i=0;i<60;i++){const m=(lo+hi)/2;if(el(m)>108)hi=m;else lo=m} chk('HY-8 overtopping start Q',lo,303.73,2);}
// 10) Hydraulic jump in barrel (momentum balance)
{const g=32.174; const y1=4.0,F2=(50/y1)**2/g/y1; chk('Box sequent depth = Belanger',conj('box',6,5,300,g,y1).y,y1/2*(Math.sqrt(1+8*F2)-1),0.01);
 // circular momentum function vs numerical integration of segment area & first moment
 let A=0,Ay=0;const N=20000,y=2;for(let i=0;i<N;i++){const z=(i+.5)*y/N,w=2*Math.sqrt(6.25-(z-2.5)**2);A+=w*y/N;Ay+=w*y/N*(y-z);}
 chk('Circular momentum function (exact segment centroid)',momentum('circular',5,5,150,g,y),150*150/g/A+Ay,0.01);
 const base={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),twMode:'const',Q:300}; let r0;
 // HY-8 8.0.1.2 runs (constant TW, Outlet Control: Full Flow, Exit Loss: Standard), Water Surface Profile Data:
 // box 300 cfs: TW 103.5 -> jump starts 112.09 ft (y1 3.378); TW 104.0 -> 5.31 ft (y1 3.998); TW 104.5 -> 46.58 ft (y1 3.599);
 // all: HWi 7.90, outlet depth 5.00, outlet V 10.00, flow type 5-JS1f; HWo 6.69 / 7.19 / 7.69
 const hy=[[103.5,112.09,3.378,6.69,2],[104.5,46.58,3.599,7.69,5]];
 for(const [tw,xj,y1,hwo,tol] of hy){const r=analyze({...base,twElev:tw}),j=r.jump;
  console.log(`  box TW ${tw}: jump at ${j&&j.x.toFixed(2)} ft (HY-8 ${xj}), y1 ${j&&j.y1.toFixed(3)} -> y2 ${j&&j.y2.toFixed(3)}`);
  chk(`HY-8 box TW ${tw} jump station`,j?j.x:0,xj,tol); chk(`HY-8 box TW ${tw} supercritical depth at jump`,j.y1,y1,1);
  chk(`HY-8 box TW ${tw} outlet-control HW`,r.HWo,hwo,1); chk(`HY-8 box TW ${tw} outlet depth`,r.yout,5.00,1); chk(`HY-8 box TW ${tw} outlet velocity`,r.Vout,10.00,1);
  chk(`HY-8 box TW ${tw} profile has vertical step at jump`,r.profile.filter(q=>Math.abs(q[0]-j.x)<1e-9).length,2,0);}
 {const r=analyze({...base,twElev:104}); chk('HY-8 box TW 104 jump within 2% of barrel length of HY-8 (5.31 ft)',100+(r.jump.x-5.31)/200*100,100,2); chk('HY-8 box TW 104 outlet-control HW',r.HWo,7.19,1);}
 r0=analyze({...base,twElev:101.5}); chk('Low TW: jump swept out, outlet = S2 depth',r0.jump===null&&r0.jumpType==='swept'?r0.yout:0,3.24,2);
 r0=analyze({...base,twElev:106}); chk('Very high TW: outlet control governs, no jump',r0.control==='Outlet'&&!r0.jump?1:0,1,0);
 // HY-8: 60-in concrete pipe, sq. edge headwall, L 250, inverts 100/96, Q 150, TW El 102.5 -> jump starts 120.14 ft (y1 2.535),
 // HW El 105.66, HWo 4.56, outlet depth 5.00, V 7.64, flow type 5-JS1f
 const cb={units:'US',shape:'circular',span:5,rise:5,barrels:1,length:250,invIn:100,invOut:96,n:0.012,inlet:pick('circular','c_sq_hw'),twMode:'const',Q:150};
 const rc=analyze({...cb,twElev:102.5}),jc=rc.jump; console.log(`  60-in pipe TW 102.5: jump at ${jc&&jc.x.toFixed(2)} ft (HY-8 120.14), y1 ${jc&&jc.y1.toFixed(3)} -> y2 ${jc&&jc.y2.toFixed(3)}`);
 chk('HY-8 pipe jump station',jc?jc.x:0,120.14,2); chk('HY-8 pipe supercritical depth at jump',jc.y1,2.535,1);
 chk('Pipe jump momentum balance (free-surface jump)',momentum('circular',5,5,150,g,jc.y1),momentum('circular',5,5,150,g,jc.y2),0.01);
 chk('HY-8 pipe HW (inlet control)',rc.HW,5.66,1); chk('HY-8 pipe outlet-control HW',rc.HWo,4.56,1); chk('HY-8 pipe outlet depth',rc.yout,5.00,1); chk('HY-8 pipe outlet velocity',rc.Vout,7.64,1);}

// ---- HY-8 8.0 barrel shapes (data from HY-8 ShapeDB; HY-8 runs in hy8-shape-runs.js) ----
{const val=require('./hy8-shape-validate.js');
 for(const R of val.runs){let mx=0,mi=0;for(const h of R.rows){const r=val.analyzeRun(R,h[0]);if(!R.icOnly)mx=Math.max(mx,Math.abs(r.EL-h[1]));if(h[2]/r.D>=0.2||R.key==='sdbox')mi=Math.max(mi,Math.abs(r.HWi-h[2])/h[2]*100);}
  if(!R.icOnly)chk(`HY-8 ${R.key}: max |HW El error| over ${R.rows.length} flows (ft, vs 0)`,1+mx,1,25/1); // reported as 1+error vs 1 -> % = error*100
  chk(`HY-8 ${R.key}: max inlet-control depth error (%) [HW/D>=0.2]`,100+mi,100,4);}
 const {rectSection,polySection,analyze:an,INLETS:IN}=require('./calc.js').Culvert;
 const b={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:IN.box.find(i=>i.id==='b_90'),Q:300,twMode:'const',twElev:104.5};
 chk('Generic section = box (rectSection) outlet-control HW',an(Object.assign({},b,{section:rectSection(6,5,0.012)})).HWo,an(b).HWo,0.1);
 chk('Generic section = box jump location',an(Object.assign({},b,{section:rectSection(6,5,0.012)})).jump.x,an(b).jump.x,0.5);
 const up=polySection([[0,0],[6,0],[6,5],[0,5]],{nWall:0.012});chk('User-defined polygon area (6x5 rectangle)',up.Afull,30,0.01);
 chk('User-defined polygon = box outlet-control HW',an(Object.assign({},b,{section:up})).HWo,an(b).HWo,0.1);}

// ---- Phase 2: downstream-channel tailwater (HY-8 8.0, trapezoidal b=10 ft, 2H:1V, S=0.005, n=0.035, invert 98) ----
{const {channelTW,ratingTW}=require('./calc.js').Culvert;const ch={type:'trap',b:10,z1:2,z2:2,S:0.005,n:0.035,inv:98};
 for(const [Q,y,V] of [[50,1.29,3.07],[125,2.15,4.06],[275,3.27,5.08],[400,3.97,5.62],[575,4.75,6.20],[800,5.59,6.76]]){const r=channelTW(ch,Q,true);chk(`HY-8 trapezoidal channel TW depth @${Q} cfs`,r.y,y,0.8);chk(`HY-8 trapezoidal channel velocity @${Q} cfs`,r.V,V,0.8);}
 const ir=channelTW({type:'irreg',S:0.005,n:0.035,pts:[[0,108],[10,98],[20,98],[30,108]]},300,true),tr=channelTW({type:'trap',b:10,z1:1,z2:1,S:0.005,n:0.035,inv:98},300,true);
 chk('Irregular section = equivalent trapezoid (depth)',ir.y,tr.y,0.1);
 chk('Rectangular channel: Manning closed form q check',channelTW({type:'rect',b:20,S:0.001,n:0.03,inv:0},100,true).A*1.486/0.03*Math.pow(channelTW({type:'rect',b:20,S:0.001,n:0.03,inv:0},100,true).A/(20+2*channelTW({type:'rect',b:20,S:0.001,n:0.03,inv:0},100,true).y),2/3)*Math.sqrt(0.001),100,0.1);
 chk('Rating curve interpolation',ratingTW([[0,98],[100,100],[300,101.8]],200).el,100.9,0.01);}

{console.log('\n-- Phase 3: multiple barrels --');const b={units:'US',shape:'box',span:6,rise:5,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),twMode:'const',twElev:101.5};
 for(const [N,Q] of [[2,600],[3,900],[4,400]]){const a=analyze({...b,barrels:N,Q}),s=analyze({...b,barrels:1,Q:Q/N});chk(`${N} barrels at ${Q} cfs = 1 barrel at ${Q/N} cfs (HW el)`,a.EL,s.EL,1e-9);chk(`${N} barrels: per-barrel Q`,a.Q,Q/N,1e-9);}
 const c={units:'US',shape:'circular',span:4,rise:4,length:150,invIn:100,invOut:99,n:0.012,inlet:pick('circular','c_sq_hw'),twMode:'none'};
 if(c.inlet){const a=analyze({...c,barrels:2,Q:200}),s=analyze({...c,barrels:1,Q:100});chk('2 pipes at 200 cfs = 1 pipe at 100 cfs (Vout)',a.Vout,s.Vout,1e-9);}}

{console.log('\n-- Phase 4: HEC-14 riprap apron (Sec. 10.2 design examples) --');const {riprapApron:ra,dissipatorsFor:df}=require('./calc.js').Culvert;
 const a=ra({US:true,Q:85,D:5,TW:1.6});chk('HEC-14 CU example D50 (ft)',a.D50,0.43,1.5);chk('CU class',a.cls,2,0);chk('CU length L=4D (ft)',a.L,20,0.01);chk('CU depth 3.3 D50 (ft)',a.depth,1.65,0.01);chk('CU end width (ft)',a.W,28.3,0.2);chk('CU TW raised to 0.4D',a.TW,2.0,0.01);
 const b=ra({US:false,Q:2.33,D:1.5,TW:0.5});chk('HEC-14 SI example D50 (m)',b.D50,0.13,3);chk('SI class',b.cls,2,0);chk('SI length (m)',b.L,6,0.01);chk('SI depth (m)',b.depth,0.50,1.5);chk('SI end width (m)',b.W,8.5,0.01);
 chk('Supercritical D\' = (D+yn)/2',ra({US:true,Q:85,D:5,TW:3,supercritical:true,yn:2}).Dp,3.5,1e-9);
 chk('SG 2.40 scales D50 by 2.65/2.40',ra({US:true,Q:85,D:5,TW:1.6,SG:2.4}).D50/a.D50,2.65/2.4,1e-6);
 const d=df(4).filter(x=>x.ok).map(x=>x.name);chk('Table 1.1 at Fr=4 includes USBR IV, excludes USBR III',(d.includes('USBR Type IV stilling basin')&&!d.includes('USBR Type III stilling basin'))?1:0,1,0);}

{console.log('\n-- Phase 6: tapered inlets vs HDS-5 Example Problem No. 1 (5x5 RCB, design forms DG 3.4.5-3.4.7) --');const {taperIC:ti,analyze:an}=require('./calc.js').Culvert;
 for(const [Q,hw] of [[300,1.48],[400,1.9],[500,2.4]])chk(`Throat control HWt/D @${Q} cfs (S=0.043)`,ti({type:'side',Bf:9,taper:4},Q,0.043,1,5,5).HWt/5,hw,3);
 for(const [Q,hw] of [[300,1.25],[400,1.59],[500,2.04]])chk(`Side-tapered face HWf/E @${Q} cfs, Bf=9 ft (nomograph value)`,ti({type:'side',Bf:9,taper:4},Q,0.043,1,5,5).HWf/5,hw,10);
 for(const [Q,hw] of [[300,1.14],[400,1.5],[500,2.0]])chk(`Slope-tapered face HWf/E @${Q} cfs, Bf=8 ft`,ti({type:'slope',Bf:8,taper:4,St:2,T:2},Q,0.044,1,5,5).HWf/5,hw,5);
 const s=ti({type:'side',Bf:9,taper:4},400,0.043,1,5,5);chk('Side-tapered L1 = (Bf-B)/2 x taper',s.L1,8,0.01);chk('Side-tapered face invert rise L1·S (185.8-185.5)',s.faceRise,0.344,1);
 const sl=ti({type:'slope',Bf:8,taper:4,St:2,T:2},400,0.044,1,5,5);chk('Slope-tapered L2 = T·St',sl.L2,4,0.01);chk('Slope-tapered L3 = max(B/2, (Bf-B)/2·taper - L2)',sl.L3,2.5,0.01);
 const r=an({units:'US',shape:'box',span:5,rise:5,barrels:1,length:200,invIn:185.5,invOut:176.9,n:0.012,inlet:pick('box','b_90'),Q:400,twMode:'const',twElev:176.9+4.9,taper:{type:'side',Bf:9,taper:4}});
 chk('analyze(): tapered inlet Ke = 0.2',r.inlet.Ke,0.2,0);chk('analyze(): throat-controlled HW el vs example ELhi 195.0',r.EL,195.0,0.5);}

{console.log('\n-- Phase 6: side-tapered 5x5 box vs HY-8 8.0 (Bf 9 ft, 4:1, square edge 26-90 wingwall, S 0.01, trapezoidal TW channel) --');const C=require('./calc.js').Culvert;
 const H=[[100,103.37,102.79,103.37],[140,104.25,103.49,104.25],[180,105.05,104.13,105.05],[220,105.81,104.72,105.81],[260,106.54,105.69,106.54],[300,107.29,106.18,107.29],[340,108.06,106.75,108.06],[380,108.89,107.38,108.89],[400,109.34,107.72,109.34],[460,112.57,108.86,110.78],[500,114.31,109.71,111.85]];
 for(const [Q,hw,fe,te] of H){const tw=C.channelTW({type:'trap',b:10,z1:2,z2:2,S:0.005,n:0.035,inv:98},Q,true),tp={type:'side',Bf:9,taper:4};
  const r=C.analyze({units:'US',shape:'box',span:5,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pick('box','b_90'),Q,twMode:'const',twElev:tw.el,taper:tp});
  chk(`HY-8 HW depth @${Q} cfs (face ${fe}, throat ${te})`,r.EL-100,hw-100,6);chk(`HY-8 throat-control depth @${Q}`,r.taper.HWt,te-100,6);chk(`HY-8 face-control depth @${Q}`,r.taper.HWfT,fe-100,8);}}

{console.log('\n-- Phase 6: HY-8 database inlet "1:1 Bevel Headwall" on a 5x5 concrete box vs HY-8 8.0 (S 0.01, trapezoidal TW) --');const C=require('./calc.js').Culvert;global.window=global.window||{};require('./hy8shapes.js');C.extendInlets(window.HY8DB);
 const inl=C.INLETS.box.find(i=>i.name.startsWith('1:1 Bevel Headwall'));chk('Ke from HY-8 database',inl.Ke,0.2,0);
 const H=[[50,102.36,2.36,1.01],[95,103.52,3.52,1.61],[140,104.56,4.56,2.15],[185,105.57,5.57,2.65],[230,106.66,6.66,3.13],[275,107.86,7.86,3.60],[300,108.60,8.60,3.85],[365,110.78,10.78,4.48],[410,112.53,12.53,4.75],[455,114.48,14.48,5.00],[500,116.89,16.89,5.00]];
 for(const [Q,el,ic,yo] of H){const tw=C.channelTW({type:'trap',b:10,z1:2,z2:2,S:0.005,n:0.035,inv:98},Q,true);
  const r=C.analyze({units:'US',shape:'box',span:5,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:inl,Q,twMode:'const',twElev:tw.el});
  const tl=ic/5>3?2:1;chk(`HY-8 HW El @${Q} cfs${tl>1?" (HW/D>3, beyond polynomial range)":""}`,r.EL-100,el-100,tl);chk(`HY-8 inlet-control depth @${Q}`,r.HWi,ic,tl);}
 chk('Circular gets 3 HY-8 inlets (bevel 1:1, 1.5:1, mitered)',C.INLETS.circular.filter(i=>/^hyc_/.test(i.id)).length,3,0);}

{console.log('\n-- HDS-5 outlet-control methods, SI, slope, units, barrels, inlets --');
 const C=require('./calc.js').Culvert;
 const sq=pick('circular','c_sq_hw'), box=pick('box','b_90');
 function must(name, cond){ok=ok&&!!cond; console.log(`${cond?'PASS':'FAIL'}  ${name}`);}
 // 48 in concrete pipe, S = 0.1%, L = 100 ft, free outfall, 10 cfs. Profile HW is the HY-8 trace; HWoHDS is ho + H − S·L with ho = (dc+D)/2.
 const pipe={units:'US',shape:'circular',span:4,rise:4,barrels:1,length:100,invIn:100,invOut:99.9,n:0.012,inlet:sq,Q:10,twMode:'none'};
 let r=analyze(pipe);
 chk('48 in free outfall, HY-8 profile outlet-control HW (ft)', r.HWo, 1.41, 2);
 chk('48 in free outfall, HDS-5 full-flow outlet-control HW (ft)', r.HWoHDS, 2.38, 1);
 must('Profile HW and HDS-5 HW are both reported and differ', r.HWoHDS-r.HWo>0.5);
 // Hand inlet-control check, Form 1 unsubmerged: HW/D = Hc/D + K·X^M + Ks·S. X = 10/(A·√4) = 0.3979, Hc = 1.246 ft, K = 0.0098, M = 2, Ks = −0.5, S = 0.001 → HWi = 1.250 ft.
 chk('48 in square-edge headwall inlet-control HW vs hand calc (ft)', r.HWi, 1.250, 0.5);
 const bv=pick('circular','c_bv45');
 r=analyze(Object.assign({},pipe,{inlet:bv}));
 chk('Chart 3 45° beveled ring Ke', r.inlet.Ke, 0.2, 0);
 must('Beveled ring inlet HW is below the square-edge inlet at the same flow', r.HWi<1.250);
 // Full analyze in SI of the 6×5 box example. Inlet HW/D uses Ku so it matches the US ratio; elevations scale by 0.3048.
 const us=analyze({units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:box,Q:300,twMode:'const',twElev:101.5});
 const FT=0.3048, CFS=FT*FT*FT;
 const si=analyze({units:'SI',shape:'box',span:6*FT,rise:5*FT,barrels:1,length:200*FT,invIn:100*FT,invOut:98*FT,n:0.012,inlet:box,Q:300*CFS,twMode:'const',twElev:101.5*FT});
 chk('SI analyze inlet HW/D matches US', si.ratio, us.ratio, 0.2);
 chk('SI analyze headwater elevation (m)', si.EL, us.EL*FT, 0.2);
 chk('SI analyze outlet velocity (m/s)', si.Vout, us.Vout*FT, 0.5);
 must('SI result is finite', isFinite(si.HW)&&isFinite(si.HWoHDS)&&si.control==='Inlet');
 // Zero and adverse slope: normal depth undefined, profile method (not a blanket full-flow assumption).
 r=analyze(Object.assign({},pipe,{invOut:100}));
 must('Zero slope: normal depth undefined', !isFinite(r.yn));
 must('Zero slope: outlet control uses the profile method', r.ocMethod==='profile'||r.ocMethod==='profile+full');
 must('Zero-slope warning names the profile method', /water-surface profile/.test(C.slopeWarning(r.S,r.ocMethod))&&!/assume full-flow outlet control/.test(C.slopeWarning(r.S,r.ocMethod)));
 r=analyze(Object.assign({},pipe,{invOut:100.5,twMode:'const',twElev:101}));
 must('Adverse slope: normal depth undefined and profile method runs', r.S<0&&!isFinite(r.yn)&&(r.ocMethod==='profile'||r.ocMethod==='profile+full'));
 // Unit-toggle preservation (pure conversion used by the form).
 const spec={invIn:'L',length:'L',Q:'Q',n:'num',chRating:'txt:Q,L',udPoly:'txt:L,L'};
 const snap={invIn:'100',length:'200',Q:'300',n:'0.012',chRating:'0, 98\n300, 101.8',udPoly:'0, 0\n8, 0\n8, 5'};
 const conv=C.convertSnapshot(snap,spec,'US','SI');
 chk('100 ft converts to metres', +conv.invIn, 30.48, 0.01);
 chk('300 cfs converts to m3/s', +conv.Q, 300*CFS, 0.05);
 must('Manning n is not converted', conv.n==='0.012');
 const back=C.convertSnapshot(conv,spec,'SI','US');
 chk('Length round-trips through SI', +back.length, 200, 0.02);
 chk('Flow round-trips through SI', +back.Q, 300, 0.05);
 must('Rating-curve elevation converts and flow converts', Math.abs(+conv.chRating.split('\n')[1].split(',')[0]-300*CFS)<0.01);
 // Tailwater resolver must not revive a hidden elevation when the channel calc fails.
 const badTW=C.resolveTW('trap', null, 101.5);
 must('Failed channel tailwater does not use the hidden elevation', badTW.error&&badTW.twElev==null);
 const goodTW=C.resolveTW('trap', {el:102.2,y:1.2}, 101.5);
 chk('Successful channel tailwater uses the computed elevation', goodTW.twElev, 102.2, 0.01);
 must('Constant tailwater still uses the entered elevation', C.resolveTW('const', null, 101.5).twElev===101.5);
 // Dissimilar barrels: flow split by a shared upstream elevation.
 const b1={units:'US',shape:'circular',span:4,rise:4,length:100,invIn:100,invOut:99,n:0.012,inlet:sq};
 const b2={units:'US',shape:'circular',span:2,rise:2,length:100,invIn:100,invOut:99,n:0.024,inlet:sq};
 const sp=C.splitFlow([b1,b2], 80, {twMode:'none'});
 chk('Split flows sum to the crossing discharge', sp.Q, 80, 0.5);
 must('Larger barrel carries more than the smaller barrel', sp.parts[0].Q>sp.parts[1].Q&&sp.parts[1].Q>1);
 const spH=C.splitFlow([b1, Object.assign({},b2,{invIn:120,invOut:119})], 40, {twMode:'none'});
 must('Barrel with invert above the headwater pool is idle', spH.parts[1].idle&&spH.parts[1].Q===0&&spH.parts[0].Q>39);
 // CMP n by corrugation and size; circular improved inlet; bend loss.
 chk('Helical 2-2/3 x 1/2, 48 in, HEC-RAS Table 6-2', C.manningN({material:'cmp',corrugation:'hel_2_5',Din:48}).n, 0.020, 0.1);
 chk('Same pipe, partial flow, HDS-5 §B.4.2 (+11%)', C.manningN({material:'cmp',corrugation:'hel_2_5',Din:48,partial:true}).n, 0.0222, 0.5);
 chk('Annular 2-2/3 x 1/2 stays at the Chart 6 value 0.024', C.manningN({material:'cmp',corrugation:'ann_2_5',Din:48}).n, 0.024, 0.1);
 const tp=C.taperIC({pipe:true,type:'side',rough:true,edge:'more',Bf:6,taper:4},150,0.042,1,4,4);
 chk('HDS-5 CMP side-tapered throat HW vs DG 3.5 example 6.45 ft', tp.HWt, 6.45, 2);
 must('That example is throat control', tp.ctrl==='throat'&&tp.HWt>tp.HWfT);
 const sl=C.taperIC({pipe:true,type:'slope',rough:false,edge:'more',Bf:8,taper:4,St:2,T:2.8},150,0.042,1,4,4);
 chk('HDS-5 CMP slope-tapered face HW vs DG 3.5 example ~6.53 ft', sl.HW, 6.53, 5);
 chk('90° bend, R/D = 1, Table 5.1', C.bendKb(1,90).k, 0.50, 0);
 const withBend=analyze(Object.assign({},pipe,{Q:200,twMode:'const',twElev:104,bendDeg:90,bendRD:1}));
 const noBend=analyze(Object.assign({},pipe,{Q:200,twMode:'const',twElev:104}));
 must('Bend loss raises HDS-5 outlet-control headwater and is zero when no bend is set', withBend.Hb>0&&withBend.HWoHDS>noBend.HWoHDS&&noBend.Hb===0);
 chk('Table 5.2a 45° skew at HW/D = 1 keeps 222/240 of the capacity', C.skewRatio(1,45).factor, 222/240, 0.1);
 // HEC-14 Eq. 5.1 SI example: D = 457 mm, Q = 0.764 m³/s, S = 2%, Hd = 2, σ = 1.87, t = 30 min → Ws 8.82 m, Ls 7.06 m, Vs 27.8 m³, Lm 2.82 m.
 const sc=C.scourHole({US:false,Q:0.764,D:0.457,S:0.02,Hd:2,sigma:1.87,tMin:30});
 chk('HEC-14 scour width (m)', sc.ws, 8.82, 1);
 chk('HEC-14 scour length (m)', sc.ls, 7.06, 1);
 chk('HEC-14 scour volume (m3)', sc.vs, 27.8, 1);
 chk('HEC-14 max-depth station 0.4 Ls (m)', sc.Lm, 2.82, 1);
 const tx=C.txdotRiprap(0.43, 2.65);
 chk('D50 0.43 ft screens to Item 432 12 in protection riprap', tx.thicknessIn, 12, 0);
 must('Flotation note does not invent a cover depth', C.flotationCheck({material:'cmp',inletId:'m_pr',HW:6,D:4,cover:0.4}).some(n=>/does not compute buoyant force|no numeric/i.test(n.text)));
 const rows=C.performanceRows(pipe, 5, 15, 2);
 must('Performance-curve rows carry both outlet-control headwaters', rows.length===3&&rows.every(x=>isFinite(x.HWo)&&isFinite(x.HWoHDS)&&x.HWoHDS>x.HWo));
 const open=analyze(pipe), blocked=analyze(Object.assign({}, pipe, {blockage:0.5}));
 must('Zero blockage keeps the design discharge on the result', open.Q===10&&open.blockage===0&&open.Qhyd===10);
 must('50% blockage raises headwater and keeps the design discharge', blocked.HW>open.HW+0.05&&blocked.Q===10&&Math.abs(blocked.Qhyd-20)<1e-9);
 const Studio=require('./design.js');
 const base={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:box,Q:300,twMode:'const',twElev:101.5};
 const ranked=Studio.rankOptions(base,{allowEl:108,hwDMax:1.5,freeboard:0,minCover:0,crest:110});
 const passing=ranked.filter(x=>x.pass);
 must('Auto-size returns a passing option at or under the allowable headwater', passing.length>0&&passing.every(x=>x.EL<=108.001&&x.HWD<=1.501));
 must('Auto-size lists the smallest passing barrel first', passing.every((x,i)=>i===0||x.area+1e-6>=passing[0].area));
 must('A single 18-in pipe does not pass 300 cfs under El. 108', ranked.some(x=>x.shape==='circular'&&x.barrels===1&&x.rise<1.6&&!x.pass));
 const warns=Studio.inputWarnings({Q:0,Qcheck:-1,cover:-0.5,crest:110,twMode:'const',twElev:112,invIn:100,invOut:101,length:50,allowHW:90,barrels:1});
 must('Input warnings flag zero flow, negative cover, tailwater over the road and an adverse slope', ['Q','cover','twElev','invOut'].every(id=>warns.some(w=>w.id===id&&w.level==='bad')));
 const slow=Studio.sedimentCheck({Vout:1.2,US:true}, true), fast=Studio.sedimentCheck({Vout:4,US:true}, true);
 must('Self-cleansing check uses the 3 ft/s TxDOT minimum', !slow.pass&&fast.pass&&slow.vmin===3);
 const fish=Studio.fishCheck({US:true,Vout:4,V:3,yout:0.3,profile:[[0,0.3]]}, {});
 must('Fish screen fails a fast shallow barrel against the default limits', !fish.vPass&&!fish.dPass&&fish.vmax===2&&fish.dmin===0.5);
 const txRows=Studio.txdotPanel({US:true, design:{EL:111,HW:11,D:5,Vout:14}, designOver:true, check:{EL:112,HW:12,D:5,Vout:15}, checkOver:true, allowEl:108, crest:110, cover:2, minCover:1, criteria:C.criteriaIn(null,true)});
 must('Design overtopping is a fail and the check-flood overtopping is only a check', txRows.some(x=>x.storm==='Design'&&x.item==='Overtopping'&&x.status==='fail')&&txRows.some(x=>x.storm==='Check'&&x.item==='Overtopping'&&x.status==='check'));
 must('Graphics source does not restore an isometric view', !/function drawIso|isocard|Isometric view/.test(require('fs').readFileSync(__dirname+'/graphics.js','utf8')));
}
{console.log('\n-- Flow picture calibration: shallow water vs HDS-5 (visualization tolerance 15% HW, 20% outlet velocity) --');
 function must(name, cond){ok=ok&&!!cond; console.log(`${cond?'PASS':'FAIL'}  ${name}`);}
 const FS=require('./flowsim.js');
 const boxI=pick('box','b_90');
 function cal(name, spec, seconds){
  const c=FS.compare(spec,{seconds});
  console.log(`  ${name}: sim HW ${c.sim.hw.toFixed(2)} vs design ${c.ref.HW.toFixed(2)} (${(c.hwErr*100).toFixed(1)}%), outlet V ${c.sim.vout.toFixed(2)} vs ${c.ref.Vout.toFixed(2)} (${(c.vErr*100).toFixed(1)}%), ${c.ref.control} control`);
  must(name+' headwater within 15%', c.hwErr<=FS.TOL.hw);
  must(name+' outlet velocity within 20%', c.vErr<=FS.TOL.vout);
 }
 cal('6x5 box 300 cfs, tailwater 3.5 ft', {US:true, shape:'box', B:6, D:5, L:200, n:0.012, invIn:100, invOut:98, Q:300, barrels:1, tw:3.5, inlet:boxI, Ke:boxI.Ke, cells:100}, 40);
 cal('6x5 box 300 cfs, tailwater 6 ft', {US:true, shape:'box', B:6, D:5, L:200, n:0.012, invIn:100, invOut:98, Q:300, barrels:1, tw:6, inlet:boxI, Ke:boxI.Ke, cells:80}, 65);
 cal('6x5 box 150 cfs, free outfall', {US:true, shape:'box', B:6, D:5, L:200, n:0.012, invIn:100, invOut:98, Q:150, barrels:1, tw:0, inlet:boxI, Ke:boxI.Ke, cells:80}, 40);
 const fv=require('fs').readFileSync(__dirname+'/flowview.js','utf8');
 must('Flow picture source is not an isometric view', !/drawIso|isometric|perspective camera/i.test(fv));
 must('Velocity legend uses the active speed unit and the same color ramp', /Velocity \(\$\{unit\}\)/.test(fv)&&/paintLegend\(svg, L\.r\.US\?'ft\/s':'m\/s'\)/.test(fv)&&/paintBar\(el\.querySelector\('\.flowscale'\), max\)/.test(fv)&&/flowticks/.test(fv)&&/function paintBar/.test(fv));
 must('Service worker cache is past the profile fix', /culvert-studio-v(3[0-9]|[4-9][0-9])/.test(require('fs').readFileSync(__dirname+'/sw.js','utf8')));
}
{console.log('\n-- HY-8 file, cost rank, bend check, passage, storms --');
 function must(name, cond){ok=ok&&!!cond; console.log(`${cond?'PASS':'FAIL'}  ${name}`);}
 const HY=require('./hy8file.js');
 const sample=require('fs').readFileSync(__dirname+'/fixtures/dg131-crossing.hy8','utf8');
 const proj=HY.parse(sample);
 const c0=proj.crossings[0], v0=c0.culverts[0];
 must('Sample file is the HY-8 7.6 keyword layout', proj.format==='HY8PROJECTFILE76'&&proj.units==='US');
 chk('Sample design discharge', c0.qDesign, 200, 0);
 chk('Sample tailwater elevation', c0.tailwater.elev, 101.5, 0);
 must('Sample tailwater is constant', c0.tailwater.mode==='const');
 must('Sample barrel is a 54 in concrete pipe', v0.shape==='circular'&&v0.material==='concrete'&&v0.inletId==='c_gr_hw');
 chk('Sample rise', v0.rise, 4.5, 0);
 chk('Sample Manning n', v0.n, 0.012, 0);
 chk('Sample inlet invert', v0.invIn, 100, 0);
 chk('Sample outlet invert', v0.invOut, 98, 0);
 chk('Sample barrel length along the invert', v0.length, Math.hypot(200,2), 0.01);
 const again=HY.parse(HY.write(proj));
 const w=again.crossings[0].culverts[0];
 chk('Round-trip rise', w.rise, 4.5, 0);
 chk('Round-trip design Q', again.crossings[0].qDesign, 200, 0);
 chk('Round-trip tailwater', again.crossings[0].tailwater.elev, 101.5, 0);
 must('Round-trip keeps the groove-end inlet note', w.inletId==='c_gr_hw');
 const Cul=require('./calc.js').Culvert;
 const sl=Cul.taperIC({type:'slope',Bf:8,taper:4,St:2,T:2},400,0.044,1,5,5);
 must('Slope-tapered bend loss is positive and above the throat chart', sl.HWb>sl.HWt&&sl.bendLoss>0);
 const side=Cul.taperIC({type:'side',Bf:9,taper:4},400,0.043,1,5,5);
 must('Side-tapered inlet has no bend check', side.HWb==null&&side.ctrl!=='bend');
 const Studio=require('./design.js');
 const boxIn=pick('box','b_90');
 const base={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:boxIn,Q:300,twMode:'const',twElev:101.5};
 const priced=Studio.rankOptions(base,{allowEl:108,hwDMax:1.5,freeboard:0,minCover:0,crest:110,costs:Studio.DEFAULT_COSTS});
 const passC=priced.filter(x=>x.pass);
 must('Cost rank keeps feasible options first', passC.length>0&&priced.slice(0,passC.length).every(x=>x.pass));
 must('Feasible options are cheapest first', passC.every((x,i)=>i===0||x.cost+1e-6>=passC[i-1].cost));
 chk('Box cost is unit price times length, barrels and span', Studio.optionCost({shape:'box',material:'concrete',barrels:2,span:5}, {boxConcrete:100}, 50), 50000, 0);
 const wide=Studio.aopCheck({span:8,barrels:2,rise:5,bankfull:6,embed:1.6,widthMin:1,embedMin:0.3});
 const narrow=Studio.aopCheck({span:4,barrels:1,rise:5,bankfull:6,embed:0.5,widthMin:1,embedMin:0.3});
 must('Stream-simulation screen passes a wide embedded barrel', wide.widthPass&&wide.embedPass&&Math.abs(wide.ratio-8/6)<1e-9);
 must('Stream-simulation screen fails a narrow shallow barrel', !narrow.widthPass&&!narrow.embedPass);
 const Storms=require('./storms.js');
 const peaks=Storms.peaksFromRational({C:0.5,A:20,tc:15,rows:[[0.8,40,10],[0.8,50,10],[0.8,60,10],[0.8,70,10],[0.8,80,10],[0.8,90,10]]});
 chk('Rational 10-year peak uses Eq. 4-21', peaks[2].Q, 0.5*(60/Math.pow(15+10,0.8))*20, 0.01);
 must('Six return periods are returned in order', peaks.map(p=>p.rp).join()==='2,5,10,25,50,100');
 const judged=Storms.judge([{rp:50,Q:100,result:{EL:109}},{rp:100,Q:160,result:{EL:111}}], 108, 50);
 must('Design storm fails above the allowable headwater and the 100-year is a check', judged[0].status==='fail'&&judged[0].role==='design'&&judged[1].status==='check'&&judged[1].role==='check');
 must('New panels are not an isometric view', !/drawIso|isometric|perspective camera/i.test(require('fs').readFileSync(__dirname+'/studio.js','utf8')+require('fs').readFileSync(__dirname+'/compare.js','utf8')));
 const pipeIn=pick('circular','c_gr_hw');
 const pipePic=require('./flowsim.js').compare({US:true,shape:'circular',B:4.5,D:4.5,L:200,n:0.012,invIn:100,invOut:98,Q:200,barrels:1,tw:3.5,inlet:pipeIn,Ke:pipeIn.Ke,cells:80},{seconds:70});
 must('4.5 ft concrete pipe flow picture is within 15% headwater and 20% outlet velocity once filled', pipePic.ok);
 const spot=require('./graphics.js').drawdownSpot({x0:200,x1:700,text:'Drawdown 3.24 ft', surf:x=>180+(x-200)*0.02, crown:x=>150+(x-200)*0.03, invert:x=>240+(x-200)*0.04});
 const mid=(spot.l+spot.r)/2;
 must('Drawdown label stays left of the outlet headwall wing', spot.r<=700-52&&spot.l>216);
 must('Drawdown label stays below the crown and above the invert', spot.t>150+(mid-200)*0.03+2&&spot.b<240+(mid-200)*0.04-2);
}
{console.log('\n-- Profile labels at 1280, 1440 and 1920 --');
 function must(name, cond){ok=ok&&!!cond; console.log(`${cond?'PASS':'FAIL'}  ${name}`);}
 global.Culvert=require('./calc.js').Culvert;
 const C=global.Culvert, G=require('./graphics.js'), fs=require('fs');
 const css=fs.readFileSync(__dirname+'/style.css','utf8');
 const html=fs.readFileSync(__dirname+'/index.html','utf8');
 must('Telemetry HUD is a strip above the profile drawing', /id="pfhud"[\s\S]{0,120}<svg id="profile"/.test(html));
 must('Desktop profile keeps a 900 by 424 frame', /aspect-ratio:900\/424/.test(css)&&/grid-template-columns:minmax\(0,1\.7fr\) minmax\(340px,0\.7fr\)/.test(css));
 must('HUD strip is not positioned over the drawing', /#pfhud\{position:static/.test(css));
 must('HUD carries the live set above the drawing', /repeat\(6,minmax\(0,1fr\)\)/.test(css)&&/\['FR',num\(/.test(fs.readFileSync(__dirname+'/graphics.js','utf8'))&&/pfexpand/.test(fs.readFileSync(__dirname+'/profile.js','utf8')));
 const af=G.alignFrame;
 function pin(frame,vx,vy){return {x:frame.x+vx*frame.s, y:frame.y+vy*frame.s};}
 const fA=af({left:12,top:30,width:640,height:280},{left:0,top:0,width:700,height:360},900,424);
 const fB=af({left:24,top:60,width:1280,height:560},{left:0,top:0,width:1400,height:720},900,424);
 const pA=pin(fA,206,210), pB=pin(fB,206,210);
 must('Profile layers share one scale at two sizes', fB.w>fA.w&&Math.abs((pB.x-fB.x)/(pA.x-fA.x)-fB.w/fA.w)<1e-6&&Math.abs((pB.y-fB.y)/(pA.y-fA.y)-fB.h/fA.h)<1e-6);
 must('Flow overlay uses that shared frame', /CulvertLabels\.alignFrame/.test(fs.readFileSync(__dirname+'/flowview.js','utf8')));
 must('Seven rail tabs stay on one line', /#railtabs\{display:flex;flex-wrap:nowrap/.test(css)&&/font:600 10px/.test(css));
 function svgWidth(vw){
  const free=vw-16-318-8-8;
  const rail=Math.max(340, free*0.7/2.4);
  return free-rail-26;
 }
 const widths=[1280,1440,1920].map(svgWidth);
 must('Callout size scales up with the canvas and stays readable at 1280', widths[0]<widths[1]&&widths[1]<widths[2]&&12*widths[0]/900>=7.5);
 function clashes(built){
  const t=built.texts, bad=[];
  for(let i=0;i<t.length;i++){
   if(t[i].l<0||t[i].r>built.W||t[i].t<0||t[i].b>built.H) bad.push('outside '+t[i].text);
   for(let j=i+1;j<t.length;j++){
    const w=Math.min(t[i].r,t[j].r)-Math.max(t[i].l,t[j].l);
    const h=Math.min(t[i].b,t[j].b)-Math.max(t[i].t,t[j].t);
    if(w>0.5&&h>0.5) bad.push(t[i].text+' overlaps '+t[j].text);
   }
   for(const g of built.segs){
    const n=Math.max(4,Math.ceil(Math.hypot(g.x2-g.x1,g.y2-g.y1)/6));
    for(let k=0;k<=n;k++){
     const x=g.x1+(g.x2-g.x1)*k/n, y=g.y1+(g.y2-g.y1)*k/n;
     if(x>=t[i].l-g.pad&&x<=t[i].r+g.pad&&y>=t[i].t-g.pad&&y<=t[i].b+g.pad){bad.push(t[i].text+' crosses a line'); break;}
    }
   }
  }
  return bad;
 }
 const road={segs:[[0,110],[300,110]],Lr:40,surface:'paved',Cd:3,twElev:101.5,US:true};
 const boxI=C.INLETS.box.find(i=>i.id==='b_90'), pipeI=C.INLETS.circular.find(i=>i.id==='c_gr_hw');
 const cases=[
  ['6x5 box',{units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:boxI,Q:300,twMode:'const',twElev:101.5,fillZ:3}],
  ['54 in pipe',{units:'US',shape:'circular',span:4.5,rise:4.5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:pipeI,Q:200,twMode:'const',twElev:101.5,fillZ:3}]
 ];
 for(const [name,spec] of cases){
  const r=C.analyze(spec), built=G.buildProfile(spec,r,108,road,null);
  for(const vw of [1280,1440,1920]){
   const scale=svgWidth(vw)/900, svgH=svgWidth(vw)*424/900;
   const low=Math.max.apply(null, built.texts.map(t=>t.b))*scale;
   const bad=clashes(built);
   must(name+' text does not overlap at '+vw, bad.length===0&&low<svgH-2);
  }
  const dd=built.texts.find(t=>/^DRAWDOWN /.test(t.text));
  must(name+' labels drawdown depth as DRAWDOWN and keeps VOUT for velocity', !!dd&&dd.r<=694-52&&!/>[^<]*VOUT/.test(built.svg)&&/class="k">VOUT</.test(built.hud));
  must(name+' HUD is a two-column key/value grid with a readable summary', /class="pfgrid"/.test(built.hud)&&/class="pfsum"/.test(built.hud)&&/HW EL/.test(built.hud)&&!/data-part="hw"/.test(built.svg));
  must(name+' barrel keeps air above the free surface', /data-part="water" data-full="0"/.test(built.svg)&&/data-part="crown"/.test(built.svg)&&/data-part="wall"/.test(built.svg));
  must(name+' has hatched headwalls, a frame title, and the HGL EGL dc dn water legend', /url\(#conchatch\)/.test(built.svg)&&/CULVERT PROFILE \/\/ ELEVATION/.test(built.svg)&&['HGL','EGL','dc','dn','WATER'].every(k=>built.texts.some(t=>t.text===k)));
  const gap=built.texts.find(t=>/^AIR GAP /.test(t.text));
  const yOut=r.yout, gapFt=r.D-Math.min(r.D, yOut);
  const Sc=G.scene(spec,r,108,road);
  const xm=gap?(gap.l+gap.r)/2:0, f=gap?(xm-Sc.x0)/Math.max(Sc.x1-Sc.x0,1):0;
  const crown=gap?Sc.Y(spec.invIn+r.D)*(1-f)+Sc.Y(spec.invOut+r.D)*f:0;
  must(name+' air gap is rise minus the water depth', !!gap&&Math.abs(parseFloat(gap.text.replace(/[^\d.]/g,''))-gapFt)<0.05&&/FT|M/.test(gap.text));
  const slope=built.segs.filter(g=>g.x1>400&&g.y2-g.y1>80).sort((a,b)=>(b.y2-b.y1)-(a.y2-a.y1))[0];
  let slopeClear=!!gap&&!!slope;
  if(slopeClear){
   const n=120;
   for(let i=0;i<=n;i++){
    const x=slope.x1+(slope.x2-slope.x1)*i/n, y=slope.y1+(slope.y2-slope.y1)*i/n;
    if(x>=gap.l-4&&x<=gap.r+4&&y>=gap.t-4&&y<=gap.b+4) slopeClear=false;
   }
  }
  must(name+' air gap sits above the outlet crown', !!gap&&gap.b<crown-1&&xm>Sc.x0+(Sc.x1-Sc.x0)*0.65);
  must(name+' air gap clears the embankment slope', slopeClear);
 }
 function inside(poly, x, y){
  let c=false;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++){
   const xi=poly[i][0], yi=poly[i][1], xj=poly[j][0], yj=poly[j][1];
   if(((yi>y)!==(yj>y))&&x<(xj-xi)*(y-yi)/(yj-yi+0)+xi) c=!c;
  }
  return c;
 }
 const base={units:'US',shape:'box',span:6,rise:5,barrels:1,length:200,invIn:100,invOut:98,n:0.012,inlet:boxI,twMode:'const',twElev:101.5};
 const elOf=q=>C.analyze(Object.assign({}, base, {Q:q})).EL;
 let prevEL=null, jump=0;
 for(let q=340;q<=420;q+=5){const EL=C.balance(q, elOf, road).EL; if(prevEL!=null) jump=Math.max(jump, Math.abs(EL-prevEL)); prevEL=EL;}
 must('Headwater stays continuous through overtopping', jump<0.5);
 for(const Qt of [300, 450]){
  const bal=C.balance(Qt, elOf, road);
  const spec=Object.assign({}, base, {Q:bal.Qc}), r=C.analyze(spec);
  const E=G.embankment(spec, r, 108, road);
  const poly=[[E.toeU,E.yi],[E.roadL,E.road],[E.roadR,E.road],[E.toeD,E.yo],[E.x1,E.yo],[E.x0,E.yi]];
  const crown=x=>{const u=(x-E.x0)/Math.max(E.x1-E.x0,1); return E.Y(spec.invIn+r.D)*(1-u)+E.Y(spec.invOut+r.D)*u;};
  const yHW=E.Y(r.EL), yTW=E.Y(101.5);
  const segs=G.liveWater(Object.assign({yHW, yTW, barrel:[{x:E.x0+20, ys:crown(E.x0+20)+8, yb:E.yi, v:1},{x:E.x1-20, ys:crown(E.x1-20)+8, yb:E.yo, v:1}]}, E));
  let wetFill=0;
  segs.forEach(seg=>seg.forEach(pt=>{
   if(pt.yb-pt.ys<1.5) return;
   const y=pt.ys+(pt.yb-pt.ys)*0.45;
   if(inside(poly, pt.x, y)&&y<crown(pt.x)-1) wetFill++;
  }));
  must('Pools stay out of the embankment at Q '+Qt, wetFill===0);
  const poolPts=segs.filter(s=>s.kind==='hw'||s.kind==='tw').reduce((a,s)=>a.concat(s),[]);
  const inBarrel=poolPts.some(pt=>pt.x>E.x0+1&&pt.x<E.x1-1);
  must('Pools stop at the headwalls at Q '+Qt, !inBarrel&&segs.some(s=>s.kind==='hw')&&segs.some(s=>s.kind==='tw')&&segs.some(s=>s.kind==='barrel'));
  const sheets=segs.filter(s=>s.kind==='sheet');
  const sheetPts=sheets.reduce((a,s)=>a.concat(s),[]);
  if(yHW<E.road-1){
   const underHW=sheetPts.every(pt=>pt.ys>=yHW-0.4);
   const thin=sheetPts.every(pt=>pt.yb-pt.ys<=(E.road-yHW)+1.2);
   must('Overtopping sheet follows the headwater and stays on the crest at Q '+Qt, sheetPts.length>1&&Math.abs(sheetPts[0].ys-yHW)<1.2&&sheetPts[sheetPts.length-1].ys>sheetPts[0].ys&&underHW&&thin);
  } else must('No overtopping sheet below the crest at Q '+Qt, sheets.length===0);
 }
 function sheetArea(seg){
  if(!seg||seg.length<2) return 0;
  const poly=seg.map(p=>[p.x,p.ys]).concat(seg.slice().reverse().map(p=>[p.x,p.yb]));
  let a=0;
  for(let i=0,j=poly.length-1;i<poly.length;j=i++) a+=poly[j][0]*poly[i][1]-poly[i][0]*poly[j][1];
  return Math.abs(a)/2;
 }
 const peak=470, areas=[];
 for(let q=20;q<=peak*1.2;q+=8){
  const b=C.balance(q, elOf, road);
  const spec=Object.assign({}, base, {Q:b.over?b.Qc:q}), r=C.analyze(spec);
  const E=G.embankment(spec, r, 108, road);
  const segs=G.liveWater(Object.assign({yHW:E.Y(b.EL), yTW:E.Y(101.5), barrel:[{x:1,ys:1,yb:2},{x:2,ys:1,yb:2}]}, E));
  areas.push(segs.filter(s=>s.kind==='sheet').reduce((a,s)=>a+sheetArea(s),0));
 }
 let smooth=true;
 for(let i=1;i<areas.length;i++){
  const hi=Math.max(areas[i], areas[i-1]), lo=Math.min(areas[i], areas[i-1]);
  if(lo>=1&&hi>3*lo) smooth=false;
 }
 must('Overtopping sheet area changes smoothly up to 1.2x the peak', smooth&&areas[areas.length-1]>areas[0]);
 const from={p:{invIn:100,invOut:98,length:200}, r:{EL:108, HW:8, yout:3.2, Vout:12, profile:[[0,2],[200,4]], hgl:[[0,2,3],[200,4,5]]}};
 const to={p:{invIn:100,invOut:98,length:200}, r:{EL:110.2, HW:10.2, yout:3.6, Vout:14, profile:[[0,3],[100,3.4],[200,5]], hgl:[[0,3,4],[200,5,6]]}};
 const mid=G.mixVis(from, to, 0.5, to.p, to.r);
 must('Surface elevations ease between frames', Math.abs(mid.r.EL-109.1)<1e-6&&mid.r.profile[0][1]>2&&mid.r.profile[0][1]<3&&mid.r.profile[mid.r.profile.length-1][1]>4&&mid.r.profile[mid.r.profile.length-1][1]<5);
 must('Flow picture uses the clipped pools and labels stay above it', /liveWater/.test(fs.readFileSync(__dirname+'/flowview.js','utf8'))&&/appendChild\(notes\)/.test(fs.readFileSync(__dirname+'/graphics.js','utf8'))&&/z-index:6/.test(css));
}
{console.log('\n-- Published HY-8 comparisons (HDS-5 Design Guideline 1; pass if within 0.10 ft or 5%) --');
 function must(name, cond){ok=ok&&!!cond; console.log(`${cond?'PASS':'FAIL'}  ${name}`);}
 const rows=require('./hy8val.js').compareAll(require('./calc.js').Culvert);
 rows.forEach(r=>{
  const hw=r.metrics.find(m=>m.label==='Headwater depth');
  console.log(`  ${r.name}: Studio HW ${hw.got.toFixed(2)} ft vs published ${hw.pub.toFixed(2)} ft (${hw.diff.toFixed(2)} ft, ${hw.pct.toFixed(1)}%), ${r.got.control} vs ${r.pub.control}, ${r.pass?'PASS':'FAIL'}`);
  must(r.name+' headwater depth within '+(r.id==='cmp60'?'0.50':'0.10')+' ft or 5%, and control matches', r.pass);
 });
 { // 60 in CMP, 45° bevel: the form prints a nomograph H of 6.3 ft, so hold H to the form's own Eq. (7) instead.
  const C=require('./calc.js').Culvert, inlet=C.INLETS.circular.find(i=>i.id==='c_bv45');
  const r=C.analyze({units:'US', shape:'circular', span:5, rise:5, barrels:1, length:200, invIn:100, invOut:98, n:0.024, inlet, twMode:'const', Q:200, twElev:101.5});
  const A=Math.PI*25/4, R=5/4, V=200/A, H7=(1+0.2+29*0.024*0.024*200/Math.pow(R,1.33))*V*V/(2*32.174);
  console.log(`  60 in CMP, 45° bevel: H ${r.H.toFixed(3)} ft vs Eq. (7) ${H7.toFixed(3)} ft; HDS-5 Elho ${r.ELhoHDS.toFixed(2)} ft vs printed 108.9 ft`);
  must('60 in CMP, 45° bevel: outlet-control loss H matches HDS-5 form Eq. (7) (ke 0.2, n 0.024) within 0.02 ft', Math.abs(r.H-H7)<=0.02);
  must('60 in CMP, 45° bevel: HDS-5 Elho = outlet invert + ho + H', Math.abs(r.ELhoHDS-(98+r.hoHDS+r.H))<1e-9);
 }
 must('HY-8 validation source is not an isometric view', !/drawIso|isometric|perspective camera/i.test(require('fs').readFileSync(__dirname+'/hy8val.js','utf8')));
}
{console.log('\n-- Form faults and report clock --');
 function must(name, cond){ok=ok&&!!cond; console.log(`${cond?'PASS':'FAIL'}  ${name}`);}
 const fs=require('fs');
 const app=fs.readFileSync(__dirname+'/app.js','utf8');
 const rep=fs.readFileSync(__dirname+'/report.js','utf8');
 const body=app.match(/function hardFaults\(p\)\{([\s\S]*?return m;)\}/);
 const hardFaults=new Function('p', body[1]);
 const bad=hardFaults({length:-10, rise:5, Q:300, barrels:1, invIn:100, invOut:98});
 must('A negative barrel length is named Length must be > 0', bad[0]==='Length must be > 0'&&bad.length===1);
 must('Valid geometry produces no hard fault', hardFaults({length:200, rise:5, Q:300, barrels:1, invIn:100, invOut:98}).length===0);
 must('Invalid inputs replace the profile, curve, and result instead of keeping the last drawing', /function showFault/.test(app)&&/Fix inputs/.test(app)&&/fixinputs/.test(app)&&/window\.LAST=null/.test(app));
 const clock=rep.match(/function formatReportTime\(date\)\{[\s\S]*?\n\}/);
 eval(clock[0]);
 const stamp=formatReportTime(new Date('2026-07-15T18:00:00Z'));
 must('Report time is America/Chicago with a CT label', /America\/Chicago/.test(rep)&&/\+' CT'/.test(clock[0])&&stamp.endsWith(' CT')&&!/UTC|GMT/.test(stamp)&&/13:00/.test(stamp));
 const gfx=fs.readFileSync(__dirname+'/graphics.js','utf8');
 must('HUD status words are PASS, CHECK, and FAIL', /chip='CHECK'/.test(gfx)&&!/chip='WARN'/.test(gfx));
 must('HUD riprap cell names the HEC-14 class', /RIPRAP/.test(gfx)&&/CL \$\{apron\.cls\}/.test(gfx));
}
console.log(ok?'\nALL CHECKS PASSED':'\nSOME CHECKS FAILED'); process.exit(ok?0:1);
