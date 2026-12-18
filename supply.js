/* V0.3 military supply rules. All effects are discrete menu steps, not invented console options. */
const GC_SUPPLY=(()=>{
 const D=typeof GC_DATA!=='undefined'?GC_DATA:require('./data.js');
 const CAPACITY=3, TERRITORIAL=['sup','attack','defend','team','space'];
 const allArcade=['team','on','space','son'], groundArcade=['team','on'], instant=['sup','attack','defend'];
 // p = console player's side; e = opposing side. An absent modifier is not playable.
 const R={energy:{},garrison:{},supplies:{},recon:{},tactical:{},elite:{},armor:{},shield:{},blasters:{},sabotage:{},jammer:{},leader:{}};
 const put=(id,modes,p,e)=>{for(const m of modes)R[id][m]={p:p||[],e:e||[]}};
 put('energy',allArcade,[['Ability Recharge',1]],[['Ability Recharge',-1]]);
 put('garrison',['sup'],[['Friendly AI Count',4]],[['Enemy AI Count',4]]);
 put('garrison',['team','space'],[['Player Team Size',1]],[['Enemy Team Size',1]]);
 put('supplies',instant,[['Battle Points',1]],[['Battle Points',-1]]);
 put('recon',groundArcade,[['Minimap',1]],[['Minimap',-1]]);
 put('tactical',['on','son'],[['Elimination Bonus',1]],[['Elimination Bonus',-1]]);
 put('elite',['sup'],[['Friendly Reinforcement Count',4]],[['Enemy Reinforcement Count',4]]);
 put('elite',['attack','defend'],[['Friendly Reinforcement Count',4]],[]);
 put('armor',['sup'],[['Friendly Vehicle Count',1]],[['Enemy Vehicle Count',1]]);
 put('shield',['team'],[['Player Health',1]],[['AI Health',1]]);
 put('shield',['on'],[['Player Health',1]],[['Enemy Health',1]]);
 put('blasters',['team'],[['AI Health',-1]],[['Player Health',-1]]);
 put('blasters',['on'],[['Enemy Health',-1]],[['Player Health',-1]]);
 put('sabotage',['sup'],[['Enemy Vehicle Count',-1]],[['Friendly Vehicle Count',-1]]);
 put('sabotage',['attack','defend'],[['Enemy Vehicles',1]],[]);
 put('sabotage',['team','space'],[['Enemy Team Size',-1]],[['Player Team Size',-1]]);
 put('sabotage',['on'],[['Onslaught Intensity',-1]],[['Onslaught Intensity',1]]);
 for(const m of Object.keys(D.modes)){
  const key=Object.hasOwn(D.settings[m],'AI Difficulty')?'AI Difficulty':'Enemy Difficulty';
  put('jammer',[m],[[key,-1]],[[key,1]]);
 }
 put('leader',['sup'],[['Friendly Hero Count',1]],[['Enemy Hero Count',1]]);
 put('leader',['attack','defend'],[['Friendly Hero Count',1]],[]);
 put('leader',allArcade,[['Play As',1]],[]); // no independent enemy hero setting
 const ordering={'Minimap':['Off','Radar','Precise'],'Player Health':['One Hit','Half','Default','Double'],'AI Health':['One Hit','Weak','Default','Tough'],'Enemy Health':['One Hit','Weak','Default','Tough']};
 const rules=(id,mode,role)=>R[id]?.[mode]?.[role]||[];
 function apply(mode,base,player=null,enemy=null){
  const settings={...base}, changes=[],countered=[], steps={};
  for(const [id,role] of [[player,'p'],[enemy,'e']]){
   for(const [key,delta] of rules(id,mode,role)){
    const allowed=ordering[key]||D.settings[mode]?.[key];
    if(!allowed||!Object.hasOwn(base,key)||!allowed.includes(base[key]))continue;
    const idx=allowed.indexOf(base[key]);
    if(Math.min(allowed.length-1,Math.max(0,idx+delta))===idx)continue;
    (steps[key]??=[]).push(delta);
   }
  }
  for(const [key,ds] of Object.entries(steps)){
   const allowed=ordering[key]||D.settings[mode][key],idx=allowed.indexOf(base[key]);
   const value=allowed[Math.max(0,Math.min(allowed.length-1,idx+ds.reduce((a,b)=>a+b,0)))];
   settings[key]=value;
   if(value!==base[key])changes.push({key,from:base[key],to:value});
   else if(ds.length>1)countered.push(key);
  }
  return {settings,changes,countered};
 }
 function applicable(id,mode,base,role='p'){
  if(!id||!D.bonuses[id]||!D.settings[mode]||!base)return false;
  return apply(mode,base,role==='p'?id:null,role==='e'?id:null).changes.length>0;
 }
 const descriptions={
 energy:'Speeds up ability recharge in Arcade.',
 garrison:'Adds friendly troops or starfighters to your team.',
 supplies:'Earn Battle Points faster in Instant Action.',
 recon:'Switches the ground Arcade minimap to Precise.',
 tactical:'Adds extra time per elimination in Onslaught (operations pending).',
 elite:'Increases friendly reinforcement availability in Instant Action.',
 armor:'Adds a friendly vehicle in Supremacy.',
 shield:'Increases your health in ground Arcade.',
 blasters:'Reduces AI or enemy health in ground Arcade.',
 sabotage:'Cuts enemy vehicles or team size; lowers Onslaught intensity.',
 jammer:'Lowers console AI difficulty by one tier.',
 leader:'Unlocks an extra hero in Instant Action or unrestricted unit selection in Arcade.'
 };
 const modeNames={sup:'Supremacy',attack:'Attack',defend:'Defend',team:'Team Battle',on:'Onslaught',space:'Starfighter Team Battle',son:'Starfighter Onslaught'};
 // Only the approved bonus-related specialty discounts are activated here. Other specialties remain V0.4.
 const specialtyDiscounts={shield:['fel',25],elite:['kash',25],garrison:['kam',25],sabotage:['end',25],supplies:['bes',20],blasters:['bes',20],leader:['aja',25],jammer:['sta',25],energy:['unk',25]};
 function price(s,side,id){
  const base=D.bonuses[id]?.[1];if(!base)return null;
  let discount=0,sources=[];
  if(s.config.specialties){
   const d=specialtyDiscounts[id];
   if(d&&s.ownership[d[0]]===side){discount+=d[1];sources.push(D.nodes[d[0]].name)}
   if(s.ownership.tat===side){discount+=10;sources.push(D.nodes.tat.name)}
  }
  discount=Math.min(discount,30);
  return {cost:Math.max(1,Math.round(base*(100-discount)/100)),base,discount,sources};
 }
 return {CAPACITY,TERRITORIAL,R,apply,applicable,descriptions,modeNames,price};
})();
if(typeof module!=='undefined')module.exports=GC_SUPPLY;
