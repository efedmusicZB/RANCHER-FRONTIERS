/* Schematic coordinates are latitude/longitude so a rotating globe can reuse the atlas. */
const Mischara=(()=>{
  const ports={
    coast:{name:'Brinewake Quay',land:'Saltwake Isles',water:'Ferry coast',lon:-31,lat:-9,mark:'BQ',
      open:()=>true,home:()=>true,rumor:'The Windlass keeps its first berth here.'},
    forest:{name:'Fernwake Reach',land:'Brambleward',water:'Fernwake Wetlands',lon:-5,lat:-13,mark:'FR',
      open:s=>s.flags.boss,home:s=>s.flags.forest,rumor:'Calm Brinewake’s guardian to reopen the ferry.',deed:'Free the reed spring.'},
    amber:{name:'Amberwilds',land:'Brambleward',water:'Autumn watershed',lon:16,lat:-27,mark:'AW',
      open:s=>s.flags.forest,home:s=>s.amber===2,rumor:'Trace the signal line into Fernwake.',deed:'Find the Napybara tracks and help Mira restore the meadow crossing.'},
    basin:{name:'Kilnstep Basin',land:'Brambleward',water:'Glassfire Basin',lon:30,lat:-6,mark:'KB',
      open:s=>s.flags.forest,home:s=>!!s.surveys.basin,rumor:'Trace the signal line into Fernwake.',deed:'Restore the lower canal.'},
    ridge:{name:'Rimeglass Pass',land:'Winterfold',water:'Frostbound Highlands',lon:43,lat:24,mark:'RP',
      open:s=>!!s.surveys.basin,home:s=>!!s.surveys.ridge,rumor:'Restore the canal at Kilnstep.',deed:'Guide the two sleds safely through the pass.'},
    market:{name:'Bellmarket Sound',land:'Lantern Keys',water:'Tournament port',lon:-11,lat:30,mark:'BS',
      open:s=>!!s.surveys.ridge,home:s=>!!s.surveys.market,rumor:'Reopen the Rimeglass convoy line.',deed:'Settle the charter hearing.'}
  };
  // Port positions sit on the continuous sea lanes. Each extra shore pairs a local
  // stewardship task with a venue; their details are provisional.
  const additions={
    mire:['Tallowfen','Brambleward','Peat fen','TF',63,0,'Siltwhisk','#587d69','Mend the reed screen so the herons can nest.','Peg the screen above the high-water mark'],
    chalk:['Chalkbeam Downs','Larkward','Chalk grassland','CD',83,1,'Brindleap','#b1ad70','Leave space for the burrows beside the road.','Move the chalk cairns off the warren'],
    orchard:['Plumglass Terraces','Larkward','Orchard terraces','PT',112,0,'Waxruff','#957d65','The fruit carts keep crossing the dusk fox trail.','Mark a quiet lane for the foxes'],
    mangrove:['Tideroot Delta','Tangle Coast','Mangrove delta','TD',136,0,'Shoreknuckle','#587f74','The young crabs need one clear channel through the roots.','Lift the abandoned crab pots'],
    dunes:['Sundial Dunes','Tangle Coast','Sand sea','SD',172,0,'Glassjack','#bd9060','The old shadecloth has torn over the glassjack run.','Knot the canvas between the windposts'],
    steppe:['Longgrass Steppe','Windward Reach','Open steppe','LS',-157,0,'Hushhart','#a5a968','The herd uses this low gap to dodge the crosswind.','Lay the fence flat at the crossing'],
    moor:['Woolcloud Moor','Windward Reach','Heather moor','WM',-132,1,'Wooldrift','#8e7f92','The peat pools look solid from a distance.','Set the rescued wool flags along the dry ridge'],
    basalt:['Blackcap Strand','Saltwake Isles','Basalt coast','BC',-77,0,'Cairnback','#7b8071','Loose stones trap seawater out of the high pools.','Clear the runnel beneath the basalt lip'],
    aurora:['Aurora Shelf','Winterfold','Polar shelf','AS',-44,1,'Overlook','#859fac','The lamps confuse owls over the ice.','Hood the shore lamps to point them down']
  };
  for(const [id,[name,land,water,mark,lon,lane,breed,palette,deed,work]] of Object.entries(additions)){
    ports[id]={name,land,water,mark,chart:[lon,lane],breed,palette,deed,work,shore:true,
      open:()=>true,home:s=>s.charters.includes(id),rumor:'Ask the shore keeper how you can help.'};
  }
  const anchors={
    coast:[-83,0,90],forest:[-1,6,90],amber:[-37,-27,180],basin:[36,-10,235],
    ridge:[-27,51,180],market:[20,27,270],mire:[-29,-30,180],chalk:[74,32,60],
    orchard:[68,2,180],mangrove:[113,9,340],dunes:[157,-40,180],steppe:[-164,-24,180],
    moor:[-133,26,60],basalt:[-110,-30,180],aurora:[-63,62,290]
  };
  const docks={};
  for(const [id,port] of Object.entries(ports)){
    port.chart=anchors[id];
    docks[id]={...port,region:id};
  }
  const minor={
    skerry:{name:'Gannet Skerry',mark:'GS',chart:[-65,-4,180],region:'coast',land:'Saltwake outer islets',
      color:'#9ca276',breed:'Scoopbill',task:'Hang the signal pennant',speaker:'Pilot Fen',
      clue:'The signal pole has fallen. Gannets stare across the water at a packet boat searching for the skerry.',
      result:'Fen runs the pennant up the pole. The packet answers with two short whistles.'},
    lantern:{name:'Lantern Spit',mark:'LP',chart:[-53,38,90],region:'market',land:'Lantern Keys',
      color:'#bb9270',breed:'Loomwing',task:'Rig the spare lantern',speaker:'Tallow',
      clue:'A stranded lamplighter has a dry wick and a cracked hook. The evening fog is closing around the spit.',
      result:'The new light picks out the safe channel, and three tiny sails turn toward it.'},
    reedhaven:{name:'Reedhaven',mark:'RH',chart:[-14,-25,135],region:'forest',land:'Brambleward',
      color:'#77a184',breed:'Siltwhisk',task:'Float the basket across',speaker:'Nell',
      clue:'Nell needs to get a basket of river seeds past the shallows without treading on the new reed beds.',
      result:'The empty basket comes back on the current, carrying a little paper thank-you boat.'},
    arch:{name:'Tern Arch',mark:'TA',chart:[104,19,180],region:'mangrove',land:'Tangle Coast',
      color:'#609992',breed:'Overlook',task:'Record the lookout call',speaker:'Surveyor Sedge',
      clue:'A rare Overlook waits beneath the arch. The surveyor wants someone to remember the way it calls.',
      result:'Sedge copies the call into the tide book. The great owl folds back into the mist.'}
  };
  Object.entries(minor).forEach(([id,dock])=>{docks[id]={...dock,minor:true};});
  docks.cove={name:'Stillwater Beach',mark:'SB',chart:[15,-29,200],region:'basin',land:'Uncharted inlet',private:true};
  // Bring offshore chart pins alongside their nearest playable beach. Remember exact
  // old berths so a crew saved at the gangway still loads beside that gangway.
  const coastalFixes={basin:[36.72,-7.37],market:[17.10,27.01],steppe:[-167.08,-13.66],
    basalt:[-111.94,-30.47],lantern:[-47.43,33.71],reedhaven:[-15.89,-23.32],cove:[19.36,-43.56]};
  for(const [id,fix] of Object.entries(coastalFixes)){
    const dock=docks[id];dock.previousChart=dock.chart;dock.chart=[...fix,dock.chart[2]];
    if(ports[id])ports[id].chart=dock.chart;
  }
  const circuit=['coast','forest','amber','basin','ridge','market','mire','chalk','orchard','mangrove','dunes','steppe','moor','basalt','aurora'];
  const crossings=[['coast','forest'],['forest','amber'],['forest','basin'],['basin','ridge'],['ridge','market']];
  const critters={
    minnow:{name:'Minnow',kind:'Wrack pup',biome:'Saltwake Isles',look:'Tide pool',favorite:'She rolls over and offers a salt-spotted flipper.',ready:s=>s.projects.nursery===3,
      art:{family:'Minnow',form:'Tide pool pup',body:'seal',feature:'whisker',color:'#8cabb0',accent:'#e6a36c',rig:'fin'}},
    wick:{name:'Wick',kind:'Lamploom',biome:'Fernwake Wetlands',look:'Reed dusk',favorite:'She takes your shadow for a lantern and lands on your wrist.',ready:s=>s.projects.loft===4,
      art:{family:'Wick',form:'Reed dusk Lamploom',body:'moth',feature:'eyespot',color:'#6d7861',accent:'#eabb6d',rig:'wing'}},
    button:{name:'Button',kind:'Lamploom',biome:'Amberwilds',look:'Copperleaf',favorite:'He walks around your thumb three times, then settles in the warmest crease.',ready:s=>s.buttonFriend,
      art:{family:'Button',form:'Copperleaf Lamploom',body:'moth',feature:'eyespot',color:'#a25f43',accent:'#e5aa5c',rig:'wing'}}
  };
  return {ports,docks,circuit,crossings,critters};
})();
if(typeof module==='object'&&module.exports)module.exports=Mischara;
