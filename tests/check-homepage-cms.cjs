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
  URLSearchParams, location:{search:''}, homepageEditorPreview:false, screens:{}, Node:{TEXT_NODE:3},
  document:{querySelectorAll:()=>[],querySelector:()=>null}
});
(async()=>{
  let ctx=context({ok:false});
  await vm.runInContext(block+'\nloadHomepageContent()',ctx);
  assert.equal(vm.runInContext('cms["seo.title"]',ctx), 'پی‌اچ‌دی روم | کلاس آنلاین و مدیریت دوره‌های آموزشی');
  assert.equal(vm.runInContext('Object.keys(cmsDefaults).length',ctx),127);
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageHeroOrder("4,3,2,1,0")',ctx)),[4,3,2,1,0]);
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageHeroOrder("4,2")',ctx)),[4,2]);
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageTourOrder("4,2")',ctx)),[4,2]);
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageFaqOrder("5,2")',ctx)),[5,2]);
  assert.deepEqual(Array.from(vm.runInContext('parseHomepageHeroOrder("0,0,2")',ctx)),[0,1,2,3,4]);
  ctx=context({ok:true,json:async()=>({schema_version:1,fields:{
    'hero.0.title1':'<script>plain text</script>',
    'hero.0.image':'https://example.invalid/track',
    'seo.title':'Published title',
    'hero.order':'4,2','hero.transition':'fade','hero.0.accent':'#123abc',
    'tour.order':'4,2','faq.order':'5,2',
    'unrecognized':'bad'
  }})});
  await vm.runInContext(block+'\nloadHomepageContent()',ctx);
  assert.equal(vm.runInContext('cms["seo.title"]',ctx),'Published title');
  assert.equal(vm.runInContext('cms["hero.0.image"]',ctx),'');
  assert.equal(vm.runInContext('cms.unrecognized',ctx),undefined);
  assert.equal(vm.runInContext('cms[\"hero.order\"]',ctx),'4,2');
  assert.equal(vm.runInContext('cms[\"hero.transition\"]',ctx),'fade');
  assert.equal(vm.runInContext('cms[\"hero.0.accent\"]',ctx),'#123abc');
  assert.equal(vm.runInContext('cms[\"tour.order\"]',ctx),'4,2');
  assert.equal(vm.runInContext('cms[\"faq.order\"]',ctx),'5,2');

  const bridgeStart=script.indexOf('const homepageEditorPreview');
  const bridgeEnd=script.indexOf('// Initialize the original portal immediately',bridgeStart);
  const messages=[];
  const bridge=vm.createContext({
    URL,URLSearchParams,
    location:{search:'?phdroom-editor-preview=1&phdroom-editor-origin=https%3A%2F%2Fadmin.phdroom.ir'},
    parent:{postMessage:(data,origin)=>messages.push({data,origin})},
    window:{addEventListener(){}}, queueMicrotask:fn=>fn(),
    document:{createElement:()=>({}),head:{append(){}},addEventListener(){},documentElement:{dataset:{}},querySelectorAll:()=>[]},
    cmsDefaults:{'seo.title':'Default','hero.order':'0,1,2,3,4'},cms:{'seo.title':'Default','hero.order':'0,1,2,3,4'},cmsSafeTargets:new Set(),
    reduced:{matches:false},homepageEditorLastRevision:0,homepageHeroOrder:[0,1,2,3,4],parseHomepageHeroOrder:value=>value.split(',').map(Number),applyHomepageBindings(){},syncHeroFromCms(){},syncTourFromCms(){},syncFaqFromCms(){},slides:[],options:[],chapters:[],index:0,heroCopy:[],
    $:()=>({textContent:''}),renderMetrics(){},updateScreenSize(){}
  });
  vm.runInContext(script.slice(bridgeStart,bridgeEnd),bridge);
  vm.runInContext('announceHomepageEditorReady(); announceHomepageEditorReady()',bridge);
  vm.runInContext('updateHomepageEditorDraft({"seo.title":"Draft","hero.order":"4,2"},1)',bridge);
  vm.runInContext('updateHomepageEditorDraft({"seo.title":"Ignored"},1)',bridge);
  assert.deepEqual(messages.map(item=>item.data.action),['ready','ack']);
  assert.equal(messages[1].data.revision,1);
  assert.equal(messages[0].origin,'https://admin.phdroom.ir');
  assert.equal(vm.runInContext('cms["seo.title"]',bridge),'Draft');

  const bindingStart=block.indexOf('function applyHomepageBindings()');
  const bindingEnd=block.indexOf('// The owner editor opts into this bridge',bindingStart);
  const title={textContent:'Original title',childNodes:[],dataset:{},getAttribute:()=>null,removeAttribute(){},setAttribute(){}};
  const binding=vm.createContext({
    cms:{'seo.title':'Default','hero.order':'0,1,2,3,4','tour.order':'0,1,2,3,4','faq.order':'1,2,3,4,5'},cmsDefaults:{'seo.title':'Default'},cmsBindings:[['seo.title','#title','text']],cmsUrlBindings:[],
    homepageHeroOrder:[0,1,2,3,4],parseHomepageHeroOrder:()=>[0,1,2,3,4],parseHomepageTourOrder:()=>[0,1,2,3,4],parseHomepageFaqOrder:()=>[1,2,3,4,5],homepageImageDefaults:new WeakMap(),homepageBindingDefaults:new WeakMap(),
    document:{querySelectorAll:()=>[],querySelector:()=>title}
  });
  vm.runInContext(block.slice(bindingStart,bindingEnd),binding);
  vm.runInContext('applyHomepageBindings()',binding);
  vm.runInContext('cms["seo.title"]="Edited"; applyHomepageBindings()',binding);
  assert.equal(title.textContent,'Edited');
  vm.runInContext('cms["seo.title"]="Default"; applyHomepageBindings()',binding);
  assert.equal(title.textContent,'Original title');

  const tourStart=script.indexOf('function syncTourFromCms(){');
  const faqStart=script.indexOf('function syncFaqFromCms(){',tourStart);
  const compactButton=()=>({textContent:''});
  const tourOptions=Array.from({length:5},()=>({hidden:false,dataset:{},querySelector:compactButton,setAttribute(){}}));
  const tour=vm.createContext({
    homepageTourOrder:[0,1,2,3,4],parseHomepageTourOrder:value=>value.split(',').map(Number),cms:{'tour.order':'4,2','tour.4.title':'Slide four','tour.4.description':'Description four','tour.4.desktop_image':'','tour.4.mobile_image':'','tour.4.short':'Four','tour.2.title':'Slide two','tour.2.description':'Description two','tour.2.desktop_image':'','tour.2.mobile_image':'','tour.2.short':'Two'},
    originalTourSlides:Array.from({length:5},(_,i)=>[`screen${i}`,'glyph',`default${i}`,`description${i}`]),
    slides:Array.from({length:5},()=>[]),screens:{},originalHomepageScreens:{},options:tourOptions,
    selected:4,current:0,preview:{open:false},showSlide(index,large){this.last=[index,large]}
  });
  vm.runInContext(script.slice(tourStart,faqStart),tour);
  vm.runInContext('syncTourFromCms()',tour);
  assert.equal(vm.runInContext('slides[0][0]',tour),'screen4');
  assert.equal(vm.runInContext('options[0].hidden',tour),false);
  assert.equal(vm.runInContext('options[2].hidden',tour),true);
  assert.equal(vm.runInContext('selected',tour),0);

  const faqItems=Array.from({length:5},()=>{
    const summary={textContent:'',dataset:{}},answer={textContent:'',dataset:{}};
    return {hidden:false,summary,answer,querySelector(selector){return selector==='summary'?summary:answer}};
  });
  const appended=[];
  const faq=vm.createContext({
    homepageFaqOrder:[1,2,3,4,5],parseHomepageFaqOrder:value=>value.split(',').map(Number),homepageFaqItems:faqItems,
    cms:{'faq.order':'5,2','faq.5.question':'Question five','faq.5.answer':'Answer five','faq.2.question':'Question two','faq.2.answer':'Answer two'},
    document:{querySelector:()=>({append:item=>appended.push(item)})}
  });
  vm.runInContext(script.slice(faqStart,script.indexOf('const auto=',faqStart)),faq);
  vm.runInContext('syncFaqFromCms()',faq);
  assert.equal(faqItems[4].summary.textContent,'Question five');
  assert.equal(faqItems[1].answer.textContent,'Answer two');
  assert.equal(faqItems[0].hidden,true);
  assert.equal(faqItems[4].hidden,false);
  assert.deepEqual(appended.slice(0,2),[faqItems[4],faqItems[1]]);

  const metricsStart=script.indexOf('const metricLabels');
  const metricsEnd=script.indexOf('\nrenderMetrics(null);',metricsStart);
  const metricsNode={dataset:{},innerHTML:''};
  const metrics=vm.createContext({
    cms:{'metrics.mode':'live','metrics.fallback.enrollments':'0','metrics.fallback.meetings':'0','metrics.fallback.courses':'0','metrics.fallback.institutions':'0'},
    $:()=>metricsNode,fa:value=>String(value)
  });
  vm.runInContext(script.slice(metricsStart,metricsEnd),metrics);
  vm.runInContext('renderMetrics({enrollments:77,meetings:12,courses:5,institutions:2}); renderMetrics(null)',metrics);
  assert.equal(metricsNode.dataset.source,'live-summary-api');
  assert.match(metricsNode.innerHTML,/\+77/);
  vm.runInContext('cms["metrics.mode"]="fallback"; cms["metrics.fallback.enrollments"]="19"; renderMetrics()',metrics);
  assert.equal(metricsNode.dataset.source,'cms-default');
  assert.match(metricsNode.innerHTML,/\+19/);
  vm.runInContext('cms["metrics.mode"]="live"; renderMetrics({enrollments:null,meetings:1,courses:1,institutions:1})',metrics);
  assert.equal(metricsNode.dataset.source,'cms-default');
  assert.match(metricsNode.innerHTML,/\+19/);

  assert.match(script, /<strong>\$\{escapeHtml\(title\)\}<\/strong><small>\$\{escapeHtml\(description\)\}<\/small>/);
  assert.match(script, /api\('\/api\/v1\/subscriptions\/public\/summary\/'\)/);
  assert.match(script, /api\('\/api\/v1\/subscriptions\/public\/organization-plans\/'\)/);
  assert.match(script,/fetch\('\/downloads\/releases.json'/);
  assert.match(script,/templateLoginUrl = publicConfig\.templateLoginUrl/);
  assert.match(script,/event\.source!==parent \|\| event\.origin!==homepageEditorOrigin/);
  assert.match(script,/event\.data\.action==='set-fields'/);
  assert.match(script,/homepageEditorLastRevision/);
  assert.ok(script.includes('if (homepageEditorPreview) return;'));
  assert.match(script,/homepageEditorAnnounced=true/);
  assert.ok(script.includes("candidate.protocol==='https:' && candidate.hostname==='admin.phdroom.ir'"));
  assert.ok(script.includes("typeof event.data.enabled==='boolean'"));
  assert.match(script,/phdroom-editor-preview/);
  assert.match(script,/cms\['metrics.mode'\]!=='fallback' && liveValid/);
  assert.match(script,/cms\['metrics.fallback.'\+key\]/);
  assert.match(script,/node\.dataset\.source=usingLive \? 'live-summary-api' : 'cms-default'/);
  assert.match(script,/syncHeroFromCms\(\)/);
  assert.match(script,/syncTourFromCms\(\)/);
  assert.ok(script.includes('`tour.${homepageTourOrder[selected]}.${phoneView.matches?'));
  assert.match(script,/syncFaqFromCms\(\)/);
  assert.ok(script.includes("cms['hero.transition']==='fade'"));
  assert.match(script,/cms\[`hero\.\$\{source\}\.accent`\]/);
  assert.match(script,/userPaused=reduced\.matches \|\| cms\['hero\.animation\.mode'\]==='paused'/);
  console.log('CMS bridge handshake/revision, hero/tour/FAQ subset management, settings, default reset, live-metric preservation, fallback, and existing public data paths verified');
})().catch(error=>{console.error(error);process.exitCode=1;});
