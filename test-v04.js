const assert=require('node:assert/strict'),G=require('./engine.js'),D=require('./data.js');
let checks=0;const ok=(v,m)=>{assert.ok(v,m);checks++},eq=(a,b,m)=>{assert.deepEqual(a,b,m);checks++},save=s=>JSON.parse(JSON.stringify(s));
function game(o={}){return G.newGame({scope:'all',faction:'rep',economy:'hybrid',...o})}
function lock(s,id=null){if(s.pending.bonusState.status==='select')ok(G.commitBattle(s,id),'lock');}
function makeOp(s,type,side=s.player,at=s.hq[side]){
 const op=G.OPS[type],map=D.maps.find(m=>m.location===at&&m.modes.includes(op.mode));
 assert(map,'fixture has a compatible map');s.operations[side]={id:'test-'+side+'-'+s.round,side,type,at,mode:op.mode,map:map.name,issued:s.round,expires:s.round+3};s.fleets.find(f=>f.side===side).at=at;s.turn=side;s.moved=false;
 return s.fleets.find(f=>f.side===side).id;
}
function finishOp(s,type,success=true,side=s.player,at=s.hq[side],bonus=null){let id=makeOp(s,type,side,at);ok(G.launchOperation(s,side,id),'launch');eq(s.pending.kind,'operation');lock(s,bonus);ok(G.resolve(s,success),'resolve operation');}
// Every operation menu value is one of user-reported values.
for(const mode of ['on','son'])for(const diff of ['Rookie','Normal','Expert']){
 const b=G.operationSettings(mode,diff);for(const [k,v] of Object.entries(b))ok(D.settings[mode][k].includes(v),k+' allowed');
 eq(b['Eliminations Required'],{Rookie:25,Normal:50,Expert:75}[diff]);eq(b['Start Time'],{Rookie:'3:00',Normal:'2:00',Expert:'1:30'}[diff]);
}
// All 22 specialties and fallback switches.
let s=game();for(const id of Object.keys(s.ownership))if(s.ownership[id]!==-1)eq(G.specialtyInfo(s,id).status,'active',id);
s.ownership.tak=0;eq(G.specialtyInfo(s,'tak').status,'active');s.config.operations=false;eq(G.specialtyInfo(s,'tak').status,'fallback');
s.config.enabled=['sup'];for(const id of ['fel','bes','unk','dqa','tak']){if(id==='bes')continue;eq(G.specialtyInfo(s,id).status,'fallback',id);}
s.config.economy='turn';s.config.neutral='unopposed';eq(G.specialtyInfo(s,'ryl').status,'fallback');eq(G.specialtyInfo(s,'ds').status,'fallback');eq(G.specialtyInfo(s,'jak').status,'fallback');
let before=G.incomeValue(s,0);s.config.specialties=false;ok(before>G.incomeValue(s,0),'special bonus income removed');eq(G.specialtyInfo(s,'fel').status,'disabled');
// Combat specialty rewards stack and no salvage for last fleet.
s=game({enabled:['sup'],invasion:'classic'});s.ownership.ds=0;s.ownership.hot=0;s.ownership.cra=0;s.fleets[0].at='cra';s.fleets[1].at='aj';s.turn=1;s.moved=false;G.move(s,2,'cra'); // space interception, no space mode; defender wins
ok(s.pending);lock(s);G.resolve(s,false); // fleet victory cannot claim planetary defense
ok(!s.log.some(x=>/Echo Base defense reward/.test(x.msg)));
s=game({enabled:['sup'],invasion:'classic'});s.ownership.ds=0;s.ownership.hot=0;s.ownership.cra=0;s.fleets[0].at='aja';s.fleets[1].at='aj';s.turn=1;ok(G.move(s,2,'cra'),'planet invasion');eq(s.pending.kind,'ground');let cr=s.credits[0];lock(s);G.resolve(s,false);eq(s.credits[0]-cr,850,'500 + DS 100 + Hoth 100 + Crait 150');
s=game({scenario:'expansion',enabled:['sup']});s.ownership.ryl=0;s.fleets[0].at='sj';ok(G.move(s,1,'nab'));let money=s.credits[0];lock(s);G.resolve(s,true);eq(s.credits[0]-money,350,'neutral reward plus Ryloth');
s=game({enabled:['sup','space']});s.ownership.dqa=0;s.fleets[0].at='sj';ok(G.move(s,1,'geo'));let c=s.credits[0];lock(s);G.resolve(s,true);ok(s.credits[0]-c>=400,'space reward and DQar');ok(s.log.some(x=>x.msg.includes('Starfighter Command reward')));
s=game({enabled:['sup'],invasion:'classic'});s.ownership.jak=1;s.fleets[0].at='sj';s.fleets[1].at='geo';G.move(s,1,'geo');lock(s);G.resolve(s,true);ok(!s.log.some(x=>x.msg.includes('Salvage Operations reward')),'last fleet no salvage');
s=game({enabled:['sup','space'],invasion:'classic'});s.fleets.push({id:3,side:1,at:'nab'});s.nextId=4;s.fleets[0].at='sj';G.move(s,1,'geo');lock(s);G.resolve(s,true);ok(s.log.some(x=>x.msg.includes('Salvage Operations reward')),'salvage with surviving fleet');
// HQ loss, no relocation before loss, +200 income restored, fair on both sides.
s=game({invasion:'classic',enabled:['sup','space']});ok(!G.canRelocateHQ(s,0,'nab'));s.fleets[0].at='sj';G.move(s,1,'geo');lock(s);G.resolve(s,true);eq(s.hq[1],null);ok(s.log.some(x=>x.msg.includes('headquarters lost')));
s.turn=1;s.credits[1]=999;ok(!G.relocateHQ(s,1,'ryl'));s.credits[1]=1000;let income=G.incomeValue(s,1);let moved=s.moved;ok(G.relocateHQ(s,1,'ryl'));eq(s.credits[1],0);eq(s.hq[1],'ryl');eq(G.incomeValue(s,1),income+200);eq(s.moved,moved);ok(!G.relocateHQ(s,1,'nab'));
s=game({invasion:'classic',victory:'hq',enabled:['space']});s.fleets[0].at='sj';G.move(s,1,'geo');lock(s);G.resolve(s,true);eq(s.winner,0);ok(!G.canRelocateHQ(s,1,'ryl'));
s=game({invasion:'classic'});s.hq[0]=null;s.credits[0]=1200;s.moved=true;ok(G.relocateHQ(s,0,'kam'));eq(s.moved,true);eq(s.credits[0],200);
s=game();s.hq[1]=null;s.credits[1]=1500;G.endTurn(s);ok(s.hq[1]&&s.ownership[s.hq[1]]===1,'AI establishes replacement');
s=game();delete s.config.boarding;delete s.config.operations;delete s.operations;delete s.recon;delete s.opStats;delete s.opIssued;delete s.opSequence;s.hq[0]='geo';G.ensureSupply(s);eq(s.hq[0],null);eq(s.config.boarding,false);eq(s.config.operations,true);eq(s.operations,[null,null]);
// Actual schedule: no opportunities off the five-round cadence, one per side, three-round expiry.
s=game({scope:'cw',enabled:['on','son']});for(let r of [1,2,3,4]){s.round=r;ok(!G.scheduleOperation(s,0));}
s.round=5;ok(G.scheduleOperation(s,0));ok(G.scheduleOperation(s,1));eq(s.operations[0].expires,8);eq(s.operations[1].expires,8);ok(!G.scheduleOperation(s,0),'not twice in round');const initial=save(s.operations);
s=save(s);G.ensureSupply(s);eq(s.operations,initial);s.round=7;ok(!G.scheduleOperation(s,0));eq(s.operations[0].expires,8);
s.round=8;G.scheduleOperation(s,0);eq(s.operations,[null,null]);s.round=9;ok(!G.scheduleOperation(s,1));s.round=10;ok(G.scheduleOperation(s,0));
s=game({operations:false});s.round=5;ok(!G.scheduleOperation(s,0));ok(!G.bonusCatalog(s).find(x=>x.id==='tactical').available);
s=game({enabled:['sup']});s.round=5;ok(!G.scheduleOperation(s,0));s=game({enabled:['on'],difficulty:'Rookie'});ok(!G.bonusCatalog(s).find(x=>x.id==='tactical').available,'Rookie already max time');s.config.difficulty='Normal';ok(G.bonusCatalog(s).find(x=>x.id==='tactical').available);
// Operation action consumes movement, failed attempt has no reward/loss, locked bonus saved.
s=game({specialties:false});let id=makeOp(s,'raid');s.fleets[0].at='ej';ok(!G.canOperation(s,0,id));s.fleets[0].at='kam';s.moved=true;ok(!G.launchOperation(s,0,id));s.moved=false;ok(G.launchOperation(s,0,id));eq(s.operations[0],null);eq(s.moved,true);ok(!G.move(s,id,'ej'));ok(!G.launchOperation(s,0,id));let money0=s.credits[0],fleet0=save(s.fleets);s=save(s);lock(s);ok(G.resolve(s,false));eq(s.credits[0],money0);eq(s.fleets,fleet0);eq(s.opStats.failure[0],1);ok(!G.resolve(s,true));
s=game({specialties:false});s.inventory[0]=['tactical'];makeOp(s,'raid');G.launchOperation(s,0,1);ok(G.battleBonusOptions(s).some(x=>x.id==='tactical'));lock(s,'tactical');eq(s.pending.brief.settings['Elimination Bonus'],5);eq(s.inventory[0],[]);s=save(s);ok(!G.commitBattle(s,'tactical'));let cash=s.credits[0];G.resolve(s,true);eq(s.credits[0]-cash,400);eq(s.opStats.success[0],1);eq(s.ownership.kam,0);
// Takodana multiplier and capped convoy theft; every operation reward.
s=game();s.ownership.tak=0;let cash0=s.credits[0];finishOp(s,'raid');eq(s.credits[0]-cash0,500);
s=game();s.ownership.tak=0;s.credits[1]=120;let cb=s.credits[0];finishOp(s,'convoy');eq(s.credits[0]-cb,150);eq(s.credits[1],0);
for(const type of ['sabotage','starSabotage','elite','ace']){s=game({specialties:false});finishOp(s,type);eq(s.inventory[0].length,1);if(type.toLowerCase().includes('sabotage'))eq(s.inventory[0][0],'sabotage');}
s=game({specialties:false});s.inventory[0]=['energy','energy','energy'];let balance=s.credits[0];finishOp(s,'sabotage');eq(s.inventory[0].length,3);eq(s.credits[0]-balance,300);
s=game({specialties:false});s.inventory[1]=['energy','armor'];eq(G.enemyInventory(s),null);eq(G.enemyPlan(s),null);finishOp(s,'intel');ok(G.enemyPlan(s));s.round+=2;eq(G.enemyPlan(s),null);finishOp(s,'recon');eq(G.enemyInventory(s),['energy','armor']);s.round+=2;eq(G.enemyInventory(s),null);
s=game();s.ownership.yav=0;s.ownership.sca=0;s.inventory[1]=['supplies'];eq(G.enemyInventory(s),['supplies']);ok(G.enemyPlan(s));s.ownership.yav=1;s.ownership.sca=1;eq(G.enemyInventory(s),null);eq(G.enemyPlan(s),null);
// AI operation resolves without user involvement. Set enemy at Geonosis ground objective.
s=game({scope:'cw',enabled:['on','son'],specialties:false});s.round=5;s.credits[1]=1000;G.endTurn(s);ok(s.opStats.success[1]+s.opStats.failure[1]===1,'AI simulated operation');eq(s.opStats.simulated[1],1);ok(!s.pending||s.pending.kind!=='operation');
// Boarding in both directions, all invasion variants. Original space battle reward paid only once.
for(const invasion of ['classic','staged','separate'])for(const boardWins of [true,false]){
 s=game({scope:'cw',boarding:true,invasion,enabled:['sup','attack','defend','space'],specialties:false});s.fleets[0].at='sj';
 ok(G.move(s,1,'geo'));lock(s);let old=s.credits[0];ok(G.resolve(s,true));eq(s.pending.kind,'boarding');eq(s.pending.brief.mode,'attack');eq(s.pending.brief.map,'Separatist Dreadnought');eq(s.credits[0]-old,300);eq(s.fleets.filter(f=>f.at==='geo').length,2,'fate pending');eq(s.ownership.geo,1);
 s=save(s);const retreat=s.pending.retreatAt;lock(s);let money=s.credits[0];ok(G.resolve(s,boardWins));eq(s.credits[0]-money,boardWins?300:100,'boarding reward only');if(boardWins)ok(!s.fleets.some(f=>f.id===2),'boarding success destroys loser');else eq(s.fleets.find(f=>f.id===2).at,retreat,'boarding defense retreat');
 if(invasion==='classic'){eq(s.ownership.geo,0);eq(s.hq[1],null);eq(s.pending,null);}
 if(invasion==='staged'){eq(s.pending.kind,'ground');lock(s);G.resolve(s,true);eq(s.ownership.geo,0);}
 if(invasion==='separate'){eq(s.pending,null);ok(s.sieges.some(z=>z.fleet===1));eq(s.ownership.geo,1);}
}
s=game({scope:'cw',boarding:true,enabled:['sup','space','attack','defend']});s.fleets[0].at='sj';G.move(s,1,'geo');lock(s);G.resolve(s,false);eq(s.pending.kind,'boarding');eq(s.pending.brief.mode,'defend');eq(s.pending.brief.map,'Republic Attack Cruiser');eq(s.pending.retreatAt,'sj');lock(s);G.resolve(s,false);eq(s.fleets.find(f=>f.id===1).at,'sj');eq(s.ownership.geo,1);eq(s.pending,null);
s=game({scope:'cw',boarding:true,enabled:['sup','space','attack','defend']});s.fleets[0].at='sj';G.move(s,1,'geo');lock(s);G.resolve(s,true);let pre=s.credits[0];ok(G.skipBoarding(s));eq(s.credits[0],pre);ok(!s.fleets.some(f=>f.id===2));eq(s.pending.kind,'ground');ok(!G.skipBoarding(s));
s=game({scope:'cw',boarding:true,enabled:['space','sup']});s.fleets[0].at='sj';G.move(s,1,'geo');lock(s);G.resolve(s,true);eq(s.pending.kind,'ground','disabled boarding mode skipped');
s=game({scope:'gcw',faction:'emp',boarding:true,enabled:['space','sup','attack','defend']});s.fleets.find(f=>f.side===1).at='nj';s.fleets.find(f=>f.side===0).at='yav';G.move(s,2,'yav');lock(s);G.resolve(s,true);eq(s.pending.kind,'ground','no GCW capital interiors');
s=game({scope:'cw',boarding:true,enabled:['space','sup','attack','defend']});s.fleets[0].at='sj';s.fleets.push({id:3,side:0,at:'ryl'});s.nextId=4;G.move(s,1,'geo');s.fleets.push({id:4,side:0,at:'sj'});s.nextId=5;lock(s);G.resolve(s,true);eq(s.pending.kind,'ground','no free legal retreat skips boarding');
// Every simulated campaign preserves supply caps, legal locations, distinct command fleets, and HQ validity.
for(const scope of ['cw','gcw','ar','all'])for(const boarding of [false,true])for(const invasion of ['classic','staged','separate']){
 const faction=scope==='gcw'?'emp':scope==='ar'?'fo':'rep';s=game({scope,faction,boarding,invasion,victory:'turn',turnLimit:25,scenario:'expansion'});
 for(let step=0;step<180&&s.winner===null;step++){
  if(s.pending){lock(s,G.battleBonusOptions(s)[0]?.id||null);ok(G.simulate(s),'simulate pending');}
  else{
   let f=s.fleets.find(f=>f.side===s.player),op=s.operations[s.player],local=s.fleets.find(f=>f.side===s.player&&f.at===op?.at);
   if(s.turn===s.player&&!s.moved&&local&&G.canOperation(s,s.player,local.id))G.launchOperation(s,s.player,local.id);
   else if(s.turn===s.player&&!s.moved&&f){let dest=G.adjacent(s,f.at).find(id=>!s.fleets.some(z=>z.side===s.player&&z.at===id)&&s.ownership[id]!==s.player);if(dest)G.move(s,f.id,dest);}
   if(!s.pending)G.endTurn(s);
  }
  ok(s.credits.every(n=>n>=0&&Number.isFinite(n)),'valid treasury');ok(s.inventory.every(a=>a.length<=3),'inventory limit');ok(s.fleets.every(f=>s.ids.includes(f.at)),'valid fleet positions');
  if(!s.pending)eq(new Set(s.fleets.map(f=>f.at)).size,s.fleets.length,'no stacked fleets after final resolution');
  for(let side of [0,1])ok(!s.hq[side]||s.ownership[s.hq[side]]===side,'valid HQ ownership');
  if(s.pending?.brief)for(const [k,val] of Object.entries(s.pending.brief.settings))ok(D.settings[s.pending.brief.mode][k].includes(val),'legal console setting');
  s=save(s);G.ensureSupply(s);
 }
}
console.log('PASS: '+checks+' V0.4 assertions (specialties, HQ, operations, boarding and campaign simulations)');
