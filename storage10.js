// V1.0 local storage journal. The TEST key remains the V0.1–V0.5 key.
// The future LIVE build must use a separate key; no cross-channel writes.
const GC_STORAGE=(()=>{
 const TEST_KEY='gc-v01-saves',LIVE_KEY='gc-v1-live-saves';
 const plain=x=>x&&typeof x==='object'&&!Array.isArray(x)&&Object.getPrototypeOf(x)===Object.prototype;
 function parse(raw){if(raw===null||raw===undefined)return {};let x=JSON.parse(raw);if(!plain(x)||Object.keys(x).some(k=>['__proto__','constructor','prototype'].includes(k))||Object.values(x).some(v=>!plain(v)))throw Error('Invalid save collection');return x}
 function open(storage,key=TEST_KEY){
  const backupKey=key+'-recovery';let data={},last=null,problem=null,previous=null,raw=null,blocked=false;
  try{raw=storage.getItem(key);data=parse(raw);last=raw}catch(e){
   problem='Saved campaign list could not be read.';
   try{previous=storage.getItem(backupKey);if(previous!==null){data=parse(previous);problem='Saved campaign list is damaged. A previous local snapshot is available.'}else if(raw===null){blocked=true;problem='Browser storage is unavailable. Export campaigns before leaving.'}}catch(e2){previous=null;blocked=raw===null;problem=blocked?'Browser storage is unavailable. Export campaigns before leaving.':'Saved campaign list is damaged and no recovery snapshot could be read.'}
  }
  let recovery=!!problem&&!blocked,warning=problem;
  function write(collection,{restore=false}={}){
   if(recovery&&!restore)return {ok:false,error:warning,recovery:true};
   let text;try{text=JSON.stringify(collection);parse(text)}catch(e){return {ok:false,error:'Campaign data could not be serialized.'}}
   if(!recovery&&text===last){warning=null;return {ok:true,unchanged:true}}
   try{
    // Confirmed recovery writes only after the user requests it. Preserve the previous snapshot during recovery.
    const current=storage.getItem(key);let prior=null;try{if(current!==null){parse(current);prior=current}}catch{}
    if(!recovery&&current!==last)return {ok:false,error:'Another tab changed your saved campaigns. Export your current campaign, then reload to avoid overwriting it.'};
    storage.setItem(key,text);last=text;data=collection;recovery=false;blocked=false;warning=null;let backupSaved=false;
    // Main write is always first. A bounded, best-effort previous generation does not jeopardize it.
    if(prior!==null&&prior!==text&&prior.length<=400000){try{storage.setItem(backupKey,prior);backupSaved=true}catch{}}
    return {ok:true,backupSaved};
   }catch(e){warning='Could not save to this browser. Export your campaign now to avoid losing changes.';return {ok:false,error:warning}}
  }
  return {get data(){return data},get recovery(){return recovery},get hasPrevious(){return previous!==null},get warning(){return warning},get blocked(){return blocked},get raw(){return raw},write};
 }
 return {TEST_KEY,LIVE_KEY,open,parse};
})();
if(typeof module!=='undefined')module.exports=GC_STORAGE;
