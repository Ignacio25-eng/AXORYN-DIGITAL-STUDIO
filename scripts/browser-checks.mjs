import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({headless:true});
const errors=[], report=[];
await mkdir('reports',{recursive:true});
try {
 for (const width of [375,768,1440]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.on('pageerror', e=>errors.push(String(e)));
  // Never send form submissions or load third-party services during tests.
  await page.route('**/*', route=>new URL(route.request().url()).hostname==='localhost'?route.continue():route.abort());
  for (const path of ['','casos/peluqueria.html','casos/dietetica.html','servicios/desarrollo-web.html','servicios/aplicaciones-de-gestion.html','servicios/automatizacion.html','404.html']) {
   const response=await page.goto('http://localhost:8080/'+path);
   if (!response?.ok()) errors.push(path+' HTTP '+response?.status());
   if (await page.evaluate(()=>document.documentElement.scrollWidth>innerWidth+2)) errors.push(path+' horizontal overflow at '+width);
   const audit=await new AxeBuilder({page}).analyze();
   report.push({path,width,violations:audit.violations.map(v=>({id:v.id,impact:v.impact,description:v.description,nodes:v.nodes.map(n=>n.target)}))});
  }
  await context.close();
 }
 // Exercise animation with normal motion and the explicit Turnstile loading callback.
 const smoke=await browser.newContext({viewport:{width:1440,height:900},reducedMotion:'no-preference'});
 const page=await smoke.newPage();
 page.on('pageerror', e=>errors.push(String(e)));
 await page.route('**/*', route=>{
   const url=new URL(route.request().url());
   if(url.hostname==='localhost') return route.continue();
   if(url.hostname==='challenges.cloudflare.com' && url.pathname==='/turnstile/v0/api.js') {
     return route.fulfill({contentType:'application/javascript',body:"window.turnstile={ready(){throw new Error('Unexpected ready call')},render(el,opts){opts.callback('mock-token');return 1},reset(){}};window.axorynTurnstileLoaded?.();"});
   }
   return route.abort();
 });
 await page.goto('http://localhost:8080/');
 try { await page.locator('#form-contacto button[type=submit]').filter({visible:true}).waitFor({state:'attached'}); await page.waitForFunction(()=>!document.querySelector('#form-contacto button[type=submit]').disabled,{},{timeout:5000}); } catch { errors.push('Turnstile did not enable the contact form'); }
 await page.waitForTimeout(3000);
 await smoke.close();
} finally { await browser.close(); await writeFile('reports/accessibility.json',JSON.stringify(report,null,2)); }
console.log(JSON.stringify({errors,accessibilityViolations:report.reduce((a,r)=>a+r.violations.length,0)},null,2));
if(errors.length || report.some(r=>r.violations.length)) process.exitCode=1;
