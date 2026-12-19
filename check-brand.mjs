import chromium from '@sparticuz/chromium'
import {chromium as pw} from '@playwright/test'
import assert from 'node:assert/strict'
const browser=await pw.launch({executablePath:await chromium.executablePath(),args:chromium.args.filter(a=>!a.includes("disable-web-security"))})
try{
const p=await browser.newPage()
await p.goto(new URL('./Footnotes.html',import.meta.url).href)
for (const width of [1280,390]){
await p.setViewportSize({width,height:900})
await p.locator('.firstnote').waitFor()
await p.screenshot({path:'/tmp/brand'+width+'.png'})
const target=p.locator('.citation').first()
await target.focus()
await p.keyboard.press('Enter')
await p.locator('dialog .refline').waitFor()
assert((await p.locator('dialog .scroll small').first().innerText()).startsWith('01 /'))
await p.keyboard.press('Escape')
await p.evaluate(()=>window.scrollTo(0,0))
console.log('Asterisk passed',width)
}
}finally{await browser.close()}
