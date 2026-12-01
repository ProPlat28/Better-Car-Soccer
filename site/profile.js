// Car Soccer profiles: a username + password, with usernames unique across all players and no server.
// A profile is claimed by publishing a signed Nostr "app data" event (kind 30078) on public relays under the tag
// "car-soccer-profile:<name>". The signing key is derived from name + password, so only the password holder can sign in,
// and a name that already has a claim is taken. The earliest claim wins if two people claim the same name at once.
(() => {
  const RELAYS = ["wss://nos.lol", "wss://relay.primal.net", "wss://nostr.mom", "wss://relay.damus.io"];
  const TOOLS = "https://cdn.jsdelivr.net/npm/nostr-tools@2.7.2/+esm", KEY = "car-soccer.profile.v1";
  const NAME_RE = /^[a-zA-Z0-9_-]{3,16}$/;
  let tools = null;
  const lib = () => (tools ||= import(TOOLS));
  const hex = (u8) => [...u8].map((x) => x.toString(16).padStart(2, "0")).join("");
  const unhex = (h) => Uint8Array.from(h.match(/../g).map((x) => parseInt(x, 16)));
  const tagOf = (name) => "car-soccer-profile:" + name.toLowerCase();
  async function deriveKey(name, pw) {
    const d = await crypto.subtle.digest("SHA-256", new TextEncoder().encode("car-soccer-profile-v1\n" + name.toLowerCase() + "\n" + pw));
    return new Uint8Array(d);
  }
  // Ask every relay for claims on a name; resolves with {events, reached}.
  function query(name, ms = 5000) {
    return new Promise((resolve) => {
      const events = new Map(); let reached = 0, done = 0; const socks = [];
      const finish = () => { clearTimeout(timer); socks.forEach((w) => { try { w.close(); } catch (e) {} }); resolve({ events: [...events.values()], reached }); };
      const timer = setTimeout(finish, ms);
      for (const url of RELAYS) {
        let w; try { w = new WebSocket(url); } catch (e) { if (++done === RELAYS.length) finish(); continue; }
        socks.push(w);
        const end = () => { if (++done === RELAYS.length) finish(); };
        let closed = false; const once = () => { if (!closed) { closed = true; end(); } };
        w.onopen = () => { reached++; w.send(JSON.stringify(["REQ", "cs", { kinds: [30078], "#d": [tagOf(name)], limit: 20 }])); };
        w.onmessage = (m) => { try { const d = JSON.parse(m.data); if (d[0] === "EVENT" && d[2]) events.set(d[2].id, d[2]); else if (d[0] === "EOSE") once(); } catch (e) {} };
        w.onerror = once; w.onclose = once;
      }
    });
  }
  function publish(ev, ms = 6000) {
    return new Promise((resolve) => {
      let ok = 0, done = 0; const socks = [];
      const finish = () => { clearTimeout(timer); socks.forEach((w) => { try { w.close(); } catch (e) {} }); resolve(ok); };
      const timer = setTimeout(finish, ms);
      for (const url of RELAYS) {
        let w; try { w = new WebSocket(url); } catch (e) { if (++done === RELAYS.length) finish(); continue; }
        socks.push(w);
        let closed = false; const end = () => { if (!closed) { closed = true; if (++done === RELAYS.length) finish(); } };
        w.onopen = () => w.send(JSON.stringify(["EVENT", ev]));
        w.onmessage = (m) => { try { const d = JSON.parse(m.data); if (d[0] === "OK") { if (d[2]) ok++; end(); } } catch (e) {} };
        w.onerror = end; w.onclose = end;
      }
    });
  }
  // The owner of a name = author of the earliest valid claim.
  async function owner(name) {
    const t = await lib(), r = await query(name);
    const claims = r.events.filter((e) => { try { return e.kind === 30078 && t.verifyEvent(e) && e.tags.some((x) => x[0] === "d" && x[1] === tagOf(name)); } catch (x) { return false; } });
    claims.sort((a, b) => a.created_at - b.created_at || (a.id < b.id ? -1 : 1));
    return { pub: claims.length ? claims[0].pubkey : null, reached: r.reached };
  }
  const save = (name, sk, extra) => { try { const old = JSON.parse(localStorage.getItem(KEY) || "null"); const keep = old && old.name && old.name.toLowerCase() === name.toLowerCase() ? { title: old.title, color: old.color, avatar: old.avatar, dev: old.dev } : {}; localStorage.setItem(KEY, JSON.stringify({ name, sk: hex(sk), ...keep, ...extra })); } catch (e) {} };
  const raw = () => { try { const p = JSON.parse(localStorage.getItem(KEY) || "null"); return p && p.name ? p : null; } catch (e) { return null; } };
  // ---- content filter: insults and hateful terms are refused (plain swearing such as "shit" is allowed).
  // Long terms are matched anywhere in the text (after undoing l33t-speak, separators and repeated letters);
  // short ones only as whole words, so harmless words are not caught.
  const BAD_ANY = ["nigger", "nigga", "niglet", "wetback", "beaner", "faggot", "fagot", "tranny", "retard", "towelhead", "sandnigger", "zipperhead", "raghead", "jewscum", "heilhitler", "whitepower", "whitepride", "killyourself", "killurself", "idiot", "imbecile", "dumbass", "dumbfuck", "asshole", "bitch", "bastard", "whore", "dickhead", "douchebag", "fuckyou", "fuckoff", "fuckface", "shithead", "scumbag", "loser"];
  const BAD_WORD = ["moron", "morons", "chink", "chinks", "gook", "gooks", "kike", "kikes", "cunt", "cunts", "slut", "sluts", "pedo", "pedos", "rapist", "rapists", "kys", "fag", "fags", "coon", "coons", "jap", "japs", "spic", "spics", "nazi", "nazis", "hitler", "kkk", "1488", "dyke", "paki", "stfu", "gtfo", "cripple", "mongoloid"];
  const squash = (t) => t.replace(/(.)\1+/g, "$1");
  const leet = (t) => t.normalize("NFKD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[@4]/g, "a").replace(/3/g, "e").replace(/[1!|]/g, "i").replace(/0/g, "o").replace(/[5$]/g, "s").replace(/[7+]/g, "t");
  // Insulting phrases: "you / ur" followed shortly by a put-down ("ur the worst", "you suck"), or hate directed at someone.
  const PRON = new Set(["u", "yu", "yoo", "yur", "yer", "ur", "you", "youre", "your", "yourself", "urself", "ure", "ya", "yall", "thou", "u r", "he", "she", "they", "ppl"]);
  const NEG = new Set(["worst", "trash", "garbage", "suck", "sucks", "sucked", "sucker", "terrible", "awful", "horrible", "pathetic", "useless", "worthless", "stupid", "dumb", "ugly", "fat", "lame", "bad", "noob", "newb", "clown", "joke", "disgusting", "hopeless", "failure", "waste", "cringe", "dogwater", "scrub", "freak", "weirdo", "creep", "annoying", "boring", "trashcan", "rubbish", "idiots", "losers", "nothing", "nobody", "mid", "ass", "dogshit", "crap", "crappy", "shit", "shitty", "fuck", "fucking", "dead", "die", "kill", "ugliest", "dumbest", "stupidest", "dumber", "stupider"]);
  const SHUT = ["shutup", "shutthefuckup", "shutit", "gokillyourself", "godie", "diescum", "gotohell", "goaway", "getlost", "nobodylikesyou", "nobodycares", "youshouldquit"];
  function insultPhrase(text) {
    const toks = leet(text).split(/[^a-z]+/).filter(Boolean);
    for (let i = 0; i < toks.length; i++) {
      if (PRON.has(toks[i]) && toks[i] !== "he" && toks[i] !== "she" && toks[i] !== "they" && toks[i] !== "ppl") for (let j = i + 1; j <= Math.min(i + 5, toks.length - 1); j++) if (NEG.has(toks[j]) || NEG.has(squash(toks[j]))) return true;
      if ((toks[i] === "hate" || toks[i] === "hates") && toks.slice(i + 1, i + 3).some((x) => PRON.has(x))) return true;
      if ((toks[i] === "i" || toks[i] === "we") && toks[i + 1] === "hate" && toks[i + 2] === "you") return true;
    }
    const compact = leet(text).replace(/[^a-z]/g, "");
    return SHUT.some((w) => compact.includes(w));
  }
  function badOne(text) {
    if (insultPhrase(text)) return true;
    const words = String(text).toLowerCase().split(/[^a-z0-9]+/).filter(Boolean);
    if (words.some((w) => BAD_WORD.includes(w) || BAD_WORD.includes(squash(w)))) return true;
    const l = leet(text), compact = l.replace(/[^a-z]/g, ""), sq = squash(compact);
    if (compact === "kys") return true;
    if (BAD_ANY.some((w) => compact.includes(w) || sq.includes(squash(w)))) return true;
    return l.split(/[^a-z]+/).filter(Boolean).some((w) => BAD_WORD.includes(w) || BAD_WORD.includes(squash(w)));
  }
  function bad(text) {   // "n*gger"-style masking: try every vowel in place of each star
    text = String(text || "");
    if (badOne(text)) return true;
    if (text.includes("*") && (text.match(/\*/g) || []).length <= 3) {
      let vs = [text];
      for (let i = 0; i < 3; i++) vs = vs.flatMap((v) => (v.includes("*") ? ["a", "e", "i", "o", "u"].map((c) => v.replace("*", c)) : [v]));
      return vs.some(badOne);
    }
    return false;
  }
  const reserved = (t) => String(t || "").trim().toLowerCase() === "guest";   // only the exact name "Guest" (any capitalisation); look-alikes are fine
  // ---- titles: free text in any colour. "Developer" is reserved for the developer's profile and is always glowing green.
  const DEV_NAME = "proplat28", DEV_PUBKEY = "";   // DEV_PUBKEY: pin the developer's public key here once their profile exists
  const DEV_COLOR = "#39ff6a";
  const clean = (t) => String(t || "").replace(/[\u0000-\u001f\u007f-\u009f\u200b-\u200f\u202a-\u202e\u2060-\u206f]/g, "").trim().slice(0, 20);
  const normT = (t) => String(t || "").normalize("NFKD").toLowerCase().replace(/[^a-z0-9]/g, "");
  const isDevTitle = (t) => normT(t).includes("developer");
  const get = () => {
    const p = raw(); if (!p) return null;
    const avatar = /^data:image\/(webp|jpeg|png);base64,/.test(p.avatar || "") ? p.avatar : null;
    if (p.name.toLowerCase() === DEV_NAME && p.dev !== false) return { name: p.name, title: "Developer", color: DEV_COLOR, dev: true, isDevUser: true, avatar };   // the developer's glowing green title, on unless toggled off
    let title = clean(p.title), color = /^#[0-9a-f]{6}$/i.test(p.color || "") ? p.color : "#ffffff";
    if (bad(title)) title = "";
    if (isDevTitle(title)) { if (p.name.toLowerCase() === DEV_NAME) { title = "Developer"; color = DEV_COLOR; } else title = ""; }
    return { name: p.name, title, color, dev: title === "Developer", isDevUser: p.name.toLowerCase() === DEV_NAME, avatar };
  };
  // Avatar: any image file, cropped to a centred square and shrunk to 128 px so it stays small (stored with the profile).
  function readAvatar(file) {
    return new Promise((resolve, reject) => {
      if (!file || !/^image\//.test(file.type)) return reject(new Error("Choose an image file."));
      const url = URL.createObjectURL(file), img = new Image();
      img.onload = () => {
        URL.revokeObjectURL(url);
        const S = 128, c = document.createElement("canvas"); c.width = c.height = S;
        const side = Math.min(img.naturalWidth, img.naturalHeight); if (!side) return reject(new Error("That image is empty."));
        c.getContext("2d").drawImage(img, (img.naturalWidth - side) / 2, (img.naturalHeight - side) / 2, side, side, 0, 0, S, S);
        let d = c.toDataURL("image/webp", 0.85); if (!d.startsWith("data:image/webp")) d = c.toDataURL("image/jpeg", 0.85);
        resolve(d);
      };
      img.onerror = () => { URL.revokeObjectURL(url); reject(new Error("That image could not be opened.")); };
      img.src = url;
    });
  }
  function setAvatar(dataUrl) {
    const p = raw(); if (!p) return false;
    try { localStorage.setItem(KEY, JSON.stringify({ ...p, avatar: dataUrl || undefined })); } catch (e) { return false; }
    return true;
  }
  function setDev(on) {   // toggle the Developer title (ProPlat28 only)
    const p = raw(); if (!p || p.name.toLowerCase() !== DEV_NAME) return false;
    try { localStorage.setItem(KEY, JSON.stringify({ ...p, dev: !!on })); } catch (e) {}
    return true;
  }
  function setTitle(text, color) {
    const p = raw(); if (!p) return { ok: false, error: "Sign in first." };
    text = clean(text);
    if (isDevTitle(text) && p.name.toLowerCase() !== DEV_NAME) return { ok: false, error: "That title is reserved." };
    if (bad(text)) return { ok: false, error: "That title isn't allowed. No insults or hateful words." };
    if (!/^#[0-9a-f]{6}$/i.test(color || "")) color = "#ffffff";
    try { localStorage.setItem(KEY, JSON.stringify({ ...p, title: text, color })); } catch (e) {}
    return { ok: true };
  }
  // Proof that we hold the profile key: a signed event naming our network id. Receivers use it to accept the Developer title.
  async function proof(id) {
    const p = raw(); if (!p || !p.sk) return null;
    try { const t = await lib(); return t.finalizeEvent({ kind: 22242, created_at: Math.floor(Date.now() / 1000), tags: [], content: String(id) }, unhex(p.sk)); } catch (e) { return null; }
  }
  async function devOk(ev, id, name) {
    try { const t = await lib(); return !!ev && t.verifyEvent(ev) && ev.kind === 22242 && ev.content === String(id) && String(name || "").toLowerCase() === DEV_NAME && (!DEV_PUBKEY || ev.pubkey === DEV_PUBKEY); } catch (e) { return false; }
  }

  async function create(name, pw) {
    name = (name || "").trim();
    if (!NAME_RE.test(name)) return { ok: false, error: "Username: 3 to 16 letters, numbers, - or _." };
    if (bad(name)) return { ok: false, error: "That username isn't allowed. No insults or hateful words." };
    if (reserved(name)) return { ok: false, error: "That username isn't allowed." };
    if (!pw || pw.length < 4) return { ok: false, error: "Password: at least 4 characters." };
    let t; try { t = await lib(); } catch (e) { return { ok: false, error: "Could not load the profile service. Check your connection." }; }
    const before = await owner(name);
    if (!before.reached) return { ok: false, error: "Could not reach the profile service. Try again." };
    if (before.pub) return { ok: false, error: "That username is taken." };
    const sk = await deriveKey(name, pw), pk = t.getPublicKey(sk);
    const ev = t.finalizeEvent({ kind: 30078, created_at: Math.floor(Date.now() / 1000), tags: [["d", tagOf(name)]], content: JSON.stringify({ name }) }, sk);
    if (!(await publish(ev))) return { ok: false, error: "Could not reach the profile service. Try again." };
    await new Promise((r) => setTimeout(r, 1500));
    const after = await owner(name);    // two people claiming at once: the earliest claim wins
    if (after.pub && after.pub !== pk) return { ok: false, error: "That username is taken." };
    save(name, sk); return { ok: true, name };
  }
  async function login(name, pw) {
    name = (name || "").trim();
    if (!NAME_RE.test(name) || !pw) return { ok: false, error: "Enter your username and password." };
    let t; try { t = await lib(); } catch (e) { return { ok: false, error: "Could not load the profile service. Check your connection." }; }
    const o = await owner(name);
    if (!o.reached) return { ok: false, error: "Could not reach the profile service. Try again." };
    if (!o.pub) return { ok: false, error: "No profile with that username." };
    const sk = await deriveKey(name, pw);
    if (t.getPublicKey(sk) !== o.pub) return { ok: false, error: "Wrong password." };
    save(name, sk); return { ok: true, name };
  }
  const logout = () => { try { localStorage.removeItem(KEY); } catch (e) {} };
  window.__csProfile = { get, create, login, logout, setTitle, setDev, readAvatar, setAvatar, proof, devOk, isDevTitle, clean, bad, reserved, DEV_COLOR };

  // ---- UI
  const wire = () => {
    const api = window.__csMenuApi; if (!api) return setTimeout(wire, 100);
    const menu = api.menu, $ = (q) => menu.querySelector(q);
    let mode = "create", busy = false;
    const nameEl = $("[data-pname]"), user = $("[data-puser]"), pass = $("[data-ppass]"), msg = $("[data-pmsg]");
    const rep = $("[data-prep]"); api.maskedField(pass); api.maskedField(rep);
    const paint = () => {
      const me = get();
      nameEl.textContent = me ? me.name : "Guest";
      for (const im of menu.querySelectorAll("[data-pavatar]")) { im.style.backgroundImage = me && me.avatar ? `url("${me.avatar}")` : ""; im.classList.toggle("is-empty", !(me && me.avatar)); }
      const tt = $("[data-ptitle]"); tt.textContent = me && me.title ? me.title : ""; tt.hidden = !(me && me.title); tt.style.color = me ? me.color : ""; tt.classList.toggle("is-dev", !!(me && me.dev));
      const dt = $("[data-devtog]"); dt.hidden = !(me && me.isDevUser); dt.setAttribute("aria-pressed", String(!!(me && me.dev)));
      if (me) { $("[data-ttext]").value = me.dev ? "" : me.title; $("[data-ttext]").placeholder = me.dev ? "Developer title is on" : "No title"; $("[data-ttext]").disabled = !!me.dev; $("[data-tcolor]").value = me.dev ? DEV_COLOR : me.color; $("[data-tcolor]").disabled = !!me.dev; }
      $("[data-pform]").hidden = !!me; $("[data-pme]").hidden = !me;
      if (me) $("[data-pwho]").textContent = me.name;
      menu.querySelectorAll("[data-pmode]").forEach((b) => b.classList.toggle("is-on", b.dataset.pmode === mode));
      $("[data-prepwrap]").hidden = mode !== "create";
      $("[data-psubmit] span").textContent = mode === "create" ? "Create profile" : "Sign in";
      $("[data-pintro]").textContent = mode === "create" ? "Create a profile to keep your name in online matches. Usernames are unique: if one is taken, you can't use it." : "Sign in with your username and password.";
    };
    const say = (t, bad) => { msg.textContent = t || ""; msg.style.color = bad ? "#ff9a7a" : ""; };
    menu.querySelectorAll("[data-pmode]").forEach((b) => b.addEventListener("click", () => { mode = b.dataset.pmode; say(""); paint(); }));
    $("[data-profile]").addEventListener("click", () => { say(""); paint(); api.go("profile"); });
    const submit = async () => {
      if (mode === "create" && pass.value !== rep.value) return say("The passwords don't match.", true);
      if (busy) return; busy = true; $("[data-psubmit]").disabled = true; say(mode === "create" ? "Creating your profile…" : "Signing in…");
      const r = mode === "create" ? await create(user.value, pass.value) : await login(user.value, pass.value);
      busy = false; $("[data-psubmit]").disabled = false;
      if (!r.ok) return say(r.error, true);
      pass.value = ""; pass.dispatchEvent(new Event("input")); rep.value = ""; rep.dispatchEvent(new Event("input")); say(""); paint(); api.go("main");
    };
    $("[data-psubmit]").addEventListener("click", submit);
    for (const el of [user, pass, rep]) el.addEventListener("keydown", (e) => { if (e.key === "Enter") submit(); });
    $("[data-devtog]").addEventListener("click", () => { const me = get(); if (me && me.isDevUser) { setDev(!me.dev); paint(); } });
    $("[data-tsave]").addEventListener("click", () => {
      const r = setTitle($("[data-ttext]").value, $("[data-tcolor]").value), m = $("[data-tmsg]");
      m.textContent = r.ok ? "Title saved." : r.error; m.style.color = r.ok ? "" : "#ff9a7a"; if (r.ok) paint();
    });
    $("[data-tclear]").addEventListener("click", () => { setTitle("", "#ffffff"); $("[data-tmsg]").textContent = "Title removed."; paint(); });
    $("[data-psignout]").addEventListener("click", () => { logout(); paint(); api.go("main"); });
    const fileEl = $("[data-pfile]"), amsg = $("[data-amsg]");
    $("[data-pavchange]").addEventListener("click", () => fileEl.click());
    fileEl.addEventListener("change", async () => {
      const f = fileEl.files && fileEl.files[0]; fileEl.value = ""; if (!f) return;
      try { const d = await readAvatar(f); amsg.textContent = setAvatar(d) ? "Avatar saved." : "Could not save the avatar (storage full?)."; amsg.style.color = ""; }
      catch (e) { amsg.textContent = e.message; amsg.style.color = "#ff9a7a"; }
      paint();
    });
    $("[data-pavremove]").addEventListener("click", () => { setAvatar(null); amsg.textContent = "Avatar removed."; paint(); });
    paint();
  };
  wire();
})();
