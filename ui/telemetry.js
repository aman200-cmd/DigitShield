import {enumerateMutations,runExperiment} from '../src/index.js';

const byId=id=>document.getElementById(id);
export function updateTelemetry(algorithm,number,status,steps){
  byId('spec-number').value=number;
  const statusBox=byId('checksum-status');
  statusBox.textContent=status.valid?'✓  Valid checksum':status.reason==='format'?'Format rejected':'Checksum rejected';
  statusBox.dataset.valid=status.valid;
  const report=status.valid && number.length<=64?runExperiment(algorithm,number,enumerateMutations(number,['adjacent']),{includeTrials:false}):null;
  const rate=report?.detectionPercentage;
  byId('rate').textContent=rate==null?'—':Math.round(rate)+'%';
  byId('gauge').style.setProperty('--rate',(rate??0)+'%');
  byId('counts').innerText=report?report.errorsDetected+' detected\n'+report.errorsUndetected+' missed\n'+report.totalErrorsTested+' swaps tested':'Requires a valid specimen';
  const bars=byId('mini-plot'),register=byId('register');
  bars.replaceChildren(); register.replaceChildren();
  const values=steps.map(s=>s.contribution??s.after);
  const peak=Math.max(1,...values);
  for(const [i,v] of values.entries()){
    const bar=document.createElement('i');bar.style.height=Math.max(3,100*v/peak)+'%';
    bar.title='Position '+(steps[i].position+1)+': '+v;bars.append(bar);
  }
  byId('plot-label').textContent=steps[0]?.weight?'Weighted contributions':'Lookup states';
  byId('plot-caption').textContent=steps.length?(steps[0].weight?'Payload sum '+steps.at(-1).sum:'Final payload state '+steps.at(-1).after)+' · calculation order':'No calculation for this format';
  for(const digit of number){const cell=document.createElement('span');cell.textContent=digit;register.append(cell);}
}
export function highlightRegister(index,length){
  const register=byId('register');
  for(let i=0;i<register.children.length;i++)register.children[i].classList.toggle('current',i===index);
  byId('register-caption').textContent='Position '+(index+1)+' of '+length+(index===length-1?' · check digit':' · payload');
}
