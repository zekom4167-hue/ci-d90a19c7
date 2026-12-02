const LANGS=[["ar","العربية","🇪🇬","ar-EG"],["en","English","🇬🇧","en-US"],["fr","Français","🇫🇷","fr-FR"],["es","Español","🇪🇸","es-ES"],["de","Deutsch","🇩🇪","de-DE"],["it","Italiano","🇮🇹","it-IT"],["tr","Türkçe","🇹🇷","tr-TR"],["ru","Русский","🇷🇺","ru-RU"],["pt","Português","🇧🇷","pt-BR"],["hi","हिन्दी","🇮🇳","hi-IN"],["ur","اردو","🇵🇰","ur-PK"],["id","Indonesia","🇮🇩","id-ID"],["zh-CN","中文","🇨🇳","zh-CN"],["ja","日本語","🇯🇵","ja-JP"],["ko","한국어","🇰🇷","ko-KR"],["nl","Nederlands","🇳🇱","nl-NL"],["pl","Polski","🇵🇱","pl-PL"],["uk","Українська","🇺🇦","uk-UA"],["fa","فارسی","🇮🇷","fa-IR"],["he","עברית","🇮🇱","he-IL"],["sv","Svenska","🇸🇪","sv-SE"],["el","Ελληνικά","🇬🇷","el-GR"],["th","ไทย","🇹🇭","th-TH"],["vi","Tiếng Việt","🇻🇳","vi-VN"],["bn","বাংলা","🇧🇩","bn-BD"],["sw","Kiswahili","🇰🇪","sw-KE"],["fil","Filipino","🇵🇭","fil-PH"],["ms","Melayu","🇲🇾","ms-MY"],["ta","தமிழ்","🇮🇳","ta-IN"],["te","తెలుగు","🇮🇳","te-IN"],["mr","मराठी","🇮🇳","mr-IN"],["ro","Română","🇷🇴","ro-RO"],["cs","Čeština","🇨🇿","cs-CZ"],["hu","Magyar","🇭🇺","hu-HU"],["da","Dansk","🇩🇰","da-DK"],["fi","Suomi","🇫🇮","fi-FI"],["no","Norsk","🇳🇴","nb-NO"],["zh-TW","中文 (繁體)","🇹🇼","zh-TW"],["af","Afrikaans","🇿🇦","af-ZA"],["am","አማርኛ","🇪🇹","am-ET"]];

const DG=[];function diag(m){DG.push(new Date().toLocaleTimeString("en-GB")+" "+m);if(DG.length>40)DG.shift();const d=document.getElementById("diag");if(d)d.textContent=DG.join("\n")}
function arVoiceInfo(){const v=speechSynthesis.getVoices();const ar=v.filter(x=>x.lang.toLowerCase().startsWith("ar"));return "أصوات: "+v.length+" | عربي: "+ar.length}
let _unl=false;function unlockTTS(){if(_unl||!("speechSynthesis" in window))return;_unl=true;try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u);diag("فتحنا الصوت (unlock)")}catch(e){diag("unlock فشل")}}
document.addEventListener("pointerdown",unlockTTS,{once:true});
const $=id=>document.getElementById(id);
const sel=$("lang");LANGS.forEach((l,i)=>{const o=document.createElement("option");o.value=i;o.textContent=l[2]+" "+l[1];sel.appendChild(o)});
sel.value=localStorage.getItem("clang")||0;sel.onchange=()=>{localStorage.setItem("clang",sel.value);if(conn&&conn.open)conn.send({t:"hello",lang:me().code})};
const me=()=>({code:LANGS[sel.value][0],bcp:LANGS[sel.value][3],name:LANGS[sel.value][1]});
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const ROOM=new URLSearchParams(location.search).get("room");
let peer=null,conn=null,peerLang=null,active=false,speaking=false,rec=null,muted=false,voices=[];
function setSt(t,c){$("st").textContent=t;$("dot").className="dot "+(c||"")}
function add(kind,label,text,orig){const log=$("log");if(log.querySelector(".sub"))log.innerHTML="";const d=document.createElement("div");d.className="m "+kind;d.innerHTML="<small></small><div class='t' dir='auto'></div><div class='o' dir='auto'></div>";d.querySelector("small").textContent=label;d.querySelector(".t").textContent=text;d.querySelector(".o").textContent=orig||"";log.appendChild(d);log.scrollTop=log.scrollHeight}
const VS={rate:parseFloat(localStorage.getItem("vrate2")||"1"),vol:parseFloat(localStorage.getItem("vvol")||"1")};
function bestVoice(bcp){const pick=localStorage.getItem("vname:"+bcp.slice(0,2));if(pick){const pv=speechSynthesis.getVoices().find(v=>v.name===pick);if(pv)return pv}const vs=speechSynthesis.getVoices();const L=bcp.toLowerCase().replace("_","-");const p=L.slice(0,2);const c=vs.filter(v=>{const l=v.lang.toLowerCase().replace("_","-");return l===L||l.startsWith(p)});if(!c.length)return null;const sc=v=>{let x=0;const l=v.lang.toLowerCase().replace("_","-");if(l===L)x+=4;if(!v.localService)x+=3;if(/google|neural|natural|online|enhanced|premium/i.test(v.name))x+=3;return x};return c.sort((a,b)=>sc(b)-sc(a))[0]}
function loadV(){voices=speechSynthesis.getVoices()}if("speechSynthesis" in window){loadV();speechSynthesis.onvoiceschanged=loadV}
const TC=new Map();
function okT(t){if(!t)throw new Error("empty");return t}
async function gtx(text,from,to,client){const r=await fetch("https://translate.googleapis.com/translate_a/single?client="+client+"&dt=t&sl="+from+"&tl="+to+"&q="+encodeURIComponent(text));if(!r.ok)throw new Error("http");const j=await r.json();return okT(j[0].map(x=>x[0]).join(""))}
async function mym(text,from,to){const m=c=>c==="fil"?"tl":c;const r=await fetch("https://api.mymemory.translated.net/get?q="+encodeURIComponent(text)+"&langpair="+m(from)+"|"+m(to));const j=await r.json();if(j.responseStatus!==200)throw new Error("mm");return okT(j.responseData.translatedText)}
function firstOk(ps){return new Promise((res,rej)=>{let n=ps.length,e;ps.forEach(p=>p.then(res,x=>{e=x;if(--n===0)rej(e)}))})}
async function translate(text,from,to){
 if(from===to)return text;const k=from+">"+to+":"+text;if(TC.has(k)){diag("ترجمة من الكاش");return TC.get(k)}
 const t0=performance.now();
 const out=await firstOk([gtx(text,from,to,"gtx"),gtx(text,from,to,"dict-chrome-ex"),new Promise((r,j)=>setTimeout(()=>mym(text,from,to).then(r,j),700))]);
 diag("ترجمة خلصت في "+Math.round(performance.now()-t0)+" مللي");TC.set(k,out);if(TC.size>200)TC.delete(TC.keys().next().value);return out}
function chunks(t){const parts=t.match(/[^.!?؟،,;؛。]+[.!?؟،,;؛。]*/g)||[t];const out=[];let cur="";for(const p of parts){cur+=p;if(cur.trim().split(/\s+/).length>=4||/[.!?؟。]\s*$/.test(cur)){out.push(cur.trim());cur=""}}if(cur.trim()){if(out.length&&cur.trim().split(/\s+/).length<3)out[out.length-1]+=" "+cur.trim();else out.push(cur.trim())}return out.filter(Boolean)}
const SPOKEN=[];let lastSpeakEnd=0;
function speakOne(text,bcp){return new Promise(res=>{
 try{speechSynthesis.resume()}catch(e){}
 const u=new SpeechSynthesisUtterance(text);u.lang=bcp;u.pitch=1;u.rate=VS.rate;u.volume=VS.vol;
 const v=bestVoice(bcp);if(v)u.voice=v;else diag("مفيش صوت للغة "+bcp+" - بنستخدم الافتراضي");
 let d=false;const f=()=>{if(!d){d=true;res()}};
 u.onstart=()=>diag("بدأ النطق ("+bcp+(v?" - "+v.name:"")+")");u.onend=()=>f();u.onerror=e=>{diag("خطأ نطق: "+(e.error||"?"));if(e.error==="not-allowed"){const w=document.getElementById("env");if(w){w.classList.remove("hide");w.style.display="block";w.innerHTML="🔇 المتصفح منع الصوت لأنك لسه ماضغطتش على الصفحة. <b>اضغط على أي زرار (مثلا جرّب الصوت)</b> وبعدها هيشتغل."}_unl=false;document.addEventListener("pointerdown",unlockTTS,{once:true})}f()};
 setTimeout(()=>{if(!d){diag("النطق ماخلصش في الوقت");f()}},Math.min(20000,3000+text.length*180));
 speechSynthesis.speak(u)})}
async function speak(text,bcp){if(typeof muted!=="undefined"&&muted)return;if(!("speechSynthesis" in window)){diag("المتصفح مفيهوش نطق");return}
 if(speechSynthesis.speaking||speechSynthesis.pending){speechSynthesis.cancel();await new Promise(r=>setTimeout(r,80))}
 SPOKEN.push(NR(text));if(SPOKEN.length>6)SPOKEN.shift();
 const cl=chunks(text);for(let k=0;k<cl.length;k++){const c=cl[k];if(typeof muted!=="undefined"&&muted)break;await speakOne(c,bcp);if(k<cl.length-1)await new Promise(r=>setTimeout(r,/[.!?؟。]\s*$/.test(c)?280:140))}
 lastSpeakEnd=Date.now();await new Promise(r=>setTimeout(r,150))}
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
let RS={},RT=null;
const NR=x=>x.toLowerCase().replace(/[\p{P}\s]/gu,"");
function after(t,sent){if(!sent)return t;const ns=NR(sent);if(!NR(t).startsWith(ns))return null;let k=0,i=0;for(;i<t.length&&k<ns.length;i++){if(NR(t[i]))k++}return t.slice(i).replace(/^[\p{P}\s]+/u,"").trim()}
function isEcho(t){if(Date.now()-lastSpeakEnd>6000)return false;const n=NR(t);if(n.length<4)return false;return SPOKEN.some(x=>x.includes(n)||(n.length>8&&n.includes(x.slice(0,Math.min(x.length,12)))))}
function handleRes(e){if(speaking||Date.now()-lastSpeakEnd<500)return;let interim="";for(let i=e.resultIndex;i<e.results.length;i++){const r=e.results[i];const t=r[0].transcript.trim();if(isEcho(t)){diag("تجاهلنا صدى صوت الترجمة");continue}const st=RS[i]||(RS[i]={sent:""});
 if(r.isFinal){clearTimeout(RT);let rem=after(t,st.sent);if(rem===null){diag("النص اتعدّل بعد الإرسال الجزئي، تجاهلنا الباقي");rem=""}diag("نص نهائي: "+t);if(rem)send(rem);delete RS[i];$("live").textContent=""}
 else{interim=t;clearTimeout(RT);RT=setTimeout(()=>flush(i,t),600)}}
 if(interim)$("live").textContent="… "+interim}
function flush(i,t){const st=RS[i];if(!st)return;const rem=after(t,st.sent);if(rem===null)return;if(rem.split(/\s+/).length>=3||rem.length>=8){diag("إرسال جزئي: "+rem);send(rem);st.sent=t}}
function startRec(){RS={};if(!SR||!active||speaking)return;try{rec&&rec.abort()}catch(e){}
 rec=new SR();rec.lang=me().bcp;rec.continuous=true;rec.interimResults=true;
 rec.onresult=handleRes;
 rec.onstart=()=>diag("المايك بدأ يسمع");rec.onaudiostart=()=>diag("المايك التقط صوت");rec.onspeechstart=()=>diag("سمعت كلام");rec.onerror=e=>{diag("خطأ تعرف: "+e.error);if(e.error==="not-allowed"||e.error==="service-not-allowed"){active=false;setSt("المايك مرفوض. اسمح بيه من إعدادات Chrome.","")}};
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
window.__t={handleRes,RS:()=>RS,send,get conn(){return conn&&conn.open},get link(){return window.__link},setLang:i=>{sel.value=i}};

function refreshV(){diag(arVoiceInfo())}
if("speechSynthesis" in window){setTimeout(refreshV,800);speechSynthesis.addEventListener&&speechSynthesis.addEventListener("voiceschanged",refreshV)}
$("tv").onclick=async()=>{unlockTTS();diag("اختبار الصوت…");await speak("مرحبا، ده اختبار الصوت.","ar-EG");const l=me();if(l.code!=="ar")await speak("Hello, this is a voice test.",l.bcp)};
$("tm").onclick=async()=>{if(!SR){diag("مفيش SpeechRecognition في المتصفح ده");return}try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop());diag("إذن المايك تمام")}catch(e){diag("المايك مرفوض: "+e.name);return}
 const r=new SR();r.lang=me().bcp;r.onstart=()=>diag("اتكلم دلوقتي…");r.onerror=e=>diag("خطأ تعرف: "+e.error);r.onresult=e=>diag("سمعتك: "+e.results[0][0].transcript);r.onend=()=>diag("انتهى الاختبار");try{r.start()}catch(e){diag("start فشل")}};

(function(){const rt=$("vrate"),vl=$("vvol");if(rt){rt.value=VS.rate;rt.oninput=()=>{VS.rate=parseFloat(rt.value);localStorage.setItem("vrate2",rt.value)}}if(vl){vl.value=VS.vol;vl.oninput=()=>{VS.vol=parseFloat(vl.value);localStorage.setItem("vvol",vl.value)}}})();

function chkVoice(){const w=$("vw");if(!w||!("speechSynthesis" in window)||!speechSynthesis.getVoices().length)return;const l=me();if(bestVoice(l.bcp)){w.classList.add("hide")}else{w.classList.remove("hide");w.style.display="block";w.textContent="⚠️ مفيش صوت متسطب للغة "+l.name+" على الجهاز ده. الترجمة هتظهر كنص بس. سطّب صوتها من إعدادات تحويل النص إلى كلام (Google) وجرّب تاني."}}
sel.addEventListener("change",chkVoice);setTimeout(chkVoice,1200);if("speechSynthesis" in window)speechSynthesis.addEventListener&&speechSynthesis.addEventListener("voiceschanged",chkVoice);

function fillVS(){const el=$("vsel");if(!el||!("speechSynthesis" in window))return;const l=me(),p=l.bcp.slice(0,2).toLowerCase();const vs=speechSynthesis.getVoices().filter(v=>v.lang.toLowerCase().replace("_","-").startsWith(p));const cur=bestVoice(l.bcp);el.innerHTML="";if(!vs.length){el.innerHTML="<option>مفيش أصوات للغة دي</option>";return}vs.forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name+(v.localService?"":" (أونلاين)");el.appendChild(o)});if(cur)el.value=cur.name}
if($("vsel")){$("vsel").onchange=()=>{localStorage.setItem("vname:"+me().bcp.slice(0,2),$("vsel").value)};$("vtest").onclick=async()=>{unlockTTS();const l=me();await speak(l.code==="ar"?"مرحبا، أنا صوت الترجمة. كيف حالك اليوم؟":"Hello, this is the translation voice. How are you today?",l.bcp)};sel.addEventListener("change",fillVS);setTimeout(fillVS,1200);if("speechSynthesis" in window&&speechSynthesis.addEventListener)speechSynthesis.addEventListener("voiceschanged",fillVS)}
