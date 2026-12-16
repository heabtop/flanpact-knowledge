const panel=$("panel"), apiRoot="https://cloud-api.yandex.net/v1/disk", prefix="fp-data:",
 storage=(k,v,session=false)=>{
 try{
 const s=session?sessionStorage:localStorage;
 if(v===undefined)return s.getItem(prefix+k)||"";
 if(v===null)s.removeItem(prefix+k);else s.setItem(prefix+k,v)
 }catch{if(v!==undefined)throw Error("Разреши хранение данных в браузере.")}return ""
};
const session=(k,v)=>storage(k,v,true);
let localMode=false;
let token=session("access"), uid="", folder="", privateMode=false, active=false, busy=false, loading=false;
const wordmark=p=>["Dark","Light"].map(t=>`<img class="logo${t}" src="assets/FlanPact-${p}-Text-on${t}.svg" alt="FlanPact ${p}">`).join("");
const scopeKey=k=>privateMode&&!["theme","font","sidebar","toc"].includes(k)?uid+":"+folder+":"+k:k;
const sourceName=()=>localMode?"На компьютере · чтение":privateMode?(isPublic(folder)?"Общая папка · чтение":folder):"Общая база";
const action=(a,t,c="")=>`<button type="button" class="cmd ${c}" data-data="${a}">${t}</button>`;
const tool=(a,t,i)=>`<button type="button" class="iconbtn" data-data="${a}" title="${t}" aria-label="${t}">${i}</button>`;
const toolsBar=()=>localMode?tool("source","Сменить папку",I("folder")):privateMode?tool("refresh","Обновить",'<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.55" stroke-linecap="round" stroke-linejoin="round"><path d="M20 6v5h-5M20 11a8 8 0 1 0-2 7"/></svg>')+(isPublic(folder)?"":tool("new","Создать статью",'<svg viewBox="0 0 24 24" width="19" height="19" stroke="currentColor" stroke-width="1.55" stroke-linecap="round"><path d="M5 12h14M12 5v14"/></svg>')):"";
const isPublic=s=>s.startsWith("https://");

function normalize(raw){
 let s=raw.trim();
 if(/^https:\/\//i.test(s)){
 const u=new URL(s);
 if(!/^(disk\.yandex\.(ru|com)|yadi\.sk|disk\.360\.yandex\.ru)$/.test(u.hostname)||u.username||u.password||u.port)throw Error("Нужна ссылка на папку Яндекс Диска.");
 if(/^\/d\/[^/]+\/?$/.test(u.pathname))return u.origin+u.pathname;
 if(!/^\/(?:client\/)?disk(?:\/|$)/.test(u.pathname))throw Error("Открой папку в разделе «Файлы» или введи путь /База.");
 s=decodeURIComponent(u.pathname.replace(/^\/(?:client\/)?disk/,""))
 }
 s=s.replace(/^disk:/,"").replace(/^\/+|\/+$/g,"");
 if(!s||s.split("/").some(n=>!n||n==="."||n===".."||/[:\\\u0000-\u001f]/.test(n)))throw Error("Выбери отдельную папку, например /FlanPact.");
 return "/"+s
}
async function request(path,args={},method="GET"){
 const url=new URL(apiRoot+path);
 url.search=new URLSearchParams(args);
 const r=await fetch(url,{headers:{Authorization:"OAuth "+token},method,cache:"no-store",redirect:"error",signal:AbortSignal.timeout(30000)});
 if(!r.ok){
 if(r.status===401){token="";session("access",null)}
 throw Error(({401:"Войди через Яндекс заново.",403:"Нет прав на эту операцию. Проверь доступ приложения.",404:"Папка или файл не найдены.",409:"Это имя занято или родительская папка отсутствует.",429:"Слишком много запросов. Повтори позже.",507:"На Диске не хватает места."})[r.status]||"Яндекс Диск недоступен ("+r.status+").")
 }
 if(method==="GET")return r.json()
}
function checked(href){
 const u=new URL(href);
 if(u.protocol!=="https:"||!/(^|\.)yandex\.(ru|net|com)$/.test(u.hostname))throw Error("Неизвестный адрес передачи файла.");
 return u
}
function resource(root,path,op="",args={}){
 return isPublic(root)?request("/public/resources"+op,{public_key:root,path,...args}):request("/resources"+op,{path,...args})
}
async function idFor(str){return "k"+Array.from(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(str))),n=>n.toString(16).padStart(2,"0")).join("")}
function markdown(md,id){
 const fragment=document.createElement("template"),box=document.createElement("div"),toc=[];
 fragment.innerHTML=marked.parse(md);
 const tags="P DIV SPAN B STRONG EM I U S DEL PRE CODE BR HR BLOCKQUOTE UL OL LI H1 H2 H3 H4 H5 H6 TABLE THEAD TBODY TR TD TH A DETAILS SUMMARY".split(" ");
 function walk(node,out){
 for(const child of node.childNodes){
 if(child.nodeType===3){out.append(child.data);continue}
 if(child.namespaceURI!=="http://www.w3.org/1999/xhtml"||!tags.includes(child.tagName))continue;
 const tag=child.tagName;
 const el=document.createElement(tag==="H1"?"h2":tag);
 if(tag==="A"){
 try{const u=new URL(child.getAttribute("href"));if(["https:","http:","mailto:"].includes(u.protocol)){el.href=u.href;el.target="_blank";el.rel="noopener noreferrer"}}catch{}
 }
 walk(child,el);
 if(/^H[1-6]$/.test(tag)){el.id=id+"-"+toc.length;toc.push({id:el.id,title:el.textContent,level:Math.max(2,+tag[1])})}
 out.append(el)
 }}
 walk(fragment.content,box);
 return {html:box.innerHTML,toc,parts:box.textContent.split("\n"),minutes:Math.max(1,Math.ceil(md.split(/\s+/).length/200))}
}
async function loadFolder(root){
 const folders=[],docs=[],jobs=[],seen=new Set(),pub=isPublic(root);
 async function scan(path,parentId,trail){
 if(seen.has(path))throw Error("Повторяющийся путь папки.");
 seen.add(path);
 let offset=0,id;
 for(;;){
 const res=await resource(root,path,"",{limit:100,offset});
 if(res.type!=="dir"||!res._embedded)throw Error("Укажи папку, а не файл.");
 if(!offset){
 id=await idFor(uid+root+(res.resource_id||path));
 folders.push({id,parentId,name:res.name,path:[...trail,res.name].join(" / "),diskPath:path})
 }
 const {items,total}=res._embedded;
 for(const f of items){
 const next=path.replace(/\/$/,"")+"/"+f.name;
 if(f.type==="dir")await scan(next,id,[...trail,res.name]);
 else if(/\.md$/i.test(f.name))jobs.push({f,next,folderId:id})
 }
 offset+=items.length;
 if(!items.length||offset>=total)break;
 }}
 await scan(pub?"/":root,null,[]);
 let n=0;
 async function worker(){
 while(n<jobs.length){
 const {f,next,folderId}=jobs[n++];
 const {href}=await resource(root,next,"/download");
 const r=await fetch(checked(href),{cache:"no-store",credentials:"omit",signal:AbortSignal.timeout(45000)});
 if(!r.ok)throw Error("Не удалось прочитать "+f.name);
 const md=await r.text(),id=await idFor(uid+root+(f.resource_id||next));
 docs.push({id,folderId,title:f.name.replace(/\.md$/i,""),modifiedTime:f.modified,...markdown(md,id)});
 if($("stage"))$("stage").textContent="Загружено "+docs.length+" из "+jobs.length;
 }}
 await Promise.all(Array.from({length:3},worker));
 docs.sort((a,b)=>a.title.localeCompare(b.title,"ru",{numeric:true}));
 return {rootId:folders[0].id,folders,docs}
}
async function saveNew(dir,name,body){
 if(!name||name==="."||name===".."||/[/\\:\u0000-\u001f]/.test(name))throw Error("Введи название без слешей и двоеточий.");
 if(!body.trim())throw Error("Добавь текст статьи.");
 const path=dir+"/"+name+".md";
 const {href}=await request("/resources/upload",{path,overwrite:"false"});
 const r=await fetch(checked(href),{method:"PUT",credentials:"omit",body:new Blob([body],{type:"text/markdown;charset=utf-8"}),redirect:"error",signal:AbortSignal.timeout(45000)});
 if(!r.ok)throw Error("Не удалось сохранить. Проверь Диск перед повтором.");
}

let initialResolve;
const ready=new Promise(r=>initialResolve=r);
function show(title,body,wide=false){
 FPProductSwitch.close();
 panel.className=wide?"wide":"";
 panel.innerHTML=`<div class="settings-head"><span id="panelTitle">${title}</span>${active?tool("cancel","Закрыть",I("x")):""}</div><div class="pane">${body}<div role="status" id="stage"></div><div role="alert" id="issue"></div></div>`;
 if(!panel.open)panel.showModal()
}
function landing(){
 const local=location.protocol==="file:"||location.hostname==="localhost";
 show("База знаний",`<div class="welcome">${wordmark("DATA")}</div>${local?action("common","Посмотреть демо","primary")+action("local",active?"Вернуться к выбору локальной папки":"Открыть папку с компьютера")+'<input type="file" id="files" webkitdirectory multiple hidden>':action("auth","Войти через Яндекс","primary")+action("common","Открыть общую базу")}`)
}
function choose(){
 show("Папка на Яндекс Диске",`<label>Ссылка или путь к папке<input id="path" autocomplete="off" placeholder="/FlanPact" value="${esc(folder)}" aria-describedby="hint issue"></label><small id="hint">Для записи скопируй адрес открытой папки из браузера или введи путь. Публичные ссылки /d/ открываются только для чтения.</small>${action("select","Открыть папку","primary")}${action("create","Создать папку по пути")}${action("common","Открыть общую базу")}${action("logout","Выйти из Яндекса на этом сайте")}`)
}
function editor(){
 const select=library.folders.map(f=>`<option value="${esc(f.diskPath)}" ${f.id===route.id?"selected":""}>${esc(f.path)}</option>`).join("");
 show("Новая статья",`<label>Папка<select id="target">${select}</select></label><label>Название файла без .md<input id="name" autocomplete="off" aria-describedby="issue"></label><label>Текст Markdown<textarea id="body" placeholder="## Раздел"></textarea></label><div class="commands">${action("cancel","Отмена")}${action("save","Сохранить","primary")}</div>`,true)
}
function discard(){return !$("body")||!($("body").value||$("name").value)||confirm("Закрыть статью без сохранения?")}
panel.onclose=()=>{if(!panel.open)panel.innerHTML=""};
panel.oncancel=e=>{if(!active||busy||!discard())e.preventDefault()};
window.addEventListener("beforeunload",e=>{if($("body")&&($("body").value||$("name").value)){e.preventDefault();e.returnValue=""}});
function fail(e){
 const msg=e instanceof TypeError?"Не удалось подключиться. Проверь адрес папки, соединение и права приложения.":e.message;
 if(!$("issue"))landing();
 $("issue").textContent=msg;
 panel.querySelector("input")?.setAttribute("aria-invalid","true");
 if(location.protocol==="https:"&&!token&&!panel.querySelector('[data-data="auth"]'))$("issue").insertAdjacentHTML("afterend",action("auth","Войти через Яндекс"))
}
async function account(){
 const data=await request("",{fields:"user"});
 if(!data.user?.uid)throw Error("Не удалось определить владельца Диска.");
 uid=String(data.user.uid);folder=storage("folder:"+uid)
}
function start(data){
 active=true;panel.close();panel.innerHTML="";initialResolve(data)
}
function switchLibrary(data){
 if(active){history.replaceState(null,"","#catalog");location.reload()}
 else start(data)
}
function logout(){token="";session("access",null);session("state",null);storage("mode",null);history.replaceState(null,"",location.pathname);location.reload()}
function auth(){
 if(location.protocol!=="https:"&&location.hostname!=="localhost")throw Error("Открой опубликованный сайт по HTTPS для входа в Яндекс.");
 const state=crypto.randomUUID();session("state",state);
 session("return",location.hash.startsWith("#article/")?location.hash:"");
 location.assign("https://oauth.yandex.ru/authorize?"+new URLSearchParams({response_type:"token",client_id:config.client,redirect_uri:location.origin+location.pathname,state,force_confirm:"yes"}))
}
async function connect(path){
 $("stage").textContent="Загружаем статьи…";
 const data=active?await resource(path,isPublic(path)?"/":path,"",{limit:1}):await loadFolder(path);
 if(active&&data.type!=="dir")throw Error("Укажи папку, а не файл.");
 storage("folder:"+uid,path);storage("mode","disk");folder=path;privateMode=true;
 switchLibrary(data)
}
async function command(a){
 switch(a){
 case "local":if(active){session("demo",null);storage("mode",null);location.reload();return}$("files").disabled=false;$("files").click();break;
 case "cancel":if(discard()){panel.close();panel.innerHTML=""}break;

 case "auth":auth();break;
 case "common":privateMode=false;if(location.protocol==="file:")session("demo","1");storage("mode","common");switchLibrary(JSON.parse($("kb-data").textContent));break;
 case "logout":logout();break;
 case "source":
 if(!token){landing();break}
 if(uid){choose();break}
 show("Яндекс Диск","Проверяем доступ…");try{await account();choose()}catch(e){landing();throw e}break;
 case "create":case "select":{
 const path=normalize($("path").value);
 if(a==="create"){
 if(isPublic(path))throw Error("Введи личный путь, например /FlanPact.");
 await request("/resources",{path},"PUT")
 }
 await connect(path);break
 }
 case "refresh":location.reload();break;
 case "new":editor();break;
 case "save":{
 const name=$("name").value.trim().replace(/\.md$/i,""),dir=$("target").value;
 if(!library.folders.some(f=>f.diskPath===dir))throw Error("Выбери папку из списка.");
 $("stage").textContent="Сохраняем на Диск…";
 await saveNew(dir,name,$("body").value);
 panel.innerHTML="";history.replaceState(null,"","#catalog");location.reload();break
 }
 }}
document.addEventListener("click",async e=>{
 const el=e.target.closest("[data-data]");if(!el)return;
 e.preventDefault();e.stopImmediatePropagation();
 if(busy)return;
 if(active){
 if($("settingsModal").classList.contains("open"))closeModal("settingsModal");
 if($("app").classList.contains("drawer-open"))setDrawer(false,true)
 }
 busy=true;
 const buttons=[...panel.querySelectorAll("button,input:not([type=file]),textarea,select")];buttons.forEach(b=>b.disabled=true);
 if($("issue"))$("issue").textContent="";
 try{await command(el.dataset.data)}catch(err){if($("stage"))$("stage").textContent="";fail(err)}
 finally{buttons.forEach(b=>b.disabled=false);busy=false}
},true)
panel.addEventListener("input",e=>e.target.removeAttribute("aria-invalid"))
window.addEventListener("pageshow",e=>{if(e.persisted)location.reload()})
panel.addEventListener("change",async e=>{
 if(e.target.id!=="files")return;
 const list=Array.from(e.target.files).filter(f=>/\.md$/i.test(f.name));
 if(!list.length){fail(Error("В этой папке нет файлов .md"));return}
 busy=true;
 try{
 const folders=[],docs=[],ids=new Map();
 for(const f of list){
 const path=f.webkitRelativePath||"База/"+f.name;
 const parts=path.split("/").slice(0,-1);
 let parentId=null,trail="";
 for(const name of parts){
 trail+="/"+name;
 if(!ids.has(trail)){
 const id=await idFor(trail);ids.set(trail,id);folders.push({name,id,parentId,path:trail})
 }
 parentId=ids.get(trail)
 }
 const id=await idFor(path);
 docs.push({id,title:f.name.slice(0,-3),folderId:parentId,modifiedTime:new Date(f.lastModified).toISOString(),...markdown(await f.text(),id)})
 }
 localMode=privateMode=true;uid="local";folder=folders[0].name;
 start({docs,folders,rootId:folders[0].id})
 }catch(err){fail(err)}finally{busy=false}
});
async function boot(){
 try{
 const theme=JSON.parse(localStorage.getItem("flanpact-kb:theme")||'"dark"');
 document.documentElement.dataset.fpTheme=document.documentElement.dataset.theme=theme==="light"||theme==="system"&&matchMedia("(prefers-color-scheme:light)").matches?"light":"dark";
 }catch{}
 try{
 const args=new URLSearchParams(location.hash.slice(1));
 let callback=args.has("access_token")||args.has("error");
 if(callback){
 const state=session("state");session("state",null);
 history.replaceState(null,"",location.pathname);
 if(!state||args.get("state")!==state||!args.get("access_token"))throw Error("Вход не подтверждён. Попробуй ещё раз.");
 token=args.get("access_token");session("access",token);
 const dest=session("return");session("return",null);
 if(dest?.startsWith("#article/"))history.replaceState(null,"",dest)
 }
 if(callback||storage("mode")==="disk"&&token){
 show("Яндекс Диск","Открываем базу…");
 await account();
 if(!callback&&folder){try{await connect(folder)}catch(e){choose();fail(e)}}else choose()
 }else if(location.protocol==="file:"&&!session("demo")){landing()}else if(storage("mode")==="common"||location.hash.startsWith("#article/")&&storage("mode")!=="disk"){
 start(JSON.parse($("kb-data").textContent))
 }else landing()
 }catch(e){landing();fail(e)}
 return ready
}
