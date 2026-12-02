/* BiasharaStart KE - sign in (email / Gmail) and sync saved plans with Supabase. Works offline: without sign-in plans stay on this device. */
(function(){
  var URL_ = "https://dvyboakfwecqnjqjczur.supabase.co";
  var KEY_ = "sb_publishable__bL-cHZPo4AejqQXtf0HTg_x5TjXPDe";
  var PLANS_KEY = "biasharastart_plans_v1";
  var sb = null, user = null;
  if(window.supabase && window.supabase.createClient){
    try{ sb = window.supabase.createClient(URL_, KEY_); }catch(e){}
  }
  var $ = function(id){ return document.getElementById(id); };
  function say(m){ if(typeof toast==="function") toast(m); else alert(m); }
  function localPlans(){ try{ return JSON.parse(localStorage.getItem(PLANS_KEY)||"[]"); }catch(e){ return []; } }
  function row(p, del){ return { user_id:user.id, plan_id:p.id, data:p, deleted:!!del, updated_at:new Date().toISOString() }; }

  async function pushDiff(prev, next){
    if(!sb || !user) return;
    var prevMap = {}; prev.forEach(function(p){ prevMap[p.id]=p; });
    var nextIds = {}; next.forEach(function(p){ nextIds[p.id]=1; });
    var rows = [];
    next.forEach(function(p){ if(!prevMap[p.id] || prevMap[p.id].savedAt!==p.savedAt || prevMap[p.id].name!==p.name) rows.push(row(p,false)); });
    prev.forEach(function(p){ if(!nextIds[p.id]) rows.push(row(p,true)); });
    if(!rows.length) return;
    var r = await sb.from("bs_plans").upsert(rows, {onConflict:"user_id,plan_id"});
    if(r.error) say("Cloud sync failed: "+r.error.message);
  }

  async function pull(){
    if(!sb || !user) return;
    var r = await sb.from("bs_plans").select("plan_id,data,deleted").eq("user_id", user.id);
    if(r.error){ say("Cloud sync failed: "+r.error.message); return; }
    var local = localPlans(), map = {}, toPush = [];
    local.forEach(function(p){ map[p.id]=p; });
    var remoteIds = {};
    (r.data||[]).forEach(function(x){
      remoteIds[x.plan_id]=1;
      if(x.deleted){ delete map[x.plan_id]; return; }
      var l = map[x.plan_id];
      if(!l || (x.data.savedAt||"") > (l.savedAt||"")) map[x.plan_id] = x.data;
    });
    Object.keys(map).forEach(function(id){ if(!remoteIds[id]) toPush.push(row(map[id],false)); });
    var merged = Object.keys(map).map(function(k){ return map[k]; }).sort(function(a,b){ return (a.savedAt||"")<(b.savedAt||"")?-1:1; });
    var changed = JSON.stringify(merged)!==JSON.stringify(local);
    if(changed){ localStorage.setItem(PLANS_KEY, JSON.stringify(merged)); if(typeof renderPlans==="function") renderPlans(); }
    if(toPush.length) await sb.from("bs_plans").upsert(toPush, {onConflict:"user_id,plan_id"});
    if(changed || toPush.length) say("Plans synced");
  }

  /* ---------- account button + modal ---------- */
  function label(){ var b=$("btnAccount"); if(b) b.textContent = user ? "👤 "+(user.email||"Account") : "👤 Sign in"; }
  function build(){
    if($("acctModal")) return;
    var d = document.createElement("div"); d.id="acctModal"; d.className="acct-modal"; d.style.display="none";
    d.innerHTML = '<div class="acct-box"><button type="button" class="acct-x" id="acctClose" aria-label="Close">×</button>'+
      '<h3 id="acctTitle">Sign in</h3><p class="acct-sub" id="acctSub">Sign in to save your plans online and open them on any device.</p>'+
      '<div id="acctForm"><label>Gmail / Email<input type="email" id="acctEmail" autocomplete="email" placeholder="you@gmail.com"></label>'+
      '<label>Password<input type="password" id="acctPass" autocomplete="current-password"></label>'+
      '<div class="acct-row"><button type="button" class="btn sm" id="acctIn">Sign in</button><button type="button" class="btn ghost sm" id="acctUp">Create account</button></div>'+
      '<div class="acct-or"><span>or</span></div><button type="button" class="acct-google" id="acctGoogle">Continue with Google</button>'+
      '<p class="acct-link"><a href="#" id="acctForgot">Forgot password?</a></p></div>'+
      '<div id="acctOut" style="display:none"><p id="acctWho"></p><button type="button" class="btn sm" id="acctSync">Sync now</button> <button type="button" class="btn ghost sm" id="acctOutBtn">Sign out</button></div></div>';
    document.body.appendChild(d);
    $("acctClose").onclick = function(){ d.style.display="none"; };
    d.addEventListener("click", function(e){ if(e.target===d) d.style.display="none"; });
    $("acctIn").onclick = async function(){
      var r = await sb.auth.signInWithPassword({email:$("acctEmail").value.trim(), password:$("acctPass").value});
      if(r.error) say(r.error.message); else d.style.display="none";
    };
    $("acctUp").onclick = async function(){
      var pw=$("acctPass").value; if(pw.length<6){ say("Password needs 6+ characters"); return; }
      var r = await sb.auth.signUp({email:$("acctEmail").value.trim(), password:pw});
      if(r.error) say(r.error.message);
      else if(!r.data.session) say("Check your email to confirm your account, then sign in");
      else d.style.display="none";
    };
    $("acctGoogle").onclick = async function(){
      var r = await sb.auth.signInWithOAuth({provider:"google", options:{redirectTo: location.origin+location.pathname}});
      if(r.error) say(r.error.message);
    };
    $("acctForgot").onclick = async function(e){
      e.preventDefault(); var em=$("acctEmail").value.trim(); if(!em){ say("Type your email first"); return; }
      var r = await sb.auth.resetPasswordForEmail(em, {redirectTo: location.origin+location.pathname});
      say(r.error ? r.error.message : "Reset link sent. Check your inbox");
    };
    $("acctSync").onclick = function(){ pull(); };
    $("acctOutBtn").onclick = async function(){ await sb.auth.signOut(); d.style.display="none"; };
  }
  function open(){
    if(!sb){ say("Cloud sign-in needs an internet connection"); return; }
    build();
    $("acctForm").style.display = user ? "none":"block";
    $("acctOut").style.display = user ? "block":"none";
    $("acctTitle").textContent = user ? "Your account" : "Sign in";
    $("acctSub").style.display = user ? "none":"";
    if(user) $("acctWho").textContent = "Signed in as "+user.email+". Your saved plans sync automatically.";
    $("acctModal").style.display="flex";
  }
  document.addEventListener("click", function(e){ if(e.target.closest && e.target.closest("#btnAccount")) open(); });

  if(sb){
    sb.auth.getSession().then(function(r){ user = r.data.session ? r.data.session.user : null; label(); if(user) pull(); });
    sb.auth.onAuthStateChange(function(ev, session){
      var was = user; user = session ? session.user : null; label();
      if(user && (!was || was.id!==user.id)) pull();
    });
  }
  window.BSCloud = { pushDiff: pushDiff, pull: pull };
  label();
})();
