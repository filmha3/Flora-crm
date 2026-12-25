import {existsSync,readFileSync} from 'node:fs';
const config=JSON.parse(readFileSync('vercel.json','utf8'));
for(const file of Object.keys(config.functions??{})){if(!existsSync(file))throw new Error(`Missing Vercel function: ${file}`);}
console.log('Vercel function paths OK');
