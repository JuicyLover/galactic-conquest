const assert=require('node:assert/strict'),fs=require('node:fs'),path=require('node:path'),S=require('./storage10');
const read=p=>fs.readFileSync(path.join(__dirname,p),'utf8');
const runtime=['index.html','data.js','engine.js','supply.js','storage10.js','v02.js','v02.css','sw.js','manifest.webmanifest','icon.svg','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png'];
for(const f of runtime){assert(fs.existsSync(path.join(__dirname,f)));assert(fs.existsSync(path.join(__dirname,'test',f)))}
for(const f of ['data.js','engine.js','supply.js','storage10.js','v02.css','icon.svg','icon-180.png','icon-192.png','icon-512.png','icon-maskable.png'])assert(fs.readFileSync(path.join(__dirname,f)).equals(fs.readFileSync(path.join(__dirname,'test',f))),f)
assert(read('index.html').includes("CHANNEL10='LIVE'"));assert(read('test/index.html').includes("CHANNEL10='TEST'"));assert(read('index.html').includes('LIVE <span>·</span> V1.0'));assert(read('test/index.html').includes('TEST <span>·</span> V1.0-RC1'));
assert(read('sw.js').includes('gc-v1-live-1:'));assert(read('test/sw.js').includes('gc-v1-rc1:'));assert(read('v02.js').includes('gc-v1-live-1:'));assert(read('test/v02.js').includes('gc-v1-rc1:'));
assert.notEqual(S.LIVE_KEY,S.TEST_KEY);assert.equal(S.TEST_KEY,'gc-v01-saves');assert.equal(S.LIVE_KEY,'gc-v1-live-saves');
let main=JSON.parse(read('manifest.webmanifest')),test=JSON.parse(read('test/manifest.webmanifest'));assert.notEqual(main.short_name,test.short_name);assert.equal(main.start_url,'./index.html');assert.equal(test.start_url,'./index.html');
console.log('PASS: LIVE and TEST labels, distinct save keys, distinct caches and install names, identical game engine and asset bytes, complete dual runtime');
