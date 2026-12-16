import assert from 'node:assert/strict';
import vm from 'node:vm';
import {pathToFileURL} from 'node:url';
import path from 'node:path';
const worker = (await import(process.env.WEBSITE_WORKER_ENTRY ? pathToFileURL(path.resolve(process.env.WEBSITE_WORKER_ENTRY)).href : '../src/customer-overlay.js')).default;
import {analyticsConfig, searchPages} from '../src/marketing.js';

const origin = 'https://www.wateroncall.ca';
for (const path of Object.keys(searchPages)) {
  const response = await worker.fetch(new Request(origin+path+'?email=private@example.test'), {}, {});
  const html = await response.text();
  assert.equal(response.status, 200, path);
  assert.equal((html.match(/name="description"/g) || []).length, 1, path);
  assert.ok(html.includes('<link rel="canonical" href="'+origin+path+'">'), path);
  assert.ok(!html.includes('private@example.test'), 'No query values in metadata');
  assert.ok(html.includes('property="og:title"'), path);
}
const sitemap = await worker.fetch(new Request(origin+'/sitemap.xml'), {}, {});
assert.equal(sitemap.headers.get('content-type'), 'application/xml; charset=utf-8');
const xml = await sitemap.text();
assert.equal((xml.match(/<loc>/g) || []).length, Object.keys(searchPages).length);
assert.ok(!xml.includes('/demo/') && !xml.includes('/api/'));
const robots = await (await worker.fetch(new Request(origin+'/robots.txt'), {}, {})).text();
assert.ok(robots.includes('Sitemap: '+origin+'/sitemap.xml'));
const demo = await (await worker.fetch(new Request(origin+'/demo/customer'), {}, {})).text();
assert.ok(demo.includes('content="noindex, follow"'));

const config = analyticsConfig(new URL(origin+'/cisterns?utm_source=google&utm_medium=cpc&utm_campaign=cistern_delivery&utm_content=cistern_ad&email=private@example.test&gclid=private-tracking&address=123+Road'), 'https://example.test/?email=secret@example.test');
assert.equal(config.page_location, origin+'/cisterns');
assert.equal(config.campaign_source, 'google');
assert.equal(config.campaign_medium, 'cpc');
assert.equal(config.campaign_name, 'cistern_delivery');
assert.equal(config.campaign_content, 'cistern_ad');
assert.ok(!JSON.stringify(config).includes('private'));
assert.ok(!JSON.stringify(config).includes('secret'));
assert.equal(config.allow_ad_personalization_signals, false);
const untrusted = analyticsConfig(new URL(origin+'/join?utm_source=private@example.test&utm_campaign=Jane_Doe&utm_content=123_Main_Street'));
assert.equal(untrusted.campaign_source, undefined);
assert.equal(untrusted.campaign_name, undefined);
assert.equal(untrusted.campaign_content, undefined);

// Execute the actual signup client with local form, network and Analytics
// stubs. A lead is counted only after a new signup is confirmed by the server.
const join = await (await worker.fetch(new Request(origin+'/join'), {}, {})).text();
const scripts = Array.from(join.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g), match => match[1]);
const signupScript = scripts.find(script => script.includes("signupForm.addEventListener"));
assert.ok(signupScript);
for (const [reply, status, expected] of [[{ok:true}, 200, 1], [{ok:true,duplicate:true}, 200, 0], [{error:'Try again'}, 500, 0]]) {
  const events = [], navigations = [], timers = new Map(), handlers = {}, message = {focus(){}}, button = {}, form = {querySelector(){return button;},reset(){}};
  const sandbox = {window:{
      location:{assign:url=>navigations.push(url)},
      setTimeout:callback=>{const id=timers.size+1;timers.set(id,callback);return id;},
      clearTimeout:id=>timers.delete(id),
      gtag:(...args)=>{events.push(args);args[2]?.event_callback?.();}
    }, document:{querySelector:selector=>selector==='#f'?{addEventListener:(name,callback)=>{handlers[name]=callback;}}:message},
    FormData:class { *[Symbol.iterator](){yield ['name','Private Name'];yield ['email','private@example.test'];yield ['phone','905-555-0100'];} },
    fetch:async()=>({ok:status<400,json:async()=>reply})};
  vm.runInNewContext(signupScript, sandbox);
  await handlers.submit({preventDefault(){},currentTarget:form});
  assert.equal(events.filter(event=>event[1]==='generate_lead').length, expected);
  assert.deepEqual(navigations,expected?['/join/thanks']:[],'Only saved new signups navigate to the completion goal');
  for(const callback of timers.values())callback();
  assert.equal(navigations.length,expected,'Analytics callbacks and fallback cannot navigate twice');
  assert.ok(!JSON.stringify(events).includes('Private') && !JSON.stringify(events).includes('private@example.test') && !JSON.stringify(events).includes('905-555'));
}
console.log('PASS search metadata, sitemap, demo indexing, safe campaign attribution and confirmed-new-signup lead events');

// Execute the public coverage checker with a fake DOM/network, including quote-only pricing.
const coveragePage=await (await worker.fetch(new Request(origin+'/check-availability'),{},{})).text();
const coverageScript=Array.from(coveragePage.matchAll(/<script(?:\s[^>]*)?>([\s\S]*?)<\/script>/g),m=>m[1]).find(s=>s.includes('function availabilityClient'));
assert.ok(coverageScript);
for (const quoteOnly of [false,true]) {
  const handlers={}, events=[];
  const node=()=>({textContent:'',children:[],append(...children){this.children.push(...children);},replaceChildren(){this.children=[];},addEventListener(){}});
  const button={}, confirm={hidden:true}, result=node();
  const fields={address_confirmed:{checked:false},address_line1:{value:'123 Test Road'},city:{value:'Pelham'},postal_code:{value:'L0S 1E0'}};
  const form={elements:fields,querySelector(){return button;},addEventListener(name,fn){handlers[name]=fn;}};
  const sandbox={
    document:{getElementById:id=>({availability:form,'coverage-result':result,'confirm-address':confirm})[id],createElement:node,createTextNode:value=>({textContent:value})},
    window:{gtag:(...a)=>events.push(a)},location:{hostname:'preview.example.test'},
    FormData:class{*[Symbol.iterator](){yield ['address_line1','123 Test Road'];}},
    fetch:async(_url,opts)=>{assert.equal(JSON.parse(opts.body).prepare_order,true);return {ok:true,json:async()=>({available:true,quote_required:quoteOnly,estimated_maximum_cents:quoteOnly?null:25000,...(quoteOnly?{}:{window:'Dec 17–18'}),booking_token:'a'.repeat(64),message:'Preliminary only.'})};}
  };
  vm.runInNewContext(coverageScript,sandbox);
  handlers.focusin();
  await handlers.submit({preventDefault(){}});
  const resultText=JSON.stringify(result.children);
  assert.match(resultText,quoteOnly?/A hauler quote is required/:/250.00/);
  assert.doesNotMatch(resultText,/undefined|\$0\.00/);
  assert.ok(resultText.includes('https://test.wateroncall.ca/customer/booking/continue/'+'a'.repeat(64)));
  assert.deepEqual(events.map(e=>e[1]),['coverage_check_start','coverage_check_result']);
  assert.ok(!JSON.stringify(events).includes('123 Test Road'));
  handlers.input({target:fields.address_line1});
  assert.match(result.textContent,/Update the check/);
}
console.log('PASS anonymous coverage events, quote-only pricing, and secure booking continuation');

const previewUrl='https://water-on-call-website-acquisition-test.example.test';
const previewHome=await (await worker.fetch(new Request(previewUrl+'/'),{},{})).text();
assert.ok(previewHome.includes('https://test.wateroncall.ca/customer/orders/create'));
assert.ok(!previewHome.includes('https://app.wateroncall.ca/customer/orders/create'));
const previewSignup=await worker.fetch(new Request(previewUrl+'/api/waitlist',{method:'POST',body:'{}'}),{}, {});
assert.equal(previewSignup.status,503);
console.log('PASS isolated preview uses test app and cannot write the production waitlist');

const {localAreas} = await import('../src/local-delivery.js');
for (const [path, area] of Object.entries(localAreas)) {
  const html = await (await worker.fetch(new Request(origin+path),{},{})).text();
  assert.ok(html.includes('Bulk water delivery in '+area.name));
  assert.ok(html.includes('href="/check-availability"'));
  assert.ok(html.includes('A town name does not guarantee service'));
  const testHtml = await (await worker.fetch(new Request(previewUrl+path),{},{})).text();
  assert.ok(testHtml.includes('https://test.wateroncall.ca/customer/orders/create'));
  assert.ok(!testHtml.includes('googletagmanager.com/gtag/js'));
}
const areaHub = await (await worker.fetch(new Request(origin+'/service-area'),{},{})).text();
for (const path of Object.keys(localAreas)) assert.ok(areaHub.includes('href="'+path+'"'));
const frameRequest = (host,path,dest='iframe') => new Request(host+path,{headers:{'sec-fetch-dest':dest}});
for (const [route,event] of [['customer_registered','sign_up'],['order_requested','order_requested']]) {
  const frame = await worker.fetch(frameRequest(origin,'/_funnel/'+route+'?email=private@example.test'),{},{});
  const html = await frame.text();
  assert.equal(frame.status,200);
  assert.equal(frame.headers.get('x-frame-options'),null);
  assert.match(frame.headers.get('content-security-policy'),/frame-ancestors https:\/\/app\.wateroncall\.ca/);
  assert.equal(frame.headers.get('referrer-policy'),'no-referrer');
  assert.ok(html.includes("gtag('event', '"+event+"'"));
  assert.ok(html.includes('send_page_view:false') && !html.includes('private@example.test'));
  assert.equal((await worker.fetch(frameRequest(previewUrl,'/_funnel/'+route),{},{})).status,404);
  assert.equal((await worker.fetch(frameRequest(origin,'/_funnel/'+route,'document'),{},{})).status,404);
}
assert.equal((await worker.fetch(frameRequest(origin,'/_funnel/purchase'),{},{})).status,404);
console.log('PASS local SEO pages and isolated, allowlisted conversion frames');
