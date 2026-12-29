import "./agentverse.css";
/* Agentverse additive features for MusePrime (Apache-2.0 upstream).
   Original code. Local-first: state in localStorage, voice keys only in
   sessionStorage, never in code. No account automation is added here. */
type Worker={name:string;role:string;goal:string;backstory:string;voice:string;manager:string;budget:number;spent:number;status:string;character?:string;zone?:string};
type Item={title:string;body:string;tag:string};
type State={lang:"en"|"bn";glass:boolean;workers:Worker[];spaces:Item[];notes:Item[];tasks:string[];approvals:string[];log:string[];transcript:string[];computer:string;agentAccess:string;allowlist:string;engine:string;autoSend:boolean;voiceLang:string;voicePreset:string;caps:Record<string,string>;night:boolean;theme:string;notifs:string[];backupEvery:string;installed:string[];tourDone:boolean;usage:Record<string,number>;stock:Item[];publishQ:string[];talk:string[];tgChat:string;tgOn:boolean};
const KEY="agentverse_contrib_v1";
const def:State={lang:"en",glass:true,workers:[],spaces:[],notes:[],tasks:[],approvals:[],log:[],transcript:[],computer:"single",agentAccess:"single",allowlist:"",engine:"local",autoSend:false,voiceLang:"bn-en-mix",voicePreset:"local-kokoro-local",caps:{},night:false,theme:"sky",notifs:[],backupEvery:"weekly",installed:[],tourDone:false,usage:{},stock:[],publishQ:[],talk:[],tgChat:"",tgOn:false};
let s:State={...def}; try{s={...def,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{}
const save=()=>localStorage.setItem(KEY,JSON.stringify(s));
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const L=(en:string,bn:string)=>s.lang==="bn"?bn:en;
const log=(m:string)=>{s.log.unshift(new Date().toLocaleTimeString()+" "+m);s.log=s.log.slice(0,80);save()};
let open=true,mini=false,tab="voice",recording=false,meetingOn=false,turn=0,muted=false,rot=-8,zoom=1,speakingIdx=-1;
const engines=["local","meta","elevenlabs","openai","azure","gemini","grok","copilot"];
/* Natural voice catalog. Cloud voices are key-gated selectors only: selecting
   one sets engine+voice name for when the user adds their own API key; until
   then local speechSynthesis speaks with the preset pitch/rate. Grok/Copilot
   entries are style presets, not copied/cloned voices. */
type VoicePreset={id:string;group:string;engine:string;voice:string;lang:string;style:string;pitch:number;rate:number};
const vp=(group:string,engine:string,voice:string,lang:string,style:string,pitch:number,rate:number):VoicePreset=>({id:engine+"-"+voice.toLowerCase().replace(/[^a-z0-9]+/g,"-"),group,engine,voice,lang,style,pitch,rate});
const VOICES:VoicePreset[]=[
 vp("Meta Muse Realtime","meta","Muse Natural Warm","BN/HI/EN","warm natural conversation",1,1),
 vp("Meta Muse Realtime","meta","Muse Natural Bright","BN/HI/EN","bright friendly",1.12,1.02),
 vp("Meta Muse Realtime","meta","Muse Calm Narrator","BN/HI/EN","calm narration",.9,.94),
 vp("Meta Muse Realtime","meta","Muse Expressive Friend","BN/HI/EN","expressive, emotional",1.08,1.05),
 ...[["marin","latest natural, warm (recommended)",1,1],["cedar","latest natural, deep (recommended)",.82,.98],
 ["alloy","neutral balanced",.95,1],["ash","clear confident",.9,1],["ballad","soft storytelling",1.05,.95],
 ["coral","bright cheerful",1.15,1.03],["echo","deep calm",.8,.97],["fable","expressive storyteller",1,1],
 ["nova","energetic friendly",1.18,1.05],["onyx","deep authoritative",.75,.95],["sage","gentle wise",.92,.96],
 ["shimmer","light bright",1.22,1.02],["verse","poetic expressive",1.02,.97]]
 .map(([v,st,pi,ra])=>vp("OpenAI / ChatGPT voices","openai",v as string,"BN/HI/EN (multilingual)",st as string,pi as number,ra as number)),
 vp("ElevenLabs expressive","elevenlabs","Expressive Warm","BN best / HI / EN","highly expressive natural",1.02,1),
 vp("ElevenLabs expressive","elevenlabs","Storyteller Pro","BN/HI/EN","audiobook narration",.95,.94),
 vp("ElevenLabs expressive","elevenlabs","Conversational Natural","BN/HI/EN","real conversation feel",1,1.03),
 vp("ElevenLabs expressive","elevenlabs","Narration Deep","HI/EN","deep documentary",.8,.95),
 vp("Azure DragonHD","azure","DragonHD Natural Female","BN/HI/EN","HD natural female",1.1,1),
 vp("Azure DragonHD","azure","DragonHD Natural Male","BN/HI/EN","HD natural male",.85,1),
 vp("Azure DragonHD","azure","DragonHD Expressive","BN/HI/EN","expressive HD",1.05,1.04),
 vp("Azure DragonHD","azure","DragonHD Multilingual","BN/HI/EN","language switching",1,1),
 ...[["Zephyr","bright"],["Puck","upbeat"],["Charon","informative"],["Kore","firm"],["Fenrir","excitable"],
 ["Leda","youthful"],["Aoede","breezy"],["Callirrhoe","easy-going"],["Umbriel","easy-going deep"],["Algieba","smooth"],
 ["Despina","smooth soft"],["Achernar","soft"],["Alnilam","firm deep"],["Gacrux","mature"],["Pulcherrima","forward"],
 ["Sulafat","warm"]].map(([v,st],i)=>vp("Gemini TTS voices","gemini",v,"BN/HI/EN",st+" natural",.85+(i%5)*.09,.96+(i%3)*.03)),
 vp("Grok-style expressive presets","grok","Ara","EN/HI","warm expressive (Grok-style preset)",1.1,1.02),
 vp("Grok-style expressive presets","grok","Rex","EN/HI","bold confident (Grok-style preset)",.82,1),
 vp("Grok-style expressive presets","grok","Sal","EN/HI","smooth relaxed (Grok-style preset)",.95,.98),
 vp("Grok-style expressive presets","grok","Eve","EN/HI","bright expressive (Grok-style preset)",1.18,1.04),
 vp("Grok-style expressive presets","grok","Leo","EN/HI","deep charismatic (Grok-style preset)",.78,.97),
 vp("Copilot-style natural presets","copilot","Copilot Natural Warm","BN/HI/EN","warm assistant (Copilot-style preset)",1.02,1),
 vp("Copilot-style natural presets","copilot","Copilot Natural Bright","BN/HI/EN","bright assistant (Copilot-style preset)",1.14,1.03),
 vp("Copilot-style natural presets","copilot","Copilot Calm Guide","BN/HI/EN","calm guide (Copilot-style preset)",.92,.95),
 vp("Copilot-style natural presets","copilot","Copilot Expressive","BN/HI/EN","expressive assistant (Copilot-style preset)",1.08,1.05),
 vp("Local device voices","local","Local System Voice","device BN/HI/EN","offline, no key",1,1),
 vp("Local downloadable engines","local","Piper Local","EN/HI (+many)","offline Piper voice, same for all agents",1,1),
 vp("Local downloadable engines","local","Kokoro Local","EN/HI","offline Kokoro natural voice, same for all agents",1.05,1),
 vp("Local downloadable engines","local","MMS Bangla Local","BN","offline MMS Bangla voice, same for all agents",1,.98),
 vp("Local downloadable engines","local","MMS Hindi Local","HI","offline MMS Hindi voice, same for all agents",1,.98),
 vp("Local downloadable engines","local","XTTS Local","EN/HI (+clone own voice)","offline XTTS expressive, same for all agents",1,1),
 vp("Local downloadable engines","local","F5-TTS Local","EN/ZH (+clone own voice)","offline F5 natural clone style",1,1),
 vp("Local downloadable engines","local","StyleTTS2 Local","EN","offline StyleTTS2 human style",1,.98),
 vp("Local downloadable engines","local","Spark-TTS Local","EN/ZH (+clone own voice)","offline Spark expressive style",1,1),
 vp("Local downloadable engines","local","Dia Local","EN dialogue","offline Dia ultra-expressive dialogue style",1.05,1.03),
 vp("Local downloadable engines","local","Orpheus Local","EN emotion tags","offline Orpheus empathetic style",1.02,1),
];
const presetById=(id:string)=>VOICES.find(v=>v.id===id)||VOICES[4];
const curPreset=()=>presetById(s.voicePreset);
function voiceOptions(sel:string):string{
  const groups=[...new Set(VOICES.map(v=>v.group))];
  return groups.map(g=>`<optgroup label="${esc(g)}">${VOICES.filter(v=>v.group===g).map(v=>`<option value="${v.id}" ${sel===v.id?"selected":""}>${esc(v.voice)} · ${esc(v.style)} · ${esc(v.lang)}</option>`).join("")}</optgroup>`).join("");
}
/* Downloadable open local voice engines: same voice for every agent/model,
   fully offline, no API key. Proprietary Meta/OpenAI/Grok/Copilot voices
   cannot be downloaded - they stay cloud/key-gated presets above. */
type LocalEngine={name:string;kind:string;size:string;ram:string;lang:string;license:string;url:string;setup:string};
const LOCAL_ENGINES:LocalEngine[]=[
 {name:"Piper",kind:"TTS (speak)",size:"~60-100 MB per voice",ram:"~200 MB",lang:"EN/HI + 30 languages",license:"MIT, free",url:"https://github.com/rhasspy/piper",setup:"Download piper release + a voice .onnx from huggingface.co/rhasspy/piper-voices, put both in one folder, select Piper Local above."},
 {name:"Kokoro-82M",kind:"TTS (speak, natural)",size:"~330 MB model",ram:"~1 GB",lang:"EN/HI + more",license:"Apache-2.0, free",url:"https://huggingface.co/hexgrad/Kokoro-82M",setup:"Download Kokoro-82M model, run with kokoro python package or ONNX build, select Kokoro Local above."},
 {name:"Whisper.cpp",kind:"STT (listen / voice command)",size:"tiny 75 MB / base 142 MB / small 466 MB",ram:"~500 MB-1 GB",lang:"BN/HI/EN recognition",license:"MIT, free",url:"https://github.com/ggerganov/whisper.cpp",setup:"Download whisper.cpp release + ggml model (small = best Bangla), mic command works offline."},
 {name:"MMS TTS (Meta open)",kind:"TTS (speak)",size:"~145 MB per language",ram:"~500 MB",lang:"BN (mms-tts-ben) / HI (mms-tts-hin) / EN",license:"CC-BY-NC, research/personal",url:"https://huggingface.co/facebook/mms-tts-ben",setup:"Download facebook/mms-tts-ben for Bangla, mms-tts-hin for Hindi, run via transformers/ONNX, select MMS Local above."},
 {name:"Coqui XTTS v2",kind:"TTS expressive + own-voice clone",size:"~1.8 GB model",ram:"~4 GB (GPU better)",lang:"EN/HI + 15 languages",license:"CPML, non-commercial only",url:"https://huggingface.co/coqui/XTTS-v2",setup:"Download XTTS-v2, install coqui TTS package; clone only your own voice with permission. Heavy on 8GB laptop."},
];
function localEnginesHtml():string{
  return `<div class="av-local-engines"><h4>⬇ ${L("Local Voice Engines (downloadable, offline)","Local Voice Engine (download, offline)")}</h4>
  <p class="av-voice-note">${L("Meta / OpenAI / Grok / Copilot proprietary voices cannot be downloaded. These open models download once and give the SAME voice to every agent/model, offline, no key.","Meta / OpenAI / Grok / Copilot-এর proprietary voice download করা যায় না। এই open model একবার download করলেই সব agent/model-এ একই voice, offline, key ছাড়া।")}</p>
  ${LOCAL_ENGINES.map((e,i)=>`<div class="av-engine-card"><b>${esc(e.name)}</b> · ${esc(e.kind)}<br>
   📦 ${esc(e.size)} · RAM ${esc(e.ram)} · 🌐 ${esc(e.lang)}<br>⚖ ${esc(e.license)}<br>
   <span>${esc(e.setup)}</span><br>
   <button data-a="dlengine:${i}" class="alt">⬇ ${L("Official download","Official download")}</button></div>`).join("")}</div>`;
}
/* Best expressive offline ranking. Honest license/size/RAM checked 2026-12-30.
   Expressive rank != laptop fit: heavy GPU models rank high for expression
   but are marked not recommended for Moho's i5-4200U / 8GB laptop. */
type RankedVoice={rank:number;name:string;badge:string;score:string;lang:string;size:string;ram:string;license:string;fit:string;url:string;note:string};
const RANKED_OFFLINE:RankedVoice[]=[
 {rank:1,name:"Dia 1.6B (Nari Labs)",badge:"🏆 Most expressive dialogue",score:"Expression 10/10",lang:"EN only, 2-speaker dialogue + laughter/nonverbal",size:"~6.4 GB weights",ram:"GPU 4.4-10 GB VRAM, CUDA only tested",license:"Apache-2.0",fit:"❌ Not for i5-4200U/8GB (no CUDA GPU)",url:"https://github.com/nari-labs/dia",note:"Ultra-realistic conversation in one pass. Future GPU PC/cloud only."},
 {rank:2,name:"Orpheus 3B (Canopy Labs)",badge:"🎭 Most empathetic / emotion tags",score:"Expression 9.5/10",lang:"EN, 8 built-in voices, laugh/sigh tags",size:"~6-15 GB full, GGUF Q4 ~2.4 GB",ram:"~8 GB+ VRAM practical",license:"Apache-2.0 declared + Llama 3.2 base terms",fit:"❌ Too heavy for this laptop",url:"https://huggingface.co/canopylabs/orpheus-3b-0.1-ft",note:"Human-like emotion prompting. Quantized GGUF exists but still heavy/slow on old CPU."},
 {rank:3,name:"Coqui XTTS v2",badge:"🎙 Most expressive cloning-style",score:"Expression 9/10",lang:"EN/HI + 15 languages, clone own voice",size:"~1.8 GB model",ram:"~4 GB RAM, GPU better, CPU slow",license:"CPML, non-commercial only",fit:"⚠ Possible but slow on 8GB",url:"https://huggingface.co/coqui/XTTS-v2",note:"Clone only your own voice / with permission. Best expressive that can start on this laptop."},
 {rank:4,name:"F5-TTS",badge:"✨ Very natural zero-shot clone",score:"Expression 8.5/10",lang:"EN/ZH, few-second reference clone",size:"~1.35 GB checkpoint + vocoder",ram:"~2-4 GB, GPU recommended",license:"Code MIT, weights CC-BY-NC (non-commercial)",fit:"⚠ CPU slow, no BN/HI",url:"https://github.com/SWivid/F5-TTS",note:"Fluent faithful speech, code-switching EN/ZH."},
 {rank:5,name:"Spark-TTS 0.5B",badge:"⚡ Expressive LLM voice creation",score:"Expression 8.5/10",lang:"EN/ZH, zero-shot clone + voice design",size:"~2-2.7 GB download",ram:"~3-4 GB, GPU recommended",license:"Code Apache-2.0, weights CC-BY-NC-SA (non-commercial)",fit:"⚠ Heavy, no BN/HI",url:"https://github.com/SparkAudio/Spark-TTS",note:"Qwen2.5-based, controllable pitch/speed/gender."},
 {rank:6,name:"StyleTTS 2",badge:"🧑 Human-level EN style diffusion",score:"Expression 8/10",lang:"EN (LibriTTS/LJSpeech)",size:"~770 MB-0.9 GB model",ram:"~1-2 GB",license:"Code MIT; pretrained = disclose synthetic + speaker consent",fit:"⚠ EN only, setup fiddly",url:"https://github.com/yl4579/StyleTTS2",note:"Kokoro is built on this family and is easier + lighter."},
 {rank:7,name:"Kokoro-82M",badge:"⭐ BEST natural that fits this laptop",score:"Natural 8/10, speed 10/10",lang:"EN/HI + more, many built-in voices",size:"~330 MB model",ram:"~1 GB RAM, CPU fast",license:"Apache-2.0, free incl. commercial",fit:"✅ RECOMMENDED built-in default EN/HI",url:"https://huggingface.co/hexgrad/Kokoro-82M",note:"Most natural + expressive voice that runs well offline on i5-4200U/8GB."},
 {rank:8,name:"MMS TTS Bangla (Meta open)",badge:"🇧🇩 BEST Bangla offline",score:"BN natural 7/10",lang:"BN (mms-tts-ben), HI/EN separate models",size:"~145 MB per language",ram:"~500 MB RAM",license:"CC-BY-NC, research/personal",fit:"✅ RECOMMENDED built-in default BN",url:"https://huggingface.co/facebook/mms-tts-ben",note:"Only strong downloadable Bangla voice in this list."},
 {rank:9,name:"Piper",badge:"🪶 Fastest / lightest",score:"Natural 6/10, speed 10/10",lang:"EN/HI + 30 languages",size:"~60-100 MB per voice",ram:"~200 MB RAM, instant CPU",license:"MIT, free",fit:"✅ Backup / low-RAM mode",url:"https://github.com/rhasspy/piper",note:"Less expressive, but never lags. Good fallback voice."},
];
const BUNDLE=[
 {name:"Kokoro-82M (EN/HI speak)",size:"~330 MB",url:"https://huggingface.co/hexgrad/Kokoro-82M"},
 {name:"MMS Bangla (BN speak)",size:"~145 MB",url:"https://huggingface.co/facebook/mms-tts-ben"},
 {name:"Whisper.cpp small (BN/HI/EN listen)",size:"466 MB model",url:"https://github.com/ggerganov/whisper.cpp"},
];
function bestExpressiveHtml():string{
  return `<div class="av-best-offline"><h4>🏆 ${L("Best Expressive Offline Voices (ranking)","সবচেয়ে Expressive Offline Voice (ranking)")}</h4>
  <div class="av-bundle"><b>⭐ ${L("Recommended bundle for your laptop (i5-4200U, 8GB)","তোমার laptop-এর জন্য recommended bundle (i5-4200U, 8GB)")}</b><br>
  ${L("Kokoro + MMS-Bangla + Whisper small = ~941 MB total download, ~1 GB RAM peak. Built-in defaults: Kokoro for EN/HI, MMS for Bangla. Same voice for every agent, fully offline, no key.","Kokoro + MMS-Bangla + Whisper small = মোট ~941 MB download, ~1 GB RAM। Built-in default: EN/HI-তে Kokoro, Bangla-তে MMS। সব agent-এ একই voice, পুরো offline, key লাগবে না।")}<br>
  ${BUNDLE.map((b,i)=>`<button data-a="dlbundle:${i}">⬇ ${esc(b.name)} · ${esc(b.size)}</button>`).join("")}
  <button data-a="setbundle" class="alt">✅ ${L("Set built-in defaults (Kokoro/MMS)","Built-in default set করো (Kokoro/MMS)")}</button></div>
  ${RANKED_OFFLINE.map((e,i)=>`<div class="av-engine-card ${e.fit.startsWith("✅")?"av-fit-ok":""}"><b>#${e.rank} ${esc(e.name)}</b> · ${esc(e.badge)}<br>
   🎚 ${esc(e.score)} · 🌐 ${esc(e.lang)}<br>📦 ${esc(e.size)} · RAM/VRAM ${esc(e.ram)}<br>⚖ ${esc(e.license)}<br>
   <b>${esc(e.fit)}</b><br><span>${esc(e.note)}</span><br>
   <button data-a="dlrank:${i}" class="alt">⬇ ${L("Official download","Official download")}</button></div>`).join("")}
  <p class="av-voice-note">${L("Honest limit: Dia/Orpheus are more expressive but need a CUDA GPU - they will not run well on this laptop. Kokoro+MMS is the most expressive built-in offline setup that actually fits. Clone only your own voice or with permission.","সৎ limit: Dia/Orpheus বেশি expressive কিন্তু CUDA GPU লাগে - এই laptop-এ ভালো চলবে না। Kokoro+MMS-ই সবচেয়ে expressive built-in offline setup যেটা সত্যি fit করে। Clone শুধু নিজের voice বা permission নিয়ে।")}</p></div>`;
}
function voiceCatalogHtml(id:string):string{
  const c=curPreset();
  return `<label class="av-vlabel">${L("Natural voice catalog","Natural voice catalog")} (${VOICES.length})</label>
  <select id="${id}" class="av-voice-cat">${voiceOptions(s.voicePreset)}</select>
  <div class="av-voice-note">🎧 <b>${esc(c.group)} · ${esc(c.voice)}</b> — ${esc(c.style)} · ${esc(c.lang)}<br>${c.engine==="local"?L("Local voice, no key needed.","Local voice, key লাগবে না।"):L("Cloud voice: add your own API key above; until then local voice speaks with this preset style.","Cloud voice: উপরে নিজের API key দাও; ততক্ষণ local voice এই preset style-এ বলবে।")}</div>
  <button data-a="vpreview" class="alt">▶ ${L("Preview voice","Voice শোনো")}</button>`;
}
/* Upstream bridge: main.ts registers real MusePrime hooks (accounts snapshot,
   send_direct_message native send, broadcast draft+tab, upsert_note). Until
   registered (e.g. plain web preview) panel stays local-first. */
export type AvAccount={alias:string;providerId:string;uuid:string;native:boolean};
export type AvBridge={listAccounts:()=>AvAccount[];sendNative:(providerId:string,uuid:string,prompt:string)=>Promise<string>;openBroadcast:(prompt:string)=>void;saveNote:(title:string,content:string)=>Promise<void>|void;toast?:(text:string)=>void};
let bridge:AvBridge|null=null;
export function registerAgentverseBridge(b:AvBridge){bridge=b;log("Upstream bridge connected: "+b.listAccounts().length+" accounts")}
const TECH_WORDS:Record<string,string>={"কোড":"code","ফাইল":"file","ডাউনলোড":"download","মিটিং":"meeting","এজেন্ট":"agent","কম্পিউটার":"computer","ভয়েস":"voice","কমান্ড":"command","আপডেট":"update","বিল্ড":"build","রিপোর্ট":"report","সেটআপ":"setup","প্রজেক্ট":"project","গিটহাব":"GitHub","ফুল স্টপ":".","কমা":",","নিউ লাইন":"\n"};
function fixMix(text:string){let out=text;for(const [bn,en] of Object.entries(TECH_WORDS))out=out.split(bn).join(en);return out.replace(/\s+([.,])/g,"$1").trim()}
let lastReply="",searchQ="",dictation="",recog:any=null;
const accounts=():AvAccount[]=>{try{return bridge?.listAccounts()||[]}catch{return[]}};
const matchAccount=(name:string)=>accounts().find(a=>a.alias.toLowerCase()===name.toLowerCase())||accounts().find(a=>a.alias.toLowerCase().includes(name.toLowerCase()));
async function sendTo(acc:AvAccount,prompt:string):Promise<string>{
  if(!bridge)throw new Error("bridge not connected");
  if(!acc.native){bridge.openBroadcast(prompt);return "(web account: prompt loaded in Broadcast tab, paste there)"}
  const reply=await bridge.sendNative(acc.providerId,acc.uuid,prompt);
  lastReply=reply||lastReply;return reply||"(sent, open chat for reply)";
}
async function runCommand(cmd:string){
  const clean=cmd.replace(/@[\w-]+/g,"").trim()||cmd;
  if(!bridge){log(route(cmd)+" :: "+cmd+" [local only]");return}
  if(/@all\b/i.test(cmd)){
    const accs=accounts();log("Broadcast @all → "+accs.length+" accounts");
    const native=accs.filter(a=>a.native),web=accs.filter(a=>!a.native);
    await Promise.all(native.map(async a=>{try{log(a.alias+": "+(await sendTo(a,clean)).slice(0,300))}catch(e){log(a.alias+" error: "+String(e))}}));
    if(web.length){bridge.openBroadcast(clean);log(web.length+" web accounts: prompt in Broadcast tab")}
    bridge.toast?.("Agentverse @all done ("+accs.length+")");render();return;
  }
  const chain=[...cmd.matchAll(/@([\w-]+)/g)].map(m=>m[1]);
  if(chain.length){
    let prompt=clean;
    for(const name of chain){
      const acc=matchAccount(name);
      if(!acc){log("@"+name+": no matching account (worker only)");continue}
      try{const r=await sendTo(acc,prompt);log(acc.alias+": "+r.slice(0,300));prompt=clean+"\n\nPrevious reply:\n"+r}catch(e){log(acc.alias+" error: "+String(e));break}
    }
    render();return;
  }
  log(route(cmd)+" :: "+cmd);
}
function speak(text:string,voiceName="",onEnd?:()=>void){
  const preset=VOICES.find(v=>v.id===voiceName||v.voice.toLowerCase()===voiceName.toLowerCase())||curPreset();
  const u=new SpeechSynthesisUtterance(text);u.lang=s.voiceLang;u.pitch=preset.pitch;u.rate=preset.rate;
  const vs=speechSynthesis.getVoices();
  const v=vs.find(x=>x.name===voiceName)||vs.find(x=>x.name.toLowerCase().includes(preset.voice.toLowerCase()))||vs.find(x=>x.lang.startsWith(s.voiceLang.slice(0,2)));
  if(v)u.voice=v;if(onEnd){u.onend=onEnd;u.onerror=onEnd}speechSynthesis.speak(u);
}
function route(cmd:string):string{
  const names=s.workers.map(w=>w.name);
  if(/@all\b/i.test(cmd))return L("Broadcast to all: ","সবাইকে broadcast: ")+names.join(", ");
  const chain=[...cmd.matchAll(/@([\w-]+)/g)].map(m=>m[1]);
  if(chain.length>1)return L("Chain: ","Chain: ")+chain.join(" → ");
  if(chain.length===1)return L("Routed to @","পাঠানো হলো @")+chain[0];
  return L("Orchestrator will assign.","Orchestrator assign করবে।");
}
const UNI_MODES=[
 ["chat","💬 Chat","Normal chat like Muse/ChatGPT/Grok","Local template → agent","Answer clearly in easy Bangla+English mix:\n"],
 ["think","🧠 Think / Reasoning","Deep step-by-step reasoning","Local template → agent","Think deeply step by step, check alternatives, then final answer:\n"],
 ["research","🔎 Deep Research","Multi-source research report","Needs web/API backend for live sources","Deep research with sources, compare, cite links, Bangla summary:\n"],
 ["canvas","🎨 Canvas / Artifacts","Document/app/page building","Local template → agent","Build as a complete artifact/document, full code/content:\n"],
 ["code","⌨ Code","Write/debug code, double-check sample+edge","Local template → agent","Write beginner-style code, test sample + edge cases, explain easy:\n"],
 ["image","🖼 Image Prompt","Image generation prompt","Needs image API/backend to generate","Create a detailed image prompt (subject, style, light, camera):\n"],
 ["memory","🧠 Memory","Remember/recall preferences","Local notes","Remember this / recall from memory:\n"],
 ["projects","🗂 Projects","Project workspace context","Local template → agent","Project context, plan, next steps:\n"],
 ["tasks","⏰ Tasks / Schedule","Tasks, reminders, schedule","Local tasks","Create task/schedule plan with deadline:\n"],
 ["web","🌐 Search Web","Live web search","Needs web/API backend","Search the web live, verify official sources, give links:\n"],
 ["file","📎 File Analysis","Analyze file/document","Needs file upload/backend","Analyze this file, summary + key points + questions:\n"],
 ["call","📞 Voice Call","Call like Muse voice, each agent own voice","Local call UI (Meeting tab)",""],
 ["computer","🖥 Computer Use","Agentic computer access all agents","Permission gate UI (Computer tab)",""],
 ["agent","🤖 Agent Mode","Autonomous multi-step agent task","Local template → @all agents","Agent mode: plan, do step by step, report progress, verify:\n"],
];

const CAPS:[string,string,string,string][]=[
 ["screen","🖥 Screen","Live screen view / screenshot for agent eyes","UI-ready · actuator: Tauri Rust capture plugin"],
 ["keyboard","⌨ Keyboard","Type text, shortcuts, key combos","UI-ready · actuator: Rust enigo/SendInput"],
 ["mouse","🖱 Mouse","Move, click, drag, scroll","UI-ready · actuator: Rust enigo/SetCursorPos"],
 ["camera","📷 Camera","Webcam snap only with permission, never background","UI-ready · actuator: Rust nokhwa + OS prompt"],
 ["files","📁 Files","Read/write allowed folders only","UI-ready · actuator: Tauri fs scope"],
 ["clipboard","📋 Clipboard","Read/write clipboard with confirm","UI-ready · actuator: Tauri clipboard plugin"],
 ["shell","💻 Shell","Run approved commands, output logged","UI-ready · actuator: Tauri shell allowlist"]];
const RESEARCH:[string,string,string][]=[
 ["OpenAI Skydive (concept)","Continuous live screen video + voice tokens instead of slow screenshot loop; fast click loop.","Proprietary, macOS/Pro. Concept only, no copy."],
 ["Freefall (MIT)","BYOK/local model, MCP server as hands for coding agents, dry-run/background/drive/guide modes, double-Esc stop, change-gated frames.","Legitimate ideas taken: modes + emergency stop + MCP hands."],
 ["OpenSky / Opensky (MIT)","Cross-platform Windows/Linux/Mac, signed installers, auto-update, Gemini/ChatGPT Live voice+screen, local Whisper.","Legitimate ideas taken: Windows-first, signed build, local STT."],
 ["Open Skydive (Apache-2.0)","Privacy + approval controls, local ASR/OCR, click confirmation.","Legitimate ideas taken: confirm pill + policy engine."],
 ["Safety rule","Own API keys / local models only. No shared gateway, no quota bypass, no token pooling, no session harvesting.","Always confirm delete/send/pay; STOP anytime."]];


/* Old Agentverse v15 visible layer: animated avatars, office zones,
   meeting room scene, day/night, character presets, roadmap. */
const CHARACTERS=[
 ["coder","🧑‍💻 Coder","#0284c7","fast builder, keyboard typing"],
 ["researcher","🔎 Researcher","#7c3aed","deep search, notes"],
 ["designer","🎨 Designer","#db2777","UI, color, layout"],
 ["manager","👔 Manager","#0f766e","plan, budget, approval"],
 ["teacher","🧑‍🏫 Teacher","#d97706","easy Bangla explain"],
 ["guardian","🛡 Guardian","#334155","safety, check, verify"]];
const ZONES=[["reception","🛎 Reception"],["work","💻 Work Desks"],["meeting","🤝 Meeting Room"],["lounge","☕ Lounge"]];
const ROADMAP:[string,string,string][]=[
 ["🎙 Cloud voice live","Meta/OpenAI/ElevenLabs/Gemini/Grok API key দিলে আসল cloud voice, এখন preset+local","Needs own API key"],
 ["🖥 Computer actuator","Rust plugin: screen/keyboard/mouse/camera/file আসল action, permission+STOP সহ","Next big step"],
 ["🧠 Local LLM offline","Ollama + Qwen download, internet ছাড়া agent chat","Downloadable"],
 ["📱 Android Agentverse","APK build, নিজের signing key, phone-এ same office","Skipped for now"],
 ["🌐 LAN sync","PC-phone same workers/notes sync, local network","Potential"],
 ["📅 Calendar/Tasks sync","Google Calendar/Tasks connect, reminder voice-এ","Needs connect"],
 ["📧 Email agent","Gmail read/draft, approval ছাড়া send না","Needs connect"],
 ["🎬 Video/Documentary studio","Script, scene prompt, voiceover, subtitle এক জায়গায়","Potential"],
 ["📚 Study mode","CSE note, viva, exam plan, Bangla explain","Potential"],
 ["💰 Budget hard-stop","Agent খরচ limit পৌঁছালে auto pause","Potential"],
 ["🏢 3D HQ upgrade","Three.js isometric office, drag orbit, avatar হাঁটা","Potential"],
 ["🔔 Smart notification","কাজ শেষ/deadline voice+popup alert","Potential"]];
function avatarHtml(w:Worker,i:number,big=false):string{
 const c=CHARACTERS.find(x=>x[0]===w.character)||CHARACTERS[i%CHARACTERS.length];
 const speaking=speakingIdx===i&&meetingOn;
 return `<span class="av-person ${big?"av-person-big":""} ${speaking?"av-person-speaking":""}" style="--av-c:${c[2]};animation-delay:${(i%5)*.35}s" title="${esc(c[1])} - ${esc(c[3])}">
  <span class="av-head"><i class="av-eye"></i><i class="av-eye"></i><i class="av-mouth"></i></span>
  <span class="av-body"></span><span class="av-typing"><i></i><i></i><i></i></span>${s.night&&w.zone==="lounge"?'<span class="av-zzz">Zzz</span>':""}</span>`;
}
function meetingRoomHtml():string{
 if(!s.workers.length)return `<div class="av-meetroom ${s.night?"av-night":""}"><div class="av-board">Agentverse<br>Meeting Room</div><p>${L("Add workers in Office, they will sit here around the table.","Office-এ worker add করো, তারা এখানে table ঘিরে বসবে।")}</p></div>`;
 return `<div class="av-meetroom ${s.night?"av-night":""}"><div class="av-board">📊 Agentverse Meeting<br><small>${meetingOn?"● LIVE call":"Ready"}</small></div>
  <div class="av-meet-seats">${s.workers.map((w,i)=>`<div class="av-seat ${speakingIdx===i&&meetingOn?"av-seat-speaking":""}">${avatarHtml(w,i,true)}<b>${esc(w.name)}</b><small>${esc(w.role||"Agent")}</small></div>`).join("")}</div>
  <div class="av-table">🤝</div></div>`;
}


/* Potential features as working local UI: templates, prompt library,
   shortcuts, themes, notifications, timeline, analytics, backup schedule,
   skill marketplace, onboarding tour. All local-first. */
const TEMPLATES:[string,string,string][]=[
 ["📚 Study Note","CSE topic easy Bangla note + exam form","Make easy Bangla study note + short exam answer for: "],
 ["🎬 Documentary","Scene script + voiceover prompt","Write documentary scene script + narration for: "],
 ["💼 Business Plan","Idea, cost, income, risk table","Make business plan with cost/income/risk for: "],
 ["📱 Social Post","Caption + hashtags Bangla/English","Write social media post + hashtags for: "],
 ["🧪 Research","Sources, compare, summary","Deep research with sources and Bangla summary: "],
 ["🐛 Debug Code","Error cause + fixed code + test","Debug this code, explain cause, give fixed tested code:\n"]];
const PROMPTS:[string,string][]=[
 ["Deep think","Think deeply, assumptions, alternatives, evidence, self-critique, verify, then answer:\n"],
 ["Easy Bangla","Explain from zero in easy Bangla, example first, then short exam form:\n"],
 ["Best pick","Compare best options by real reviews, one decisive winner first, criteria table:\n"],
 ["No skip checklist","Checklist every sub-request first, do all, verify coverage item by item:\n"],
 ["Daily plan","Make today plan by priority, time blocks, one next action:\n"]];
const THEMES:[string,string][]=[["sky","☁ Sky Blue + White"],["mint","🌿 Mint + White"],["sunset","🌅 Sunset + White"],["lavender","💜 Lavender + White"],["mono","⚪ Mono White"]];
const MARKET:[string,string,string,string][]=[
 ["study-note","📚 Study Note Skill","Bangla zero-to-exam notes","local"],
 ["voice-meeting","🎧 Voice Meeting Skill","Per-agent voice meeting","local"],
 ["computer-use","🖥 Computer Use Skill","Permission gate + STOP","local"],
 ["research","🔎 Deep Research Skill","Multi-source report template","template"],
 ["video-studio","🎬 Video Studio Skill","Script/scene/subtitle","template"],
 ["business","💼 Business Skill","Plan/cost/marketing","template"]];
const TOUR=["1️⃣ Office tab: worker add করো, character + zone বেছে নাও","2️⃣ Voice tab: Bangla+English mix dictation, push-to-talk","3️⃣ Meeting tab: voice call, প্রত্যেক agent নিজের voice","4️⃣ Unified tab: এক লেখা, সব AI mode","5️⃣ Computer tab: All Agents access + STOP","6️⃣ Roadmap/Studio: templates, prompts, analytics, backup"];
let tourStep=0,teamSec="monitor",pixelTool="desk";const PIXELS:Record<string,string>={};
function studioHtml():string{
 const counts=[["Workers",s.workers.length],["Notes/Spaces",s.notes.length+s.spaces.length],["Tasks",s.tasks.length],["Approvals pending",s.approvals.length],["Transcript lines",s.transcript.length],["Log entries",s.log.length],["Installed skills",(s.installed||[]).length],["Notifications",(s.notifs||[]).length]];
 const max=Math.max(1,...counts.map(c=>c[1] as number));
 return `${pixelHtml()}<h4>🎨 Templates Gallery</h4><div class="av-uni-grid">${TEMPLATES.map((x,i)=>`<div class="av-uni-card"><b>${x[0]}</b><span>${x[1]}</span><button data-a="tpl:${i}">Use template</button></div>`).join("")}</div>
 <h4>📖 Prompt Library</h4>${PROMPTS.map((x,i)=>`<div class="av-engine-card"><b>${x[0]}</b><br><span>${esc(x[1].trim())}</span><br><button data-a="prompt:${i}" class="alt">▶ Run @all</button></div>`).join("")}
 <h4>⌨ Shortcut Keys</h4><div class="av-log">Alt+1..9 tab switch · Alt+V voice tab · Alt+M meeting · Alt+O office · Esc close panel · Ctrl+Shift+S STOP agents</div>
 <h4>🎨 Theme Variants</h4><div class="av-seg">${THEMES.map(x=>`<button data-a="theme:${x[0]}" class="${s.theme===x[0]?"av-seg-on":"alt"}">${x[1]}</button>`).join("")}</div>
 <h4>🔔 Notification Center (${(s.notifs||[]).length})</h4><div class="av-log">${esc((s.notifs||[]).join("\n")||"No notifications")}</div>
 <button data-a="notiftest" class="alt">Test notification</button><button data-a="notifclear" class="alt">Clear</button>
 <h4>🕒 Activity Timeline</h4><div class="av-log">${esc(s.log.slice(0,20).join("\n")||"-")}</div>
 <h4>📊 Analytics (local counts)</h4>${counts.map(c=>`<div class="av-bar-row"><span>${c[0]}</span><div class="av-bar"><i style="width:${Math.round((c[1] as number)/max*100)}%"></i></div><b>${c[1]}</b></div>`).join("")}
 <h4>💾 Backup Schedule</h4><select id="av-backup">${["off","daily","weekly","monthly"].map(x=>`<option ${s.backupEvery===x?"selected":""}>${x}</option>`).join("")}</select>
 <button data-a="backupsave" class="alt">Save schedule</button><button data-a="export" class="alt">Backup now (JSON)</button>
 <p class="av-voice-note">Local reminder only; auto cloud backup needs Drive connect.</p>
 <h4>🧩 Plugin / Skill Marketplace</h4>${MARKET.map(m=>{const on=(s.installed||[]).includes(m[0]);return `<div class="av-engine-card"><b>${m[1]}</b> · ${m[3]}<br><span>${m[2]}</span><br><button data-a="skill:${m[0]}" class="${on?"":"alt"}">${on?"✅ Installed":"Install (local)"}</button></div>`}).join("")}
 <h4>🧭 Onboarding Tour</h4><div class="av-engine-card"><b>${TOUR[tourStep]}</b><br>
 <button data-a="tournext" class="alt">${tourStep>=TOUR.length-1?"Finish":"Next →"}</button><button data-a="tourrestart" class="alt">Restart tour</button>
 ${s.tourDone?"<span>✅ Tour done</span>":""}</div>`;
}


/* MultiMuseAI-inspired Team layout (original code, sky-white Agentverse theme):
   left sidebar menu+counts, account slots, broadcast bottom, monitor cards. */
function teamHtml():string{
 const accs=accounts();const slots=accs.length?accs.map(a=>a.alias):s.workers.map(w=>w.name);
 const menu:[string,string,number][]=[["monitor","📊 Monitor",slots.length],["session","💾 Session & RAM",slots.length],["talk","💬 Muse Talk",(s.talk||[]).length],["telegram","✈ Telegram Group",s.tgOn?1:0],["stock","📦 Content Stock",(s.stock||[]).length],["publish","📱 Publish Social",(s.publishQ||[]).length],["skills","🧩 Skill List",(s.installed||[]).length],["approval","✅ Approval",s.approvals.length],["stats","📈 Team Statistics",s.workers.length],["vpn","🌐 VPN & IP Check",0]];
 const usageCard=(name:string)=>{const u=(s.usage||{})[name]||0;return `<div class="av-team-card"><div class="av-slot-head"><span class="av-slot-badge">${esc(name.slice(0,2).toUpperCase())}</span><b>${esc(name)}</b><span class="av-chip">${u>=85?"⚠ Limit":u>0?"Ready":"Idle"}</span></div>
  <div class="av-bar-row"><span>Usage</span><div class="av-bar"><i style="width:${u}%;${u>=85?"background:linear-gradient(90deg,#dc2626,#f59e0b)":""}"></i></div><b>${u}%</b></div>
  <small>${L("Manual edit - not scraped from account","Manual edit - account থেকে scrape না")}</small><br>
  <input class="av-usage-in" data-name="${esc(name)}" type="number" min="0" max="100" value="${u}" style="width:80px;display:inline-block"><button data-a="usage:${esc(name)}" class="alt">Edit quota</button></div>`};
 let main="";
 if(teamSec==="monitor")main=`<h4>📊 ${L("Monitor Usage & Account Status","Monitor Usage ও Account Status")}</h4>
  <div class="av-team-stats"><div>Total<br><b>${slots.length}</b></div><div>Workers<br><b>${s.workers.length}</b></div><div>Approvals<br><b>${s.approvals.length}</b></div><div>⚠ Limit ≥85%<br><b>${slots.filter(n=>((s.usage||{})[n]||0)>=85).length}</b></div></div>
  <div class="av-team-grid">${slots.map(usageCard).join("")||"<p>Add worker / connect account first.</p>"}</div>`;
 else if(teamSec==="session")main=`<h4>💾 Session & RAM</h4>${slots.map((n,i)=>`<div class="av-team-card"><b>${esc(n)}</b> · ${i<4?"🟢 Active session":"💤 Sleep (save RAM)"}<br><small>Local list only; real RAM needs desktop backend.</small></div>`).join("")||"-"}`;
 else if(teamSec==="talk")main=`<h4>💬 Muse Talk Room</h4><div class="av-log">${esc((s.talk||[]).join("\n")||"-")}</div><input id="av-talk" placeholder="@Name message"><button data-a="talksend">Send to room + @all</button>`;
 else if(teamSec==="telegram")main=`<h4>✈ Telegram Group Bridge</h4><p class="av-voice-note">${L("Your own bot only (BotFather). Token session-only, never saved/exported. No harvesting.","নিজের bot শুধু (BotFather)। Token শুধু session, save/export হবে না। Harvesting না।")}</p>
  <input id="av-tgtoken" type="password" placeholder="Bot token (session only)"><input id="av-tgchat" placeholder="Group Chat ID" value="${esc(s.tgChat||"")}">
  <label><input type="checkbox" id="av-tgon" ${s.tgOn?"checked":""} style="width:auto"> Bridge ON</label><br><button data-a="tgsave">Save settings</button>
  <div class="av-log">@name = one agent · @all = everyone · /diskusi topic = debate · /estafet = relay chain</div>`;
 else if(teamSec==="stock")main=`<h4>📦 Content Stock</h4><input id="av-stock" placeholder="Content title / link"><button data-a="stockadd">Add stock</button><div class="av-log">${(s.stock||[]).map(x=>esc(x.title)).join("\n")||"-"}</div>`;
 else if(teamSec==="publish")main=`<h4>📱 Publish Social Queue</h4><input id="av-pub" placeholder="Post caption"><button data-a="pubadd">Add to queue</button><div class="av-log">${esc((s.publishQ||[]).join("\n")||"-")}</div><p class="av-voice-note">Queue local; publish needs your click on each platform.</p>`;
 else if(teamSec==="skills")main=`<h4>🧩 Skill List</h4>${MARKET.map(m=>`<div class="av-team-card"><b>${m[1]}</b> · ${(s.installed||[]).includes(m[0])?"✅ Installed":"Not installed"}<br><button data-a="skill:${m[0]}" class="alt">Toggle</button></div>`).join("")}`;
 else if(teamSec==="approval")main=`<h4>✅ Approval Inbox (${s.approvals.length})</h4><div class="av-log">${esc(s.approvals.join("\n")||"-")}</div><button data-a="approve">Approve next</button>`;
 else if(teamSec==="stats")main=`<h4>📈 Team Statistics</h4><div class="av-team-stats"><div>Workers<b>${s.workers.length}</b></div><div>Tasks<b>${s.tasks.length}</b></div><div>Notes<b>${s.notes.length}</b></div><div>Log<b>${s.log.length}</b></div></div><div class="av-log">${s.workers.map(w=>esc(w.name+" · "+w.role+" · "+w.status)).join("\n")||"-"}</div>`;
 else main=`<h4>🌐 VPN & IP Check</h4><p class="av-voice-note">${L("Note only: check your own IP/VPN in browser. No per-account proxy automation added.","Note শুধু: নিজের IP/VPN browser-এ check করো। Per-account proxy automation যোগ করা হয়নি।")}</p><button data-a="ipcheck" class="alt">Open IP check</button>`;
 return `<div class="av-team"><aside class="av-team-side"><b>RUANG KERJA TIM</b>
  ${menu.map(m=>`<button data-a="team:${m[0]}" class="av-team-menu ${teamSec===m[0]?"av-team-on":""}"><span>${m[1]}</span><em>${m[2]}</em></button>`).join("")}
  <b>SLOT AKUN</b>${slots.map(n=>`<div class="av-slot"><span class="av-slot-badge">${esc(n.slice(0,2).toUpperCase())}</span>${esc(n)}<em>${(s.usage||{})[n]||0}%</em></div>`).join("")||"<small>-</small>"}
  <input id="av-bcast" placeholder="Broadcast message"><button data-a="broadcast" class="av-bcast">📣 Broadcast Pesan (@all)</button></aside>
  <div class="av-team-main">${main}</div></div>`;
}
function pixelHtml():string{
 return `<h4>🎨 Pixel Studio (upgraded)</h4><p class="av-voice-note">${L("Pixel office canvas: pick furniture/avatar, click grid to place, day/night zones, export PNG.","Pixel office canvas: furniture/avatar বেছে grid-এ click করে বসাও, day/night zone, PNG export।")}</p>
 <div class="av-seg">${[["desk","💻 Desk"],["avatar","🧑 Avatar"],["plant","🌿 Plant"],["sofa","🛋 Sofa"],["board","📊 Board"],["erase","🧽 Erase"]].map(x=>`<button data-a="pixeltool:${x[0]}" class="${pixelTool===x[0]?"av-seg-on":"alt"}">${x[1]}</button>`).join("")}</div>
 <canvas id="av-pixel" width="384" height="256" class="av-pixel"></canvas><br>
 <button data-a="daynight" class="alt">${s.night?"☀ Day":"🌙 Night"}</button><button data-a="pixelpng" class="alt">⬇ Export PNG</button><button data-a="pixelclear" class="alt">Clear</button>`;
}
function drawPixel(){
 const cv=document.querySelector<HTMLCanvasElement>("#av-pixel");if(!cv)return;const g=cv.getContext("2d")!;const cell=32;
 g.fillStyle=s.night?"#164e7e":"#e0f2fe";g.fillRect(0,0,384,256);
 for(let y=0;y<8;y++)for(let x=0;x<12;x++){g.fillStyle=(x+y)%2?(s.night?"#1e3a5f":"#fff"):(s.night?"#164e7e":"#f0f9ff");g.fillRect(x*cell,y*cell,cell,cell);g.strokeStyle="#bae6fd";g.strokeRect(x*cell,y*cell,cell,cell)}
 g.font="22px serif";g.textAlign="center";
 const icons:Record<string,string>={desk:"💻",avatar:"🧑",plant:"🌿",sofa:"🛋",board:"📊"};
 for(const [k,v] of Object.entries(PIXELS)){const [x,y]=k.split(",").map(Number);g.fillText(icons[v]||"•",x*cell+16,y*cell+24)}
 cv.onclick=(e)=>{const r=cv.getBoundingClientRect();const x=Math.floor((e.clientX-r.left)/r.width*12),y=Math.floor((e.clientY-r.top)/r.height*8);
  if(pixelTool==="erase")delete PIXELS[x+","+y];else PIXELS[x+","+y]=pixelTool;drawPixel()};
}
function render(){
  document.body.classList.toggle("av-glass-theme",s.glass);
  let fab=document.querySelector<HTMLButtonElement>(".av-fab");
  if(!fab){fab=document.createElement("button");fab.className="av-fab";fab.textContent="🎙 Agentverse";fab.onclick=()=>{open=!open;render()};document.body.appendChild(fab)}
  document.querySelector(".av-panel")?.remove(); if(!open)return;
  const p=document.createElement("section");p.className="av-panel av-theme-"+(s.theme||"sky")+(mini?" av-mini":"");
  const desks=ZONES.map(([zk,zlabel])=>`<div class="av-zone av-zone-${zk}"><b>${zlabel}</b><div class="av-zone-people">${s.workers.map((w,i)=>({w,i})).filter(({w})=>(w.zone||"work")===zk).map(({w,i})=>`<div class="av-desk">${avatarHtml(w,i)}${esc(w.name)}<br><small>${esc(w.status)}</small></div>`).join("")||"<small>-</small>"}</div></div>`).join("");
  p.innerHTML=`
  <div class="av-row"><h2>Agentverse</h2>
   <button data-a="lang">${s.lang==="en"?"EN | বাংলা":"English | বাংলা ✓"}</button>
   <button data-a="glass" class="alt">${L("Sky Glass theme","Sky Glass theme")} ${s.glass?"✓":""}</button>
   <button data-a="mini" class="alt">${mini?"Full":"Mini popup"}</button>
   <button data-a="close" class="alt">✕</button></div>
  <div class="av-row"><input id="av-search" placeholder="${L("Search workers, notes, tasks, log…","Search worker, note, task, log…")}" value="${esc(searchQ)}">
   <button data-a="search" class="alt">Search</button>
   <button data-a="export" class="alt">Export JSON</button>
   <button data-a="import" class="alt">Import JSON</button>
   <span>${bridge?L("Bridge: ","Bridge: ")+accounts().length+L(" accounts"," account"):L("Local only","শুধু local")}</span></div>
  ${searchQ?`<div class="av-log">${esc(searchAll(searchQ).join("\n")||L("No matches","কিছু পাওয়া যায়নি"))}</div>`:""}
  <nav class="av-tabs">${[["unified","🌌 Unified"],["office","🏢 Office"],["command","⌨ Command"],["voice","🎙 Voice"],["meeting","🎧 Meeting"],["company","👥 Company"],["team","👨‍👩‍👧 Team"],["spaces","🗂 Spaces"],["computer","🖥 Computer"],["roadmap","🗺 Roadmap"],["studio","🎨 Studio"]].map(([k,label])=>`<button data-a="tab:${k}" class="${tab===k?"av-tab-on":"alt"}">${label}</button>`).join("")}</nav>
  <div class="av-grid">
   <div class="av-card" style="display:${tab==="unified"?"block":"none"}"><h3>🌌 ${L("Agentverse Unified - One App, All AI","Agentverse Unified - এক App, সব AI")}</h3>
    <p class="av-voice-note">${L("Muse + ChatGPT + Grok inspired native modes in one place. Honest label on each card: local template routes to your agents now; live web/image/file needs API/backend.","Muse + ChatGPT + Grok inspired সব mode এক জায়গায়। প্রতিটা card-এ সৎ label: local template এখনই agent-এ যাবে; live web/image/file-এ API/backend লাগবে।")}</p>
    <textarea id="av-uni" rows="3" placeholder="${L("Write once, pick a mode below…","একবার লেখো, নিচে mode বেছে নাও…")}"></textarea>
    <div class="av-uni-grid">${UNI_MODES.map(m=>`<div class="av-uni-card"><b>${m[1]}</b><span>${m[2]}</span><small>${m[3]}</small><button data-a="uni:${m[0]}">${L("Use","ব্যবহার")}</button></div>`).join("")}</div></div>
   <div class="av-card" style="display:${tab==="office"?"block":"none"}"><h3>🏢 ${L("Office / HQ - Old Agentverse","Office / HQ - পুরনো Agentverse")} ${s.night?"🌙 Night":"☀ Day"}</h3>
    <div class="av-office ${s.night?"av-night":""}"><div class="av-sky">${s.night?"🌙 ✨ ✨":"☀️ ☁️ ☁️"}</div><div class="av-zones" style="--av-rot:${rot}deg;--av-zoom:${zoom}">${desks}</div></div>
    <button data-a="daynight" class="alt">${s.night?"☀ Day mode":"🌙 Night mode"}</button>
    <button data-a="rot" class="alt">⟳ Orbit</button><button data-a="zin" class="alt">Zoom +</button><button data-a="zout" class="alt">Zoom −</button>
    <h4>🧑 ${L("Character presets","Character preset")}</h4>
    <div class="av-char-grid">${CHARACTERS.map(c=>`<div class="av-char-card" style="border-color:${c[2]}"><b>${c[1]}</b><span>${c[3]}</span></div>`).join("")}</div>
    <input id="av-wname" placeholder="Worker name"><input id="av-wrole" placeholder="Role / goal"><input id="av-wvoice" placeholder="Per-agent voice name (optional)">
    <select id="av-wchar">${CHARACTERS.map(c=>`<option value="${c[0]}">${c[1]} - ${c[3]}</option>`).join("")}</select>
    <select id="av-wzone">${ZONES.map(z=>`<option value="${z[0]}" ${z[0]==="work"?"selected":""}>${z[1]}</option>`).join("")}</select>
    <button data-a="addw">${L("Add worker","Worker add")}</button></div>
   <div class="av-card" style="display:${tab==="command"?"block":"none"}"><h3>${L("Command Chat","Command Chat")}</h3>
    <textarea id="av-cmd" rows="3" placeholder="@Name task · @all task · @A then @B task"></textarea>
    <button data-a="cmd">${L("Send command","Command পাঠাও")}</button>
    <button data-a="debate" class="alt">${L("Debate + Decision Card","Debate + Decision Card")}</button>
    <button data-a="relay" class="alt">${L("Relay last result","Relay last result")}</button>
    <div class="av-log">${esc(s.log.join("\n"))}</div></div>
   <div class="av-card" style="display:${tab==="company"?"block":"none"}"><h3>${L("Company / Crew / SOP","Company / Crew / SOP")}</h3>
    <div class="av-log">${s.workers.map(w=>`${esc(w.name)} · ${esc(w.role)} · mgr:${esc(w.manager||"-")} · budget ${w.spent}/${w.budget}`).join("\n")||"-"}</div>
    <button data-a="sop" class="alt">SOP PM→Architect→Engineer→QA</button>
    <button data-a="crew" class="alt">${L("Crew sequential","Crew sequential")}</button>
    <button data-a="approve" class="alt">${L("Approval inbox","Approval inbox")} (${s.approvals.length})</button>
    <div class="av-log">${esc(s.tasks.join("\n"))}</div></div>
   <div class="av-card" style="display:${tab==="team"?"block":"none"}"><h3>👨‍👩‍👧 Team Workspace</h3>${teamHtml()}</div>
   <div class="av-card" style="display:${tab==="spaces"?"block":"none"}"><h3>${L("Spaces / Notes / Trend","Spaces / Notes / Trend")}</h3>
    <input id="av-space" placeholder="https://… link or note title">
    <button data-a="space">${L("Save space/note","Save করো")}</button>
    <button data-a="trend" class="alt">Google Trends</button>
    <div class="av-log">${s.spaces.concat(s.notes).map(x=>esc(x.title)).join("\n")}</div></div>
   <div class="av-card" style="display:${tab==="voice"?"block":"none"}"><h3>${L("Voice Command","Voice Command")} ${recording?'<span class="av-rec">● REC</span>':""}</h3>
    <select id="av-vlang">${[["bn-en-mix","🇧🇩 Bangla + English Mix (best for Moho)"],["bn-BD","Bangla (bn-BD)"],["en-US","English (en-US)"],["hi-IN","Hindi (hi-IN)"],["auto","🌐 Auto-detect language"]].map(([v,label])=>`<option value="${v}" ${s.voiceLang===v?"selected":""}>${label}</option>`).join("")}</select>
    <p class="av-voice-note">${L("Mix mode: Bangla primary, English tech words (code, file, download, meeting, agent) stay English. Interim text shows live while you speak; say 'full stop / comma / new line' for punctuation, then edit before send. For best Bangla+English mix offline, use Whisper.cpp small (466MB) or medium (1.5GB) local - medium is most accurate for code-switching, small is faster on this laptop.","Mix mode: Bangla primary, English tech word (code, file, download, meeting, agent) English-ই থাকবে। বলার সময় interim text live দেখাবে; punctuation-এর জন্য 'full stop / comma / new line' বলো, পাঠানোর আগে edit করো। সবচেয়ে ভালো Bangla+English mix offline-এর জন্য Whisper.cpp small (466MB) বা medium (1.5GB) local - medium code-switching-এ সবচেয়ে accurate, small এই laptop-এ faster।")}</p>
    <p class="av-voice-note">💡 ${L("Dictation quality tips: quiet room, mic 15-20cm from mouth, speak naturally at normal speed, pause between sentences, keep English words clear, check interim text, edit names/numbers before send.","Dictation quality tips: quiet room, mic মুখ থেকে 15-20cm, natural speed-এ বলো, sentence-এর মাঝে pause, English word clear বলো, interim text দেখো, নাম/number পাঠানোর আগে edit করো।")}</p>
    <select id="av-engine">${engines.map(x=>`<option ${s.engine===x?"selected":""}>${x}</option>`).join("")}</select>
    ${voiceCatalogHtml("av-voice-preset")}${bestExpressiveHtml()}${localEnginesHtml()}
    <input id="av-vkey" type="password" placeholder="${L("Voice API key (session only)","Voice API key (শুধু session)")}">
    <textarea id="av-voice" rows="2">${esc(dictation)}</textarea><textarea hidden placeholder="${L("Dictation appears here, edit before send","Dictation এখানে আসবে, পাঠানোর আগে edit করো")}"></textarea>
    <label><input type="checkbox" id="av-auto" ${s.autoSend?"checked":""} style="width:auto"> Auto-send</label><br>
    <button data-a="ptt" class="av-ptt">🎙<br>Push-to-talk</button><button data-a="vsend" class="alt">${L("Send voice text","Voice text পাঠাও")}</button>
    <button data-a="speak" class="alt">${L("Speak reply","উত্তর শোনাও")}</button></div>
   <div class="av-card" style="display:${tab==="meeting"?"block":"none"}"><h3>📞 ${L("Audio / Voice Call Meeting","Audio / Voice Call Meeting")} ${meetingOn?'<span class="av-rec">● LIVE</span>':""}</h3>
    <p class="av-voice-note">${meetingOn?L("In call. Each agent speaks in its own assigned voice. Next turn = next agent speaks.","Call চলছে। প্রত্যেক agent নিজের assigned voice-এ বলবে। Next turn = পরের agent বলবে।"):L("Start the call, then Next turn. Assign a separate natural voice to every agent below.","Call শুরু করো, তারপর Next turn। নিচে প্রত্যেক agent-কে আলাদা natural voice assign করো।")}</p>
    ${meetingRoomHtml()}<div class="av-call-grid">${s.workers.map((w,i)=>`<div class="av-tile ${speakingIdx===i&&meetingOn?"av-speaking":""}">
      ${avatarHtml(w,i,true)}
      <b>${esc(w.name)}</b><span>${esc(w.role||"Agent")}</span>
      <span class="av-tile-state">${speakingIdx===i&&meetingOn?"🔊 "+L("Speaking…","বলছে…"):muted?"🔇 Muted":"🎧 "+L("Listening","শুনছে")}</span>
      <label class="av-vlabel">🎙 ${L("Own voice","নিজের voice")}</label>
      <select class="av-agent-voice" data-i="${i}">${voiceOptions(w.voice||s.voicePreset)}</select>
      <button data-a="tilepreview:${i}" class="alt">▶ ${L("Hear voice","Voice শোনো")}</button></div>`).join("")||`<p>${L("No agents yet. Add workers in Office tab first, then each gets its own voice here.","এখনো agent নেই। আগে Office tab-এ worker add করো, তারপর এখানে প্রত্যেকে নিজের voice পাবে।")}</p>`}</div>
    <div class="av-call-bar">
    <button data-a="meet" class="${meetingOn?"av-endcall":"av-startcall"}">${meetingOn?"📴 "+L("End call","Call শেষ"):"📞 "+L("Start voice call","Voice call শুরু")}</button>
    <button data-a="next" class="alt">⏭ ${L("Next turn","পরের turn")}</button>
    <button data-a="mute" class="alt">${muted?"🔊 Unmute":"🔇 Mute"}</button>
    <button data-a="interrupt" class="alt">✋ Interrupt</button>
    <button data-a="mnotes" class="alt">${L("Save notes","Notes save")}</button></div>
    <h4>${L("Transcript","Transcript")}</h4>
    <div class="av-log">${esc(s.transcript.join("\n")||"-")}</div></div>
   <div class="av-card" style="display:${tab==="studio"?"block":"none"}"><h3>🎨 ${L("Studio - Templates, Prompts, Themes, Analytics","Studio - Template, Prompt, Theme, Analytics")}</h3>${studioHtml()}</div>
   <div class="av-card" style="display:${tab==="roadmap"?"block":"none"}"><h3>🗺 ${L("Roadmap - Potential Additions","Roadmap - আর কী add করা যায়")}</h3>
    <p class="av-voice-note">${L("Old Agentverse visible now: animated avatars, meeting room, office zones, day/night, character presets. Below = potential next, honest status each.","পুরনো Agentverse এখন visible: animated avatar, meeting room, office zone, day/night, character preset। নিচে potential next, প্রতিটার সৎ status।")}</p>
    ${ROADMAP.map(r=>`<div class="av-engine-card"><b>${r[0]}</b><br><span>${r[1]}</span><br><small>📌 ${r[2]}</small></div>`).join("")}</div>
   <div class="av-card" style="display:${tab==="computer"?"block":"none"}"><h3>🖥 ${L("All Agents Agentic Access","সব Agent-এর Agentic Access")}</h3>
    <p class="av-voice-note">${L("One master toggle applies computer-use access to ALL agents at the same time. Single = ask every time, Always = allowed for allowlisted apps, Off = no agent can use the computer.","একটা master toggle-এ সব agent-এর computer-use access একসাথে। Single = প্রতিবার জিজ্ঞেস, Always = allowlist app-এ allowed, Off = কোনো agent computer use করতে পারবে না।")}</p>
    <div class="av-seg">${[["single","👆 Single"],["always","✅ Always"],["off","⛔ Off"]].map(([k,label])=>`<button data-a="access:${k}" class="${(s.agentAccess||s.computer)===k?"av-seg-on":"alt"}">${label}</button>`).join("")}</div>
    <div class="av-log">${s.workers.map(w=>`${esc(w.name)} · computer-use: ${(s.agentAccess||s.computer)==="off"?"⛔ off":(s.agentAccess||s.computer)==="always"?"✅ always (allowlist)":"👆 ask single"}`).join("\n")||L("No agents yet - toggle will apply to every agent you add.","এখনো agent নেই - toggle যোগ করা সব agent-এ apply হবে।")}</div>
    <label class="av-vlabel">${L("Allowlist apps (comma separated)","Allowlist app (comma দিয়ে)")}</label>
    <input id="av-allow" placeholder="VS Code, Chrome, File Explorer" value="${esc(s.allowlist)}">
    <button data-a="comp">${L("Save allowlist","Allowlist save")}</button>
    <button data-a="stop" class="av-stop">■ STOP ${L("all agents","সব agent")}</button>
    <p>${L("Nothing uploads without your permission. Delete/send/pay always confirm, even on Always.","Permission ছাড়া কিছু upload হবে না। Always থাকলেও delete/send/pay সবসময় confirm।")}</p>
    <h4>🧩 ${L("Computer Use Backend","Computer Use Backend")}</h4>
    <p class="av-voice-note">${L("Capability permissions for every agent. UI-ready now; real keyboard/mouse/camera/screen action needs the Tauri Rust actuator plugin (plan in COMBINED-README). Nothing runs silently.","সব agent-এর capability permission। UI ready এখন; আসল keyboard/mouse/camera/screen action-এর জন্য Tauri Rust actuator plugin লাগবে (plan COMBINED-README-তে)। কিছুই চুপচাপ চলবে না।")}</p>
    <div class="av-call-grid">${CAPS.map(([k,label,desc,status])=>{const mode=(s.caps&&s.caps[k])||"single";return `<div class="av-tile"><b>${label}</b><span>${desc}</span><span class="av-tile-state">${status}</span><div class="av-seg">${[["single","👆 Single"],["always","✅ Always"],["off","⛔ Off"]].map(([m,ml])=>`<button data-a="cap:${k}:${m}" class="${mode===m?"av-seg-on":"alt"}">${ml}</button>`).join("")}</div></div>`}).join("")}</div>
    <h4>🔬 Skydive / Freefall / OpenSky research</h4>
    <div class="av-log">${RESEARCH.map(([n,d,note])=>esc(n+" — "+d+" ["+note+"]")).join("\n")}</div>
    <h4>${L("Access log","Access log")}</h4>
    <div class="av-log">${esc(s.log.filter(x=>/computer|access|STOP|permission|allowlist|capability/i.test(x)).join("\n")||"-")}</div></div>
  </div>`;
  document.body.appendChild(p);
  document.querySelector(".av-voice-pop")?.remove();
  if(recording){const pop=document.createElement("div");pop.className="av-voice-pop";
    pop.innerHTML=`<div class="av-wave"><i></i><i></i><i></i><i></i><i></i></div><b>${L("Listening…","শুনছি…")} ${esc(s.voiceLang)}</b><span>${esc(dictation||L("Speak now","এখন বলো"))}</span><button data-stop="1">■ ${L("Stop","বন্ধ")}</button>`;
    pop.querySelector("button")!.onclick=()=>{try{recog?.stop()}catch{} recording=false;render()};
    document.body.appendChild(pop)}
  drawPixel();p.querySelectorAll<HTMLButtonElement>("button[data-a]").forEach(b=>b.onclick=()=>act(b.dataset.a!,p));
  p.querySelectorAll<HTMLSelectElement>(".av-agent-voice").forEach(sel=>sel.onchange=()=>{
    const i=Number(sel.dataset.i),w=s.workers[i];if(!w)return;w.voice=sel.value;save();
    const preset=presetById(sel.value);log("Agent voice: "+w.name+" → "+preset.group+" · "+preset.voice);render();});
  p.querySelectorAll<HTMLSelectElement>(".av-voice-cat").forEach(sel=>sel.onchange=()=>{
    const preset=presetById(sel.value);s.voicePreset=preset.id;s.engine=preset.engine;save();
    log("Voice preset: "+preset.group+" · "+preset.voice+" ("+preset.engine+")");render();});
}
function searchAll(q:string):string[]{
  const n=q.toLowerCase(),hit=(x:string)=>x.toLowerCase().includes(n),out:string[]=[];
  s.workers.filter(w=>hit(w.name+" "+w.role)).forEach(w=>out.push("Worker: "+w.name+" · "+w.role));
  s.spaces.concat(s.notes).filter(x=>hit(x.title+" "+x.body)).forEach(x=>out.push("Note/Space: "+x.title));
  s.tasks.filter(hit).forEach(x=>out.push("Task: "+x));
  s.log.filter(hit).forEach(x=>out.push("Log: "+x));
  accounts().filter(a=>hit(a.alias)).forEach(a=>out.push("Account: "+a.alias+" ("+a.providerId+(a.native?", native":", web")+")"));
  return out.slice(0,40);
}
function val(p:HTMLElement,id:string){return (p.querySelector<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>(id)?.value||"").trim()}
function act(a:string,p:HTMLElement){
  if(a.startsWith("uni:")){const m=UNI_MODES.find(x=>x[0]===a.slice(4));if(!m)return;
    if(m[0]==="call"){tab="meeting";render();return}
    if(m[0]==="computer"){tab="computer";render();return}
    const q=val(p,"#av-uni");if(!q){log("Unified "+m[1]+": write prompt first");render();return}
    if(m[0]==="memory")s.notes.push({title:"Memory "+new Date().toLocaleString(),body:q,tag:"memory"});
    if(m[0]==="tasks")s.tasks.push(q);
    log("Unified mode: "+m[1]+" ("+m[3]+")");
    void runCommand("@all "+m[4]+q);save();render();return}
  if(a.startsWith("tab:")){tab=a.slice(4);render();return}
  if(a==="close")open=false; if(a==="mini")mini=!mini;
  if(a==="lang")s.lang=s.lang==="en"?"bn":"en"; if(a==="glass")s.glass=!s.glass;
  if(a==="daynight"){s.night=!s.night;log("Office "+(s.night?"night":"day")+" mode")} if(a==="rot")rot+=15; if(a==="zin")zoom=Math.min(1.6,zoom+.1); if(a==="zout")zoom=Math.max(.6,zoom-.1);
  if(a==="addw"){const n=val(p,"#av-wname");if(n)s.workers.push({name:n,role:val(p,"#av-wrole"),goal:"",backstory:"",voice:val(p,"#av-wvoice"),character:val(p,"#av-wchar"),zone:val(p,"#av-wzone")||"work",manager:"",budget:100,spent:0,status:"Ready"});log("Worker added: "+n)}
  if(a==="search")searchQ=val(p,"#av-search");
  if(a==="export"){const blob=new Blob([JSON.stringify({...s,exportedAt:new Date().toISOString()},null,2)],{type:"application/json"});
    const u=URL.createObjectURL(blob),link=document.createElement("a");link.href=u;link.download="agentverse-backup.json";link.click();URL.revokeObjectURL(u);log("Exported JSON backup")}
  if(a==="import"){const inp=document.createElement("input");inp.type="file";inp.accept="application/json";
    inp.onchange=async()=>{const f=inp.files?.[0];if(!f)return;try{const data=JSON.parse(await f.text());
      s={...def,...data};save();log("Imported JSON backup");render()}catch{log("Import failed: invalid JSON")}};inp.click();return}
  if(a==="cmd"){const c=val(p,"#av-cmd");s.approvals.push(c);void runCommand(c)}
  if(a==="debate"){const c=val(p,"#av-cmd");log("Debate: "+c);
    const targets=accounts().filter(x=>x.native).slice(0,4);
    if(bridge&&targets.length){void (async()=>{const replies:string[]=[];
      await Promise.all(targets.map(async t=>{try{replies.push(t.alias+": "+await sendTo(t,"Debate this, short pros/cons + verdict:\n"+c))}catch(e){replies.push(t.alias+" error: "+String(e))}}));
      const card="Decision Card\nTopic: "+c+"\n"+replies.join("\n\n")+"\nUnresolved: final pick by Moho";
      log(card.slice(0,600));s.tasks.push("Unresolved: "+c);s.notes.push({title:"Decision Card "+new Date().toLocaleString(),body:card,tag:"debate"});
      try{await bridge!.saveNote("Agentverse Decision Card",card)}catch{} save();render()})()}
    else{log("Decision Card — Decision: pending replies · Reason: debate round · Unresolved: "+c);s.tasks.push("Unresolved: "+c)}}
  if(a==="relay"){if(bridge&&lastReply){const next=accounts().find(x=>x.native);if(next)void sendTo(next,"Continue/relay this result:\n"+lastReply).then(r=>{log("Relay → "+next.alias+": "+r.slice(0,300));render()}).catch(e=>log("Relay error: "+String(e)))}
    else log("Relay queued → next worker (no upstream reply yet)");}
  if(a==="sop")["PM","Architect","Engineer","QA"].forEach(x=>s.tasks.push("SOP: "+x));
  if(a==="crew")s.workers.forEach(w=>s.tasks.push("Crew: "+w.name+" "+w.role));
  if(a==="approve"){const x=s.approvals.shift();if(x)log("Approved: "+x)}
  if(a==="space"){const x=val(p,"#av-space");if(x)(/^https?:/.test(x)?s.spaces:s.notes).push({title:x,body:"",tag:""})}
  if(a==="trend")window.open("https://trends.google.com/trending?geo=BD","_blank");
  if(a.startsWith("dlengine:")){const e=LOCAL_ENGINES[Number(a.slice(9))];if(e){window.open(e.url,"_blank");log("Local engine download opened: "+e.name)}}
  if(a.startsWith("dlrank:")){const e=RANKED_OFFLINE[Number(a.slice(7))];if(e){window.open(e.url,"_blank");log("Offline voice download opened: "+e.name)}}
  if(a.startsWith("dlbundle:")){const e=BUNDLE[Number(a.slice(9))];if(e){window.open(e.url,"_blank");log("Bundle download opened: "+e.name)}}
  if(a==="setbundle"){s.engine="local";s.voicePreset=(s.voiceLang.startsWith("bn")||s.voiceLang==="auto")?"local-mms-bangla-local":"local-kokoro-local";log("Built-in offline defaults set: Kokoro EN/HI + MMS Bangla (current: "+s.voicePreset+")")}
  if(a==="ptt"){const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    s.voiceLang=val(p,"#av-vlang")||s.voiceLang;s.engine=val(p,"#av-engine")||s.engine;
    s.autoSend=!!p.querySelector<HTMLInputElement>("#av-auto")?.checked;
    const k=val(p,"#av-vkey");if(k)sessionStorage.setItem("av_voice_key",k);
    if(recording){try{recog?.stop()}catch{} recording=false;save();render();return}
    if(!SR){log("SpeechRecognition unavailable; use local Whisper engine key route.");}
    else{const r=new SR();recog=r;r.lang=s.voiceLang==="bn-en-mix"||s.voiceLang==="auto"?"bn-BD":s.voiceLang;r.maxAlternatives=3;r.interimResults=true;r.continuous=false;recording=true;dictation="";save();render();
      r.onresult=(e:any)=>{let interim="",final="";for(const res of e.results){if(res.isFinal)final+=res[0].transcript;else interim+=res[0].transcript}
        dictation=fixMix((final||interim).trim());
        if(final){recording=false;log(route(dictation)+" :: "+dictation);
          if(s.autoSend){s.approvals.push(dictation);void runCommand(dictation)}}
        render()};
      r.onerror=()=>{recording=false;render()};r.onend=()=>{if(recording){recording=false;render()}};r.start();return}}
  if(a==="vsend"){s.voiceLang=val(p,"#av-vlang");s.engine=val(p,"#av-engine");s.autoSend=!!p.querySelector<HTMLInputElement>("#av-auto")?.checked;
    const k=val(p,"#av-vkey");if(k)sessionStorage.setItem("av_voice_key",k);
    const t=val(p,"#av-voice");void runCommand(t)}
  if(a==="speak")speak(s.log[0]||"Ready");
  if(a==="vpreview"){const c=curPreset();speak(s.lang==="bn"?"আসসালামু আলাইকুম মোহো, আমি "+c.voice+", তোমার Agentverse voice।":"Hello Moho, I am "+c.voice+", your Agentverse voice. This is my natural expression style.",c.id)}
  if(a.startsWith("cap:")){const [,k,mode]=a.split(":");s.caps={...(s.caps||{}),[k]:mode};log("Computer capability "+k+": "+mode.toUpperCase())}
  if(a.startsWith("access:")){const mode=a.slice(7);s.agentAccess=mode;s.computer=mode;
    log("All agents agentic access: "+mode.toUpperCase()+" ("+s.workers.length+" agents)")}
  if(a.startsWith("tilepreview:")){const w=s.workers[Number(a.slice(12))];
    if(w)speak(s.lang==="bn"?"আসসালামু আলাইকুম মোহো, আমি "+w.name+"। এটা আমার নিজের voice।":"Hello Moho, I am "+w.name+". This is my own voice.",w.voice||s.voicePreset)}
  if(a==="meet"){meetingOn=!meetingOn;speakingIdx=-1;
    s.transcript.push(meetingOn?"📞 Voice call started ("+s.workers.length+" agents)":"📴 Voice call ended");
    if(!meetingOn)speechSynthesis.cancel()}
  if(a==="next"&&meetingOn&&s.workers.length){const idx=turn++%s.workers.length,w=s.workers[idx];speakingIdx=idx;
    const line=w.name+": "+(w.role||"ready");s.transcript.push(line);
    if(!muted){save();render();speak(line,w.voice||s.voicePreset,()=>{speakingIdx=-1;render()});return}}
  if(a==="mute"){muted=!muted;if(muted){speechSynthesis.cancel();speakingIdx=-1}}
  if(a==="interrupt"){speechSynthesis.cancel();speakingIdx=-1;s.transcript.push("✋ Interrupted by Moho")}
  if(a==="mnotes"){s.notes.push({title:"Meeting notes "+new Date().toLocaleString(),body:s.transcript.join("\n"),tag:"meeting"});log("Meeting notes saved")}
  if(a==="comp"){s.allowlist=val(p,"#av-allow");log("Computer allowlist saved: "+(s.allowlist||"(empty)")+" · access="+(s.agentAccess||s.computer))}
  if(a==="stop"){meetingOn=false;speakingIdx=-1;s.agentAccess="off";s.computer="off";s.caps=Object.fromEntries(CAPS.map(c=>[c[0],"off"]));speechSynthesis.cancel();log("STOP pressed - all agents computer access OFF, call ended")}

  if(a.startsWith("tpl:")){const x=TEMPLATES[Number(a.slice(4))];if(x){log("Template: "+x[0]);void runCommand("@all "+x[2]+"(write your topic in Command tab)")}}
  if(a.startsWith("prompt:")){const x=PROMPTS[Number(a.slice(7))];if(x){log("Prompt library: "+x[0]);void runCommand("@all "+x[1]+"(topic)")}}
  if(a.startsWith("theme:")){s.theme=a.slice(6);log("Theme: "+s.theme)}
  if(a==="notiftest"){s.notifs=[new Date().toLocaleTimeString()+" 🔔 Agentverse test notification",...(s.notifs||[])].slice(0,30);try{Notification.requestPermission().then(r=>{if(r==="granted")new Notification("Agentverse",{body:"Test notification"})})}catch{}}
  if(a==="notifclear")s.notifs=[];
  if(a==="backupsave"){s.backupEvery=val(p,"#av-backup");s.notifs=[new Date().toLocaleTimeString()+" 💾 Backup schedule: "+s.backupEvery,...(s.notifs||[])];log("Backup schedule: "+s.backupEvery)}
  if(a.startsWith("skill:")){const id=a.slice(6);s.installed=s.installed||[];s.installed=s.installed.includes(id)?s.installed.filter(x=>x!==id):[...s.installed,id];log("Skill "+id+": "+(s.installed.includes(id)?"installed":"removed"))}
  if(a==="tournext"){if(tourStep>=TOUR.length-1){s.tourDone=true;tourStep=0}else tourStep++}
  if(a==="tourrestart"){tourStep=0;s.tourDone=false}

  if(a.startsWith("team:")){teamSec=a.slice(5)}
  if(a.startsWith("usage:")){const n=a.slice(6);const inp=p.querySelector<HTMLInputElement>(`.av-usage-in[data-name="${CSS.escape(n)}"]`);s.usage={...(s.usage||{}),[n]:Math.max(0,Math.min(100,Number(inp?.value||0)))};log("Usage manual edit: "+n+" "+s.usage[n]+"%")}
  if(a==="broadcast"){const m=val(p,"#av-bcast");if(m){log("Broadcast @all: "+m);void runCommand("@all "+m)}}
  if(a==="talksend"){const m=val(p,"#av-talk");if(m){s.talk=[...(s.talk||[]),m];void runCommand(m)}}
  if(a==="tgsave"){const tok=val(p,"#av-tgtoken");if(tok)sessionStorage.setItem("av_tg_token",tok);s.tgChat=val(p,"#av-tgchat");s.tgOn=!!p.querySelector<HTMLInputElement>("#av-tgon")?.checked;log("Telegram bridge settings saved (token session only)")}
  if(a==="stockadd"){const m=val(p,"#av-stock");if(m)s.stock=[...(s.stock||[]),{title:m,body:"",tag:"stock"}]}
  if(a==="pubadd"){const m=val(p,"#av-pub");if(m)s.publishQ=[...(s.publishQ||[]),m]}
  if(a==="ipcheck")window.open("https://api.ipify.org","_blank");
  if(a.startsWith("pixeltool:"))pixelTool=a.slice(10);
  if(a==="pixelclear")Object.keys(PIXELS).forEach(k=>delete PIXELS[k]);
  if(a==="pixelpng"){const cv=p.querySelector<HTMLCanvasElement>("#av-pixel");if(cv){const l=document.createElement("a");l.href=cv.toDataURL("image/png");l.download="agentverse-pixel-office.png";l.click();log("Pixel Studio PNG exported")}}
  save();render();
}
export function initAgentverse(){if(document.body)render();else document.addEventListener("DOMContentLoaded",render)}
document.addEventListener("keydown",(e)=>{
  if(e.key==="Escape"&&open){open=false;render();return}
  if(e.ctrlKey&&e.shiftKey&&e.key.toLowerCase()==="s"){s.agentAccess="off";s.computer="off";log("STOP shortcut - all agents OFF");save();render();return}
  if(!e.altKey)return;
  const tabs=["unified","office","command","voice","meeting","company","spaces","computer","roadmap","studio"];
  const n=Number(e.key); if(n>=1&&n<=9){tab=tabs[n-1];open=true;render();return}
  const map:Record<string,string>={v:"voice",m:"meeting",o:"office",u:"unified",c:"computer"};
  const dest=map[e.key.toLowerCase()]; if(dest){tab=dest;open=true;render()}
});
