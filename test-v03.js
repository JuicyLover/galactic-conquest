const assert=require('node:assert/strict'),D=require('./data.js'),G=require('./engine.js'),S=require('./supply.js');
let checks=0;
function equal(a,b,msg){assert.deepEqual(a,b,msg);checks++}
function ok(v,msg){assert.ok(v,msg);checks++}
function save(s){return JSON.parse(JSON.stringify(s))}
const ids=Object.keys(D.bonuses),diffs=['Rookie','Normal','Expert'];
// Exhaustive combinations: each final setting must be legal, and base settings remain unchanged.
for(const mode of Object.keys(D.modes))for(const diff of diffs)for(const p of [null,...ids])for(const e of [null,...ids]){
 const base=G.baseline(mode,diff), before=save(base), r=S.apply(mode,base,p,e);
 equal(base,before,'baseline never mutated');equal(Object.keys(r.settings).sort(),Object.keys(D.settings[mode]).sort(),'no undocumented keys');
 for(const [k,v] of Object.entries(r.settings))ok(D.settings[mode][k].includes(v),mode+' '+k+' '+v);
}
// Specific design effects, boundaries and counteractions.
for(const [mode,p,e,key,value] of [
 ['team','energy',null,'Ability Recharge','Fast'],['space',null,'energy','Ability Recharge','Slow'],['team','energy','energy','Ability Recharge','Default'],
 ['sup','garrison',null,'Friendly AI Count',14],['space','garrison','sabotage','Player Team Size',8],['space',null,'garrison','Enemy Team Size',10],
 ['sup','supplies','supplies','Battle Points','Default'],['attack','supplies',null,'Battle Points','Fast'],['team','recon','recon','Minimap','Radar'],['on','recon',null,'Minimap','Precise'],
 ['on','tactical',null,'Elimination Bonus',5],['son','tactical','tactical','Elimination Bonus',3],['sup','elite',null,'Friendly Reinforcement Count',8],['sup',null,'elite','Enemy Reinforcement Count',8],['defend','elite',null,'Friendly Reinforcement Count',8],
 ['sup','armor','sabotage','Friendly Vehicle Count',1],['sup','sabotage','armor','Enemy Vehicle Count',1],['team','shield','blasters','Player Health','Default'],['team','blasters','shield','AI Health','Default'],['team','shield',null,'Player Health','Double'],['on','blasters',null,'Enemy Health','Weak'],
 ['sup','sabotage',null,'Enemy Vehicle Count',0],['attack','sabotage',null,'Enemy Vehicles','Off'],['team','sabotage',null,'Enemy Team Size',4],['on','sabotage',null,'Onslaught Intensity','Medium'],['space',null,'sabotage','Player Team Size',4],
 ['sup','jammer','jammer','AI Difficulty','Normal'],['son','jammer',null,'Enemy Difficulty','Rookie'],['sup','leader',null,'Friendly Hero Count',1],['sup',null,'leader','Enemy Hero Count',1],['space','leader',null,'Play As','Free For All']
])equal(S.apply(mode,G.baseline(mode),p,e).settings[key],value,mode+' '+p+'/'+e+' '+key);
ok(!S.applicable('jammer','sup',G.baseline('sup','Rookie'),'p'),'difficulty lower bound');
ok(!S.applicable('jammer','sup',G.baseline('sup','Expert'),'e'),'difficulty upper bound');
ok(!S.applicable('leader','team',G.baseline('team'),'e'),'no independent enemy hero arcade option');
ok(!S.applicable('elite','attack',G.baseline('attack'),'e'),'no enemy reinforcement mission option');
ok(!S.applicable('tactical','sup',G.baseline('sup'),'p'),'no unavailable modifiers');
for(const key of Object.keys(D.factions)){
 let s=G.newGame({scope:'all',faction:key,specialties:false,economy:'classic'});
 equal(s.inventory,[[],[]],'empty inventory on new campaign');equal(G.bonusCatalog(s).length,12,'catalog count');
 ok(G.bonusCatalog(s).find(b=>b.id==='tactical').available,'V0.4 operations bonus unlocked');
 equal(S.price(s,s.player,'shield').cost,600,'base pricing');
 ok(!G.buyBonus(s,1-s.player,'garrison'),'enemy cannot buy on player turn');
 ok(G.buyBonus(s,s.player,'garrison'),'purchase');equal(s.credits[s.player],800,'charge once');
 ok(G.buyBonus(s,s.player,'garrison'),'duplicates allowed');ok(G.buyBonus(s,s.player,'energy'),'third bonus');
 equal(s.inventory[s.player],['garrison','garrison','energy'],'inventory exact');
 ok(!G.buyBonus(s,s.player,'energy'),'cap at three');equal(s.credits[s.player],400,'failed purchase free');
 equal(save(s).inventory,s.inventory,'inventory persisted');
}
let s=G.newGame({scope:'all',faction:'rep',economy:'classic'});
equal(S.price(s,0,'shield').cost,420,'discount cap 30% with Felucia and Tatooine');
equal(S.price(s,0,'garrison').cost,140,'Kamino and Tatooine cap');
equal(S.price(s,1,'sabotage').cost,450,'Endor discount');
s.ownership.tat=1;equal(S.price(s,1,'sabotage').cost,420,'AI receives same capped discount');equal(S.price(s,0,'shield').cost,450,'loss of Black Market removes discount');
s=G.newGame({scope:'cw',faction:'rep',enabled:['sup'],economy:'classic'});
ok(!G.buyBonus(s,0,'energy'),'mode incompatible purchase blocked');s.credits[0]=1;ok(!G.buyBonus(s,0,'supplies'),'insufficient funds blocked');
s=G.newGame({scope:'cw',faction:'rep',enabled:['on','son'],operations:false});
ok(!G.bonusCatalog(s).some(x=>x.available),'only deferred modes are not a supply shop');
// Staged battle: pending snapshot and hidden selection before any expenditure.
s=G.newGame({scope:'cw',faction:'rep',enabled:['sup','space'],invasion:'staged',economy:'classic',specialties:false});
ok(G.buyBonus(s,0,'energy'),'purchased space bonus');ok(G.buyBonus(s,0,'energy'),'duplicate space bonus');ok(G.buyBonus(s,0,'armor'),'purchased ground bonus');
s.inventory[1]=['energy','sabotage'];s.fleets[0].at='sj';
ok(G.move(s,1,'geo'),'orbit encounter');equal(s.pending.brief.mode,'space','space chosen');equal(s.pending.bonusState.status,'select','uncommitted');
equal(s.inventory[0],['energy','energy','armor']);equal(s.inventory[1],['energy','sabotage']);ok(!G.resolve(s,true),'cannot resolve before lock');ok(!G.simulate(s),'cannot simulate before lock');
equal(G.battleBonusOptions(s).map(x=>x.id),['energy'],'only compatible inventory');equal(G.battleBonusOptions(s)[0].count,2,'duplicates shown together');
ok(!G.commitBattle(s,'armor'),'incompatible selection rejected');ok(!G.buyBonus(s,0,'energy'),'no purchase during battle');
let original=save(s);s=save(s);equal(s.pending.bonusState,original.pending.bonusState,'planned selection persists');
const selected=s.pending.bonusState.enemyPlanned;equal(selected,'sabotage','enemy predetermined independent of player selection');
ok(G.commitBattle(s,'energy'),'commit');equal(s.pending.bonusState.player,'energy');equal(s.pending.bonusState.enemy,selected);
equal(s.pending.brief.settings['Ability Recharge'],'Fast');equal(s.pending.brief.settings['Player Team Size'],4);
equal(s.inventory[0],['energy','armor'],'only one duplicate consumed');equal(s.inventory[1],['energy'],'AI consumes exactly one');
s=save(s);ok(!G.commitBattle(s,'energy'),'cannot recommit after reload');equal(s.inventory[0],['energy','armor']);
ok(G.resolve(s,true),'orbit victory');equal(s.pending.kind,'ground');equal(s.pending.bonusState.status,'select','new stage has independent decision');
equal(G.battleBonusOptions(s).map(x=>x.id),['armor'],'second stage eligible only armor');ok(G.commitBattle(s,'armor'),'second stage commit');equal(s.inventory[0],['energy']);equal(s.pending.brief.settings['Friendly Vehicle Count'],2);ok(G.resolve(s,true),'ground win');equal(s.ownership.geo,0);ok(!s.pending,'battle over');
ok(s.log.some(x=>x.msg==='You activated Energy Boost.'),'player action log');ok(s.log.some(x=>x.msg==='Enemy activated Sabotage.'),'enemy action log');
// Countered bonuses, no bonus option, legacy pending battle and null briefing.
s=G.newGame({scope:'cw',faction:'rep',enabled:['space'],specialties:false});s.inventory=[['energy'],['energy']];s.fleets[0].at='sj';G.move(s,1,'geo');
ok(G.commitBattle(s,'energy'),'counter commit');equal(s.pending.brief.settings['Ability Recharge'],'Default');equal(s.pending.bonusState.countered,['Ability Recharge']);equal(s.inventory,[[],[]]);equal(G.simulatedChance(s),.5);
s=G.newGame({scope:'cw',faction:'rep',enabled:['space'],specialties:false});s.inventory=[['energy'],[]];s.fleets[0].at='sj';G.move(s,1,'geo');ok(G.commitBattle(s,null),'no bonus');equal(s.inventory[0],['energy']);equal(G.simulatedChance(s),.5);
s=G.newGame({scope:'cw',faction:'rep',enabled:['space']});s.fleets[0].at='sj';G.move(s,1,'geo');delete s.pending.bonusState;delete s.inventory;let old=save(s.pending.brief);G.ensureSupply(s);equal(s.pending.brief,old,'legacy settings preserved');equal(s.inventory,[[],[]]);ok(s.pending.bonusState.legacy,'legacy flag');ok(G.resolve(s,true),'legacy battle resolves');
s=G.newGame({scope:'cw',faction:'rep',enabled:['on']});s.inventory=[['tactical'],['tactical']];s.fleets[0].at='sj';G.move(s,1,'geo');equal(s.pending.brief,null);equal(s.pending.bonusState.status,'committed');equal(s.inventory,[['tactical'],['tactical']]);ok(G.simulate(s),'no compatible mode can simulate');
// AI has a real budget and same constraints, and purchases are hidden until commitment.
s=G.newGame({scope:'cw',faction:'rep',enabled:['space','team','sup'],economy:'classic',specialties:false});s.credits[1]=850;G.endTurn(s);
ok(s.inventory[1].length<=3,'enemy cap');ok(s.credits[1]>=0,'enemy credits nonnegative');ok(s.log.some(x=>x.msg==='Enemy purchased a military bonus.'),'enemy purchase reported');ok(!s.log.some(x=>/^Enemy purchased (?:Energy|Garrison|Leader)/.test(x.msg)),'no premature enemy identity');
for(const scope of ['cw','gcw','ar','all'])for(const pref of ['hybrid','classic','tactical']){
 let faction=scope==='cw'?'rep':scope==='gcw'?'emp':scope==='ar'?'fo':'cis';
 let x=G.newGame({scope,faction,preference:pref,scenario:'expansion',victory:'turn',turnLimit:20});
 for(let i=0;i<100&&x.winner===null;i++){
  if(x.pending){
   if(x.pending.bonusState.status==='select'){const opts=G.battleBonusOptions(x);ok(G.commitBattle(x,opts[0]?.id||null),'lock simulated campaign battle')}
   if(x.pending.brief){ok(x.config.enabled.includes(x.pending.brief.mode),'enabled mode only');for(const [k,v] of Object.entries(x.pending.brief.settings))ok(D.settings[x.pending.brief.mode][k].includes(v),'generated setting legal')}
   ok(G.simulate(x),'resolved');
  }else{
   if(x.turn===x.player&&!x.moved){
    let choice=G.bonusCatalog(x).find(b=>G.canBuyBonus(x,x.player,b.id));if(choice)G.buyBonus(x,x.player,choice.id);
    let f=x.fleets.find(f=>f.side===x.player);let d=f&&G.adjacent(x,f.at).find(id=>!x.fleets.some(z=>z.side===x.player&&z.at===id)&&x.ownership[id]!==x.player);if(d)G.move(x,f.id,d);
   }
   if(!x.pending)G.endTurn(x);
  }
  ok(x.credits.every(n=>Number.isFinite(n)&&n>=0),'treasury valid');ok(x.inventory.every(a=>a.length<=3&&a.every(id=>ids.includes(id))),'supply invariant');x=save(x);G.ensureSupply(x);
 }
}
console.log('PASS: '+checks+' V0.3 assertions across bonus pairs, purchases, staged battles, legacy saves and simulated campaigns');
