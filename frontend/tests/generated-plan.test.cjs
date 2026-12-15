const {test}=require('node:test');const assert=require('node:assert/strict');const ts=require('typescript');const fs=require('node:fs');
require.extensions['.ts']=(m,f)=>m._compile(ts.transpileModule(fs.readFileSync(f,'utf8'),{compilerOptions:{module:ts.ModuleKind.CommonJS,target:ts.ScriptTarget.ES2020}}).outputText,f);
const {places,plans,stories}=require('../src/lib/data.ts');const {generatePlan,normalizeMeals}=require('../src/lib/planner.ts');
test('no seeded domain records remain in runtime compatibility exports',()=>{assert.deepEqual(places,[]);assert.deepEqual(plans,[]);assert.deepEqual(stories,[])});
test('legacy local planner cannot generate a fake result',()=>{assert.throws(()=>generatePlan({}),/بک‌اند/);});
test('legacy normalization no longer inserts fake meals',()=>{const p={id:'fixture',activities:[]};assert.equal(normalizeMeals(p,()=>{throw Error('must not create activities')}),p);});
