// One narrow crossing and a passing pocket. Progress 2 means a sled is clear.
const Convoy=(()=>{
  const start=signal=>({signal,mail:0,timber:0,pocket:''});
  const other=id=>id==='mail'?'timber':'mail';
  function move(q,id){
    if(id==='pocket'){
      const onSpan=['mail','timber'].find(k=>q[k]===1);
      if(!onSpan||q.pocket)return {hint:'Bring one sled onto the span before opening the passing pocket.'};
      return {next:{...q,pocket:onSpan}};
    }
    if(!['mail','timber'].includes(id)||q[id]===2)return {hint:'That sled is already clear.'};
    const opposite=other(id);
    if(!q[id]&&q[opposite]===1&&q.pocket!==opposite)
      return {hint:'The span is occupied. Signal the waiting sled into the passing pocket.'};
    if(q[id]===1&&(q[opposite]===0||(q[opposite]===1&&q.pocket===id)))
      return {hint:q[opposite]===0?'The far gate is occupied. Use the passing pocket so the other sled can leave its gate.':'Keep the sled in the pocket until the other one clears the span.'};
    return {next:{...q,[id]:q[id]+1,pocket:q.pocket===id?'':q.pocket}};
  }
  function valid(q){
    if(!q||!['lamps','horns'].includes(q.signal))return false;
    const queue=[start(q.signal)],seen=new Set();
    for(const s of queue){
      const key=[s.mail,s.timber,s.pocket].join('/');
      if(seen.has(key))continue;seen.add(key);
      if(s.mail===q.mail&&s.timber===q.timber&&s.pocket===q.pocket)return true;
      for(const act of ['mail','timber','pocket']){const n=move(s,act).next;if(n)queue.push(n);}
    }
    return false;
  }
  function position(q,id){
    if(q.pocket===id)return 'pocket';
    if(q[id]===2)return 'clear';
    return q[id]===1?'span':id==='mail'?'west':'east';
  }
  return {start,move,valid,position};
})();
if(typeof module==='object'&&module.exports)module.exports=Convoy;
