'use strict';
const {spawnSync}=require('node:child_process');
const path=require('node:path');
const command=process.env.PYTHON || (process.platform==='win32'?'python':'python3');
const args=['-X','utf8','-u',path.join(__dirname,'browser.py'),...process.argv.slice(2)];
const result=spawnSync(command,args,{stdio:'inherit',cwd:path.join(__dirname,'..')});
if(result.error)throw result.error;
process.exitCode=result.status??1;
