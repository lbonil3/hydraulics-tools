/* HY-8 7.6 project text (.hy8), the keyword layout used by FHWA HY-8.
   Read from a saved project (for example hds5_example.hy8: HY8PROJECTFILE76).
   A file can hold several crossings; each crossing can hold several culverts.
   Energy-dissipation and scour blocks are skipped. Inlet-edge integers are
   HY-8's own chart indexes: only edge 6 on a circular concrete barrel is tied
   to a chart in this tool (groove end with headwall, the 54 in DG 1.3 file).
   Other edge codes are kept and reported, and this studio's inlet id is
   written in the culvert notes so a file saved here loads the same inlet. */
(function(root){
const SHAPE={1:'circular',2:'box'};
const SHAPE_OUT={circular:1,box:2};
const MAT={1:'concrete',2:'cmp'};
const MAT_OUT={concrete:1,cmp:2,spiral:2};
function nums(s){return String(s||'').trim().split(/\s+/).filter(Boolean).map(Number).filter(n=>isFinite(n));}
function parse(text){
  const lines=String(text||'').replace(/\r/g,'').split('\n');
  const project={title:'',designer:'',units:'US',crossings:[],format:''};
  let cross=null, cul=null, rating=null, ratingPt=null, inNotes=false, noteBuf=[];
  const flushNotes=()=>{if(cul)cul.notes=noteBuf.join('\n').trim(); noteBuf=[]; inNotes=false;};
  lines.forEach(raw=>{
    const line=raw.trim(); if(!line) return;
    const sp=line.indexOf(' ');
    const key=sp<0?line:line.slice(0,sp);
    const rest=sp<0?'':line.slice(sp+1).trim();
    if(key==='HY8PROJECTFILE76'||key.indexOf('HY8PROJECTFILE')===0){project.format=key; return;}
    if(key==='UNITS'){project.units=rest==='1'?'SI':'US'; return;}
    if(key==='PROJTITLE'){project.title=rest; return;}
    if(key==='PROJDESIGNER'){project.designer=rest; return;}
    if(key==='STARTCROSSING'){cross={name:rest||'Crossing',qMin:0,qDesign:0,qMax:0,tailwater:{type:'const',elev:null,channel:null,rating:[]},culverts:[]}; project.crossings.push(cross); cul=null; return;}
    if(key==='ENDCROSSING'){cross=null; return;}
    if(!cross) return;
    if(key==='DISCHARGERANGE'){const n=nums(rest); cross.qMin=n[0]; cross.qDesign=n[1]; cross.qMax=n[2]; return;}
    if(key==='TAILWATERTYPE'){cross.tailwater.typeCode=+rest; return;}
    if(key==='CHANNELGEOMETRY'){const n=nums(rest); if(n.length>=5) cross.tailwater.channel={b:n[0],z1:n[1],z2:n[2],S:n[3],inv:n[4]}; return;}
    if(key==='TWRATINGCURVE'){const n=nums(rest); if(n.length&&cross.tailwater.elev==null) cross.tailwater.elev=n[0]; return;}
    if(key==='RATINGCURVE'){rating={pts:[]}; cross.tailwater.ratingBlock=rating; return;}
    if(key==='END'&&rest==='RATINGCURVE'){if(rating)cross.tailwater.rating=rating.pts.filter(p=>p.flow>0||p.elev>0); rating=null; ratingPt=null; return;}
    if(rating&&key==='FLOW'){ratingPt={flow:+rest,elev:null}; rating.pts.push(ratingPt); return;}
    if(rating&&key==='ELEVATION'&&ratingPt){ratingPt.elev=+rest; return;}
    if(key==='STARTCULVERT'){flushNotes(); cul={name:rest||'Culvert',shapeCode:0,materialCode:0,shape:null,material:null,span:null,rise:null,n:null,barrels:1,embed:0,edge:null,inletId:null,staIn:0,invIn:null,staOut:null,invOut:null,length:null,notes:''}; cross.culverts.push(cul); return;}
    if(key==='ENDCULVERT'){flushNotes(); cul=null; return;}
    if(!cul) return;
    if(key==='CULVERTSHAPE'){cul.shapeCode=+rest; cul.shape=SHAPE[cul.shapeCode]||null; return;}
    if(key==='CULVERTMATERIAL'){cul.materialCode=+rest; cul.material=MAT[cul.materialCode]||null; return;}
    if(key==='BARRELDATA'){const n=nums(rest); cul.span=n[0]; cul.rise=n[1]; cul.n=n[2]; return;}
    if(key==='NUMBEROFBARRELS'){cul.barrels=Math.max(1,Math.round(+rest)||1); return;}
    if(key==='EMBEDDEPTH'){cul.embed=+rest||0; return;}
    if(key==='INLETEDGETYPE'){cul.edge=+rest; return;}
    if(key==='INVERTDATA'){const n=nums(rest); cul.staIn=n[0]; cul.invIn=n[1]; cul.staOut=n[2]; cul.invOut=n[3]; if(n.length>=4) cul.length=Math.hypot((n[2]-n[0]),(n[3]-n[1])); return;}
    if(key==='STARTCULVNOTES'){inNotes=true; noteBuf=[]; return;}
    if(key==='ENDCULVNOTES'){flushNotes(); const m=/studio-inlet:([A-Za-z0-9_]+)/.exec(cul.notes||''); if(m) cul.inletId=m[1]; return;}
    if(inNotes) noteBuf.push(line);
  });
  project.crossings.forEach(c=>{
    const pts=(c.tailwater.rating||[]).filter(p=>isFinite(p.flow)&&isFinite(p.elev));
    const elevs=pts.map(p=>p.elev);
    const varies=elevs.length>=2&&Math.max.apply(null,elevs)-Math.min.apply(null,elevs)>0.05;
    if(varies){c.tailwater.mode='rating'; c.tailwater.curve=pts;}
    else if(isFinite(c.tailwater.elev)) c.tailwater.mode='const';
    else c.tailwater.mode='none';
    const ch=c.tailwater.channel;
    if(ch&&ch.b>0&&ch.S>0&&c.tailwater.mode!=='rating') c.tailwater.mode='trap';
    c.culverts.forEach(v=>{
      if(v.shape==='circular'&&v.material==='concrete'&&v.edge===6) v.inletId=v.inletId||'c_gr_hw';
    });
  });
  return project;
}
function f6(x){return isFinite(+x)?(+x).toFixed(6):'0.000000';}
function write(project){
  project=project||{};
  const lines=['HY8PROJECTFILE76','UNITS '+(project.units==='SI'?'1':'0'),'WSPOPTION 2','EXITLOSSOPTION 0','PROJTITLE '+(project.title||''),'PROJDESIGNER '+(project.designer||''),'STARTPROJNOTES','ENDPROJNOTES','PROJDATE 0','NUMCROSSINGS '+((project.crossings||[]).length||1)];
  (project.crossings||[]).forEach(c=>{
    lines.push('STARTCROSSING '+(c.name||'Crossing'));
    lines.push('STARTCROSSNOTES','ENDCROSSNOTES');
    lines.push('DISCHARGERANGE '+[c.qMin||0,c.qDesign||0,c.qMax||0].map(f6).join(' '));
    lines.push('DISCHARGEMETHOD 0');
    const tw=c.tailwater||{};
    const elev=isFinite(tw.elev)?tw.elev:(tw.curve&&tw.curve[0]?tw.curve[0].elev:0);
    lines.push('TAILWATERTYPE '+(tw.mode==='trap'?4:tw.mode==='rating'?2:6));
    lines.push('TWRATINGCURVE '+f6(elev)+' 0.000000 0.000000 0.000000');
    const ch=tw.channel||{};
    lines.push('CHANNELGEOMETRY '+[ch.b||0,ch.z1||0,ch.z2||0,ch.S||0,isFinite(ch.inv)?ch.inv:(c.culverts&&c.culverts[0]?c.culverts[0].invOut:0)].map(f6).join(' '));
    const curve=tw.mode==='rating'&&tw.curve&&tw.curve.length?tw.curve:[{flow:0,elev:elev}];
    lines.push(' RATINGCURVE',' NUMPOINTS '+curve.length);
    curve.forEach(p=>{lines.push(' FLOW '+f6(p.flow)); lines.push(' ELEVATION '+f6(p.elev)); lines.push(' VELOCITY 0.000000');});
    lines.push(' END RATINGCURVE');
    lines.push('NUMCULVERTS '+((c.culverts||[]).length||1));
    (c.culverts||[]).forEach(v=>{
      lines.push('STARTCULVERT '+(v.name||'Culvert 1'));
      const shape=SHAPE_OUT[v.shape]||1, mat=MAT_OUT[v.material]||1;
      lines.push('CULVERTSHAPE '+shape);
      lines.push('CULVERTMATERIAL '+mat);
      lines.push('BARRELDATA '+[v.span,v.rise,v.n,0].map(f6).join(' '));
      lines.push('EMBEDDEPTH '+f6(v.embed||0));
      lines.push('INLETEDGETYPE '+(v.edge!=null?v.edge:(v.inletId==='c_gr_hw'?6:0)));
      lines.push('NUMBEROFBARRELS '+(v.barrels||1));
      lines.push('INVERTDATA '+[v.staIn||0,v.invIn,v.staOut!=null?v.staOut:(v.staIn||0)+(v.length||0),v.invOut].map(f6).join(' '));
      lines.push('STARTCULVNOTES');
      if(v.inletId) lines.push('studio-inlet:'+v.inletId);
      if(v.notes) lines.push(v.notes);
      lines.push('ENDCULVNOTES');
      lines.push('ENDCULVERT '+(v.name||'Culvert 1'));
    });
    lines.push('ENDCROSSING '+(c.name||'Crossing'));
  });
  lines.push('ENDPROJECTFILE');
  return lines.join('\n')+'\n';
}
const api={parse,write,SHAPE,MAT};
root.HY8File=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:global);
