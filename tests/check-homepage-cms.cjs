const fs = require('node:fs');
const vm = require('node:vm');
const assert = require('node:assert/strict');
const path = require('node:path');
const html = fs.readFileSync(path.join(__dirname,'..','PhdRoom-Share.html'),'utf8');
const script = html.match(/<script>\s*\{([\s\S]*?)<\/script>/)[1];
const block = script.slice(script.indexOf('const cmsDefaults'),script.indexOf('// Initialize the original portal immediately'));
assert(block.includes('applyHomepageBindings'));
const context = (response) => vm.createContext({
  fetch: async()=>response, AbortController, setTimeout, clearTimeout,
  URLSearchParams, location:{search:''},
  screens:{},
  Node:{TEXT_NODE:3},
  document: {
    querySelectorAll:()=>[],
    querySelector:()=>null,
  }
});
(async()=>{
  let ctx=context({ok:false});
  await vm.runInContext(block+'\nloadHomepageContent()',ctx);
  assert.equal(vm.runInContext('cms["seo.title"]',ctx), 'پی‌اچ‌دی روم | کلاس آنلاین و مدیریت دوره‌های آموزشی');
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageHeroOrder("4,3,2,1,0")',ctx)),[4,3,2,1,0]);
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageHeroOrder("0,0,2,3,4")',ctx)),[0,1,2,3,4]);
  ctx=context({ok:true,json:async()=>({schema_version:1,fields:{
    'hero.0.title1':'<script>plain text</script>',
    'hero.0.image':'https://example.invalid/track',
    'seo.title':'Published title',
    'unrecognized':'bad'
  }})});
  await vm.runInContext(block+'\nloadHomepageContent()',ctx);
  assert.equal(vm.runInContext('cms["seo.title"]',ctx),'Published title');
  assert.equal(vm.runInContext('cms["hero.0.image"]',ctx),'');
  assert.equal(vm.runInContext('cms.unrecognized',ctx),undefined);
  assert.match(script, /<strong>\$\{escapeHtml\(title\)\}<\/strong><small>\$\{escapeHtml\(description\)\}<\/small>/);
  assert.match(script, /api\('\/api\/v1\/subscriptions\/public\/summary\/'\)/);
  assert.match(script, /api\('\/api\/v1\/subscriptions\/public\/organization-plans\/'\)/);
  assert.match(script,/fetch\('\/downloads\/releases.json'/);
  assert.match(script,/templateLoginUrl = publicConfig\.templateLoginUrl/);
  assert.match(script,/event\.source!==parent \|\| event\.origin!==homepageEditorOrigin/);
  assert.match(script,/event\.data\.action==='set-fields'/);
  assert.ok(script.includes("candidate.protocol==='https:' && candidate.hostname==='admin.phdroom.ir'"));
  assert.ok(script.includes("typeof event.data.enabled==='boolean'"));
  assert.match(script,/phdroom-editor-preview/);
  assert.match(script,/cms\['metrics.mode'\]!=='fallback' && liveValid/);
  assert.match(script,/cms\['metrics.fallback.'\+key\]/);
  assert.match(script,/node\.dataset\.source=usingLive \? 'live-summary-api' : 'cms-default'/);
  console.log('CMS fallback, field allowlist, safe media and unchanged live paths verified');
})().catch(error=>{console.error(error);process.exitCode=1;});
