/* Mischara field guide. Aptitudes and availability are prototype tuning. */
const Wildlife=(()=>{
  const biomes={
    coast:'Saltwake Isles',forest:'Fernwake Wetlands',amber:'Amberwilds',
    basin:'Glassfire Basin',ridge:'Frostbound Highlands',market:'Bellmarket Sound',
    mire:'Peat fen',chalk:'Chalk grassland',orchard:'Orchard terraces',mangrove:'Mangrove delta',
    dunes:'Sand sea',steppe:'Open steppe',moor:'Heather moor',basalt:'Basalt coast',aurora:'Polar shelf'
  };
  // Breed, inscription, biome, duel plan, anatomy, silhouette details, coat, accent, natural history.
  const catalog=[
    ['Napybara','NAPYBARA01','amber','bruiser','rodent','round','b08055','dba350','A broad-headed reed grazer. It carries dry maple leaves back to the group’s sleeping bank.'],
    ['Brindleap','BRINDLEAP1','coast','skirmisher','hare','long','bb865b','f2d7a9','Pale ear tips signal which way the colony will bolt through the dunes.'],
    ['Siltwhisk','SILTWHISK1','forest','disruptor','otter','whisker','637d6c','e0ce9a','It taps stones together under the water to bring the rest of its family to supper.'],
    ['Shoreknuckle','SHORECLAW1','coast','bruiser','crab','claw','c26f50','e8bf85','One blunt claw opens mussels. The smaller claw passes the first bite to its burrow mate.'],
    ['Cairnback','CAIRNBACK1','basin','bruiser','turtle','plate','8c8567','cbbf91','Dust settles between its plates until the whole animal resembles the stones around a spring.'],
    ['Rillrunner','RILLRUN001','forest','skirmisher','lizard','crest','6c8b50','d3bf69','A waterside lizard with splayed feet and a shoulder crest that lays flat when it runs.'],
    ['Candlewren','CANDLEWRN1','amber','skirmisher','bird','crest','ad5733','edb56a','Its tail lights up in brief amber flashes at dusk, when the flock gathers.'],
    ['Overlook','OVERLOOK01','ridge','disruptor','owl','brow','89889b','e7dfc7','It hunts in whiteout conditions by turning its dish-shaped face into the wind.'],
    ['Mossmuzzle','MOSSMUZZ01','forest','bruiser','boar','tusk','526b52','aab477','It roots out wetland tubers and leaves little planting furrows behind.'],
    ['Kettlehorn','KETTLHORN1','basin','bruiser','goat','twist','746c58','dfb58b','It rests above hot springs, letting vapor loosen the grit in its curled horns.'],
    ['Waxruff','WAXRUFF001','amber','skirmisher','fox','ruff','be6946','edcd9f','New wax-red fur comes in each autumn. Its tail fits around its nose when it sleeps.'],
    ['Hushhart','HUSHHART01','amber','disruptor','deer','antler','9a7155','d8c286','Its antlers are almost silent in the trees, except for the seedpod hung at each tip.'],
    ['Scoopbill','SCOOPBILL1','coast','bruiser','bird','bill','a0a6a9','efbd83','A low-flying shellfish hunter that catches food in its wide, pale bill.'],
    ['Loomwing','LOOMWING01','market','disruptor','moth','eyespot','867193','ead5a2','It mimics the old harbor flags with the eye marks woven into its wings.'],
    ['Pebblefin','PEBBLEFIN1','coast','skirmisher','fish','fin','719aa6','dbb99b','A fish that can prop itself up on paired fins to watch the next tide come in.'],
    ['Rivetmole','RIVETMOLE1','market','bruiser','mole','spade','69678a','d19779','It follows vibrations from the shipyards and leaves polished pebbles by their gates.'],
    ['Frostcurl','FROSTCURL1','ridge','skirmisher','fox','curl','929faf','eaebdd','Its curled tail keeps small paws out of the snow when it waits for prey.'],
    ['Wooldrift','WOOLDRIFT1','ridge','bruiser','goat','wool','adb4aa','eadfbb','Its fleece holds enough air to float during the first spring thaw.'],
    ['Duskgill','DUSKGILL01','forest','disruptor','newt','gills','606b87','df8d83','Its pink gill branches flatten when the river rises. Their color returns in still water.'],
    ['Shalebite','SHALEBITE1','basin','skirmisher','lizard','spines','9b7764','ec9b66','Its row of flat spines shades the skin that touches sun-heated rock.'],
    ['Thimbleback','THIMBLEB01','amber','bruiser','beetle','horn','7a604f','da9356','An acorn porter with a forked horn just wide enough to hold one seed at a time.'],
    ['Canopycoil','CANOPYCO01','forest','disruptor','snake','hood','548066','e4bd6d','A branch-dwelling serpent that opens its little hood when its balance is threatened.'],
    ['Lanternseal','LANTSEAL01','coast','disruptor','seal','whisker','74858d','d6bb81','A pale chin catches the light when it swims beside a boat below the surface.'],
    ['Glassjack','GLASSJACK1','basin','skirmisher','hare','sail','a78f72','ecc98c','Tall ears shed heat among the slag heaps. Clear veins show through in the sun.'],
    ['Flagtail','FLAGTAIL01','market','skirmisher','fox','flag','707e89','dfaa76','A small dock fox that holds its tail upright as it weaves between boots.'],
    ['Charjo','CHARJO0001','basin','skirmisher','newt','mantle','ad5845','efbe65','A spring-bank newt. Its two ochre throat fans open to the warmth rising between firing tiles.']
  ];
  // Regional forms retain their breed's anatomy and play style.
  const adaptations={
    Charjo:[['Tidefan Charjo','TIDEFAN001','mangrove','497f7a','eeab7a','Broad fin webs and a deep tail keel carry this estuary form between the mangrove roots.','estuary']],
    Napybara:[['Snoball','SNOBALL001','ridge','cbdce4','deeaf2','A dense, frost-pale winter coat rounds off the same stubby ears, broad nose and short feet.','snow']],
    Brindleap:[['Driftleap','DRIFTLEAP1','ridge','a6bbc5','f4ece1','Long snowshoe toes spread its weight across fresh powder.','snow'],
      ['Chalkbounce','CHALKBNCE1','chalk','b2a58a','e8dfc9','Short pale fur hides the leaping ears among chalk banks.']],
    Siltwhisk:[['Tidewhisk','TIDEWHISK1','coast','687e86','ebc295','Dense salt-proof fur and a pale throat make it visible in tidal pools.']],
    Rillrunner:[['Cinderrail','CINDERRL01','basin','95634d','e0a271','Its crest runs low and rusty, so it can hide against the canal walls.']],
    Waxruff:[['Brinebrush','BRINEBRSH1','coast','987966','e2d8b6','A sand-colored coastal fox with a waxed, rain-shedding ruff.']],
    Loomwing:[['Bogweaver','BOGWEAVER1','forest','697850','e2bd73','Moss-green wings hide the resting moth on wet trunks.'],
      ['Heathweaver','HEATHWEAV1','moor','75617f','c8b56f','The wing marks match the purple heather and its straw-colored stems.']],
    Cairnback:[['Reefslate','REEFSLATE1','coast','5f867f','b4d5ad','Sea algae colonize the shell in broad tide marks.'],
      ['Basaltback','BASALTBAK1','basalt','535b63','a9a49a','Gray plates hold heat on black rocks during the falling tide.']],
    Glassjack:[['Duneglass','DUNEGLASS1','dunes','c0a46b','f2d19a','Paler ear sails shade its face when it waits in a sand hollow.']],
    Lanternseal:[['Snowlantern','SNOWLANT01','ridge','9caeba','ffe0a6','A short, pale winter coat and bright whisker pads mark this lake-dwelling seal.','snow']]
  };
  const rigs={rodent:'brute',hare:'runner',otter:'runner',crab:'shell',turtle:'shell',lizard:'drake',
    bird:'wing',owl:'wing',boar:'brute',goat:'runner',fox:'runner',deer:'runner',moth:'wing',
    fish:'fin',mole:'brute',newt:'crawler',beetle:'shell',snake:'crawler',seal:'fin'};
  const breeds=catalog.map(([name,code,home,plan,body,feature,color,accent,description])=>({
    name,code,home,plan,body,feature,rig:rigs[body],color:'#'+color,accent:'#'+accent,description,
    forms:[{name,code,biome:home,color:'#'+color,accent:'#'+accent,description},
      ...(adaptations[name]||[]).map(([name,code,biome,color,accent,description,coat])=>({name,code,biome,color:'#'+color,accent:'#'+accent,description,coat}))]
  }));
  const signatures={Napybara:'bankrise'};
  const aliases={TIDEBLOCK1:'NAPYBARA01',LEAFCAPER1:'RILLRUN001',BRASSBUOY1:'SILTWHISK1',
    SALTSWIFT1:'BRINDLEAP1',EMBERWING1:'CANDLEWRN1',STEVESTONE:'RIVETMOLE1'};
  const wild={coast:'Brindleap',forest:'Rillrunner',amber:'Napybara',basin:'Cairnback',ridge:'Napybara',market:'Flagtail'};
  const examples=['NAPYBARA01','RILLRUN001','SILTWHISK1','BRINDLEAP1','CANDLEWRN1','RIVETMOLE1'];
  function profile(name,biome){
    const breed=breeds.find(entry=>entry.name===name);
    if(!breed)return null;
    const form=breed.forms.find(entry=>entry.biome===biome)||breed.forms[0];
    return {...form,family:breed.name,form:form.name,home:breed.home,body:breed.body,feature:breed.feature,rig:breed.rig};
  }
  return {biomes,breeds,aliases,wild,examples,signatures,profile};
})();
if(typeof module==='object'&&module.exports)module.exports=Wildlife;
