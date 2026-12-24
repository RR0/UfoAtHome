// Load published classes from local Git before measurement. Temporary modules
// use the real local HTTP origin, including Chrome's network-access protections.
import {execFileSync} from 'node:child_process'
import {mkdtempSync,writeFileSync,rmSync} from 'node:fs'
import {basename} from 'node:path'
import {transform} from 'esbuild'
export async function loadAerialBaseline(revision,origin){
 if(!/^[a-f0-9]{7,40}$/.test(revision))throw Error('Baseline revision must be a local commit hash')
 const base=new URL(origin).origin,directory=mkdtempSync('scripts/perf/.aerial-baseline-')
 const moduleBase=base+'/scripts/perf/'+basename(directory)
 const read=name=>execFileSync('git',['show',`${revision}:scripts/perf/${name}.ts`],{encoding:'utf8'})
 const compile=async source=>{
  const {code}=await transform(source,{loader:'ts',format:'esm',target:'es2022'})
  return code.replace(/from (["'])([^"']+)\1/g,(match,quote,path)=>{
   if(path==='three')return `from ${JSON.stringify(base+'/scripts/perf/render-test-three.mjs')}`
   if(path==='./gpu-bounded-scattering.js')return `from ${JSON.stringify(moduleBase+'/scattering.mjs')}`
   if(path.startsWith('../../src/'))return `from ${JSON.stringify(base+path.slice(5).replace(/\.js$/,'.ts'))}`
   if(path.startsWith('./'))return `from ${JSON.stringify(base+'/scripts/perf/'+path.slice(2).replace(/\.js$/,'.ts'))}`
   throw Error('Unsupported historical import: '+path)
  })
 }
 try{
  for(const [file,name]of [['scattering','gpu-bounded-scattering'],['reference','gpu-bounded-atmosphere-reference'],['certificate','gpu-aerial-path-certificate']])writeFileSync(directory+'/'+file+'.mjs',await compile(read(name)))
  writeFileSync(directory+'/harness.html','<!doctype html><body></body>')
  return {revision,harness:moduleBase+'/harness.html',reference:moduleBase+'/reference.mjs',certificate:moduleBase+'/certificate.mjs',dispose:()=>rmSync(directory,{recursive:true})}
 }catch(error){rmSync(directory,{recursive:true});throw error}
}
