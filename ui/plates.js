// The card has separate face, rear band, chip and digit carriers so rotation and
// explosion reveal depth. Fine horizontal strokes simulate a brushed finish.
export function drawFace(g,profile,barcode,valid) {
  const card=profile==='Luhn';
  const finish=g.createLinearGradient(0,0,1250,650);
  const colors=card?['#525b59','#1a201f','#353d39']:barcode?['#fbfcf0','#d6d8c9','#ecefe2']:['#41483e','#242820','#30372c'];
  colors.forEach((c,i)=>finish.addColorStop(i/2,c));
  g.fillStyle=finish;g.fillRect(0,0,1280,700);
  for(let y=0;y<700;y+=2){
    g.fillStyle=y%10===0?'#ffffff10':'#0000000a';g.fillRect(0,y,1280,1);
  }
  g.save();g.beginPath();g.rect(0,0,1280,700);g.clip();
  if(card){g.strokeStyle='#adb9a22a';g.lineWidth=2;
    for(let i=0;i<55;i++){g.beginPath();g.ellipse(1120,315,190+i*7,430+i*5,.65,0,Math.PI*2);g.stroke();}}
  g.restore();g.fillStyle=card?'#eff1e5':barcode?'#1e241c':'#e0e7ce';
  g.font='bold 42px sans-serif';g.fillText(card?'DigitShield':profile.toUpperCase(),55,86);
  g.font='24px monospace';g.textAlign='right';g.fillText(card?'LAB / 03':'OPTICAL / 02',1225,80);
  g.textAlign='left';g.font='21px monospace';g.fillText(card?'SYNTHETIC SPECIMEN':'CHECK DIGIT LABORATORY',54,641);
  g.textAlign='right';g.fillText(valid?'VERIFIED':'REJECTED',1226,641);
}
export function drawBack(g) {
  g.fillStyle='#363e3a';g.fillRect(0,0,1280,700);g.fillStyle='#141816';g.fillRect(0,108,1280,142);
  g.fillStyle='#bdc5b4';g.font='26px monospace';g.fillText('DIGITSHIELD    /    SYNTHETIC LUHN SPECIMEN',65,543);
  g.fillStyle='#929e88';g.fillRect(65,578,1150,2);
}
export function drawChip(g) {
  g.fillStyle='#b5b38f';g.fillRect(0,0,160,120);g.strokeStyle='#4f5346';g.lineWidth=5;
  g.strokeRect(45,22,70,76);
  for(const y of [30,60,90]){g.beginPath();g.moveTo(0,y);g.lineTo(45,y);g.moveTo(115,y);g.lineTo(160,y);g.stroke();}
}
