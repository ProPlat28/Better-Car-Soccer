// Car Soccer online lobby: the same networking as Breach Point.
// Players find each other through public Nostr relays (Trystero), then talk directly over WebRTC. Match codes and the
// optional password are the room name / the room encryption key, so a wrong password simply never connects.
// Listed matches also advertise themselves in a shared public room so others can pick them from a list.
(() => {
  const APP = "car-soccer-offline-7Kq2Vx9mRt", RELAYS = ["wss://nos.lol", "wss://relay.primal.net", "wss://relay.damus.io", "wss://nostr.mom"];
  const LIB = "https://cdn.jsdelivr.net/npm/@trystero-p2p/nostr@0.26.0/+esm", MAX_PLAYERS = 6;
  const api = () => window.__csMenuApi, $ = (q) => api().menu.querySelector(q);
  let mod = null;
  const lib = () => (mod ||= import(LIB));
  const rnd = (n) => Math.floor(Math.random() * n);
  const CODE_CHARS = "abcdefghjkmnpqrstuvwxyz23456789";
  const myName = () => { try { const pr = window.__csProfile && window.__csProfile.get(); if (pr) return pr.name; } catch (e) {} try { let n = localStorage.getItem("car-soccer.name"); if (!n) { n = "Player-" + (100 + rnd(900)); localStorage.setItem("car-soccer.name", n); } return n; } catch (e) { return "Player-" + (100 + rnd(900)); } };

  const CARS = ["octane", "game-car", "flat-car", "jet-coupe"];
  const carName = () => { try { const c = window.__csGarage && window.__csGarage.display && window.__csGarage.display.carVisual; return CARS.includes(c) ? c : "game-car"; } catch (e) { return "game-car"; } };
  const toF32 = (d) => { const u = d instanceof ArrayBuffer ? new Uint8Array(d) : new Uint8Array(d.buffer, d.byteOffset, d.byteLength); return new Float32Array(u.slice().buffer); };
  let net = null;            // the room we are in
  let busy = false;
  const setJoinMsg = (t, bad) => { const m = $("[data-joinmsg]"); if (m) { m.textContent = t || ""; m.style.color = bad ? "#ff9a7a" : ""; } };
  const setLobbyMsg = (t) => { const m = $("[data-lobbymsg]"); if (m) m.textContent = t || ""; };

  function cfgText(c) { return [c.mode === "retro" ? "Retro" : "Standard", c.unlisted ? "Unlisted" : "Listed", c.hasPw ? "password protected" : "no password", c.ub ? "unlimited boost" : "", c.ut ? "unlimited time" : ""].filter(Boolean).join(" · "); }

  const signedIn = () => !!(window.__csProfile && window.__csProfile.get());
  async function enter(code, pw, host, cfg, teamOverride, live) {
    if (busy || net) return;   // live = private match: the match starts as soon as you are in
    if (!signedIn()) return host ? lobbyError("Sign in to play online.") : setJoinMsg("Sign in to play online.", true);
    busy = true;
    let m;
    try { m = await lib(); } catch (e) { busy = false; console.warn("networking library", e); return host ? lobbyError("Online is unavailable: could not load the networking library. Check your connection.") : setJoinMsg("Online is unavailable: could not load the networking library. Check your connection.", true); }
    // The match is found by its password (hashed) when it has one, otherwise by its random code (reachable from the public list).
    let key = "m-" + code;
    if (pw) { try { const h = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("car-soccer:" + pw)); key = "p-" + [...new Uint8Array(h)].slice(0, 10).map((x) => x.toString(16).padStart(2, "0")).join(""); } catch (e) { key = "p-" + btoa(unescape(encodeURIComponent(pw))).slice(0, 24); } }
    const room = m.joinRoom({ appId: APP, relayConfig: { urls: RELAYS, warnOnRelayFailure: false }, ...(pw ? { password: pw } : {}) }, key);
    const act = room.makeAction("s"), actR = room.makeAction("r"), actI = room.makeAction("i"), actG = room.makeAction("g"), actV = room.makeAction("v");
    const me = { id: m.selfId, name: myName(), team: "blue", host: !!host, car: carName() };
    const n = net = { room, act, actR, actI, actG, actV, avatars: new Map(), order: [m.selfId], cfgChain: Promise.resolve(), code, pw, me, cfg: cfg || null, peers: new Map(), host: !!host, timers: [], sawHost: !!host, started: false, ads: null, left: false };
    const send = (d, target) => { try { act.send(d, target ? { target } : undefined); } catch (e) {} };
    const prof = window.__csProfile && window.__csProfile.get();
    me.title = prof ? prof.title : ""; me.color = prof ? prof.color : "#ffffff"; me.dev = !!(prof && prof.dev);
    let myProof = null; if (me.dev) { try { myProof = await window.__csProfile.proof(m.selfId); } catch (e) {} }
    const hello = (target) => send({ t: "hello", name: me.name, team: me.team, host: me.host, cfg: n.host ? n.cfg : undefined, title: me.title, color: me.color, proof: myProof, car: me.car }, target);
    n.hello = hello;
    act.onMessage = (d, { peerId }) => {
      if (n.left || !d || typeof d !== "object") return;
      if (d.t === "hello") {
        const first = !n.peers.has(peerId);
        const P = window.__csProfile, old = n.peers.get(peerId);
        if (P && P.bad(d.title)) d.title = "";   // refuse insulting / hateful titles and names from other players
        if (P && (P.bad(d.name) || P.reserved(d.name))) d.name = "Player";
        let title = P ? P.clean(d.title) : "", color = /^#[0-9a-f]{6}$/i.test(d.color || "") ? d.color : "#ffffff", dev = false;
        if (P && P.isDevTitle(title)) {   // the Developer title is only shown with a valid proof from the developer's profile
          if (old && old.dev && old.proofSig === (d.proof && d.proof.sig)) dev = true;
          else { title = ""; if (d.proof) P.devOk(d.proof, peerId, d.name).then((ok) => { const q = n.peers.get(peerId); if (ok && q) { q.title = "Developer"; q.dev = true; q.proofSig = d.proof.sig; render(); } }); }
          if (dev) { title = "Developer"; }
        }
        const carN = CARS.includes(d.car) ? d.car : "game-car", teamN = d.team === "orange" ? "orange" : "blue";
        if (d.host) n.hostId = peerId;
        n.peers.set(peerId, { name: String(d.name || "Player").slice(0, 16), team: teamN, car: carN, host: !!d.host, seen: Date.now(), title: old && old.dev ? "Developer" : title, color, dev: old && old.dev ? true : dev, proofSig: old && old.proofSig });
        if (d.host && n.host) { leave(true); lobbyError("A match with that password already exists. Choose another password."); return; }
        if (d.host) { n.sawHost = true; if (d.cfg) n.cfg = d.cfg; }
        if (n.host && first && n.peers.size + 1 > MAX_PLAYERS) { send({ t: "full" }, peerId); n.peers.delete(peerId); return; }
        if (n.host && !n.order.includes(peerId)) n.order.push(peerId);
        if (n.host && (first || !old || old.team !== teamN || old.car !== carN)) hostRoster();
        render();
      } else if (d.t === "full" && !n.host) { leave(true); setJoinMsg("That match is full.", true); api().go("join"); }
      else if (d.t === "start" && !n.host) { begin(d.cfg || n.cfg); }
    };
    actR.onMessage = (d) => { if (n.host || n.left || !d || !Array.isArray(d.ids) || !Array.isArray(d.teams) || !Array.isArray(d.cars)) return; n.roster = d; applyRoster(); };
    actG.onMessage = (d) => { if (n.host || n.left || !n.netOn || !window.__csNet) return; try { window.__csNet.snapshot(toF32(d)); } catch (e) {} };
    actI.onMessage = (d, { peerId }) => {
      if (!n.host || n.left || !n.netOn || !Array.isArray(d) || d.length !== 8 || !n.lastRoster) return;
      const slot = n.lastRoster.ids.indexOf(peerId); if (slot < 1) return;
      const c = (i) => Math.max(-1, Math.min(1, +d[i] || 0));
      window.__csNet.setRemote(slot, { throttle: c(0), steer: c(1), pitch: c(2), yaw: c(3), roll: c(4), jump: !!d[5], boost: !!d[6], handbrake: !!d[7] });
    };
    const myAvatar = () => { const pr = window.__csProfile && window.__csProfile.get(); return pr && pr.avatar ? pr.avatar : ""; };
    actV.onMessage = (d, { peerId }) => { if (n.left) return; if (typeof d === "string" && (d === "" || (/^data:image\/(webp|jpeg|png);base64,/.test(d) && d.length < 120000))) { n.avatars.set(peerId, d); render(); } };
    room.onPeerJoin = (id) => { try { actV.send(myAvatar(), { target: id }); } catch (e) {} hello(id); if (n.host && n.lastRoster) { try { actR.send(n.lastRoster, { target: id }); } catch (e) {} } };
    room.onPeerLeave = (id) => { n.peers.delete(id); n.avatars.delete(id); n.order = n.order.filter((x) => x !== id); if (n.host) hostRoster(); render(); };
    n.timers.push(setInterval(() => {   // heartbeat + pruning of silent peers + host-gone detection
      const now = Date.now();
      let pruned = false; for (const [id, p] of n.peers) if (now - p.seen > 8000) { n.peers.delete(id); n.order = n.order.filter((x) => x !== id); pruned = true; }
      if (n.host && pruned) hostRoster();
      if (n.host && n.lastRoster) { try { actR.send(n.lastRoster); } catch (e) {} }
      hello();
      if (n.host && n.cfg && n.cfg.auto && !n.started && !n.countdown && n.peers.size + 1 >= n.cfg.size * 2) { n.countdown = Date.now(); }
      if (n.host && n.countdown && !n.started && Date.now() - n.countdown > 3000) { try { act.send({ t: "start", cfg: n.cfg }); } catch (e) {} begin(n.cfg); }
      if (!n.host && n.sawHost && ![...n.peers.values()].some((p) => p.host) && !n.started) { const auto = !!(n.cfg && n.cfg.auto); leave(true); setJoinMsg("The host left the match.", true); api().go(auto ? "online" : "join"); return; }
      render();
    }, 2000));
    if (n.host) {
      me.team = teamOverride || "blue";
      busy = false; startAds();
      if (live) begin(cfg); else { api().go("lobby"); render(); }
      return;
    }
    // joining: wait for the host to answer; if nobody does, the code or password is wrong (or the host is gone)
    setJoinMsg("Connecting…");
    const t0 = Date.now();
    const wait = setInterval(() => {
      if (n.left) { clearInterval(wait); return; }
      if (n.sawHost) {
        clearInterval(wait); busy = false;
        const counts = { blue: 0, orange: 0 }; for (const p of n.peers.values()) counts[p.team]++;
        me.team = teamOverride || (counts.blue <= counts.orange ? "blue" : "orange"); hello();
        if (live) begin(n.cfg); else { api().go("lobby"); render(); }   // anyone can join at any time, straight into the running match
        return;
      }
      if (Date.now() - t0 > 12000) { clearInterval(wait); busy = false; leave(true); setJoinMsg("No match found. Check the code and password.", true); if (api().menu.dataset.screen === "matchmaking") api().go("online"); }
    }, 250);
    n.timers.push(wait);
  }
  function lobbyError(t) { if (api().menu.dataset.screen === "matchmaking") return api().go("online"); api().go("private"); const h = $("[data-pwhint]"); if (h) h.textContent = t; }

  // ---- matchmaking: everyone searching the same playlist meets in one room; the longest-waiting player forms the group
  let mm = null;
  const mmSay = (t, info) => { const a = $("[data-mmstate]"), b = $("[data-mminfo]"); if (a && t != null) a.textContent = t; if (b && info != null) b.textContent = info; };
  async function matchmake(size) {
    if (net || mm) return;
    if (!signedIn()) return api().go("needprofile");
    const need = size * 2, list = `${size}v${size}`;
    api().go("matchmaking"); mmSay("Matchmaking…", `Playlist ${list}. Looking for ${need - 1} more player${need - 1 === 1 ? "" : "s"}.`);
    let m; try { m = await lib(); } catch (e) { api().go("online"); return; }
    const room = m.joinRoom({ appId: APP, relayConfig: { urls: RELAYS, warnOnRelayFailure: false } }, "mm-" + list + "-v1"), act = room.makeAction("q");
    const q = mm = { room, act, size, need, id: m.selfId, ts: Date.now() + Math.random(), peers: new Map(), timers: [], done: false, t0: Date.now() };
    const name = () => { const pr = window.__csProfile.get(); return pr ? pr.name : "Player"; };
    const ping = (target) => { try { act.send({ t: "q", ts: q.ts, name: name() }, target ? { target } : undefined); } catch (e) {} };
    act.onMessage = (d, { peerId }) => {
      if (q.done || !d || typeof d !== "object") return;
      if (d.t === "q" && typeof d.ts === "number") q.peers.set(peerId, { ts: d.ts, seen: Date.now() });
      else if (d.t === "match" && Array.isArray(d.ids) && d.ids.includes(q.id) && typeof d.code === "string" && /^[a-z0-9]{8}$/.test(d.code)) found(d.code, d.ids, false);
    };
    room.onPeerJoin = (id) => ping(id); room.onPeerLeave = (id) => q.peers.delete(id);
    const found = (code, ids, leader) => {
      if (q.done) return; q.done = true; stopMm(); const team = ids.slice().sort().indexOf(q.id) % 2 === 0 ? "blue" : "orange";
      mmSay("Match found!", "Joining…");
      const cfg = { ub: false, ut: false, unlisted: true, hasPw: false, auto: true, size };
      enter(code, "", leader, leader ? cfg : null, team);
    };
    q.timers.push(setInterval(() => {
      if (q.done) return; ping();
      const now = Date.now();
      for (const [id, p] of q.peers) if (now - p.seen > 6000) q.peers.delete(id);
      const all = [{ id: q.id, ts: q.ts }, ...[...q.peers].map(([id, p]) => ({ id, ts: p.ts }))].sort((a, b) => a.ts - b.ts || (a.id < b.id ? -1 : 1));
      mmSay(null, `Playlist ${list} · ${all.length} searching · ${Math.floor((now - q.t0) / 1000)}s`);
      if (all.length >= need && all[0].id === q.id) {   // the longest-waiting player forms the match for the first `need` searchers
        const ids = all.slice(0, need).map((x) => x.id); let code = ""; for (let i = 0; i < 8; i++) code += CODE_CHARS[rnd(CODE_CHARS.length)];
        for (const id of ids) if (id !== q.id) { try { act.send({ t: "match", code, ids }, { target: id }); } catch (e) {} }
        found(code, ids, true);
      }
    }, 1000));
    ping();
  }
  function stopMm() { const q = mm; if (!q) return; mm = null; q.timers.forEach(clearInterval); setTimeout(() => { try { q.room.leave(); } catch (e) {} }, 800); }
  // Private matches start straight away; the team is chosen inside the running match (and can be changed from the pause box).
  function create(opts) {
    if (!signedIn()) return lobbyError("Sign in to play online.");
    const pw = opts.pw;
    if (opts.unlisted && !pw) return lobbyError("Enter a password: unlisted matches need one.");
    if (net) leave(true);
    let code = ""; for (let i = 0; i < 5; i++) code += CODE_CHARS[rnd(CODE_CHARS.length)];
    enter(code, pw, true, { ub: !!opts.ub, ut: !!opts.ut, unlisted: !!opts.unlisted, hasPw: !!pw, mode: opts.mode === "retro" ? "retro" : "standard" }, "blue", true);
  }
  function join(code, pw) {
    if (!signedIn()) return setJoinMsg("Sign in to play online.", true);
    if (!pw && !/^[a-z0-9]{4,8}$/.test(code || "")) return setJoinMsg("Enter the match password, or pick a public match below.", true);
    if (net) leave(true);
    enter(code || "", pw, false, null, undefined, true);
  }
  // Change team during a match (pause box): tell the others.
  function setTeam(team) { const n = net; if (!n || (team !== "blue" && team !== "orange")) return; n.me.team = team; n.hello(); if (n.host) hostRoster(); }
  const getTeam = () => (net ? net.me.team : null);
  // ---- gameplay sync: the host simulates every car; clients send their controls and receive state snapshots.
  function hostRoster() {
    const n = net; if (!n || !n.host || !n.gameReady || !window.__csNet) return;
    const ids = n.order.filter((id) => id === n.me.id || n.peers.has(id)); n.order = ids;
    const info = (id) => (id === n.me.id ? n.me : n.peers.get(id));
    const teams = ids.map((id) => (info(id).team === "orange" ? 1 : 0)), cars = ids.map((id) => info(id).car || "game-car");
    const prev = n.lastRoster;
    const prevMap = prev ? ids.map((id, i) => { const k = prev.ids.indexOf(id); return k >= 0 && prev.teams[k] === teams[i] && prev.cars[k] === cars[i] ? k : -1; }) : null;
    const roster = { ids, teams, cars }; n.lastRoster = roster;
    try { window.__csNet.clearRemote(); } catch (e) {}   // slots may have shifted: drop stale remote controls
    if (!n.netOn) { window.__csNet.start("host", { snapshot: (f) => { try { n.actG.send(f); } catch (e) {} } }); n.netOn = true; }
    n.cfgChain = n.cfgChain.then(() => window.__csNet.configure(teams, cars, prevMap)).catch((e) => console.warn("roster", e));
    try { n.actR.send(roster); } catch (e) {}
  }
  function applyRoster() {
    const n = net; if (!n || n.host || !n.roster || !n.gameReady || !window.__csNet) return;
    const r = n.roster, key = JSON.stringify(r); if (n.rosterKey === key) return;
    if (r.ids.indexOf(n.me.id) < 0) return;
    n.rosterKey = key;
    const lids = [n.me.id, ...r.ids.filter((x) => x !== n.me.id)];
    const order = lids.map((x) => r.ids.indexOf(x)), teams = order.map((k) => r.teams[k]), cars = order.map((k) => r.cars[k]);
    const prev = n.localRoster;
    const prevMap = prev ? lids.map((id, i) => { const k = prev.ids.indexOf(id); return k >= 0 && prev.teams[k] === teams[i] && prev.cars[k] === cars[i] ? k : -1; }) : null;
    n.localRoster = { ids: lids, teams, cars };
    window.__csNet.setOrder(order);
    if (!n.netOn) {
      window.__csNet.start("client", {}); n.netOn = true;
      n.inputTimer = setInterval(() => {   // send our controls to the host
        if (!n.hostId) return; const c = window.__csNet.localControls(), q = (v) => Math.round((+v || 0) * 1000) / 1000;
        try { n.actI.send([q(c.throttle), q(c.steer), q(c.pitch), q(c.yaw), q(c.roll), c.jump ? 1 : 0, c.boost ? 1 : 0, c.handbrake ? 1 : 0], { target: n.hostId }); } catch (e) {}
      }, 16);
    }
    n.cfgChain = n.cfgChain.then(() => window.__csNet.configure(teams, cars, prevMap)).catch((e) => console.warn("roster", e));
  }
  function whenGameReady(n) {   // once the match has really started, switch the physics to the shared roster
    const t0 = Date.now();
    const iv = setInterval(() => {
      if (n.left || Date.now() - t0 > 120000) return clearInterval(iv);
      const p = window.__csPlay;
      if (p && !p.starting && !p.loadingMap && window.__csNet && !document.body.classList.contains("cs-menu-open") && Date.now() - t0 > 1200) {
        clearInterval(iv); n.gameReady = true; if (n.host) hostRoster(); else applyRoster();
      }
    }, 300);
  }
  function leave(silent) {
    const n = net; if (!n) return; n.left = true; net = null; busy = false;
    n.timers.forEach(clearInterval); clearInterval(n.inputTimer);
    if (n.netOn && window.__csNet) { try { window.__csNet.stop(); } catch (e) {} }
    try { n.room.leave(); } catch (e) {}
    if (n.ads) { try { n.ads.room.leave(); } catch (e) {} }
    if (!silent) setJoinMsg("");
  }
  function begin(cfg) {
    const n = net; if (!n || n.started) return; n.started = true;
    const ok = api().startPrivate(n.me.team, cfg || n.cfg || {});
    if (!ok) n.started = false; else if ((cfg || n.cfg || {}).mode !== "retro") whenGameReady(n);
  }

  // ---- lobby UI
  function render() {
    const n = net; if (!n || api().menu.dataset.screen !== "lobby") return;
    const myAv = (window.__csProfile && window.__csProfile.get() || {}).avatar || "";
    const all = [{ ...n.me, self: true, avatar: myAv }, ...[...n.peers.entries()].map(([id, p]) => ({ ...p, self: false, avatar: n.avatars.get(id) || "" }))];
    $("[data-lobbyinfo]").textContent = n.cfg ? cfgText(n.cfg) : "";
    for (const team of ["blue", "orange"]) {
      const ul = $(`[data-l${team}]`); ul.innerHTML = "";
      for (const p of all.filter((x) => x.team === team)) { const li = document.createElement("li"); const av = document.createElement("span"); av.className = "cs-lav" + (p.avatar ? "" : " is-empty"); if (p.avatar) av.style.backgroundImage = `url("${p.avatar}")`; li.append(av, document.createTextNode(p.name + (p.host ? " ★" : "") + (p.self ? " (you)" : ""))); if (p.title) { const t = document.createElement("small"); t.textContent = p.title; t.style.color = p.color; t.className = "cs-ltitle" + (p.dev ? " is-dev" : ""); li.append(t); } if (p.self) li.className = "is-me"; ul.append(li); }
      const b = $(`[data-jointeam="${team}"]`); b.disabled = n.me.team === team; b.classList.toggle("is-on", n.me.team === team);
    }
    const st = $("[data-lobbystart]"); st.hidden = !n.host || !!(n.cfg && n.cfg.auto);
    if (n.cfg && n.cfg.auto) return setLobbyMsg(all.length >= n.cfg.size * 2 ? "Match found! Starting…" : `Match found! Waiting for players (${all.length}/${n.cfg.size * 2})…`);
    setLobbyMsg(n.host ? `${all.length} player${all.length === 1 ? "" : "s"} in the match. ${n.cfg && n.cfg.hasPw ? "Friends join with your password." : "It shows in the public list."}` : "Waiting for the host to start the match.");
  }
  // ---- public match list (listed matches advertise in a shared room)
  function startAds() {
    const n = net; if (!n || n.cfg.unlisted) return;
    lib().then((m) => {
      if (net !== n || n.left) return;
      const room = m.joinRoom({ appId: APP, relayConfig: { urls: RELAYS, warnOnRelayFailure: false } }, "public-v1"), act = room.makeAction("a");
      n.ads = { room, act };
      const ad = () => { try { act.send({ code: n.code, name: n.me.name, players: n.peers.size + 1, pw: !!n.cfg.hasPw, ub: n.cfg.ub, ut: n.cfg.ut, closed: false }); } catch (e) {} };
      room.onPeerJoin = () => ad(); n.timers.push(setInterval(ad, 3000)); ad();
    }).catch(() => {});
  }
  let pub = null;
  function pubTick() {
    const scr = api().menu.dataset.screen, onJoin = scr === "join";
    if (mm && scr !== "matchmaking" && scr !== "lobby") stopMm();
    if (net && !net.started && scr !== "lobby" && scr !== "join" && scr !== "matchmaking") leave(true);   // left the lobby by any route (Escape, Back...)
    if (onJoin && !pub) {
      pub = { ads: new Map(), room: null };
      lib().then((m) => {
        if (!pub) return;
        const room = m.joinRoom({ appId: APP, relayConfig: { urls: RELAYS, warnOnRelayFailure: false } }, "public-v1"), act = room.makeAction("a");
        pub.room = room; act.onMessage = (d, { peerId }) => { if (pub && d && typeof d === "object") { pub.ads.set(peerId, { ...d, t: Date.now() }); renderPubs(); } };
        room.onPeerLeave = (id) => { pub && pub.ads.delete(id); renderPubs(); };
      }).catch(() => { renderPubs("Public matches are unavailable right now."); });
    } else if (!onJoin && pub) { try { pub.room && pub.room.leave(); } catch (e) {} pub = null; }
    if (pub) renderPubs();
  }
  function renderPubs(err) {
    const box = $("[data-pubs]"); if (!box) return;
    const now = Date.now(), list = pub ? [...pub.ads.values()].filter((a) => now - a.t < 9000 && !a.closed) : [];
    box.innerHTML = "";
    if (err || !list.length) { const p = document.createElement("p"); p.className = "cs-hint"; p.textContent = err || (pub && pub.room ? "No public matches right now." : "Looking for matches…"); box.append(p); return; }
    for (const a of list) {
      const b = document.createElement("button"); b.type = "button"; b.className = "cs-pub";
      b.innerHTML = "<strong></strong><span></span>"; b.firstChild.textContent = a.name + "'s match";
      b.lastChild.textContent = [`${a.players} player${a.players === 1 ? "" : "s"}`, a.pw ? "password" : "open", a.ub ? "unlimited boost" : "", a.ut ? "unlimited time" : ""].filter(Boolean).join(" · ");
      b.addEventListener("click", () => { if (a.pw) { $("[data-joinpw]").focus(); setJoinMsg("This match needs its password."); } else join(String(a.code), ""); });
      box.append(b);
    }
  }
  setInterval(pubTick, 1000);

  const wire = () => {
    if (!window.__csMenuApi) return setTimeout(wire, 100);
    const menu = api().menu;
    $("[data-mmcancel]").addEventListener("click", () => { stopMm(); api().go("online"); });
    menu.querySelectorAll("[data-jointeam]").forEach((b) => b.addEventListener("click", () => { if (!net) return; net.me.team = b.dataset.jointeam; net.hello(); render(); }));
    $("[data-lobbyleave]").addEventListener("click", () => { const auto = !!(net && net.cfg && net.cfg.auto); leave(); api().go(auto ? "online" : "privatehub"); });
    $("[data-lobbystart]").addEventListener("click", () => {
      const n = net; if (!n || !n.host) return;
      try { n.act.send({ t: "start", cfg: n.cfg }); } catch (e) {}
      begin(n.cfg);
    });
  };
  // Everyone in the match, by team, for the in-game scoreboard (avatar, title, name).
  function scoreboardData() {
    const n = net; if (!n) return null;
    const pr = (window.__csProfile && window.__csProfile.get()) || {};
    const rows = [{ name: n.me.name, team: n.me.team, title: n.me.title || "", color: n.me.color, dev: !!n.me.dev, avatar: pr.avatar || "", self: true, host: n.host },
      ...[...n.peers.entries()].map(([id, p]) => ({ name: p.name, team: p.team, title: p.title || "", color: p.color, dev: !!p.dev, avatar: n.avatars.get(id) || "", self: false, host: !!p.host }))];
    return { blue: rows.filter((r) => r.team === "blue"), orange: rows.filter((r) => r.team === "orange") };
  }
  window.__csOnline = { scoreboardData, create, join, leave, matchmake, setTeam, getTeam, netActive: () => !!(net && net.netOn) };
  wire();
})();
