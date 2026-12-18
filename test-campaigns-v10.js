// Internal AI-versus-AI stress test; no playable multiplayer.
const assert=require('node:assert/strict'),G=require('./engine'),D=require('./data'),clone=s=>JSON.parse(JSON.stringify(s));
let results={campaigns:0,engagements:0,rounds:0,finished:0,unfinished:0,byRule:{},byDifficulty:{},unavailableBriefs:0,zeroPlayer:0,zeroEnemy:0,simulatedOps:0,boarding:0},checks=0;
const ok=(v,msg)=>{assert.ok(v,msg);checks++},eq=(a,b,msg)=>{assert.deepEqual(a,b,msg);checks++};
function invariant(s){
 ok(s.credits.every(x=>Number.isFinite(x)&&x>=0),'valid money');ok(s.inventory.every(a=>a.length<=3),'inventory capacity');ok(new Set(s.fleets.map(f=>f.id)).size===s.fleets.length,'unique fleet id');ok(s.fleets.every(f=>s.ids.includes(f.at)),'valid fleet positions');ok(s.hq.every((h,i)=>!h||s.ownership[h]===i||s.winner!==null),'legal HQ');
 if(!s.pending)ok(new Set(s.fleets.map(f=>f.at)).size===s.fleets.length,'no overlapping fleets after engagement');
 if(s.pending?.brief){let b=s.pending.brief;ok(Object.entries(b.settings).every(([k,v])=>Object.hasOwn(D.settings[b.mode],k)&&D.settings[b.mode][k].includes(v)),'supported console settings')}
}
function resolve(s){let stages=0;while(s.pending){ok(++stages<=4,'battle chain terminates');invariant(s);s=G.validateSave(s);
 const b=s.pending;if(!b.brief)results.unavailableBriefs++;if(b.kind==='boarding')results.boarding++;if(b.kind==='operation')results.simulatedOps++;
 if(b.bonusState.status==='select'){let choices=G.battleBonusOptions(s);ok(G.commitBattle(s,choices[0]?.id||null));let locked=clone(s);ok(!G.commitBattle(s,choices[0]?.id||null));eq(s,locked,'no repeated commitment');}
 let twin=G.validateSave(s);ok(G.simulate(s));ok(G.simulate(twin));eq(s,twin,'saved RNG and result after reload');
 }
 invariant(s);return s;
}
let levels=['Rookie','Normal','Veteran','Expert'],people=['balanced','aggressive','defensive','expansionist','tactician','random'],rules=['turn','majority','hq','total'],scenarios=['classic','random','expansion','odds'],economies=['hybrid','turn','classic'],invasions=['classic','staged','separate'],neutrals=['local','fortified','unopposed'];
const groups=[['cw',['rep','cis']],['gcw',['reb','emp']],['ar',['res','fo']],['all',['rep','fo']]];
for(const [scope,factions] of groups)for(const strategic of levels)for(let i=0;i<12;i++){
 const victory=rules[i%4],cap=victory==='turn'?20:55,personality=people[i%6],enabled=i===11?['on','son']:i===10?['team']:Object.keys(D.modes);
 let s=G.newGame({scope,faction:factions[i%2],seed:12345+i*37,strategic,personality,scenario:scenarios[(i+(i>=4?1:0))%4],victory,turnLimit:20,boarding:i%2===0,operations:i%5!==0,specialties:i%7!==0,enabled,difficulty:['Rookie','Normal','Expert'][i%3],economy:economies[i%3],invasion:invasions[(i+1)%3],neutral:neutrals[(i+2)%3]});
 let commands=0;while(s.winner===null&&s.round<=cap){
  ok(++commands<cap*3,'round progression');if(s.turn===s.player){G.aiCommand(s,s.player);s=resolve(s)}if(s.winner!==null)break;
  ok(G.endTurn(s));s=resolve(s);if(s.turn!==s.player&&s.winner===null)ok(G.endTurn(s));invariant(s);s=G.validateSave(s);
 }
 if(victory==='turn')ok(s.winner!==null,'finite turn victory terminates');
 results.campaigns++;results.engagements+=s.analytics.battles.length;results.rounds+=Math.min(s.round,cap);const ended=s.winner!==null;results[ended?'finished':'unfinished']++;results.byRule[victory]??={ended:0,capReached:0};results.byRule[victory][ended?'ended':'capReached']++;
 results.byDifficulty[strategic]??={friendly:0,enemy:0,draw:0,incomplete:0};results.byDifficulty[strategic][!ended?'incomplete':s.winner==='draw'?'draw':s.winner===s.player?'friendly':'enemy']++;
 if(!Object.values(s.ownership).includes(s.player)&&!s.fleets.some(f=>f.side===s.player))results.zeroPlayer++;
 if(!Object.values(s.ownership).includes(1-s.player)&&!s.fleets.some(f=>f.side!==s.player))results.zeroEnemy++;
}
const b=G.newGame({scope:'cw',faction:'rep'});b.fleets[0].at='sj';G.move(b,1,'geo');G.commitBattle(b,null);let broken=clone(b);broken.pending.bonusState.changes=[null];assert.throws(()=>G.validateSave(broken));broken=clone(b);broken.pending.brief.settings['Starfighters Available']=123;assert.throws(()=>G.validateSave(broken));
console.log('PASS:',checks,'campaign assertions');console.log(JSON.stringify(results,null,2));
