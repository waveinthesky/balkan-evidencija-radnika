// Tab "O programu": Bismillah, zahvala, namjena programa i dova; ostali ekrani rade normalno.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const b=await chromium.launch();const page=await b.newPage({viewport:{width:1366,height:900}});
const errors=[];page.on('pageerror',e=>errors.push(e.message));
await page.route('https://fonts.googleapis.com/**',r=>r.abort());
await page.route('**/admin-firebase.js*',r=>r.fulfill({status:200,contentType:'application/javascript',body:`(async()=>{await window.BALKAN_V6.boot();document.getElementById('v6Login').style.display='none';window.__B=1})()`}));
await page.goto('http://127.0.0.1:8765/admin.html');await page.waitForFunction(()=>window.__B);
const tab=page.locator('[data-route="oprogramu"]');
assert.equal(await tab.count(),1,'Tab O programu postoji u meniju');
await tab.click();
const t=await page.locator('.ab-wrap').innerText();
for(const x of ['بِسْمِ اللَّهِ','U ime Allaha, Milostivog, Samilosnog','Zahvala','Čemu služi ovaj program','amanet','Dova','halal nafaku','bereket','AMIN'])assert.ok(t.includes(x),'Sadrži: '+x);
assert.ok((await tab.getAttribute('class')).includes('on'),'Tab označen kao aktivan');
if(process.env.SHOTS)await page.screenshot({path:process.env.SHOTS,fullPage:true});
for(const r of ['pregled','kalendar','godisnji']){await page.locator('[data-route="'+r+'"]').first().click();assert.equal(await page.locator('.ab-wrap').count(),0,'Ekran '+r+' radi')}
await page.locator('[data-route="oprogramu"]').click();assert.equal(await page.locator('.ab-wrap').count(),1);
assert.deepEqual(errors,[]);
await b.close();
console.log('PASS O PROGRAMU: tab u meniju, Bismillah, zahvala, namjena, dova; ostali ekrani rade');
