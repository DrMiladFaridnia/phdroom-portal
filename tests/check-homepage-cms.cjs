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
  console.log('CMS fallback, field allowlist, safe media and unchanged live paths verified');
})().catch(error=>{console.error(error);process.exitCode=1;});
