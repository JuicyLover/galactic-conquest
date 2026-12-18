const GC = (()=>{
const D=typeof GC_DATA!=='undefined'?GC_DATA:require('./data.js');
const S=typeof GC_SUPPLY!=='undefined'?GC_SUPPLY:require('./supply.js');
const clone=o=>JSON.parse(JSON.stringify(o));
const PERSONALITIES=['balanced','aggressive','defensive','expansionist','tactician'];
function seedFor(s){let h=2166136261;for(const c of String(s.name||'')+':'+s.round+':'+s.player)h=Math.imul(h^c.charCodeAt(0),16777619);return (h>>>0)||1}
function nextRandom(s){let x=s.rng>>>0||1;x^=x<<13;x^=x>>>17;x^=x<<5;s.rng=x>>>0;return s.rng/4294967296}
function ensureAnalytics(s){
 if(!Number.isInteger(s.rng)||s.rng<=0||s.rng>4294967295)s.rng=seedFor(s);
 if(!PERSONALITIES.includes(s.aiPersonality))s.aiPersonality=PERSONALITIES.includes(s.config.personality)?s.config.personality:PERSONALITIES[s.rng%PERSONALITIES.length];
 if(!s.analytics){const blank=()=>({earned:0,spent:0,constructed:0,replacements:0,lost:0,destroyed:0,captured:0,purchased:0,used:0,bonusTypes:{},hqRebuilt:0});
  s.analytics={fromRound:s.round,partial:true,sides:[blank(),blank()],battles:[],rounds:[]};
 }
 s.schemaVersion=2;return s.analytics;
}
function metric(s,side,key,n=1){if(side===0||side===1){const x=ensureAnalytics(s).sides[side];x[key]+=n}}
function recordRound(s){const a=ensureAnalytics(s),row={round:s.round,territory:[0,1].map(side=>Object.values(s.ownership).filter(x=>x===side).length),credits:[...s.credits],fleets:[0,1].map(side=>s.fleets.filter(f=>f.side===side).length)};
 if(a.rounds.at(-1)?.round===s.round)a.rounds[a.rounds.length-1]=row;else a.rounds.push(row);
}
function recordBattle(s,b,attackerWins,sim){ensureAnalytics(s).battles.push({round:s.round,kind:b.kind,at:b.at,mode:b.brief?.mode||null,map:b.brief?.map||null,attacker:b.attacker,defender:b.defender,winner:attackerWins?b.attacker:b.defender,simulated:!!sim,bonuses:[0,1].map(side=>side===s.player?b.bonusState.player||null:b.bonusState.enemy||null),operation:b.operation?.type||null})}

function graph(scope){let nodes=Object.values(D.nodes).filter(n=>scope==='all'||n.era===scope);let edges=Object.entries(D.routes).filter(([k])=>scope==='all'||k===scope).flatMap(([,v])=>v);return {nodes,edges};}
function adjacent(s,id){return s.edges.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]);}
function faction(era,side){return Object.keys(D.factions).find(k=>D.factions[k][1]===era&&D.factions[k][2]===side);}
function newGame(o={}){let scope=o.scope||'cw',era=scope==='all'?(D.factions[o.faction]?.[1]||'cw'):scope,player=D.factions[o.faction]?.[2]??0, g=graph(scope);let config={scope,faction:faction(era,player),scenario:'classic',preference:'hybrid',invasion:'staged',neutral:'local',economy:'hybrid',difficulty:'Normal',strategic:'Normal',personality:'balanced',victory:'total',turnLimit:30,specialties:true,operations:true,boarding:false,enabled:Object.keys(D.modes),...o};config.faction=faction(era,player);if(!config.enabled.length)throw Error('Enable at least one mode.');let ownership=Object.fromEntries(g.nodes.filter(n=>!n.junction).map(n=>[n.id,n.owner]));let hq=[...D.hq[era]];if(config.scenario==='expansion'||config.scenario==='odds'){for(let id in ownership)ownership[id]=config.scenario==='expansion'?-1:1-player;hq.forEach((id,i)=>ownership[id]=i);}let rng={rng:(Number(o.seed)>>>0)||((Math.random()*4294967295)>>>0)||1};delete config.seed;if(config.scenario==='random'){let ids=Object.keys(ownership).filter(id=>!hq.includes(id));for(let i=ids.length-1;i>0;i--){let j=Math.floor(nextRandom(rng)*(i+1));[ids[i],ids[j]]=[ids[j],ids[i]];}hq.forEach((id,i)=>ownership[id]=i);ids.forEach((id,i)=>ownership[id]=i%2);}let s={version:1,schemaVersion:2,rng:rng.rng,aiPersonality:config.personality==='random'?PERSONALITIES[Math.floor(nextRandom(rng)*PERSONALITIES.length)]:config.personality,name:config.name||'New campaign',config,player,round:1,turn:player,phase:'command',moved:false,credits:[1000,1000],hq,ownership,edges:g.edges,ids:g.nodes.map(n=>n.id),fleets:hq.map((at,side)=>({id:side+1,side,at})),nextId:3,pending:null,sieges:[],inventory:[[],[]],log:[],stats:{wins:0,losses:0,simulated:0},winner:null}; s.rng=rng.rng;ensureStrategy(s);ensureAnalytics(s).partial=false;log(s,'Campaign begun.'); income(s,player);recordRound(s);return s;}
function log(s,msg){s.log.unshift({round:s.round,msg});}
function fleetName028(f){return typeof f.name==='string'&&f.name.trim()?f.name.trim():'Fleet #'+f.id;}
function owned(s,side,id){return s.ownership[id]===side;}
function incomeValue(s,side){let total=Object.keys(s.ownership).filter(id=>owned(s,side,id)).reduce((v,id)=>v+D.nodes[id].income+specialtyIncome(s,side,id),0);return total+(s.hq[side]&&owned(s,side,s.hq[side])?200:0);}
function income(s,side){let rate=s.config.economy==='hybrid'?.5:s.config.economy==='turn'?1:0;let value=Math.floor(incomeValue(s,side)*rate);s.credits[side]+=value;metric(s,side,'earned',value);if(value)log(s,`${side===s.player?'You':'Enemy'} collected ${value} CR.`);}
function fleetCost(s,side){let base=s.fleets.filter(f=>f.side===side).length*1000;let discount=s.config.specialties?Math.min(.25,(owned(s,side,'geo')?.15:0)+(owned(s,side,'fon')?.20:0)):0;return Math.round(base*(1-discount));}
function canBuild(s,side,id){return owned(s,side,id)&&!s.fleets.some(f=>f.at===id)&&s.credits[side]>=fleetCost(s,side);}
function build(s,side,id){if(s.pending||s.winner!==null||s.turn!==side||!canBuild(s,side,id))return false;let cost=fleetCost(s,side);s.credits[side]-=cost;metric(s,side,'spent',cost);metric(s,side,'constructed');let f={id:s.nextId++,side,at:id};s.fleets.push(f);log(s,`${side===s.player?'You':'Enemy'} constructed ${fleetName028(f)} at ${D.nodes[id].name} (${cost} CR).`);return true;}
function baseline(mode,difficulty='Normal'){let o={'AI Difficulty':difficulty,'Enemy Difficulty':difficulty,'Round Length':'Medium','Battle Points':'Default','Enemy AI Count':10,'Friendly AI Count':10,'Enemy Hero Count':0,'Friendly Hero Count':0,'Enemy Reinforcement Count':4,'Friendly Reinforcement Count':4,'Enemy Vehicle Count':1,'Friendly Vehicle Count':1,'Enemy Vehicles':'On','Troops Available':100,'Starfighters Available':100,'Player Team Size':8,'Enemy Team Size':8,'Play As':mode==='space'||mode==='son'?'Starfighters Only':'Troopers Only','Ability Recharge':'Default','Player Health':'Default','AI Health':'Default','Enemy Health':'Default','AI Class':'Any','Minimap':'Radar','Start Time':'2:00','Eliminations Required':50,'Onslaught Intensity':'High','Elimination Bonus':3,'Last Stand':'Off'};return Object.fromEntries(Object.keys(D.settings[mode]).map(k=>[k,o[k]]));}
// Persisted battle mode and map are chosen once when a battle is queued.
function briefing(s,b){
 const era=D.nodes[b.at].era, perspective=b.defender===-1?b.attacker:s.player, f=faction(era,perspective);
 const preferred=b.attacker===perspective?'attack':'defend',preference=s.config.preference||'hybrid';
 const order=b.kind==='space'?['space']:preference==='classic'?['sup','team',preferred]:[preferred,'sup','team'];
 const candidates=(m,local)=>s.config.enabled.includes(m)?D.maps.filter(x=>!x.capital&&x.era===era&&x.modes.includes(m)&&(!x.reportedFaction||x.reportedFaction===f)&&(!local||x.location===b.at)):[];
 function choose(modes,local){
  // Hybrid alternates between available team and Supremacy options when no local Mission exists.
  let configured=modes;
  if(preference==='hybrid'&&modes.includes('sup')&&modes.includes('team')&&(s.round+Array.from(b.at).reduce((a,c)=>a+c.charCodeAt(0),0))%2===0)
   configured=modes.map(m=>m==='sup'?'team':m==='team'?'sup':m);
  for(const mode of configured){const maps=candidates(mode,local);if(maps.length)return [maps[(s.round-1)%maps.length],mode]}
  return null;
 }
 const fallback=b.kind==='space'?order:preference==='tactical'?order:['sup','team',preferred];
 const pair=choose(order,true)||choose(fallback,false);if(!pair)return null;
 const [m,mode]=pair;
 return {mode,map:m.name,faction:D.factions[f][0],factionId:f,perspective,substitute:m.location!==b.at,missionUnverified:!!m.reportedFaction,settings:baseline(mode,b.defender===-1&&s.config.neutral==='local'?'Rookie':s.config.difficulty)};
}
// V0.3: Supply depot and two-stage briefing. Legacy pending battles are already playable
// and must not be reconfigured or consume any newly introduced bonuses.
function ensureSupply(s){
 ensureStrategy(s);ensureAnalytics(s);
 if(!Array.isArray(s.inventory)||s.inventory.length!==2)s.inventory=[[],[]];
 for(let side of [0,1]){let a=s.inventory[side];if(!Array.isArray(a))s.inventory[side]=[];else if(a.length>S.CAPACITY||a.some(id=>!Object.hasOwn(D.bonuses,id)))s.inventory[side]=a.filter(id=>Object.hasOwn(D.bonuses,id)).slice(0,S.CAPACITY)}
 if(s.pending&&!s.pending.bonusState)s.pending.bonusState={status:'committed',legacy:true,player:null,enemy:null,changes:[],countered:[]};
 return s;
}
function bonusCatalog(s,side=s.player){
 ensureSupply(s);
 const role=side===s.player?'p':'e';
 return Object.entries(D.bonuses).map(([id,[name]])=>{
  const modes=bonusModes(s,side,id);
  const allModes=Object.keys(S.R[id]).filter(m=>S.R[id][m][role].length>0||['on','son'].includes(m)&&S.R[id][m].p.length>0);
  const pricing=S.price(s,side,id);
  return {id,name,...pricing,modes,allModes,description:S.descriptions[id],count:s.inventory[side].filter(x=>x===id).length,available:modes.length>0};
 });
}
function canBuyBonus(s,side,id){
 if(side!==0&&side!==1)return false;
 ensureSupply(s);
 return s.phase==='command'&&!s.pending&&s.winner===null&&s.turn===side&&s.inventory[side].length<S.CAPACITY&&bonusCatalog(s,side).some(b=>b.id===id&&b.available&&s.credits[side]>=b.cost);
}
function buyBonus(s,side,id){
 if(!canBuyBonus(s,side,id))return false;
 let {cost}=S.price(s,side,id);s.credits[side]-=cost;metric(s,side,'spent',cost);metric(s,side,'purchased');s.inventory[side].push(id);
 // Keep enemy's exact inventory private until it commits a bonus in battle.
 log(s,side===s.player?`You purchased ${D.bonuses[id][0]} for ${cost} CR.`:'Enemy purchased a military bonus.');
 return true;
}
function inBattle(s,b,side){return b.attacker===side||b.defender===side}
function roleFor(s,b,side){return side===(b.brief?.perspective??s.player)?'p':'e'}
function choicesFor(s,b,side){
 if(!b.brief||!inBattle(s,b,side))return [];
 const role=roleFor(s,b,side);
 return [...new Set(s.inventory[side])].filter(id=>S.applicable(id,b.brief.mode,b.brief.settings,role));
}
function prepareBonusState(s,b){
 ensureSupply(s);
 if(!b.brief)return {status:'committed',player:null,enemy:null,changes:[],countered:[]};
 const enemy=1-s.player,options=choicesFor(s,b,enemy);
 // Fixed at queue time, before the player sees or chooses their own bonus.
 const opposing=canSeeInventory(s,enemy)?choicesFor(s,b,s.player):[];
 const counterScore=id=>opposing.reduce((sum,p)=>sum+S.apply(b.brief.mode,b.brief.settings,p,id).countered.length,0);
 return {status:'select',enemyPlanned:options.sort((a,b)=>counterScore(b)-counterScore(a)||D.bonuses[b][1]-D.bonuses[a][1])[0]||null};
}
function battleBonusOptions(s){
 ensureSupply(s);const b=s.pending;
 return b?.bonusState.status==='select'?choicesFor(s,b,s.player).map(id=>({id,name:D.bonuses[id][0],count:s.inventory[s.player].filter(x=>x===id).length,changes:S.apply(b.brief.mode,b.brief.settings,id,null).changes})):[];
}
function commitBattle(s,choice=null){
 ensureSupply(s);const b=s.pending;
 if(!b||b.bonusState.status!=='select')return false;
 if(choice!==null&&!choicesFor(s,b,s.player).includes(choice))return false;
 const other=1-s.player;
 const enemy=choicesFor(s,b,other).includes(b.bonusState.enemyPlanned)?b.bonusState.enemyPlanned:null;
 const perspective=b.brief.perspective??s.player;
 const applied=S.apply(b.brief.mode,b.brief.settings,perspective===s.player?choice:enemy,perspective===s.player?enemy:choice);
 for(const [side,id] of [[s.player,choice],[other,enemy]])if(id){
  s.inventory[side].splice(s.inventory[side].indexOf(id),1);metric(s,side,'used');let types=ensureAnalytics(s).sides[side].bonusTypes;types[id]=(types[id]||0)+1;
  log(s,`${side===s.player?'You':'Enemy'} activated ${D.bonuses[id][0]}.`);
 }
 b.bonusState={status:'committed',player:choice,enemy,baseSettings:clone(b.brief.settings),changes:applied.changes,countered:applied.countered};
 b.brief.settings=applied.settings;
 if(applied.countered.length)log(s,'Opposing bonuses counteracted: '+applied.countered.join(', ')+'.');
 return true;
}
function autoBuyBonus(s,side,option){
 if(!option||s.inventory[side].length>=S.CAPACITY)return;
 if(option.operation){const op=s.operations[side],brief=operationBrief(s,op,side),battle={kind:'operation',attacker:side,defender:-1,brief};if(choicesFor(s,battle,side).length)return;const options=bonusCatalog(s,side).filter(x=>x.available&&x.cost<=s.credits[side]-300&&S.applicable(x.id,brief.mode,brief.settings,'p')).sort((a,b)=>a.cost-b.cost);if(options.length)buyBonus(s,side,options[0].id);return;}
 let target=option.siege?option.f.at:option.at,foe=s.fleets.find(f=>f.at===target&&f.side!==side),owner=s.ownership[target];
 let battle=foe?{kind:'space',at:target,attacker:side,defender:foe.side}:owner!==undefined&&owner!==side&&!(owner===-1&&s.config.neutral==='unopposed')?{kind:territorySpace(target)?'space':'ground',at:target,attacker:side,defender:owner}:null;
 const brief=battle&&briefing(s,battle); if(brief)battle.brief=brief;
 if(brief&&choicesFor(s,battle,side).length)return; // already carries a useful bonus for this engagement
 let options=bonusCatalog(s,side).filter(x=>x.available&&x.cost<=s.credits[side]-300);
 if(brief)options=options.filter(x=>S.applicable(x.id,brief.mode,brief.settings,roleFor(s,battle,side)));
 if(!options.length)return;
 // Simple budget-conscious AI: buy one per turn, prioritizing near-term compatibility/versatility.
 const tactical=side!==s.player&&s.aiPersonality==='tactician'&&levelOf(s)>=2;
 options.sort((a,b)=>{if(tactical&&brief){
  // Prefer stronger affordable battle-specific changes; do not inspect hidden enemy stock.
  const impact=x=>{let role=roleFor(s,battle,side),change=S.apply(brief.mode,brief.settings,role==='p'?x.id:null,role==='e'?x.id:null).changes;return change.length*25+D.bonuses[x.id][1]/35-x.cost/70};
  return impact(b)-impact(a)||a.cost-b.cost;
 }return (b.modes.length/(b.cost||1))-(a.modes.length/(a.cost||1))||a.cost-b.cost;});
 buyBonus(s,side,options[0].id);
}
function simulatedChance(s){
 const b=s.pending;if(!b)return null;
 let chance=b.kind==='operation'?({Rookie:.8,Normal:.6,Expert:.45}[s.config.difficulty]??.6):b.defender===-1?(s.config.neutral==='local'?.8:.6):.5;
 const committed=b.bonusState;
 if(committed?.status==='committed'&&b.brief&&!committed.legacy){
  const attackerBonus=b.attacker===s.player?committed.player:committed.enemy;
  const defenderBonus=b.defender===-1?null:b.defender===s.player?committed.player:committed.enemy;
  // Only meaningful modifiers can be committed; equal investment cancels in abstract simulation.
  chance+= (attackerBonus? .08:0)-(defenderBonus? .08:0);
 }
 return Math.max(.05,Math.min(.95,chance));
}
function checkWin(s){if(s.winner!==null)return;let ids=Object.keys(s.ownership),counts=[0,1].map(i=>ids.filter(id=>owned(s,i,id)).length);for(let i of [0,1])if(counts[i]===ids.length||s.config.victory==='majority'&&counts[i]>=Math.ceil(ids.length*.75)||s.config.victory==='hq'&&s.hq[1-i]&&!owned(s,1-i,s.hq[1-i])){s.winner=i;return;}if(s.config.victory==='turn'&&s.config.turnLimit!=='unlimited'&&s.round>s.config.turnLimit){s.winner=counts[0]===counts[1]?(incomeValue(s,0)===incomeValue(s,1)?(s.credits[0]===s.credits[1]?'draw':s.credits[0]>s.credits[1]?0:1):incomeValue(s,0)>incomeValue(s,1)?0:1):counts[0]>counts[1]?0:1;}}
function capture(s,id,side,combat=false){let prior=s.ownership[id],neutralReward=combat&&prior===-1&&hasSpecialty(s,side,'ryl');s.ownership[id]=side;if(prior!==side)metric(s,side,'captured');log(s,`${D.nodes[id].name} captured by ${side===s.player?'you':'enemy'}.`);if(neutralReward)receive(s,side,150,'Liberation Forces reward');if((prior===0||prior===1)&&s.hq[prior]===id){s.hq[prior]=null;log(s,`${prior===s.player?'Your':'Enemy'} headquarters lost at ${D.nodes[id].name}.`);if(s.config.victory==='hq')s.winner=side;}clearExpiredOperations(s);}
function remove(s,id,killer){let f=s.fleets.find(x=>x.id===id);if(!f)return;metric(s,f.side,'lost');metric(s,killer,'destroyed');const salvage=hasSpecialty(s,f.side,'jak')&&s.fleets.some(x=>x.side===f.side&&x.id!==id);s.fleets=s.fleets.filter(x=>x.id!==id);s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)} destroyed at ${D.nodes[f.at].name}.`);if(salvage)receive(s,f.side,200,'Salvage Operations reward');}
function replace(s,side){if(s.fleets.some(f=>f.side===side)||s.winner!==null)return;let at=Object.keys(s.ownership).find(id=>owned(s,side,id)&&!s.fleets.some(f=>f.at===id));if(at){s.fleets.push({id:s.nextId++,side,at});metric(s,side,'replacements');log(s,`${side===s.player?'Your':'Enemy'} free replacement fleet at ${D.nodes[at].name}.`);}}
function queue(s,b){let pending={...b,brief:b.brief||briefing(s,b)};pending.bonusState=prepareBonusState(s,pending);s.pending=pending;s.phase='battle';log(s,`${b.attacker===s.player?'You':'Enemy'} initiated ${b.kind==='operation'?'special operation':b.kind==='boarding'?'capital ship boarding':b.kind==='space'?'fleet battle':'planetary battle'} at ${D.nodes[b.at].name}.`);}
function move(s,id,to){ensureSupply(s);if(s.phase!=='command'||s.moved||s.winner!==null)return false;let f=s.fleets.find(x=>x.id===id&&x.side===s.turn);if(!f||!adjacent(s,f.at).includes(to)||s.fleets.some(x=>x.side===f.side&&x.at===to))return false;let from=f.at;f.at=to;s.moved=true;s.lastMovement={id,side:f.side,from,to,round:s.round};s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)}: ${D.nodes[from].name} → ${D.nodes[to].name}.`);let foe=s.fleets.find(x=>x.side!==f.side&&x.at===to),owner=s.ownership[to];if(foe){queue(s,{kind:'space',at:to,from,attacker:f.side,defender:foe.side,attackFleet:id,defendFleet:foe.id});}else if(owner!==undefined&&owner!==f.side){if(owner===-1&&s.config.neutral==='unopposed'){capture(s,to,f.side);checkWin(s);}else queue(s,{kind:territorySpace(to)?'space':'ground',at:to,attacker:f.side,defender:owner,attackFleet:id,defendFleet:null});}return true;}
function territorySpace(id){return ['ryl','fon','dqa','unk'].includes(id);}
function invade(s,id){ensureSupply(s);let f=s.fleets.find(x=>x.id===id&&x.side===s.turn);if(s.phase!=='command'||s.moved||!f||!s.sieges.some(x=>x.fleet===id)||s.ownership[f.at]===f.side)return false;s.moved=true;s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)} launched invasion at ${D.nodes[f.at].name}.`);queue(s,{kind:'ground',at:f.at,attacker:f.side,defender:s.ownership[f.at],attackFleet:id,defendFleet:null});return true;}
// Finish strategic ownership/fleet consequences exactly once, after any boarding.
function settleConquest(s,b,attackerWins,retreatAt=null){
 let follow=false,loserId=attackerWins?b.defendFleet:b.attackFleet;
 if(loserId){
  if(retreatAt){
   const fleet=s.fleets.find(f=>f.id===loserId);
   if(fleet){fleet.at=retreatAt;s.sieges=s.sieges.filter(x=>x.fleet!==loserId);log(s,`${fleet.side===s.player?'Your':'Enemy'} ${fleetName028(fleet)} survived boarding and retreated to ${D.nodes[retreatAt].name}.`);}
  }else remove(s,loserId,attackerWins?b.attacker:b.defender);
 }
 if(attackerWins&&s.ownership[b.at]!==undefined&&s.ownership[b.at]!==b.attacker){
  if(b.kind==='space'&&b.defendFleet&&!territorySpace(b.at)&&s.config.invasion!=='classic'){
   if(s.config.invasion==='staged')follow=true;else s.sieges.push({fleet:b.attackFleet,at:b.at});
  }else capture(s,b.at,b.attacker,true);
 }
 return follow;
}
function finishConquest(s,b,follow){
 checkWin(s);for(let i of [0,1])replace(s,i);
 if(follow&&s.winner===null)queue(s,{kind:'ground',at:b.at,attacker:b.attacker,defender:s.ownership[b.at],attackFleet:b.attackFleet,defendFleet:null});
}
function finalizeSpace(s,b,attackerWins,survived,at){const follow=settleConquest(s,b,attackerWins,survived?at:null);finishConquest(s,b,follow);}
function battleRewards(s,b,win,lose,attackerWins,classicIncome=true){
 if(s.config.economy==='turn')return;
 const reward=b.defender===-1?[200,0]:b.kind==='space'||b.kind==='boarding'?[300,100]:[500,200];
 receive(s,win,reward[0],'battle reward');receive(s,lose,reward[1],'battle reward');
 if(win>=0){
  if(b.kind==='space'&&hasSpecialty(s,win,'dqa'))receive(s,win,100,'Starfighter Command reward');
  if(b.kind==='ground'){
   if(hasSpecialty(s,win,'ds'))receive(s,win,100,'Military Superstation reward');
   if(!attackerWins&&b.defender===win&&owned(s,win,b.at)){
    if(hasSpecialty(s,win,'hot'))receive(s,win,100,'Echo Base defense reward');
    if(b.at==='cra'&&hasSpecialty(s,win,'cra'))receive(s,win,150,'Fortified Bunkers defense reward');
   }
  }
 }
 if(classicIncome&&s.config.economy==='classic')for(let i of [0,1]){let value=incomeValue(s,i);s.credits[i]+=value;metric(s,i,'earned',value);if(value)log(s,`${i===s.player?'You':'Enemy'} collected ${value} CR territorial income.`);}
}
function resolve(s,attackerWins,sim=false){
 ensureSupply(s);const b=s.pending;if(!b||b.bonusState.status!=='committed')return false;
 recordBattle(s,b,attackerWins,sim);
 if(b.kind==='operation')return resolveOperation(s,b,attackerWins,sim);
 const win=attackerWins?b.attacker:b.defender,lose=attackerWins?b.defender:b.attacker;
 s.pending=null;s.phase='command';if(sim)s.stats.simulated++;else if(win===s.player)s.stats.wins++;else s.stats.losses++;
 const board=b.kind==='space'?boardingPlan(s,b,attackerWins):null;
 if(board){
  battleRewards(s,b,win,lose,attackerWins);
  log(s,`${D.nodes[b.at].name}: ${win===s.player?'victory':'enemy victory'}${sim?' (simulated)':''}. Boarding follows.`);queue(s,board);return true;
 }
 if(b.kind==='boarding'){
  const follow=settleConquest(s,b.space,b.spaceAttackerWins,attackerWins?null:b.retreatAt);
  battleRewards(s,b,win,lose,attackerWins);log(s,`${win===s.player?'Your':'Enemy'} boarding-stage victory at ${D.nodes[b.at].name}${sim?' (simulated)':''}.`);
  finishConquest(s,b.space,follow);return true;
 }
 const follow=settleConquest(s,b,attackerWins);
 battleRewards(s,b,win,lose,attackerWins);
 log(s,`${D.nodes[b.at].name}: ${win===s.player?'victory':win===-1?'neutral resistance wins':'enemy victory'}${sim?' (simulated)':''}.`);
 finishConquest(s,b,follow);return true;
}
function simulate(s){ensureSupply(s);if(!s.pending||s.pending.bonusState.status!=='committed')return false;return resolve(s,nextRandom(s)<simulatedChance(s),true);}
function distance(s,start,targets){let q=[[start,0]],seen=new Set([start]);for(let [v,d] of q){if(targets.includes(v))return d;for(let x of adjacent(s,v))if(!seen.has(x)){seen.add(x);q.push([x,d+1]);}}return 99;}
// V0.4 strategic management. These rules apply to both sides.
const HQ_COST=1000, OP_INTERVAL=5, OP_DURATION=3;
const OPS={
 raid:{name:'Supply Depot Raid',mode:'on',reward:'400 CR',credits:400},
 sabotage:{name:'Vehicle Sabotage',mode:'on',reward:'Sabotage bonus',bonus:'sabotage'},
 intel:{name:'Intelligence Raid',mode:'on',reward:'Reveal opposing intended movement',reveal:'plan'},
 elite:{name:'Elite Forces',mode:'on',reward:'Random compatible military bonus',bonus:'random'},
 convoy:{name:'Convoy Interception',mode:'son',reward:'Steal up to 400 CR',steal:400},
 starSabotage:{name:'Starfighter Sabotage',mode:'son',reward:'Sabotage bonus',bonus:'sabotage'},
 recon:{name:'Reconnaissance',mode:'son',reward:'Reveal opposing bonus inventory',reveal:'inventory'},
 ace:{name:'Ace Squadron',mode:'son',reward:'Random compatible military bonus',bonus:'random'}
};
function ensureStrategy(s){
 if(s.config.operations===undefined)s.config.operations=true;
 if(s.config.boarding===undefined)s.config.boarding=false;
 if(!Array.isArray(s.operations)||s.operations.length!==2)s.operations=[null,null];
 if(!Array.isArray(s.opIssued)||s.opIssued.length!==2)s.opIssued=[0,0];
 if(!Array.isArray(s.opSequence)||s.opSequence.length!==2)s.opSequence=[{on:0,son:0},{on:0,son:0}];
 if(!Array.isArray(s.recon)||s.recon.length!==2)s.recon=[{plan:0,inventory:0},{plan:0,inventory:0}];
 if(!s.opStats)s.opStats={success:[0,0],failure:[0,0],simulated:[0,0]};
 // An earlier save can retain its former HQ ID even after losing that location.
 if(s.config.victory!=='hq')for(let i of [0,1])if(s.hq[i]&&!owned(s,i,s.hq[i]))s.hq[i]=null;
 return s;
}
function operationsEnabled(s){return s.config.operations!==false&&s.config.enabled.some(m=>m==='on'||m==='son')}
function operationSettings(mode,difficulty){
 const b=baseline(mode,difficulty),d=difficulty==='Rookie'?0:difficulty==='Expert'?2:1;
 Object.assign(b,{'Start Time':['3:00','2:00','1:30'][d],'Eliminations Required':[25,50,75][d],'Elimination Bonus':[5,3,3][d],'Last Stand':d===2?'On':'Off'});
 if(mode==='on')b['Onslaught Intensity']=d===0?'Medium':'High';
 return b;
}
function bonusModes(s,side,id){
 const role=side===s.player?'p':'e',modes=S.TERRITORIAL.filter(m=>s.config.enabled.includes(m)&&S.applicable(id,m,baseline(m,s.config.difficulty),role));
 if(operationsEnabled(s))for(const m of ['on','son'])if(s.config.enabled.includes(m)&&S.applicable(id,m,operationSettings(m,s.config.difficulty),'p'))modes.push(m);
 return modes;
}
function specialtyUsable(s,id,side){
 const modes=s.config.enabled,ground=modes.some(m=>['sup','team','attack','defend'].includes(m)),defense=modes.some(m=>['sup','team','defend'].includes(m)),space=modes.includes('space'),rewards=s.config.economy!=='turn';
 const bonus={kam:['garrison'],kash:['elite'],fel:['shield'],bes:['supplies','blasters'],end:['sabotage'],aja:['leader'],sta:['jammer'],unk:['energy'],tat:Object.keys(D.bonuses)};
 if(bonus[id])return bonus[id].some(b=>bonusModes(s,side,b).length>0);
 switch(id){
  case 'ryl':return rewards&&s.config.neutral!=='unopposed'&&(ground||space);
  case 'ds':return rewards&&ground;
  case 'hot':case 'cra':return rewards&&defense;
  case 'dqa':return rewards&&space;
  case 'jak':return rewards&&(ground||space);
  case 'tak':return operationsEnabled(s);
  default:return true;
 }
}
function hasSpecialty(s,side,id){return s.config.specialties&&owned(s,side,id)&&specialtyUsable(s,id,side)}
function specialtyInfo(s,id){
 let node=D.nodes[id],side=s.ownership[id];
 if(!node||node.junction)return null;
 if(!s.config.specialties)return {status:'disabled',effect:node.benefit};
 if(side!==0&&side!==1)return {status:'neutral',effect:node.benefit};
 const usable=specialtyUsable(s,id,side);
 return {status:usable?'active':'fallback',effect:usable?node.benefit:'+50 CR territorial income (specialty unavailable with campaign rules)'};
}
function specialtyIncome(s,side,id){
 if(!s.config.specialties)return 0;
 if(!specialtyUsable(s,id,side))return 50;
 return id==='nab'?75:id==='kes'?100:0;
}
function canRelocateHQ(s,side,id){ensureStrategy(s);return (side===0||side===1)&&s.winner===null&&!s.pending&&s.phase==='command'&&s.turn===side&&!s.hq[side]&&owned(s,side,id)&&s.credits[side]>=HQ_COST;}
function relocateHQ(s,side,id){if(!canRelocateHQ(s,side,id))return false;s.credits[side]-=HQ_COST;metric(s,side,'spent',HQ_COST);metric(s,side,'hqRebuilt');s.hq[side]=id;log(s,`${side===s.player?'You':'Enemy'} established a headquarters at ${D.nodes[id].name} for ${HQ_COST} CR.`);return true;}
function receive(s,side,amount,reason){if(side<0||!amount)return;s.credits[side]+=amount;metric(s,side,'earned',amount);log(s,`${side===s.player?'You':'Enemy'} received ${amount} CR ${reason}.`);}
function clearExpiredOperations(s){
 for(const side of [0,1]){let op=s.operations[side];if(op&&(s.round>=op.expires||!owned(s,side,op.at)||!operationsEnabled(s))){s.operations[side]=null;log(s,`${side===s.player?'Your':'Enemy'} ${OPS[op.type]?.name||'operation'} at ${D.nodes[op.at]?.name||op.at} expired or became unavailable.`);}}
}
function scheduleOperation(s,side){
 ensureStrategy(s);clearExpiredOperations(s);
 if(!operationsEnabled(s)||s.winner!==null||s.pending||s.round%OP_INTERVAL!==0||s.opIssued[side]===s.round||s.operations[side])return false;
 s.opIssued[side]=s.round;
 const fleetLocations=s.fleets.filter(f=>f.side===side).map(f=>f.at),candidates=[];
 for(const at of Object.keys(s.ownership).filter(id=>owned(s,side,id))){
  for(const mode of ['on','son'])if(s.config.enabled.includes(mode)){
   const maps=D.maps.filter(m=>!m.capital&&m.location===at&&m.modes.includes(mode));
   if(maps.length)candidates.push({at,mode,map:maps[(s.round/OP_INTERVAL-1)%maps.length].name,distance:distance(s,at,fleetLocations)});
  }
 }
 if(!candidates.length){log(s,`${side===s.player?'Your':'Enemy'} operation unavailable: no controlled compatible location.`);return false;}
 // Alternate ground/space when equally reachable and rotate the eligible operation types.
 const prefer=(Math.floor(s.round/OP_INTERVAL)+side)%2===1?'on':'son';
 candidates.sort((a,b)=>a.distance-b.distance||Number(b.mode===prefer)-Number(a.mode===prefer)||a.at.localeCompare(b.at));
 const shortest=candidates[0].distance;
 const nearby=candidates.filter(c=>c.distance===shortest),pool=nearby.filter(c=>c.mode===prefer),choices=pool.length?pool:nearby;
 const copy=choices[(Math.floor(s.round/OP_INTERVAL)-1)%choices.length],types=Object.keys(OPS).filter(k=>OPS[k].mode===copy.mode);
 // Cycle each mode's four operation types rather than random repetition.
 const type=types[s.opSequence[side][copy.mode]++%types.length];
 s.operations[side]={id:`${side}-${s.round}`,side,type,at:copy.at,mode:copy.mode,map:copy.map,issued:s.round,expires:s.round+OP_DURATION};
 log(s,`${side===s.player?'Your':'Enemy'} ${OPS[type].name} available at ${D.nodes[copy.at].name} through round ${s.round+OP_DURATION-1}.`);
 return true;
}
function canOperation(s,side,id){
 ensureStrategy(s);let op=s.operations[side],f=s.fleets.find(x=>x.id===id&&x.side===side);
 return !!(op&&OPS[op.type]&&s.config.enabled.includes(op.mode)&&operationsEnabled(s)&&s.winner===null&&!s.pending&&s.phase==='command'&&s.turn===side&&!s.moved&&s.round<op.expires&&owned(s,side,op.at)&&f&&f.at===op.at&&!s.fleets.some(x=>x.at===op.at&&x.side!==side));
}
function operationBrief(s,op,side){
 const f=faction(D.nodes[op.at].era,side);
 return {mode:op.mode,map:op.map,faction:D.factions[f][0],factionId:f,perspective:side,settings:operationSettings(op.mode,s.config.difficulty)};
}
function launchOperation(s,side,id){
 if(!canOperation(s,side,id))return false;
 const op=clone(s.operations[side]);s.moved=true;s.operations[side]=null;
 queue(s,{kind:'operation',at:op.at,attacker:side,defender:-1,attackFleet:id,defendFleet:null,operation:op,brief:operationBrief(s,op,side)});
 return true;
}
function operationCredits(s,side,amount,reason){const value=hasSpecialty(s,side,'tak')?Math.floor(amount*1.25):amount;receive(s,side,value,reason);return value;}
function operationReward(s,b){
 const side=b.attacker,other=1-side,op=OPS[b.operation.type];if(!op)return;
 if(op.credits)operationCredits(s,side,op.credits,'operation reward');
 if(op.steal){const amount=Math.min(op.steal,s.credits[other]);s.credits[other]-=amount;metric(s,other,'spent',amount);operationCredits(s,side,amount,'convoy interception reward');if(amount)log(s,`${other===s.player?'You':'Enemy'} lost ${amount} CR to convoy interception.`);}
 if(op.bonus){
  const options=bonusCatalog(s,side).filter(x=>x.available).map(x=>x.id);
  const id=op.bonus==='random'?options[Math.floor(nextRandom(s)*options.length)]:op.bonus;
  if(id&&options.includes(id)&&s.inventory[side].length<S.CAPACITY){s.inventory[side].push(id);log(s,side===s.player?`You received ${D.bonuses[id][0]} from the operation.`:'Enemy received a military bonus from the operation.');}
  else operationCredits(s,side,id?Math.floor(D.bonuses[id][1]/2):150,'operation supply conversion');
 }
 if(op.reveal){s.recon[side][op.reveal]=s.round+1;log(s,`${side===s.player?'Your':'Enemy'} intelligence gained ${op.reveal==='plan'?'opposing movement forecast':'opposing military inventory'} through round ${s.round+1}.`);}
}
function resolveOperation(s,b,success,sim){
 s.pending=null;s.phase='command';const side=b.attacker;
 s.opStats[success?'success':'failure'][side]++;if(sim)s.opStats.simulated[side]++;
 log(s,`${side===s.player?'Your':'Enemy'} ${OPS[b.operation.type].name} ${success?'succeeded':'failed'} at ${D.nodes[b.at].name}${sim?' (simulated)':''}.`);
 if(success)operationReward(s,b);return true;
}
function canSeePlan(s,side){ensureStrategy(s);return hasSpecialty(s,side,'yav')||(s.recon[side]?.plan||0)>=s.round;}
function canSeeInventory(s,side){ensureStrategy(s);return hasSpecialty(s,side,'sca')||(s.recon[side]?.inventory||0)>=s.round;}
function enemyInventory(s){return canSeeInventory(s,s.player)?[...s.inventory[1-s.player]]:null;}
function departureFor(s,b,loser){
 const valid=adjacent(s,b.at).filter(at=>(owned(s,loser,at)||D.nodes[at].junction)&&!s.fleets.some(f=>f.at===at));
 const origin=b.from;if(loser===b.attacker&&valid.includes(origin))return origin;
 return valid.sort((a,b)=>Number(!owned(s,loser,a))-Number(!owned(s,loser,b))||a.localeCompare(b))[0]||null;
}
function boardingPlan(s,b,attackerWins){
 if(!s.config.boarding||b.kind!=='space'||!b.defendFleet||!b.brief||b.bonusState?.legacy)return null;
 const winner=attackerWins?b.attacker:b.defender,loser=1-winner,era=D.nodes[b.at].era,shipFaction=faction(era,loser),playFaction=faction(era,s.player);
 const mode=winner===s.player?'attack':'defend',map=D.maps.find(m=>m.capital&&m.era===era&&m.reportedFaction===shipFaction&&m.modes.includes(mode));
 const retreatAt=departureFor(s,b,loser);
 if(!retreatAt||!s.config.enabled.includes(mode)||!map)return null;
 return {kind:'boarding',at:b.at,attacker:winner,defender:loser,attackFleet:attackerWins?b.attackFleet:b.defendFleet,defendFleet:attackerWins?b.defendFleet:b.attackFleet,space:{...b,bonusState:undefined},spaceAttackerWins:attackerWins,retreatAt,brief:{mode,map:map.name,faction:D.factions[playFaction][0],factionId:playFaction,perspective:s.player,missionUnverified:true,boardingUnverified:true,settings:baseline(mode,s.config.difficulty)}};
}
function skipBoarding(s){ensureSupply(s);let b=s.pending;if(b?.kind!=='boarding'||b.bonusState.status!=='select')return false;s.pending=null;s.phase='command';log(s,'Boarding skipped: console compatibility unavailable; standard fleet resolution applied.');finalizeSpace(s,b.space,b.spaceAttackerWins,false,null);return true;}
// Strategic AI evaluates the visible board, never the player's future input.
const levelOf=s=>Math.max(0,['Rookie','Normal','Veteran','Expert'].indexOf(s.config.strategic));
function optionNoise(s,f,at){let hash=(s.rng+s.round*7919+f.id*131+f.side*977)>>>0;for(const c of at)hash=Math.imul(hash^c.charCodeAt(0),2654435761)>>>0;return (hash%1000)/1000*[90,12,6,2][levelOf(s)];}
function aiContext(s,side){
 const enemy=1-side,foes=s.fleets.filter(f=>f.side===enemy),allies=s.fleets.filter(f=>f.side===side),targets=Object.keys(s.ownership).filter(id=>!owned(s,side,id)),sites=Object.keys(s.ownership).filter(id=>owned(s,side,id)),hq=s.hq[side],enemyHQ=s.hq[enemy],cache=new Map();
 const dist=(a,b)=>{if(!a||!b)return 99;if(!cache.has(a)){let map=new Map([[a,0]]),q=[a];for(let x of q)for(let y of adjacent(s,x))if(!map.has(y)){map.set(y,map.get(x)+1);q.push(y)}cache.set(a,map)}return cache.get(a).get(b)??99};
 const nearest=(a,bs)=>bs.length?Math.min(...bs.map(b=>dist(a,b))):99;
 const danger=at=>foes.length?nearest(at,foes.map(f=>f.at)):99;
 const value=at=>{let owner=s.ownership[at];if(owner===undefined||owner===side)return 0;return 54+(D.nodes[at].income||0)/10+(at===enemyHQ?(s.config.victory==='hq'?105:38):0)+(owner===-1?8:0)};
 return {enemy,foes,allies,targets,sites,hq,enemyHQ,dist,nearest,danger,value};
}
function plannedAction(s,side,allowIntel=true){
 ensureAnalytics(s);const C=aiContext(s,side),{allies,foes,targets,hq,dist,nearest,danger,value}=C,level=levelOf(s),options=[],op=s.operations?.[side],p=side===s.player?'balanced':s.aiPersonality;
 const forecast=allowIntel&&side!==s.player&&canSeePlan(s,side)?plannedAction(s,s.player,false):null;
 const activeOp=op&&s.round<op.expires&&owned(s,side,op.at);
 for(const f of allies){
  if(activeOp&&op.at===f.at&&!foes.some(x=>x.at===f.at))options.push({f,at:f.at,operation:true,score:145+(p==='tactician'?35:0)});
  if(s.sieges.some(x=>x.fleet===f.id))options.push({f,at:f.at,score:128,siege:true});
  for(const at of adjacent(s,f.at)){
   if(allies.some(x=>x.at===at))continue;
   let enemy=foes.some(x=>x.at===at),neutral=s.ownership[at]===-1,hostile=owned(s,1-side,at),score;
   // Rookie notices nearby captures or encounters but has significant decision noise.
   if(level===0)score=(enemy?24:0)+(hostile?38:0)+(neutral?42:0)+Math.max(-2,nearest(f.at,targets)-nearest(at,targets))*15;
   else score=value(at)+(enemy?34:0)+(nearest(f.at,targets)-nearest(at,targets))*25;
   if(p==='aggressive')score+=(enemy?48:0)+(hostile?18:0)+(nearest(f.at,foes.map(x=>x.at))-nearest(at,foes.map(x=>x.at)))*12;
   if(p==='expansionist')score+=(neutral?40:0)+(hostile?12:0)+(neutral||hostile?(D.nodes[at].income||0)/5:0);
   if(p==='defensive'&&hq)score+=(dist(f.at,hq)-dist(at,hq))*15+(enemy?22:0)+(at===hq&&danger(hq)<=2?45:0);
   if(activeOp&&dist(at,op.at)<dist(f.at,op.at)&&dist(at,op.at)<op.expires-s.round)score+=p==='tactician'?58:28;
   if(level>=2){
    // Evaluate up to three hops of strategic opportunities, not just the first destination.
    const future=pos=>Math.max(0,...targets.filter(t=>t!==at&&dist(pos,t)<=3).map(t=>(value(t)+(p==='expansionist'&&s.ownership[t]===-1?30:0))/(1+dist(pos,t))));
    score+=future(at)*.7+(future(at)-future(f.at))*.7;
    if(hq&&danger(hq)<=2){const before=nearest(hq,allies.map(x=>x.at)),after=nearest(hq,allies.map(x=>x.id===f.id?at:x.at));score+=(before-after)*(p==='defensive'?34:20);}
    if(p==='tactician'&&enemy&&s.inventory[side].length)score+=18;
   }
   if(level===3){
    // Anticipate adjacent enemy counterattacks and undefended valuable territories.
    const dangerAfter=danger(at);if(!enemy&&dangerAfter===1)score-=neutral||hostile?20:28;
    if(hq&&danger(hq)<=1&&!allies.some(x=>x.id!==f.id&&x.at===hq)&&f.at===hq&&at!==hq&&!enemy)score-=s.config.victory==='hq'?130:65;
    const threatened=C.sites.filter(t=>danger(t)<=1&&!allies.some(x=>x.at===t));
    if(threatened.includes(at))score+=20+(D.nodes[at].income||0)/9;
    if(p==='tactician'&&activeOp&&dist(at,op.at)===1&&op.expires-s.round>=2)score+=18;
   }
   if(forecast?.at===at)score+=10;
   score+=optionNoise(s,f,at);options.push({f,at,score});
  }
 }
 const best=options.sort((a,b)=>b.score-a.score||a.f.id-b.f.id||a.at.localeCompare(b.at))[0]||null;
 if(level===3&&best&&best.score<0&&hq&&danger(hq)<=1&&allies.some(f=>f.at===hq))return {f:allies.find(f=>f.at===hq),at:hq,hold:true,score:0};
 return best;
}
function enemyPlan(s){if(!canSeePlan(s,s.player))return null;const a=plannedAction(s,1-s.player);return a&&!a.hold?{fleet:a.f.id,from:a.f.at,at:a.at,kind:a.operation?'operation':a.siege?'invasion':'move'}:{kind:'hold'};}
function aiCommand(s,side){
 ensureSupply(s);if(s.turn!==side||s.pending||s.winner!==null||s.moved)return false;
 const C=aiContext(s,side),level=levelOf(s),p=side===s.player?'balanced':s.aiPersonality;
 if(!s.hq[side]&&s.credits[side]>=HQ_COST){const sites=C.sites.slice().sort((a,b)=>(D.nodes[b].income-D.nodes[a].income)+(level>=2?(Math.min(5,C.danger(b))-Math.min(5,C.danger(a)))*70:0));if(sites.length)relocateHQ(s,side,sites[0]);}
 let sites=C.sites.filter(id=>canBuild(s,side,id));
 const target=level<=1?3:Math.min(C.sites.length,Math.max(2,Math.ceil(C.sites.length/3)+(p==='aggressive'?1:0)));
 if(C.allies.length<target&&sites.length&&s.credits[side]>=fleetCost(s,side)+300){
  const siteScore=at=>level===0?optionNoise(s,{id:0,side},at): -C.nearest(at,C.targets)*22+(level>=2?(C.danger(at)<=1?35:0)+(at===s.hq[side]?20:0):0)+(D.nodes[at].income||0)/20;
  sites.sort((a,b)=>siteScore(b)-siteScore(a)||a.localeCompare(b));build(s,side,sites[0]);
 }
 let a=plannedAction(s,side);if(a?.hold){log(s,(side===s.player?'Your':'Enemy')+' fleet holds position to defend headquarters.');return false;}if(a){autoBuyBonus(s,side,a);if(a.operation)launchOperation(s,side,a.f.id);else if(a.siege)invade(s,a.f.id);else move(s,a.f.id,a.at);}else log(s,(side===s.player?'Your':'Enemy')+' fleet holds position: no legal move.');
 return !!a;
}
function ai(s){
 const side=1-s.player;if(s.turn!==side||s.pending||s.winner!==null)return;
 aiCommand(s,side);
 while(s.pending&&s.pending.defender===-1&&s.winner===null){if(s.pending.bonusState.status==='select')commitBattle(s,null);if(!simulate(s))break;}
}
function endTurn(s){
 ensureSupply(s);if(s.pending||s.winner!==null)return false;
 if(s.turn===s.player){log(s,'You ended your turn.');s.turn=1-s.player;s.moved=false;income(s,s.turn);scheduleOperation(s,s.turn);ai(s);if(s.pending)return true;}
 if(s.turn!==s.player){log(s,'Enemy ended its turn.');recordRound(s);s.round++;checkWin(s);if(s.winner!==null)return true;s.turn=s.player;s.moved=false;income(s,s.player);scheduleOperation(s,s.player);recordRound(s);}return true;
}
// Saved campaigns are data, not executable input. Accept original v1 envelopes and migrate
// only missing fields; preserve committed battles and their already-consumed bonuses.
function validateSave(input){
 const fail=msg=>{throw Error('Invalid campaign: '+msg)},obj=x=>x&&typeof x==='object'&&!Array.isArray(x),integer=x=>Number.isSafeInteger(x)&&x>=0,side=x=>x===0||x===1,number=x=>typeof x==='number'&&Number.isFinite(x)&&x>=0, pair=(x,fn)=>Array.isArray(x)&&x.length===2&&x.every(fn),known=(o,k)=>typeof k==='string'&&Object.hasOwn(o,k);
 if(!obj(input)||input.version!==1||input.schemaVersion!==undefined&&![1,2].includes(input.schemaVersion))fail('unsupported save version');
 const s=clone(input),c=s.config;
 if(!obj(c)||!known(D.factions,c.faction)||!['cw','gcw','ar','all'].includes(c.scope)||c.scope!=='all'&&D.factions[c.faction][1]!==c.scope||s.player!==D.factions[c.faction][2])fail('faction or galaxy');
 if(typeof s.name!=='string'||s.name.length>200||!side(s.turn)||!integer(s.round)||s.round<1||typeof s.moved!=='boolean'||!['command','battle'].includes(s.phase)||![0,1,null,'draw'].includes(s.winner))fail('campaign progress');
 if(!Array.isArray(c.enabled)||!c.enabled.length||!c.enabled.every(x=>known(D.modes,x))||new Set(c.enabled).size!==c.enabled.length)fail('combat modes');
 for(const [key,values] of Object.entries({scenario:['classic','random','expansion','odds'],preference:['classic','hybrid','tactical'],invasion:['classic','staged','separate'],neutral:['local','unopposed','fortified'],economy:['hybrid','classic','turn'],difficulty:['Rookie','Normal','Expert'],strategic:['Rookie','Normal','Veteran','Expert'],personality:[...PERSONALITIES,'random'],victory:['total','majority','hq','turn']}))if(c[key]!==undefined&&!values.includes(c[key]))fail('setting '+key);
 if(c.turnLimit!==undefined&&c.turnLimit!=='unlimited'&&(!integer(c.turnLimit)||c.turnLimit<1))fail('turn limit');
 for(const k of ['specialties','operations','boarding'])if(c[k]!==undefined&&typeof c[k]!=='boolean')fail('setting '+k);
 if(!pair(s.credits,number)||!obj(s.ownership)||!Array.isArray(s.ids)||!Array.isArray(s.edges)||!Array.isArray(s.fleets))fail('galaxy or treasury');
 const g=graph(c.scope),ids=g.nodes.map(n=>n.id),territories=g.nodes.filter(n=>!n.junction).map(n=>n.id);
 const same=(a,b)=>a.length===b.length&&new Set(a).size===a.length&&a.every(x=>b.includes(x)),edgeKey=e=>e.slice().sort().join(':');
 if(!same(s.ids,ids)||!s.edges.every(e=>Array.isArray(e)&&e.length===2&&e.every(x=>ids.includes(x)))||!same(s.edges.map(edgeKey),g.edges.map(edgeKey)))fail('map routes');
 if(!same(Object.keys(s.ownership),territories)||!Object.values(s.ownership).every(v=>[-1,0,1].includes(v)))fail('territorial ownership');
 if(!pair(s.hq,x=>x===null||territories.includes(x)))fail('headquarters');
 if(!s.fleets.every(f=>obj(f)&&integer(f.id)&&f.id>0&&side(f.side)&&ids.includes(f.at)&&(f.name===undefined||typeof f.name==='string'&&f.name.length<=100))||new Set(s.fleets.map(f=>f.id)).size!==s.fleets.length||!integer(s.nextId)||s.nextId<=Math.max(0,...s.fleets.map(f=>f.id)))fail('fleet records');
 for(const at of ids){const ships=s.fleets.filter(f=>f.at===at);if(ships.length>1&&(ships.length!==2||ships[0].side===ships[1].side||!s.pending||s.pending.at!==at||!['space','boarding'].includes(s.pending.kind)))fail('overlapping fleets')}
 if(!Array.isArray(s.sieges)||!s.sieges.every(x=>obj(x)&&s.fleets.some(f=>f.id===x.fleet&&f.at===x.at)&&territories.includes(x.at)))fail('sieges');
 if(!obj(s.stats)||!['wins','losses','simulated'].every(k=>integer(s.stats[k]))||!Array.isArray(s.log)||!s.log.every(x=>obj(x)&&integer(x.round)&&typeof x.msg==='string'))fail('campaign log');
 if(s.inventory!==undefined&&!pair(s.inventory,a=>Array.isArray(a)&&a.length<=S.CAPACITY&&a.every(k=>known(D.bonuses,k))))fail('bonus inventory');
 if(s.pin027!=null&&(!obj(s.pin027)||s.pin027.v!==1||!/^[a-f0-9]{32}$/.test(s.pin027.salt)||!/^[a-f0-9]{64}$/.test(s.pin027.hash)))fail('PIN record');
 if(s.pending==null){if(s.phase!=='command')fail('missing pending battle');s.pending=null;}
 else{
  const b=s.pending;if(s.phase!=='battle'||!obj(b)||!['ground','space','boarding','operation'].includes(b.kind)||!ids.includes(b.at)||!side(b.attacker)||![-1,0,1].includes(b.defender)||b.attacker===b.defender||!s.fleets.some(f=>f.id===b.attackFleet&&f.side===b.attacker&&f.at===b.at)||b.defendFleet!=null&&!s.fleets.some(f=>f.id===b.defendFleet&&f.side===b.defender&&f.at===b.at))fail('pending battle');
  if(b.brief!=null){const x=b.brief;if(!obj(x)||!known(D.modes,x.mode)||typeof x.map!=='string'||typeof x.faction!=='string'||x.perspective!==undefined&&!side(x.perspective)||!obj(x.settings)||Object.values(x.settings).some(v=>!['string','number','boolean'].includes(typeof v)))fail('battle briefing');
   if(s.schemaVersion===2&&!b.bonusState?.legacy&&Object.entries(x.settings).some(([k,v])=>!Object.hasOwn(D.settings[x.mode],k)||!D.settings[x.mode][k].includes(v)))fail('unsupported console setting');
  }
  const bonus=b.bonusState;if(bonus!==undefined&&(!obj(bonus)||!['select','committed'].includes(bonus.status)||['player','enemy','enemyPlanned'].some(k=>bonus[k]!=null&&!known(D.bonuses,bonus[k]))||bonus.status==='committed'&&(!Array.isArray(bonus.changes)||!bonus.changes.every(c=>obj(c)&&typeof c.key==='string'&&['string','number','boolean'].includes(typeof c.from)&&['string','number','boolean'].includes(typeof c.to))||!Array.isArray(bonus.countered)||!bonus.countered.every(c=>typeof c==='string'))))fail('battle commitment');
  if(b.kind==='operation'&&(!obj(b.operation)||!known(OPS,b.operation.type)||b.operation.at!==b.at))fail('pending operation');
  if(b.kind==='boarding'&&(!obj(b.space)||b.space.kind!=='space'||b.space.at!==b.at||typeof b.spaceAttackerWins!=='boolean'||!ids.includes(b.retreatAt)||!adjacent(s,b.at).includes(b.retreatAt)||!s.fleets.some(f=>f.id===b.space.attackFleet)||!s.fleets.some(f=>f.id===b.space.defendFleet)))fail('boarding stage');
 }
 if(s.operations!==undefined&&!pair(s.operations,(o)=>o===null||obj(o)&&known(OPS,o.type)&&territories.includes(o.at)&&side(o.side)&&integer(o.issued)&&integer(o.expires)&&['on','son'].includes(o.mode)&&typeof o.map==='string'))fail('operations');
 if(s.opIssued!==undefined&&!pair(s.opIssued,integer)||s.opSequence!==undefined&&!pair(s.opSequence,x=>obj(x)&&integer(x.on)&&integer(x.son))||s.recon!==undefined&&!pair(s.recon,x=>obj(x)&&integer(x.plan)&&integer(x.inventory)))fail('strategic records');
 if(s.opStats!==undefined&&(!obj(s.opStats)||!['success','failure','simulated'].every(k=>pair(s.opStats[k],integer))))fail('operation statistics');
 if(s.analytics!==undefined){
  const a=s.analytics;
  if(!obj(a)||!integer(a.fromRound)||typeof a.partial!=='boolean'||!pair(a.sides,x=>obj(x)&&['earned','spent','constructed','replacements','lost','destroyed','captured','purchased','used','hqRebuilt'].every(k=>number(x[k]))&&obj(x.bonusTypes)&&Object.entries(x.bonusTypes).every(([k,v])=>known(D.bonuses,k)&&integer(v)))||!Array.isArray(a.battles)||!a.battles.every(b=>obj(b)&&integer(b.round)&&ids.includes(b.at)&&['operation','boarding','ground','space'].includes(b.kind)&&side(b.attacker)&&[-1,0,1].includes(b.defender)&&[-1,0,1].includes(b.winner)&&typeof b.simulated==='boolean'&&pair(b.bonuses,k=>k===null||known(D.bonuses,k))&&(b.map===null||typeof b.map==='string')&&(b.mode===null||known(D.modes,b.mode)))||!Array.isArray(a.rounds)||!a.rounds.every(x=>obj(x)&&integer(x.round)&&pair(x.territory,integer)&&pair(x.credits,number)&&pair(x.fleets,integer)))fail('analytics');
 }
 if(c.strategic===undefined)c.strategic='Normal';if(c.personality===undefined)c.personality='balanced';ensureSupply(s); if(!s.analytics.rounds.length)recordRound(s);return s;
}

return {newGame,graph,adjacent,incomeValue,fleetCost,canBuild,build,move,invade,resolve,simulate,endTurn,briefing,baseline,checkWin,ensureSupply,bonusCatalog,canBuyBonus,buyBonus,battleBonusOptions,commitBattle,simulatedChance,HQ_COST,OPS,operationSettings,operationsEnabled,canOperation,launchOperation,scheduleOperation,canRelocateHQ,relocateHQ,specialtyInfo,hasSpecialty,enemyPlan,enemyInventory,canSeePlan,canSeeInventory,skipBoarding,ensureAnalytics,recordRound,plannedAction,aiCommand,validateSave};})();
if(typeof module!=='undefined')module.exports=GC;
