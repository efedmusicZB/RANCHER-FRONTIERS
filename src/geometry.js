// Compact the flat primitive stream once. Terrain cells retain bounds so scenery behind
// the player does not consume vertex work on an integrated GPU or software renderer.
window.Geometry=(()=>{
  function pack(stream,partition){
    const data=new Float32Array(stream),bits=new Uint32Array(data.buffer),seen=new Map();
    const unique=[],indices=[],cells=new Map();
    for(let vertex=0;vertex<data.length/10;vertex+=3){
      let cell;
      if(partition){
        const base=vertex*10, x=(data[base]+data[base+10]+data[base+20])/3,
          z=(data[base+2]+data[base+12]+data[base+22])/3;
        const edge=Math.abs(x)>37||Math.abs(z)>37?28:8;
        const key=edge+'/'+Math.floor(x/edge)+'/'+Math.floor(z/edge);
        cell=cells.get(key);
        if(!cell){cell={indices:[],lo:[Infinity,Infinity,Infinity],hi:[-Infinity,-Infinity,-Infinity]};cells.set(key,cell);}
      }
      for(let k=0;k<3;k++){
        const offset=(vertex+k)*10;let hash=2166136261;
        for(let j=0;j<10;j++)hash=Math.imul(hash^bits[offset+j],16777619);
        let index;
        for(;;){
          index=seen.get(hash);
          if(index===undefined){
            index=unique.length/10;seen.set(hash,index);
            for(let j=0;j<10;j++)unique.push(data[offset+j]);break;
          }
          let matches=true;for(let j=0;j<10;j++)if(unique[index*10+j]!==data[offset+j]){matches=false;break;}
          if(matches)break;
          hash=(hash+1)|0;
        }
        (cell?cell.indices:indices).push(index);
        if(cell)for(let j=0;j<3;j++){cell.lo[j]=Math.min(cell.lo[j],data[offset+j]);cell.hi[j]=Math.max(cell.hi[j],data[offset+j]);}
      }
    }
    const ranges=[];
    for(const cell of cells.values()){
      ranges.push({first:indices.length,count:cell.indices.length,lo:cell.lo,hi:cell.hi});
      for(const index of cell.indices)indices.push(index);
    }
    return {vertices:new Float32Array(unique),indices:unique.length/10<=65536?new Uint16Array(indices):new Uint32Array(indices),ranges};
  }
  function frustum(matrix){
    const planes=[];
    for(let axis=0;axis<3;axis++)for(const sign of [-1,1]){
      planes.push([0,1,2,3].map(i=>matrix[i*4+3]+sign*matrix[i*4+axis]));
    }
    return planes;
  }
  function visible(cell,planes){
    return planes.every(p=>p[3]+p[0]*(p[0]<0?cell.lo[0]:cell.hi[0])+p[1]*(p[1]<0?cell.lo[1]:cell.hi[1])+p[2]*(p[2]<0?cell.lo[2]:cell.hi[2])>=0);
  }
  return {pack,frustum,visible};
})();
