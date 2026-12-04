import {drawFace,drawBack,drawChip} from './plates.js';
import {analyzeError} from '../src/analysis.js';
import {labReadings} from './benches.js';
import {buildOrbit} from './orbit.js';
import {updateTelemetry,highlightRegister} from './telemetry.js';
import * as T from 'three';
import { RoundedBoxGeometry } from 'three/examples/jsm/geometries/RoundedBoxGeometry.js';
import { RoomEnvironment } from 'three/examples/jsm/environments/RoomEnvironment.js';
import { profiles, samples } from './instruments.js';
import { encodeEAN13 } from './barcode.js';
import { applyMutation } from '../src/mutations.js';
import { createLuhn, createDamm, createVerhoeff } from '../src/index.js';
import gsap from 'gsap';


const gold=0xc6f545;
function textTexture(w,h,paint){
  const c=document.createElement('canvas');c.width=w;c.height=h;
  paint(c.getContext('2d'));const t=new T.CanvasTexture(c);t.colorSpace=T.SRGBColorSpace;return t;
}
function symbolAt(i,upc){
  const offset=upc?1:0;
  if(i>=3&&i<45)return 1+Math.floor((i-3)/7)-offset;
  if(i>=50&&i<92)return 7+Math.floor((i-50)/7)-offset;
  return -1;
}
export function mount(host,explode,bench){
  const $=bench?bench.find:id=>document.getElementById(id);
  let generating=false, motion=true, cursor=-1, beam, keyLight,drag=null, phase=0;
  let renderer,environment;
  try{renderer=new T.WebGLRenderer({alpha:true,antialias:true,powerPreference:'low-power'});}
  catch{/* Text and controls also work without WebGL. */}
  const scene=new T.Scene(),group=new T.Group(),camera=new T.PerspectiveCamera(32,1,.1,40);
  const rigid=new T.Group(),relief=new T.Group(),rail=new T.Group();
  const orbit=new T.Group(); let orbital=!bench,updateOrbit;
  group.add(orbit,rigid,relief,rail);scene.add(group);
  const reduced=matchMedia('(prefers-reduced-motion: reduce)');
  let profile=bench?.initial??'EAN-13',algorithm=profiles[profile],number=bench?.example??samples[profile],index=12,steps=[],status,stepOrder=[],timer;
  let visible=true,frame=0,last=0,tx=0,ty=0,rx=.36,ry=-.36,turn=0,split=0,amount=0,scrollTilt=0;
  const pieces=[],fallback=document.createElement('div');
  let probe;
  let slowFrames=0;
  const digitLabels=[];let editTimer;
  let activeAnalysis=false;
  fallback.className='plain-specimen';
  function metal(color,metalness=.65,roughness=.29){return new T.MeshStandardMaterial({color,metalness,roughness});}
  const shell=metal(0x747670),ink=metal(0x171713),amber=metal(gold,.45,.22),ivory=metal(0xede3c4,.15,.28);
  const materials=new Set([shell,ink,amber,ivory]);
  function box(parent,w,h,d,r,m,x,y,z){
    const mesh=new T.Mesh(new RoundedBoxGeometry(w,h,d,2,r),m);mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function plane(parent,w,h,t,x,y,z){
    const m=new T.MeshBasicMaterial({map:t,transparent:true,depthWrite:false});const mesh=new T.Mesh(new T.PlaneGeometry(w,h),m);
    mesh.position.set(x,y,z);parent.add(mesh);return mesh;
  }
  function release(parent){
    parent.traverse(obj=>{gsap.killTweensOf(obj.position);obj.geometry?.dispose();if(obj.material&&!materials.has(obj.material)){obj.material.map?.dispose();obj.material.dispose();}});
    parent.clear();
  }
  if(renderer){
    host.append(renderer.domElement);renderer.setPixelRatio(Math.min(devicePixelRatio,matchMedia('(max-width:760px)').matches?1.5:2));
    renderer.toneMapping=T.ACESFilmicToneMapping;renderer.toneMappingExposure=1;
    const pm=new T.PMREMGenerator(renderer),room=new RoomEnvironment();environment=pm.fromScene(room,.035);
    scene.environment=environment.texture;room.dispose();pm.dispose();
    const light=new T.DirectionalLight(0xeaf4e5,4);light.position.set(-3,5,6);scene.add(light);keyLight=light;
    const rim=new T.DirectionalLight(0xd1eeb4,3);rim.position.set(5,-1,2);scene.add(rim);
  }else host.append(fallback);
  function rebuild(){
    status=algorithm.validate(number);
    steps=status.reason==='format'?[]:algorithm.explain(number.slice(0,-1)).steps.slice(0,-1);
    $('scene-error').disabled=number.length>64;
    cursor=-1;stepOrder=[...steps.map(s=>s.position),number.length-1];index=number.length-1;
    pieces.length=0;digitLabels.length=0;probe=null;[orbit,rigid,relief,rail].forEach(release);
    if(bench){
      labReadings(bench,number,status,pick,swapDigits);
      if(!generating)$('spec-number').value=number;
      $('swap-next').disabled=number.length<2;
      $('comparison').textContent='';
    }else updateTelemetry(algorithm,number,status,steps);
    const barcode=['EAN-13','UPC-A'].includes(profile)&&status.reason!=='format';
    const bits=barcode?encodeEAN13(profile==='UPC-A'?'0'+number:number):'';
    if(renderer){
      if(!bench)updateOrbit=buildOrbit(orbit,number,textTexture);
      box(rigid,5.7,3.15,.28,.13,ink,0,0,-.24);
      box(rigid,5.68,3.11,.055,.025,amber,0,0,-.075);
      box(rigid,5.64,3.09,.16,.08,shell,0,0,.015);
      const texture=textTexture(1280,700,g=>drawFace(g,profile,barcode,status.valid));
      plane(rigid,5.48,2.94,texture,0,0,.11);
      beam=null;
      if(bench?.card){
        const back=plane(rigid,5.53,2.99,textTexture(1280,700,drawBack),0,0,-.389);
        back.rotation.y=Math.PI;
        box(rigid,.62,.43,.065,.05,shell,-1.94,.64,.15);
        plane(rigid,.59,.4,textTexture(160,120,drawChip),-1.94,.64,.19);
      }
      if(bench && barcode){
        beam=new T.Mesh(new T.PlaneGeometry(.045,1.62),new T.MeshBasicMaterial({color:0xbaff34,transparent:true,opacity:.85,depthWrite:false}));
        relief.add(beam);beam.position.z=.32;
      }
      if(barcode){
        for(let i=0;i<bits.length;){
          if(bits[i]==='0'){i++;continue;}let j=i+1;while(bits[j]==='1')j++;
          const b=box(relief,(j-i)*.048,1.45,.16,.009,ink,(i+(j-i)/2-47.5)*.048,0,.20);
          pieces.push({mesh:b,position:symbolAt(i,profile==='UPC-A'),normal:ink});i=j;
        }
      }
      const pitch=Math.min(.7,4.97/number.length);
      for(let i=0;i<number.length;i++){
        const groupGap=bench?.card&&number.length===16?(Math.floor(i/4)-1.5)*.13:0;
        const x=(i-(number.length-1)/2)*pitch*(bench?.card ? .88 : 1)+groupGap,y=barcode?-1.06:bench?.card?-.16:0;
        const carrier=new T.Group();carrier.userData.digit=i;carrier.userData.x=x;rail.add(carrier);
        const cell=box(carrier,pitch*.84,bench?.card ? .023:barcode?.31:.72,.038,.009,ink,x,y-(bench?.card ? .25:0),.28);
        pieces.push({mesh:cell,position:i,normal:ink});
        const tex=textTexture(96,120,g=>{g.fillStyle=bench?.card?'#eff3e9':'#fafcf2';g.shadowColor='#000';g.shadowOffsetX=2;g.shadowOffsetY=3;g.font='bold 85px monospace';g.textAlign='center';g.fillText(number[i],48,92);});
        const label=plane(carrier,pitch*.88,barcode?.29:.43,tex,x,y,.335);digitLabels.push(label);
        if(!barcode&&steps.length){
          const step=steps.find(s=>s.position===i);
          const tag=step?(step.weight?'×'+step.weight:'s'+step.after):'C';
          const annotation=textTexture(100,70,g=>{g.fillStyle='#ffd49b';g.textAlign='center';g.font='38px monospace';g.fillText(tag,50,50);});
          const note=plane(relief,pitch*.9,.35,annotation,x,-.67,.18);note.userData.annotation=true;
        }
      }
      // Fine copper rails connect the payload register to its terminal check-digit socket.
      box(rigid,4.95,.018,.018,.006,amber,0,-.8,.12);
      const cageBox=new T.BoxGeometry(5.80,3.30,.30);
      const cage=new T.EdgesGeometry(cageBox);
      cageBox.dispose();
      const cageLines=new T.LineSegments(cage,new T.LineBasicMaterial({color:0xf9bd62,opacity:.43,transparent:true}));
      cageLines.visible=!bench?.card;cageLines.position.z=-.46;rigid.add(cageLines);
      probe=new T.Group();relief.add(probe);
      const line=new T.Line(new T.BufferGeometry().setFromPoints([new T.Vector3(0,-.65,.2),new T.Vector3(0,.8,.25),new T.Vector3(0,1.1,.8)]),new T.LineBasicMaterial({color:gold}));probe.add(line);
      probe.userData.pitch=pitch;
    }else{
      fallback.replaceChildren();const code=document.createElement('strong');code.textContent=number;fallback.append(code);
      if(bits){const bars=document.createElement('div');bars.className='plain-bars';for(const bit of bits){const b=document.createElement('i');if(bit==='1')b.className='bar';bars.append(b);}fallback.prepend(bars);}
    }
    host.setAttribute('aria-label',profile+' specimen '+number+'. '+status.message);
    show();
  }
  function show(){
    if(bench){
      Array.from($('register').children).forEach((b,i)=>b.setAttribute('aria-pressed',String(i===index)));
    }else highlightRegister(index,number.length);
    const s=steps.find(s=>s.position===index);
    const prefix=profile==='EAN-13'&&index===0;
    $('scene-readout').textContent=status.reason==='format'?status.message:index===number.length-1?
      'Check digit · '+number[index]+(status.valid?'':' · expected '+status.expected):
      prefix?'Prefix '+number[0]+' · parity of left six':s?.weight?'Digit '+(index+1)+' · '+s.digit+' × '+s.weight+' → '+s.contribution+' · Σ '+s.sum:
      'Digit '+(index+1)+' · state '+s?.before+' → '+s?.after;
    if(bench&&steps.length){
      const total=steps.at(-1).sum+Number(number.at(-1));
      $('scene-readout').textContent=index===number.length-1?
        'Total '+total+' mod 10 = '+(total%10)+' · check digit '+number[index]:
        'Digit '+(index+1)+' · '+s.digit+' × '+s.weight+' = '+s.product+
        (s.product!==s.contribution?' − 9 = '+s.contribution:'')+' · running sum '+s.sum;
    }
    for(const p of pieces)p.mesh.material=(p.position===index||(prefix&&p.position>=1&&p.position<=6))?amber:p.normal;
    if(bench){
      for(const child of rail.children){
        const step=steps.find(item=>item.position===child.userData.digit);
        if(bench.card)child.rotation.x=activeAnalysis&&step?.weight===2?-.06:0;
      }
      digitLabels.forEach((label,i)=>{
        const doubled=bench.card&&activeAnalysis&&steps.some(s=>s.position===i&&s.weight===2);
        const color=i===index?(bench.card?0xd1ff38:0x222a15):doubled?0xc9e990:0xffffff;
        label.material.color.setHex(color);
      });
      for(const child of relief.children)if(child.userData.annotation)child.visible=activeAnalysis||!!split;
    }
    if(probe){
      probe.visible=!bench||!!split;
      probe.position.x=(index-(number.length-1)/2)*probe.userData.pitch;
      if(probe.children.length>1){const tag=probe.children[1];tag.material.map.dispose();tag.material.dispose();tag.geometry.dispose();probe.remove(tag);}
      const tag=textTexture(240,108,g=>{g.fillStyle='#ffc057';g.fillRect(0,0,240,108);g.fillStyle='#17150e';g.font='bold 62px monospace';g.textAlign='center';
        g.fillText(index===number.length-1?'C '+number[index]:s?.weight?'× '+s.weight:'S '+(s?.after??'—'),120,76);});
      plane(probe,.65,.29,tag,0,1.14,.8);
    }
    requestDraw();
  }
  function draw(t){
    frame=0;if(!visible||!renderer)return;
    if(document.hidden)return;
    const elapsed=t-last;
    slowFrames=elapsed>36&&elapsed<200?slowFrames+1:0;
    if(slowFrames>=18&&renderer.getPixelRatio()>1){renderer.setPixelRatio(Math.max(1,renderer.getPixelRatio()-.25));slowFrames=0;}
    const dt=Math.min(elapsed/1000,.06);
    if(motion&&!reduced.matches)phase+=dt;
    const k=reduced.matches?1:1-Math.exp(-dt*9);last=t;
    const targetX=(bench?.card ? .12 : .22)+ty*.17+scrollTilt+.035*Math.sin(phase*.68);
    const targetY=(bench?-.18:-.35)+tx*.26+turn+.08*Math.sin(phase*.52);
    group.position.y=.075*Math.sin(phase*.85);
    if(keyLight)keyLight.position.x=-3+tx*1.4+.5*Math.sin(phase);
    if(beam)beam.position.x=Math.sin(phase*.92)*2.25;
    if(bench&&beam)for(const part of pieces){if(part.mesh.parent===relief)part.mesh.position.z=.20+(motion&&!reduced.matches?.05*Math.exp(-8*(part.mesh.position.x-beam.position.x)**2):0);}
    rx+=(targetX-rx)*k;ry+=(targetY-ry)*k;amount+=(split-amount)*k;
    group.rotation.set(rx,ry,-.14);relief.position.z=.10+amount*.65;rail.position.z=.08+amount*.95;rigid.position.z=-amount*.3;
    orbit.visible=orbital;rigid.visible=rail.visible=relief.visible=!orbital;
    updateOrbit?.(index,amount);renderer.render(scene,camera);
    if(Math.abs(rx-targetX)+Math.abs(ry-targetY)+Math.abs(amount-split)>.001 || (motion&&!reduced.matches))requestDraw();
  }
  function requestDraw(){if(renderer&&visible&&!frame)frame=requestAnimationFrame(draw);}
  function resize(){if(!renderer)return;const {width,height}=host.getBoundingClientRect();if(!height||!width)return;
    renderer.setSize(width,height,false);camera.aspect=width/height;camera.position.z=bench?Math.max(7.65,12.3/camera.aspect):orbital?Math.max(9,9.5/camera.aspect):Math.max(10.4,11.9/camera.aspect);camera.updateProjectionMatrix();requestDraw();}
  function pause(){clearInterval(timer);timer=undefined;$('play').textContent='Play calculation';}
  function set(name,n,length,edit){
    const previous=number;
    if(!Object.hasOwn(profiles,name)||typeof n!=='string'||!/^[0-9]+$/.test(n)||n.length>65)return;
    pause();$('spec-number').setCustomValidity('');profile=name;number=n;algorithm=profiles[name];
    const factory={Luhn:createLuhn,Damm:createDamm,Verhoeff:createVerhoeff}[name];
    if(factory&&length)algorithm=factory(Number(length));
    clearTimeout(editTimer);if(bench)available(true);$('profile').value=name;rebuild();
    if(bench&&edit&&previous!==n&&algorithm.validate(previous).valid){
      const a=analyzeError(algorithm,previous,n);
      $('comparison').textContent=(a.detected?'Detected edit. ':'Undetected edit. ')+a.explanation.split(' At edited position')[0];
    }
    if(!edit||!renderer||reduced.matches||!visible)return;
    const [i,j]=edit.changedPositions;
    for(const mesh of rail.children){
      const pos=mesh.userData.digit;
      if(!edit.changedPositions.includes(pos))continue;
      const isSwap=['adjacent','nonAdjacent'].includes(edit.errorType);
      const offset=isSwap?rail.children[pos===i?j:i].userData.x-mesh.userData.x:0;
      gsap.from(mesh.position,{x:offset,z:.5,duration:.55,ease:'power3.out',onUpdate:requestDraw});
    }
  }
  function advance(d){pause();index=(index+d+number.length)%number.length;show();}
  $('prev-digit').onclick=()=>advance(-1);$('next-digit').onclick=()=>advance(1);
  function pick(i){pause();activeAnalysis=true;index=i;cursor=stepOrder.indexOf(i);show();}
  function swapDigits(i,j){
    if(bench&&generating)mode(false);
    if(i===j||number[i]===number[j]){if(bench)$('comparison').textContent='Identical digits produce no change.';return;}
    const edit=applyMutation(number,{type:Math.abs(i-j)===1?'adjacent':'nonAdjacent',positions:[Math.min(i,j),Math.max(i,j)]});
    set(profile,edit.modified,algorithm.length,edit);pick(j);
  }
  function play(){
    activeAnalysis=true;
    $('play').textContent='Pause calculation';
    if(bench?.card){split=1;explode.textContent='Assemble view';explode.setAttribute('aria-pressed','true');}
    if(cursor<0){cursor=0;index=stepOrder[cursor];show();}
    timer=setInterval(()=>{
      if(++cursor>=stepOrder.length){pause();cursor=-1;return;}
      index=stepOrder[cursor];show();
    },bench?Number($('speed').value):720);
  }
  $('play').onclick=()=>timer?pause():play();
  $('rotate').onclick=()=>{turn+=bench?.card?Math.PI:Math.PI/6;requestDraw();};
  explode.onclick=()=>{split=1-split;explode.setAttribute('aria-pressed',String(!!split));explode.textContent=split?'Assemble view':'Explode view';show();};
  function reset(){activeAnalysis=false;turn=tx=ty=split=phase=0;explode.textContent='Explode view';explode.setAttribute('aria-pressed','false');set(profile,bench?.card?bench.example:samples[profile]);}
  $('reset-scene').onclick=()=>{if(bench)mode(false);reset();};
  function mode(value){
    clearTimeout(editTimer);available(true);
    generating=value;
    $('validate-mode').setAttribute('aria-pressed',String(!value));$('generate-mode').setAttribute('aria-pressed',String(value));
    $('input-label').textContent=value?'Synthetic payload':'Synthetic identifier';
    $('spec-form').querySelector('button').textContent=value?'Generate':'Inspect';
    $('spec-number').value=value?number.slice(0,-1):number;
    $('spec-number').setCustomValidity('');
  }
  if(bench){
    $('speed').onchange=()=>{if(timer){pause();play();}};
    $('motion').hidden=reduced.matches;
    reduced.addEventListener('change',()=>{$('motion').hidden=reduced.matches||!renderer;});
    $('motion').onclick=()=>{motion=!motion;$('motion').textContent=motion?'Pause motion':'Resume motion';requestDraw();};
    function switchEntry(value){mode(value);set(profile,number,algorithm.length);mode(value);}
    $('generate-mode').onclick=()=>switchEntry(true);$('validate-mode').onclick=()=>switchEntry(false);
    $('swap-next').onclick=()=>{mode(false);if(number.length>1)swapDigits(index,index===number.length-1?index-1:index+1);};
    host.onpointerdown=e=>{drag={x:e.clientX,turn};host.setPointerCapture(e.pointerId);};
    host.onpointerup=e=>{
      if(renderer&&drag&&Math.abs(e.clientX-drag.x)<5){
        const r=host.getBoundingClientRect(),ray=new T.Raycaster();
        ray.setFromCamera(new T.Vector2(2*(e.clientX-r.left)/r.width-1,1-2*(e.clientY-r.top)/r.height),camera);
        const hit=ray.intersectObjects(rail.children,true)[0];
        if(hit)pick(hit.object.parent.userData.digit);
      }
      drag=null;
    };
    host.onpointercancel=()=>{drag=null;};
    const alternative=$('witness');
    alternative.onclick=()=>{
      mode(false);const name=bench.card?'Luhn':'EAN-13';
      const base=bench.card?bench.example:'0000000000512';
      set(name,base);const pos=bench.card?base.indexOf('09'):base.indexOf('05');
      swapDigits(pos,pos+1);
    };
  }
  if(!bench){
    const control=$('orbit-motion');
    function motionPreference(){control.hidden=reduced.matches||!renderer;}
    motionPreference();
    reduced.addEventListener('change',motionPreference);
    control.onclick=()=>{
      motion=!motion;
      control.textContent=motion?'Pause motion':'Resume motion';
      requestDraw();
    };
  }
  if(!bench)$('switch-model').onclick=()=>{
    orbital=!orbital;
    $('switch-model').textContent=orbital?'Physical view':'Orbit view';
    document.querySelector('.figure-label span').textContent=orbital?'Checksum orbit':'Physical specimen';
    resize();
  };
  function available(ok){
    host.style.visibility=ok?'visible':'hidden';
    for(const id of ['scene-error','swap-next','play','next-digit','prev-digit'])$(id).disabled=!ok;
  }
  function pending(message){
    pause();available(false);$('register').replaceChildren();$('scene-readout').textContent='';
    $('comparison').textContent='';$('checksum-status').textContent=message;$('checksum-status').dataset.valid='false';
  }
  $('spec-number').oninput=e=>{
    e.target.setCustomValidity('');if(!bench)return;
    clearTimeout(editTimer);
    const field=e.target,format=algorithm.validateFormat(field.value,generating?'payload':'complete');
    if(!format.valid){pending(format.message);return;}
    pending('Reading specimen…');
    editTimer=setTimeout(()=>$('spec-form').requestSubmit(),160);
  };
  $('spec-form').onsubmit=e=>{
    e.preventDefault();
    const field=$('spec-number');
    if(!/^[0-9]+$/.test(field.value)){field.setCustomValidity('Use ASCII digits from 0 to 9.');field.reportValidity();return;}
    clearTimeout(editTimer);
    if(bench&&generating){
      try{const n=algorithm.generate(field.value);set(profile,n,algorithm.length);$('comparison').textContent='Generated '+n+' · check digit '+n.at(-1);}
      catch(err){pending(err.message);field.setCustomValidity(err.message);field.reportValidity();}
      return;
    }
    let edit;
    if(bench&&number.length===field.value.length){
      const changes=Array.from(number,(_,i)=>i).filter(i=>number[i]!==field.value[i]);
      if(changes.length)edit={changedPositions:changes,errorType:'input'};
    }
    set(profile,field.value,algorithm.length,edit);
  };
  $('profile').onchange=e=>{if(bench)mode(false);set(e.target.value,bench?.card?bench.example:samples[e.target.value]);};
  $('scene-error').onclick=()=>{
    if(bench)mode(false);
    const pos=bench?index:number.length-1;
    const edit=applyMutation(number,{type:'single',positions:[pos],digits:String((Number(number[pos])+1)%10)});
    set(profile,edit.modified,algorithm.length,edit);pick(pos);
  };
  if(!bench)window.addEventListener('ds-specimen',e=>set(e.detail.algorithm,e.detail.number,e.detail.length,e.detail.edit));
  host.onpointermove=e=>{if(drag){turn=drag.turn+(e.clientX-drag.x)*.014;requestDraw();return;}if(reduced.matches||e.pointerType==='touch')return;const r=host.getBoundingClientRect();tx=2*(e.clientX-r.left)/r.width-1;ty=2*(e.clientY-r.top)/r.height-1;requestDraw();};
  host.onpointerleave=()=>{tx=ty=0;requestDraw();};
  window.addEventListener('scroll',()=>{if(!visible||reduced.matches)return;scrollTilt=.08*Math.min(1,scrollY/innerHeight);requestDraw();},{passive:true});
  function fallbackControls(){if(bench){explode.hidden=$('rotate').hidden=$('motion').hidden=true;return;}$('orbit-motion').hidden=$('switch-model').hidden=true;document.querySelector('.figure-label span').textContent='Specimen';explode.hidden=true;$('rotate').hidden=true;}
  if(!renderer)fallbackControls();
  renderer?.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.domElement.remove();environment?.dispose();renderer.dispose();renderer=null;host.append(fallback);fallbackControls();rebuild();},{once:true});
  const ro=new ResizeObserver(resize);ro.observe(host);
  new IntersectionObserver(([entry])=>{visible=entry.isIntersecting;if(visible)requestDraw();else pause();}).observe(host);
  document.addEventListener('visibilitychange',()=>{if(document.hidden)pause();else requestDraw();});
  reduced.addEventListener('change',requestDraw);
  rebuild();resize();
}
