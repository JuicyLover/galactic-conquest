const assert=require('node:assert/strict'),S=require('./storage10'),G=require('./engine');
function storage(){const map=new Map();return {map,getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,String(v)),removeItem:k=>map.delete(k)}}
const k=S.TEST_KEY,b=k+'-recovery',m=storage();let j=S.open(m);
assert.deepEqual(j.data,{});assert(!j.recovery);let a=G.newGame({scope:'cw',faction:'rep',seed:15}),collection={'123':a};
assert(j.write(collection).ok);const original=m.getItem(k);
a.name='Second name';assert(j.write(collection).ok);assert.equal(m.getItem(b),original);
assert(j.write(collection).unchanged);assert.equal(S.open(m).data['123'].name,'Second name');
const separate=S.open(m,S.LIVE_KEY);assert.deepEqual(separate.data,{});assert(separate.write({'999':G.newGame({seed:9})}).ok);assert.equal(S.open(m).data['123'].name,'Second name');
m.setItem(k,'{bad');j=S.open(m);assert(j.recovery&&j.hasPrevious);assert.equal(j.data['123'].name,'New campaign');assert(!j.write(j.data).ok);assert.equal(m.getItem(k),'{bad');assert(j.write(j.data,{restore:true}).ok);assert.equal(S.open(m).data['123'].name,'New campaign');
let j2=S.open(m);j.data['123'].name='Tab 1 change';assert(j.write(j.data).ok);j2.data['123'].name='Tab 2 change';assert(!j2.write(j2.data).ok);assert.equal(S.open(m).data['123'].name,'Tab 1 change');
const old=m.getItem(k);let broken={getItem:m.getItem,setItem:()=>{throw Error('quota')}};let q=S.open(broken);q.data['123'].name='Not saved';assert(!q.write(q.data).ok);assert.equal(m.getItem(k),old);
let unavailable=S.open({getItem(){throw Error('blocked')},setItem(){throw Error('blocked')}});assert(unavailable.blocked&&!unavailable.recovery);assert(!unavailable.write({}).ok);
const bad=storage();bad.setItem(k,'not JSON');let recover=S.open(bad);assert(recover.recovery&&!recover.hasPrevious);assert(!recover.write({}).ok);assert.equal(bad.getItem(k),'not JSON');assert(recover.write({},{restore:true}).ok);
assert.throws(()=>S.parse('{"__proto__":{}}'));assert.throws(()=>S.parse('[]'));assert.throws(()=>S.parse('{"a":null}'));
console.log('PASS: local save journaling, recovery confirmation, quota failure, simultaneous-tab protection, channel isolation, invalid collection rejection, unchanged-save suppression');
