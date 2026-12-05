const LANGS=[["en","English","🇬🇧","en-US"],["fr","Français","🇫🇷","fr-FR"],["es","Español","🇪🇸","es-ES"],["de","Deutsch","🇩🇪","de-DE"],["it","Italiano","🇮🇹","it-IT"],["tr","Türkçe","🇹🇷","tr-TR"],["ru","Русский","🇷🇺","ru-RU"],["pt","Português","🇧🇷","pt-BR"],["hi","हिन्दी","🇮🇳","hi-IN"],["ur","اردو","🇵🇰","ur-PK"],["id","Indonesia","🇮🇩","id-ID"],["zh-CN","中文","🇨🇳","zh-CN"],["ja","日本語","🇯🇵","ja-JP"],["ko","한국어","🇰🇷","ko-KR"],["nl","Nederlands","🇳🇱","nl-NL"],["pl","Polski","🇵🇱","pl-PL"],["uk","Українська","🇺🇦","uk-UA"],["fa","فارسی","🇮🇷","fa-IR"],["he","עברית","🇮🇱","he-IL"],["sv","Svenska","🇸🇪","sv-SE"],["el","Ελληνικά","🇬🇷","el-GR"],["th","ไทย","🇹🇭","th-TH"],["vi","Tiếng Việt","🇻🇳","vi-VN"],["bn","বাংলা","🇧🇩","bn-BD"],["sw","Kiswahili","🇰🇪","sw-KE"],["fil","Filipino","🇵🇭","fil-PH"],["ms","Melayu","🇲🇾","ms-MY"],["ta","தமிழ்","🇮🇳","ta-IN"],["te","తెలుగు","🇮🇳","te-IN"],["mr","मराठी","🇮🇳","mr-IN"],["ro","Română","🇷🇴","ro-RO"],["cs","Čeština","🇨🇿","cs-CZ"],["hu","Magyar","🇭🇺","hu-HU"],["da","Dansk","🇩🇰","da-DK"],["fi","Suomi","🇫🇮","fi-FI"],["no","Norsk","🇳🇴","nb-NO"],["zh-TW","中文 (繁體)","🇹🇼","zh-TW"],["af","Afrikaans","🇿🇦","af-ZA"],["am","አማርኛ","🇪🇹","am-ET"]];

const DG=[];function diag(m){DG.push(new Date().toLocaleTimeString("en-GB")+" "+m);if(DG.length>40)DG.shift();const d=document.getElementById("diag");if(d)d.textContent=DG.join("\n")}
function arVoiceInfo(){const v=speechSynthesis.getVoices();const ar=v.filter(x=>x.lang.toLowerCase().startsWith("ar"));return "أصوات: "+v.length+" | عربي: "+ar.length}
let _unl=false;function unlockTTS(){if(_unl||!("speechSynthesis" in window))return;_unl=true;try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u);diag("فتحنا الصوت (unlock)")}catch(e){diag("unlock فشل")}}
document.addEventListener("pointerdown",unlockTTS,{once:true});
const $=id=>document.getElementById(id);
const APPVER="1.24.0";
const AR={code:"ar",bcp:"ar-EG"};
const sel=$("lang");LANGS.forEach((l,i)=>{const o=document.createElement("option");o.value=i;o.textContent=l[2]+" "+l[1];sel.appendChild(o)});
sel.value=localStorage.getItem("lang")||0;sel.onchange=()=>localStorage.setItem("lang",sel.value);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const warn=$("warn");
warn.innerHTML="تنبيه صريح: "+(SR?"":"<b>المتصفح ده مش بيدعم التعرف على الصوت. افتح الصفحة في Chrome على أندرويد.</b><br>")+"• لو ماسنجر مسمعش صوت الترجمة أو صوتك اتكتم، ده قيد من أندرويد على المايك (التطبيق اللي قدامك بياخد المايك) ولازم نجرب على موبايلك.<br>• الصفحة بتقف لو قفلت الشاشة أو خرجت منها، فسيبها مفتوحة.<br>• الترجمة بتتأخر ٢ إلى ٥ ثواني بعد كل جملة.";
let running=false,turn="ar",rec=null,voices=[],emptyN=0,turns=0,startedAt=0;
function loadVoices(){voices=speechSynthesis.getVoices();const s=$("ttsarvoice");const keep=s.value;s.innerHTML='<option value="">تلقائي</option>';voices.filter(v=>v.lang.startsWith("ar")).forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name;s.appendChild(o)});s.value=keep}
if("speechSynthesis" in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}
function setSt(t,c){$("st").textContent=t;$("dot").className="dot "+(c||"")}
function add(kind,label,text,orig){const log=$("log");if(log.querySelector(".sub"))log.innerHTML="";const d=document.createElement("div");d.className="m "+kind;d.innerHTML="<small></small><div class='t' dir='auto'></div><div class='o' dir='auto'></div>";d.querySelector("small").textContent=label;d.querySelector(".t").textContent=text;d.querySelector(".o").textContent=orig||"";log.appendChild(d);log.scrollTop=log.scrollHeight}
const TC=new Map();
function okT(t){if(!t)throw new Error("empty");return t}
async function gtx(text,from,to,client){const r=await fetch("https://translate.googleapis.com/translate_a/single?client="+client+"&dt=t&sl="+from+"&tl="+to+"&q="+encodeURIComponent(text));if(!r.ok)throw new Error("http");const j=await r.json();return okT(j[0].map(x=>x[0]).join(""))}
async function mym(text,from,to){const m=c=>c==="fil"?"tl":c;const r=await fetch("https://api.mymemory.translated.net/get?q="+encodeURIComponent(text)+"&langpair="+m(from)+"|"+m(to));const j=await r.json();if(j.responseStatus!==200)throw new Error("mm");return okT(j.responseData.translatedText)}
function firstOk(ps){return new Promise((res,rej)=>{let n=ps.length,e;ps.forEach(p=>p.then(res,x=>{e=x;if(--n===0)rej(e)}))})}
async function translate(text,from,to){
 if(from===to)return text;const k=from+">"+to+":"+text;if(TC.has(k)){diag("ترجمة من الكاش");return TC.get(k)}
 const t0=performance.now();
 let out=await firstOk([gtx(text,from,to,"gtx"),gtx(text,from,to,"dict-chrome-ex"),new Promise((r,j)=>setTimeout(()=>mym(text,from,to).then(r,j),700))]);
 if(out&&out.trim().toLowerCase()===text.trim().toLowerCase()&&/[a-zA-Z\u0600-\u06FF]/.test(text)){try{const alt=await mym(text,from,to);if(alt&&alt.trim().toLowerCase()!==text.trim().toLowerCase()){out=alt;diag("الترجمة طلعت زي الأصل - جرّبنا MyMemory")}}catch(e){}}
 diag("ترجمة خلصت في "+Math.round(performance.now()-t0)+" مللي");TC.set(k,out);if(TC.size>200)TC.delete(TC.keys().next().value);return out}
function chunks(t){const parts=t.match(/[^.!?؟،,;؛。]+[.!?؟،,;؛。]*/g)||[t];const out=[];let cur="";for(const p of parts){cur+=p;if(cur.trim().split(/\s+/).length>=4||/[.!?؟。]\s*$/.test(cur)){out.push(cur.trim());cur=""}}if(cur.trim()){if(out.length&&cur.trim().split(/\s+/).length<3)out[out.length-1]+=" "+cur.trim();else out.push(cur.trim())}return out.filter(Boolean)}
const SPOKEN=[];let lastSpeakEnd=0;
function speakOne(text,bcp){return new Promise(res=>{
 try{speechSynthesis.resume()}catch(e){}
 const u=new SpeechSynthesisUtterance(text);u.lang=bcp;u.rate=VS.rate;u.volume=VS.vol;
 const v=bestVoice(bcp);if(v)u.voice=v;else diag("مفيش صوت للغة "+bcp+" - بنستخدم الافتراضي");
 let d=false;const f=()=>{if(!d){d=true;res()}};
 u.onstart=()=>diag("بدأ النطق ("+bcp+(v?" - "+v.name:"")+")");u.onend=()=>f();u.onerror=e=>{diag("خطأ نطق: "+(e.error||"?"));if(e.error==="not-allowed"){const w=document.getElementById("env");if(w){w.classList.remove("hide");w.style.display="block";w.innerHTML="🔇 المتصفح منع الصوت لأنك لسه ماضغطتش على الصفحة. <b>اضغط على أي زرار (مثلا جرّب الصوت)</b> وبعدها هيشتغل."}_unl=false;document.addEventListener("pointerdown",unlockTTS,{once:true})}f()};
 setTimeout(()=>{if(!d){diag("النطق ماخلصش في الوقت");f()}},Math.min(20000,3000+text.length*180));
 speechSynthesis.speak(u)})}
async function bestVoice(bcp){const vs=speechSynthesis.getVoices();const pref=localStorage.getItem("voice_"+String(bcp).toLowerCase().replace("_","-"));if(pref){const pv=vs.find(v=>v.name===pref);if(pv)return pv}const L=bcp.toLowerCase().replace("_","-");const p=L.slice(0,2);const c=vs.filter(v=>{const l=v.lang.toLowerCase().replace("_","-");return l===L||l.startsWith(p)});if(!c.length)return null;const sc=v=>{let x=0;const l=v.lang.toLowerCase().replace("_","-");if(l===L)x+=4;if(!v.localService)x+=3;if(/google|neural|natural|online|enhanced|premium/i.test(v.name))x+=3;return x};return c.sort((a,b)=>sc(b)-sc(a))[0]}
function speak(text,bcp,rate){return new Promise(res=>{if(typeof muted!=="undefined"&&muted)return res();if(!("speechSynthesis" in window)){diag("المتصفح مفيهوش نطق");return res()}
 try{speechSynthesis.resume()}catch(e){}
 const u=new SpeechSynthesisUtterance(text);u.lang=bcp;u.rate=rate||1;u.volume=parseFloat(localStorage.getItem("vol")||"1");
 const vs=speechSynthesis.getVoices();const v=bestVoice(bcp);if(v){u.voice=v}else{diag("مفيش صوت للغة "+bcp+" - بنستخدم الافتراضي")}
 let d=false;const f=()=>{if(!d){d=true;setTimeout(res,400)}};
 u.onstart=()=>diag("بدأ النطق ("+bcp+")");u.onend=()=>{diag("خلص النطق");f()};u.onerror=e=>{diag("خطأ نطق: "+(e.error||"?"));if(e.error==="not-allowed"){const w=document.getElementById("env");if(w){w.classList.remove("hide");w.style.display="block";w.innerHTML="🔇 المتصفح منع الصوت لأنك لسه ماضغطتش على الصفحة. <b>اضغط على أي زرار (مثلا جرّب الصوت)</b> وبعدها هيشتغل."}_unl=false;document.addEventListener("pointerdown",unlockTTS,{once:true})}f()};
 setTimeout(()=>{if(!d)diag("النطق ماخلصش في الوقت - ممكن مفيش صوت متسطب أو الصوت واطي");f()},Math.min(25000,4000+text.length*180));
 if(speechSynthesis.speaking||speechSynthesis.pending){speechSynthesis.cancel();setTimeout(()=>speechSynthesis.speak(u),120)}else speechSynthesis.speak(u)})}
function listen(bcp){return new Promise((res,rej)=>{
 rec=new SR();rec.lang=bcp;rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false;
 let got="",fin=false;
 rec.onresult=e=>{got=e.results[0][0].transcript};
 rec.onstart=()=>diag("المايك بدأ");rec.onerror=e=>{diag("خطأ تعرف: "+e.error);if(e.error==="not-allowed"||e.error==="service-not-allowed"){fin=true;rej(new Error("mic"))}};
 rec.onend=()=>{if(!fin){fin=true;res(got.trim())}};
 try{rec.start()}catch(e){res("")}})}
let lastLine=null;
function updStats(){const el=$("stats");if(!el)return;const sec=startedAt?Math.floor((Date.now()-startedAt)/1000):0;const mm=String(Math.floor(sec/60)).padStart(2,"0"),ss=String(sec%60).padStart(2,"0");el.textContent="⏱ "+mm+":"+ss+" · "+turns+" جملة"}async function loop(){
 const L=()=>LANGS[sel.value];
 while(running){
  try{
   const isAr=turn==="ar";const l=L();
   setSt(isAr?"بسمعك… اتكلم عربي":"بسمع صديقك… ("+l[1]+")",isAr?"ar":"fr");
   const heard=await listen(isAr?AR.bcp:l[3]);
   if(!running)break;
   if(!heard){emptyN++;if(emptyN>=2){turn="ar";emptyN=0;setSt("رجعنا لدورك — اتكلم عربي","ar")}continue}
   emptyN=0;
   if(!isAr&&/[\u0600-\u06FF]/.test(heard)&&!/[a-zA-Z]/.test(heard)){diag("سمعنا عربي وإحنا مستنيين صديقك — بنعتبره دورك")}
   setSt("بترجم…","sp");
   const t0=performance.now();
   const out=await translate(heard,isAr?AR.code:l[0],isAr?l[0]:AR.code);
   const ms=Math.round(performance.now()-t0);
   turns++;lastLine={text:out,bcp:isAr?l[3]:AR.bcp};add(isAr?"me":"fr",(isAr?"إنت قلت":"صديقك قال")+" · ⚡"+ms+" ms",out,heard);updStats();
   setSt(isAr?"بقول الترجمة لصديقك…":"بقولك الترجمة…","sp");
   await speak(out,isAr?l[3]:AR.bcp,parseFloat($("rate").value));
   turn=isAr?"fr":"ar";
  }catch(e){
   if(e.message==="mic"){setSt("المايك مرفوض. اسمح بالمايك من إعدادات المتصفح.","");running=false;break}
   setSt("مشكلة اتصال، بحاول تاني…","sp");await new Promise(r=>setTimeout(r,1500))}
 }
 $("go").textContent="ابدأ الترجمة";$("go").classList.remove("stop")
}
$("skip").onclick=()=>{if(!running)return;turn=turn==="ar"?"fr":"ar";try{rec&&rec.abort()}catch(e){}speechSynthesis.cancel()};
$("go").onclick=async()=>{
 if(!SR){alert("افتح الصفحة في Chrome على أندرويد");return}
 if(running){running=false;try{rec&&rec.abort()}catch(e){}speechSynthesis.cancel();setSt("وقفت","");return}
 try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});s.getTracks().forEach(t=>t.stop())}catch(e){setSt("المايك مرفوض","");return}
 running=true;turn="ar";emptyN=0;turns=0;startedAt=Date.now();updStats();if(!window.__tick)window.__tick=setInterval(updStats,1000);$("go").textContent="إيقاف";$("go").classList.add("stop");
 try{if(navigator.wakeLock)await navigator.wakeLock.request("screen")}catch(e){}
 loop()};

/* ---------- 1.16.0 call phrases ---------- */
const PHR=[["استنى لحظة من فضلك","One moment please"],["ممكن تعيد تاني؟","Could you repeat that?"],["اتكلم أبطأ لو سمحت","Please speak slower"],["ممكن تكتبها؟","Could you type it?"],["شكرًا","Thank you"]];
(function(){const go=$("go");if(!go)return;const card=document.createElement("div");card.className="card";
 const t=document.createElement("div");t.style.cssText="font-size:14px;margin-bottom:8px;color:#dbe6ff";t.textContent="عبارات سريعة وقت المكالمة";card.appendChild(t);
 const row=document.createElement("div");row.className="row";row.style.flexWrap="wrap";
 PHR.forEach(pr=>{const b=document.createElement("button");b.className="sm";b.style.flex="0 0 auto";b.textContent=pr[0];
  b.onclick=async()=>{unlockTTS();const l=LANGS[sel.value];add("me","عبارة سريعة",pr[1],pr[0]);setSt("بقول العبارة لصديقك…","sp");await speak(pr[1],l[3],parseFloat($("rate").value));setSt("جاهز","")};
  row.appendChild(b)});
 card.appendChild(row);go.parentNode.insertBefore(card,go)})();

/* ---------- 1.18.0 transcript export ---------- */
function transcriptText(){return Array.from(document.querySelectorAll("#log .m")).map(m=>{const who=m.querySelector("small")?m.querySelector("small").textContent:"";const tx=m.querySelector(".t")?m.querySelector(".t").textContent:"";const o=m.querySelector(".o")?m.querySelector(".o").textContent:"";return who+": "+tx+(o?"\n(الأصل: "+o+")":"")}).join("\n\n")}
(function(){const lg=document.getElementById("log");if(!lg)return;const card=lg.closest(".card");if(!card)return;const row=document.createElement("div");row.className="row";row.style.marginTop="10px";
 const c=document.createElement("button");c.className="sm";c.textContent="⧉ نسخ الحوار";c.onclick=async()=>{try{await navigator.clipboard.writeText(transcriptText());c.textContent="اتنسخ ✓";setTimeout(()=>c.textContent="⧉ نسخ الحوار",1500)}catch(e){}};
 const d=document.createElement("button");d.className="sm";d.textContent="⬇ تنزيل txt";d.onclick=()=>{const b=new Blob([transcriptText()],{type:"text/plain;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(b);a.download="interp-call-"+new Date().toISOString().slice(0,16).replace(/[:T]/g,"-")+".txt";document.body.appendChild(a);a.click();a.remove()};
 row.appendChild(c);row.appendChild(d);card.appendChild(row)})();

/* ---------- 1.17.0 friend voice picker ---------- */
(function(){const cards=document.querySelectorAll(".card");const card=cards[1];if(!card)return;const wrap=document.createElement("div");wrap.style.marginTop="10px";
 const lb=document.createElement("label");lb.textContent="صوت لغة صديقك";wrap.appendChild(lb);
 const s2=document.createElement("select");s2.id="ttsfvoice";wrap.appendChild(s2);
 function fill(){const l=LANGS[sel.value];const pref=String(l[3]).toLowerCase().replace("_","-");const p2=pref.slice(0,2);s2.innerHTML='<option value="">تلقائي</option>';
  speechSynthesis.getVoices().filter(v=>{const x=v.lang.toLowerCase().replace("_","-");return x===pref||x.startsWith(p2)}).forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name;s2.appendChild(o)});
  const cur=localStorage.getItem("voice_"+pref);if(cur)s2.value=cur}
 fill();sel.addEventListener("change",fill);if("speechSynthesis" in window)speechSynthesis.addEventListener("voiceschanged",fill);
 s2.onchange=()=>{const l=LANGS[sel.value];const pref=String(l[3]).toLowerCase().replace("_","-");if(s2.value)localStorage.setItem("voice_"+pref,s2.value);else localStorage.removeItem("voice_"+pref)};
 card.appendChild(wrap)})();


/* ---------- 1.22.0 volume + 1.24.0 stats + 1.23.0 repeat ---------- */
(function(){const cards=document.querySelectorAll(".card");const setCard=cards[1];if(setCard){const w=document.createElement("div");w.style.marginTop="10px";
 const lb=document.createElement("label");lb.textContent="صوت الترجمة";w.appendChild(lb);
 const v=document.createElement("select");v.id="vol";
 [["0.6","واطي"],["0.85","متوسط"],["1","عالي"]].forEach(o=>{const op=document.createElement("option");op.value=o[0];op.textContent=o[1];v.appendChild(op)});
 v.value=localStorage.getItem("vol")||"1";v.onchange=()=>localStorage.setItem("vol",v.value);w.appendChild(v);setCard.appendChild(w)}
 const st=$("st");if(st&&st.parentNode){const s2=document.createElement("span");s2.id="stats";s2.style.cssText="margin-inline-start:auto;color:var(--mut);font-size:13px";s2.textContent="⏱ 00:00 · 0 جملة";st.parentNode.appendChild(s2)}
 const go=$("go");if(go){const rb=document.createElement("button");rb.className="sm";rb.style.cssText="width:100%;margin-top:8px";rb.textContent="↺ أعيد آخر ترجمة";
  rb.onclick=async()=>{if(!lastLine){rb.textContent="مفيش جملة لسه";setTimeout(()=>rb.textContent="↺ أعيد آخر ترجمة",1200);return}unlockTTS();await speak(lastLine.text,lastLine.bcp,parseFloat($("rate").value))};
  go.parentNode.insertBefore(rb,go.nextSibling)}})();

if("serviceWorker" in navigator&&location.protocol.startsWith("http"))navigator.serviceWorker.register("sw.js");
if(location.search.includes("demo")){
 $("log").innerHTML="";add("me","إنت قلت (عرض تجريبي)","How are you doing today?","ازيك عامل ايه النهاردة؟");
 add("fr","صديقك قال (عرض تجريبي)","أنا بخير، شكرا. وأنت؟","I'm fine, thanks. And you?");
 add("me","إنت قلت (عرض تجريبي)","I'm great, I'm calling about the project.","أنا تمام، بتصل بخصوص المشروع.");
 setSt("بسمع صديقك… (English)","fr")}

// environment check: in-app browsers / WebViews lack speech recognition
(function(){const ua=navigator.userAgent;const inapp=/FBAN|FBAV|Instagram|Messenger|WhatsApp|; wv\)|Line\//i.test(ua);const e=$("env");
 if(!SR||inapp){e.style.display="block";e.innerHTML="⚠️ شكلك فاتح الصفحة من جوه تطبيق (ماسنجر/واتساب/إنستجرام) أو متصفح مش بيدعم الصوت. انسخ اللينك وافتحه في <b>Chrome</b> نفسه، وإلا المايك مش هيشتغل."}})();
$("tv").onclick=async()=>{unlockTTS();diag(arVoiceInfo());const l=LANGS[sel.value];$("tr").textContent="بنطق جملة تجريبية… (راجع سجل الفحص تحت)";await speak("مرحبا، ده اختبار الصوت العربي.",AR.bcp,1);const hasAr=voices.some(v=>v.lang.startsWith("ar"));$("tr").textContent=hasAr?"لو سمعت الجملة يبقى الصوت تمام. دلوقتي جرّب لغة صديقك من القائمة وكرر.":"مفيش صوت عربي متسطب على موبايلك. سطبه من إعدادات الموبايل: تحويل النص إلى كلام، وبعدين جرّب تاني."; await speak(({en:"Hello, this is a voice test.",fr:"Bonjour, ceci est un test.",es:"Hola, esto es una prueba.",de:"Hallo, das ist ein Test.",tr:"Merhaba, bu bir test."})[l[0]]||"Hello, this is a voice test.",l[3],1)};
$("tm").onclick=async()=>{if(!SR){$("tr").textContent="المتصفح مش بيدعم التعرف على الصوت. استخدم Chrome.";return}
 try{const st=await navigator.mediaDevices.getUserMedia({audio:true});st.getTracks().forEach(t=>t.stop())}catch(e){$("tr").textContent="المايك مرفوض. اسمح بيه من إعدادات الموقع في Chrome.";return}
 $("tr").textContent="اتكلم عربي دلوقتي…";try{const t=await listen(AR.bcp);$("tr").textContent=t?("سمعتك: "+t):"ما سمعتش حاجة. قرّب من المايك وجرّب تاني."}catch(e){$("tr").textContent="المايك مرفوض."}};
