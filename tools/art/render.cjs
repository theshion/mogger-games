const {chromium}=require('playwright'),fs=require('fs');const list=JSON.parse(fs.readFileSync(process.argv[2]));
(async()=>{const s=await require('./serve')();const b=await chromium.launch({args:['--use-gl=angle','--use-angle=swiftshader','--enable-unsafe-swiftshader']});const p=await b.newPage();p.on('pageerror',e=>console.log('ERR',e.message));
await p.goto(`http://127.0.0.1:${s.address().port}/art/render.html`);await p.waitForFunction('window.done',{timeout:90000});await p.waitForTimeout(300);
fs.mkdirSync('out',{recursive:true});
for(const [n,[w,h,o]] of Object.entries(list)){const u=await p.evaluate(([n,w,h,o])=>shot(n,w,h,o),[n,w,h,o]);fs.writeFileSync(`out/${n}.png`,Buffer.from(u.split(',')[1],'base64'))}await b.close();s.close()})()
