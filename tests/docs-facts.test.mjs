// Statements in the guides that have gone stale before, checked against the code.
import test from 'node:test';
import assert from 'node:assert/strict';
import {readFileSync,mkdtempSync,writeFileSync,rmSync} from 'node:fs';
import {tmpdir} from 'node:os';
import {join} from 'node:path';
import {pathToFileURL} from 'node:url';
import {createLayout} from '../model/index.mjs';
import {apiMarkdown} from '../tooling/api-markdown.mjs';

const read=path=>readFileSync(new URL('../'+path,import.meta.url),'utf8');

test('derived edges and centers can be edited through their references, as docs/model.md says',()=>{
 for(const [key,x] of [['left',200],['right',140],['centerX',170]]){
  const layout=createLayout({bounds:{width:400,height:300},objects:{a:{x:20,y:20,width:60,height:48}}});
  assert.ok(layout.edit(layout.refs.a[key],200).ok,key);
  assert.equal(layout.values.a.x,x,key);
  assert.equal(layout.edit('a',{[key]:200}).ok,false,key+' is not a patch key');
 }
 assert.doesNotMatch(read('docs/model.md'),/cannot edit one directly/i);
});

test('docs/compatibility.md states the declared Window Algebra peer range',()=>{
 const range=JSON.parse(read('package.json')).peerDependencies['@johnhenry/window-algebra'];
 assert.ok(read('docs/compatibility.md').includes(`the range Constrain declares (\`${range}\`)`));
});

test('the first example in docs/sync.md runs as written',async()=>{
 const block=read('docs/sync.md').match(/```js\n([\s\S]*?)```/)[1];
 const source=block
  .replace("'@johnhenry/constrain'",`'${new URL('../model/index.mjs',import.meta.url).href}'`)
  .replace(/'@johnhenry\/constrain\/(sync|core)'/g,(_,name)=>`'${new URL(`../model/${name}.mjs`,import.meta.url).href}'`);
 const dir=mkdtempSync(join(tmpdir(),'constrain-sync-doc-')),Channel=globalThis.BroadcastChannel,opened=[],log=console.log;
 globalThis.BroadcastChannel=class extends Channel{constructor(name){super(name);opened.push(this);}};
 console.log=()=>{};
 try{
  const file=join(dir,'example.mjs');writeFileSync(file,source);
  await import(pathToFileURL(file).href);
 }finally{console.log=log;globalThis.BroadcastChannel=Channel;for(const channel of opened)channel.close();rmSync(dir,{recursive:true,force:true});}
});

test('docs/api.md is up to date with the reference data (npm run docs:api)',()=>{
 assert.equal(read('docs/api.md'),apiMarkdown());
});
