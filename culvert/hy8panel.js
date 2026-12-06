/* In-app table of the published HY-8 comparisons in hy8val.js. */
(function(){
const V=window.HY8Val, C=window.Culvert;
if(!V||!C) return;
const box=document.getElementById('hy8body');
if(!box) return;
const f=(x,d)=>isFinite(x)?(d==null?(+x).toFixed(2):(+x).toFixed(d)):'—';
const sign=x=>(x>0?'+':'')+f(x,2);
function paint(){
  const rows=V.compareAll(C);
  const n=rows.filter(r=>r.pass).length;
  box.innerHTML='<p class="muted">'+n+' of '+rows.length+' published cases pass.</p><details class="method"><summary>Method notes</summary><p>FHWA HDS-5 Design Guideline 1. This page did not run the HY-8 Windows program. A row passes within 0.10 or 5% on headwater depth, and on velocity or discharge where those are printed, unless its source note gives another headwater tolerance. Control must match.</p></details>'
    +rows.map(r=>{
      const hw=r.metrics.find(m=>m.label==='Headwater depth');
      const v=r.metrics.find(m=>m.label==='Outlet velocity');
      const bits=['HW '+f(hw.pub)+' → '+f(hw.got)+' ft ('+sign(hw.diff)+' ft, '+f(hw.pct,1)+'%)'];
      if(v) bits.push('V '+f(v.pub)+' → '+f(v.got)+' ft/s');
      r.metrics.filter(m=>/discharge|onset/.test(m.label)).forEach(m=>bits.push(m.label+' '+f(m.pub,1)+' → '+f(m.got,1)));
      return '<article class="hyrow '+(r.pass?'pass':'fail')+'"><div class="hytop"><b>'+r.name+'</b><span class="rb">'+(r.pass?'PASS':'FAIL')+'</span></div>'
        +'<div class="hynum">'+bits.join(' · ')+' · '+r.got.control+(r.got.control===r.pub.control?'':' (published '+r.pub.control+')')+'</div>'
        +'<details class="src"><summary><a href="https://www.fhwa.dot.gov/engineering/hydraulics/pubs/12026/hif12026.pdf" target="_blank" rel="noopener">'+r.cite+'</a></summary><p>'+r.source+(r.note?' '+r.note:'')+'</p></details></article>';
    }).join('');
}
paint();
window.HY8Panel={paint};
})();
