const LANGS=[["en","English","🇬🇧","en-US"],["fr","Français","🇫🇷","fr-FR"],["es","Español","🇪🇸","es-ES"],["de","Deutsch","🇩🇪","de-DE"],["it","Italiano","🇮🇹","it-IT"],["tr","Türkçe","🇹🇷","tr-TR"],["ru","Русский","🇷🇺","ru-RU"],["pt","Português","🇧🇷","pt-BR"],["hi","हिन्दी","🇮🇳","hi-IN"],["ur","اردو","🇵🇰","ur-PK"],["id","Indonesia","🇮🇩","id-ID"],["zh-CN","中文","🇨🇳","zh-CN"],["ja","日本語","🇯🇵","ja-JP"],["ko","한국어","🇰🇷","ko-KR"],["nl","Nederlands","🇳🇱","nl-NL"],["pl","Polski","🇵🇱","pl-PL"],["uk","Українська","🇺🇦","uk-UA"],["fa","فارسی","🇮🇷","fa-IR"],["he","עברית","🇮🇱","he-IL"],["sv","Svenska","🇸🇪","sv-SE"],["el","Ελληνικά","🇬🇷","el-GR"],["th","ไทย","🇹🇭","th-TH"],["vi","Tiếng Việt","🇻🇳","vi-VN"],["bn","বাংলা","🇧🇩","bn-BD"],["sw","Kiswahili","🇰🇪","sw-KE"],["fil","Filipino","🇵🇭","fil-PH"],["ms","Melayu","🇲🇾","ms-MY"],["ta","தமிழ்","🇮🇳","ta-IN"],["te","తెలుగు","🇮🇳","te-IN"],["mr","मराठी","🇮🇳","mr-IN"],["ro","Română","🇷🇴","ro-RO"],["cs","Čeština","🇨🇿","cs-CZ"],["hu","Magyar","🇭🇺","hu-HU"],["da","Dansk","🇩🇰","da-DK"],["fi","Suomi","🇫🇮","fi-FI"],["no","Norsk","🇳🇴","nb-NO"],["zh-TW","中文 (繁體)","🇹🇼","zh-TW"],["af","Afrikaans","🇿🇦","af-ZA"],["am","አማርኛ","🇪🇹","am-ET"]];

const DG=[];function diag(m){DG.push(new Date().toLocaleTimeString("en-GB")+" "+m);if(DG.length>40)DG.shift();const d=document.getElementById("diag");if(d)d.textContent=DG.join("\n")}
function arVoiceInfo(){const v=speechSynthesis.getVoices();const ar=v.filter(x=>x.lang.toLowerCase().startsWith("ar"));return "أصوات: "+v.length+" | عربي: "+ar.length}
let _unl=false;function unlockTTS(){if(_unl||!("speechSynthesis" in window))return;_unl=true;try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u);diag("فتحنا الصوت (unlock)")}catch(e){diag("unlock فشل")}}
document.addEventListener("pointerdown",unlockTTS,{once:true});
const $=id=>document.getElementById(id);
const APPVER="1.44.0";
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
function gl(){try{return JSON.parse(localStorage.getItem("gl")||"[]")}catch(e){return[]}}
function glMask(x){const toks=[];let o=String(x);gl().forEach(g=>{if(!g||!g.a)return;const rx=new RegExp("(^|[^\\w\\u0600-\\u06FF])("+String(g.a).replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+")(?![\\w\\u0600-\\u06FF])","gi");o=o.replace(rx,(m,p1)=>{toks.push(g.b||g.a);return p1+" zqg"+(toks.length-1)+"pqz "})});return{out:o,toks}}
function glUnmask(x,toks){return String(x).replace(/zqg(\d+)pqz/gi,(m,i)=>toks[+i]!==undefined?toks[+i]:m)}
async function translate(text,from,to){
 if(from===to)return text;const k=from+">"+to+":"+text;if(TC.has(k)){diag("ترجمة من الكاش");return TC.get(k)}
 const t0=performance.now();
 const gm=glMask(text);
 let out=await firstOk([gtx(gm.out,from,to,"gtx"),gtx(gm.out,from,to,"dict-chrome-ex"),new Promise((r,j)=>setTimeout(()=>mym(gm.out,from,to).then(r,j),700))]);
 if(out&&out.trim().toLowerCase()===text.trim().toLowerCase()&&/[a-zA-Z\u0600-\u06FF]/.test(text)){try{const alt=await mym(text,from,to);if(alt&&alt.trim().toLowerCase()!==text.trim().toLowerCase()){out=alt;diag("الترجمة طلعت زي الأصل - جرّبنا MyMemory")}}catch(e){}}
 out=glUnmask(out,gm.toks);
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
 const u=new SpeechSynthesisUtterance(text);u.lang=bcp;u.rate=rate||parseFloat(localStorage.getItem("rate_"+String(bcp).slice(0,2))||"1");u.volume=parseFloat(localStorage.getItem("vol")||"1");
 const vs=speechSynthesis.getVoices();const v=bestVoice(bcp);if(v){u.voice=v}else{diag("مفيش صوت للغة "+bcp+" - بنستخدم الافتراضي")}
 let d=false;const f=()=>{window.__speaking=false;if(!d){d=true;setTimeout(res,400)}};
 window.__speaking=true;u.onstart=()=>diag("بدأ النطق ("+bcp+")");u.onend=()=>{diag("خلص النطق");f()};u.onerror=e=>{diag("خطأ نطق: "+(e.error||"?"));if(e.error==="not-allowed"){const w=document.getElementById("env");if(w){w.classList.remove("hide");w.style.display="block";w.innerHTML="🔇 المتصفح منع الصوت لأنك لسه ماضغطتش على الصفحة. <b>اضغط على أي زرار (مثلا جرّب الصوت)</b> وبعدها هيشتغل."}_unl=false;document.addEventListener("pointerdown",unlockTTS,{once:true})}f()};
 setTimeout(()=>{if(!d)diag("النطق ماخلصش في الوقت - ممكن مفيش صوت متسطب أو الصوت واطي");f()},Math.min(25000,4000+text.length*180));
 if(speechSynthesis.speaking||speechSynthesis.pending){speechSynthesis.cancel();setTimeout(()=>speechSynthesis.speak(u),120)}else speechSynthesis.speak(u)})}
function listen(bcp){return new Promise((res,rej)=>{
 rec=new SR();rec.lang=bcp;rec.interimResults=false;rec.maxAlternatives=1;rec.continuous=false;
 let got="",fin=false;
 rec.onresult=e=>{if(window.__speaking){diag("سمعنا صوتنا وإحنا بنتكلم — اتجاهلنا");return}got=e.results[0][0].transcript};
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
   const fromC=isAr?AR.code:l[0],toC=isAr?l[0]:AR.code,bcpT=isAr?l[3]:AR.bcp;
   const parts=(heard.length>90)?chunks(heard):[heard];
   let lastOut="",firstMs=0;
   for(let i=0;i<parts.length;i++){
     let out;
     try{out=await translate(parts[i],fromC,toC)}
     catch(e){diag("فشل المحرك الأول، بنجرب MyMemory");setSt("الشبكة بطيئة… بحاول بمحرك تاني","sp");out=await mym(parts[i],fromC,toC)}
     if(i===0)firstMs=Math.round(performance.now()-t0);
     lastOut=out;turns++;lastLine={text:out,bcp:bcpT};
     const lab=(isAr?"إنت قلت":"صديقك قال")+(parts.length>1?(" ("+(i+1)+"/"+parts.length+")"):"")+" · ⚡"+firstMs+" ms";
     add(isAr?"me":"fr",lab,out,parts[i]);
     quality(parts[i],out,fromC,toC,lab);
     if(parts.length>1){setSt(isAr?"بقول الترجمة لصديقك…":"بقولك الترجمة…","sp");await speak(out,bcpT,parseFloat($("rate").value))}
   }
   updStats();
   setSt(isAr?"بقول الترجمة لصديقك…":"بقولك الترجمة…","sp");
   if(parts.length===1)await speak(lastOut,bcpT,parseFloat($("rate").value));
   turn=isAr?"fr":"ar";if(localStorage.getItem("hap")==="on"&&navigator.vibrate){try{navigator.vibrate(30)}catch(e){}}
  }catch(e){
   if(e.message==="mic"){setSt("المايك مرفوض. اسمح بالمايك من إعدادات المتصفح.","");running=false;break}
   if(e.message==="mic"){setSt("المايك وقف — بحاول أرجع…","sp");await new Promise(r=>setTimeout(r,1200));continue}
   setSt("مشكلة اتصال، بحاول تاني…","sp");await new Promise(r=>setTimeout(r,1500))}
 }
 focusMode(false);$("go").textContent="ابدأ الترجمة";$("go").classList.remove("stop")
}
$("skip").onclick=()=>{if(!running)return;turn=turn==="ar"?"fr":"ar";try{rec&&rec.abort()}catch(e){}speechSynthesis.cancel()};
$("go").onclick=async()=>{
 if(!SR){alert("افتح الصفحة في Chrome على أندرويد");return}
 if(running){running=false;try{rec&&rec.abort()}catch(e){}speechSynthesis.cancel();setSt("وقفت","");return}
 try{const s=await navigator.mediaDevices.getUserMedia({audio:{echoCancellation:true,noiseSuppression:true}});s.getTracks().forEach(t=>t.stop())}catch(e){setSt("المايك مرفوض","");return}
 running=true;focusMode(true);turn="ar";emptyN=0;turns=0;startedAt=Date.now();updStats();if(!window.__tick)window.__tick=setInterval(updStats,1000);$("go").textContent="إيقاف";$("go").classList.add("stop");
 try{if(navigator.wakeLock){window.__wl=await navigator.wakeLock.request("screen")}}catch(e){}
 document.addEventListener("visibilitychange",async()=>{if(document.visibilityState==="visible"&&running&&navigator.wakeLock){try{window.__wl=await navigator.wakeLock.request("screen")}catch(e){}}});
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


/* ---------- 1.26.0 per-sentence quality badge ---------- */
function toks(x){return String(x).toLowerCase().replace(/[^\w\u0600-\u06FF ]/g," ").split(/\s+/).filter(Boolean)}
function overlap(a,b){const A=new Set(toks(a)),B=new Set(toks(b));if(!A.size||!B.size)return 0;let h=0;A.forEach(w=>{if(B.has(w))h++});return h/Math.max(A.size,B.size)}
function quality(src,out,from,to,label){try{
 gtx(src,from,to,"dict-chrome-ex").then(alt=>{const sc=Math.round(overlap(out,alt)*100);
  const msgs=document.querySelectorAll("#log .m");const m=msgs[msgs.length-1];if(!m)return;
  const sm=m.querySelector("small");if(!sm)return;
  sm.textContent=label+(sc>=60?" · ✓ دقيق":" · ⚠️ راجع المعنى");sm.title="اتفاق المحركين: "+sc+"%"}).catch(()=>{})}catch(e){}}

/* ---------- 1.29.0 save & resume last call ---------- */
function saveCall(){try{localStorage.setItem("lastCall",JSON.stringify({at:Date.now(),txt:transcriptText(),lang:sel.value}))}catch(e){}}
(function(){const go=$("go");if(go)go.addEventListener("click",()=>{if(running)saveCall()});
 const saved=localStorage.getItem("lastCall");if(!saved)return;let o;try{o=JSON.parse(saved)}catch(e){return}
 if(!o||!o.txt)return;const d=document.createElement("div");d.className="card";d.style.borderColor="var(--line)";
 const t=document.createElement("div");t.style.cssText="font-size:13px;color:#dbe6ff;margin-bottom:8px";
 t.textContent="آخر مكالمة: "+new Date(o.at).toLocaleString("ar-EG")+" ("+o.txt.split("\n\n").length+" جملة)";d.appendChild(t);
 const r=document.createElement("div");r.className="row";const b=document.createElement("button");b.className="sm";b.textContent="⬇ نزّل نص آخر مكالمة";
 b.onclick=()=>{const bl=new Blob([o.txt],{type:"text/plain;charset=utf-8"});const a=document.createElement("a");a.href=URL.createObjectURL(bl);a.download="interp-last-call.txt";document.body.appendChild(a);a.click();a.remove()};
 r.appendChild(b);d.appendChild(r);const wrap=document.querySelector(".wrap");wrap.insertBefore(d,wrap.children[3])})();


/* ---------- 1.30.0 focus mode ---------- */
function focusMode(on){document.querySelectorAll(".card").forEach(c=>{if(c.querySelector(".how")||c.textContent.indexOf("افتح ماسنجر")>=0)c.style.display=on?"none":""});const sub=document.querySelector(".sub");if(sub&&sub.textContent.indexOf("التطبيق وسيط")>=0)sub.style.display=on?"none":""}
/* ---------- 1.31.0 text size ---------- */
(function(){const fs=localStorage.getItem("fsize")||"1";document.documentElement.style.setProperty("--msize",fs);
 const lg=document.getElementById("log");if(lg){const bar=document.createElement("div");bar.className="row";bar.style.marginBottom="8px";
  [["1","عادي"],["1.25","كبير"],["1.5","أكبر"]].forEach(o=>{const b=document.createElement("button");b.className="sm";b.textContent=o[1];b.style.flex="0 0 auto";
   b.onclick=()=>{localStorage.setItem("fsize",o[0]);document.documentElement.style.setProperty("--msize",o[0]);bar.querySelectorAll("button").forEach(x=>x.style.borderColor="");b.style.borderColor="var(--acc)"};
   if((localStorage.getItem("fsize")||"1")===o[0])b.style.borderColor="var(--acc)";bar.appendChild(b)});
  lg.parentNode.insertBefore(bar,lg)} })();
/* ---------- 1.34.0 log filter ---------- */
(function(){const lg=document.getElementById("log");if(!lg)return;const bar=document.createElement("div");bar.className="row";bar.style.marginBottom="8px";
 const mk=(k,lbl)=>{const b=document.createElement("button");b.className="sm";b.textContent=lbl;b.dataset.f=k;b.style.flex="0 0 auto";
  b.onclick=()=>{localStorage.setItem("logf",b.dataset.f);apply()};return b};
 const btns=[mk("all","الكل"),mk("me","أنا"),mk("fr","صديقك")];btns.forEach(b=>bar.appendChild(b));
 function apply(){const v=localStorage.getItem("logf")||"all";btns.forEach(b=>b.style.borderColor=(b.dataset.f===v)?"var(--acc)":"");
  document.querySelectorAll("#log .m").forEach(m=>{const isMe=m.classList.contains("me");m.style.display=(v==="all"||(v==="me"&&isMe)||(v==="fr"&&!isMe))?"":"none"})}
 apply();lg.parentNode.insertBefore(bar,lg)})();
/* ---------- 1.32.0 tap to copy + 1.33.0 offline banner ---------- */
document.addEventListener("click",e=>{const m=e.target.closest?e.target.closest("#log .m"):null;if(!m)return;const tx=m.querySelector(".t");if(!tx)return;
 try{navigator.clipboard.writeText(tx.textContent);const sm=m.querySelector("small");if(sm){const old=sm.textContent;sm.textContent=old+" · اتنسخت ✓";setTimeout(()=>sm.textContent=old,1200)}}catch(err){}});
window.addEventListener("offline",()=>{const w=document.getElementById("warn");if(w){w.style.background="#3a1b1b";w.style.borderColor="#7a2d2d";w.textContent="⚠️ النت قطع. المكالمة هتقف لحد ما يرجع.";w.style.display="block"}setSt("مفيش نت — بننتظر","")});
window.addEventListener("online",()=>{const w=document.getElementById("warn");if(w){w.style.display=""}setSt("رجع النت — كمّل","")});


/* ---------- 1.36.0 call summary ---------- */
function callSummary(){const sec=startedAt?Math.floor((Date.now()-startedAt)/1000):0;const mm=Math.floor(sec/60),ss=sec%60;
 return "مدة المكالمة: "+mm+" دقيقة و"+ss+" ثانية · عدد الجمل: "+turns}
function showSummary(){try{const d=document.createElement("div");d.className="card";d.style.borderColor="var(--acc)";
 const h=document.createElement("div");h.style.cssText="font-size:15px;color:var(--acc);margin-bottom:6px";h.textContent="ملخص المكالمة";
 const p2=document.createElement("div");p2.className="sub";p2.style.margin="0";p2.textContent=callSummary();d.appendChild(h);d.appendChild(p2);
 const lg=document.getElementById("log");if(lg)lg.parentNode.insertBefore(d,lg)}catch(e){}}

/* ---------- 1.39.0 connection check ---------- */
function connCheck(){const el=$("conn");if(!el)return;el.textContent="بفحص الاتصال…";const t0=performance.now();
 gtx("hello","en","ar","gtx").then(()=>{const ms=Math.round(performance.now()-t0);el.textContent="الاتصال: "+(ms<800?"سريع ✓":ms<1800?"متوسط":"بطيء ⚠️")+" ("+ms+" ms)";el.style.color=ms<1800?"var(--acc)":"var(--warn)"}).catch(()=>{el.textContent="الاتصال: مش واصل للترجمة ⚠️";el.style.color="var(--warn)"})}

(function initExtras(){
 const go=$("go");if(go)go.addEventListener("click",function(){if(!running&&turns>0)showSummary()});
 let chk=null;document.querySelectorAll(".card").forEach(function(c){if(!chk&&c.textContent.indexOf("فحص سريع")>=0)chk=c});
 if(chk){
   const row=chk.querySelector(".row");
   if(row){const b=document.createElement("button");b.className="sm";b.textContent="📶 فحص الاتصال";b.onclick=connCheck;row.appendChild(b)}
   const e=document.createElement("div");e.id="conn";e.className="sub";e.style.margin="8px 0 0";chk.appendChild(e);
 }
 const wrap=document.querySelector(".wrap");
 if(!wrap)return;
 const box=document.createElement("div");box.className="card";
 const tt=document.createElement("div");tt.style.cssText="font-size:14px;margin-bottom:8px;color:#dbe6ff";tt.textContent="قاموس الأسماء والمصطلحات (بتفضل زي ما هي)";box.appendChild(tt);
 const rowA=document.createElement("div");rowA.className="row";
 const inA=document.createElement("input");inA.placeholder="الاسم بالعربي";
 const inB=document.createElement("input");inB.placeholder="باللغة التانية";
 [inA,inB].forEach(function(x){x.style.cssText="flex:1;min-width:0;padding:10px;border-radius:12px;background:#0d2145;color:var(--txt);border:1px solid var(--line)";rowA.appendChild(x)});
 box.appendChild(rowA);
 const rowB=document.createElement("div");rowB.className="row";rowB.style.marginTop="8px";
 const addB=document.createElement("button");addB.className="sm";addB.textContent="+ ضيف";
 const clrB=document.createElement("button");clrB.className="sm";clrB.textContent="مسح القاموس";
 rowB.appendChild(addB);rowB.appendChild(clrB);box.appendChild(rowB);
 const list=document.createElement("div");list.id="glList";list.className="sub";list.style.margin="8px 0 0";box.appendChild(list);
 function renderGl(){var g=gl();list.textContent=g.length?g.map(function(x){return x.a+" = "+x.b}).join(" · "):"فاضي — ضيف الأسماء اللي مش عايزها تتترجم."}
 addB.onclick=function(){if(!inA.value.trim()||!inB.value.trim())return;var g=gl();g.push({a:inA.value.trim(),b:inB.value.trim()});localStorage.setItem("gl",JSON.stringify(g.slice(0,100)));inA.value="";inB.value="";renderGl()};
 clrB.onclick=function(){localStorage.setItem("gl","[]");renderGl()};
 renderGl();wrap.appendChild(box);
 const st2=$("st");
 if(st2&&st2.parentNode&&st2.parentNode.parentNode){
   const lab=document.createElement("label");lab.style.cssText="display:flex;gap:6px;align-items:center;margin:8px 2px 0;font-size:13px;color:var(--mut)";
   const cb=document.createElement("input");cb.type="checkbox";cb.checked=localStorage.getItem("hap")==="on";
   cb.onchange=function(){localStorage.setItem("hap",cb.checked?"on":"off")};
   lab.appendChild(cb);lab.appendChild(document.createTextNode("اهتزاز عند تبديل الدور"));
   st2.parentNode.parentNode.appendChild(lab);
 }
})();

/* ---------- 1.40.0 type during call + 1.42.0 save phrase + 1.44.0 share ---------- */
(function typedCall(){
 const go=$("go");if(!go)return;
 const box=document.createElement("div");box.className="card";box.id="typedBox";
 const t=document.createElement("div");t.style.cssText="font-size:14px;margin-bottom:8px;color:#dbe6ff";t.textContent="اكتب بدل ما تتكلم (لو الصوت مش واضح)";box.appendChild(t);
 const row=document.createElement("div");row.className="row";
 const inp=document.createElement("input");inp.id="typedIn";inp.placeholder="اكتب جملتك بالعربي…";inp.style.cssText="flex:1;min-width:0;padding:12px;border-radius:12px;background:#0d2145;color:var(--txt);border:1px solid var(--line);font-size:15px";
 const b=document.createElement("button");b.className="sm";b.id="typedSend";b.textContent="ترجم";b.style.flex="0 0 auto";
 row.appendChild(inp);row.appendChild(b);box.appendChild(row);
 go.parentNode.insertBefore(box,go.nextSibling);
 async function sendTyped(){const x=inp.value.trim();if(!x)return;inp.value="";const l=LANGS[sel.value];
  try{setSt("بترجم…","sp");const t0=performance.now();const out=await translate(x,AR.code,l[0]);const ms=Math.round(performance.now()-t0);
   add("me","إنت كتبت · ⚡"+ms+" ms",out,x);turns++;lastLine={text:out,bcp:l[3]};updStats();
   setSt("بقول الترجمة لصديقك…","sp");await speak(out,l[3],parseFloat($("rate").value));setSt("جاهز","")}
  catch(e){setSt("الترجمة فشلت — جرّب تاني","")}}
 b.onclick=sendTyped;inp.addEventListener("keydown",e=>{if(e.key==="Enter")sendTyped()});
 const sb=document.createElement("button");sb.className="sm";sb.textContent="⭐ احفظ آخر جملة كعبارة";
 sb.onclick=()=>{if(!lastLine){sb.textContent="مفيش جملة لسه";setTimeout(()=>sb.textContent="⭐ احفظ آخر جملة كعبارة",1200);return}
  try{const arr=JSON.parse(localStorage.getItem("myphr")||"[]");arr.unshift({a:lastLine.text,b:lastLine.bcp});localStorage.setItem("myphr",JSON.stringify(arr.slice(0,20)));
   sb.textContent="اتحفظت ✓";setTimeout(()=>sb.textContent="⭐ احفظ آخر جملة كعبارة",1200)}catch(e){}};
 box.appendChild(sb);
 const sh=document.createElement("button");sh.className="sm";sh.textContent="↗ شارك نص المكالمة";
 sh.onclick=async()=>{const txt=transcriptText();if(!txt)return;try{if(navigator.share){await navigator.share({text:txt})}else{await navigator.clipboard.writeText(txt);sh.textContent="اتنسخت ✓";setTimeout(()=>sh.textContent="↗ شارك نص المكالمة",1200)}}catch(e){}};
 box.appendChild(sh);
})();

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
