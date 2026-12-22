import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
await mkdir('screenshots',{recursive:true});
const browser=await chromium.launch({args:['--no-sandbox','--enable-unsafe-swiftshader']});
const results=[];
try{
for(const [width,height] of [[3840,2160],[2560,1440],[1920,1080],[1440,900],[1366,768],[1024,768],[768,1024],[430,932],[390,844],[320,568]]){
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1});
 const errors=[];page.on('pageerror',e=>errors.push(e.message));
 try{
 await page.goto('http://localhost:8080/',{waitUntil:'domcontentloaded'});
 await page.waitForFunction(()=>document.querySelector('#eventstate')?.textContent==='PRE-GENESIS'||document.querySelector('#eventstate')?.textContent==='AWAITING-VALIDATION');
 await page.locator('#core').waitFor({state:'visible',timeout:10000});
 await page.waitForFunction(()=>{const c=document.querySelector('#core');return c.width>0&&c.height>0;});
 await page.screenshot({path:'screenshots/'+width+'x'+height+'.png',fullPage:true});
 const data=await page.evaluate(()=>({overflow:document.documentElement.scrollWidth>innerWidth,canvas:!!document.querySelector('#core')?.getContext('2d'),modules:document.querySelectorAll('#cards > a').length,desktopFit:innerWidth<1100||innerHeight<720||document.documentElement.scrollHeight<=innerHeight+2,clock:document.querySelector('#countdown').textContent,homeHeight:document.documentElement.scrollHeight}));
 await page.locator('a[href="#mining"]').first().click();
 await page.locator('#genesisheader').click();await page.locator('#verifyheader').click();
 await page.waitForFunction(()=>document.querySelector('#headerresult')?.textContent.includes('"meetsTarget": true'));
 results.push({width,height,...data,errors,passed:!data.overflow&&data.canvas&&data.modules===6&&data.desktopFit&&!errors.length});
 }catch(e){results.push({width,height,errors:[...errors,e.message],passed:false});}
 finally{await page.close();}
}
}finally{await browser.close();await writeFile('screenshots/results.json',JSON.stringify(results,null,2));}
console.log(JSON.stringify(results,null,2));assert.ok(results.every(r=>r.passed),'Visual QA checks failed');
