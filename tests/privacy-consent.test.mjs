import test from 'node:test';
import assert from 'node:assert/strict';
import fs from 'node:fs';
import vm from 'node:vm';
import { JSDOM } from 'jsdom';
// The cookie banner now comes from Hub (hub.tk-design.no). Its own tests moved to
// knutsenthomas/HUB-TK-design tests/consent-hkm-compat.test.cjs on 10 December 2026.
// These tests cover HKM's own code; the banner is a small stand-in with the same API.
function setup(){
 const dom=new JSDOM('<html lang="no"><head></head><body><main></main></body></html>',{url:'https://hiskingdomministry.no/'});
 const w=dom.window,d=w.document,choice={analytics:false,marketing:false,media:false};
 w.SitePrivacy={allows:k=>choice[k]===true,choose(a,m,media){Object.assign(choice,{analytics:a,marketing:m,media})},loadStripe:async()=>w.Stripe};
 return{w,d,p:w.SitePrivacy};
}
test('opening chat is required before creating a browser identity',()=>{
 const dom=new JSDOM('<html lang="no"><head></head><body></body></html>',{url:'https://hiskingdomministry.no'}),w=dom.window;let fetches=0;
 const chat=fs.readFileSync(new URL('../js/hkm-chat-widget.js',import.meta.url),'utf8').replace('export function initHkmChatWidget','function initHkmChatWidget');
 vm.runInNewContext(chat+'\ninitHkmChatWidget();',{window:w,document:w.document,localStorage:w.localStorage,sessionStorage:w.sessionStorage,navigator:w.navigator,crypto:w.crypto,location:w.location,console,setTimeout(){},setInterval(){return 1},clearInterval(){},fetch(){fetches++;throw Error('not expected')}});
 assert.equal(w.localStorage.length,0);assert.equal(w.sessionStorage.length,0);assert.equal(fetches,0);w.document.querySelector('#hkm-chat-launcher').click();assert.ok(w.sessionStorage.getItem('hkm_chat_anon_id'));assert.equal(w.localStorage.length,0);assert.equal(fetches,0);w.close();
});
test('rejected optional consent still permits the existing card flow with unchanged request data',async()=>{
 const s=setup();s.p.choose(false,false,false);
 s.d.querySelector('main').innerHTML='<div id="stripe-checkout-container"><div id="payment-element"></div></div>';
 s.d.querySelector('#stripe-checkout-container').scrollIntoView=()=>{};
 const requests=[],mounts=[],alerts=[];
 const stripeMock={elements(options){assert.equal(options.clientSecret,'mock_secret');return{create(type){assert.equal(type,'payment');return{mount(node){mounts.push(node.id)}}}}}};
 let sdkLoads=0;s.w.SitePrivacy.loadStripe=async()=>{sdkLoads++;return()=>stripeMock};
 const checkout=fs.readFileSync(new URL('../js/stripe-checkout.js',import.meta.url),'utf8').replace(/^import .*;\n/,'');
 vm.runInNewContext(checkout,{window:s.w,document:s.d,URLSearchParams,console,setTimeout(){},alert:message=>alerts.push(message),fetch:async(url,options)=>{requests.push({url,payload:JSON.parse(options.body)});return{ok:true,json:async()=>({clientSecret:'mock_secret'})}}});
 assert.equal(sdkLoads,0);assert.equal(requests.length,0);
 await s.w.initializeStripe(250,{name:'Test',email:'checkout-test@example.com'},'card',false);
 assert.equal(sdkLoads,1);assert.equal(requests.length,1);assert.equal(requests[0].payload.amount,250);assert.equal(requests[0].payload.paymentMethodPreference,'card');assert.deepEqual(mounts,['payment-element']);assert.deepEqual(alerts,[]);s.w.close();
});
