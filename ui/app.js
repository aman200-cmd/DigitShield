import './style.css';
import './phosphor.css';
import './console.css';
import './laboratory.css';
import {mountChamber} from './chamber.js';
import {createBench} from './benches.js';
import CalculationWorker from './worker.js?worker';
import { exhibits, attachReport } from './exhibits.js';
import { tools, profiles, samples, mutations } from './instruments.js';
import { renderResult } from './results.js';

const el = id => document.getElementById(id);
const form = el('controls');
let active = 'validate', selected = 'EAN-13', worker;
const state = new Map();
const escape = s => String(s).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]));
function select(name,label,choices,value) {
  return '<label>'+label+'<select name="'+name+'">'+Object.entries(choices).map(([k,v])=>'<option value="'+k+'" '+(value===k?'selected':'')+'>'+v+'</option>').join('')+'</select></label>';
}
function input(name,label,value,wide=false,numeric=false) {
  return '<label class="'+(wide?'wide':'')+'">'+label+'<input name="'+name+'" '+(numeric?'type="number" min="0" step="1" required':'type="text"')+' maxlength="64" value="'+escape(value)+'" spellcheck="false"></label>';
}
function defaults(key,algorithm) {
  const n=samples[algorithm]??'0000000000512';
  const exemplar = algorithm === 'EAN-13' && ['counter','mutate','analyze','heat'].includes(key) ? '0000000000512' : n;
  const value = key==='generate'?n.slice(0,-1):key==='recover'?n.slice(0,-1)+'?':key==='correct'?n.slice(0,-1)+(Number(n.at(-1))+1)%10:exemplar;
  return {algorithm,number:value,profileLength:'',type:'adjacent',mode:'exhaustive',count:100,seed:42,positions:'0, 1',digits:'',
    modified:exemplar==='0000000000512'?'0000000005012':exemplar.slice(0,-1)+(Number(exemplar.at(-1))+1)%10,
    cases:20,length:12,scope:'complete',objective:'balanced',a:3,b:1};
}
function controls(d) {
  let html='';
  const names = Object.keys(profiles);
  if(['validate','generate'].includes(active)) names.push('Custom');
  if(!['benchmark','optimize'].includes(active)) {
    html+=select('algorithm','Algorithm',Object.fromEntries(names.map(n=>[n,n])),d.algorithm);
    if(d.algorithm==='Custom') html+=input('a','Weight A',d.a,false,true)+input('b','Weight B',d.b,false,true);
    if(active==='heat') html+='<label class="wide">Synthetic corpus (one per line)<textarea name="number" maxlength="65000">'+escape(d.number)+'</textarea></label>';
    else html+=input('number',active==='recover'?'Masked number':active==='generate'?'Payload':active==='analyze'?'Original number':'Synthetic number',d.number,true);
  }
  if(['Luhn','Damm','Verhoeff'].includes(d.algorithm)&&!['heat','benchmark','optimize'].includes(active)){
    html+=input('profileLength','Complete length (optional)',d.profileLength??'');
  }
  if(active==='analyze') html+=input('modified','Edited number',d.modified,true);
  if(active==='mutate')html+=select('region','Eligible digits',{complete:'Complete identifier',payload:'Payload only'},d.region??'complete')+input('budget','Trial limit',d.budget??25000,false,true);
  if(['mutate','counter'].includes(active)) {
    const modes={exhaustive:'Exhaustive',random:'Seeded sample'};
    if(active==='mutate') modes.manual='Manual';
    html+=select('mode','Search mode',modes,d.mode)+select('type','Error type',d.mode==='manual'?mutations:{...mutations,all:'All six types'},d.type);
    if(d.mode==='random') html+=input('count','Sample size',d.count,false,true)+input('seed','Seed',d.seed,false,true);
    if(d.mode==='manual') html+=input('positions','Positions (zero-based)',d.positions)+input('digits','Replacement digits',d.digits);
  }
  if(active==='benchmark') html+=input('seed','Random seed',d.seed,false,true)+input('cases','Cases (1–100)',d.cases,false,true);
  if(active==='optimize') html+=input('length','Complete length',d.length,false,true)+select('scope','Scope',{complete:'Complete identifier',payload:'Payload only'},d.scope)+select('objective','Objective',{balanced:'Balanced',single:'Single substitution',adjacent:'Adjacent swap'},d.objective);
  form.innerHTML='<div class="fields">'+html+'</div><button class="run">'+tools[active][2]+'</button><button type="button" class="aux" id="restore">Reset example</button><button type="button" class="aux" id="cancel-job" hidden>Cancel run</button>';
  el('restore').onclick=()=>{cancel();controls(defaults(active,d.algorithm??selected));};
  el('cancel-job').onclick=()=>{cancel();el('announce').textContent=el('result').textContent='Run cancelled.';};
}
function cancel() { worker?.terminate(); worker=null;if(el('cancel-job'))el('cancel-job').hidden=true; el('result').replaceChildren(); el('announce').textContent=''; }
function run() {
  cancel();
  const d=Object.fromEntries(new FormData(form));
  state.set(active,d);
  el('announce').textContent='Calculating';
  const result=el('result');
  result.textContent='Calculating…';
  const job=new CalculationWorker();
  worker=job;el('cancel-job').hidden=false;
  function finish(error,value) {
    if(job!==worker)return;
    el('cancel-job').hidden=true;
    worker?.terminate(); worker=null;
    result.innerHTML='<div class="result-box"><div class="output-label">Instrument reading</div></div>';
    const box=result.firstChild;
    if(error){const p=document.createElement('p');p.className='bad';p.textContent=error;box.append(p);}
    else {
      box.insertAdjacentHTML('beforeend',renderResult(active,value));
      if(active==='mutate')attachReport(box,value);
      if(active==='counter'&&!value.undetected){
        const note=document.createElement('p');
        note.textContent=value.mode==='random'?'No miss in this sample. Untested edits may still pass.':'No miss among the selected edits of this one identifier. Other numbers and error types have different search spaces.';
        box.append(note);
      }
      if(active==='validate')box.dataset.state=value.status.valid?'valid':'invalid';
      if(profiles[d.algorithm]){
        const number=active==='validate'?d.number:active==='generate'?value.complete:active==='mutate'?value.rows[0]?.modified:active==='analyze'?d.modified:null;
        if(number)window.dispatchEvent(new CustomEvent('ds-specimen',{detail:{algorithm:d.algorithm,number,length:d.profileLength,edit:value.rows?.[0]}}));
      }
    }
    el('announce').textContent=error??(box.querySelector('h4')?.textContent || 'Calculation complete');
  }
  worker.onmessage=({data})=>{if(job!==worker)return;if(data.progress){result.textContent=data.progress+' events calculated…';return;}finish(data.error,data.value);};
  worker.onerror=()=>finish('The calculation worker could not start. Reload the page and try again.');
  worker.postMessage({key:active,values:d});
}
const rooms=[
  {id:'studio',title:'Experiment studio',label:'05 / Measurement',keys:['validate','generate','mutate','counter','analyze','heat'],start:'mutate'},
  {id:'arena',title:'Algorithm arena',label:'06 / Comparison',keys:['benchmark'],start:'benchmark'},
  {id:'recovery',title:'Recovery laboratory',label:'07 / Reconstruction',keys:['recover','correct'],start:'recover'},
  {id:'research',title:'Advanced research',label:'08 / Weight design',keys:['optimize'],start:'optimize'}
];
function open(key,initial=false) {
  const room=rooms.find(r=>r.keys.includes(key));
  el('station-title').textContent=room.title+'.';el('station-label').textContent=room.label;
  for(const b of el('stations').children)b.setAttribute('aria-current',String(b.dataset.room===room.id));
  if(!initial) state.set(active,Object.fromEntries(new FormData(form)));
  cancel();active=key;
  for(const b of el('instrument-list').children) b.setAttribute('aria-current',String(b.dataset.key===key));
  const d=state.get(key)??defaults(key,selected==='Custom'&&!['validate','generate'].includes(key)?'EAN-13':selected);
  el('tool-title').textContent=tools[key][0];el('tool-desc').textContent=tools[key][1];controls(d);
  if(key==='validate') run();
}
for(const [key,[label]] of Object.entries(tools)){
  const b=document.createElement('button');b.type='button';b.className='instrument';b.textContent=label;b.dataset.key=key;b.onclick=()=>open(key);el('instrument-list').append(b);
}
form.oninput=cancel;
form.onchange=e=>{
  const d=Object.fromEntries(new FormData(form));
  if(e.target.name==='algorithm'){selected=d.algorithm;controls({...d,...defaults(active,selected)});form.elements.algorithm.focus();}
  if(e.target.name==='mode'){if(d.mode==='manual'&&d.type==='all')d.type='adjacent';controls({...defaults(active,d.algorithm),...d});form.elements.mode.focus();}
};
form.onsubmit=e=>{e.preventDefault();run();};
el('result').addEventListener('input',e=>{
  if(e.target.type!=='range')return;
  const fig=e.target.closest('figure'), bars=fig.querySelectorAll('.trace i');
  const current=Number(e.target.value)-1;
  bars.forEach((bar,i)=>bar.classList.toggle('selected',i===current));
  fig.querySelector('output').textContent=bars[current].dataset.reading;
});
el('result').addEventListener('click',e=>{
  const comparison=e.target.closest('[data-comparison]');
  if(comparison)el('result').querySelector('.comparison-reading').textContent=comparison.dataset.comparison;
  const cell=e.target.closest('[data-cell]');
  if(cell){const [l,r]=cell.dataset.cell.split(',');
    el('result').querySelector('.cell-reading').textContent=l+r+' → '+r+l+' · '+cell.dataset.missed+' missed of '+cell.dataset.tested+' tested swaps.';}
});
const notes={
  'Luhn':'Starting at the right of the payload, double alternating digits and subtract 9 from products above 9. The final digit brings the total to a multiple of ten. Swapping adjacent 0 and 9 can pass.',
  'EAN-13':'Twelve payload digits carry alternating weights of 1 and 3 from the left. The thirteenth digit balances their sum to a multiple of ten. Swapping neighbors five apart changes the weighted sum by ten.',
  'UPC-A':'Eleven payload digits alternate between weights 3 and 1 from the left. As with EAN-13, a swap between digits with the same weight leaves the sum unchanged.',
  'Verhoeff':'Read right to left. A position-dependent permutation changes each digit before a table combines it with the current state. The inverse of the final state gives the check digit.',
  'Damm':'Start in row zero. Each digit selects a column and the table entry becomes the next row. Appending the final row number returns the complete calculation to zero.'
};
for(const [name,body] of Object.entries(notes)) el('notes').insertAdjacentHTML('beforeend','<details><summary>'+name+'</summary><p>'+body+'</p></details>');
for(const room of rooms){
  const a=document.createElement('a');a.href='#'+room.id;a.id=room.id;a.dataset.room=room.id;a.textContent=room.label.slice(0,2)+'  '+room.title;el('stations').append(a);
}
const directory=[['specimen','Home'],['barcode','Barcode laboratory'],['card','Card laboratory'],['failure','Error chamber'],...rooms.map(r=>[r.id,r.title])];
for(const [i,[id,title]] of directory.entries()){
  const a=document.createElement('a');a.href='#'+id;a.textContent=String(i+1).padStart(2,'0')+'  '+title;
  el('directory').append(a);
}
function goRoom(hash){
  const room=rooms.find(r=>'#'+r.id===hash);
  if(room){open(room.start);run();el('tools').scrollIntoView();}
}
document.addEventListener('click',e=>{
  const a=e.target.closest('a[href^="#"]');
  if(a){document.querySelector('.directory').open=false;if(location.hash===a.hash)goRoom(a.hash);}
});
window.addEventListener('hashchange',()=>goRoom(location.hash));
open('validate',true);goRoom(location.hash);
exhibits();mountChamber(el('failure'));
el('run-trials').onclick=()=>{
  const luhn=el('failure-profile').value==='Luhn',algorithm=luhn?'Luhn':'EAN-13';
  open('mutate');controls({...defaults('mutate',algorithm),number:luhn?'1099':'0000000000512',profileLength:luhn?'4':'',type:'adjacent'});run();
};
const tour=[
  ['generate','Generate a barcode',{number:'000000000051'}],
  ['validate','Trace its check digit',{number:'0000000000512'}],
  ['mutate','Change one digit',{number:'0000000000512',mode:'manual',type:'single',positions:'0',digits:'1'}],
  ['counter','Find an adjacent swap that passes',{number:'0000000000512'}],
  ['analyze','Explain the unchanged remainder',{number:'0000000000512',modified:'0000000005012'}],
  ['mutate','Test every single substitution',{number:'0000000000512',type:'single'}],
  ['benchmark','Compare the five algorithms',{}],
  ['recover','Recover the missing check digit',{number:'000000000051?'}]
];
let tourIndex=0;
function tourStep(){
  const [key,label,overrides]=tour[tourIndex];open(key);controls({...defaults(key,'EAN-13'),...overrides});run();
  el('tour-step').textContent=(tourIndex+1)+' / '+tour.length+' · '+label;el('tour-next').hidden=tourIndex===tour.length-1;
}
el('tour').onclick=()=>{tourIndex=0;el('tour').hidden=true;el('tour-exit').hidden=false;tourStep();};
el('tour-next').onclick=()=>{tourIndex++;tourStep();};
el('tour-exit').onclick=()=>{el('tour-step').textContent='';el('tour').hidden=false;el('tour-exit').hidden=el('tour-next').hidden=true;};
const benches=[createBench(el('barcode'),false),createBench(el('card'),true)];
const loadScene=()=>import('./specimen.js');
loadScene().then(m=>m.mount(el('scene'),el('explode'))).catch(()=>{el('scene').textContent='Specimen unavailable';});
for(const bench of benches){
  const observer=new IntersectionObserver(([entry])=>{
    if(!entry.isIntersecting)return;
    observer.disconnect();loadScene().then(m=>m.mount(bench.find('scene'),bench.find('explode'),bench));
  },{rootMargin:'200px'});
  observer.observe(bench.section);
}
