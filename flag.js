/* "Flag this question": shared by every practice page (English site).
   After an answer, the learner can mark a question whose answer looks wrong. The flag is saved in the
   vocab_progress table under chapter 90001 (reserved for flags), kind "learner", key f-<chapter>-<hash>:
   one row per learner and question. The parent dashboard lists the flags.
   Master copy: vocab-src/shared/flag.js (pp/pp.py copies it to the site). */
(function(){
  const URL_="https://yezqrwjtwwhnuawmjeod.supabase.co/rest/v1/vocab_progress",FCH=90001;
  const H={"Content-Type":"application/json"};
  const REASONS=["The answer looks wrong","More than one answer looks right","I don’t understand the question or the explanation"];
  const who=(window.FAMILY||{}).name||"";   // from the Google sign-in (login.js)
  const OUT="vocab-flags-out",SEEN="vocab-flags-"+who;
  const get=(k,d)=>{try{return JSON.parse(localStorage.getItem(k))||d}catch(e){return d}};
  const put=(k,v)=>{try{localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const hash=s=>{let a=0xdeadbeef,b=0x41c6ce57;for(let i=0;i<s.length;i++){const c=s.charCodeAt(i);a=Math.imul(a^c,2654435761);b=Math.imul(b^c,1597334677)}
    a=Math.imul(a^(a>>>16),2246822507)^Math.imul(b^(b>>>13),3266489909);b=Math.imul(b^(b>>>16),2246822507)^Math.imul(a^(a>>>13),3266489909);
    return (4294967296*(2097151&b)+(a>>>0)).toString(36)};
  let mine=get(SEEN,{});           // key -> data, this learner's flags as last known
  /* flags wait in OUT until the server has them, so a bad connection loses nothing */
  let sending=false;
  async function flush(){
    if(sending||!who)return;sending=true;
    try{for(;;){
      const row=get(OUT,[]).find(x=>x.learner===who);if(!row)break;   // flags made under another account wait for that account
      const r=await FAMILY.fetch(URL_+"?on_conflict=learner,chapter,kind,key",{method:"POST",headers:{...H,Prefer:"resolution=merge-duplicates,return=minimal"},body:JSON.stringify(row)});
      if(!r.ok)throw 0;
      const now=get(OUT,[]);put(OUT,now.filter(x=>!(x.learner===row.learner&&x.key===row.key&&x.updated_at===row.updated_at)))}
    }catch(e){}
    sending=false;return !get(OUT,[]).some(x=>x.learner===who)}
  function save(key,data){
    mine[key]=data;put(SEEN,mine);
    const row={learner:who,chapter:FCH,kind:"learner",key,data,updated_at:new Date().toISOString()};
    put(OUT,get(OUT,[]).filter(x=>!(x.learner===who&&x.key===key)).concat(row));
    return flush()}
  async function pull(){
    if(!who)return;
    try{const r=await FAMILY.fetch(`${URL_}?learner=eq.${encodeURIComponent(who)}&chapter=eq.${FCH}&kind=eq.learner&select=key,data`,{headers:H});
      if(!r.ok)return;const rows=await r.json(),m={};
      rows.forEach(x=>{if(x&&/^f-/.test(x.key||"")&&x.data)m[x.key]=x.data});
      get(OUT,[]).forEach(x=>{if(x.learner===who)m[x.key]=x.data});
      mine=m;put(SEEN,mine)}catch(e){}}
  const css=document.createElement("style");css.textContent=`
#flagBox{margin-top:10px}
.flagbtn{font:inherit;font-size:15px;color:var(--muted);background:none;border:1px dashed var(--line);border-radius:10px;padding:8px 12px;cursor:pointer}
.flagbtn.on{color:var(--bad);border-style:solid}
.flagform{border:2px solid var(--line);border-radius:12px;padding:12px 14px;display:flex;flex-direction:column;gap:8px;text-align:left}
.flagform label{display:flex;gap:8px;align-items:center;font-size:16px;cursor:pointer}
.flagform input[type=radio]{width:18px;height:18px;flex:none}
.flagform input[type=text]{font:inherit;font-size:16px;color:inherit;background:var(--surface);border:2px solid var(--line);border-radius:10px;padding:8px 10px;width:100%;box-sizing:border-box}
.flagform .row{margin:0}
.flagmsg{font-size:15px;color:var(--muted);margin:0}`;
  document.head.appendChild(css);
  const txt=s=>{const n=document.querySelector(s);return n?n.innerText.replace(/\s+/g," ").trim():""};
  /* called by the page right after the feedback for a question is shown */
  window.flagQ=function(e,CH){
    if(!who)return;const fb=document.getElementById("fb");if(!fb)return;
    const qk=String(e.key||e.word);   // ch54 has no e.key: the word is the key there
    const key=`f-${CH.num}-${hash(qk)}`;
    /* read the question from the page now, before the next one replaces it */
    const val=s=>{const n=document.querySelector("#stage "+s);return n?n.dataset.o:""};
    const ask=[...document.querySelectorAll("#stage > .sentence,#stage > .ask")].map(n=>{const c=n.cloneNode(true);c.querySelectorAll("button").forEach(b=>b.remove());return c.textContent.replace(/\s+/g," ").trim()}).join("\n");
    const info={ch:CH.num,name:document.title,page:location.pathname.split("/").pop(),k:qk,tag:txt("#stage > .qtag"),psg:(document.querySelector("#stage > .psg .sum")||{}).textContent||"",q:ask,
      opts:[...document.querySelectorAll("#stage .opt")].map(b=>b.dataset.o),ans:val(".opt.right"),picked:val(".opt.wrong")||val(".opt.right")};
    const wb=document.querySelector("#stage > #wbox");   // a written answer: his text and the marking
    if(wb){info.ans=e.syn;info.picked=txt("#wbox .mytext");info.opts=[e.syn,info.picked].filter(Boolean);info.mark=[...wb.querySelectorAll(".aip li")].map(n=>n.innerText.replace(/\s+/g," ").trim())}
    info.why=fb.innerText.replace(/\n{2,}/g,"\n").trim().slice(0,1500);   // the explanation he saw, for the dashboard
    const box=document.createElement("div");box.id="flagBox";fb.appendChild(box);
    box.addEventListener("keydown",ev=>ev.stopPropagation());   // typing here must not answer or skip questions
    const isOn=()=>mine[key]&&mine[key].status==="open";
    function closed(msg){
      const d=mine[key],done=d&&(d.status==="keep"||d.status==="fix"||d.status==="done");
      box.innerHTML=(done?`<p class="flagmsg">You flagged this before. ${d.status==="keep"?"It was checked: the answer on the website is right.":d.status==="fix"?"It was checked: you are right. The question will be fixed.":"It was checked and fixed."}${d.reply?` “${esc(d.reply)}”`:""}</p>`:"")
        +`<button type="button" class="flagbtn${isOn()?" on":""}" id="flagBtn">${isOn()?"🚩 Flagged for review · change":"🚩 Is this answer wrong? Flag it"}</button>${msg?`<p class="flagmsg" role="status" style="margin-top:6px">${msg}</p>`:""}`;
      box.querySelector("#flagBtn").onclick=open}
    function open(){
      const d=isOn()?mine[key]:null;
      box.innerHTML=`<form class="flagform"><b>What is wrong with this question?</b>
        ${REASONS.map((r,i)=>`<label><input type="radio" name="flagr" value="${i}"${(d?d.reason===r:i===0)?" checked":""}> ${r}</label>`).join("")}
        <input type="text" id="flagNote" maxlength="300" placeholder="What do you think is right, and why? (optional)" value="${esc(d?d.note:"")}">
        <div class="row"><button class="btn" type="submit">${d?"Save":"Send flag"}</button><button class="btn ghost" type="button" id="flagNo">${d?"Remove flag":"Cancel"}</button></div></form>`;
      const f=box.querySelector("form");
      f.onsubmit=async ev=>{ev.preventDefault();const r=f.querySelector("input[name=flagr]:checked");
        const p=save(key,{...info,reason:REASONS[r?+r.value:0],note:box.querySelector("#flagNote").value.trim(),at:d?d.at:Date.now(),status:"open"});
        closed("Saving…");focusNext();const ok=await p;if(box.isConnected&&!box.querySelector("form"))closed(ok?"Saved for review. Carry on!":"Saved on this device. It will be sent when the connection works.")};
      box.querySelector("#flagNo").onclick=()=>{if(d)save(key,{...d,status:"removed"});closed(d?"Flag removed.":"");focusNext()};
      box.querySelector("#flagNote").focus({preventScroll:true});
      box.scrollIntoView({block:"nearest"})}
    function focusNext(){const n=document.getElementById("next");if(n)n.focus({preventScroll:true})}
    closed("")};
  flush().then(pull);addEventListener("online",flush);
})();
