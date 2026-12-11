/* Low-poly field figures. All meshes are built from the local primitive kit. */
window.Models = (() => {
  'use strict';
  const bone='#f9e6b7',ink='#253d46',white='#fff5d9',sole='#674941',skin='#ca8f72';
  const wave=Math.sin;
  const wildlifeArt=typeof module==='object'&&module.exports?require('./wildlife-art.js'):null;
  const GOLD='#edb663',TEAL='#326e77',CORAL='#e46449';
  // A creased leaf, ribbon or ear. Its ridge catches a different band of light.
  function petal(m,base,tip,width,color,lining,depth=.028) {
    const mid=base.map((n,i)=>n*.50+tip[i]*.50);
    const l=mid.map((n,i)=>n+width[i]),r=mid.map((n,i)=>n-width[i]);
    const spine=[mid[0],mid[1]+.008,mid[2]+depth];
    m.tri(base,r,spine,lining);m.tri(r,tip,spine,lining);
    m.tri(tip,l,spine,color);m.tri(l,base,spine,color);
    m.tri(base,l,tip,color);m.tri(base,tip,r,lining);
  }
  function person(m,x,y,z,angle,scale,coat='#388b85',gait=0,moving=false,riding=false,gesture=null) {
    const previous=m.pose,material=m.material,stride=moving ? .21*wave(gait):0;
    m.material=4;
    m.at(x,y+(moving?.038*Math.abs(wave(gait)):0),z,angle,scale);
    // Cuffed trousers, hiking boots, canvas jacket, belt and brass buckle.
    for(const j of [-1,1]){
      const foot=j*stride, lift=moving?Math.max(0,-j*Math.cos(gait))*.07:0;
      if(riding){
        m.pole([j*.135,.70,0],[j*.37,.55,.16],.109,'#435568',7);
        m.pole([j*.37,.55,.16],[j*.43,.22,.09],.095,'#435568',7);
      }else m.pole([j*.135,.7,0],[j*.14,.20+lift,foot],.105,'#435568',6,.09);
      m.blob(j*(riding?.43:.14),.13+lift,foot+(riding?.14:.048),.117,.13,.178,sole,7,3);
      m.blob(j*(riding?.43:.14),.053+lift,foot+(riding?.15:.058),.121,.042,.178,'#342f34',7,2);
      const cue=(gesture?.frame||0)/8;
      const elbow=[j*(.29+.10*cue),.90+.19*cue,-foot*.74+.14*cue];
      const hand=[j*(.28+.065*cue),.757+.52*cue,-foot*.95+.055+.23*cue];
      m.pole([j*.235,1.16,0],elbow,.094,coat,6,.086);
      m.pole(elbow,hand,.067,skin,6,.06);
      m.blob(...hand,.071,.079,.069,skin,6,3);
    }
    m.tube(0,.63,0,.22,.25,.55,coat,7,.15);
    m.tube(0,.67,0,.225,.226,.075,sole,7,.15);
    m.material=3;m.box(0,.677,.21,.10,.065,.04,'#d6ac65');m.material=4;
    m.blob(0,.94,-.21,.215,.235,.12,'#ae7951',7,4);
    m.blob(0,1.11,-.22,.22,.07,.135,'#dbad72',7,3);
    for(const j of [-1,1])m.pole([j*.15,1.18,-.11],[j*.14,.87,.20],.032,'#d9b177',5);
    m.tube(0,1.17,0,.19,.15,.105,'#cd6244',8);
    m.tri([-.12,1.22,.11],[.12,1.22,.11],[-.035,1.005,.235],'#e8875e');
    const wind=wave(gait+.4)*.055;
    petal(m,[-.1,1.22,-.13],[-.30,1.1+wind,-.49],[.064,.023,0],CORAL,'#ab4239');
    m.box(0,.99,-.32,.055,.20,.03,'#77513e');
    m.material=3;m.box(0,.96,-.335,.074,.059,.026,GOLD);m.material=4;
    m.blob(0,1.44,.01,.193,.235,.18,skin,8,4);
    m.blob(0,1.50,-.045,.208,.205,.157,'#51453d',8,4);
    for(const j of [-1,1])m.blob(j*.071,1.45,.179,.026,.024,.012,ink,5,3);
    m.blob(0,1.426,.187,.041,.042,.042,'#da9b78',6,3);
    m.tube(0,1.6,0,.305,.32,.057,'#c58b53',10,.12);
    m.tube(0,1.641,-.025,.238,.17,.145,'#d9ae6c',9,.15);
    m.tube(0,1.643,-.025,.239,.232,.036,coat,9,.15);
    for(let i=0;i<8;i++){
      const a=(i+.5)*Math.PI/4;
      m.box(.229*Math.cos(a),1.653,-.025+.229*Math.sin(a),.022,.013,.022,'#f5d58f');
    }
    m.pose=previous;m.material=material;
  }
  function creature(m,x,y,z,angle,scale,profile={},gait=0,moving=false,hit=0,gesture=null) {
    profile=profile||{};
    const previous=m.pose,material=m.material,family=profile.family||profile.name||'',
      form=profile.form||family, rig=profile.rig||'runner', base=profile.color||'#69aba1',
      accent=profile.accent||'#eaa66e', grown=form!==family && !!family;
    if(profile.body){
      m.at(x,y,z,angle,scale);
      (wildlifeArt||WildlifeArt).draw(m,profile,gait,moving,gesture);
      m.pose=previous;m.material=material;
      return;
    }
    const line=globalThis.Career?.legacyFamilies?.find(f=>f.name===family);
    const growth=grown ? Math.max(1,line?.forms.indexOf(form) || 1):0;
    const tall=scale*(1+Math.min(2,growth)*.105);
    const stride=moving ? wave(gait):0, curl=wave(gait*.58), rest=wave(gait*.65)*.014;
    const clip=gesture?.clip, gestureTime=(gesture?.frame||0)/8;
    const drive=gestureTime**2, coil=Math.sin(gestureTime*Math.PI);
    const cast=['bolt','dart','flare','gust','drain','echo'].includes(clip);
    const cover=clip==='cover'||clip==='brace'?drive:0;
    const throwArm=clip==='jab'||clip==='shove'?drive*.58:cast?coil*.32:0;
    const kick=clip==='snap'?drive:0;
    const lift=(moving?Math.abs(stride)*(rig==='shell'?.038:.085):rest)+(rig==='orb'?.19+.045*curl:0);
    m.at(x,y+lift,z,angle,tall);
    const surface=family==='Beldum'||family==='Henger'||family==='Durahan'?3:
      family==='Golem'||family==='Geodude'?5:rig==='plant'||family==='Jell'?6:8;
    m.material=surface;
    const coat=hit>.68?'#fff0c0':base;
    const ball=(xx,yy,zz,rx,ry,rz,c=coat,n=8,r=4,lean=0)=>m.blob(xx,yy,zz,rx,ry,rz,c,n,r,lean);
    const link=(a,b,r,c,end=r)=>m.pole(a,b,r,c,6,end);
    const fin=(a,b,c,tone)=>{m.tri(a,b,c,tone);m.tri(c,b,a,tone);};
    const eye=(xx,yy,zz,size=.1,side=0)=>{
      m.material=6;
      ball(xx,yy+.007,zz-size*.13,size*1.15,size*1.19,size*.60,ink,8,4);
      ball(xx,yy,zz,size,size*1.1,size*.59,white,7,3);
      ball(xx+side*size*.20,yy,zz+size*.43,size*.65,size*.86,size*.32,'#497e79',8,3);
      ball(xx+side*size*.19,yy+.06*size,zz+size*.65,size*.42,size*.63,size*.23,ink,7,3);
      m.material=7;
      ball(xx+side*size*.19-size*.15,yy+size*.35,zz+size*.84,size*.23,size*.21,size*.11,white,6,2);
      m.material=surface;
    };
    const eyes=(width,yy,zz,size)=>{for(const side of [-1,1])eye(side*width,yy,zz,size,side);};
    const foot=(xx,yy,zz,n=1)=>{
      ball(xx,yy,zz,.16*n,.12*n,.23*n,accent,7,3);
      if(n>=1)ball(xx+.046*n,yy-.015*n,zz+.15*n,.06*n,.047*n,.088*n,bone,5,2);
    };
    const ears=(xx,yy,zz,length,spread=1)=>{
      for(const j of [-1,1]){
        link([j*xx,yy,zz],[j*(xx+.16*spread),yy+length,zz-.05],.127,coat,.018);
        link([j*(xx+.016),yy+.07,zz+.054],[j*(xx+.135*spread),yy+length*.84,zz+.012],.064,accent,.012);
      }
    };
    const tuft=(xx,yy,zz,height)=>link([xx,yy,zz],[xx+.05,yy+height,zz-.1],height*.29,accent,.008);
    const quadLegs=(dx,dz,hip,size=1)=>{
      for(const j of [-1,1])for(const k of [-1,1]){
        const walk=j*k*stride*.16, up=moving?Math.max(0,walk)*.63:0;
        link([j*dx,hip,k*dz],[j*(dx+.03),.13*size+up,k*dz+walk],.13*size,coat,.09*size);
        foot(j*(dx+.03),.10*size+up,k*dz+.055+walk,size);
      }
    };
    switch(rig){
      case 'runner':{
        const hare=['Hare','Nix','Pichu'].includes(family);
        if(hare){
          for(const j of [-1,1]){
            ball(j*.26,.33,-.10+j*.11*stride,.245,.31,.32);
            foot(j*.28,.1+(j>0?kick*.54:0),.06+j*.14*stride+(j>0?kick*.77:0),1.12);
            ball(j*(.31-cover*.13),.66+cover*.31+(j>0?throwArm*.36:0),.18-j*.06*stride+(j>0?throwArm:cover*.22),.115,.21,.14,accent);
          }
          ball(0,.66,0,.37,.47,.33);ball(0,.63,.23,.26,.32,.12,bone);
          ball(0,1.07,.16,.36,.34,.31);
          for(const j of [-1,1]){
            const length=family==='Nix'?(j<0?.57:.77):.69;
            const base=[j*.135,1.27,.12], tip=[j*(.31+.045*wave(gait+j)),1.29+length-coil*.16,-.044-.115*stride-coil*.30];
            petal(m,base,tip,[.108,-j*.021,0],coat,bone,.06);
            const inset=[j*.18,1.38,.18], end=[j*(Math.abs(tip[0])-.032),tip[1]-.11,tip[2]+.065];
            petal(m,inset,end,[.054,-j*.016,0],family==='Nix'?'#a84f4e':'#df977e',accent,.012);
            petal(m,[j*.24,1.013,.26],[j*.43,1.00,.15],[0,.073,.025],coat,bone);
          }
          ball(0,.95,.412,.21,.13,.095,bone);eyes(.145,1.105,.416,.077);
          ball(0,1.012,.497,.057,.038,.033,ink);ball(0,.55,-.35,.17,.17,.14,bone);
          if(family==='Nix'){
            m.material=4;m.tube(0,.86,.095,.311,.293,.10,'#236f72',10);
            petal(m,[.14,.94,-.15],[.43,1.02+curl*.11,-.51],[0,.064,.024],TEAL,'#5aa49a');
            m.material=3;ball(0,.88,.392,.055,.073,.023,GOLD,6,3);m.material=surface;
          }
        }else{
          quadLegs(.20,.29,.57,.83);
          ball(0,.59,-.04,.31,.32,.53);ball(0,.89,.34,.29,.30,.30);
          ball(0,.79,.588,.21,.15,.16,accent);eyes(.142,.925,.57,.072);
          ball(0,.84,.73,.076,.044,.034,ink);ears(.16,1.055,.26,.32,1.1);
          link([0,.59,-.39],[.07*curl,.84,-.69],.126,coat,.105);
          ball(.10*curl,.92,-.73,.14,.20,.15,accent);
        }
        break;
      }
      case 'brute':{
        for(const j of [-1,1]){
          const zz=j*.16*stride;
          ball(j*.25,.25,zz-.01,.20,.24,.20);foot(j*.25,.105,zz+.065,1.22);
          ball(j*.415,.86,.02,.27,.31,.26);
          const swing=j>0?throwArm:throwArm*.28;
          const knuckle=[j*(.52-cover*.20),.53+cover*.48+swing*.64,.12-zz+swing+cover*.25];
          link([j*.415,.82,.03],knuckle,.17,coat,.14);ball(...knuckle,.235,.235,.245,accent);
        }
        ball(0,.73,0,.48,.53,.39,coat,9,5);
        ball(0,.73,.315,.29,.31,.12,bone);
        ball(0,1.20,.07,.36,.32,.31);eyes(.155,1.24,.327,.081);
        if(family==='Jell'){
          ball(0,1.46,.035,.18,.19,.16,accent,7,4,.07);
          for(const j of [-1,1])ball(j*.27,1.09,.26,.07,.045,.035,accent,6,3);
          for(const j of [-1,1]){
            petal(m,[j*.28,.89,-.06],[j*.54,1.11+curl*.055,-.14],[0,.04,.1],coat,'#a1dbd2');
            ball(j*.51,.53,.31-j*.16*stride,.12,.115,.035,'#dbefab',8,3);
            for(const [yy,zz] of [[.32,.18],[.79,.30],[1.30,.255]])
              ball(j*.205,yy,zz,.057,.022,.025,'#c5efcc',6,2);
          }
        }else{tuft(-.17,1.40,0,.27);tuft(.17,1.40,0,.22);}
        break;
      }
      case 'sprite':{
        ball(0,.58,-.03,.35,.44,.28);ball(0,.93,.10,.385,.315,.32);
        eyes(.15,.96,.365,.088);ears(.23,1.085,.055,.34,1.45);
        for(const j of [-1,1]){
          foot(j*.16,.105,.09+j*.15*stride,.83);
          ball(j*.39,.63,.04-j*.12*stride,.124,.171,.115,accent);
          ball(j*.245,.865,.31,.066,.05,.032,accent);
        }
        ball(0,.55,.208,.213,.240,.09,bone);
        break;
      }
      case 'orb':{
        const steel=family==='Beldum';
        if(steel){
          link([0,.66,-.58],[0,.67,.24],.192,coat,.30);
          for(const zz of [-.45,-.23,-.04]){
            link([0,.66,zz],[0,.66,zz+.047],.25+.075*(zz+.4),zz===-.23?accent:'#425e70');
          }
          for(let j=0;j<3;j++){
            const a=j*2*Math.PI/3+curl*.09+(cast?drive*2.3:0),xx=Math.sin(a),yy=Math.cos(a);
            link([xx*.12,.66+yy*.12,-.48],[xx*(.25+coil*.15),.66+yy*(.25+coil*.15),-.71],.096,coat,.078);
            link([xx*(.25+coil*.15),.66+yy*(.25+coil*.15),-.71],[xx*.17,.66+yy*.17,-.87],.075,accent,.012);
          }
          ball(0,.69,.31,.36,.375,.31,coat,10,5);
          link([0,.70,.486],[0,.70,.57],.256,'#435d70',.235);
          link([0,.70,.57],[0,.70,.598],.226,GOLD,.219);
          ball(0,.70,.585,.19,.19,.075,ink,12,5);
          m.material=7;
          ball(0,.705,.628,.136,.145,.077,'#ed724d',10,4);
          ball(0,.70,.693,.060,.077,.018,'#ffdf85',8,4);
          ball(-.035,.755,.695,.024,.025,.013,white,6,3);m.material=surface;
          for(const j of [-1,1]){
            petal(m,[j*.215,.79,.48],[j*.238,.96,.22],[j*.048,.015,.012],bone,accent,.012);
            ball(j*.34,.67,.305,.043,.058,.061,'#475d66',7,3);
          }
          if(grown)for(const j of [-1,1]){
            const count=growth>1?2:1;
            for(let i=0;i<count;i++){
              const zz=.08-i*.45;
              link([j*.22,.67,zz],[j*.50,.52,zz+.05],.153,'#506779',.127);
              ball(j*.51,.47,zz+.07,.155,.174,.134,coat);
              link([j*.51,.47,zz+.07],[j*.53,.28,zz+.21],.115,accent,.035);
            }
          }
        }else{
          ball(0,.89+.03*curl,.04,.43,.48,.42,coat,10,6);
          eye(0,.94+.03*curl,.393,.247);
          ball(0,.65,.341,.15,.04,.05,accent,6,3);
          link([0,.525,-.09],[.15*curl,.23,-.38],.16,coat,.095);
          foot(.13*curl,.19,-.31,.8);
        }
        break;
      }
      case 'wing':{
        const flap=.12*wave(gait*(moving?1.6:.72))+(cast?.58*coil-.29*drive:0)+cover*.39;
        ball(0,.65,-.05,.31,.405,.37);ball(0,.99,.18,.295,.29,.27);
        for(const j of [-1,1]){
          const tip=[j*.80,.91+flap,-.33],root=[j*.18,.85,-.05];
          fin(root,tip,[j*.55,.55,-.38],coat);
          fin(root,[j*.55,.55,-.38],[j*.25,.49,-.18],accent);
          for(let feather=0;feather<3;feather++){
            const t=feather/3;
            petal(m,[j*(.30+.13*t),.78-.07*t,-.08],[j*(.79-.21*t),.89+flap-.33*t,-.48-t*.04],[.018,.032,.052],feather%2?coat:accent,bone);
          }
          link([j*.11,.39,.02],[j*.14,.13,.08+j*stride*.15],.048,accent);
          foot(j*.14,.075,.13+j*stride*.15,.63);
        }
        eyes(.122,1.025,.403,.069);link([0,.934,.394],[0,.91,.624],.096,'#ecc179',0);
        if(family==='Torchic')for(const j of [-1,0,1]){
          petal(m,[j*.08,1.18,.14],[j*.227,1.45+.067*(1-Math.abs(j)),-.008],[.052,0,0],accent,'#ed814b');
        }else tuft(0,1.215,.135,.23);
        fin([-.1,.70,-.32],[0,.88,-.68],[.1,.68,-.32],accent);
        break;
      }
      case 'shell':{
        quadLegs(.32,.30,.46,.93);
        ball(0,.57,-.08,.50,.36,.53,accent,10,5);
        ball(0,.65,-.13,.53,.43,.52,coat,9,5);
        for(const j of [-1,1])ball(j*.28,.905,-.17,.13,.092,.16,accent,6,3);
        ball(0,.87,.40,.28,.29,.30);
        ball(0,.78,.60,.22,.15,.17,bone);eyes(.126,.91,.631,.069);
        if(family==='Tollback'){
          // Overlapping sea-glass scutes, a weathered brass rim and a tide-fin crown.
          m.material=5;
          for(let i=0;i<7;i++){
            const a=2*Math.PI*i/7,xx=Math.cos(a),zz=Math.sin(a);
            ball(xx*.35,.825,-.13+zz*.32,.20,.185,.215,i%2?'#368b8a':'#4ba79b',7,3);
            petal(m,[xx*.37,.92,-.13+zz*.32],[xx*.535,1.05,-.13+zz*.42],[-zz*.057,0,xx*.057],bone,GOLD);
          }
          m.material=3;m.tube(0,1.007,-.13,.24,.219,.105,'#bb8652',9);
          m.tube(0,1.086,-.13,.22,.19,.065,GOLD,9);
          m.material=6;
          for(const j of [-1,0,1]){
            petal(m,[j*.107,1.09,-.11],[j*.20,1.63-Math.abs(j)*.22,-.29+curl*.026],[.08,0,.011],j===0?'#37888c':accent,j===0?'#7bc7ac':GOLD,.054);
          }
          for(const j of [-1,1]){
            link([j*.18,.81,.53],[j*.30,.75,.70],.04,accent,.026);
            link([j*.30,.75,.70],[j*.34,.68+curl*.035,.81],.026,bone,.004);
          }
          m.material=surface;
        }else if(family==='Torkoal')for(const [a,b] of [[0,-.22],[-.2,.04],[.2,.04]])m.tube(a,.94,b,.09,.13,.20,accent,6);
        break;
      }
      case 'fin':{
        const tail=.10*curl+stride*.09;
        ball(0,.54,-.06,.32,.35,.56);ball(0,.69,.34,.33,.30,.30);
        for(const j of [-1,1]){
          ball(j*.32,.29,.03-j*stride*.07,.25,.105,.20,accent,7,3,j*.065);
          ball(j*.18,.245,-.42+j*stride*.04,.15,.085,.20);
        }
        fin([0,.73,-.18],[.02,.99,-.35],[0,.69,-.47],accent);
        fin([0,.55,-.47],[tail,.80,-.85],[tail,.27,-.74],accent);
        eyes(.14,.737,.597,.075);
        if(family==='Mudkip'||family==='Lapras')tuft(0,.91,.30,.33);
        break;
      }
      case 'crawler':{
        for(let i=4;i>=0;i--){
          const xx=wave(gait*.62-i*.70)*.10*(i/4), size=.32-i*.039;
          ball(xx,.34+wave(gait*.72-i*.70)*.035,.28-i*.24,size,size*.84,size,i%2?accent:coat);
          if(i<4)for(const j of [-1,1])foot(xx+j*size*.82,.117,.20-i*.24+j*stride*.045,.50);
        }
        ball(0,.49,.46,.35,.30,.31);eyes(.14,.55,.735,.080);
        for(const j of [-1,1])link([j*.15,.71,.45],[j*.27,.95,.49],.045,accent,.015);
        break;
      }
      case 'plant':{
        quadLegs(.212,.25,.42,.75);ball(0,.48,-.08,.36,.32,.44);
        ball(0,.60,.32,.35,.30,.29);eyes(.15,.65,.565,.079);
        ball(0,.82,-.16,.27,.29,.25,accent,7,4);
        for(let i=0;i<5;i++){
          const a=i*Math.PI*2/5,side=[Math.sin(a),Math.cos(a)];
          fin([0,.80,-.16],[side[0]*.50,1.10+rest,side[1]*.50-.16],[side[0]*.22+side[1]*.14,.89,side[1]*.22-side[0]*.14-.16],coat);
        }
        break;
      }
      default:{ // drake: upright neck, trailing rudder, and a row of keel scales
        ball(0,.66,-.04,.37,.47,.41);
        ball(0,.67,.26,.244,.34,.15,bone);
        for(const j of [-1,1]){
          ball(j*.255,.34,-.078+j*stride*.11,.184,.260,.227);
          foot(j*.256,.108,.065+j*stride*.15,1);
          link([j*.27,.85,.12],[j*.37,.64,.26-j*stride*.07],.081,coat,.059);
          ball(j*.37,.635,.28-j*stride*.07,.086,.078,.1,accent);
        }
        ball(0,1.11,.17,.30,.34,.30);ball(0,1.01,.41,.233,.16,.188,accent);
        eyes(.143,1.15,.412,.072);
        for(let i=0;i<3;i++)tuft(0,.88+i*.18,-.28+i*.092,.15+i*.018);
        link([0,.57,-.34],[.1*curl,.39,-.72],.16,coat,.09);
        link([.1*curl,.39,-.72],[.16*curl,.57,-1.02],.093,accent,.008);
        if(family==='Treecko'){
          petal(m,[0,.53,-.44],[.18*curl,.96,-1.08],[.175,.025,0],coat,'#498b73',.055);
          for(const j of [-1,1]){
            petal(m,[j*.13,1.27,.20],[j*.28,1.45,.005],[.079,0,.025],coat,'#b5d68d');
            for(let digit=0;digit<3;digit++)ball(j*.26+(digit-1)*.10,.087,.24+stride*j*.15,.052,.035,.076,accent,6,2);
          }
        }
        break;
      }
    }
    if(grown){
      // Raised forms retain the same underlying rig and gain a silhouette change.
      const level=Math.min(2,growth), spread=.38+.14*level;
      if(rig==='plant'){
        for(let i=0;i<5;i++){const a=i*Math.PI*2/5;ball(Math.cos(a)*.18,1.095,Math.sin(a)*.18-.16,.185,.10,.18,accent,6,3);}
        ball(0,1.165,-.16,.13,.11,.12,bone);
      }else if(['drake','wing','fin','crawler'].includes(rig)){
        for(const j of [-1,1]){
          const root=[j*.18,.73,-.20], tip=[j*(spread+.21),1.18+level*.13,-.45];
          fin(root,tip,[j*spread,.69,-.64],accent);
          link(root,tip,.048,bone,.014);
        }
      }else{
        for(const j of [-1,1])link([j*.22,.92,-.08],[j*spread,1.20+level*.12,-.15],.124,accent,.015);
      }
    }
    m.pose=previous;m.material=material;
  }
  return {person,creature};
})();
