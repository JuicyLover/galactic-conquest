const vm=require('node:vm'),fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const script=fs.readFileSync(path.join(__dirname,'sw.js'),'utf8');
function harness(scope,stash=new Map()){
 const listeners={},flags={claim:0,skip:0,offline:false,fail:null};
 const cacheStore={keys:async()=>[...stash.keys()],delete:async k=>stash.delete(k),open:async k=>{if(!stash.has(k))stash.set(k,new Map());const m=stash.get(k);return {addAll:async reqs=>{for(const r of reqs){const u=new URL(r.url);const filename=u.pathname.slice(new URL(scope).pathname.length);assert(fs.existsSync(path.join(__dirname,filename)),filename);if(flags.fail===filename)throw Error('failed precache');m.set(r.url,'cached:'+filename)}},match:async k=>m.get(typeof k==='string'?k:k.url)}}};
 const self={registration:{scope},clients:{claim:async()=>{flags.claim++}},skipWaiting:async()=>{flags.skip++},addEventListener:(k,fn)=>listeners[k]=fn};
 const ctx=vm.createContext({self,caches:cacheStore,URL,Request,fetch:async r=>{if(flags.offline)throw Error('offline');return 'network:'+r.url}});
 vm.runInContext(script,ctx);
 const send=async(k,ev={})=>{let promise;listeners[k]({...ev,waitUntil:p=>promise=p,respondWith:p=>promise=p});return await promise};
 return {send,flags,stash,cache:'gc-v1-live-1:'+encodeURIComponent(scope),scope};
}
(async()=>{
 const scope='https://example.test/galactic-conquest/',testScope=scope+'test/',shared=new Map();
 const live=harness(scope,shared),test=harness(testScope,shared);
 await live.send('install');await test.send('install');assert.equal(shared.get(live.cache).size,13);assert.equal(shared.get(test.cache).size,13);assert.equal(live.flags.skip,0);
 shared.set('gc-v1-rc0:'+encodeURIComponent(scope),new Map());shared.set('gc-v05-test-1',new Map());shared.set('unrelated-app',new Map());
 await live.send('activate');assert.equal(live.flags.claim,1);assert(!shared.has('gc-v1-rc0:'+encodeURIComponent(scope)));assert(shared.has(test.cache));assert(shared.has('unrelated-app'));assert(shared.has('gc-v05-test-1'));
 live.flags.offline=true;
 const req=(u,mode='cors',method='GET')=>({url:u,mode,method});
 assert.equal(await live.send('fetch',{request:req(scope,'navigate')}),'cached:index.html');
 assert.equal(await live.send('fetch',{request:req(scope+'index.html?v=7','navigate')}),'cached:index.html');
 assert.equal(await live.send('fetch',{request:req(scope+'engine.js')}),'cached:engine.js');
 assert.equal(await live.send('fetch',{request:req(testScope,'navigate')}),undefined);
 assert.equal(await live.send('fetch',{request:req(testScope+'engine.js')}),undefined);
 assert.equal(await live.send('fetch',{request:req(scope+'not-in-shell.json')}),undefined);
 assert.equal(await live.send('fetch',{request:req(scope+'index.html','cors','POST')}),undefined);
 await live.send('message',{data:{type:'OTHER'}});assert.equal(live.flags.skip,0);
 await live.send('message',{data:{type:'ACTIVATE_RELEASE'}});assert.equal(live.flags.skip,1);
 const fail=harness('https://example.test/failure/',shared);fail.flags.fail='storage10.js';await assert.rejects(fail.send('install'));assert(!shared.has(fail.cache));assert(shared.has(live.cache));
 console.log('PASS: complete 13-file precache, offline navigation/assets, scope isolation, failed-install rollback, explicit activation, unrelated cache preservation');
})().catch(e=>{console.error(e);process.exitCode=1});
