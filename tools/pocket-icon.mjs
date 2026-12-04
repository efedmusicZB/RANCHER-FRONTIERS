// The Windlass sail, hull and wake on a deep teal field. Drawn at build time.
import { deflateSync } from 'node:zlib';

const colors=['#163e46','#285e60','#f9e5b5','#f59c62','#9bd7c7','#fff2ce'].map(hex=>[1,3,5].map(i=>parseInt(hex.slice(i,i+2),16)));
const shapes=[
  [1,[[0,0],[100,0],[100,12],[0,78]]],
  [4,[[20,71],[36,72],[51,69],[70,67],[82,69],[71,72],[49,73],[34,76],[21,74]]],
  [2,[[48,27],[45,55],[30,55]]],
  [5,[[52,31],[70,52],[52,55]]],
  [3,[[50,21],[69,24],[53,30],[50,29]]],
  [2,[[49,24],[52,24],[49,61],[46,61]]],
  [3,[[22,58],[42,59],[47,56],[69,55],[79,51],[72,63],[36,68]]],
  [5,[[28,59],[53,59],[73,54],[70,57],[52,62],[31,62]]],
  [4,[[38,78],[57,74],[66,75],[51,79],[43,80]]]
];
function inside(x,y,polygon){
  let hit=false;
  for(let i=0,j=polygon.length-1;i<polygon.length;j=i++){
    const [ax,ay]=polygon[i],[bx,by]=polygon[j];
    if((ay>y)!==(by>y)&&x<(bx-ax)*(y-ay)/(by-ay)+ax)hit=!hit;
  }
  return hit;
}
const table=Uint32Array.from({length:256},(_,n)=>{for(let i=0;i<8;i++)n=n&1?0xedb88320^(n>>>1):n>>>1;return n>>>0;});
function chunk(type,data){
  const header=Buffer.alloc(8),checksum=Buffer.alloc(4);header.writeUInt32BE(data.length);header.write(type,4);
  let c=0xffffffff;for(const b of Buffer.concat([header.subarray(4),data]))c=table[(c^b)&255]^(c>>>8);
  checksum.writeUInt32BE((c^0xffffffff)>>>0);return Buffer.concat([header,data,checksum]);
}
export function pocketIcon(size){
  const stride=3*size+1,rows=Buffer.alloc(stride*size);
  for(let y=0;y<size;y++)for(let x=0;x<size;x++){
    const total=[0,0,0];
    for(const dy of [.25,.75])for(const dx of [.25,.75]){
      const u=(x+dx)*100/size,v=(y+dy)*100/size;
      let ink=0;
      for(const [n,poly] of shapes)if(inside(u,v,poly))ink=n;
      if((u-71)**2+(v-35)**2<4.1**2)ink=3;
      for(let k=0;k<3;k++)total[k]+=colors[ink][k];
    }
    for(let k=0;k<3;k++)rows[y*stride+1+x*3+k]=Math.round(total[k]/4);
  }
  const header=Buffer.alloc(13);header.writeUInt32BE(size,0);header.writeUInt32BE(size,4);header[8]=8;header[9]=2;
  return Buffer.concat([Buffer.from([137,80,78,71,13,10,26,10]),chunk('IHDR',header),chunk('IDAT',deflateSync(rows)),chunk('IEND',Buffer.alloc(0))]);
}
