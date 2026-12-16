import assert from 'node:assert/strict';
import { chromium } from 'playwright';
import AxeBuilder from '@axe-core/playwright';
import { mkdir, writeFile } from 'node:fs/promises';
const browser = await chromium.launch({headless:true});
const errors=[], report=[];
await mkdir('reports',{recursive:true});
try {
 for (const width of [320,375,768,1440]) {
  const context=await browser.newContext({viewport:{width,height:900},reducedMotion:'reduce'});
  const page=await context.newPage();
  page.on('pageerror', e=>errors.push(String(e)));
  // Never send form submissions or load third-party services during tests.
  await page.route('**/*', route=>new URL(route.request().url()).hostname==='localhost'?route.continue():route.abort());
  for (const path of ['','casos/peluqueria.html','casos/dietetica.html','servicios/desarrollo-web.html','servicios/aplicaciones-de-gestion.html','servicios/automatizacion.html','condiciones-generales.html','404.html']) {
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
 const submissions = [];
 await page.route('**/*', route=>{
   const url=new URL(route.request().url());
   if(url.hostname==='localhost') return route.continue();
   if(url.hostname==='challenges.cloudflare.com' && url.pathname==='/turnstile/v0/api.js') {
     return route.fulfill({contentType:'application/javascript',body:"window.turnstile={ready(){throw new Error('Unexpected ready call')},render(el,opts){opts.callback('mock-token');return 1},reset(){}};window.axorynTurnstileLoaded?.();"});
   }
   if (url.hostname === 'axoryn-contact-worker.axoryn-studio.workers.dev') {
     const request = route.request();
     assert.equal(request.method(), 'POST');
     submissions.push(request.postDataJSON());
     return route.fulfill({ json: { success: true } });
   }
   return route.abort();
 });
 await page.goto('http://localhost:8080/');
 const form = page.getByRole('form', { name: 'Formulario de contacto' });
 const submit = form.getByRole('button', { name: 'Enviar mensaje' });
 await page.waitForFunction(() => !document.querySelector('#form-contacto button[type=submit]').disabled, {}, { timeout: 5000 });
 await form.getByLabel('Tu nombre').fill('Prueba local');
 await form.getByLabel('Tu correo electrónico').fill('prueba@example.com');
 await form.getByLabel('¿Qué necesitas?').selectOption('Otro');
 await form.getByLabel('Cuéntame tu idea').fill('Consulta simulada');
 await form.getByRole('checkbox').check();
 await submit.click();
 await form.getByText('¡Gracias! Tu mensaje me ha llegado.', { exact: false }).waitFor({ timeout: 5000 });
 assert.equal(submissions.length, 1);
 assert.equal(submissions[0].token, 'mock-token');
 assert.equal(submissions[0].Email, 'prueba@example.com');
 assert.equal(await form.getByLabel('Tu nombre').inputValue(), '');
 assert.equal(await submit.isDisabled(), true);

 await page.setViewportSize({ width: 375, height: 900 });
 const menu = page.getByRole('button', { name: 'Abrir menú' });
 await menu.focus();
 await page.keyboard.press('Enter');
 assert.equal(await page.locator('.menu-btn').getAttribute('aria-expanded'), 'true');
 await page.keyboard.press('Escape');
 assert.equal(await menu.getAttribute('aria-expanded'), 'false');
 assert.equal(await menu.evaluate(el => el === document.activeElement), true);

 const trigger = page.getByRole('button', { name: 'Ver capturas de la web y la aplicación del salón' });
 await trigger.focus();
 await page.keyboard.press('Enter');
 const project = page.locator('#proyecto-modal');
 const preview = project.getByRole('button', { name: 'Ampliar captura: Inicio de la aplicación de gestión' });
 await preview.focus();
 await page.keyboard.press('Enter');
 const viewer = page.getByRole('dialog', { name: 'Captura ampliada' });
 const expanded = viewer.locator('img');
 await expanded.waitFor();
 await page.waitForFunction(() => document.querySelector('.visor img').naturalWidth === 1672);
 assert.match(await expanded.evaluate(el => el.currentSrc), /gestion-demo-inicio\.webp$/);
 await page.keyboard.press('ArrowRight');
 assert.equal(await expanded.getAttribute('alt'), 'Agenda de la aplicación de gestión');
 await page.keyboard.press('Escape');
 assert.equal(await viewer.isVisible(), false);
 assert.equal(await preview.evaluate(el => el === document.activeElement), true);
 await page.keyboard.press('Escape');
 assert.equal(await project.isVisible(), false);
 assert.equal(await trigger.evaluate(el => el === document.activeElement), true);
 await smoke.close();
} finally { await browser.close(); await writeFile('reports/accessibility.json',JSON.stringify(report,null,2)); }
console.log(JSON.stringify({errors,accessibilityViolations:report.reduce((a,r)=>a+r.violations.length,0)},null,2));
if(errors.length || report.some(r=>r.violations.length)) process.exitCode=1;
