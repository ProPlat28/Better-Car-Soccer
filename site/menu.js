// Car Soccer main menu (offline build): Play / Garage / Options over the live stadium.
// It drives the game's own controllers, exposed by small patches in assets/index-*.js:
//   window.__csPlay    play dialog   (start(freeplay, "standard"|"retro"), show(), hide(), variant)
//   window.__csGarage  garage dialog (the game's car picker: Octane, Fennec, Dominus)
//   window.__csMenuCam called every frame after the game camera update; while the menu is open it sets a showroom view.
(() => {
  const $ = (h) => { const t = document.createElement("template"); t.innerHTML = h.trim(); return t.content.firstChild; };
  const menu = $(`
  <div id="cs-menu" role="dialog" aria-label="Main menu">
    <button class="cs-player" type="button" data-profile title="Profile"><div class="cs-avatar is-empty" data-pavatar></div><div class="cs-name"><span data-pname>Guest</span><span class="cs-title" data-ptitle hidden></span></div></button>
    <div class="cs-screen is-active" data-screen="main">
      <button class="cs-btn" data-go="play"><span>Play</span></button>
      <button class="cs-btn" data-act="garage"><span>Garage</span></button>
      <button class="cs-btn" data-act="options"><span>Options</span></button>
    </div>
    <div class="cs-screen" data-screen="play">
      <button class="cs-btn" type="button" data-go="online"><span>Online</span></button>
      <button class="cs-btn" type="button" data-go="freeplay"><span>Free Play</span></button>
      <button class="cs-btn" type="button" data-workshop="1"><span>Workshop</span></button>
      <button class="cs-btn" type="button" data-go="privatehub"><span>Private Match</span></button>
      <button class="cs-btn" type="button" data-go="botmatch"><span>Play vs Bots</span></button>
      <button class="cs-btn cs-back" data-go="main"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="freeplay">
      <button class="cs-btn" type="button" data-free="standard"><span>Standard<small>The full 3D arena</small></span></button>
      <button class="cs-btn" type="button" data-free="retro"><span>Retro<small>Pixel graphics</small></span></button>
      <button class="cs-btn cs-back" data-go="play"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="botmatch">
      <section class="cs-opt"><h4>Options</h4>
        <button type="button" class="cs-tog" data-tog="ub" aria-pressed="false"><span>Unlimited Boost</span><i></i></button>
        <button type="button" class="cs-tog" data-tog="ut" aria-pressed="false"><span>Unlimited Time</span><i></i></button>
      </section>
      <section class="cs-opt"><h4>Game mode</h4>
        <div class="cs-chips"><button type="button" data-bmmode="standard">Standard</button><button type="button" data-bmmode="retro">Retro</button></div>
      </section>
      <section class="cs-opt"><h4>Opponent</h4>
        <div class="cs-chips">
          <button type="button" data-botpick="none">No bots</button><button type="button" data-botpick="gold">Gold</button><button type="button" data-botpick="platinum">Platinum</button><button type="button" data-botpick="diamond">Diamond</button><button type="button" data-botpick="grand-champion">Grand Champion</button>
        </div>
      </section>
      <button class="cs-btn cs-start" type="button" data-botstart="1"><span>Start match</span></button>
      <button class="cs-btn cs-back" data-go="play"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="privatehub">
      <button class="cs-btn" type="button" data-go="private"><span>Create<small>Set up your own private match</small></span></button>
      <button class="cs-btn" type="button" data-go="join"><span>Join<small>Enter a private match</small></span></button>
      <button class="cs-btn cs-back" data-go="play"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="join">
      <section class="cs-opt"><h4>Join a private match</h4>
        <label class="cs-pw"><span>Match password</span><input type="text" data-joinpw maxlength="32" placeholder="Enter password" autocomplete="off" spellcheck="false"></label>
        <p class="cs-hint" data-joinmsg></p>
      </section>
      <button class="cs-btn cs-start" type="button" data-joinbtn="1"><span>Join match</span></button>
      <section class="cs-opt"><h4>Public matches</h4><div class="cs-pubs" data-pubs><p class="cs-hint">Looking for matches…</p></div></section>
      <button class="cs-btn cs-back" data-go="privatehub"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="private">
      <section class="cs-opt"><h4>Match options</h4>
        <button type="button" class="cs-tog" data-ptog="ub" aria-pressed="false"><span>Unlimited Boost</span><i></i></button>
        <button type="button" class="cs-tog" data-ptog="ut" aria-pressed="false"><span>Unlimited Time</span><i></i></button>
      </section>
      <section class="cs-opt"><h4>Game mode</h4>
        <div class="cs-chips"><button type="button" data-pmmode="standard">Standard</button><button type="button" data-pmmode="retro">Retro</button></div>
      </section>
      <section class="cs-opt"><h4>Visibility</h4>
        <button type="button" class="cs-tog" data-ptog="unlisted" aria-pressed="false"><span>Unlisted match</span><i></i></button>
        <label class="cs-pw"><span>Password <em data-pwreq></em></span><input type="text" data-pw maxlength="32" placeholder="No password" autocomplete="off" spellcheck="false"></label>
        <p class="cs-hint" data-pwhint>Unlisted matches always need a password.</p>
      </section>
      <button class="cs-btn cs-start" type="button" data-pcreate="1"><span>Start match</span></button>
      <button class="cs-btn cs-back" data-go="privatehub"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="lobby">
      <p class="cs-hint cs-lobbyinfo" data-lobbyinfo></p>
      <div class="cs-lobbyteams">
        <div class="cs-lteam cs-lteam--blue"><h4>Blue</h4><ul data-lblue></ul><button type="button" data-jointeam="blue">Join Blue</button></div>
        <div class="cs-lteam cs-lteam--orange"><h4>Orange</h4><ul data-lorange></ul><button type="button" data-jointeam="orange">Join Orange</button></div>
      </div>
      <p class="cs-hint" data-lobbymsg></p>
      <button class="cs-btn cs-start" type="button" data-lobbystart="1"><span>Start match</span></button>
      <button class="cs-btn cs-back" type="button" data-lobbyleave="1"><span>Leave match</span></button>
    </div>
    <div class="cs-screen" data-screen="profile">
      <div class="cs-chips cs-pmodes"><button type="button" data-pmode="create">Create profile</button><button type="button" data-pmode="login">Sign in</button></div>
      <div data-pform>
        <p class="cs-hint" data-pintro></p>
        <label class="cs-pw"><span>Username</span><input type="text" data-puser maxlength="16" placeholder="Username" autocomplete="off" spellcheck="false"></label>
        <label class="cs-pw" style="margin-top:8px"><span>Password</span><input type="text" data-ppass maxlength="64" placeholder="Password" spellcheck="false"></label>
        <label class="cs-pw" style="margin-top:8px" data-prepwrap><span>Repeat password</span><input type="text" data-prep maxlength="64" placeholder="Repeat password" spellcheck="false"></label>
        <p class="cs-hint" data-pmsg></p>
        <button class="cs-btn cs-start" type="button" data-psubmit="1"><span>Create profile</span></button>
      </div>
      <div data-pme hidden>
        <div class="cs-pmehead"><div class="cs-avatar cs-avatar--big is-empty" data-pavatar></div><div><p class="cs-hint">Signed in as</p><p class="cs-pwho" data-pwho></p>
          <div class="cs-tcolor"><button type="button" class="cs-copy" data-pavchange>Change avatar</button><button type="button" class="cs-copy" data-pavremove>Remove</button></div>
          <p class="cs-hint" data-amsg></p><input type="file" accept="image/*" data-pfile hidden></div></div>
        <button type="button" class="cs-tog" data-devtog aria-pressed="true" hidden><span>Developer title</span><i></i></button>
        <label class="cs-pw"><span>Title <em>(shown next to your name)</em></span><input type="text" data-ttext maxlength="20" placeholder="No title" autocomplete="off" spellcheck="false"></label>
        <div class="cs-tcolor"><span>Colour</span><input type="color" data-tcolor value="#ffffff"><button type="button" class="cs-copy" data-tsave>Save title</button><button type="button" class="cs-copy" data-tclear>Remove</button></div>
        <p class="cs-hint" data-tmsg></p>
        <button class="cs-btn" type="button" data-psignout="1"><span>Sign out</span></button>
      </div>
      <button class="cs-btn cs-back" data-go="main"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="online">
      <button class="cs-btn" type="button" data-mm="1"><span>1v1<small>Duel</small></span></button>
      <button class="cs-btn" type="button" data-mm="2"><span>2v2<small>Doubles</small></span></button>
      <button class="cs-btn" type="button" data-mm="3"><span>3v3<small>Standard</small></span></button>
      <button class="cs-btn cs-back" data-go="play"><span>Back</span></button>
    </div>
    <div class="cs-screen" data-screen="matchmaking">
      <p class="cs-mmstate" data-mmstate>Matchmaking…</p>
      <p class="cs-hint" data-mminfo></p>
      <div class="cs-mmbar"><i></i></div>
      <button class="cs-btn cs-back" type="button" data-mmcancel="1"><span>Cancel</span></button>
    </div>
    <div class="cs-screen" data-screen="needprofile">
      <p class="cs-hint" style="font-size:15px">Online play needs a profile. Guests can't use any online service.</p>
      <button class="cs-btn cs-start" type="button" data-go="profile"><span>Create a profile</span></button>
      <button class="cs-btn cs-back" data-go="play"><span>Back</span></button>
    </div>
    <div class="cs-screen cs-workshop" data-screen="workshop">
      <header class="cs-whead"><h2>Workshop</h2><button class="cs-btn cs-back" type="button" data-go="play"><span>Back</span></button></header>
      <div class="cs-wtools">
        <label class="cs-wsearch"><svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M10.5 18a7.5 7.5 0 1 1 0-15 7.5 7.5 0 0 1 0 15zm6-1.5L21 21"/></svg><input type="search" placeholder="Search maps" autocomplete="off"></label>
        <div class="cs-wchips"><button type="button" data-wcat="All">All</button><button type="button" data-wcat="Rings">Rings</button><button type="button" data-wcat="Dribble">Dribble</button><button type="button" data-wcat="Free Roam">Free Roam</button><button type="button" data-wcat="Obstacle">Obstacle</button></div>
      </div>
      <div class="cs-wlist"></div>
    </div>
    <div class="cs-screen cs-garage" data-screen="garage">
      <section class="cs-gpanel" aria-label="Garage">
        <nav class="cs-gtabs" role="tablist">
          <button class="cs-gtab is-on" role="tab" data-gtab="body" title="Body"><svg viewBox="0 0 48 32" width="44" height="30" aria-hidden="true"><path fill="currentColor" d="M8 18l4-8c1-2 2-3 5-3h14c3 0 4 1 5 3l4 8h2c1 0 2 1 2 2v5c0 1-1 2-2 2h-3a5 5 0 0 1-10 0H17a5 5 0 0 1-10 0H4c-1 0-2-1-2-2v-5c0-1 1-2 2-2h4zm5 0h22l-3-7c0-1-1-1-2-1H18c-1 0-2 0-2 1l-3 7zM12 28a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5zm24 0a2.5 2.5 0 1 0 0-5 2.5 2.5 0 0 0 0 5z"/></svg></button>
          <button class="cs-gtab" role="tab" data-gtab="paint" title="Paint finish"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M16 2C9 10 6 15 6 20a10 10 0 0 0 20 0c0-5-3-10-10-18zm-5 18a5 5 0 0 0 5 5v2a7 7 0 0 1-7-7h2z"/></svg></button>
          <button class="cs-gtab" role="tab" data-gtab="engine" title="Engine audio"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M4 12h4V9h8v3h4l3 3h3v-2h3v9h-3v-2h-3l-3 3H10l-3-3H4z"/></svg></button>
          <button class="cs-gtab" role="tab" data-gtab="boost" title="Rocket boost"><svg viewBox="0 0 32 32" width="30" height="30" aria-hidden="true"><path fill="currentColor" d="M18 2L5 18h9l-2 12 15-17h-9l3-11z"/></svg></button>
        </nav>
        <header class="cs-ghead"><h2 class="cs-gtitle">Body</h2><p class="cs-gcount"></p></header>
        <div class="cs-ggrid" role="listbox"></div>
      </section>
      <aside class="cs-ginfo" aria-live="polite"><h3 class="cs-ginfo-name"></h3><p class="cs-ginfo-type"></p><p class="cs-ginfo-note"></p></aside>
      <button class="cs-btn cs-gback" data-go="main"><span>Back</span></button>
    </div>
    <div class="cs-status" role="status"></div>
  </div>`);
  const status = () => menu.querySelector(".cs-status");

  let hiddenBall = null;
  let open = false, t0 = performance.now(), returnWatch = null, savedFov = null;
  const MENU_FOV = 40;
  // The menu registers itself as an open dialog in the game (like its Settings or Garage), which switches off
  // keyboard, mouse and controller control of the car. The game's helper appears once the game has booted.
  function gate() { if (window.__csDialog) { try { window.__csDialog("cs-menu", open); } catch (e) { console.warn(e); } return true; } return false; }
  const gateWait = setInterval(() => { if (gate()) clearInterval(gateWait); }, 200);
  let overlayMode = false;   // menu opened over the running game (from the pause box): no showroom, no main screen
  function show(screen = "main", asOverlay = false) {
    overlayMode = asOverlay;
    if (!asOverlay) { viewTeam = paintTeam; paintLive(); }   // main menu and garage show the car in the same colours
    open = true; document.body.classList.add("cs-menu-open"); gate(); go(screen);
    const f = menu.querySelector(`[data-screen="${screen}"] .cs-btn:not([disabled])`); f && f.focus({ preventScroll: true });
  }
  function hide() { overlayMode = false; viewTeam = null; paintLive(); open = false; document.body.classList.remove("cs-menu-open"); gate(); if (hiddenBall) { hiddenBall.visible = true; hiddenBall = null; } }
  // ---- Workshop: our own map browser, driven by the game's custom-maps library (its overlay stays open but invisible).
  const gameOv = () => document.getElementById("match-overlay");
  let wsObs = null, wsQueued = false;
  const wsRes = () => document.querySelector('#match-overlay [data-match="map-results"]');
  function wsSync() {
    wsQueued = false;
    const list = menu.querySelector(".cs-wlist"), res = wsRes(); if (!list || !res) return;
    const had = list.contains(document.activeElement);
    list.innerHTML = "";
    for (const card of res.querySelectorAll(".map-card")) {
      const el = document.createElement("article"); el.className = "cs-wcard";
      const img = card.querySelector("img"); if (img) { const i = document.createElement("img"); i.src = img.getAttribute("src"); i.alt = img.alt || ""; i.loading = "lazy"; el.append(i); }
      const body = document.createElement("div"); body.className = "cs-wbody";
      const h = card.querySelector("h3"), cr = card.querySelector(".map-card__creator"), ds = card.querySelector(".map-card__description");
      if (h) { const e = document.createElement("h3"); e.textContent = h.textContent; body.append(e); }
      if (cr) { const e = document.createElement("p"); e.className = "cs-wby"; e.textContent = cr.textContent; body.append(e); }
      if (ds) { const e = document.createElement("p"); e.className = "cs-wdesc"; e.textContent = ds.textContent; body.append(e); }
      const acts = document.createElement("div"); acts.className = "cs-wacts";
      for (const n of card.querySelector(".map-card__body").children) {
        if (n === h || n === cr || n === ds) continue;
        if (n.tagName === "BUTTON") {
          const b = document.createElement("button"); b.type = "button"; b.className = "cs-wbtn" + (n.hasAttribute("data-play-map") ? " is-play" : ""); b.textContent = n.textContent.trim();
          if (n.hasAttribute("data-play-map")) b.insertAdjacentHTML("beforeend", ' <svg viewBox="0 0 24 24" width="18" height="18"><path fill="currentColor" d="M7 4l13 8-13 8z"/></svg>');
          b.addEventListener("click", () => { if (n.hasAttribute("data-play-map")) { const ov = gameOv(); ov && ov.removeAttribute("data-cs-workshop"); window.__csOnline && window.__csOnline.leave(true); session = "workshop"; hide(); n.click(); mapLoadingScreen(); return; } n.click(); });
          acts.append(b);
        } else if (n.tagName === "PROGRESS") { const e = document.createElement("progress"); e.max = n.max; e.value = n.value; acts.append(e); }
        else if (n.tagName === "P") { const e = document.createElement("p"); e.className = "cs-wnote"; e.textContent = n.textContent; acts.append(e); }
      }
      body.append(acts); el.append(body); list.append(el);
    }
    menu.querySelectorAll("[data-wcat]").forEach((c) => { const g = document.querySelector(`#match-overlay [data-map-category="${c.dataset.wcat}"]`); c.classList.toggle("is-on", !!g && g.getAttribute("aria-pressed") === "true"); });
    if (had) (list.querySelector(".cs-wbtn.is-play") || list.querySelector("button"))?.focus({ preventScroll: true });
  }
  // Full-screen "Loading..." while a map loads, so the free-play scene is not shown in between.
  function mapLoadingScreen(isBusy) {
    document.getElementById("cs-maploading")?.remove();
    const el = document.createElement("div"); el.id = "cs-maploading";
    el.style.cssText = "position:fixed;inset:0;z-index:2147483647;background:#12376f;color:#fff;display:flex;align-items:center;justify-content:center;font:600 28px system-ui,sans-serif;letter-spacing:.05em";
    el.textContent = "Loading..."; document.body.append(el);
    const p = window.__csPlay, t0 = performance.now(); let started = false;
    const t = setInterval(() => {
      const busy = !!(p && (isBusy ? isBusy() : p.loadingMap)); if (busy) started = true;
      if ((started && !busy) || (!started && performance.now() - t0 > 1500) || performance.now() - t0 > 180000) { clearInterval(t); el.remove(); }
    }, 100);
  }
  function workshopOpen() {
    const p = window.__csPlay, ov = gameOv(); if (!p || !ov) return false;
    ov.setAttribute("data-cs-workshop", "");
    try { p.show(); const t = ov.querySelector('[data-play-tab="maps"]'); t && t.click(); } catch (e) { console.error(e); ov.removeAttribute("data-cs-workshop"); return false; }
    const q = () => { if (!wsQueued) { wsQueued = true; requestAnimationFrame(wsSync); } };
    wsObs && wsObs.disconnect(); const res = wsRes();
    if (res) { wsObs = new MutationObserver(q); wsObs.observe(res, { childList: true, subtree: true }); }
    const gi = ov.querySelector('[data-match="map-search"]'), si = menu.querySelector(".cs-wsearch input"); if (gi && si) si.value = gi.value;
    setTimeout(wsSync, 60);
    return true;
  }
  function workshopClose() {
    wsObs && wsObs.disconnect(); wsObs = null;
    const ov = gameOv(); if (ov && ov.hasAttribute("data-cs-workshop")) { ov.removeAttribute("data-cs-workshop"); try { window.__csPlay.hide(); } catch (e) {} }
  }
  menu.querySelector(".cs-wsearch input").addEventListener("input", (e) => { const gi = document.querySelector('#match-overlay [data-match="map-search"]'); if (gi) { gi.value = e.target.value; gi.dispatchEvent(new Event("input", { bubbles: true })); } });
  menu.querySelectorAll("[data-wcat]").forEach((c) => c.addEventListener("click", () => document.querySelector(`#match-overlay [data-map-category="${c.dataset.wcat}"]`)?.click()));

  // ---- Play vs Bots popup
  const BM_KEY = "car-soccer.botmatch.v1";
  let bm = { ub: false, ut: false, bot: "platinum", mode: "standard" };
  try { Object.assign(bm, JSON.parse(localStorage.getItem(BM_KEY) || "{}")); } catch (e) {}
  const bmRender = () => {
    menu.querySelectorAll("[data-tog]").forEach((b) => b.setAttribute("aria-pressed", String(!!bm[b.dataset.tog])));
    menu.querySelectorAll("[data-botpick]").forEach((b) => b.classList.toggle("is-on", b.dataset.botpick === bm.bot));
    menu.querySelectorAll("[data-bmmode]").forEach((b) => b.classList.toggle("is-on", b.dataset.bmmode === bm.mode));
  };
  const bmSave = () => { try { localStorage.setItem(BM_KEY, JSON.stringify({ ub: bm.ub, ut: bm.ut, bot: bm.bot, mode: bm.mode })); } catch (e) {} };
  menu.querySelectorAll("[data-tog]").forEach((b) => b.addEventListener("click", () => { bm[b.dataset.tog] = !bm[b.dataset.tog]; bmSave(); bmRender(); }));
  menu.querySelectorAll("[data-bmmode]").forEach((b) => b.addEventListener("click", () => { bm.mode = b.dataset.bmmode; bmSave(); bmRender(); }));
  menu.querySelectorAll("[data-botpick]").forEach((b) => b.addEventListener("click", () => { bm.bot = b.dataset.botpick; bmSave(); bmRender(); }));
  function botMatchStart() {
    if (!gameReady()) return;
    window.__csOnline && window.__csOnline.leave(true); playTeam = null; session = "bots"; const p = window.__csPlay; window.__csUB = !!bm.ub; window.__csUT = !!bm.ut && bm.bot !== "none";
    hide();
    try {
      p.show();
      const mode = bm.mode === "retro" ? "retro" : "standard";
      if (bm.bot === "none") p.start(true, mode);
      else { document.querySelector(`#match-overlay [data-bot-id="${bm.bot}"]`)?.click(); p.variant = mode; p.start(false, mode); }
    } catch (err) { console.error(err); show("botmatch"); return; }
    mapLoadingScreen(() => p.starting || p.loadingMap);
    whenClosed("match-overlay", () => { if (!(p.view && (p.view.mode === "match" || p.view.mode === "freeplay" && p.startingFreeplay))) show("play"); });
  }
  menu.querySelector("[data-botstart]").addEventListener("click", botMatchStart);

  // ---- Private match: options popup, then team choice. (Offline build: no server, so the match is hosted locally.)
  const PM_KEY = "car-soccer.privatematch.v1";
  let pm = { ub: false, ut: false, unlisted: false, mode: "standard" }, playTeam = null;
  try { Object.assign(pm, JSON.parse(localStorage.getItem(PM_KEY) || "{}")); } catch (e) {}
  const EYE = '<svg viewBox="0 0 24 24" width="20" height="20" aria-hidden="true"><path fill="none" stroke="currentColor" stroke-width="2" d="M1.5 12S5.5 5 12 5s10.500 7 10.500 7-4 7-10.500 7S1.500 12 1.500 12z"/><circle cx="12" cy="12" r="3" fill="none" stroke="currentColor" stroke-width="2"/></svg>';
  const EYE_OFF = EYE.replace("</svg>", '<path stroke="currentColor" stroke-width="2" d="M3 3l18 18"/></svg>');
  function maskedField(input) {   // password field: hidden characters, with an eye button that appears once something is typed
    input.type = "password"; input.autocomplete = "new-password";
    const eye = document.createElement("button"); eye.type = "button"; eye.className = "cs-eye"; eye.hidden = true; eye.title = "Show password"; eye.setAttribute("aria-label", "Show password"); eye.innerHTML = EYE;
    input.insertAdjacentElement("afterend", eye);
    const sync = () => { eye.hidden = !input.value; if (!input.value && input.type === "text") { input.type = "password"; eye.innerHTML = EYE; } };
    input.addEventListener("input", sync);
    eye.addEventListener("mousedown", (e) => e.preventDefault());
    eye.addEventListener("click", () => { const show = input.type === "password"; input.type = show ? "text" : "password"; eye.innerHTML = show ? EYE_OFF : EYE; eye.title = show ? "Hide password" : "Show password"; eye.setAttribute("aria-label", eye.title); input.focus(); });
  }
  const pwEl = menu.querySelector("[data-pw]");
  maskedField(pwEl); maskedField(menu.querySelector("[data-joinpw]"));
  function pmRender() {
    menu.querySelectorAll("[data-ptog]").forEach((b) => b.setAttribute("aria-pressed", String(!!pm[b.dataset.ptog])));
    menu.querySelectorAll("[data-pmmode]").forEach((b) => b.classList.toggle("is-on", b.dataset.pmmode === pm.mode));
    menu.querySelector("[data-pwreq]").textContent = pm.unlisted ? "(required)" : "(optional)";
    pwEl.placeholder = pm.unlisted ? "Enter a password" : "No password";
    pwEl.classList.toggle("is-req", pm.unlisted && !pwEl.value.trim());
  }
  const pmSave = () => { try { localStorage.setItem(PM_KEY, JSON.stringify({ ub: pm.ub, ut: pm.ut, unlisted: pm.unlisted, mode: pm.mode })); } catch (e) {} };
  menu.querySelectorAll("[data-ptog]").forEach((b) => b.addEventListener("click", () => { pm[b.dataset.ptog] = !pm[b.dataset.ptog]; pmSave(); pmRender(); if (b.dataset.ptog === "unlisted" && pm.unlisted && !pwEl.value.trim()) pwEl.focus(); }));
  menu.querySelectorAll("[data-pmmode]").forEach((b) => b.addEventListener("click", () => { pm.mode = b.dataset.pmmode; pmSave(); pmRender(); }));
  pwEl.addEventListener("input", pmRender);
  menu.querySelector("[data-pcreate]").addEventListener("click", () => {
    if (pm.unlisted && !pwEl.value.trim()) { pwEl.classList.add("is-req"); menu.querySelector("[data-pwhint]").textContent = "Enter a password: unlisted matches need one."; pwEl.focus(); return; }
    if (window.__csOnline) window.__csOnline.create({ ub: !!pm.ub, ut: !!pm.ut, unlisted: !!pm.unlisted, mode: pm.mode === "retro" ? "retro" : "standard", pw: pwEl.value.trim() });
  });
  // Used by the online lobby when the host starts: every player launches the session with the match options and their team.
  function startPrivate(team, o) {
    if (!gameReady()) return false;
    const p = window.__csPlay; window.__csUB = !!o.ub; window.__csUT = !!o.ut; playTeam = team; session = o.auto ? "online" : "private"; hide();
    try { p.show(); p.start(true, o.mode === "retro" ? "retro" : "standard"); } catch (err) { console.error(err); playTeam = null; show("lobby"); return false; }
    mapLoadingScreen(() => p.starting || p.loadingMap);
    if (!o.auto) { const t0 = performance.now(), iv = setInterval(() => { if (performance.now() - t0 > 90000) clearInterval(iv); else if (!(p.starting || p.loadingMap) && performance.now() - t0 > 800) { clearInterval(iv); setTimeout(openTeamBox, 300); } }, 250); }
    whenClosed("match-overlay", () => { if (!(p.view && p.startingFreeplay)) { playTeam = null; window.__csOnline && window.__csOnline.leave(); show("play"); } });
    return true;
  }
  menu.querySelector("[data-joinbtn]").addEventListener("click", () => {
    if (window.__csOnline) window.__csOnline.join("", menu.querySelector("[data-joinpw]").value.trim());
  });
  function backToMain() {   // "back" out of the top level of a popup
    if (overlayMode) { hide(); if (session) openPause(); return; }
    go("main");
  }
  function go(screen) {
    if (screen !== "workshop") workshopClose();
    if (screen === "workshop" && !workshopOpen()) screen = "play";
    menu.querySelectorAll(".cs-screen").forEach((s) => s.classList.toggle("is-active", s.dataset.screen === screen));
    menu.dataset.screen = screen; if (screen === "botmatch") bmRender(); if (screen === "private") pmRender();
    screen === "garage" ? garageOpen() : garageClose();
  }

  // ---------------------------------------------------------------- Garage (Rocket League style)
  // Items and equip logic come from the game's own garage (window.__csGarage): car cards are its [data-car-choice]
  // buttons, boosts its [data-boost-choice] buttons; thumbnails copy its live 3D turntable canvases.
  // Per-car engine sound (real Rocket League recordings): Octane and Dominus get their own banks.
  const carNow = () => { try { return window.__csGarage?.display?.carVisual || JSON.parse(localStorage.getItem("car-soccer.display-settings.v1") || "{}").carVisual; } catch (e) { return null; } };
  const ENGINES = [
    { id: "default", name: "Default", kind: "Engine sound", note: "Matches your car" },
    { id: "octane", name: "Octane", kind: "Engine sound", key: "octane" },
    { id: "dominus", name: "Dominus", kind: "Engine sound", key: "flat-car" },
    { id: "fennec", name: "Fennec", kind: "Engine sound", key: "game-car" },
  ];
  const ENG_KEY = "car-soccer.engine.v1";
  let engSel = "default"; try { engSel = localStorage.getItem(ENG_KEY) || "default"; } catch (e) {}
  if (!ENGINES.some((x) => x.id === engSel)) engSel = "default";
  const engKey = () => (engSel === "default" ? carNow() : ENGINES.find((x) => x.id === engSel).key);   // which car's engine to play
  const engDir = (key) => ({ octane: "/assets/audio/engine-octane", "flat-car": "/assets/audio/engine-dominus" })[key] || "/assets/audio/engine";
  window.__csEngineDir = () => engDir(engKey());
  // Real RL engines are dark and heavy on the low end (measured from gameplay recordings); the game's stock chain
  // (150 Hz high-pass, -4 dB at 250 Hz, +2 dB shelf at 5 kHz) is for its own synthetic engine, so retune it per car.
  // Per-car tone (hp Hz, low peak Hz/dB, high shelf Hz/dB), fitted to real RL gameplay recordings.
  const TONES = { octane: [25, 70, 8, 5000, 0], "flat-car": [25, 100, 10, 600, -5] };
  function tone() {
    const T = TONES[engKey()];
    for (const e of window.__csEngines || []) {
      const f = e.filters; if (!f || f.length < 3 || e.spatial) continue;
      const key = T ? engKey() : "stock"; if (e.__tone === key) continue; e.__tone = key;
      f[0].frequency.value = T ? T[0] : 150;
      f[1].frequency.value = T ? T[1] : 250; f[1].Q.value = T ? .6 : 1; f[1].gain.value = T ? T[2] : -4;
      f[2].frequency.value = T ? T[3] : 5000; f[2].gain.value = T ? T[4] : 2;
    }
  }
  setInterval(tone, 500);
  // Engine preview: play a short rev of the hovered engine through its own worklet node (the real engine is silent in the menu).
  let engPrev = null, engPrevSeq = 0;
  function engPreviewStop() {
    engPrevSeq++;
    const p = engPrev; engPrev = null; if (!p) return;
    clearInterval(p.timer);
    try { const t = p.ctx.currentTime; p.gain.gain.cancelScheduledValues(t); p.gain.gain.setValueAtTime(p.gain.gain.value, t); p.gain.gain.linearRampToValueAtTime(0, t + 0.12); } catch (e) {}
    setTimeout(() => { try { p.node.port.postMessage({ type: "dispose" }); p.node.disconnect(); p.gain.disconnect(); } catch (e) {} }, 200);
  }
  async function engPreview(id) {
    engPreviewStop(); const seq = engPrevSeq;
    const x = ENGINES.find((q) => q.id === id); if (!x || !window.__csEngineBank) return;
    const key = id === "default" ? carNow() : x.key;
    const dir = engDir(key);
    try {
      const eng = (window.__csEngines || []).find((q) => !q.spatial && q.context), ctx = eng ? eng.context : (window.__csPrevCtx ||= new AudioContext());
      await ctx.resume();
      const bank = await window.__csEngineBank(ctx, dir); if (seq !== engPrevSeq) return;
      const node = new AudioWorkletNode(ctx, "car-engine", { numberOfInputs: 0, numberOfOutputs: 1, outputChannelCount: [1] });
      node.port.postMessage({ type: "bank", ...bank });
      const T = TONES[key], f = [ctx.createBiquadFilter(), ctx.createBiquadFilter(), ctx.createBiquadFilter()];
      f[0].type = "highpass"; f[0].frequency.value = T ? T[0] : 150; f[0].Q.value = 1;
      f[1].type = "peaking"; f[1].frequency.value = T ? T[1] : 250; f[1].Q.value = T ? .6 : 1; f[1].gain.value = T ? T[2] : -4;
      f[2].type = "highshelf"; f[2].frequency.value = T ? T[3] : 5000; f[2].gain.value = T ? T[4] : 2;
      const gain = ctx.createGain(); gain.gain.value = 0;
      node.connect(f[0]).connect(f[1]).connect(f[2]).connect(gain).connect(ctx.destination);
      gain.gain.linearRampToValueAtTime(0.2536, ctx.currentTime + 0.1);
      const t0 = performance.now();
      const timer = setInterval(() => {   // rev up and down while hovered
        const ph = ((performance.now() - t0) / 2200) % 1, rpm = 0.15 + 0.7 * Math.sin(Math.PI * Math.min(1, ph * 1.4));
        node.port.postMessage({ type: "state", rpm, load: 0.85, enabled: true });
      }, 16);
      engPrev = { node, gain, ctx, timer };
      if (seq !== engPrevSeq) engPreviewStop();
    } catch (e) { console.warn("engine preview", e); }
  }
  async function engineSwap() {
    for (const e of window.__csEngines || []) if (!e.spatial && e.node && e.context) {
      try { const b = await window.__csEngineBank(e.context, window.__csEngineDir()); e.node.port.postMessage({ type: "bank", ...b }); tone(); } catch (x) { console.warn("engine swap", x); }
    }
  }
  let gTab = "body", gLoop = 0;
  const BOLT = '<svg viewBox="0 0 32 32" width="46" height="46" aria-hidden="true"><path fill="currentColor" d="M18 2L5 18h9l-2 12 15-17h-9l3-11z"/></svg>';
  const g = () => window.__csGarage;
  function gItems(tab) {
    const G = g(); if (!G) return [];
    if (tab === "body") return [...G.overlay.querySelectorAll("[data-car-choice]")].filter((b) => b.dataset.carChoice !== "realistic").map((b) => ({
      id: b.dataset.carChoice, name: b.querySelector(".car-card__name").textContent.trim(), kind: "Body",
      equipped: G.shownVisual === b.dataset.carChoice }));
    if (tab === "engine") return ENGINES.map((x) => ({ id: x.id, name: x.name, kind: x.kind, equipped: engSel === x.id }));
    return [...G.overlay.querySelectorAll("[data-boost-choice]")].map((b) => ({
      id: b.dataset.boostChoice, name: b.querySelector(".garage-boost__name").textContent.trim(), kind: "Rocket Boost",
      color: (b.getAttribute("style") || "").match(/--boost-color:\s*([^;]+)/)?.[1] || "#ff962e", equipped: G.boost.item === b.dataset.boostChoice }));
  }
  function gInfo(item) {
    menu.querySelector(".cs-ginfo-name").textContent = item ? item.name : "";
    menu.querySelector(".cs-ginfo-type").textContent = item ? item.kind : "";
    menu.querySelector(".cs-ginfo-note").textContent = item ? (item.equipped ? "Equipped." : "Select to equip.") : "";
  }
  // Hover preview: show the hovered car / boost on the showroom car without equipping it; leaving reverts.
  let pvTimer = 0, pvBusy = false, pvWant = null;
  function gPreview(id) {
    pvWant = id; clearTimeout(pvTimer);
    pvTimer = setTimeout(async () => {
      if (pvBusy) { pvTimer = setTimeout(() => gPreview(pvWant), 120); return; }
      const G = g(); if (!G || G.committing) return;
      pvBusy = true;
      try {
        const want = pvWant || G.shownVisual;
        if (want !== pvShown && (pvWant || pvShown !== G.shownVisual)) { pvShown = want; await G.changeLive(want); paintLive(); }
      } catch (e) { console.warn("preview", e); }
      pvBusy = false;
    }, pvWant ? 150 : 250);
  }
  let pvShown = null;
  // ---- Paint finish: primary + accent per team (blue = your car, orange = opponents). Applied by recolouring the game's cached
  // paint materials live (registered by the patched bA() in the bundle), and through window.__csPaintMap for cars built later.
  const PAINT_KEY = "car-soccer.paint.v2", PAINT_DEF = { blue: { p: 0x0c88fc, a: 0xd9dee6 }, orange: { p: 0xff7d24, a: 0xd9dee6 } };
  let paint = {}; try { paint = JSON.parse(localStorage.getItem(PAINT_KEY) || "{}") || {}; } catch (e) {}
  let paintPrev = null;   // temporary hover colour: { team, slot, color }
  const lighten = (c, k) => { const r = (c >> 16) & 255, g = (c >> 8) & 255, b = c & 255; return (Math.round(r + (255 - r) * k) << 16) | (Math.round(g + (255 - g) * k) << 8) | Math.round(b + (255 - b) * k); };
  const teamOf = (pal) => pal.primary === 0x0c88fc ? "blue" : pal.primary === 0xff7d24 ? "orange" : null;
  const pcol = (team, slot) => {   // effective colour (hover preview wins), or undefined when untouched
    if (paintPrev && paintPrev.team === team && paintPrev.slot === slot) return paintPrev.color;
    return paint[team] && paint[team][slot];
  };
  window.__csPaintMap = (pal, r) => {
    if (r === undefined) { const a = pcol("blue", "a"); return a == null ? pal : { ...pal, accent: a }; }   // wheels: your car's accent
    let team = teamOf(pal); if (!team) return pal;
    if (viewTeam) team = viewTeam; else if (playTeam) team = playTeam;   // the chosen team colours every car shown in the garage
    const c = pcol(team, "p"), a = pcol(team, "a");
    return c == null && a == null ? pal : { ...pal, ...(c != null && { primary: c, realisticPrimary: c, pearl: lighten(c, 0.35) }), ...(a != null && { pearl: a }) };
  };
  let viewTeam = null;   // while the Paint tab is open the showroom car (a "blue" car) is shown in the selected team's colours
  window.__csTeamColor = (e, def) => { const c = pcol(e === 0 ? "blue" : "orange", "p"); return c == null ? def : c; };   // Realistic / Jet Coupe use the team colour directly
  function paintLive() {   // recolour the materials already on screen
    for (const e of window.__csPaintReg || []) {
      if (e.wheel) { const t = viewTeam || "blue", a = pcol(t, "a"); for (const m of e.metal) m.color.set(a != null ? a : m === e.metal[0] ? 0x394963 : 0x252a31); continue; }
      const team = teamOf(e.orig); if (!team) continue;
      const src = viewTeam || playTeam || team, same = src === team;
      const p = pcol(src, "p"), ac = pcol(src, "a");
      const c = p ?? (same ? e.orig.primary : PAINT_DEF[src].p), rc = p ?? (same ? e.orig.realisticPrimary ?? e.orig.primary : PAINT_DEF[src].p);
      e.body[0].color.set(c); e.body[1].color.set(rc);
      e.pearl.set(ac ?? (p != null ? lighten(c, 0.35) : same ? e.orig.pearl ?? e.orig.primary : lighten(PAINT_DEF[src].p, 0.35)));
    }
  }
  const hex = (c) => "#" + c.toString(16).padStart(6, "0");
  const hsl = (h, sat, l) => { const a = sat * Math.min(l, 1 - l), f = (n) => { const k = (n + h / 30) % 12; return l - a * Math.max(-1, Math.min(k - 3, 9 - k, 1)); }; return (Math.round(f(0) * 255) << 16) | (Math.round(f(8) * 255) << 8) | Math.round(f(4) * 255); };
  const PALETTE = []; for (let r = 0; r < 8; r++) for (let c = 0; c < 12; c++) PALETTE.push(c === 11 ? hsl(0, 0, 0.95 - r * 0.12) : hsl(c * 32 + 4, 0.9, 0.7 - r * 0.075));
  let paintTeam = "blue", paintSlot = "p";
  const savePaint = () => { try { localStorage.setItem(PAINT_KEY, JSON.stringify(paint)); } catch (e) {} };
  function paintRender(grid) {
    const hadFocus = grid.contains(document.activeElement);
    grid.classList.add("cs-gpaint"); viewTeam = paintTeam; paintLive();
    const cur = pcol(paintTeam, paintSlot) ?? PAINT_DEF[paintTeam][paintSlot];
    const on = (t, s) => (paintTeam === t && paintSlot === s ? " is-on" : "");
    grid.innerHTML = `<div class="cs-gteams"><button type="button" data-team="blue" class="${paintTeam === "blue" ? "is-on" : ""}">Blue team</button><button type="button" data-team="orange" class="${paintTeam === "orange" ? "is-on" : ""}">Orange team</button></div>
      <div class="cs-gslots"><button type="button" data-slot="p" class="${paintSlot === "p" ? "is-on" : ""}"><i style="background:${hex(pcol(paintTeam, "p") ?? PAINT_DEF[paintTeam].p)}"></i>Primary</button><button type="button" data-slot="a" class="${paintSlot === "a" ? "is-on" : ""}"><i style="background:${hex(pcol(paintTeam, "a") ?? PAINT_DEF[paintTeam].a)}"></i>Accent</button></div>
      <div class="cs-gswatches"></div><button type="button" class="cs-gresetpaint">Reset team to default</button>`;
    const box = grid.querySelector(".cs-gswatches");
    const dist = (x, y) => ((x >> 16) - (y >> 16)) ** 2 + (((x >> 8) & 255) - ((y >> 8) & 255)) ** 2 + ((x & 255) - (y & 255)) ** 2;
    const nearest = PALETTE.reduce((m, c) => (dist(c, cur) < dist(m, cur) ? c : m), PALETTE[0]);   // current colour, or the closest swatch
    for (const c of PALETTE) {
      const b = document.createElement("button"); b.type = "button"; b.className = "cs-gsw" + (c === nearest ? " is-on" : ""); b.style.background = hex(c); b.dataset.c = c;
      const enterSw = () => { paintPrev = { team: paintTeam, slot: paintSlot, color: c }; gInfo({ name: hex(c).toUpperCase(), kind: (paintTeam === "blue" ? "Blue" : "Orange") + (paintSlot === "p" ? " primary" : " accent"), equipped: false }); paintLive(); }; b.addEventListener("mouseenter", enterSw); b.addEventListener("focus", enterSw);
      const leaveSw = () => { paintPrev = null; paintLive(); }; b.addEventListener("mouseleave", leaveSw); b.addEventListener("blur", leaveSw);
      b.addEventListener("click", () => { (paint[paintTeam] || (paint[paintTeam] = {}))[paintSlot] = c; paintPrev = null; savePaint(); paintLive(); paintRender(grid); });
      box.append(b);
    }
    grid.querySelectorAll("[data-team]").forEach((t) => t.addEventListener("click", () => { paintTeam = t.dataset.team; paintRender(grid); }));
    grid.querySelectorAll("[data-slot]").forEach((t) => t.addEventListener("click", () => { paintSlot = t.dataset.slot; paintRender(grid); }));
    grid.querySelector(".cs-gresetpaint").addEventListener("click", () => { delete paint[paintTeam]; savePaint(); paintLive(); paintRender(grid); });
    if (hadFocus) (grid.querySelector(".cs-gsw.is-on") || grid.querySelector("button"))?.focus({ preventScroll: true });
  }
  function gRender() {
    const grid = menu.querySelector(".cs-ggrid"), hadGridFocus = grid.contains(document.activeElement); grid.classList.remove("cs-gpaint");
    menu.querySelectorAll(".cs-gtab").forEach((t) => t.classList.toggle("is-on", t.dataset.gtab === gTab));
    menu.querySelector(".cs-gtitle").textContent = gTab === "body" ? "Body" : gTab === "paint" ? "Paint Finish" : gTab === "engine" ? "Engine Audio" : "Rocket Boost";
    if (gTab === "paint") { menu.querySelector(".cs-gcount").textContent = ""; paintRender(grid); gInfo(null); return; }
    const items = gItems(gTab);
    menu.querySelector(".cs-gcount").textContent = items.length + " collected";
    grid.innerHTML = "";
    for (const it of items) {
      const c = document.createElement("button");
      c.type = "button"; c.className = "cs-gcard" + (it.equipped ? " is-equipped" : ""); c.dataset.gid = it.id; c.setAttribute("role", "option");
      c.setAttribute("aria-selected", String(it.equipped));
      c.innerHTML = gTab === "engine" ? '<span class="cs-gswatch" style="--c:#6aa8ff"><svg viewBox="0 0 32 32" width="48" height="48" aria-hidden="true"><path fill="currentColor" d="M4 12h4V9h8v3h4l3 3h3v-2h3v9h-3v-2h-3l-3 3H10l-3-3H4z"/></svg></span>' : gTab === "body"
        ? '<canvas class="cs-gthumb" width="240" height="160"></canvas>'
        : `<span class="cs-gswatch" style="--c:${it.color}"><img class="cs-gboost" src="/assets/boost-thumbs/${it.id}.png" alt="" onerror="this.replaceWith(document.createRange().createContextualFragment('${BOLT.replace(/"/g, "&quot;")}'))"></span>`;
      c.insertAdjacentHTML("beforeend", `<span class="cs-gcheck" aria-hidden="true">✓</span><span class="cs-glabel"></span>`);
      c.querySelector(".cs-glabel").textContent = it.name;
      const enter = () => { gInfo(it); if (gTab === "body") gPreview(it.id); if (gTab === "engine") engPreview(it.id); };
      const leave = () => { gPreview(null); engPreviewStop(); };
      c.addEventListener("mouseenter", enter); c.addEventListener("focus", enter);   // focus = controller / keyboard selection
      c.addEventListener("mouseleave", leave); c.addEventListener("blur", leave);
      grid.append(c);
    }
    gInfo(items.find((i) => i.equipped) || items[0]);
    if (hadGridFocus) (grid.querySelector(".cs-gcard.is-equipped") || grid.querySelector(".cs-gcard"))?.focus({ preventScroll: true });
  }
  function gThumbs() {   // copy each car's live turntable from the game's preview stage into our cards
    const G = g();
    if (G && gTab === "body") for (const card of menu.querySelectorAll(".cs-gcard")) {
      const src = G.overlay.querySelector(`[data-car-stage="${card.dataset.gid}"] canvas`), dst = card.querySelector("canvas");
      if (!src || !dst || !src.width) continue;
      const ctx = dst.getContext("2d"), s = Math.max(dst.width / src.width, dst.height / src.height);
      ctx.clearRect(0, 0, dst.width, dst.height);
      ctx.drawImage(src, (dst.width - src.width * s) / 2, (dst.height - src.height * s) / 2, src.width * s, src.height * s);
    }
    gLoop = requestAnimationFrame(gThumbs);
  }
  function garageOpen() {
    const G = g(); if (!G) return;
    pvShown = G.shownVisual; viewTeam = paintTeam; paintLive();
    gRender();
    try { G.preload().catch(() => {}); G.stage.start(); } catch (e) { console.warn(e); }
    cancelAnimationFrame(gLoop); gLoop = requestAnimationFrame(gThumbs);
    const f = menu.querySelector(".cs-gcard.is-equipped") || menu.querySelector(".cs-gcard"); f && f.focus({ preventScroll: true });
  }
  function garageClose() {
    if (!gLoop) return;
    cancelAnimationFrame(gLoop); gLoop = 0; gPreview(null); engPreviewStop(); paintPrev = null; paintLive();
    try { const G = g(); G && !G.openState && G.stage.stop(); } catch (e) {}
  }
  async function gEquip(id) {
    const G = g(); if (!G) return;
    if (gTab === "engine") { engSel = id; try { localStorage.setItem(ENG_KEY, id); } catch (e) {} gRender(); engineSwap(); return; }
    if (gTab === "boost") { G.overlay.querySelector(`[data-boost-choice="${id}"]`)?.click(); gRender(); return; }
    pvWant = null; clearTimeout(pvTimer);
    if (G.shownVisual === id) { pvShown = id; return; }
    try { sessionStorage.setItem("cs-reopen", "garage"); } catch (e) {}   // the game may reload the page to swap cars
    menu.querySelector(".cs-ginfo-note").textContent = "Changing car…";
    try { await G.commit(id); } catch (e) { console.error(e); }
    try { sessionStorage.removeItem("cs-reopen"); } catch (e) {}   // reached only when the car changed without a reload
    pvShown = id; paintLive(); engineSwap();
    gRender();
  }

  // Re-open the menu when a game dialog we opened from it is closed (unless a match was started from it).
  function whenClosed(overlayId, onClose) {
    returnWatch && returnWatch.disconnect();
    const el = document.getElementById(overlayId); if (!el) return;
    returnWatch = new MutationObserver(() => { if (el.hidden) { returnWatch.disconnect(); returnWatch = null; onClose(); } });
    returnWatch.observe(el, { attributes: true, attributeFilter: ["hidden"] });
  }
  // The game is ready once it removes its #loading screen.
  const gameReady = () => !document.getElementById("loading") && !!window.__csPlay;
  // No loading UI: a click made before the game is ready is remembered and carried out the moment it is.
  let pending = null;
  const readyWatch = setInterval(() => {
    if (document.querySelector('#loading[data-state="error"]')) { clearInterval(readyWatch); pending = null; return; }
    if (!gameReady()) return;
    clearInterval(readyWatch);
    if (pending && open) { const b = pending; pending = null; b.click(); }
  }, 100);

  menu.addEventListener("click", (e) => {
    const b = e.target.closest("button"); if (!b || b.disabled) return;
    status().textContent = "";
    if (b.dataset.gtab) { gTab = b.dataset.gtab; gRender(); return; }
    if (b.dataset.gid) { gEquip(b.dataset.gid); return; }
    if (["online", "privatehub"].includes(b.dataset.go) && !(window.__csProfile && window.__csProfile.get())) { go("needprofile"); return; }   // guests have no online access
    if (b.dataset.go === "main" && overlayMode) { backToMain(); return; }
    if (b.dataset.go) { go(b.dataset.go); const f = menu.querySelector(`[data-screen="${b.dataset.go}"] .cs-btn:not([disabled])`); f && f.focus(); return; }
    if (b.dataset.act && !gameReady()) { pending = b; return; }
    if (b.dataset.act === "garage") { go("garage"); return; }
    if (b.dataset.act === "options") {
      const btn = document.getElementById("settings-button"); if (!btn) return;
      btn.click(); return;   // the game's settings sheet opens on top of the menu (raised above it in CSS); the menu stays as it is
    }
    if (b.dataset.free) { window.__csOnline && window.__csOnline.leave(true); window.__csUB = false; window.__csUT = false; playTeam = null; paintLive(); session = "free";
      if (!gameReady()) { pending = b; return; }
      const p = window.__csPlay; hide();
      try { p.start(true, b.dataset.free === "retro" ? "retro" : "standard"); }
      catch (err) { console.error(err); show("play"); status().textContent = "Could not start: " + err.message; }
      return;
    }
    if (b.dataset.mm) { window.__csOnline && window.__csOnline.matchmake(+b.dataset.mm); return; }
    if (b.dataset.workshop) { if (!gameReady()) { pending = b; return; } go("workshop"); return; }
  });

  // ---- Keyboard / controller navigation: move focus to the nearest focusable control in a direction.
  const navList = () => [...menu.querySelectorAll(".cs-screen.is-active button:not([disabled])")].filter((b) => b.getClientRects().length);
  function navMove(dir) {
    const list = navList(); if (!list.length) return;
    const cur = list.includes(document.activeElement) ? document.activeElement : null;
    if (!cur) { (list.find((b) => b.classList.contains("is-equipped")) || list[0]).focus({ preventScroll: true }); return; }
    const r = cur.getBoundingClientRect(), cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    let best = null, bestScore = Infinity;
    for (const b of list) {
      if (b === cur) continue;
      const q = b.getBoundingClientRect(), dx = q.left + q.width / 2 - cx, dy = q.top + q.height / 2 - cy;
      const main = dir === "right" ? dx : dir === "left" ? -dx : dir === "down" ? dy : -dy, side = dir === "left" || dir === "right" ? Math.abs(dy) : Math.abs(dx);
      if (main <= 1 || side > main * 3 + 40) continue;
      const score = main + side * 2.5;
      if (score < bestScore) { bestScore = score; best = b; }
    }
    if (best) { best.focus({ preventScroll: false }); best.scrollIntoView({ block: "nearest" }); }
  }
  // ---- In-game pause box (Escape / controller Start): Resume, Change mode / match, Settings, Exit to main menu.
  let session = null;   // what the menu started: "free" | "workshop" | "bots" | "private" | "online"
  let pauseOpen = false;
  const pauseEl = $(`<div id="cs-pause" hidden><div class="cs-pbox"><h2>Paused</h2>
    <button type="button" data-pa="resume">Resume</button>
    <button type="button" data-pa="change">Change mode / match</button>
    <button type="button" data-pa="team" hidden>Change team</button>
    <button type="button" data-pa="settings">Settings</button>
    <button type="button" data-pa="exit">Exit to main menu</button></div></div>`);
  document.body.append(pauseEl);
  // Scoreboard: shown while the "Scoreboard" key (Settings > Controls, keyboard and controller) is held: every player in the match by team, with avatar, title and name.
  const scoreEl = $(`<div id="cs-score" hidden><div class="cs-sbox">
    <div class="cs-steam cs-steam--blue"><h3>Blue</h3><ul data-sblue></ul></div>
    <div class="cs-steam cs-steam--orange"><h3>Orange</h3><ul data-sorange></ul></div></div></div>`);
  document.body.append(scoreEl);
  let scoreOn = false, scoreTimer = 0;
  const canScore = () => !open && !!session && gameReady() && !pauseOpen && !teamOpen && !confirmOpen && !document.getElementById("cs-maploading");
  function fillScore() {
    const o = window.__csOnline, d = o && o.scoreboardData && o.scoreboardData(); if (!d) return false;
    for (const team of ["blue", "orange"]) {
      const ul = scoreEl.querySelector(`[data-s${team}]`); ul.textContent = "";
      for (const r of d[team]) {
        const li = document.createElement("li"); if (r.self) li.className = "is-me";
        const av = document.createElement("span"); av.className = "cs-sav" + (r.avatar ? "" : " is-empty"); if (r.avatar) av.style.backgroundImage = `url("${r.avatar}")`;
        const tx = document.createElement("span"); tx.className = "cs-stext";
        const nm = document.createElement("b"); nm.textContent = r.name + (r.host ? " ★" : ""); tx.append(nm);
        if (r.title) { const t = document.createElement("small"); t.textContent = r.title; t.style.color = r.color; if (r.dev) t.className = "is-dev"; tx.append(t); }
        li.append(av, tx); ul.append(li);
      }
      if (!d[team].length) { const li = document.createElement("li"); li.className = "is-empty"; li.textContent = "No players"; ul.append(li); }
    }
    return true;
  }
  function showScore() { if (!canScore() || !fillScore()) return false; scoreEl.hidden = false; scoreOn = true; clearInterval(scoreTimer); scoreTimer = setInterval(() => { if (scoreEl.hidden || !canScore()) hideScore(); else fillScore(); }, 500); return true; }
  function hideScore() { scoreEl.hidden = true; scoreOn = false; clearInterval(scoreTimer); }
  window.addEventListener("blur", hideScore);
  let teamOpen = false;
  const teamEl = $(`<div id="cs-teambox" hidden><div class="cs-pbox"><h2>Choose your team</h2>
    <button type="button" data-tb="blue">Blue</button><button type="button" data-tb="orange">Orange</button></div></div>`);
  document.body.append(teamEl);
  const noPause = () => session === "private" || session === "online";   // online matches keep running while the pause box is open
  function openTeamBox() {
    if (teamOpen || session !== "private" || open) return;
    teamOpen = true; teamEl.hidden = false;
    const cur = window.__csOnline && window.__csOnline.getTeam();
    teamEl.querySelectorAll("button").forEach((b) => b.classList.toggle("is-on", b.dataset.tb === cur));
    (teamEl.querySelector(`[data-tb="${cur}"]`) || teamEl.querySelector("button")).focus({ preventScroll: true });
  }
  function closeTeamBox() { teamOpen = false; teamEl.hidden = true; }
  teamEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-tb]"); if (!b) return;
    changeTeam(b.dataset.tb); closeTeamBox();
  });
  const teamButtons = () => [...teamEl.querySelectorAll("button")];
  // Changing team respawns you at the kickoff spots, as if you had been demolished (the game's own reset).
  function changeTeam(t) {
    const o = window.__csOnline, was = o && o.getTeam(); if (o) o.setTeam(t); playTeam = t; paintLive();
    if (was && was !== t && !(o && o.netActive && o.netActive())) { try { window.__csReset && window.__csReset(); } catch (e) { console.warn("respawn", e); } }
  }
  // Exit confirmation
  let confirmOpen = false;
  const confirmEl = $(`<div id="cs-confirm" hidden><div class="cs-pbox"><h2>Exit to main menu?</h2>
    <p style="margin:0 0 6px;font:400 15px Archivo,sans-serif;opacity:.8">You will leave the current match.</p>
    <button type="button" data-cf="no">Stay</button><button type="button" data-cf="yes">Exit to main menu</button></div></div>`);
  document.body.append(confirmEl);
  const confirmButtons = () => [...confirmEl.querySelectorAll("button")];
  function openConfirm() { confirmOpen = true; confirmEl.hidden = false; confirmEl.querySelector('[data-cf="no"]').focus({ preventScroll: true }); }
  function closeConfirm() { confirmOpen = false; confirmEl.hidden = true; if (pauseOpen) pauseEl.querySelector('[data-pa="exit"]').focus({ preventScroll: true }); }
  confirmEl.addEventListener("click", (e) => { const b = e.target.closest("[data-cf]"); if (!b) return; if (b.dataset.cf === "yes") location.reload(); else closeConfirm(); });
  const pauseButtons = () => [...pauseEl.querySelectorAll("button:not([disabled])")].filter((b) => !b.hidden);   // skip hidden ones (e.g. Change team outside private matches), or focus gets stuck
  const canPause = () => !open && !!session && gameReady() && !pauseOpen && !teamOpen && !document.getElementById("cs-maploading") && !document.querySelector('[id$="-overlay"]:not([hidden])');
  function openPause() {
    hideScore(); pauseOpen = true; pauseEl.hidden = false;
    pauseEl.querySelector('[data-pa="change"]').disabled = session === "online";   // not available in matchmade online matches
    const tb = pauseEl.querySelector('[data-pa="team"]'); tb.hidden = session !== "private";
    if (session === "private") { const t = window.__csOnline && window.__csOnline.getTeam(); tb.textContent = "Change team" + (t ? " (" + (t === "blue" ? "Blue" : "Orange") + ")" : ""); }
    if (!noPause()) { try { window.__csDialog && window.__csDialog("cs-pause", true); } catch (e) {} }   // online matches keep running
    pauseEl.querySelector('[data-pa="resume"]').focus({ preventScroll: true });
  }
  function closePause() {
    if (!pauseOpen) return; pauseOpen = false; pauseEl.hidden = true;
    if (!noPause()) { try { window.__csDialog && window.__csDialog("cs-pause", false); } catch (e) {} }
  }
  pauseEl.addEventListener("click", (e) => {
    const b = e.target.closest("[data-pa]"); if (!b || b.disabled) return;
    const a = b.dataset.pa;
    if (a === "resume") closePause();
    else if (a === "team") { const o = window.__csOnline; const t = o && o.getTeam() === "blue" ? "orange" : "blue"; if (o) { changeTeam(t); b.textContent = "Change team (" + (t === "blue" ? "Blue" : "Orange") + ")"; } }
    else if (a === "change") {
      closePause(); returnWatch && returnWatch.disconnect(); returnWatch = null;   // drop stale "return to menu" watchers from the session start
      show("play", true);   // the Play popup over the running game (Online, Free Play, Workshop, Private Match, Play vs Bots)
    }
    else if (a === "settings") { closePause(); document.getElementById("settings-button")?.click(); whenClosed("settings-overlay", () => { if (session && !open) openPause(); }); }
    else if (a === "exit") openConfirm();   // asks first; confirming reloads into the main menu in the standard mode
  });
  window.addEventListener("keydown", (e) => {
    if (!confirmOpen) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); closeConfirm(); }
    else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) { const bs = confirmButtons(), i = bs.indexOf(document.activeElement); bs[(Math.max(i, 0) + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true });
  window.addEventListener("keydown", (e) => {
    if (!teamOpen) return;
    if (e.key === "Escape") { e.preventDefault(); e.stopImmediatePropagation(); closeTeamBox(); }
    else if (["ArrowLeft", "ArrowRight", "ArrowUp", "ArrowDown"].includes(e.key)) { const bs = teamButtons(), i = bs.indexOf(document.activeElement); bs[(Math.max(i, 0) + (e.key === "ArrowRight" || e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); e.preventDefault(); e.stopImmediatePropagation(); }
  }, { capture: true });
  window.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.repeat) return;
    if (confirmOpen) return;
    if (pauseOpen) { e.preventDefault(); e.stopImmediatePropagation(); closePause(); }
    else if (canPause()) { e.preventDefault(); e.stopImmediatePropagation(); openPause(); }
  }, { capture: true });
  pauseEl.addEventListener("keydown", (e) => {
    if (e.key === "ArrowDown" || e.key === "ArrowUp") { const bs = pauseButtons(), i = bs.indexOf(document.activeElement); bs[(Math.max(i, 0) + (e.key === "ArrowDown" ? 1 : -1) + bs.length) % bs.length].focus(); e.preventDefault(); }
  });
  let padPrev = [], padNext = 0, padDir = "";
  // Controller test screen (F8): shows what the browser reports from your controller and any error in the menu's controller code.
  let padErr = "", padFrames = 0, padInfo = null, padBase = null, padSeenBtn = new Set(), padPeak = [];
  const padTestEl = $(`<pre id="cs-padtest" hidden></pre>`);
  document.body.append(padTestEl);
  window.addEventListener("keydown", (e) => { if (e.key === "F8" && !e.repeat) { padTestEl.hidden = !padTestEl.hidden; padSeenBtn.clear(); padPeak = []; e.preventDefault(); } }, { capture: true });
  function padTestDraw() {
    if (padTestEl.hidden) return;
    const raw = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter(Boolean);
    const lines = [`menu code alive: frame ${padFrames}`, `menuOpen=${open} pauseOpen=${pauseOpen} session=${session} settingsUp=${settingsUp()}`, `gamepads seen: ${raw.length}`];
    for (const g of raw) lines.push(`#${g.index} "${g.id}" mapping="${g.mapping}" connected=${g.connected}`, `  buttons pressed: [${g.buttons.map((b, i) => (b.pressed ? i : null)).filter((x) => x !== null).join(",")}]`, `  axes: ${g.axes.map((v) => v.toFixed(2)).join(" ")}`);
    if (padInfo) lines.push(`camera yaw=${camYaw.toFixed(2)} pitch=${camPitch.toFixed(2)}  right stick used: x=${(padInfo.rx || 0).toFixed(2)} y=${(padInfo.ry || 0).toFixed(2)} (standard=${padInfo.std})`);
    const ae = document.activeElement; lines.push(`focused: ${ae ? (ae.dataset && (ae.dataset.pa || ae.dataset.go || ae.dataset.act) || ae.tagName) : "none"}   last branch: ${padInfo ? padInfo.branch : "-"}`);
    lines.push(`buttons ever pressed since F8: [${[...padSeenBtn].sort((a, b) => a - b).join(",")}]`, `axis peaks since F8: ${padPeak.map((v, i) => `a${i}=${(v || 0).toFixed(2)}`).join(" ")}`);
    if (padErr) lines.push("ERROR: " + padErr);
    padTestEl.textContent = lines.join("\n");
  }
  function padTick(now) {
    requestAnimationFrame(padTick);
    padFrames++;
    try { padStep(now); } catch (e) { padErr = String((e && e.stack) || e).slice(0, 400); }
    padTestDraw();
  }
  // Right stick, read per controller. Axes are not merged across pads: a standard pad has the right stick on axes 2/3, while other
  // layouts (e.g. Steam's virtual pad next to the real one) put triggers there, which rest at -1 and would swamp the stick.
  // The pad whose stick is pushed furthest wins.
  const padRaw = new Map(), padRawLogged = new Set(), padLogged = new Set(), padAxisLogged = new Set(); let padStickLogged = false;
  const padRest = new Map();   // pad index -> resting axis values, and how long each axis has sat at -1
  function rightStick(pads) {
    let best = [0, 0];
    for (const g of pads) {
      let x = 0, y = 0;
      if (g.mapping === "standard" && Math.hypot(g.axes[2] || 0, g.axes[3] || 0) > 0.2) { x = g.axes[2]; y = g.axes[3]; }
      else {   // not on axes 2/3: some "standard" pads (e.g. Xbox Wireless over Bluetooth, 8 axes) still report the raw layout, stick on axes 3/4
        let r = padRest.get(g.index); if (!r || r.id !== g.id) padRest.set(g.index, (r = { id: g.id, base: g.axes.slice(), low: [] }));
        const moved = [];
        for (let i = 2; i < Math.min(g.axes.length, 9); i++) {   // axis 9 is the d-pad hat on some pads
          const v = g.axes[i] || 0;
          r.low[i] = v < -0.97 ? (r.low[i] || 0) + 1 : 0;
          if (r.low[i] > 90) r.base[i] = -1;   // sat at -1 for ~1.5 s: a trigger at rest (some drivers report 0 until it is first pressed)
          if (Math.abs((r.base[i] || 0) + 1) < 0.05) continue;   // trigger axis
          if (Math.abs(v - (r.base[i] || 0)) > 0.3 && !padAxisLogged.has(i)) { padAxisLogged.add(i); console.info(`[menu pad] axis ${i} moved: rest ${(r.base[i] || 0).toFixed(2)} now ${v.toFixed(2)}`); }
          const d = v - (r.base[i] || 0); if (Math.abs(d) > 0.2) moved.push([i, d]);
        }
        if (moved.length >= 2) { x = moved[0][1]; y = moved[1][1]; } else if (moved.length === 1) { if (moved[0][0] % 2 === 0) x = moved[0][1]; else y = moved[0][1]; }
      }
      { const r0 = padRaw.get(g.index) || (padRaw.set(g.index, g.axes.slice()), g.axes.slice());
        g.axes.forEach((v, i) => { if (Math.abs(v - r0[i]) > 0.3 && !padRawLogged.has(i)) { padRawLogged.add(i); console.info(`[menu pad v3] raw axis ${i}: first ${r0[i].toFixed(2)} now ${v.toFixed(2)}  all=[${g.axes.map((q) => q.toFixed(2)).join(" ")}]`); } }); }
      if (!padLogged.has(g.id)) { padLogged.add(g.id); console.info(`[menu pad v3] "${g.id}" mapping="${g.mapping}" axes=${g.axes.length} buttons=${g.buttons.length}`); }
      if (Math.hypot(x, y) > 0.3 && !padStickLogged) { padStickLogged = true; console.info(`[menu pad] right stick read x=${x.toFixed(2)} y=${y.toFixed(2)} from "${g.id}" axes=[${g.axes.map((v) => v.toFixed(2)).join(" ")}]`); }
      if (Math.hypot(x, y) > Math.hypot(best[0], best[1])) best = [x, y];
    }
    return best;
  }
  function padStep(now) {
    window.__csInputBlock = !!(open || pauseOpen || teamOpen || confirmOpen);
    const held = !!window.__csScoreHeld;   // the game reports whether the (customisable) Scoreboard binding is held
    if (held && !scoreOn) showScore(); else if (!held && scoreOn) hideScore(); else if (held && scoreOn && !canScore()) hideScore();   // the game ignores the controller while our boxes are up
    const pads = [...(navigator.getGamepads ? navigator.getGamepads() : [])].filter((g) => g && g.connected); if (!pads.length) { padPrev = []; padBase = null; return; }
    const pad = { buttons: [], axes: [] };   // merge every connected pad (e.g. a controller plus Steam's virtual one), so whichever you use works
    for (const g of pads) {
      g.buttons.forEach((b, i) => { pad.buttons[i] = { pressed: !!(pad.buttons[i] && pad.buttons[i].pressed) || b.pressed }; });
      g.axes.forEach((v, i) => { if (Math.abs(v) > Math.abs(pad.axes[i] || 0)) pad.axes[i] = v; });
    }
    const std = pads.some((g) => g.mapping === "standard");
    if (!padBase) padBase = pad.axes.slice();   // resting values (some pads rest at -1 on their trigger axes)
    pad.axes.forEach((v, i) => { const d = Math.abs((v || 0) - (padBase[i] || 0)); if (d > (padPeak[i] || 0)) padPeak[i] = d; });
    pad.buttons.forEach((b, i) => { if (b.pressed && i !== 6 && i !== 7) padSeenBtn.add(i); });
    // Some controllers report the d-pad as a hat axis (axes[9]) instead of buttons 12-15: fold it into those buttons.
    const hat = pad.axes[9];
    if (typeof hat === "number" && hat < 1.2) {
      const at = (...vs) => vs.some((v) => Math.abs(hat - v) < 0.07);
      const set = (i, on) => { if (on) pad.buttons[i] = { pressed: true }; };
      set(12, at(-1, -0.714, 1)); set(15, at(-0.714, -0.429, -0.143)); set(13, at(-0.143, 0.143, 0.429)); set(14, at(0.429, 0.714, 1));
    }
    const down = (i) => !!(pad.buttons[i] && pad.buttons[i].pressed), edge = (i) => down(i) && !padPrev[i];
    if (confirmOpen) {
      const bs = confirmButtons(), i = bs.indexOf(document.activeElement);
      if (edge(12) || edge(13) || edge(14) || edge(15)) { const n = bs[(Math.max(i, 0) + (edge(13) || edge(15) ? 1 : -1) + bs.length) % bs.length]; n && n.focus(); }
      if (edge(0)) (bs[i] || bs[0]).click();
      if (edge(1)) closeConfirm();
      padPrev = pad.buttons.map((b) => b.pressed); return;
    }
    if (teamOpen && !open) {
      const bs = teamButtons(), i = bs.indexOf(document.activeElement);
      if (edge(12) || edge(13) || edge(14) || edge(15)) { const n = bs[(Math.max(i, 0) + (edge(13) || edge(15) ? 1 : -1) + bs.length) % bs.length]; n && n.focus(); }
      if (edge(0)) (bs[i] || bs[0]).click();
      if (edge(1) || edge(9)) closeTeamBox();
      padPrev = pad.buttons.map((b) => b.pressed); return;
    }
    if (open && settingsUp()) { padInfo = { branch: "settings sheet up" }; padPrev = pad.buttons.map((b) => b.pressed); return; }   // the game's settings sheet reads the controller itself
    if (pauseOpen || !open) {   // in game
      padInfo = { branch: pauseOpen ? "pause box" : "in game (no menu)" };   // in game: Start opens the pause box; inside it d-pad moves, A selects, B / Start resume
      if (pauseOpen) {
        const bs = pauseButtons(), i = bs.indexOf(document.activeElement);
        const sy = pad.axes[1] || 0, sd = sy > 0.6 ? 1 : sy < -0.6 ? -1 : 0, stickMove = sd !== 0 && sd !== (padTick.sd || 0);   // left stick also moves
        padTick.sd = sd;
        if (stickMove) { const n = bs[(Math.max(i, 0) + sd + bs.length) % bs.length]; n && n.focus(); }
        if (edge(12) || edge(13)) { const n = bs[(Math.max(i, 0) + (edge(13) ? 1 : -1) + bs.length) % bs.length]; n && n.focus(); }
        if (edge(0)) (bs[i] || bs[0]).click();
        if (edge(1) || edge(9)) closePause();
      } else {
        if (edge(9) && canPause()) openPause();
      }
      padPrev = pad.buttons.map((b) => b.pressed); return;
    }
    let dir = down(12) ? "up" : down(13) ? "down" : down(14) ? "left" : down(15) ? "right" : "";
    if (!dir) { const x = pad.axes[0] || 0, y = pad.axes[1] || 0; if (Math.max(Math.abs(x), Math.abs(y)) > 0.55) dir = Math.abs(x) > Math.abs(y) ? (x > 0 ? "right" : "left") : (y > 0 ? "down" : "up"); }
    if (dir) { if (dir !== padDir) { padDir = dir; padNext = now + 380; navMove(dir); } else if (now >= padNext) { padNext = now + 140; navMove(dir); } } else padDir = "";
    if (edge(0)) { const a = document.activeElement; if (a && menu.contains(a)) a.click(); else navMove("down"); }
    if (edge(1) && menu.dataset.screen !== "main") backToMain();
    if ((edge(4) || edge(5)) && menu.dataset.screen === "garage") {
      const tabs = [...menu.querySelectorAll(".cs-gtab")], i = tabs.findIndex((t) => t.classList.contains("is-on"));
      const n = tabs[(i + (edge(5) ? 1 : -1) + tabs.length) % tabs.length]; n && n.click();
    }
    const [sx, sy] = rightStick(pads), rx = Math.abs(sx) > 0.15 ? sx : 0, ry = Math.abs(sy) > 0.15 ? sy : 0;
    padInfo = { rx, ry, std, branch: "menu" };
    if (Math.abs(rx) > 0.15) camYaw += rx * 0.04;
    if (Math.abs(ry) > 0.15) camPitch = Math.max(-0.25, Math.min(0.9, camPitch + ry * 0.02));
    padPrev = pad.buttons.map((b) => b.pressed);
  }
  requestAnimationFrame(padTick);

  // While the menu is open, keyboard and pointer input must not drive the car behind it.
  const settingsUp = () => { const o = document.getElementById("settings-overlay"); return !!o && !o.hidden; };
  const swallow = (e) => { if ((open || pauseOpen || teamOpen || confirmOpen) && !(e.target && e.target.closest && e.target.closest("#settings-overlay")) && !menu.contains(e.target) && !(pauseEl && pauseEl.contains(e.target)) && !(teamEl && teamEl.contains(e.target)) && !(confirmEl && confirmEl.contains(e.target))) { e.stopImmediatePropagation(); if (e.type !== "keyup") e.preventDefault(); } };
  for (const t of ["keydown", "mousedown", "pointerdown", "contextmenu", "wheel"])   // releases (keyup / mouseup / pointerup) must always reach the game, or a key held when the menu opens stays stuck
     window.addEventListener(t, swallow, { capture: true, passive: false });
  window.addEventListener("keydown", (e) => {
    if (!open) return;
    if (e.target && e.target.tagName === "INPUT") {   // typing in a text field (password, map search): keep every key for the field
      e.stopImmediatePropagation();
      if (e.key === "Escape") { e.preventDefault(); e.target.blur(); }
      return;
    }
    if (settingsUp()) return;   // the settings sheet handles its own keys
    if (e.key === "Escape" || e.key === "Backspace") { e.preventDefault(); e.stopImmediatePropagation(); backToMain(); }
    if (["ArrowDown", "ArrowUp", "ArrowLeft", "ArrowRight"].includes(e.key)) {
      navMove({ ArrowDown: "down", ArrowUp: "up", ArrowLeft: "left", ArrowRight: "right" }[e.key]); e.preventDefault(); e.stopImmediatePropagation();
    }
  }, { capture: true });

  // Showroom camera: front three-quarter view of the car, slowly swaying, like a car-game main menu.
  // Showroom: while the menu is open the car is drawn at one fixed spot (centre of the field, resting on its wheels,
  // always facing the same way) whatever the free-play physics underneath is doing, and the ball is hidden.
  // Drag with the left mouse button on the menu background to orbit the showroom camera.
  let camYaw = 0, camPitch = 0, drag = null;
  menu.addEventListener("pointerdown", (e) => {
    if (e.button !== 0 || !(e.target === menu || (e.target.dataset && e.target.dataset.screen === "garage"))) return;   // drag only on the bare background, never on panels, inputs or buttons
    drag = { x: e.clientX, y: e.clientY, yaw: camYaw, pitch: camPitch }; menu.setPointerCapture(e.pointerId); e.preventDefault();
  });
  menu.addEventListener("pointermove", (e) => {
    if (!drag) return;
    camYaw = drag.yaw + (e.clientX - drag.x) * 0.006;
    camPitch = Math.max(-0.25, Math.min(0.9, drag.pitch + (e.clientY - drag.y) * 0.004));
  });
  const endDrag = () => { drag = null; };
  menu.addEventListener("pointerup", endDrag); menu.addEventListener("pointercancel", endDrag);

  const SHOW_POS = [0, 17, 0], SHOW_YAW = -Math.PI / 2;   // three.js space: y up; the car's nose points down the field
  window.__csMenuCam = (cam, car, ball) => {
    if (!cam) return;
    if (!open || !car || overlayMode) {   // menu closed (or shown over the game): give the game its own field of view and the ball back once
      if (savedFov !== null) { cam.fov = savedFov; cam.updateProjectionMatrix(); savedFov = null; }
      if (hiddenBall) { hiddenBall.visible = true; hiddenBall = null; }
      return;
    }
    car.position.set(SHOW_POS[0], SHOW_POS[1], SHOW_POS[2]);
    car.rotation.set(0, SHOW_YAW, 0);
    car.updateMatrixWorld(true);
    if (ball && ball.visible) { ball.visible = false; hiddenBall = ball; }
    if (savedFov === null) savedFov = cam.fov;
    cam.fov = MENU_FOV; cam.updateProjectionMatrix();
    const e = car.matrixWorld.elements;                 // car axes: x forward, y up, z right (three.js space)
    const nrm = (v) => { const l = Math.hypot(v[0], v[1], v[2]) || 1; return v.map((x) => x / l); };
    const F = nrm([e[0], e[1], e[2]]), U = nrm([e[4], e[5], e[6]]), R = nrm([e[8], e[9], e[10]]), c = [e[12], e[13], e[14]];
    // Rocket League main-menu framing: front three-quarter from the car's left, camera just above roof height,
    // close enough that the car fills about half the screen, sitting centre-right of the frame.
    const a = -0.78 + camYaw + (drag ? 0 : Math.sin((performance.now() - t0) / 9000) * 0.03);
    const dist = 205, height = 30 + camPitch * 160;
    const off = [0, 1, 2].map((k) => F[k] * Math.cos(a) * dist + R[k] * Math.sin(a) * dist + U[k] * height);
    const p = [c[0] + off[0], c[1] + off[1], c[2] + off[2]];
    cam.position.set(p[0], p[1], p[2]);
    cam.up.set(0, 1, 0);
    const look = [c[0] + U[0] * 14, c[1] + U[1] * 14, c[2] + U[2] * 14];
    const d = nrm([look[0] - p[0], look[1] - p[1], look[2] - p[2]]);
    const camRight = nrm([-d[2], 0, d[0]]);            // d x worldUp
    const shift = dist * (menu.dataset.screen === "garage" ? 0.27 : 0.17);   // aim left of the car: car sits right of centre
    cam.lookAt(look[0] - camRight[0] * shift, look[1] + 6, look[2] - camRight[2] * shift);
    cam.updateMatrixWorld(true);
  };

  // The game's own "Menu / Cursor" key (Escape) and controller Start would open its settings or cursor mode on top of our pause box:
  // swallow them (our pause box is opened by our own Escape / Start handling). Let the game close its own dialogs if one is open.
  window.__csSettingsToggle = () => !document.querySelector('[id$="-overlay"]:not([hidden])');
  window.__csMenuApi = { go, startPrivate, maskedField, menu };
  const mount = () => {
    document.body.append(menu); show("main");
    let reopen = null; try { reopen = sessionStorage.getItem("cs-reopen"); sessionStorage.removeItem("cs-reopen"); } catch (e) {}
    if (reopen === "garage") { const w = setInterval(() => { if (gameReady()) { clearInterval(w); if (open) go("garage"); } }, 100); }
  };
  document.readyState === "loading" ? document.addEventListener("DOMContentLoaded", mount) : mount();
})();
