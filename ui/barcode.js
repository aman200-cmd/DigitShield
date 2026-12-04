// The leading EAN digit selects the parity of the six left-hand symbols.
const odd = ['0001101','0011001','0010011','0111101','0100011','0110001','0101111','0111011','0110111','0001011'];
const patterns = ['LLLLLL','LLGLGG','LLGGLG','LLGGGL','LGLLGG','LGGLLG','LGGGLL','LGLGLG','LGLGGL','LGGLGL'];
const invert = word => [...word].map(bit=>bit==='1'?'0':'1').join('');
export function encodeEAN13(number) {
  if(typeof number!=='string' || number.length!==13 || /[^0-9]/.test(number)) throw new Error('EAN-13 encoding requires thirteen digits.');
  let left='',right='';
  for(let i=0;i<6;i++){
    const word=odd[number[i+1]];
    left+=patterns[number[0]][i]==='L'?word:[...invert(word)].reverse().join('');
    right+=invert(odd[number[i+7]]);
  }
  return '101'+left+'01010'+right+'101';
}
