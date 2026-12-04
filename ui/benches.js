import {profiles, samples} from './instruments.js';

// Each bench owns its input, camera and calculation cursor. A second lab can stay open.
export function createBench(section, card) {
  const name = card ? 'Card laboratory' : 'Barcode laboratory';
  const field = (id, html) => html.replaceAll('@id', section.id+'-'+id).replaceAll('@role',id);
  const node = (id, tag, content='', attrs='') => field(id,'<'+tag+' id="@id" data-part="@role" '+attrs+'>'+content+'</'+tag+'>');
  const button=(id,text)=>node(id,'button',text,'type="button"');
  const input=field('spec-number','<input id="@id" data-part="@role" inputmode="numeric" maxlength="64" required autocomplete="off" spellcheck="false">');
  section.className='lab-section '+(card?'card-lab':'barcode-lab');
  section.innerHTML='<div class="lab-intro"><div class="eyebrow">'+(card?'03':'02')+' / '+name+'</div><h2>'+(card?'The card':'The barcode')+'<span>.</span></h2><p>'+(card?'Follow a synthetic card through Luhn’s alternating doubles. Inspect the front, flip the card or pull its calculation apart.':'Read a number as ink. Explore how 95 modules encode the digits and how the final digit checks their weighted sum.')+'</p></div>'+
    '<div class="lab-grid"><figure class="lab-stage"><div class="stage-top"><span>'+(card?'Graphite / Luhn':'Optical specimen / GTIN')+'</span>'+button('motion','Pause motion')+'</div>'+
    node('scene','div','','class="physical-scene" role="img"')+
    '<figcaption>'+button('rotate',card?'Flip card':'Rotate')+button('explode','Explode view')+button('reset-scene','Reset')+'</figcaption></figure>'+
    '<div class="lab-form"><div class="lab-modes">'+node('validate-mode','button','Validate','aria-pressed="true"')+node('generate-mode','button','Generate','aria-pressed="false"')+'</div>'+
    '<label>Algorithm'+node('profile','select',(card?['Luhn']:['EAN-13','UPC-A']).map(n=>'<option>'+n+'</option>').join(''))+'</label>'+
    node('spec-form','form','<label>'+node('input-label','span','Synthetic identifier')+input+'</label><button type="submit">Inspect</button>','autocomplete="off"')+
    node('checksum-status','output','','aria-live="polite"')+
    '<p class="lab-reading" data-part="comparison" aria-live="polite"></p>'+
    '<label>Inspect a digit</label>'+node('register','div','','class="bench-register"')+
    '<div class="bench-actions">'+button('scene-error','Change digit')+button('swap-next','Swap with neighbor')+button('witness',card?'Try 09 ⇄ 90':'Try 05 ⇄ 50')+'</div>'+
    '<details class="playback" open><summary>Calculation playback</summary>'+node('scene-readout','p','','aria-live="polite"')+'<div>'+
    button('prev-digit','Previous')+button('play','Play calculation')+button('next-digit','Next')+'<label>Speed '+node('speed','select','<option value="900">1×</option><option value="450">2×</option><option value="1800">½×</option>')+'</label></div></details></div></div>';
  const find=id=>section.querySelector('[data-part="'+id+'"]');
  const initial=card?'Luhn':'EAN-13';
  const example=card?profiles.Luhn.generate('000009285716430'):samples[initial];
  find('spec-number').value=example;
  find('checksum-status').textContent=profiles[initial].validate(example).message;
  return {find,initial,card,section,example};
}

export function labReadings(bench, number, status, pick, swap) {
  const $=bench.find, register=$('register');
  $('checksum-status').textContent=status.valid?'✓ Checksum valid':status.reason==='format'?status.message:'× Checksum rejected · expected '+status.expected;
  $('checksum-status').dataset.valid=String(status.valid);
  register.replaceChildren(...Array.from(number,(digit,index)=>{
    const b=document.createElement('button');
    b.type='button';b.textContent=digit;b.draggable=true;
    b.setAttribute('aria-label','Position '+(index+1)+', digit '+digit+(index===number.length-1?', check digit':''));
    b.onclick=()=>pick(index);
    b.ondragstart=e=>{e.dataTransfer.setData('text/plain',bench.section.id+'/'+index);};
    b.ondragover=e=>e.preventDefault();
    b.ondrop=e=>{e.preventDefault();const [id,from]=e.dataTransfer.getData('text/plain').split('/');
      if(id===bench.section.id && /^\d+$/.test(from) && Number(from)<number.length)swap(Number(from),index);};
    return b;
  }));
}
