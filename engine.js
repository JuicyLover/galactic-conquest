const GC = (()=>{
const D=typeof GC_DATA!=='undefined'?GC_DATA:require('./data.js');
const S=typeof GC_SUPPLY!=='undefined'?GC_SUPPLY:require('./supply.js');
const clone=o=>JSON.parse(JSON.stringify(o)); const rand=a=>a[Math.floor(Math.random()*a.length)];
function graph(scope){let nodes=Object.values(D.nodes).filter(n=>scope==='all'||n.era===scope);let edges=Object.entries(D.routes).filter(([k])=>scope==='all'||k===scope).flatMap(([,v])=>v);return {nodes,edges};}
function adjacent(s,id){return s.edges.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]);}
function faction(era,side){return Object.keys(D.factions).find(k=>D.factions[k][1]===era&&D.factions[k][2]===side);}
function newGame(o={}){let scope=o.scope||'cw',era=scope==='all'?(D.factions[o.faction]?.[1]||'cw'):scope,player=D.factions[o.faction]?.[2]??0, g=graph(scope);let config={scope,faction:faction(era,player),scenario:'classic',preference:'hybrid',invasion:'staged',neutral:'local',economy:'hybrid',difficulty:'Normal',strategic:'Normal',personality:'balanced',victory:'total',turnLimit:30,specialties:true,operations:true,boarding:false,enabled:Object.keys(D.modes),...o};config.faction=faction(era,player);if(!config.enabled.length)throw Error('Enable at least one mode.');let ownership=Object.fromEntries(g.nodes.filter(n=>!n.junction).map(n=>[n.id,n.owner]));let hq=[...D.hq[era]];if(config.scenario==='expansion'||config.scenario==='odds'){for(let id in ownership)ownership[id]=config.scenario==='expansion'?-1:1-player;hq.forEach((id,i)=>ownership[id]=i);}if(config.scenario==='random'){let ids=Object.keys(ownership).filter(id=>!hq.includes(id)).sort(()=>Math.random()-.5);hq.forEach((id,i)=>ownership[id]=i);ids.forEach((id,i)=>ownership[id]=i%2);}let s={version:1,name:config.name||'New campaign',config,player,round:1,turn:player,phase:'command',moved:false,credits:[1000,1000],hq,ownership,edges:g.edges,ids:g.nodes.map(n=>n.id),fleets:hq.map((at,side)=>({id:side+1,side,at})),nextId:3,pending:null,sieges:[],inventory:[[],[]],log:[],stats:{wins:0,losses:0,simulated:0},winner:null}; ensureStrategy(s);log(s,'Campaign begun.'); income(s,player);return s;}
function log(s,msg){s.log.unshift({round:s.round,msg});}
function fleetName028(f){return typeof f.name==='string'&&f.name.trim()?f.name.trim():'Fleet #'+f.id;}
function owned(s,side,id){return s.ownership[id]===side;}
function incomeValue(s,side){let total=Object.keys(s.ownership).filter(id=>owned(s,side,id)).reduce((v,id)=>v+D.nodes[id].income+specialtyIncome(s,side,id),0);return total+(s.hq[side]&&owned(s,side,s.hq[side])?200:0);}
function income(s,side){let rate=s.config.economy==='hybrid'?.5:s.config.economy==='turn'?1:0;let value=Math.floor(incomeValue(s,side)*rate);s.credits[side]+=value;if(value)log(s,`${side===s.player?'You':'Enemy'} collected ${value} CR.`);}
function fleetCost(s,side){let base=s.fleets.filter(f=>f.side===side).length*1000;let discount=s.config.specialties?Math.min(.25,(owned(s,side,'geo')?.15:0)+(owned(s,side,'fon')?.20:0)):0;return Math.round(base*(1-discount));}
function canBuild(s,side,id){return owned(s,side,id)&&!s.fleets.some(f=>f.at===id)&&s.credits[side]>=fleetCost(s,side);}
function build(s,side,id){if(s.pending||s.winner!==null||s.turn!==side||!canBuild(s,side,id))return false;let cost=fleetCost(s,side);s.credits[side]-=cost;let f={id:s.nextId++,side,at:id};s.fleets.push(f);log(s,`${side===s.player?'You':'Enemy'} constructed ${fleetName028(f)} at ${D.nodes[id].name} (${cost} CR).`);return true;}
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
 ensureStrategy(s);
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
 let {cost}=S.price(s,side,id);s.credits[side]-=cost;s.inventory[side].push(id);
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
  s.inventory[side].splice(s.inventory[side].indexOf(id),1);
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
 options.sort((a,b)=>(b.modes.length/(b.cost||1))-(a.modes.length/(a.cost||1))||a.cost-b.cost);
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
function capture(s,id,side,combat=false){let prior=s.ownership[id],neutralReward=combat&&prior===-1&&hasSpecialty(s,side,'ryl');s.ownership[id]=side;log(s,`${D.nodes[id].name} captured by ${side===s.player?'you':'enemy'}.`);if(neutralReward)receive(s,side,150,'Liberation Forces reward');if((prior===0||prior===1)&&s.hq[prior]===id){s.hq[prior]=null;log(s,`${prior===s.player?'Your':'Enemy'} headquarters lost at ${D.nodes[id].name}.`);if(s.config.victory==='hq')s.winner=side;}clearExpiredOperations(s);}
function remove(s,id){let f=s.fleets.find(x=>x.id===id);if(!f)return;const salvage=hasSpecialty(s,f.side,'jak')&&s.fleets.some(x=>x.side===f.side&&x.id!==id);s.fleets=s.fleets.filter(x=>x.id!==id);s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)} destroyed at ${D.nodes[f.at].name}.`);if(salvage)receive(s,f.side,200,'Salvage Operations reward');}
function replace(s,side){if(s.fleets.some(f=>f.side===side)||s.winner!==null)return;let at=Object.keys(s.ownership).find(id=>owned(s,side,id)&&!s.fleets.some(f=>f.at===id));if(at){s.fleets.push({id:s.nextId++,side,at});log(s,`${side===s.player?'Your':'Enemy'} free replacement fleet at ${D.nodes[at].name}.`);}}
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
  }else remove(s,loserId);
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
 if(classicIncome&&s.config.economy==='classic')for(let i of [0,1]){let value=incomeValue(s,i);s.credits[i]+=value;if(value)log(s,`${i===s.player?'You':'Enemy'} collected ${value} CR territorial income.`);}
}
function resolve(s,attackerWins,sim=false){
 ensureSupply(s);const b=s.pending;if(!b||b.bonusState.status!=='committed')return false;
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
function simulate(s){ensureSupply(s);if(!s.pending||s.pending.bonusState.status!=='committed')return false;return resolve(s,Math.random()<simulatedChance(s),true);}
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
function relocateHQ(s,side,id){if(!canRelocateHQ(s,side,id))return false;s.credits[side]-=HQ_COST;s.hq[side]=id;log(s,`${side===s.player?'You':'Enemy'} established a headquarters at ${D.nodes[id].name} for ${HQ_COST} CR.`);return true;}
function receive(s,side,amount,reason){if(side<0||!amount)return;s.credits[side]+=amount;log(s,`${side===s.player?'You':'Enemy'} received ${amount} CR ${reason}.`);}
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
 if(op.steal){const amount=Math.min(op.steal,s.credits[other]);s.credits[other]-=amount;operationCredits(s,side,amount,'convoy interception reward');if(amount)log(s,`${other===s.player?'You':'Enemy'} lost ${amount} CR to convoy interception.`);}
 if(op.bonus){
  const options=bonusCatalog(s,side).filter(x=>x.available).map(x=>x.id);
  const id=op.bonus==='random'?rand(options):op.bonus;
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
// Stable one-step move forecast, used by real AI and re-evaluated if the board changes.
function optionNoise(s,f,at){let hash=(s.round*7919+f.id*131+f.side*977)>>>0;for(const c of at)hash=(Math.imul(hash^c.charCodeAt(0),2654435761))>>>0;return (hash%1000)/1000*(s.config.strategic==='Rookie'?70:15);}
function plannedAction(s,side,allowIntel=true){
 const targets=Object.keys(s.ownership).filter(id=>!owned(s,side,id)),options=[],op=s.operations?.[side];
 const forecast=allowIntel&&side!==s.player&&canSeePlan(s,side)?plannedAction(s,s.player,false):null;
 for(const f of s.fleets.filter(x=>x.side===side)){
  if(op&&op.at===f.at&&s.round<op.expires&&owned(s,side,op.at)&&!s.fleets.some(x=>x.at===f.at&&x.side!==side))options.push({f,at:f.at,operation:true,score:145});
  if(s.sieges.some(x=>x.fleet===f.id))options.push({f,at:f.at,score:110,siege:true});
  for(const at of adjacent(s,f.at)){
   if(s.fleets.some(x=>x.side===side&&x.at===at))continue;
   let n=D.nodes[at],enemy=s.fleets.some(x=>x.side!==side&&x.at===at),hostile=owned(s,1-side,at),neutral=s.ownership[at]===-1,p=s.config.personality;
   let score=(enemy?45:0)+(hostile?60:0)+(neutral?55:0)+(hostile||neutral?(n.income||0)/10:0)-distance(s,at,targets)*12+(distance(s,f.at,targets)-distance(s,at,targets))*18;
   if(p==='aggressive'&&enemy)score+=30;if(p==='expansionist'&&neutral)score+=30;if(p==='defensive'&&enemy)score+=15;
   if(op&&distance(s,at,[op.at])<distance(s,f.at,[op.at]))score+=28;
   if(forecast?.at===at)score+=10;
   score+=optionNoise(s,f,at);options.push({f,at,score});
  }
 }
 return options.sort((a,b)=>b.score-a.score)[0]||null;
}
function enemyPlan(s){if(!canSeePlan(s,s.player))return null;const a=plannedAction(s,1-s.player);return a?{fleet:a.f.id,from:a.f.at,at:a.at,kind:a.operation?'operation':a.siege?'invasion':'move'}:{kind:'hold'};}
function ai(s){
 const side=1-s.player;if(s.turn!==side||s.pending||s.winner!==null)return;
 if(!s.hq[side]&&s.credits[side]>=HQ_COST){const sites=Object.keys(s.ownership).filter(id=>owned(s,side,id)).sort((a,b)=>D.nodes[b].income-D.nodes[a].income);if(sites.length)relocateHQ(s,side,sites[0]);}
 let sites=Object.keys(s.ownership).filter(id=>canBuild(s,side,id));if(s.fleets.filter(f=>f.side===side).length<3&&sites.length&&s.credits[side]>=fleetCost(s,side)+300)build(s,side,rand(sites));
 let a=plannedAction(s,side);if(a){autoBuyBonus(s,side,a);if(a.operation)launchOperation(s,side,a.f.id);else if(a.siege)invade(s,a.f.id);else move(s,a.f.id,a.at);}else log(s,'Enemy fleet holds position: no legal move.');
 while(s.pending&&s.pending.defender===-1&&s.winner===null){if(s.pending.bonusState.status==='select')commitBattle(s,null);if(!simulate(s))break;}
}
function endTurn(s){
 ensureSupply(s);if(s.pending||s.winner!==null)return false;
 if(s.turn===s.player){log(s,'You ended your turn.');s.turn=1-s.player;s.moved=false;income(s,s.turn);scheduleOperation(s,s.turn);ai(s);if(s.pending)return true;}
 if(s.turn!==s.player){log(s,'Enemy ended its turn.');s.round++;checkWin(s);if(s.winner!==null)return true;s.turn=s.player;s.moved=false;income(s,s.player);scheduleOperation(s,s.player);}return true;
}
return {newGame,graph,adjacent,incomeValue,fleetCost,canBuild,build,move,invade,resolve,simulate,endTurn,briefing,baseline,checkWin,ensureSupply,bonusCatalog,canBuyBonus,buyBonus,battleBonusOptions,commitBattle,simulatedChance,HQ_COST,OPS,operationSettings,operationsEnabled,canOperation,launchOperation,scheduleOperation,canRelocateHQ,relocateHQ,specialtyInfo,hasSpecialty,enemyPlan,enemyInventory,canSeePlan,canSeeInventory,skipBoarding};})();
if(typeof module!=='undefined')module.exports=GC;
