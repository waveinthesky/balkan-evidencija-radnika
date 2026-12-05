// Kvar iz prakse: rješenja izdata, radniku promijenjeno prezime (pa vraćeno) → A/B pokazuje 0 i nema štampe.
// Mora: podaci ostaju, prozor A/B nudi ponovnu štampu izdatih rješenja, štampa i Word koriste TRENUTNO ime,
// uređivanje radnika ne mijenja "početak evidencije".
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import fs from 'node:fs';
const b=await chromium.launch();const ctx=await b.newContext({viewport:{width:1440,height:1000},acceptDownloads:true});const page=await ctx.newPage();
const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('dialog',d=>{d.type()==='prompt'?d.accept(''):d.accept()});
await page.route('https://fonts.googleapis.com/**',r=>r.abort());
await page.route('**/admin-firebase.js*',r=>r.fulfill({status:200,contentType:'application/javascript',body:`(async()=>{await window.BALKAN_V6.boot();document.getElementById('v6Login').style.display='none';window.__B=1})()`}));
await page.goto('http://127.0.0.1:8765/admin.html');await page.waitForFunction(()=>window.__B);
await page.evaluate(()=>{
 const S=window.BALKAN_V6.state(),loc=S.locations[0].id,t=today(),y=Number(t.slice(0,4));
 const add=(d,n)=>{const x=new Date(d+'T12:00:00Z');x.setUTCDate(x.getUTCDate()+n);return x.toISOString().slice(0,10)};
 S.employees.push({id:'rn',name:'Belisa Ahmemulić',barcode:newEan13(),barcodeAssigned:true,active:true,hiredAt:'2024-01-01',defaultLocationId:loc,assignments:[{from:'2024-01-01',locationId:loc}],position:'Prodavac',residence:'Bar',contract:'na određeno vrijeme'});
 S.leaveGrants.push({id:'grn',empId:'rn',year:y,days:20,weekdays:[1,2,3,4,5]});
 let k=0;const work=[];for(let d=add(t,-40);d<t;d=add(d,1))if(isWorking(loc,d)&&[1,2,3,4,5].includes(new Date(d+'T12:00:00Z').getUTCDay()))work.push(d);
 work.forEach((d,i)=>{if(i%9===3)return;if(i%9===6){S.overrides.push({id:'go'+i,empId:'rn',locId:loc,date:d,status:'GO'});return}
  S.events.push({id:'i'+(k++),empId:'rn',locId:loc,kind:'in',at:d+'T07:00:00.000Z',source:'barcode'},{id:'o'+(k++),empId:'rn',locId:loc,kind:'out',at:d+'T15:00:00.000Z',source:'barcode'})});
 leaveEmployeeId='rn';route='godisnji';window.BALKAN_V6.render();
});
// izdaj sva rješenja A + B
await page.locator('.lv-main [data-bulk-open]').click();await page.waitForSelector('#bulkLeaveForm');
await page.locator('[data-bulk-kind="N"]').check();await page.locator('[data-bulk-kind="GO"]').check();
await page.waitForFunction(()=>document.querySelectorAll('.bk-row').length>0);
let pop=ctx.waitForEvent('page');await page.locator('#bkGo').click();(await pop).close();
const issued=await page.evaluate(()=>window.BALKAN_V6.state().leaveDecisions.filter(d=>d.empId==='rn').length);
assert.ok(issued>=2,'Rješenja izdata: '+issued);
const before=await page.evaluate(()=>{const e=window.BALKAN_V6.state().employees.find(x=>x.id==='rn');return {af:e.attendanceFrom,b:window.balkanLeaveBalance(e,Number(today().slice(0,4)))}});
// promjena prezimena kroz obrazac, pa vraćanje
const rename=async n=>{await page.evaluate(()=>{route='radnici';render()});await page.locator('[data-edit-worker="rn"]').first().click();await page.locator('#workerForm [name=name]').fill(n);await page.locator('#workerForm button[type=submit]').click();await page.waitForFunction(n=>window.BALKAN_V6.state().employees.find(x=>x.id==='rn').name===n,n)};
await rename('Belisa Žarić');
const after=await page.evaluate(()=>{const e=window.BALKAN_V6.state().employees.find(x=>x.id==='rn');return {af:e.attendanceFrom,b:window.balkanLeaveBalance(e,Number(today().slice(0,4))),decs:window.BALKAN_V6.state().leaveDecisions.filter(d=>d.empId==='rn').length}});
assert.equal(after.af,before.af,'Početak evidencije se ne mijenja promjenom imena');
assert.equal(after.decs,issued,'Rješenja i dalje postoje');
for(const k of ['used','planned','remaining','total'])assert.equal(after.b[k],before.b[k],'Godišnji isti poslije promjene imena: '+k);
// A/B prozor: 0 novih dana, ali nudi ponovnu štampu izdatih – s NOVIM imenom
await page.evaluate(()=>{route='godisnji';leaveEmployeeId='rn';render()});
await page.locator('.lv-main [data-bulk-open]').click();await page.waitForSelector('#bulkLeaveForm');
await page.locator('[data-bulk-kind="N"]').check();
await page.waitForSelector('[data-bulk-reprint]');
assert.match(await page.locator('.bk-issued').innerText(),new RegExp('Već izdata rješenja za \\d{4}\\.: '+issued));
pop=ctx.waitForEvent('page');await page.locator('[data-bulk-reprint]').click();let w=await pop;await w.waitForLoadState();
assert.equal(await w.locator('.sheet .rj-page').count(),issued,'Sva izdata rješenja u štampi');
const txt=await w.locator('body').innerText();
assert.ok(txt.includes('Belisa Žarić')&&!txt.includes('Ahmemulić'),'Štampa koristi trenutno ime');await w.close();
await page.evaluate(()=>{document.getElementById('modal').innerHTML=''});
// dugme na stranici + pojedinačna štampa + Word
assert.ok(await page.locator('[data-reprint-all="rn"]').isVisible(),'Dugme „Odštampaj sva izdata“ na stranici');
const id=await page.evaluate(()=>window.BALKAN_V6.state().leaveDecisions.find(d=>d.empId==='rn').id);
pop=ctx.waitForEvent('page');await page.locator('[data-leave-print="'+id+'"]').click();w=await pop;await w.waitForLoadState();
assert.ok((await w.locator('.rj-page').innerText()).includes('Belisa Žarić'),'Pojedinačna štampa: novo ime');await w.close();
const dl=page.waitForEvent('download');await page.locator('[data-leave-doc="'+id+'"]').click();const file=await (await dl).path();
const {execFileSync}=await import('node:child_process');
const xml=execFileSync('unzip',['-p',file,'word/document.xml']).toString();
assert.ok(xml.includes('Žarić'),'Word rješenje: novo ime');
// vraćanje imena: sve isto
await rename('Belisa Ahmemulić');
const back=await page.evaluate(()=>{const e=window.BALKAN_V6.state().employees.find(x=>x.id==='rn');return {af:e.attendanceFrom,b:window.balkanLeaveBalance(e,Number(today().slice(0,4)))}});
assert.equal(back.af,before.af);assert.equal(back.b.used,before.b.used);assert.equal(back.b.remaining,before.b.remaining);
assert.deepEqual(errors,[]);
await b.close();
console.log('PASS PROMJENA IMENA: godišnji i rješenja ostaju ('+issued+'), A/B nudi ponovnu štampu izdatih, štampa i Word s trenutnim imenom, početak evidencije nepromijenjen');
