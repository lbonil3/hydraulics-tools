/* Client-side PDF of the Design Report (vendored jsPDF; no CDN). Works in iOS home-screen apps where window.print() is a no-op. */
(function(){
let img=null,imgKey='',iimg=null,iKey='';
const W2A={'≤':'<=','≥':'>=','→':'->','←':'<-','≈':'~','₁':'1','₂':'2','ₙ':'n','ᶜ':'c','√':'sqrt','−':'-','\u00a0':' ','\u2009':' ','\u202f':' '};
function clean(t){return String(t||'').replace(/[\s\S]/g,ch=>{if(W2A[ch]!=null)return W2A[ch];const c=ch.charCodeAt(0);
  if(c<256||'€‚ƒ„…†‡ˆ‰Š‹ŒŽ‘’“”•–—˜™š›œžŸ'.includes(ch))return ch;return '?';}).replace(/[ \t]+/g,' ').trim();}
// Rasterise the desktop profile SVG once per render so the click handler stays synchronous (keeps iOS user activation for share()).
function prepInlet(){const sv=document.querySelector('#report .rinlet svg');if(!sv)return;const k=sv.outerHTML;if(k===iKey)return;iKey=k;
  const c=sv.cloneNode(true);c.setAttribute('width','720');c.setAttribute('height','420');c.insertAdjacentHTML('afterbegin','<style>text{font-family:Helvetica,Arial,sans-serif}</style>');
  const im=new Image();im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=1080;cv.height=630;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1080,630);g.drawImage(im,0,0,1080,630);iimg=cv.toDataURL('image/jpeg',0.9);}catch(e){iimg=null;}};
  im.onerror=()=>{iimg=null;};im.src='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c));}
function prep(){prepInlet();const svg=document.getElementById('profile');if(!svg||!svg.innerHTML)return;const key=svg.innerHTML.length+':'+svg.innerHTML.slice(-200);if(key===imgKey)return;imgKey=key;
  const c=svg.cloneNode(true);c.setAttribute('xmlns','http://www.w3.org/2000/svg');c.setAttribute('width','900');c.setAttribute('height','424');
  c.querySelectorAll('.anim').forEach(e=>e.remove());
  const ink={'#0b0d10':'#f7f8fa','#10141a':'#e8edf2','#14181e':'#e4e9ef','#0c1014':'#fbfcfd','#12161c':'#ffffff','#e7eef5':'#1a2330','#d5dde6':'#24323c','#c5d0dc':'#334155','#9aa6b2':'#526070','#8b97a6':'#526070','#3ec6ff':'#0b6f8a','#1cb0d0':'#1a6f8a','#2a3340':'#c5d0dc'};
  c.querySelectorAll('*').forEach(el=>{['fill','stroke'].forEach(a=>{const v=(el.getAttribute(a)||'').toLowerCase(); if(ink[v]) el.setAttribute(a, ink[v]);});});
  c.insertAdjacentHTML('afterbegin','<style>text{font-family:Helvetica,Arial,sans-serif;font-size:13px}</style>');
  const url='data:image/svg+xml;charset=utf-8,'+encodeURIComponent(new XMLSerializer().serializeToString(c));const im=new Image();
  im.onload=()=>{try{const cv=document.createElement('canvas');cv.width=1800;cv.height=848;const g=cv.getContext('2d');g.fillStyle='#fff';g.fillRect(0,0,1800,848);g.drawImage(im,0,0,1800,848);img=cv.toDataURL('image/jpeg',0.9);}catch(e){console.warn('profile raster failed',e);img=null;}};
  im.onerror=()=>{img=null;};im.src=url;}
function build(){const {jsPDF}=window.jspdf;const doc=new jsPDF({unit:'pt',format:'letter'});
  const PW=612,PH=792,M=48,CW=PW-2*M;let y=M;
  const need=h=>{if(y+h>PH-M){doc.addPage();y=M;}};
  const text=(t,size,style,color,indent)=>{t=clean(t);if(!t)return;indent=indent||0;doc.setFont('helvetica',style||'normal');doc.setFontSize(size);doc.setTextColor(...(color||[20,20,20]));
    const lines=doc.splitTextToSize(t,CW-indent),lh=size*1.3;for(const l of lines){need(lh);doc.text(l,M+indent,y+size);y+=lh;}};
  const R=document.getElementById('report');if(!R)throw new Error('no report');
  const seal=window.SEAL||{};
  text('Culvert hydraulic report',16,'bold',[31,78,121]);
  text('FHWA HDS-5, with TxDOT Hydraulic Design Manual checks where a criterion is named.',9,'normal',[80,90,100]);
  y+=4;
  const L=window.LAST;
  if(L&&L.p&&L.r){
    const p=L.p, r=L.r, u=r.US?'ft':'m', q=r.US?'cfs':'m3/s';
    text('Project',12,'bold',[31,78,121]);
    text('Project: '+(seal.project||'—')+'    Engineer: '+(seal.name||'—'),10);
    text('Firm: '+(seal.firm||'—')+'    License: '+(seal.lic||'—')+'    Date: '+new Date().toLocaleDateString(),10);
    text('Inputs',12,'bold',[31,78,121]);
    text((p.shape==='box'?'Box '+p.span+' × '+p.rise:('Pipe D '+p.rise))+' '+u+', '+((p.barrels||1))+' barrel(s), n '+p.n+', L '+p.length+' '+u+', inverts '+p.invIn+' to '+p.invOut+' '+u+'.',10);
    text('Design Q '+p.Q+' '+q+'. Allowable HW el. '+(isFinite(L.allow)?L.allow:'—')+' '+u+'. Control '+r.control+', HW '+r.HW.toFixed(2)+' '+u+' (El. '+r.EL.toFixed(2)+'). Outlet velocity '+r.Vout.toFixed(2)+' '+(r.US?'ft/s':'m/s')+'.',10);
    try{const ap=window.Culvert.riprapApron({US:r.US,Q:r.Q,D:r.D,TW:p.twMode==='none'?0:r.TW,yn:r.yn,supercritical:isFinite(r.dc)&&r.yout<r.dc});
      if(ap) text('Outlet protection: riprap apron about '+ap.L.toFixed(0)+' '+u+' (HEC-14 screening in the profile). Confirm the class with the district.',10);
    }catch(e){}
    const q0=+document.getElementById('Qmin')&&+document.getElementById('Qmin').value, q1=+document.getElementById('Qmax')&&+document.getElementById('Qmax').value;
    if(q1>q0){text('Performance',12,'bold',[31,78,121]);
      const rows=window.Culvert.performanceRows(p,q0,q1,6);
      rows.forEach(row=>{text(row.Q.toFixed(0)+' '+q+'   HW '+row.HW.toFixed(2)+' '+u+'   '+row.control+'   outlet '+row.yout.toFixed(2)+' '+u+'   V '+row.Vout.toFixed(2),9);});}
    const hy=document.getElementById('hy8body');
    if(hy&&hy.innerText.trim()){text('Validation vs published HY-8',12,'bold',[31,78,121]); text(hy.innerText.replace(/\s+/g,' ').slice(0,1400),8,'normal',[40,40,40]);}
  }
  const sm=R.querySelector('.rhead small');if(sm)text(sm.innerText,9,'normal',[90,90,90]);y+=6;
  if(img){const h=CW*424/900;need(h+8);doc.addImage(img,'JPEG',M,y,CW,h);y+=h+10;}
  for(const el of R.children){if(el.classList.contains('rhead'))continue;
    const tag=el.tagName;
    if(tag==='H4'){y+=6;need(30);text(el.innerText,13,'bold',[31,78,121]);y+=2;}
    else if(tag==='TABLE'){for(const tr of el.querySelectorAll('tr')){const th=clean(tr.querySelector('th')?.innerText),td=clean(tr.querySelector('td')?.innerText);
        doc.setFontSize(10);doc.setFont('helvetica','normal');const lines=doc.splitTextToSize(td,CW-150),h=Math.max(1,lines.length)*13+4;need(h);
        doc.setFont('helvetica','bold');doc.setTextColor(60,60,60);doc.text(doc.splitTextToSize(th,140),M,y+10);
        doc.setFont('helvetica','normal');doc.setTextColor(20,20,20);doc.text(lines,M+150,y+10);
        doc.setDrawColor(225);doc.line(M,y+h-1,M+CW,y+h-1);y+=h;}}
    else if(tag==='UL'){for(const li of el.querySelectorAll('li')){const b=li.querySelector('.rb'),bt=b?b.innerText:'';const body=clean(li.innerText.replace(bt,''));
        const col={PASS:[46,125,50],CHECK:[214,138,0],FAIL:[192,57,43],INFO:[96,125,139]}[bt]||[96,125,139];
        doc.setFontSize(10);const lines=doc.splitTextToSize(body,CW-58),h=lines.length*13+6;need(h);
        doc.setFillColor(...col);doc.roundedRect(M,y+1,48,13,2,2,'F');doc.setTextColor(255);doc.setFont('helvetica','bold');doc.setFontSize(8);doc.text(bt,M+24,y+10.5,{align:'center'});
        doc.setFont('helvetica','normal');doc.setFontSize(10);doc.setTextColor(20,20,20);doc.text(lines,M+58,y+11);y+=h;}}
    else if(tag==='DIV'&&el.classList.contains('rinlet')){if(iimg){const w=CW*0.62,h=w*210/360;need(h+6);doc.addImage(iimg,'JPEG',M,y,w,h);y+=h+6;}}
    else if(tag==='P'){text(el.innerText,el.classList.contains('rnote')?8.5:10.5,'normal',el.classList.contains('rnote')?[90,90,90]:[20,20,20]);y+=5;}
  }
  need(78); y+=8; doc.setDrawColor(30); doc.rect(M,y,CW,64); doc.setFont('helvetica','bold'); doc.setFontSize(10); doc.setTextColor(20); doc.text('Seal', M+8, y+14);
  doc.setFont('helvetica','normal'); doc.setFontSize(9);
  doc.text('The seal appearing on this document was authorized by '+(seal.name||'________________'), M+8, y+30);
  doc.text((seal.firm||'Firm')+'    License '+(seal.lic||'________')+'    Date ________', M+8, y+46);
  doc.text('Signature ________________________________', M+8, y+58); y+=72;
  const n=doc.getNumberOfPages();for(let i=1;i<=n;i++){doc.setPage(i);doc.setFontSize(8);doc.setTextColor(120);doc.text('Culvert Studio · page '+i+' of '+n,PW/2,PH-24,{align:'center'});}
  return doc;}
function deliver(doc){const blob=doc.output('blob'),name='culvert-design-report.pdf';
  let file=null;try{file=new File([blob],name,{type:'application/pdf'});}catch(e){}
  if(file&&navigator.canShare&&navigator.canShare({files:[file]})&&navigator.share){
    return navigator.share({files:[file],title:'Culvert design report'}).catch(e=>{if(e&&e.name!=='AbortError')fallback(blob,name);});}
  fallback(blob,name);}
function fallback(blob,name){const url=URL.createObjectURL(blob);const a=document.createElement('a');a.href=url;a.download=name;a.rel='noopener';document.body.appendChild(a);a.click();a.remove();
  const box=document.querySelector('#report .rhead');if(box&&!box.querySelector('.rlink')){box.insertAdjacentHTML('beforeend',`<a class="rlink" href="${url}" target="_blank" rel="noopener">Open PDF</a>`);}
  setTimeout(()=>{},0);}
document.addEventListener('click',e=>{const b=e.target.closest&&e.target.closest('#report [data-act]');if(!b)return;e.preventDefault();
  if(b.dataset.act==='print'){window.print();return;}
  try{deliver(build());}catch(err){console.error(err);alert('Could not create PDF: '+err.message);}});
window.ReportPDF={prep,build,deliver};
prep();
})();
