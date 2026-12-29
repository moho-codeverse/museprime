import "./agentverse.css";
/* Agentverse additive features for MusePrime (Apache-2.0 upstream).
   Original code. Local-first: state in localStorage, voice keys only in
   sessionStorage, never in code. No account automation is added here. */
type Worker={name:string;role:string;goal:string;backstory:string;voice:string;manager:string;budget:number;spent:number;status:string};
type Item={title:string;body:string;tag:string};
type State={lang:"en"|"bn";glass:boolean;workers:Worker[];spaces:Item[];notes:Item[];tasks:string[];approvals:string[];log:string[];transcript:string[];computer:string;allowlist:string;engine:string;autoSend:boolean;voiceLang:string};
const KEY="agentverse_contrib_v1";
const def:State={lang:"en",glass:true,workers:[],spaces:[],notes:[],tasks:[],approvals:[],log:[],transcript:[],computer:"single",allowlist:"",engine:"local",autoSend:false,voiceLang:"bn-BD"};
let s:State={...def}; try{s={...def,...JSON.parse(localStorage.getItem(KEY)||"{}")}}catch{}
const save=()=>localStorage.setItem(KEY,JSON.stringify(s));
const esc=(v:string)=>v.replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
const L=(en:string,bn:string)=>s.lang==="bn"?bn:en;
const log=(m:string)=>{s.log.unshift(new Date().toLocaleTimeString()+" "+m);s.log=s.log.slice(0,80);save()};
let open=false,mini=false,recording=false,meetingOn=false,turn=0,muted=false,rot=-8,zoom=1;
const engines=["local","meta","elevenlabs","openai","azure","gemini"];
function speak(text:string,voiceName=""){
  const u=new SpeechSynthesisUtterance(text);u.lang=s.voiceLang;
  const vs=speechSynthesis.getVoices();const v=vs.find(x=>x.name===voiceName)||vs.find(x=>x.lang.startsWith(s.voiceLang.slice(0,2)));
  if(v)u.voice=v;speechSynthesis.speak(u);
}
function route(cmd:string):string{
  const names=s.workers.map(w=>w.name);
  if(/@all\b/i.test(cmd))return L("Broadcast to all: ","সবাইকে broadcast: ")+names.join(", ");
  const chain=[...cmd.matchAll(/@([\w-]+)/g)].map(m=>m[1]);
  if(chain.length>1)return L("Chain: ","Chain: ")+chain.join(" → ");
  if(chain.length===1)return L("Routed to @","পাঠানো হলো @")+chain[0];
  return L("Orchestrator will assign.","Orchestrator assign করবে।");
}
function render(){
  document.body.classList.toggle("av-glass-theme",s.glass);
  let fab=document.querySelector<HTMLButtonElement>(".av-fab");
  if(!fab){fab=document.createElement("button");fab.className="av-fab";fab.textContent="Agentverse";fab.onclick=()=>{open=!open;render()};document.body.appendChild(fab)}
  document.querySelector(".av-panel")?.remove(); if(!open)return;
  const p=document.createElement("section");p.className="av-panel"+(mini?" av-mini":"");
  const desks=s.workers.map((w,i)=>`<div class="av-desk" style="left:${8+(i%5)*18}%;top:${12+Math.floor(i/5)*34}%"><span class="av-avatar">🧑‍💻</span>${esc(w.name)}<br>${esc(w.status)}</div>`).join("")||`<p>${L("No workers yet. Add one below.","এখনো worker নেই। নিচে add করো।")}</p>`;
  p.innerHTML=`
  <div class="av-row"><h2>Agentverse</h2>
   <button data-a="lang">${s.lang==="en"?"EN | বাংলা":"English | বাংলা ✓"}</button>
   <button data-a="glass" class="alt">${L("Sky Glass theme","Sky Glass theme")} ${s.glass?"✓":""}</button>
   <button data-a="mini" class="alt">${mini?"Full":"Mini popup"}</button>
   <button data-a="close" class="alt">✕</button></div>
  <div class="av-grid">
   <div class="av-card"><h3>${L("Office / HQ","Office / HQ")}</h3>
    <div class="av-office"><div class="av-island" style="--av-rot:${rot}deg;--av-zoom:${zoom}">${desks}</div></div>
    <button data-a="rot" class="alt">⟳ Orbit</button><button data-a="zin" class="alt">Zoom +</button><button data-a="zout" class="alt">Zoom −</button>
    <input id="av-wname" placeholder="Worker name"><input id="av-wrole" placeholder="Role / goal">
    <button data-a="addw">${L("Add worker","Worker add")}</button></div>
   <div class="av-card"><h3>${L("Command Chat","Command Chat")}</h3>
    <textarea id="av-cmd" rows="3" placeholder="@Name task · @all task · @A then @B task"></textarea>
    <button data-a="cmd">${L("Send command","Command পাঠাও")}</button>
    <button data-a="debate" class="alt">${L("Debate + Decision Card","Debate + Decision Card")}</button>
    <button data-a="relay" class="alt">${L("Relay last result","Relay last result")}</button>
    <div class="av-log">${esc(s.log.join("\n"))}</div></div>
   <div class="av-card"><h3>${L("Company / Crew / SOP","Company / Crew / SOP")}</h3>
    <div class="av-log">${s.workers.map(w=>`${esc(w.name)} · ${esc(w.role)} · mgr:${esc(w.manager||"-")} · budget ${w.spent}/${w.budget}`).join("\n")||"-"}</div>
    <button data-a="sop" class="alt">SOP PM→Architect→Engineer→QA</button>
    <button data-a="crew" class="alt">${L("Crew sequential","Crew sequential")}</button>
    <button data-a="approve" class="alt">${L("Approval inbox","Approval inbox")} (${s.approvals.length})</button>
    <div class="av-log">${esc(s.tasks.join("\n"))}</div></div>
   <div class="av-card"><h3>${L("Spaces / Notes / Trend","Spaces / Notes / Trend")}</h3>
    <input id="av-space" placeholder="https://… link or note title">
    <button data-a="space">${L("Save space/note","Save করো")}</button>
    <button data-a="trend" class="alt">Google Trends</button>
    <div class="av-log">${s.spaces.concat(s.notes).map(x=>esc(x.title)).join("\n")}</div></div>
   <div class="av-card"><h3>${L("Voice Command","Voice Command")} ${recording?'<span class="av-rec">● REC</span>':""}</h3>
    <select id="av-vlang">${["bn-BD","hi-IN","en-US"].map(x=>`<option ${s.voiceLang===x?"selected":""}>${x}</option>`).join("")}</select>
    <select id="av-engine">${engines.map(x=>`<option ${s.engine===x?"selected":""}>${x}</option>`).join("")}</select>
    <input id="av-vkey" type="password" placeholder="${L("Voice API key (session only)","Voice API key (শুধু session)")}">
    <textarea id="av-voice" rows="2" placeholder="${L("Dictation appears here, edit before send","Dictation এখানে আসবে, পাঠানোর আগে edit করো")}"></textarea>
    <label><input type="checkbox" id="av-auto" ${s.autoSend?"checked":""} style="width:auto"> Auto-send</label><br>
    <button data-a="ptt">🎙 Push-to-talk</button><button data-a="vsend" class="alt">${L("Send voice text","Voice text পাঠাও")}</button>
    <button data-a="speak" class="alt">${L("Speak reply","উত্তর শোনাও")}</button></div>
   <div class="av-card"><h3>${L("Voice Meeting","Voice Meeting")} ${meetingOn?"●":""}</h3>
    <div class="av-log">${esc(s.transcript.join("\n"))}</div>
    <button data-a="meet">${meetingOn?L("Stop meeting","Meeting বন্ধ"):L("Start meeting","Meeting শুরু")}</button>
    <button data-a="next" class="alt">${L("Next turn","পরের turn")}</button>
    <button data-a="mute" class="alt">${muted?"Unmute":"Mute"}</button>
    <button data-a="interrupt" class="alt">Interrupt</button>
    <button data-a="mnotes" class="alt">${L("Save notes","Notes save")}</button></div>
   <div class="av-card"><h3>${L("Computer Use Gate","Computer Use Gate")}</h3>
    <select id="av-comp">${["single","always","off"].map(x=>`<option ${s.computer===x?"selected":""}>${x}</option>`).join("")}</select>
    <input id="av-allow" placeholder="Allowlist apps, comma separated" value="${esc(s.allowlist)}">
    <button data-a="comp">${L("Save permission","Permission save")}</button>
    <button data-a="stop" class="alt">■ STOP</button>
    <p>${L("Nothing uploads without your permission. Delete/send/pay always confirm.","Permission ছাড়া কিছু upload হবে না। Delete/send/pay সবসময় confirm।")}</p></div>
  </div>`;
  document.body.appendChild(p);
  p.querySelectorAll<HTMLButtonElement>("button[data-a]").forEach(b=>b.onclick=()=>act(b.dataset.a!,p));
}
function val(p:HTMLElement,id:string){return (p.querySelector<HTMLInputElement|HTMLTextAreaElement|HTMLSelectElement>(id)?.value||"").trim()}
function act(a:string,p:HTMLElement){
  if(a==="close")open=false; if(a==="mini")mini=!mini;
  if(a==="lang")s.lang=s.lang==="en"?"bn":"en"; if(a==="glass")s.glass=!s.glass;
  if(a==="rot")rot+=15; if(a==="zin")zoom=Math.min(1.6,zoom+.1); if(a==="zout")zoom=Math.max(.6,zoom-.1);
  if(a==="addw"){const n=val(p,"#av-wname");if(n)s.workers.push({name:n,role:val(p,"#av-wrole"),goal:"",backstory:"",voice:"",manager:"",budget:100,spent:0,status:"Ready"});log("Worker added: "+n)}
  if(a==="cmd"){const c=val(p,"#av-cmd");log(route(c)+" :: "+c);s.approvals.push(c)}
  if(a==="debate"){const c=val(p,"#av-cmd");log("Debate: "+c);log("Decision Card — Decision: pending replies · Reason: debate round · Unresolved: "+c);s.tasks.push("Unresolved: "+c)}
  if(a==="relay")log("Relay queued → next worker (retry/cancel in log)");
  if(a==="sop")["PM","Architect","Engineer","QA"].forEach(x=>s.tasks.push("SOP: "+x));
  if(a==="crew")s.workers.forEach(w=>s.tasks.push("Crew: "+w.name+" "+w.role));
  if(a==="approve"){const x=s.approvals.shift();if(x)log("Approved: "+x)}
  if(a==="space"){const x=val(p,"#av-space");if(x)(/^https?:/.test(x)?s.spaces:s.notes).push({title:x,body:"",tag:""})}
  if(a==="trend")window.open("https://trends.google.com/trending?geo=BD","_blank");
  if(a==="ptt"){const SR=(window as any).SpeechRecognition||(window as any).webkitSpeechRecognition;
    if(!SR){log("SpeechRecognition unavailable; use local Whisper engine key route.");}
    else{const r=new SR();r.lang=val(p,"#av-vlang")||s.voiceLang;recording=true;render();
      r.onresult=(e:any)=>{const t=e.results[0][0].transcript;recording=false;log(route(t)+" :: "+t);if(s.autoSend)s.approvals.push(t);render()};
      r.onerror=()=>{recording=false;render()};r.start();return}}
  if(a==="vsend"){s.voiceLang=val(p,"#av-vlang");s.engine=val(p,"#av-engine");s.autoSend=!!p.querySelector<HTMLInputElement>("#av-auto")?.checked;
    const k=val(p,"#av-vkey");if(k)sessionStorage.setItem("av_voice_key",k);
    const t=val(p,"#av-voice");log(route(t)+" :: "+t)}
  if(a==="speak")speak(s.log[0]||"Ready");
  if(a==="meet"){meetingOn=!meetingOn;if(meetingOn)s.transcript.push("Meeting started")}
  if(a==="next"&&meetingOn&&s.workers.length){const w=s.workers[turn++%s.workers.length];const line=w.name+": "+(w.role||"ready");s.transcript.push(line);if(!muted)speak(line,w.voice)}
  if(a==="mute")muted=!muted; if(a==="interrupt")speechSynthesis.cancel();
  if(a==="mnotes"){s.notes.push({title:"Meeting notes "+new Date().toLocaleString(),body:s.transcript.join("\n"),tag:"meeting"});log("Meeting notes saved")}
  if(a==="comp"){s.computer=val(p,"#av-comp");s.allowlist=val(p,"#av-allow");log("Computer permission: "+s.computer)}
  if(a==="stop"){meetingOn=false;speechSynthesis.cancel();log("STOP pressed")}
  save();render();
}
export function initAgentverse(){if(document.body)render();else document.addEventListener("DOMContentLoaded",render)}
