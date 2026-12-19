import {createServer,loadEnv} from "vite";
import {randomUUID} from "node:crypto";
import {strict as assert} from "node:assert";
const env=loadEnv("development",process.cwd(),"GEMINI_");
if(!env.GEMINI_API_KEY?.trim()){console.error("Set GEMINI_API_KEY in .env.local first.");process.exit(1);}
const server=await createServer({server:{host:"127.0.0.1",port:5197,strictPort:true},logLevel:"error"});
try{
 await server.listen();
 const origin="http://127.0.0.1:5197";
 const id=randomUUID();
 const response=await fetch(origin+"/api/reflect",{method:"POST",headers:{"content-type":"application/json",origin},body:JSON.stringify({question:"Summarize the observation and note the evidence limitation.",records:[{id,date:"2026-01-02",text:"Fictional test: completed a writing project after protecting a quiet morning."}]}),signal:AbortSignal.timeout(50000)});
 const result=await response.json();
 if(!response.ok)throw Error("Gemini test failed (HTTP "+response.status+"). Check key/model/quota/connectivity.");
 assert(result.ids.includes(id));assert(result.body&&result.limits);
 console.log("PASS: a live Gemini response was returned and cited the supplied synthetic record.");
}finally{await server.close()}
