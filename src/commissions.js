// The log belongs to the travelling Ranch. A new Mon can finish another partner's work.
(function(root){
  'use strict';
  const blank=()=>({nursery:0,loft:0,float:false,silk:false,rescue:'',watch:'',harvest:0});
  function must(ok,message){if(!ok)throw Error(message);}
  function read(raw,week){
    if(raw===undefined)return blank();
    must(raw && typeof raw==='object' && !Array.isArray(raw),'Invalid Ranch commissions.');
    const q={};for(const k of ['nursery','loft','float','silk','rescue','watch','harvest'])q[k]=raw[k];
    for(const [k,max] of [['nursery',3],['loft',4],['harvest',week]])
      must(Number.isInteger(q[k])&&q[k]>=0&&q[k]<=max,'Invalid project progress.');
    must(typeof q.float==='boolean'&&typeof q.silk==='boolean','Invalid field supplies.');
    must(['','ebb','float'].includes(q.rescue)&&['','nest','bout'].includes(q.watch),'Unknown commission route.');
    must((q.nursery>=2)===!!q.rescue && (q.loft>=3)===!!q.watch,'Incomplete field record.');
    must((!q.float||q.nursery>0)&&(!q.silk||q.loft>=2)&&(!q.harvest||q.nursery===3)&&(!q.loft||q.nursery===3),'Inconsistent Ranch project.');
    return q;
  }
  function note(s,text){
    s.mon.history.push({week:s.week,text});if(s.mon.history.length>48)s.mon.history.shift();
    return text;
  }
  function act(s,what){
    const q=s.projects, m=s.mon;
    must(!!m,'Bring a partner along.');
    const home=!s.trip, coast=s.trip?.region==='coast', forest=s.trip?.region==='forest';
    switch(what){
      case 'findMinnow':
        must(coast&&q.nursery===0,'The pup is already in the field log.');q.nursery=1;return note(s,m.name+' found a stranded pup in the wrack.');
      case 'offerNursery':
        must(home&&q.nursery===0,'The nursery already has a commission.');
        q.nursery=1;return note(s,'Pip marked the stranded pool pup on the Brinewake chart.');
      case 'float':
        must(coast&&q.nursery===1&&!q.float,'The float is already aboard or the rescue is complete.');
        q.float=true;return 'A cork sling and its long towline go into the field bag.';
      case 'ebb':case 'rescueFloat':
        must(coast&&q.nursery===1,'The pup is already safe.');must(what==='ebb'||q.float,'Collect the cork sling first.');
        q.nursery=2;q.rescue=what==='ebb'?'ebb':'float';
        return note(s,m.name+' brought Minnow safely out of the wrack pool.');
      case 'buildNursery':
        must(home&&q.nursery===2,'Bring Minnow home before fitting out the nursery.');
        q.nursery=3;s.inventory.tonic++;return note(s,'Opened the Tidepool Nursery. Minnow has a berth aboard the Windlass.');
      case 'harvest':
        must(home&&q.nursery===3&&q.harvest!==s.week,'The next honey pear ripens after a week.');
        q.harvest=s.week;s.inventory.meal++;m.stress=Math.max(0,m.stress-4);
        return 'Minnow nudges a pear into your hand. One honey pear stowed. Partner stress eased by up to 4.';
      case 'offerLoft':
        must(home&&q.nursery===3&&s.flags.boss&&q.loft===0,'Open the nursery and the ferry crossing first.');
        q.loft=1;return note(s,'Accepted the night-mail commission for Fernwake.');
      case 'follow':
        must(forest&&q.loft===1,'The lantern moth has already flown.');
        q.loft=2;return 'The little lantern moth flies to the alder hollow. Its wing catches a strand of pale silk.';
      case 'silk':
        must(forest&&q.loft===2&&!q.silk,'The silk is already in your field bag.');
        q.silk=true;return 'You lift the loose river silk. The little moth curls around it like a nesting cup.';
      case 'nest':case 'watchBout':
        must(forest&&q.loft===2,'The night-mail route is already safe.');
        must(what==='watchBout'||q.silk,'Bring the river silk from the alder hollow.');
        q.loft=3;q.watch=what==='nest'?'nest':'bout';
        return note(s,m.name+(what==='nest'?' helped reunite the two watchwings at the roost.':' earned the watchwing’s trust in a signal duel.'));
      case 'buildLoft':
        must(home&&q.loft===3,'Guide the watchwings home first.');
        q.loft=4;
        if(!m.knownMoves.includes('starfall'))m.knownMoves.push('starfall');
        s.inventory[q.watch==='nest'?'meal':'tonic']+=2;
        return note(s,'Opened the Lantern Loft. '+m.name+' learned Starfall Stamp. Choose its slot in Equipped Techniques.');
      default:throw Error('Unknown fieldwork.');
    }
  }
  function notes(s){
    const q=s.projects;
    const nursery=[
      ['A berth for Minnow','Pip has a sketch at the shipyard on the Windlass.'],
      ['Find Minnow','Set out for Brinewake’s Wrack Pool. Time the ebb, or collect a cork sling at the Net Rack.'],
      ['Bring Minnow aboard','Finish the expedition and meet Pip at the shipyard to open the Tidepool Nursery.'],
      ['Tidepool Nursery','Minnow lives aboard. Visit the nursery each week for a honey pear.']
    ][q.nursery];
    const loft=[
      ['A light left on',s.flags.boss&&q.nursery===3?'The night pilot has arrived at the shipyard.':'The night pilot visits after the ferry reopens and Minnow settles in.'],
      ['Find the little night pilot','Take the Windlass to Fernwake. Follow the moth from the Unlit Beacon.'],
      ['Reunite the watchwings','Track the moth to the Alder Hollow. At the Night Roost, offer nesting silk or win the sentinel’s trust.'],
      ['Bring the lantern home','Return to the shipyard. The night pilots have offered a signal lamp for the Ranch.'],
      ['Lantern Loft','Visit the loft to practice with the watchwing, or equip Starfall Stamp in your journal.']
    ][q.loft];
    return [nursery,loft];
  }
  const api={blank,read,act,notes};root.Commissions=api;
  if(typeof module==='object'&&module.exports)module.exports=api;
})(globalThis);
