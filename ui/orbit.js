import * as T from 'three';

// The ring has one station per digit. The selected station and its label move out together.
export function buildOrbit(parent, number, texture) {
  const hoop = new T.Group();
  hoop.rotation.set(.71,.46,-.38);
  parent.add(hoop);
  const radius=1.96,tau=2*Math.PI;
  // A twisted, slotted metal belt: each rib uses the same cross-section at a
  // different angle. Instancing keeps hundreds of ribs in a single draw call.
  const count=176;
  const ribMaterial=new T.MeshStandardMaterial({color:0xd0d7d0,metalness:.86,roughness:.26});
  const ribs=new T.InstancedMesh(new T.BoxGeometry(.035,.62,.48),ribMaterial,count);
  const pivot=new T.Object3D();
  for(let i=0;i<count;i++){
    const a=tau*i/count;
    pivot.position.set(radius*Math.cos(a),radius*Math.sin(a),.24*Math.sin(2*a));
    pivot.rotation.set(0,0,a+Math.PI/2);
    pivot.rotateX(.55*Math.sin(2*a));pivot.updateMatrix();
    ribs.setMatrixAt(i,pivot.matrix);
    ribs.setColorAt(i,new T.Color(0x778277));
  }
  hoop.add(ribs);
  function point(a){return new T.Vector3(radius*Math.cos(a),radius*Math.sin(a),.24*Math.sin(2*a));}
  for(const shift of [-.26,.27]){
    const line=new T.BufferGeometry().setFromPoints(Array.from({length:193},(_,i)=>{
      const a=tau*i/192;return point(a).multiplyScalar(1+shift*.58);
    }));
    hoop.add(new T.Line(line,new T.LineBasicMaterial({color:shift<0?0x85917e:0xd2fa64})));
  }
  const stations=[];
  for(let i=0;i<number.length;i++){
    const angle=tau*i/number.length;
    const label=texture(100,116,ctx=>{
      ctx.fillStyle='#172016';ctx.fillRect(0,0,100,116);ctx.strokeStyle='#a6b29c';ctx.lineWidth=4;ctx.strokeRect(2,2,96,112);
      ctx.fillStyle='#e4efdc';ctx.font='bold 74px monospace';ctx.textAlign='center';ctx.fillText(number[i],50,85);
    });
    const sprite=new T.Sprite(new T.SpriteMaterial({map:label,transparent:true}));
    const location=point(angle,0).multiplyScalar(1.28).applyEuler(hoop.rotation);
    sprite.position.copy(location);parent.add(sprite);stations.push(sprite);
  }
  let previous=-1;
  return (index,split)=>{
    if(previous!==index){
      previous=index;
      for(let i=0;i<count;i++){
        const digitPosition=Math.round(i*number.length/count)%number.length;
        ribs.setColorAt(i,new T.Color(digitPosition===index?0xbafa2c:0x778277));
      }
      ribs.instanceColor.needsUpdate=true;
    }
    stations.forEach((s,i)=>{const size=Math.min(.47,3.8/Math.sqrt(number.length))*(i===index?1.18:.75);
      s.scale.set(size,size*1.16,1);s.material.color.setHex(i===index?0xe1ff78:0xc4d4b9);s.material.depthTest=i!==index;s.renderOrder=i===index?2:0;});
    hoop.scale.setScalar(1-split*.16);
  };
}
