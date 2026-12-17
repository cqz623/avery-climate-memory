'use strict';
// Optional launch availability diagnostic; never changes Safari settings.
const fs=require('node:fs'),path=require('node:path'),os=require('node:os');
const {webkit}=require(process.env.PLAYWRIGHT_REAL_MODULE||'playwright');
const out=path.resolve(__dirname,'../../validation/v10.2.5/webkit-availability.json');
(async()=>{const result={attemptedUtc:new Date().toISOString(),engine:'Playwright WebKit',executable:webkit.executablePath().replace(os.homedir(),'${USER_HOME}'),available:fs.existsSync(webkit.executablePath())};try{const b=await webkit.launch({headless:true});result.launched=true;result.version=await b.version();await b.close();}catch(e){result.launched=false;result.error=String(e.message).replaceAll(os.homedir(),'${USER_HOME}');}fs.mkdirSync(path.dirname(out),{recursive:true});fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');console.log(JSON.stringify(result));})();
