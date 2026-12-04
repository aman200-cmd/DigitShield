import gsap from 'gsap';
import {createLuhn,ean13,analyzeError,applyMutation} from '../src/index.js';

const $=id=>document.getElementById(id);
const canMove=()=>!matchMedia('(prefers-reduced-motion: reduce)').matches;
export function failureWitness(profile){
  const luhn=profile==='Luhn',original=luhn?'1099':'0000000000512';
  const positions=luhn?[1,2]:[9,10],algorithm=luhn?createLuhn(4):ean13;
  const edit=applyMutation(original,{type:'adjacent',positions});
  return {...edit,analysis:analyzeError(algorithm,original,edit.modified)};
}
export function exhibits(){
  const crt=$('crt');let on=true;
  try{on=localStorage.getItem('ds-crt')!=='off';}catch{}
  function setCRT(){document.documentElement.classList.toggle('crt',on);crt.textContent=on?'CRT on':'CRT off';crt.setAttribute('aria-pressed',String(on));}
  crt.onclick=()=>{on=!on;setCRT();try{localStorage.setItem('ds-crt',on?'on':'off');}catch{}};
  setCRT();
  if(canMove())gsap.from('.hero-copy h1 span',{y:14,opacity:.4,duration:.48,stagger:.055,ease:'power3.out',clearProps:'all'});
  let witness,swapped=false;
  function reading(){
    const a=witness.analysis;
    let display=$('equation');
    if(!display){display=document.createElement('dl');display.id='equation';$('failure-reading').before(display);}
    const side=swapped?a.after:a.before;
    display.replaceChildren(...[['Payload sum',side.total-Number(side.actual)],['Check digit',side.actual],['Remainder',side.residue]].map(([label,val])=>{
      const group=document.createElement('div'),dt=document.createElement('dt'),dd=document.createElement('dd');
      dt.textContent=label;dd.textContent=val;group.append(dt,dd);return group;
    }));
    $('failure-number').textContent=(swapped?'Modified  ':'Original  ')+(swapped?witness.modified:witness.original);
    $('failure-reading').textContent=swapped?'Missed error. Including the check digit, the total changes from '+a.before.total+' to '+a.after.total+'. The difference is '+a.delta+', a multiple of ten. Both leave remainder 0. A changed identifier can still pass.':
      'Original passes. The transformed digits and check digit total '+a.before.total+'. Highlighted digits will exchange positions.';
    $('swap').textContent=swapped?'Restore digits':'Swap digits';
  }
  function reset(){witness=failureWitness($('failure-profile').value);swapped=false;
    $('strip').replaceChildren(...Array.from(witness.original,(d,i)=>{const s=document.createElement('span');s.textContent=d;
      if(witness.changedPositions.includes(i))s.className='active';return s;}));reading();}
  $('failure-profile').onchange=reset;
  $('swap').onclick=()=>{
    const [i,j]=witness.changedPositions,strip=$('strip'),left=strip.children[i],right=strip.children[j];
    gsap.killTweensOf([left,right]);gsap.set([left,right],{clearProps:'transform'});
    const distance=right.offsetLeft-left.offsetLeft;
    strip.insertBefore(right,left);swapped=!swapped;
    if(canMove()){gsap.fromTo(right,{x:distance,y:-6},{x:0,y:0,duration:.45,ease:'power3.out'});gsap.fromTo(left,{x:-distance,y:6},{x:0,y:0,duration:.45,ease:'power3.out'});}
    reading();
    const name=$('failure-profile').value;
    window.dispatchEvent(new CustomEvent('ds-specimen',{detail:{algorithm:name,number:swapped?witness.modified:witness.original,length:name==='Luhn'?4:13,edit:witness}}));
  };
  reset();
}
export function attachReport(box,r){
  if(r.rows.length){
    const trial=r.rows[0],stage=document.createElement('div'),track=document.createElement('div'),button=document.createElement('button');
    track.className='edit-track';track.setAttribute('aria-label','First edited identifier');button.textContent='Replay first edit';
    const draw=(value)=>track.replaceChildren(...Array.from(value,(d,i)=>{const s=document.createElement('span');s.textContent=d;if(trial.changedPositions.includes(i))s.className='edited';return s;}));
    draw(trial.modified);
    button.onclick=()=>{
      draw(trial.modified);const [i,j]=trial.changedPositions;
      if(!canMove())return;
      const digits=track.children;
      if(['adjacent','nonAdjacent'].includes(trial.errorType)){
        const dx=digits[j].offsetLeft-digits[i].offsetLeft;
        gsap.from(digits[i],{x:dx,y:-4,duration:.55});gsap.from(digits[j],{x:-dx,y:4,duration:.55});
      }else if(trial.errorType==='delete'){
        draw(trial.original);const removed=track.children[i];gsap.to(removed,{opacity:0,y:-10,duration:.4,onComplete:()=>removed.remove()});
      }else if(trial.errorType==='insert'){
        gsap.from(digits[i],{opacity:0,scaleX:.1,y:-8,duration:.45});
      }else{
        for(const pos of trial.changedPositions){
          const cell=digits[pos];cell.textContent=trial.original[pos];
          gsap.timeline().to(cell,{opacity:.12,y:-5,duration:.18})
            .call(()=>{cell.textContent=trial.modified[pos];})
            .fromTo(cell,{y:5},{opacity:1,y:0,duration:.22});
        }
      }
    };
    stage.append(track,button);box.append(stage);
  }
  const controls=document.createElement('div'),list=document.createElement('div');box.append(controls,list);
  const filter=document.createElement('select');filter.setAttribute('aria-label','Filter retained events');
  for(const [v,label] of [['all','All events'],['checksum','Checksum rejection'],['format','Format rejection'],['miss','Missed error']])filter.add(new Option(label,v));
  const previous=document.createElement('button'),next=document.createElement('button'),save=document.createElement('button');
  previous.textContent='Previous';next.textContent='Next';save.textContent='Export counts (JSON)';
  controls.className='report-controls';controls.append(filter,previous,next,save);let page=0;
  function refresh(){
    const rows=r.rows.filter(t=>filter.value==='all'||(t.reason??'miss')===filter.value);
    previous.disabled=page===0;next.disabled=(page+1)*10>=rows.length;
    const p=document.createElement('p');p.textContent='Showing '+(rows.length?page*10+1:0)+'–'+Math.min(rows.length,(page+1)*10)+' of '+rows.length+' matching retained events. First '+r.rows.length+' events retained.';
    const table=document.createElement('table'),head=table.createTHead().insertRow();
    for(const label of ['Modified number','Edit','Positions','Outcome']){const th=document.createElement('th');th.textContent=label;head.append(th);}
    for(const t of rows.slice(page*10,page*10+10)){const tr=table.insertRow();for(const v of [t.modified,t.errorType,t.changedPositions.join(', '),t.reason??'Missed error'])tr.insertCell().textContent=v;}
    const wrap=document.createElement('div');wrap.className='table-wrap';wrap.append(table);list.replaceChildren(p,wrap);
  }
  filter.onchange=()=>{page=0;refresh();};previous.onclick=()=>{page--;refresh();};next.onclick=()=>{page++;refresh();};
  save.onclick=()=>{const fields=['algorithm','config','totalErrorsTested','unique','errorsDetected','errorsUndetected','formatRejections','checksumRejections','detectionPercentage','elapsedMs'];
    const blob=new Blob([JSON.stringify(Object.fromEntries(fields.map(k=>[k,r[k]])),null,2)],{type:'application/json'});
    const url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='digitshield-counts.json';a.click();setTimeout(()=>URL.revokeObjectURL(url),1000);};refresh();
}
