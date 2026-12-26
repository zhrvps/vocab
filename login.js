/* Sign in first (every page of the English site). Loaded in <head>, before anything else.
   A Google account on the family_emails list decides the learner's name (my_profile() in setup-login.sql).
   Once signed in, a device stays signed in and the pages open even without a connection.
   window.FAMILY = {name, parent, email, fetch(url,opts), signOut()}; name is "" until signed in.
   Master copy: vocab-src/shared/login.js (pp/pp.py copies it). */
(function(){
  const BASE="https://yezqrwjtwwhnuawmjeod.supabase.co",KEY="sb_publishable_HTl05cHUNd1LJ_-ai8GaAw_oXjk-NCT";
  const SK="vocab-family-session",VK="vocab-family-verifier",BK="vocab-family-back";
  const get=k=>{try{return JSON.parse(localStorage.getItem(k))}catch(e){return null}},put=(k,v)=>{try{v==null?localStorage.removeItem(k):localStorage.setItem(k,JSON.stringify(v))}catch(e){}};
  const esc=s=>String(s??"").replace(/[&<>"]/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;"}[c]));
  const b64=u=>btoa(String.fromCharCode(...u)).replace(/\+/g,"-").replace(/\//g,"_").replace(/=+$/,"");
  const NOT_LISTED="This Google account is not on the family list.";
  const parentPage=/\/dashboard\.html$/.test(location.pathname);
  const pack=j=>{if(!j||!j.access_token)throw new Error("no session");
    const o=get(SK)||{};return {at:j.access_token,rt:j.refresh_token,exp:Date.now()+(j.expires_in||3600)*1000,email:(j.user&&j.user.email)||o.email||"",name:o.name||"",parent:!!o.parent}};
  const tokenCall=async(type,body)=>{const r=await fetch(`${BASE}/auth/v1/token?grant_type=${type}`,{method:"POST",headers:{apikey:KEY,"Content-Type":"application/json"},body:JSON.stringify(body)});
    if(!r.ok){const e=new Error("sign-in "+r.status);e.status=r.status;throw e}return r.json()};
  /* the learner behind a token: {learner,parent}, or null when the account is not on the list */
  const profile=async at=>{const r=await fetch(`${BASE}/rest/v1/rpc/my_profile`,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+at,"Content-Type":"application/json"},body:"{}"});
    if(!r.ok)throw new Error("profile "+r.status);const j=await r.json();return j&&j.learner?j:null};
  const good=s=>s&&s.exp-Date.now()>60000;
  /* one refresh at a time, also across tabs: each refresh token works once */
  async function fresh(force){
    let s=get(SK);if(!s)return null;if(good(s)&&!force)return s.at;
    const old=s.rt,run=async()=>{s=get(SK);if(!s)return null;if(s.rt!==old||(good(s)&&!force))return s.at;
      try{const n=pack(await tokenCall("refresh_token",{refresh_token:s.rt}));put(SK,n);
        profile(n.at).then(p=>{const c=get(SK);if(!c)return;if(!p){put(SK,null);again()}else put(SK,{...c,name:p.learner,parent:p.parent})}).catch(()=>{});
        return n.at}
      catch(e){if(e.status>=400&&e.status<500&&e.status!==429){put(SK,null);again()}return null}};
    return navigator.locks?navigator.locks.request("vocab-family-refresh",run):run()}
  const go=(at,url,o)=>fetch(url,{...o,headers:{...(o||{}).headers,apikey:KEY,Authorization:"Bearer "+at}});
  /* every request for practice records or pictures goes through here */
  function authFetch(url,o){
    const s=get(SK);
    const first=good(s)?go(s.at,url,o):fresh().then(at=>{if(!at)throw new Error(get(SK)?"no connection":"please sign in again");return go(at,url,o)});
    return first.then(async r=>{if(r.status!==401)return r;const at=await fresh(true);return at?go(at,url,o):r})}
  const S=get(SK)||{};
  const F=window.FAMILY={name:S.at?S.name||"":"",parent:!!(S.at&&S.parent),email:S.email||"",fetch:authFetch,
    signOut(){const s=get(SK);put(SK,null);if(s)fetch(`${BASE}/auth/v1/logout?scope=local`,{method:"POST",headers:{apikey:KEY,Authorization:"Bearer "+s.at},keepalive:true}).catch(()=>{});location.reload()}};

  /* ---------- screens ---------- */
  const css=document.createElement("style");css.textContent=`
html.signin body>*:not(#signin){display:none!important}
#signin{max-width:440px;margin:14vh auto 0;padding:28px 24px;font:18px/1.5 system-ui,-apple-system,"Segoe UI",sans-serif;text-align:center;color:inherit}
#signin h1{font-size:28px;line-height:1.2;margin:0 0 10px}
#signin p{margin:0 0 18px}
#signin .bad{color:#B3261E;font-weight:600}
#signin button,#signagain button{font:700 18px/1.2 system-ui,-apple-system,sans-serif;background:#1D4ED8;color:#fff;border:0;border-radius:12px;padding:15px 22px;cursor:pointer}
#signin button:focus-visible{outline:3px solid #F2B705;outline-offset:3px}
#signin .alt{display:block;margin:16px auto 0;background:none;color:inherit;font-weight:400;font-size:16px;text-decoration:underline;padding:8px}
#signagain{position:sticky;top:0;z-index:90;background:#FFF3CD;color:#3A2E00;padding:10px 14px;font:16px/1.4 system-ui,-apple-system,sans-serif;display:flex;flex-wrap:wrap;gap:8px 14px;align-items:center;justify-content:center}
#signagain button{font-size:16px;padding:9px 14px}
@media (prefers-color-scheme:dark){#signin .bad{color:#FF9C94}}`;
  document.head.appendChild(css);
  const whenBody=f=>document.body?f():addEventListener("DOMContentLoaded",f);
  function screen(html,wire){whenBody(()=>{let d=document.getElementById("signin");if(!d){d=document.createElement("main");d.id="signin";document.body.appendChild(d)}d.innerHTML=html;wire&&wire(d)})}
  const lock=()=>document.documentElement.classList.add("signin");
  function ask(msg){screen(`<h1>English Practice</h1>${msg?`<p class="bad" role="alert">${esc(msg)}</p>`:""}<p>Sign in with your Google account to start. You only need to do this once on this device.</p><button type="button">Sign in with Google</button>`,
    d=>{d.querySelector("button").onclick=signIn})}
  /* the sign-in ended while a page was open: keep the page, answers stay on this device */
  function again(){if(document.documentElement.classList.contains("signin"))return;whenBody(()=>{if(document.getElementById("signagain"))return;
    const d=document.createElement("div");d.id="signagain";d.innerHTML=`<span>Please sign in again to save your progress online. Your answers are kept on this device.</span><button type="button">Sign in</button>`;
    d.querySelector("button").onclick=signIn;document.body.prepend(d)})}
  async function signIn(){
    const v=b64(crypto.getRandomValues(new Uint8Array(48)));put(VK,v);put(BK,location.pathname+location.hash);
    const ch=b64(new Uint8Array(await crypto.subtle.digest("SHA-256",new TextEncoder().encode(v))));
    location.href=`${BASE}/auth/v1/authorize?provider=google&prompt=select_account&code_challenge=${ch}&code_challenge_method=s256&redirect_to=${encodeURIComponent(location.origin+location.pathname)}`}
  /* a session without a name yet: find out who it is, then open the page */
  async function finish(back){
    screen("<p>Signing in…</p>");
    let at,p;
    try{at=await fresh();if(!at)return get(SK)?retry(back):ask("Please sign in again.");p=await profile(at)}catch(e){return retry(back)}
    if(!p){put(SK,null);return ask(NOT_LISTED)}
    put(SK,{...get(SK),name:p.learner,parent:p.parent});
    if(back)history.replaceState(null,"",back);location.reload()}   // a change of #… alone would not reload the page
  const retry=back=>screen(`<p class="bad" role="alert">Could not connect. Check the internet connection.</p><button type="button">Try again</button>`,d=>{d.querySelector("button").onclick=()=>finish(back)});

  const q=new URLSearchParams(location.search),h=new URLSearchParams(location.hash.slice(1)),code=q.get("code"),err=q.get("error_description")||q.get("error")||h.get("error_description")||h.get("error");
  if(code||err){ // back from Google
    lock();F.name="";F.parent=false;
    const v=get(VK),b=get(BK),back=typeof b==="string"&&/^\/(?!\/)/.test(b)?b:location.pathname;put(VK,null);put(BK,null);
    history.replaceState(null,"",location.pathname);
    if(err)ask(/family list/i.test(err)?NOT_LISTED:"Sign-in did not work. Please use a family Google account.");
    else(async()=>{screen("<p>Signing in…</p>");
      try{const s=pack(await tokenCall("pkce",{auth_code:code,code_verifier:v}));s.name="";s.parent=false;put(SK,s)}catch(e){put(SK,null);return ask("Sign-in did not work. Please try again.")}
      finish(back)})()}
  else if(!S.at){lock();ask("")}
  else if(!F.name){lock();finish("")}
  else if(parentPage&&!F.parent){lock();F.name="";
    screen(`<h1>For parents only</h1><p>This page can be opened only with a parent’s Google account.</p><button type="button">Go to practice</button><button type="button" class="alt">Use another account</button>`,d=>{const b=d.querySelectorAll("button");b[0].onclick=()=>{location.href="index.html"};b[1].onclick=()=>F.signOut()})}
})();
