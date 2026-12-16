import {readFileSync as read, writeFileSync as write} from 'node:fs';
const logos={};
const uri=name=>'data:image/svg+xml;base64,'+read('assets/'+name).toString('base64');
for(const p of ['CRM','DATA','PLAN'])for(const theme of ['Dark','Light']){
 const key=p+theme; logos[key]=uri('FlanPact-'+p+'-Text-on'+theme+'.svg')
}
let html=read('dist/index.html','utf8').replace(/<link rel="icon".*?<style>/s,'<link rel="icon" href="'+uri('favicon.svg')+'"><style>');
html=html.replace('const wordmark=p=>','const brandAssets='+JSON.stringify(logos)+';const wordmark=p=>').replace('assets/FlanPact-${p}-Text-on${t}.svg','${brandAssets[p+t]}');
if(!html.includes('brandAssets[p+t]'))throw Error("Missing logos");
const marks={};
for(const id of ['fp','crm','plan','data'])for(const theme of ['dark','light']){
 const key='product-'+id+'-'+theme+'.svg'; marks[key]=uri(key)
}
for(const p of ['CRM','DATA','PLAN'])for(const theme of ['Dark','Light']){
 for(const variant of ['Text','FP']){const key='FlanPact-'+p+'-'+variant+'-on'+theme+'.svg'; marks[key]=uri(key)}
}
html=html.replace('function assetURL(root, name) { return esc(root)+name; }',
 'const marks='+JSON.stringify(marks)+';function assetURL(root, name) { return marks[name] || esc(root)+name; }');
if(!html.includes('return marks[name] || esc(root)+name;'))throw Error("Missing embedded product logos");
// Refuse a stale build that would expose the workspace behind the login dialog.
for (const required of ['<div id="app" hidden>', '#app[hidden]{display:none!important}', '$("app").hidden = false;']) {
 if (!html.includes(required)) throw Error('Stale DATA build: workspace visibility guard missing: '+required);
}
write('../FlanPact-DATA-preview.html',html)
