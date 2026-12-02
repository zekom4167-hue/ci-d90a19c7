const LANGS=[["ar","العربية","🇪🇬","ar-EG"],["en","English","🇬🇧","en-US"],["fr","Français","🇫🇷","fr-FR"],["es","Español","🇪🇸","es-ES"],["de","Deutsch","🇩🇪","de-DE"],["it","Italiano","🇮🇹","it-IT"],["tr","Türkçe","🇹🇷","tr-TR"],["ru","Русский","🇷🇺","ru-RU"],["pt","Português","🇧🇷","pt-BR"],["hi","हिन्दी","🇮🇳","hi-IN"],["ur","اردو","🇵🇰","ur-PK"],["id","Indonesia","🇮🇩","id-ID"],["zh-CN","中文","🇨🇳","zh-CN"],["ja","日本語","🇯🇵","ja-JP"],["ko","한국어","🇰🇷","ko-KR"],["nl","Nederlands","🇳🇱","nl-NL"],["pl","Polski","🇵🇱","pl-PL"],["uk","Українська","🇺🇦","uk-UA"],["fa","فارسی","🇮🇷","fa-IR"],["he","עברית","🇮🇱","he-IL"],["sv","Svenska","🇸🇪","sv-SE"],["el","Ελληνικά","🇬🇷","el-GR"],["th","ไทย","🇹🇭","th-TH"],["vi","Tiếng Việt","🇻🇳","vi-VN"],["bn","বাংলা","🇧🇩","bn-BD"],["sw","Kiswahili","🇰🇪","sw-KE"],["fil","Filipino","🇵🇭","fil-PH"]];
const $=id=>document.getElementById(id);
const sel=$("lang");LANGS.forEach((l,i)=>{const o=document.createElement("option");o.value=i;o.textContent=l[2]+" "+l[1];sel.appendChild(o)});
sel.value=localStorage.getItem("clang")||0;sel.onchange=()=>{localStorage.setItem("clang",sel.value);if(conn&&conn.open)conn.send({t:"hello",lang:me().code})};
const me=()=>({code:LANGS[sel.value][0],bcp:LANGS[sel.value][3],name:LANGS[sel.value][1]});
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const ROOM=new URLSearchParams(location.search).get("room");
let peer=null,conn=null,peerLang=null,active=false,speaking=false,rec=null,muted=false,voices=[];
function setSt(t,c){$("st").textContent=t;$("dot").className="dot "+(c||"")}
function add(kind,label,text,orig){const log=$("log");if(log.querySelector(".sub"))log.innerHTML="";const d=document.createElement("div");d.className="m "+kind;d.innerHTML="<small></small><div class='t' dir='auto'></div><div class='o' dir='auto'></div>";d.querySelector("small").textContent=label;d.querySelector(".t").textContent=text;d.querySelector(".o").textContent=orig||"";log.appendChild(d);log.scrollTop=log.scrollHeight}
function loadV(){voices=speechSynthesis.getVoices()}if("speechSynthesis" in window){loadV();speechSynthesis.onvoiceschanged=loadV}
async function translate(text,from,to){
 if(from===to)return text;
 try{const r=await fetch("https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl="+from+"&tl="+to+"&q="+encodeURIComponent(text));if(!r.ok)throw 0;const j=await r.json();const t=j[0].map(x=>x[0]).join("");if(!t)throw 0;return t}
 catch(e){const m=c=>c==="fil"?"tl":c;const r=await fetch("https://api.mymemory.translated.net/get?q="+encodeURIComponent(text)+"&langpair="+m(from)+"|"+m(to));const j=await r.json();if(j.responseStatus!==200)throw new Error("translate failed");return j.responseData.translatedText}}
function speak(text,bcp){return new Promise(res=>{if(muted||!("speechSynthesis" in window))return res();
 const u=new SpeechSynthesisUtterance(text);u.lang=bcp;u.rate=1;const v=voices.find(v=>v.lang===bcp)||voices.find(v=>v.lang.startsWith(bcp.slice(0,2)));if(v)u.voice=v;
 let d=false;const f=()=>{if(!d){d=true;setTimeout(res,500)}};u.onend=f;u.onerror=f;setTimeout(f,20000);speechSynthesis.speak(u)})}
const queue=[];let busy=false;
async function pump(){if(busy)return;busy=true;while(queue.length){const m=queue.shift();
 try{const out=await translate(m.text,m.lang,me().code);add("fr","صديقك قال",out,m.lang===me().code?"":m.text);
  speaking=true;try{rec&&rec.abort()}catch(e){}await speak(out,me().bcp);speaking=false;if(active)startRec()}
 catch(e){add("fr","صديقك (فشلت الترجمة)",m.text,"")}speaking=false}busy=false}
function onData(d){if(!d)return;if(d.t==="hello"){peerLang=d.lang;setSt("متصل مع صديقك ✓","ok");$("start").classList.remove("hide");$("start").disabled=false}
 else if(d.t==="msg"&&d.text){queue.push({text:d.text,lang:d.lang});pump()}}
function setup(c){conn=c;
 c.on("open",()=>{c.send({t:"hello",lang:me().code});setSt("متصل… في انتظار لغة صديقك","wait");$("start").classList.remove("hide")});
 c.on("data",onData);
 c.on("close",()=>{setSt("صديقك فصل","");active=false;try{rec&&rec.abort()}catch(e){}$("start").textContent="ابدأ الكلام";$("start").classList.remove("stop")});
 c.on("error",()=>setSt("مشكلة اتصال","")) }
function randCode(){const a="abcdefghjkmnpqrstuvwxyz23456789";let s="";const b=new Uint8Array(8);crypto.getRandomValues(b);b.forEach(x=>s+=a[x%a.length]);return s}
const ICE={config:{iceServers:[{urls:"stun:stun.l.google.com:19302"},{urls:"turn:openrelay.metered.ca:80",username:"openrelayproject",credential:"openrelayproject"},{urls:"turn:openrelay.metered.ca:443?transport=tcp",username:"openrelayproject",credential:"openrelayproject"}]}};
function createRoom(){const code=randCode();setSt("بنجهز الغرفة…","wait");
 peer=new Peer("tc-"+code,ICE);
 peer.on("open",()=>{const url=location.origin+location.pathname+"?room="+code;$("link").textContent=url;$("linkbox").classList.remove("hide");$("create").classList.add("hide");setSt("الغرفة جاهزة. ابعت اللينك وانتظر صديقك","wait");window.__link=url;
  $("copy").onclick=()=>navigator.clipboard&&navigator.clipboard.writeText(url).then(()=>$("copy").textContent="اتنسخ ✓");
  $("share").onclick=()=>navigator.share?navigator.share({title:"مكالمة مترجمة",url}):$("copy").click()});
 peer.on("connection",c=>{if(conn&&conn.open){c.close();return}setup(c)});
 peer.on("error",e=>{setSt("خطأ: "+e.type,"")})}
function joinRoom(){$("create").classList.add("hide");$("setupmsg").textContent="بتدخل الغرفة… اختار لغتك فوق.";setSt("بنوصل بصديقك…","wait");
 peer=new Peer(ICE);peer.on("open",()=>{const c=peer.connect("tc-"+ROOM,{reliable:true});setup(c);
  setTimeout(()=>{if(!(conn&&conn.open))setSt("مش قادر يوصل. اتأكد إن صديقك فاتح الغرفة ولسه شغالة.","")},15000)});
 peer.on("error",e=>setSt(e.type==="peer-unavailable"?"الغرفة مش موجودة أو صديقك قفلها":"خطأ: "+e.type,""))}
function send(text){if(!(conn&&conn.open))return;conn.send({t:"msg",text,lang:me().code});add("me","إنت قلت",text,"")}
function startRec(){if(!SR||!active||speaking)return;try{rec&&rec.abort()}catch(e){}
 rec=new SR();rec.lang=me().bcp;rec.continuous=true;rec.interimResults=true;
 rec.onresult=e=>{let interim="";for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];if(r.isFinal){const t=r[0].transcript.trim();if(t)send(t);$("live").textContent=""}else interim+=r[0].transcript}if(interim)$("live").textContent="… "+interim};
 rec.onerror=e=>{if(e.error==="not-allowed"||e.error==="service-not-allowed"){active=false;setSt("المايك مرفوض. اسمح بيه من إعدادات Chrome.","")}};
 rec.onend=()=>{if(active&&!speaking)setTimeout(startRec,250)};
 try{rec.start()}catch(e){}}
$("start").onclick=async()=>{
 if(active){active=false;try{rec&&rec.abort()}catch(e){}$("start").textContent="ابدأ الكلام";$("start").classList.remove("stop");setSt("وقفت المايك","ok");return}
 if(!SR){setSt("افتح الصفحة في Chrome","");return}
 try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});s.getTracks().forEach(t=>t.stop())}catch(e){setSt("المايك مرفوض","");return}
 active=true;$("start").textContent="إيقاف المايك";$("start").classList.add("stop");setSt("بسمعك… اتكلم","ok");try{navigator.wakeLock&&navigator.wakeLock.request("screen")}catch(e){}startRec()};
$("send").onclick=()=>{const t=$("txt").value.trim();if(t){send(t);$("txt").value=""}};
$("txt").onkeydown=e=>{if(e.key==="Enter")$("send").click()};
$("mute").onclick=()=>{muted=!muted;$("mute").textContent=muted?"🔊 شغّل صوت الترجمة":"🔇 اقفل صوت الترجمة";if(muted)speechSynthesis.cancel()};
$("leave").onclick=()=>{active=false;try{rec&&rec.abort()}catch(e){}try{conn&&conn.close();peer&&peer.destroy()}catch(e){}setSt("خلصت المكالمة","");location.href=location.pathname};
$("create").onclick=createRoom;
(function(){const ua=navigator.userAgent;const e=$("env");if(!SR||/FBAN|FBAV|Instagram|Messenger|WhatsApp|; wv\)|Line\//i.test(ua)){e.classList.remove("hide");e.innerHTML="⚠️ افتح اللينك في <b>Chrome</b> نفسه (مش من جوه ماسنجر أو واتساب أو إنستجرام)، وإلا المايك مش هيشتغل."}})();
if(ROOM)joinRoom();
window.__t={send,get conn(){return conn&&conn.open},get link(){return window.__link},setLang:i=>{sel.value=i}};
