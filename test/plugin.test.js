const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const vm = require('node:vm');
const { test } = require('node:test');
const root = path.join(__dirname, '..');
function server(archive) {
  const sent=[], files=new Map();
  if(archive) files.set(path.join(root,'maintctl-multilogin-events.json'),JSON.stringify(archive));
  const fakeFs={
    existsSync:p=>files.has(p),readFileSync(p){if(!files.has(p))throw Error('ENOENT');return files.get(p);},
    writeFileSync:(p,s)=>files.set(p,s),renameSync(a,b){files.set(b,files.get(a));files.delete(a);},unlinkSync:p=>files.delete(p)
  };
  const docs={mesh:[{_id:'mesh/test/a',name:'Salle A'}],sysinfo:[],node:[{_id:'node/test/a',name:'PC-01',meshid:'mesh/test/a',agent:{id:4},osdesc:'Windows 11'}]};
  const mesh={db:{GetAllType(type,cb){cb(null,docs[type]||[]);}},webserver:{wsagents:{'node/test/a':{send(s){sent.push(JSON.parse(s));}}}}};
  const sandbox={module:{exports:{}},__dirname:root,console,Buffer,Set,URL,process:{platform:'linux'},
    require:name=>name==='fs'?fakeFs:require(name),setInterval:()=>({unref(){}}),clearInterval(){},setTimeout:()=>({unref(){}}),clearTimeout(){}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'maintctl.js'),'utf8'),sandbox);
  const plugin=sandbox.module.exports.maintctl({parent:mesh});
  function request(action,query={}) {
    let code=200,result;
    const res={status(c){code=c;return this;},set(){return this;},send(data){result=JSON.parse(data);}};
    plugin.handleAdminReq({query:{action,...query},headers:{}},res,{name:'tester'});
    assert.ok(result,'request must produce a response');return {code,data:result};
  }
  return {request,plugin,sent,files};
}
test('removed exam and unknown HTTP actions return 404 without dispatch',()=>{
  const h=server();
  for(const action of ['examLock','examUnlock','examStatus','examLocksList','unknown']) {
    const r=h.request(action,{payload:JSON.stringify({nodes:['node/test/a']})});assert.equal(r.code,404);assert.match(r.data.error,/retirée/);
  }
  assert.equal(h.sent.length,0);
});
test('agent rejects removed exam commands without loading a process runner; ping remains available',()=>{
  const messages=[],loads=[];const sandbox={module:{exports:{}},process:{platform:'linux'},console,
    require(name){loads.push(name);if(name==='fs')return{readFileSync(){return '';},writeFileSync(){}};throw Error('unexpected module '+name);}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'modules_meshcore/maintctl.js'),'utf8'),sandbox);
  const run=action=>sandbox.module.exports.consoleaction({pluginaction:action,dispatchId:'test'},0,null,{SendCommand:m=>messages.push(m)});
  for(const action of ['examLock','examUnlock','examStatus']) {run(action);assert.equal(messages.at(-1).pluginaction,'unknownAction');assert.equal(messages.at(-1).ok,false);}
  assert.equal(run('ping'),'pong');assert.equal(messages.at(-1).pluginaction,'pong');assert.ok(loads.every(name=>name==='fs'));
});
test('cleanup still dispatches selected tasks, records offline hosts and accepts completion',()=>{
  const h=server();const r=h.request('run',{payload:JSON.stringify({nodes:['node/test/a','node/test/offline'],tasks:['temp'],profileDays:90})});
  assert.equal(r.code,200);assert.equal(r.data.dispatched,1);assert.equal(r.data.offline,1);
  assert.equal(h.sent[0].pluginaction,'clean');assert.deepEqual(h.sent[0].tasks,['temp']);
  h.plugin.serveraction({pluginaction:'cleanComplete',dispatchId:h.sent[0].dispatchId,ok:true,results:{temp:{ok:true,bytes:2048}}},{dbNodeKey:'node/test/a'});
  const run=h.request('runStatus',{runId:r.data.runId}).data;
  assert.equal(run.results['node/test/a'].status,'done');assert.equal(run.results['node/test/a'].totalBytes,2048);assert.equal(run.results['node/test/offline'].status,'offline');
  assert.equal(h.request('nodeHistory',{nodeId:'node/test/a',kind:'clean'}).data.runs.length,1);
});
test('invalid cleanup selections never dispatch work',()=>{
  const h=server();
  for(const payload of [{nodes:[],tasks:['temp']},{nodes:['node/test/a'],tasks:['examLock']}]) assert.equal(h.request('run',{payload:JSON.stringify(payload)}).code,400);
  assert.equal(h.sent.length,0);
});
test('agent inventory and health remain available',()=>{
  const h=server();assert.equal(h.request('agents').data.agents[0].name,'PC-01');const health=h.request('health').data;
  assert.equal(health.agents[0].online,true);assert.equal(health.thresholds.diskWarnGB,10);assert.equal(health.alertCount,0);
});
test('multi-login keeps settings and only retains conflicts and decisions from the last 30 days',()=>{
  const now=Date.now(),old=now-32*86400000;
  const h=server({events:[{time:now,detail:'recent'},{time:old,detail:'expired'}],conflicts:[{firstSeenAt:now,lastSeenAt:now,endedAt:now,username:'recent',sessions:[]},{firstSeenAt:old,lastSeenAt:old,endedAt:old,username:'expired',sessions:[]}]});
  const r=h.request('multiLoginStatus').data;
  assert.equal(r.settings.enabled,false);assert.equal(r.conflictRetentionDays,30);assert.equal(r.conflictHistory.length,1);assert.equal(r.conflictHistory[0].username,'recent');assert.equal(r.events.length,1);
  assert.equal(h.sent.length,0);
});
function asyncServer(files, https) {
  const sent=[];
  const fakeFs={existsSync:p=>files.has(p),readFileSync(p){if(!files.has(p))throw Error('ENOENT');return files.get(p);},
    writeFileSync:(p,s)=>files.set(p,s),renameSync(a,b){files.set(b,files.get(a));files.delete(a);},unlinkSync:p=>files.delete(p),mkdirSync(){}};
  const docs={mesh:[{_id:'mesh/test/a',name:'Salle A'}],sysinfo:[],node:[{_id:'node/test/a',name:'PC-01',meshid:'mesh/test/a',agent:{id:4},osdesc:'Windows 11'}]};
  const mesh={db:{GetAllType(type,cb){cb(null,docs[type]||[]);}},webserver:{wsagents:{'node/test/a':{send(s){sent.push(JSON.parse(s));}}}}};
  const sandbox={module:{exports:{}},__dirname:root,console:{log(){}},Buffer,Set,URL,process:{platform:'linux'},
    require:name=>name==='fs'?fakeFs:name==='https'?https:require(name),setInterval:()=>({unref(){}}),clearInterval(){},setTimeout:()=>({unref(){}}),clearTimeout(){}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'maintctl.js'),'utf8'),sandbox);
  const plugin=sandbox.module.exports.maintctl({parent:mesh});
  const request=(action,query={})=>new Promise(resolve=>{
    let code=200;
    const res={status(c){code=c;return this;},set(){return this;},send(data){resolve({code,data:JSON.parse(data)});}};
    plugin.handleAdminReq({query:{action,...query},headers:{host:'mc.test'}},res,{name:'tester'});
  });
  return {request,plugin,sent,sandbox};
}
const delprof2Bin=path.join(root,'bin','DelProf2.exe');
test('profile cleanup sends a single-use DelProf2 link, its SHA-256 and the simulation mode',async()=>{
  const h=asyncServer(new Map([[delprof2Bin,'contenu exe']]),{get(){throw Error('pas de téléchargement attendu');}});
  const st=(await h.request('delprof2Status')).data;assert.equal(st.ready,true);assert.equal(st.official,false);
  const r=await h.request('run',{payload:JSON.stringify({nodes:['node/test/a'],tasks:['temp','profiles'],profileDays:120,profileMode:'list'})});
  assert.equal(r.code,200);assert.equal(r.data.dispatched,1);
  const msg=h.sent[0];assert.equal(msg.profileMode,'list');assert.equal(msg.profileDays,120);
  assert.match(msg.delprof2Url,/^http:\/\/mc\.test\/maintctl-download\/delprof2\/[0-9a-f]{48}$/);
  assert.equal(msg.delprof2Sha256,require('node:crypto').createHash('sha256').update('contenu exe').digest('hex'));
  const temp=await h.request('run',{payload:JSON.stringify({nodes:['node/test/a'],tasks:['temp']})});
  assert.equal(h.sent[1].delprof2Url,'');assert.equal(temp.code,200);
});
test('profile cleanup launches nothing when DelProf2 cannot be fetched',async()=>{
  const {EventEmitter}=require('node:events');
  const https={get(){const req=new EventEmitter();req.destroy=()=>{};setImmediate(()=>req.emit('error',new Error('getaddrinfo ENOTFOUND helgeklein.com')));return req;}};
  const h=asyncServer(new Map(),https);
  const r=await h.request('run',{payload:JSON.stringify({nodes:['node/test/a'],tasks:['temp','profiles'],profileDays:90})});
  assert.equal(r.code,503);assert.match(r.data.error,/DelProf2 indisponible.*ENOTFOUND.*Rien n’a été lancé/);assert.equal(h.sent.length,0);
  const st=(await h.request('delprof2Status')).data;assert.equal(st.ready,false);assert.match(st.lastError,/ENOTFOUND/);
});
test('DelProf2 is extracted from the official zip layout and refused when its hash differs',async()=>{
  const zlib=require('node:zlib');
  function zip(name,data){
    const comp=zlib.deflateRawSync(data),n=Buffer.from(name),local=Buffer.alloc(30),central=Buffer.alloc(46),end=Buffer.alloc(22);
    local.writeUInt32LE(0x04034b50,0);local.writeUInt16LE(8,8);local.writeUInt32LE(comp.length,18);local.writeUInt32LE(data.length,22);local.writeUInt16LE(n.length,26);
    central.writeUInt32LE(0x02014b50,0);central.writeUInt16LE(8,10);central.writeUInt32LE(comp.length,20);central.writeUInt32LE(data.length,24);central.writeUInt16LE(n.length,28);central.writeUInt32LE(0,42);
    const body=Buffer.concat([local,n,comp]);
    end.writeUInt32LE(0x06054b50,0);end.writeUInt16LE(1,8);end.writeUInt16LE(1,10);end.writeUInt32LE(46+n.length,12);end.writeUInt32LE(body.length,16);
    return Buffer.concat([body,central,n,end]);
  }
  const archive=zip('Delprof2 1.6.0/DelProf2.exe',Buffer.from('pas le vrai DelProf2'));
  const files=new Map();
  const https={get(url,opts,cb){const {EventEmitter}=require('node:events');const req=new EventEmitter();req.destroy=()=>{};
    setImmediate(()=>{const resp=new EventEmitter();resp.statusCode=200;resp.headers={};resp.resume=()=>{};cb(resp);resp.emit('data',archive);resp.emit('end');});return req;}};
  const h=asyncServer(files,https);
  assert.equal(h.sandbox.extractZipEntry(archive,'DelProf2.exe').toString(),'pas le vrai DelProf2');
  const r=await h.request('run',{payload:JSON.stringify({nodes:['node/test/a'],tasks:['profiles']})});
  assert.equal(r.code,503);assert.match(r.data.error,/empreinte SHA-256 inattendue/);assert.equal(files.has(delprof2Bin),false);assert.equal(h.sent.length,0);
});
test('cleanup heartbeat keeps long tasks alive and profile details are kept',async()=>{
  const h=asyncServer(new Map([[delprof2Bin,'exe']]),{});
  const r=await h.request('run',{payload:JSON.stringify({nodes:['node/test/a'],tasks:['profiles'],profileDays:90})});
  const did=h.sent[0].dispatchId;
  h.plugin.serveraction({pluginaction:'cleanHeartbeat',dispatchId:did,task:'profiles'},{});
  let run=(await h.request('runStatus',{runId:r.data.runId})).data;assert.equal(run.results['node/test/a'].status,'running');assert.equal(run.results['node/test/a'].current,'profiles');
  const details={mode:'delete',days:90,candidates:['old1'],deleted:['old1'],errors:[],ignored:{recent:4}};
  h.plugin.serveraction({pluginaction:'cleanComplete',dispatchId:did,ok:true,results:{profiles:{ok:true,bytes:5000,note:'1 supprimé(s)',details}}},{});
  run=(await h.request('runStatus',{runId:r.data.runId})).data;
  assert.equal(run.results['node/test/a'].status,'done');assert.deepEqual(run.results['node/test/a'].tasks.profiles.details.deleted,['old1']);
  assert.equal((await h.request('nodeHistory',{nodeId:'node/test/a',kind:'clean'})).data.runs[0].profileMode,'delete');
});
test('agent runs DelProf2 with NTUSER.INI age, simulation flag and protected accounts, and reads its output',()=>{
  const sandbox={module:{exports:{}},process:{platform:'linux',env:{}},console,require(name){if(name==='fs')return{readFileSync(){return '';},writeFileSync(){}};throw Error('unexpected module '+name);}};
  vm.runInNewContext(fs.readFileSync(path.join(root,'modules_meshcore/maintctl.js'),'utf8'),sandbox);
  const list=[...sandbox.buildDelprof2Args(120,true)];
  assert.deepEqual(list.slice(0,5),['/u','/i','/ntuserini','/d:120','/l']);
  for(const name of ['Administrateur','maintenance','Default*']) assert.ok(list.includes('/ed:'+name));
  assert.equal(sandbox.buildDelprof2Args(90,false).includes('/l'),false);
  const out=["Ignoring profile '\\\\PC-01\\C$\\Users\\eleve1' (reason: in use)","Ignoring profile '\\\\PC-01\\C$\\Users\\prof' (reason: not old enough to be deleted)",
    "Ignoring profile '\\\\PC-01\\C$\\Users\\Administrateur' (reason: directory exclusion)",'','The following user profiles match the deletion criteria:','',
    '\\\\PC-01\\C$\\Users\\old1','\\\\PC-01\\C$\\Users\\old2','',"Deleting profile '\\\\PC-01\\C$\\Users\\old1' ...",'   ... done.',
    "Deleting profile '\\\\PC-01\\C$\\Users\\old2' ...","Access denied to profile '\\\\PC-01\\C$\\Users\\old2'. Error: 5"].join('\r\n');
  const parsed=JSON.parse(JSON.stringify(sandbox.parseDelprof2Output(out)));
  assert.deepEqual(parsed.candidates,['old1','old2']);assert.deepEqual(parsed.deleted,['old1']);
  assert.equal(parsed.errors.length,1);assert.match(parsed.errors[0],/^old2 : Access denied/);
  assert.deepEqual(parsed.ignored,{inUse:1,recent:1,excluded:1,special:0,other:0});
});
