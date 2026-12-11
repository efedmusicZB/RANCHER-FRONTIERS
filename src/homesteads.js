// Local training customs and the four-week Ranch calendar. Prototype tuning.
const Homesteads=(()=>{
  const schools={
    forest:{name:'Reed Choir',keeper:'Iona',stat:'SPD',gain:14,cost:8,lodge:[-15,10],witness:[12,-9],place:'Split-reed blind',drill:'Silent crossings',
      invitation:'Iona lays a ferry whistle on a stump. “Kit’s brother used that to call us home. Now the reeds go quiet whenever he blows it. Sit with your partner at the split reeds. Tell me who moves first.”',
      sight:'A chick steps off a floating reed. Its mother holds perfectly still until both small feet touch the bank. Only then does she cross. Your partner waits too.',
      question:'“The adult could have crossed first. Why did she wait?”',choices:['To keep the reed steady for the chick','To listen for a ferry whistle'],answer:0,
      award:'Iona puts the whistle in Kit’s palm. “He can visit without calling us. So can you.” She ties a green reed to the practice rail. Your partner has a place in the dawn crossing.'},
    basin:{name:'Claywheel Yard',keeper:'Nera',stat:'DEF',gain:16,cost:12,lodge:[-17,13],witness:[29,-40],place:'Dry inspection gate',drill:'Spillway footing',
      invitation:'Nera turns over her old Office badge. “I signed the order to close the sluice. Kit’s brother hauled drinking water for us all summer. Help me read the inspection gate before I ask him to forgive that.”',
      sight:'A little mud Mon leans into the sealed paddle. The lower hinge sings. Under the upper lip, an air pocket knocks twice. Kit puts her ear to the clay and hears it too.',
      question:'“Which part do we open first, before the paddle takes the load?”',choices:['Force the singing hinge','Bleed the trapped air at the top'],answer:1,
      award:'Nera cracks the vent. The paddle settles under the little Mon’s feet. She writes her own name across the old closure order. “You read the water. Bring your partner to my yard.”'}
  };
  const blank=()=>({meal:0,visit:0,forest:0,basin:0,cove:false,home:false,letter:0});
  const month=s=>Math.ceil(s.week/4);
  function read(raw,week){
    const h=blank();if(raw===undefined)return h;
    if(!raw||typeof raw!=='object')throw Error('Invalid Ranch journal.');
    for(const [k,max] of Object.entries({meal:Math.ceil(week/4),visit:week,forest:3,basin:3,letter:2})){
      if(!Number.isInteger(raw[k])||raw[k]<0||raw[k]>max)throw Error('Invalid Ranch journal.');h[k]=raw[k];
    }
    for(const k of ['cove','home']){if(typeof raw[k]!=='boolean')throw Error('Invalid mooring.');h[k]=raw[k];}
    if(h.home&&!h.cove||h.cove&&(h.forest!==3||h.basin!==3))throw Error('Incomplete beach chart.');
    return h;
  }
  const meals={
    broth:{label:'Ladle the kelp broth',price:0,fatigue:12,stress:0,loyalty:0,favorite:'Watchful',
      reaction:'waits for the steam to curl away, then blows bubbles into the broth.'},
    cakes:{label:'Share the honey cakes',price:4,fatigue:0,stress:9,loyalty:3,favorite:'Curious',
      reaction:'nudges the last honey cake toward your hand. You split it on the rail.'},
    hash:{label:'Serve the capstan hash',price:7,fatigue:8,stress:6,loyalty:2,favorite:'Bold',
      reaction:'braces the bowl with one foot and scrapes up every crisp edge.'}
  };
  const localDishes={
    coast:'Saltwake kelp stew',forest:'Fernwake reed rice',amber:'Amberwilds maple roots',
    basin:'Kilnstep ember squash',ridge:'Rimeglass snowgrain',market:'Bellmarket oat chowder',
    mire:'Tallowfen rush dumplings',chalk:'Chalkbeam barley mash',orchard:'Plumglass stewed plums',
    mangrove:'Tideroot coconut rice',dunes:'Sundial fig porridge',steppe:'Longgrass seed cakes',
    moor:'Woolcloud heather oats',basalt:'Blackcap smoked roots',aurora:'Aurora winter peas'
  };
  function monthlyMenu(s){
    const dish=localDishes[s.region];
    return {...meals,regional:{label:'Serve '+dish,price:3,fatigue:7,stress:5,loyalty:2,
      reaction:'sniffs the local dish and nudges the bowl closer.'}};
  }
  const mealDue=s=>!!s?.mon&&!s.trip&&s.homestead.meal<month(s);
  function breakfast(s,dish){
    const m=s.mon,menu=monthlyMenu(s),meal=Object.hasOwn(menu,dish)&&menu[dish];
    if(!mealDue(s)||!meal)throw Error('The monthly table is closed.');
    if(s.coins<meal.price)throw Error('The crew always has kelp broth on the stove.');
    const favorite=m.temperament===meal.favorite;
    const fatigue=Math.min(m.fatigue,meal.fatigue),stress=Math.min(m.stress,meal.stress);
    const trust=Math.min(100-m.loyalty,meal.loyalty+(favorite?1:0));
    s.coins-=meal.price;s.homestead.meal=month(s);
    if(dish==='regional'&&m.residence?.region===s.region)m.residence.meals=[...m.residence.meals,s.homestead.meal].slice(-2);
    m.fatigue-=fatigue;m.stress-=stress;m.loyalty+=trust;
    const change=[fatigue&&'Fatigue −'+fatigue,stress&&'stress −'+stress,trust&&'loyalty +'+trust].filter(Boolean).join(' · ');
    return m.name+' '+meal.reaction+(favorite?' It holds the empty bowl up for seconds.':'')+' '+(change||'Well fed for the month')+'.';
  }
  function lesson(s,act,choice){
    const h=s.homestead,key=s.region,t=schools[key];
    if(!s.trip||!t||!s.mon)throw Error('Visit the local trainer on an outing.');
    if(act==='ask'&&h[key]===0){h[key]=1;return t.invitation;}
    if(act==='watch'&&h[key]===1){h[key]=2;return t.sight;}
    if(act==='answer'&&h[key]===2){
      if(choice!==t.answer)return 'The keeper shakes her head. Kit quietly repeats what you both saw. '+t.sight;
      h[key]=3;return t.award;
    }
    throw Error('That field lesson is already recorded.');
  }
  return {schools,blank,month,read,meals,monthlyMenu,mealDue,breakfast,lesson};
})();
if(typeof module==='object'&&module.exports)module.exports=Homesteads;
