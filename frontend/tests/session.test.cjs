const {test}=require('node:test');
const assert=require('node:assert/strict');
const ts=require('typescript');
const fs=require('node:fs');
const path=require('node:path');
const Module=require('node:module');
const filename=path.resolve(__dirname,'../src/lib/session.ts');
const m=new Module(filename,module);m.filename=filename;m._compile(ts.transpileModule(fs.readFileSync(filename,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS}}).outputText,filename);
const {clearLogin}=m.exports;
function store(values){const map=new Map(Object.entries(values));return {getItem:k=>map.get(k)??null,setItem:(k,v)=>map.set(k,v),removeItem:k=>map.delete(k)};}
for(const remember of [true,false])test(`logout preserves trips, remember=${remember}`,()=>{const trip={id:'trip-1'},original={user:remember?{name:'test'}:null,active:trip,history:[trip],drafts:[{id:'draft'}],saved:['place:p1'],custom:[{id:'plan'}]};const local=store({'gashta-v1':JSON.stringify(original),other:'unchanged'});const session=store(remember?{}:{'gashta-user':'{"name":"test"}','gashta-session-only':'1'});clearLogin(local,session);assert.deepEqual(JSON.parse(local.getItem('gashta-v1')),{...original,user:null});assert.equal(session.getItem('gashta-user'),null);assert.equal(session.getItem('gashta-session-only'),null);assert.equal(local.getItem('other'),'unchanged');});
