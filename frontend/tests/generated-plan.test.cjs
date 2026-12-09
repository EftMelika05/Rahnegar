const {test}=require('node:test');const assert=require('node:assert/strict');const ts=require('typescript');const fs=require('node:fs');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {cities,themes,candidates,generatePlan,validSchedule,isMeal,mealMatches,removeVisit,normalizeMeals}=require('../src/lib/planner.ts');const {plans}=require('../src/lib/data.ts');
for(const city of cities)test(city+' generated plans are immediately executable (1–14 days, both travel modes)',()=>{
 for(const outside of [false,true])for(let days=1;days<=14;days++)for(const theme of themes){
  const pool=candidates(city,outside), wanted=pool.filter(p=>p.outsideCity&&!['کافه','رستوران'].includes(p.kind)).map(p=>p.id);
  const p=generatePlan({city,start:'2026-12-09',end:'2026-12-22',days,budget:'معمولی',type:'دونفره',outside,themes:Array(days).fill(theme),wanted});
  assert.ok(validSchedule(p),`${city}, ${outside}, ${days}, ${theme}`);
  for(const a of p.activities){assert.ok(a.place);assert.ok(pool.some(x=>x.id===a.place&&(!isMeal(a.kind)||mealMatches(x,a.kind))));}
  const visits=p.activities.filter(a=>!isMeal(a.kind));assert.equal(new Set(visits.map(a=>a.place)).size,visits.length);
  let q=p;for(const a of visits)q=removeVisit(q,a.id);assert.ok(validSchedule(q));
 }
});
test('all built-in plans normalize to executable schedules',()=>{for(const p of plans)assert.ok(validSchedule(normalizeMeals(p,()=>crypto.randomUUID())),p.id);});
