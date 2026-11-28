/* Peak flows by return period, and a pass/fail against allowable headwater.
   Rational peaks use TxDOT HDM Eq. 4-21, i = b/(Tc+d)^e, with Tc not below 10 minutes.
   Coefficients come from the rational tool's county table when that page has saved a handoff,
   or from a JSON file the user imports. The storm-sewer network stores one Qin per inlet, not a frequency series. */
(function(root){
const RP=[2,5,10,25,50,100];
function peaksFromRational(o){
  o=o||{};
  const C=+o.C, A=+o.A, tc=Math.max(10,+o.tc||0), rows=o.rows;
  if(!(C>=0)||!(A>0)||!rows||rows.length<6) return [];
  return RP.map((rp,i)=>{
    const k=rows[i]||[];
    const e=+k[0], b=+k[1], d=+k[2];
    const I=b/Math.pow(tc+d,e);
    return {rp, i:I, Q:C*I*A, tc};
  });
}
function fromHandoff(h){
  if(!h||typeof h!=='object') return null;
  const storms=Array.isArray(h.storms)?h.storms.filter(s=>s&&s.rp&&s.Q>0).map(s=>({rp:+s.rp,Q:+s.Q})):[];
  return {designRp:+h.rp||null, Q:+h.Q||null, Q100:+h.Qcheck||null, C:+h.C, A:+h.A, tc:+h.tc, county:h.county||'', zone:h.zone||'', ser:h.ser||'PDS', storms};
}
function fromNetwork(net){
  if(!net||!Array.isArray(net.nodes)) return null;
  const q=net.nodes.reduce((s,n)=>s+(+n.Qin||0),0);
  if(!(q>0)) return null;
  return {label:'Storm-sewer inlets, summed', Q:q, note:'The storm-sewer page stores one inflow per inlet (storm-network-v1), not a 2- through 100-year series. This row is that sum.'};
}
function judge(rows, allowEl, designRp){
  return (rows||[]).map(r=>{
    const role=r.rp===100?'check':(r.rp===designRp?'design':'other');
    let status='info', text='No headwater result.';
    if(r.result&&isFinite(r.result.EL)){
      const over=isFinite(allowEl)&&r.result.EL>allowEl+1e-3;
      if(role==='check') status=over?'check':'pass';
      else if(role==='design') status=over?'fail':'pass';
      else status=over?'fail':'pass';
      text='HW El. '+r.result.EL.toFixed(2)+(isFinite(allowEl)?' vs allowable '+(+allowEl).toFixed(2):'');
    }
    return Object.assign({}, r, {role, status, text});
  });
}
const api={RP, peaksFromRational, fromHandoff, fromNetwork, judge};
root.Storms=api;
if(typeof module!=='undefined'&&module.exports) module.exports=api;
})(typeof window!=='undefined'?window:global);
