const escape = value => String(value ?? '').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
const pct = n => n == null ? '—' : n.toFixed(2)+'%';
const title = s => '<h4>'+escape(s)+'</h4>';
const para = s => '<p>'+escape(s)+'</p>';
function table(headers, rows) {
  return '<div class="table-wrap" tabindex="0" aria-label="Scrollable data table"><table><thead><tr>'+headers.map(h=>'<th scope="col">'+escape(h)+'</th>').join('')+'</tr></thead><tbody>'+rows.map(row=>'<tr>'+row.map(x=>'<td>'+escape(x)+'</td>').join('')+'</tr>').join('')+'</tbody></table></div>';
}
function trace(t) {
  if (!t) return '';
  const steps=t.steps.slice(0,-1), weighted=steps[0].operation==='add';
  const vals=steps.map(s=>weighted?s.contribution:s.after);
  const caption=weighted?'Weighted contributions in calculation order':'Lookup states in calculation order';
  const explainStep=(s,i)=>'Step '+(i+1)+' of '+steps.length+' · Position '+s.position+' · '+(weighted?
    s.digit+' × '+s.weight+' = '+s.product+(s.product!==s.contribution?' → '+s.contribution:'')+' · Running sum '+s.sum:
    'Digit '+s.digit+(s.mapped===undefined?'':' → '+s.mapped)+' · State '+s.before+' → '+s.after);
  return '<figure class="trace-figure"><figcaption>'+caption+'</figcaption><div class="trace" aria-hidden="true">'+vals.map((x,i)=>'<i title="'+escape(explainStep(steps[i],i))+'" data-reading="'+escape(explainStep(steps[i],i))+'" style="height:'+Math.max(2,100*x/Math.max(1,...vals))+'%"></i>').join('')+'</div><label>Inspect step <input type="range" min="1" max="'+steps.length+'" value="1"></label><output>'+escape(explainStep(steps[0],0))+'</output></figure><details><summary>Calculation steps</summary>'+
    table(weighted?['Position¹','Digit','Weight','Product','Contribution','Running sum']:['Position¹','Digit','Before','Mapped digit','After'],
    steps.map(s=>weighted?[s.position,s.digit,s.weight,s.product,s.contribution,s.sum]:[s.position,s.digit,s.before,s.mapped??'—',s.after]))+para('¹ Positions start at zero from the left. Expected check digit: '+t.checkDigit)+ '</details>';
}
export function renderResult(key,r) {
  if(key==='benchmark'){
    const overview=table(['Algorithm','Tested','Detected','Rate','Format','Checksum','ms'],r.rows.map(v=>[v.algorithm,v.tested,v.detected,pct(v.detectionPercentage),v.formatRejections,v.checksumRejections,v.elapsedMs.toFixed(2)]));
    return title('Matched detection rates')+para('Seed '+r.seed+' · '+r.cases+' synthetic cases. All algorithms receive the same edits on eleven payload digits. EAN-13 has one fixed leading zero. Fixed-length profiles reject insertions and deletions on format alone.')+
      '<div class="comparison-bars">'+r.rows.map(v=>'<button type="button" data-comparison="'+escape(v.algorithm+' detected '+v.detected+' of '+v.tested+' tested edits. Format rejections: '+v.formatRejections+'. Checksum rejections: '+v.checksumRejections+'.')+'"><span>'+escape(v.algorithm)+'</span><i style="--rate:'+Number(v.detectionPercentage)+'%"></i><b>'+pct(v.detectionPercentage)+'</b></button>').join('')+'</div><output class="comparison-reading" aria-live="polite">Select an algorithm to inspect its result.</output>'+overview+'<details><summary>Compare error categories</summary>'+table(['Algorithm','Error category','Detected','Events','Observed rate'],r.rows.flatMap(row=>Object.entries(row.byType).map(([type,v])=>[row.algorithm,type,v.detected,v.tested,pct(v.tested?100*v.detected/v.tested:null)])))+'</details>'+
      para('Theory: all five detect single substitutions. Verhoeff and Damm also detect every unequal adjacent swap. The measured rates above include other error types.');
  }
  if(key==='validate') return title(r.status.valid?'Valid checksum':r.status.reason==='format'?'Format rejected':'Checksum rejected')+para(r.status.message)+trace(r.trace);
  if(key==='generate') return title(r.complete)+para('Calculated check digit: '+r.checkDigit)+trace(r);
  if(key==='recover') return title(r.completions.length+' valid completions')+para(r.tested+' assignments tested')+table(['Completion'],r.completions.map(n=>[n]));
  if(key==='correct') return title(r.candidates.length+' possible repairs')+para(r.message)+para(r.status.message)+table(['Candidate','Edit','Positions'],r.candidates.map(t=>[t.modified,t.errorType,t.changedPositions.join(', ')]));
  if(key==='analyze') return title(r.detected?'Edit detected':'Edit passed')+para(r.explanation)+[r.before,r.after].map(v=>'<details><summary>'+escape(v.number)+'</summary>'+ (v.steps.length?trace({steps:v.steps,checkDigit:v.expected}):para(v.validation.message))+'</details>').join('');
  if(key==='mutate') return title(r.totalErrorsTested?pct(r.detectionPercentage)+' detected':'No eligible changed edits')+
    para('Original '+r.original+' · '+r.totalErrorsTested+' mutation events · '+r.unique+' distinct outputs · '+r.elapsedMs.toFixed(2)+' ms')+
    para(r.errorsDetected+' detected / '+r.totalErrorsTested+' tested · '+r.errorsUndetected+' missed · '+r.formatRejections+' format rejections · '+r.checksumRejections+' checksum rejections')+
    (r.analysis?'<details><summary>Explain first event</summary>'+renderResult('analyze',r.analysis)+'</details>':'')+
    (r.undetectedExamples.length?'<details><summary>Representative misses</summary>'+table(['Modified number','Positions'],r.undetectedExamples.map(t=>[t.modified,t.changedPositions.join(', ')]))+'</details>':'');
  if(key==='counter') return title(r.undetected+' undetected edits')+para(r.mode+' search · '+r.tested+' edits tested')+r.examples.map(t=>'<details><summary>'+escape(t.original)+' → '+escape(t.modified)+'</summary>'+para(t.errorType+' at '+t.changedPositions.join(', '))+para(t.analysis.explanation)+trace({steps:t.analysis.after.steps,checkDigit:t.analysis.after.expected})+'</details>').join('');
  if(key==='optimize') return title(r.best.length+' best weight pairs · '+pct(r.best[0].score))+para('Uniform payload model. Each row lists weights starting nearest the check digit.')+table(['Weights','Score','Payload single','Payload swap','Check single','Check swap','Full single','Full swap'],r.rankings.map(v=>[v.a+' / '+v.b,pct(v.score),pct(v.payload.single),pct(v.payload.adjacent),pct(v.checkDigit.single),pct(v.checkDigit.adjacent),pct(v.complete.single),pct(v.complete.adjacent)]));
  return title(r.total.missed+' missed of '+r.total.tested+' swaps')+para('Rows show the left digit, columns the right. Each cell shows missed / tested. A dash means unobserved.')+
  '<div class="table-wrap" tabindex="0" aria-label="Swap heatmap"><table class="heat"><thead><tr><th>L / R</th>'+Array.from({length:10},(_,i)=>'<th>'+i+'</th>').join('')+'</tr></thead><tbody>'+r.matrix.map((row,i)=>'<tr><th>'+i+'</th>'+row.map((v,j)=>'<td class="'+(v.missed?'miss':v.tested?'hit':'empty')+'">'+(v.tested?'<button type="button" data-cell="'+i+','+j+'" data-tested="'+v.tested+'" data-missed="'+v.missed+'">'+v.missed+'/'+v.tested+'</button>':'—')+'</td>').join('')+'</tr>').join('')+'</tbody></table></div><output class="cell-reading" aria-live="polite">Select a measured pair to inspect its swaps.</output><details><summary>By digit position</summary>'+table(['Left position','Tested','Missed'],r.positions.map(p=>[p.left,p.tested,p.missed]))+'</details>';
}
