import { chromium } from 'playwright';
import { readFile } from 'node:fs/promises';
const svg=await readFile('img/axoryn/social-card.svg','utf8');
const browser=await chromium.launch({headless:true});
try {
 const page=await browser.newPage({viewport:{width:1200,height:630},deviceScaleFactor:1});
 await page.setContent('<style>html,body{margin:0;width:1200px;height:630px;overflow:hidden}svg{display:block}</style>'+svg);
 await page.screenshot({path:'img/axoryn/social-card.png'});
} finally {await browser.close();}
