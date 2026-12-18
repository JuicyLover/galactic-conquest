const GC = (()=>{
const D=typeof GC_DATA!=='undefined'?GC_DATA:require('./data.js');
const S=typeof GC_SUPPLY!=='undefined'?GC_SUPPLY:require('./supply.js');
const clone=o=>JSON.parse(JSON.stringify(o)); const rand=a=>a[Math.floor(Math.random()*a.length)];
function graph(scope){let nodes=Object.values(D.nodes).filter(n=>scope==='all'||n.era===scope);let edges=Object.entries(D.routes).filter(([k])=>scope==='all'||k===scope).flatMap(([,v])=>v);return {nodes,edges};}
function adjacent(s,id){return s.edges.flatMap(([a,b])=>a===id?[b]:b===id?[a]:[]);}
function faction(era,side){return Object.keys(D.factions).find(k=>D.factions[k][1]===era&&D.factions[k][2]===side);}
function newGame(o={}){let scope=o.scope||'cw',era=scope==='all'?(D.factions[o.faction]?.[1]||'cw'):scope,player=D.factions[o.faction]?.[2]??0, g=graph(scope);let config={scope,faction:faction(era,player),scenario:'classic',preference:'hybrid',invasion:'staged',neutral:'local',economy:'hybrid',difficulty:'Normal',strategic:'Normal',personality:'balanced',victory:'total',turnLimit:30,specialties:true,enabled:Object.keys(D.modes),...o};config.faction=faction(era,player);if(!config.enabled.length)throw Error('Enable at least one mode.');let ownership=Object.fromEntries(g.nodes.filter(n=>!n.junction).map(n=>[n.id,n.owner]));let hq=[...D.hq[era]];if(config.scenario==='expansion'||config.scenario==='odds'){for(let id in ownership)ownership[id]=config.scenario==='expansion'?-1:1-player;hq.forEach((id,i)=>ownership[id]=i);}if(config.scenario==='random'){let ids=Object.keys(ownership).filter(id=>!hq.includes(id)).sort(()=>Math.random()-.5);hq.forEach((id,i)=>ownership[id]=i);ids.forEach((id,i)=>ownership[id]=i%2);}let s={version:1,name:config.name||'New campaign',config,player,round:1,turn:player,phase:'command',moved:false,credits:[1000,1000],hq,ownership,edges:g.edges,ids:g.nodes.map(n=>n.id),fleets:hq.map((at,side)=>({id:side+1,side,at})),nextId:3,pending:null,sieges:[],inventory:[[],[]],log:[],stats:{wins:0,losses:0,simulated:0},winner:null}; log(s,'Campaign begun.'); income(s,player);return s;}
function log(s,msg){s.log.unshift({round:s.round,msg});}
function fleetName028(f){return typeof f.name==='string'&&f.name.trim()?f.name.trim():'Fleet #'+f.id;}
function owned(s,side,id){return s.ownership[id]===side;}
function incomeValue(s,side){let total=Object.keys(s.ownership).filter(id=>owned(s,side,id)).reduce((v,id)=>v+D.nodes[id].income+(s.config.specialties?(id==='nab'?75:id==='kes'?100:0):0),0);return total+(s.hq[side]&&owned(s,side,s.hq[side])?200:0);}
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
 if(!Array.isArray(s.inventory)||s.inventory.length!==2)s.inventory=[[],[]];
 for(let side of [0,1]){let a=s.inventory[side];if(!Array.isArray(a))s.inventory[side]=[];else if(a.length>S.CAPACITY||a.some(id=>!Object.hasOwn(D.bonuses,id)))s.inventory[side]=a.filter(id=>Object.hasOwn(D.bonuses,id)).slice(0,S.CAPACITY)}
 if(s.pending&&!s.pending.bonusState)s.pending.bonusState={status:'committed',legacy:true,player:null,enemy:null,changes:[],countered:[]};
 return s;
}
function bonusCatalog(s,side=s.player){
 ensureSupply(s);
 const role=side===s.player?'p':'e';
 return Object.entries(D.bonuses).map(([id,[name]])=>{
  const modes=S.TERRITORIAL.filter(m=>s.config.enabled.includes(m)&&S.applicable(id,m,baseline(m,s.config.difficulty),role));
  const allModes=Object.keys(S.R[id]).filter(m=>S.R[id][m][role].length>0);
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
 return {status:'select',enemyPlanned:options.sort((a,b)=>D.bonuses[b][1]-D.bonuses[a][1])[0]||null};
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
 let chance=b.defender===-1?(s.config.neutral==='local'?.8:.6):.5;
 const committed=b.bonusState;
 if(committed?.status==='committed'&&b.brief&&!committed.legacy){
  const attackerBonus=b.attacker===s.player?committed.player:committed.enemy;
  const defenderBonus=b.defender===-1?null:b.defender===s.player?committed.player:committed.enemy;
  // Only meaningful modifiers can be committed; equal investment cancels in abstract simulation.
  chance+= (attackerBonus? .08:0)-(defenderBonus? .08:0);
 }
 return Math.max(.05,Math.min(.95,chance));
}
function checkWin(s){let ids=Object.keys(s.ownership),counts=[0,1].map(i=>ids.filter(id=>owned(s,i,id)).length);for(let i of [0,1])if(counts[i]===ids.length||s.config.victory==='majority'&&counts[i]>=Math.ceil(ids.length*.75)||s.config.victory==='hq'&&s.hq[1-i]&&!owned(s,1-i,s.hq[1-i])){s.winner=i;return;}if(s.config.victory==='turn'&&s.config.turnLimit!=='unlimited'&&s.round>s.config.turnLimit){s.winner=counts[0]===counts[1]?(incomeValue(s,0)===incomeValue(s,1)?(s.credits[0]===s.credits[1]?'draw':s.credits[0]>s.credits[1]?0:1):incomeValue(s,0)>incomeValue(s,1)?0:1):counts[0]>counts[1]?0:1;}}
function capture(s,id,side){s.ownership[id]=side;log(s,`${D.nodes[id].name} captured by ${side===s.player?'you':'enemy'}.`);}
function remove(s,id){let f=s.fleets.find(x=>x.id===id);if(!f)return;s.fleets=s.fleets.filter(x=>x.id!==id);s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)} destroyed at ${D.nodes[f.at].name}.`);}
function replace(s,side){if(s.fleets.some(f=>f.side===side)||s.winner!==null)return;let at=Object.keys(s.ownership).find(id=>owned(s,side,id)&&!s.fleets.some(f=>f.at===id));if(at){s.fleets.push({id:s.nextId++,side,at});log(s,`${side===s.player?'Your':'Enemy'} free replacement fleet at ${D.nodes[at].name}.`);}}
function queue(s,b){let pending={...b,brief:briefing(s,b)};pending.bonusState=prepareBonusState(s,pending);s.pending=pending;s.phase='battle';log(s,`${b.attacker===s.player?'You':'Enemy'} initiated ${b.kind==='space'?'fleet':'planetary'} battle at ${D.nodes[b.at].name}.`);}
function move(s,id,to){if(s.phase!=='command'||s.moved||s.winner!==null)return false;let f=s.fleets.find(x=>x.id===id&&x.side===s.turn);if(!f||!adjacent(s,f.at).includes(to)||s.fleets.some(x=>x.side===f.side&&x.at===to))return false;let from=f.at;f.at=to;s.moved=true;s.lastMovement={id,side:f.side,from,to,round:s.round};s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)}: ${D.nodes[from].name} → ${D.nodes[to].name}.`);let foe=s.fleets.find(x=>x.side!==f.side&&x.at===to),owner=s.ownership[to];if(foe){queue(s,{kind:'space',at:to,attacker:f.side,defender:foe.side,attackFleet:id,defendFleet:foe.id});}else if(owner!==undefined&&owner!==f.side){if(owner===-1&&s.config.neutral==='unopposed'){capture(s,to,f.side);checkWin(s);}else queue(s,{kind:territorySpace(to)?'space':'ground',at:to,attacker:f.side,defender:owner,attackFleet:id,defendFleet:null});}return true;}
function territorySpace(id){return ['ryl','fon','dqa','unk'].includes(id);}
function invade(s,id){let f=s.fleets.find(x=>x.id===id&&x.side===s.turn);if(s.phase!=='command'||s.moved||!f||!s.sieges.some(x=>x.fleet===id)||s.ownership[f.at]===f.side)return false;s.moved=true;s.sieges=s.sieges.filter(x=>x.fleet!==id);log(s,`${f.side===s.player?'Your':'Enemy'} ${fleetName028(f)} launched invasion at ${D.nodes[f.at].name}.`);queue(s,{kind:'ground',at:f.at,attacker:f.side,defender:s.ownership[f.at],attackFleet:id,defendFleet:null});return true;}
function resolve(s,attackerWins,sim=false){ensureSupply(s);let b=s.pending;if(!b||b.bonusState.status!=='committed')return false;let win=attackerWins?b.attacker:b.defender,lose=attackerWins?b.defender:b.attacker;s.pending=null;s.phase='command';if(sim)s.stats.simulated++;else if(win===s.player)s.stats.wins++;else s.stats.losses++;let follow=false;if(attackerWins){if(b.defendFleet)remove(s,b.defendFleet);if(s.ownership[b.at]!==undefined&&s.ownership[b.at]!==b.attacker){if(b.kind==='space'&&b.defendFleet&&!territorySpace(b.at)&&s.config.invasion!=='classic'){if(s.config.invasion==='staged')follow=true;else s.sieges.push({fleet:b.attackFleet,at:b.at});}else capture(s,b.at,b.attacker);}}else remove(s,b.attackFleet);
if(s.config.economy!=='turn'){let reward=b.defender===-1?[200,0]:b.kind==='space'?[300,100]:[500,200];if(win>=0){s.credits[win]+=reward[0];if(reward[0])log(s,`${win===s.player?'You':'Enemy'} received ${reward[0]} CR battle reward.`);}if(lose>=0){s.credits[lose]+=reward[1];if(reward[1])log(s,`${lose===s.player?'You':'Enemy'} received ${reward[1]} CR battle reward.`);}if(s.config.economy==='classic')for(let i of [0,1]){let value=incomeValue(s,i);s.credits[i]+=value;if(value)log(s,`${i===s.player?'You':'Enemy'} collected ${value} CR territorial income.`);}}
log(s,`${D.nodes[b.at].name}: ${win===s.player?'victory':win===-1?'neutral resistance wins':'enemy victory'}${sim?' (simulated)':''}.`);checkWin(s);for(let i of [0,1])replace(s,i);if(follow&&s.winner===null)queue(s,{kind:'ground',at:b.at,attacker:b.attacker,defender:s.ownership[b.at],attackFleet:b.attackFleet,defendFleet:null});return true;}
function simulate(s){ensureSupply(s);if(!s.pending||s.pending.bonusState.status!=='committed')return false;return resolve(s,Math.random()<simulatedChance(s),true);}
function distance(s,start,targets){let q=[[start,0]],seen=new Set([start]);for(let [v,d] of q){if(targets.includes(v))return d;for(let x of adjacent(s,v))if(!seen.has(x)){seen.add(x);q.push([x,d+1]);}}return 99;}
function ai(s){let side=1-s.player;if(s.turn!==side||s.pending||s.winner!==null)return;let sites=Object.keys(s.ownership).filter(id=>canBuild(s,side,id));if(s.fleets.filter(f=>f.side===side).length<3&&sites.length&&s.credits[side]>=fleetCost(s,side)+300)build(s,side,rand(sites));let target=Object.keys(s.ownership).filter(id=>!owned(s,side,id)),options=[];for(let f of s.fleets.filter(x=>x.side===side)){if(s.sieges.some(x=>x.fleet===f.id))options.push({f,score:110,siege:true});for(let at of adjacent(s,f.at)){if(s.fleets.some(x=>x.side===side&&x.at===at))continue;let n=D.nodes[at],enemy=s.fleets.some(x=>x.side!==side&&x.at===at),hostile=s.ownership[at]===s.player,neutral=s.ownership[at]===-1;let p=s.config.personality;let score=(enemy?45:0)+(hostile?60:0)+(neutral?55:0)+(hostile||neutral?(n.income||0)/10:0)-distance(s,at,target)*12+(distance(s,f.at,target)-distance(s,at,target))*18; if(p==='aggressive'&&enemy)score+=30;if(p==='expansionist'&&neutral)score+=30;if(p==='defensive'&&enemy)score+=15;score+=Math.random()*(s.config.strategic==='Rookie'?70:15);options.push({f,at,score});}}options.sort((a,b)=>b.score-a.score);let a=options[0];if(a){autoBuyBonus(s,side,a);if(a.siege)invade(s,a.f.id);else move(s,a.f.id,a.at);}else log(s,'Enemy fleet holds position: no legal move.');while(s.pending&&s.pending.defender===-1&&s.winner===null){if(s.pending.bonusState.status==='select')commitBattle(s,null);if(!simulate(s))break;}}
function endTurn(s){ensureSupply(s);if(s.pending||s.winner!==null)return false;if(s.turn===s.player){log(s,'You ended your turn.');s.turn=1-s.player;s.moved=false;income(s,s.turn);ai(s);if(s.pending)return true;}if(s.turn!==s.player){log(s,'Enemy ended its turn.');s.round++;checkWin(s);if(s.winner!==null)return true;s.turn=s.player;s.moved=false;income(s,s.player);}return true;}
return {newGame,graph,adjacent,incomeValue,fleetCost,canBuild,build,move,invade,resolve,simulate,endTurn,briefing,baseline,checkWin,ensureSupply,bonusCatalog,canBuyBonus,buyBonus,battleBonusOptions,commitBattle,simulatedChance};})();
if(typeof module!=='undefined')module.exports=GC;
