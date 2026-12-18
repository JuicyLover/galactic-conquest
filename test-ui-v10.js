const fs=require('node:fs'),path=require('node:path'),vm=require('node:vm'),assert=require('node:assert/strict');
const read=n=>fs.readFileSync(path.join(__dirname,n),'utf8'),html=read('index.html'),app={innerHTML:'',classList:{add(){},remove(){}}},store=new Map(),alerts=[],confirms=[],homeButton={disabled:false};
const document={getElementById(id){return id==='app'?app:id==='homeBtn'?homeButton:null},querySelector(){return null},createElement(){return {className:'',textContent:''}}};
const c=vm.createContext({console,document,localStorage:{getItem:k=>store.get(k)??null,setItem:(k,v)=>store.set(k,String(v))},alert:x=>alerts.push(x),confirm:x=>{confirms.push(x);return true},matchMedia:()=>({matches:true})});
for(const f of ['data.js','supply.js','engine.js','storage10.js'])vm.runInContext(read(f),c);
vm.runInContext([...html.matchAll(/<script>([\s\S]*?)<\/script>/g)][0][1],c);vm.runInContext(read('v02.js'),c);
const run=x=>vm.runInContext(x,c),has=(str,term)=>assert(str.includes(term),term);
(async()=>{
 run('home()');for(const term of ['Campaign Command','＋ New campaign','How to play','Import a saved campaign','Install guide'])has(app.innerHTML,term);
 for(const term of ['Quick start','Console battle setup','Military bonus catalog','Planetary specialties','Special operations','Saving, PINs &amp; recovery','Install &amp; offline access','About, releases &amp; privacy','Cloning Facilities','Garrison','Supply Depot Raid','1,000 CR','Battlefront II (2017)'])has(run('guideMarkup10()'),term);
 run("state=GC.newGame({scope:'cw',faction:'rep',seed:1});slot='123';fleet=1;selected='kam';tab='map';render()");
 const before=run('JSON.stringify(state.credits)');assert(!run('canUndo10()'));await run("doMove('ej')");assert(run('canUndo10()'));has(app.innerHTML,'Undo peaceful fleet move');assert.equal(run("state.fleets.find(f=>f.id===1).at"),'ej');
 run('undoPeaceful10()');assert(!run('canUndo10()'));assert.equal(run("state.fleets.find(f=>f.id===1).at"),'kam');assert.equal(run('state.moved'),false);assert.equal(run('JSON.stringify(state.credits)'),before);
 await run("doMove('ej')");assert(run('canUndo10()'));run("GC.buyBonus(state,0,'garrison');render()");assert(!run('canUndo10()'));
 run("state.moved=false;state.fleets[0].at='sj';");await run("doMove('geo')");assert(run('state.pending!==null'));assert(!run('canUndo10()'));has(app.innerHTML,'Select military bonus');
 run("GC.commitBattle(state,null);result(true)");assert(confirms.at(-1).includes('VICTORY')&&confirms.at(-1).includes('permanent'));
 run("if(state.pending){GC.commitBattle(state,null);result(true)}state.winner=state.player;render()");has(app.innerHTML,'GALACTIC VICTORY');has(app.innerHTML,'Final campaign result');has(app.innerHTML,'Campaign statistics');
 run("home();state=GC.newGame({scope:'cw',faction:'rep',seed:13});slot='456';fleet=1;selected='kam';state.log=Array.from({length:180},(_,i)=>({round:1,msg:'Event '+i}));tab='map';render()");
 has(app.innerHTML,'Show earlier actions');assert(!app.innerHTML.includes('Event 179'));run('moreReport10()');has(app.innerHTML,'Event 179');
 run("tab='intel';render()");has(app.innerHTML,'Show earlier campaign events');assert(!app.innerHTML.includes('Event 179'));run('moreHistory10()');has(app.innerHTML,'Event 179');
 run("state.fleets=state.fleets.filter(f=>f.side!==state.player);for(const id in state.ownership)if(state.ownership[id]===state.player)state.ownership[id]=-1;state.hq[state.player]=null;render()");has(app.innerHTML,'Concede campaign');run('concede10()');has(app.innerHTML,'CAMPAIGN DEFEAT');
 run("home();localStorage.setItem(GC_STORAGE.LIVE_KEY,'invalid');journal10=GC_STORAGE.open(localStorage,GC_STORAGE.LIVE_KEY);saves=journal10.data;saveWarning10=journal10.warning;home()");
 has(app.innerHTML,'Campaign recovery');assert(!app.innerHTML.includes('New campaign'));run('restoreLocal10()');assert(!run('journal10.recovery'));has(app.innerHTML,'Campaign Command');
 has(html,'LIVE <span>·</span> V1.0');has(html,'icon-180.png');has(html,'storage10.js');
 const m=JSON.parse(read('manifest.webmanifest'));for(const i of m.icons){assert(fs.existsSync(path.join(__dirname,i.src)),i.src)}
 console.log('PASS: command menu, guide, safe undo, irreversible battle confirmation, final outcome, long-log paging, surrender from elimination, recovery UX, version and icon markup');
})().catch(e=>{console.error(e);process.exitCode=1});
