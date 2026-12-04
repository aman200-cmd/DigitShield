import {analyzeError,applyMutation,createLuhn,ean13} from '../src/index.js';
import {mutations} from './instruments.js';
import {failureWitness} from './exhibits.js';

export function mountChamber(section){
  const controls=document.createElement('details');
  controls.className='chamber-editor';
  controls.innerHTML='<summary>Build your own typing error</summary><form><label>Edit <select name="type"></select></label><label>First position <select name="first"></select></label><label>Second position <select name="second"></select></label><label>Replacement digits <input name="digits" inputmode="numeric" maxlength="2" autocomplete="off"></label><button>Apply edit</button></form><div class="edit-track" aria-label="Modified digits"></div><output aria-live="polite"></output>';
  section.append(controls);
  const form=controls.querySelector('form'),{type,first,second,digits}=form.elements;
  const reading=controls.querySelector('output'),track=controls.querySelector('.edit-track');
  for(const [key,label] of Object.entries(mutations))type.add(new Option(label,key));
  function render(animate=false){
    const profile=document.getElementById('failure-profile').value,original=failureWitness(profile).original;
    const algorithm=profile==='Luhn'?createLuhn(original.length):ean13;
    const positions=[Number(first.value)];
    if(!second.parentElement.hidden)positions.push(Number(second.value));
    try{
      const edit=applyMutation(original,{type:type.value,positions,digits:digits.parentElement.hidden?'':digits.value});
      const a=analyzeError(algorithm,original,edit.modified);
      const cells=Array.from(edit.modified,(d,i)=>{
        const cell=document.createElement('span');cell.textContent=d;
        if(positions.includes(i))cell.className='edited';return cell;
      });
      track.replaceChildren(...cells);
      if(animate&&!matchMedia('(prefers-reduced-motion: reduce)').matches){
        const dx=cells[0]?.getBoundingClientRect().width??0;
        if(type.value==='delete'){
          const ghost=document.createElement('span');ghost.textContent=original[positions[0]];ghost.className='edited';
          track.insertBefore(ghost,cells[positions[0]]??null);
          ghost.animate([{opacity:1},{opacity:0,transform:'translateY(-10px)'}],{duration:330}).finished.then(()=>ghost.remove());
        }else positions.forEach((pos,i)=>{
          const swap=['adjacent','nonAdjacent'].includes(type.value);
          const start=swap?'translateX('+((positions[1-i]-pos)*dx)+'px)':'translateY(-8px)';
          cells[pos]?.animate([{transform:start,opacity:.2},{transform:'none',opacity:1}],{duration:380,easing:'ease-out'});
        });
      }
      reading.textContent=(a.detected?(a.reason==='format'?'Format rejected':'Checksum rejected'):'Undetected edit')+' · '+original+' → '+edit.modified+' · position '+positions.map(p=>p+1).join(', ')+'. '+a.explanation;
    }catch(e){track.replaceChildren();reading.textContent=e.message;}
  }
  function setup(){
    const n=failureWitness(document.getElementById('failure-profile').value).original;
    [first,second].forEach(select=>{
      select.replaceChildren(...Array.from(n,(d,i)=>new Option((i+1)+' · '+d,i)));
    });
    if(type.value==='insert')first.add(new Option('Append at end',n.length));
    const pair=['adjacent','nonAdjacent','double'].includes(type.value);
    second.parentElement.hidden=!pair;
    digits.parentElement.hidden=!['single','double','insert'].includes(type.value);
    first.value=String(Math.max(0,n.length-4));second.value=String(Number(first.value)+(type.value==='nonAdjacent'?2:1));
    digits.value=type.value==='double'?'76':'7';
    render();
  }
  type.onchange=setup;form.onsubmit=e=>{e.preventDefault();render(true);};
  first.onchange=()=>{if(type.value==='adjacent')second.value=String(Number(first.value)+1);render(true);};
  second.onchange=()=>render(true);digits.oninput=()=>render();
  document.getElementById('failure-profile').addEventListener('change',setup);setup();
}
