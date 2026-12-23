"use strict";
const fs=require("fs"),path=require("path");
const hunks=JSON.parse(fs.readFileSync(path.join(__dirname,"perf60-hunks.json"),"utf8"));
function optimize60(input){
 let s=input.replace(/\r\n/g,"\n");
 for(let i=0;i<hunks.length;i++){const {old,new:out}=hunks[i],j=s.indexOf(old);
  if(j<0||s.indexOf(old,j+old.length)>=0)throw new Error("Performance60 context changed or ambiguous in hunk "+i+"; do not silently apply.");
  s=s.slice(0,j)+out+s.slice(j+old.length);}
 return s;
}
module.exports=optimize60;
if(require.main===module){
 const input=process.argv[2],out=process.argv[3];if(!input||!out||path.resolve(input)===path.resolve(out))throw new Error("usage: node apply-kernel.cjs input.js different-output.js");
 fs.writeFileSync(out,optimize60(fs.readFileSync(input,"utf8")),"utf8");console.log("Applied "+hunks.length+" checked source hunks");
}