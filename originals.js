/* Original passages and posters for signed-in family members (My Mistakes / Reading / Visual Text pages).
   The pictures are NOT on this public site: they are in the private Supabase bucket "papers". Only a Google account
   on the family_emails list can read them (checked by the database, see vocab-src/setup-papers.sql).
   Everyone else keeps seeing the short summary. Master copy: vocab-src/shared/originals.js (pp/pp.py copies it). */
(function(){
  const BASE="https://yezqrwjtwwhnuawmjeod.supabase.co",KEY="sb_publishable_HTl05cHUNd1LJ_-ai8GaAw_oXjk-NCT",BUCKET="papers";
  const SK="vocab-family-session",VK="vocab-family-verifier";
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  let msg="";
  const keep=j=>{if(!j||!j.access_token)throw new Error("no session");
    put(SK,{at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,email:(j.user&&j.user.email)||(get(SK)||{}).email||""})};
  const tokenCall=async(type,body)=>{const r=await fetch(`${BASE}/auth/v1/token?grant_type=${type}`,{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(!r.ok){const e=new Error("sign-in "+r.status);e.status=r.status;throw e}return r.json()};
  async function signIn(){
    const v=b64(crypto.getRandomValues(new Uint8Array(48)));put(VK,v);
    const ch=b64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))));
    location.href=`${BASE}/auth/v1/authorize?provider=google&prompt=select_account&code_challenge=${ch}&code_challenge_method=s256&redirect_to=${encodeURIComponent(location.origin+location.pathname)}`}
  /* back from Google: ?code=… (or ?error=… when the account is not on the family list) */
  async function comeBack(){
    const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1)),code=q.get("code"),err=q.get("error_description")||q.get("error")||h.get("error_description");
    if(!code&&!err)return;
    history.replaceState(null,"",location.pathname);
    if(err){msg="This Google account is not on the family list.";return}
    const v=get(VK);put(VK,null);
    try{keep(await tokenCall("pkce",{auth_code:code,code_verifier:v}))}catch(e){msg="Sign-in did not work. Please try again."}}
  /* one refresh at a time, also across tabs: each refresh token works once */
  async function fresh(force){
    const ok=s=>s&&!force&&s.exp-Date.now()>60000;let s=get(SK);if(!s)return null;if(ok(s))return s.at;
    const old=s.rt,run=async()=>{s=get(SK);if(!s)return null;if(ok(s)||s.rt!==old)return s.at;
      try{keep(await tokenCall("refresh_token",{refresh_token:s.rt}));return get(SK).at}
      catch(e){if(e.status>=400&&e.status<500&&e.status!==429){put(SK,null);msg="Please sign in again."}return null}};
    return navigator.locks?navigator.locks.request("vocab-family-refresh",run):run()}
  const ready=comeBack(),pics=new Map();
  async function pic(name){
    if(pics.has(name))return pics.get(name);
    const go=async force=>{const at=await fresh(force);if(!at)throw Object.assign(new Error("signed out"),{out:true});
      return fetch(`${BASE}/storage/v1/object/authenticated/${BUCKET}/${name}.webp`,{headers:{apikey:KEY,Authorization:"Bearer "+at}})};
    const p=(async()=>{await ready;let r=await go(false);if(r.status===401||r.status===403)r=await go(true);
      if(!r.ok)throw Object.assign(new Error("picture "+r.status),{status:r.status});return URL.createObjectURL(await r.blob())})();
    pics.set(name,p);p.catch(()=>pics.delete(name));return p}
  const css=document.createElement("style");css.textContent=`
.psg.orig{white-space:normal}
.psg.orig .sum{white-space:pre-line}
.osc{max-height:62vh;overflow:auto;-webkit-overflow-scrolling:touch;background:#fff;border-radius:8px;border:1px solid var(--line)}
.osc img{display:block;width:100%;height:auto;cursor:zoom-in}
.osc img+img{border-top:1px dashed #bbb}
.obar{display:flex;flex-wrap:wrap;gap:6px 14px;align-items:center;margin-top:8px;font-size:14px;color:var(--muted)}
.olink{font:inherit;color:var(--blue);background:none;border:0;padding:4px 0;text-decoration:underline;cursor:pointer}
.ozoom{padding-top:calc(66px + env(safe-area-inset-top));box-sizing:border-box;position:fixed;inset:0;z-index:99;background:#fff;overflow:auto;-webkit-overflow-scrolling:touch;touch-action:pan-x pan-y pinch-zoom}
.ozoom img{display:block;margin:0 auto;height:auto;max-width:none}
.ozbar{position:fixed;right:max(12px,env(safe-area-inset-right));top:max(12px,env(safe-area-inset-top));display:flex;gap:8px;z-index:100}
.ozbar button{font:700 18px/1 system-ui;border:0;border-radius:10px;padding:12px 16px;background:#18233A;color:#fff;cursor:pointer}`;
  document.head.appendChild(css);
  function zoom(srcs){
    const z=document.createElement("div");z.className="ozoom";z.setAttribute("role","dialog");z.setAttribute("aria-label","Original page");
    let w=1;const base=()=>Math.min(innerWidth,1100);
    z.innerHTML=srcs.map(s=>`<img src="${s}" alt="Original page from the paper">`).join("")+`<div class="ozbar"><button type="button" data-z="-">A−</button><button type="button" data-z="+">A+</button><button type="button" data-z="x">Close</button></div>`;
    const size=()=>z.querySelectorAll("img").forEach(i=>i.style.width=base()*w+"px");size();
    const key=e=>{e.stopPropagation();if(e.key==="Escape")shut()};const shut=()=>{z.remove();document.removeEventListener("keydown",key,true)};
    document.addEventListener("keydown",key,true);
    z.onclick=e=>{const b=e.target.closest("button");if(!b)return;if(b.dataset.z==="x")return shut();w=Math.max(.6,Math.min(3,w*(b.dataset.z==="+"?1.3:1/1.3)));size()};
    document.body.appendChild(z);z.querySelector('[data-z="x"]').focus({preventScroll:true})}
  const open=new Set();   // questions whose summary was opened stay open while the page is open
  async function fill(box){
    if(box.dataset.done)return;box.dataset.done="1";
    const sum=box.querySelector(".sum"),names=box.dataset.img.split(","),bar=document.createElement("div");bar.className="obar";box.classList.add("orig");
    await ready;if(!box.isConnected)return;
    const out=()=>{sum.hidden=false;bar.innerHTML=`<button type="button" class="olink">Sign in with Google to read the original page</button>${msg?`<span>${esc(msg)}</span>`:""}`;bar.querySelector("button").onclick=signIn;box.appendChild(bar)};
    if(!get(SK))return out();
    sum.hidden=true;const wait=document.createElement("p");wait.style.margin="0";wait.textContent="Loading the original page…";box.appendChild(wait);
    try{
      const srcs=await Promise.all(names.map(pic));wait.remove();
      const sc=document.createElement("div");sc.className="osc";sc.tabIndex=0;sc.innerHTML=srcs.map(s=>`<img src="${s}" alt="Original page from the paper">`).join("");sc.onclick=()=>zoom(srcs);box.insertBefore(sc,sum);
      const id=names.join()+sum.textContent;const draw=()=>{sum.hidden=!open.has(id);bar.innerHTML=`<span>Scroll to read it all · tap to enlarge</span><button type="button" class="olink">${sum.hidden?"Show a short summary":"Hide the summary"}</button>`;bar.querySelector("button").onclick=()=>{open.has(id)?open.delete(id):open.add(id);draw()}};
      draw();box.appendChild(bar)
    }catch(e){wait.remove();if(e.out||!get(SK))return out();
      sum.hidden=false;const no=e.status>=400&&e.status<500;
      bar.innerHTML=`<span>${no?`${esc((get(SK)||{}).email||"This account")} cannot open the original page.`:"The original page did not load. Check the connection."}</span><button type="button" class="olink">${no?"Use another Google account":"Try again"}</button>`;
      bar.querySelector("button").onclick=()=>{if(no){put(SK,null);signIn()}else{bar.remove();delete box.dataset.done;fill(box)}};box.appendChild(bar)}}
  const scan=()=>document.querySelectorAll(".psg[data-img]:not([data-done])").forEach(fill);
  addEventListener("DOMContentLoaded",()=>{new MutationObserver(scan).observe(document.body,{childList:true,subtree:true});scan()});
})();
