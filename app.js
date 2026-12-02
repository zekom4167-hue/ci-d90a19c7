const LANGS=[["en","English","🇬🇧","en-US"],["fr","Français","🇫🇷","fr-FR"],["es","Español","🇪🇸","es-ES"],["de","Deutsch","🇩🇪","de-DE"],["it","Italiano","🇮🇹","it-IT"],["tr","Türkçe","🇹🇷","tr-TR"],["ru","Русский","🇷🇺","ru-RU"],["pt","Português","🇧🇷","pt-BR"],["hi","हिन्दी","🇮🇳","hi-IN"],["ur","اردو","🇵🇰","ur-PK"],["id","Indonesia","🇮🇩","id-ID"],["zh-CN","中文","🇨🇳","zh-CN"],["ja","日本語","🇯🇵","ja-JP"],["ko","한국어","🇰🇷","ko-KR"],["nl","Nederlands","🇳🇱","nl-NL"],["pl","Polski","🇵🇱","pl-PL"],["uk","Українська","🇺🇦","uk-UA"],["fa","فارسی","🇮🇷","fa-IR"],["he","עברית","🇮🇱","he-IL"],["sv","Svenska","🇸🇪","sv-SE"],["el","Ελληνικά","🇬🇷","el-GR"],["th","ไทย","🇹🇭","th-TH"],["vi","Tiếng Việt","🇻🇳","vi-VN"],["bn","বাংলা","🇧🇩","bn-BD"],["sw","Kiswahili","🇰🇪","sw-KE"],["fil","Filipino","🇵🇭","fil-PH"]];

const DG=[];function diag(m){DG.push(new Date().toLocaleTimeString("en-GB")+" "+m);if(DG.length>40)DG.shift();const d=document.getElementById("diag");if(d)d.textContent=DG.join("\n")}
function arVoiceInfo(){const v=speechSynthesis.getVoices();const ar=v.filter(x=>x.lang.toLowerCase().startsWith("ar"));return "أصوات: "+v.length+" | عربي: "+ar.length}
let _unl=false;function unlockTTS(){if(_unl||!("speechSynthesis" in window))return;_unl=true;try{const u=new SpeechSynthesisUtterance(" ");u.volume=0;speechSynthesis.speak(u);diag("فتحنا الصوت (unlock)")}catch(e){diag("unlock فشل")}}
document.addEventListener("pointerdown",unlockTTS,{once:true});
const $=id=>document.getElementById(id);
const AR={code:"ar",bcp:"ar-EG"};
const sel=$("lang");LANGS.forEach((l,i)=>{const o=document.createElement("option");o.value=i;o.textContent=l[2]+" "+l[1];sel.appendChild(o)});
sel.value=localStorage.getItem("lang")||0;sel.onchange=()=>localStorage.setItem("lang",sel.value);
const SR=window.SpeechRecognition||window.webkitSpeechRecognition;
const warn=$("warn");
warn.innerHTML="تنبيه صريح: "+(SR?"":"<b>المتصفح ده مش بيدعم التعرف على الصوت. افتح الصفحة في Chrome على أندرويد.</b><br>")+"• لو ماسنجر مسمعش صوت الترجمة أو صوتك اتكتم، ده قيد من أندرويد على المايك (التطبيق اللي قدامك بياخد المايك) ولازم نجرب على موبايلك.<br>• الصفحة بتقف لو قفلت الشاشة أو خرجت منها، فسيبها مفتوحة.<br>• الترجمة بتتأخر ٢ إلى ٥ ثواني بعد كل جملة.";
let running=false,turn="ar",rec=null,voices=[];
function loadVoices(){voices=speechSynthesis.getVoices();const s=$("ttsarvoice");const keep=s.value;s.innerHTML='<option value="">تلقائي</option>';voices.filter(v=>v.lang.startsWith("ar")).forEach(v=>{const o=document.createElement("option");o.value=v.name;o.textContent=v.name;s.appendChild(o)});s.value=keep}
if("speechSynthesis" in window){loadVoices();speechSynthesis.onvoiceschanged=loadVoices}
function setSt(t,c){$("st").textContent=t;$("dot").className="dot "+(c||"")}
function add(kind,label,text,orig){const log=$("log");if(log.querySelector(".sub"))log.innerHTML="";const d=document.createElement("div");d.className="m "+kind;d.innerHTML="<small></small><div class='t' dir='auto'></div><div class='o' dir='auto'></div>";d.querySelector("small").textContent=label;d.querySelector(".t").textContent=text;d.querySelector(".o").textContent=orig||"";log.appendChild(d);log.scrollTop=log.scrollHeight}
async function translate(text,from,to){
 try{
  const u="https://translate.googleapis.com/translate_a/single?client=gtx&dt=t&sl="+from+"&tl="+to+"&q="+encodeURIComponent(text);
  const r=await fetch(u);if(!r.ok)throw new Error("g "+r.status);const j=await r.json();const t=j[0].map(x=>x[0]).join("");if(!t)throw new Error("empty");return t
 }catch(e){
  const m=c=>c==="fil"?"tl":c;
  const r=await fetch("https://api.mymemory.translated.net/get?q="+encodeURIComponent(text)+"&langpair="+m(from)+"|"+m(to));
  const j=await r.json();if(!j.responseData||!j.responseData.translatedText||j.responseStatus!==200)throw new Error("translate failed");return j.responseData.translatedText}}
function speak(text,bcp,rate){return new Promise(res=>{if(typeof muted!=="undefined"&&muted)return res();if(!("speechSynthesis" in window)){diag("المتصفح مفيهوش نطق");return res()}
 try{speechSynthesis.resume()}catch(e){}
 const u=new SpeechSynthesisUtterance(text);u.lang=bcp;u.rate=rate||1;u.volume=1;
 const vs=speechSynthesis.getVoices();const v=vs.find(v=>v.lang===bcp)||vs.find(v=>v.lang.replace("_","-").toLowerCase().startsWith(bcp.slice(0,2).toLowerCase()));if(v){u.voice=v}else{diag("مفيش صوت للغة "+bcp+" - بنستخدم الافتراضي")}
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
async function loop(){
 const L=()=>LANGS[sel.value];
 while(running){
  try{
   const isAr=turn==="ar";const l=L();
   setSt(isAr?"بسمعك… اتكلم عربي":"بسمع صديقك… ("+l[1]+")",isAr?"ar":"fr");
   const heard=await listen(isAr?AR.bcp:l[3]);
   if(!running)break;
   if(!heard)continue;
   setSt("بترجم…","sp");
   const out=await translate(heard,isAr?AR.code:l[0],isAr?l[0]:AR.code);
   add(isAr?"me":"fr",isAr?"إنت قلت":"صديقك قال",isAr?out:out,heard);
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
 running=true;turn="ar";$("go").textContent="إيقاف";$("go").classList.add("stop");
 try{if(navigator.wakeLock)await navigator.wakeLock.request("screen")}catch(e){}
 loop()};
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
