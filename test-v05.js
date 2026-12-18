const assert=require('node:assert/strict'),G=require('./engine.js'),D=require('./data.js');
const clone=x=>JSON.parse(JSON.stringify(x));let checks=0;
const ok=(x,m)=>{assert.ok(x,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++};
let s=G.newGame({scope:'cw',faction:'rep',seed:42,personality:'random'});
eq(s.schemaVersion,2);eq(s.analytics.partial,false);eq(s.analytics.sides[0].earned,s.credits[0]-1000);eq(s.aiPersonality,G.newGame({scope:'cw',faction:'rep',seed:42,personality:'random'}).aiPersonality);eq(G.validateSave(s).aiPersonality,s.aiPersonality);
const older=clone(s);delete older.analytics;delete older.rng;delete older.schemaVersion;delete older.aiPersonality;older.round=8;older.stats.wins=3;
const migration=G.validateSave(older);eq(migration.analytics.fromRound,8);eq(migration.analytics.partial,true);eq(migration.stats.wins,3);eq(migration.credits,older.credits);eq(migration.fleets,older.fleets);
s=G.newGame({scope:'cw',faction:'rep',seed:22,enabled:['sup','team','space'],economy:'hybrid'});const init=s.credits[0];
ok(G.buyBonus(s,0,'garrison'));let cost=init-s.credits[0];eq(s.analytics.sides[0].spent,cost);eq(s.analytics.sides[0].purchased,1);
ok(G.build(s,0,'fel'));eq(s.analytics.sides[0].constructed,1);
s.fleets[0].at='sj';ok(G.move(s,1,'geo'));ok(G.battleBonusOptions(s).some(x=>x.id==='garrison'));ok(G.commitBattle(s,'garrison'));
eq(s.analytics.sides[0].used,1);eq(s.analytics.sides[0].bonusTypes.garrison,1);
s=G.validateSave(s);ok(!G.commitBattle(s,'garrison'));eq(s.analytics.sides[0].used,1);ok(G.resolve(s,true));eq(s.analytics.battles.length,1);eq(s.analytics.sides[1].lost,1);eq(s.analytics.sides[0].destroyed,1);ok(s.pending);s=G.validateSave(s);ok(G.commitBattle(s));ok(G.resolve(s,true));eq(s.analytics.battles.length,2);eq(s.analytics.sides[0].captured,1);eq(s.analytics.battles[0].bonuses[0],'garrison');
for(const change of [x=>x.version=99,x=>x.schemaVersion=3,x=>x.credits[0]=-1,x=>x.ids.push('nope'),x=>x.edges.push(['kam','geo']),x=>x.fleets[0].at='bad',x=>x.inventory[0]=['invalid'],x=>x.analytics.sides[0].earned='oops',x=>x.config.faction='__proto__',x=>x.ownership.kam=99,x=>x.pin027={v:1,salt:'01',hash:'01'},x=>x.phase='battle']){let bad=clone(s);change(bad);assert.throws(()=>G.validateSave(bad));checks++}
s=G.newGame({scope:'cw',faction:'rep',seed:7,operations:true});s.round=5;ok(G.scheduleOperation(s,0));if(s.operations[0].at!==s.fleets[0].at)s.fleets[0].at=s.operations[0].at;ok(G.launchOperation(s,0,1));ok(G.commitBattle(s));s=G.validateSave(s);ok(G.resolve(s,false));eq(s.analytics.battles[0].kind,'operation');eq(s.analytics.battles[0].winner,-1);eq(s.analytics.sides[0].lost,0);
// Difficulties/personality produce distinct decisions on at least some identical legal boards.
let levels=new Map(),personalities=new Map();for(let seed=1;seed<=30;seed++){
 const base=G.newGame({scope:'all',faction:'rep',seed,scenario:'random'});base.fleets[1].at=base.ids[seed%base.ids.length];base.fleets[0].at=base.ids[(seed*7+3)%base.ids.length];base.round=seed;
 for(const level of ['Rookie','Normal','Veteran','Expert']){let x=clone(base);x.config.strategic=level;let a=G.plannedAction(x,1);ok(a&&G.adjacent(x,a.f.at).includes(a.at));levels.set(level,(levels.get(level)||'')+a.at+',')}
 for(const personality of ['balanced','aggressive','defensive','expansionist','tactician']){let x=clone(base);x.aiPersonality=personality;x.config.strategic='Veteran';let a=G.plannedAction(x,1);personalities.set(personality,(personalities.get(personality)||'')+a.at+',')}
}
ok(new Set(levels.values()).size>=3,'difficulty choices differ');ok(new Set(personalities.values()).size>=3,'personality choices differ');
// AI vs AI, internal only. Both command through the same legality/budget functions.
function resolveAll(s){let guard=0;while(s.pending&&guard++<4){if(s.pending.bonusState.status==='select'){let options=G.battleBonusOptions(s);ok(G.commitBattle(s,options[0]?.id||null),'commit')}const before=G.validateSave(s);ok(G.simulate(s));const again=clone(before);ok(G.simulate(again));eq(again,s,'saved RNG reproduces battle outcome');}ok(!s.pending,'all stages resolved')}
function campaign(scope,faction,level,personality,seed){
 let s=G.newGame({scope,faction,seed,strategic:level,personality,scenario:['classic','random','expansion'][seed%3],victory:'turn',turnLimit:20,boarding:seed%2===0});let rounds=0;
 while(s.winner===null&&rounds++<23){
  if(s.turn===s.player){G.aiCommand(s,s.player);resolveAll(s)}
  if(s.winner!==null)break;
  ok(G.endTurn(s),'end turn');resolveAll(s);
  if(s.turn!==s.player&&s.winner===null)ok(G.endTurn(s),'finish enemy turn');
  ok(s.credits.every(c=>c>=0&&Number.isFinite(c)));ok(s.inventory.every(a=>a.length<=3));ok(s.fleets.every(f=>s.ids.includes(f.at)));ok(new Set(s.fleets.map(f=>f.at)).size===s.fleets.length,'no co-located fleets after resolution');ok(s.hq.every((h,i)=>!h||s.ownership[h]===i));s=G.validateSave(s);
 }
 ok(s.winner!==null,'turn limit terminates');ok(s.analytics.rounds.length>0);ok(s.analytics.battles.length>0||s.log.some(x=>x.msg.includes('captured')));return s;
}
let count=0,winners={friendly:0,enemy:0,draw:0},battleCount=0;let levels2=['Rookie','Normal','Veteran','Expert'],people=['balanced','aggressive','defensive','expansionist','tactician','random'];
for(const [scope,factions] of [['cw',['rep','cis']],['gcw',['reb','emp']],['ar',['res','fo']],['all',['rep','fo']]])for(const level of levels2)for(let i=0;i<6;i++){
 const s=campaign(scope,factions[i%2],level,people[i],100+i);count++;battleCount+=s.analytics.battles.length;winners[s.winner==='draw'?'draw':s.winner===s.player?'friendly':'enemy']++;
}
console.log('PASS:',checks,'V0.5 assertions;',count,'seeded campaigns;',battleCount,'resolved engagements; outcomes',winners);
