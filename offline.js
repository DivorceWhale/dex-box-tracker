// Offline sprites: download whole sprite sets so they show without internet.
//
// On the phone (Android app) files are saved in the app's own storage
// (removed only if you uninstall the app or delete them here).
// In a normal browser it saves them in the browser's cache instead (used for testing).
//
// This file only uses things from app.js (SPRITE_SETS, SPRITE_BASE, hasSprite, ...)
// inside functions, so it can load before app.js.

const Offline = (() => {
  const cap = window.Capacitor;
  const native = !!(cap && cap.isNativePlatform && cap.isNativePlatform());
  const FS = native ? cap.registerPlugin("Filesystem") : null;
  const FT = native ? cap.registerPlugin("FileTransfer") : null;
  const DIR = "DATA";
  const ROOT = "sprites";
  const CACHE = "dex-sprites-v1";
  const KEY = "dexBoxTracker.offline";   // { setId: { ok: true, files: n } }
  const PARALLEL = 6;

  // Approximate download size of each set in MB (measured from the PokeAPI sprite collection).
  const SIZE_MB = {
    default: 2, home: 177, anim3d: 133, rb: 0.1, yellow: 0.1, "yellow-gbc": 0.1, "rg-jp": 0.1,
    gold: 0.2, silver: 0.2, crystal: 0.2, "crystal-anim": 1, rs: 0.3, emerald: 0.3, frlg: 0.3,
    dp: 0.7, platinum: 0.5, hgss: 0.7, bw: 1.5, "bw-anim": 59, "xy-anim": 105, xy: 2.6, oras: 3.5,
    usum: 188, lgpe: 406, swsh: 858, bdsp: 604, pla: 559, sv: 1791, za: 751,
  };

  let state = {};
  try { state = JSON.parse(localStorage.getItem(KEY)) || {}; } catch {}
  const saveState = () => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch {} };

  let baseUri = null;          // native: file:///.../files/sprites
  let job = null;              // the download running now
  const queue = [];            // set ids waiting to download
  const listeners = new Set(); // UI callbacks

  const rel = (url) => url.slice(SPRITE_BASE.length);          // "versions/generation-i/yellow/transparent/25.png"
  const isReady = (setId) => !!(state[setId] && state[setId].ok);
  // The Pokémon a set really has.
  function idsOf(set) {
    const ids = [];
    for (let id = 1; id <= set.max; id++) if (hasSprite(set, id)) ids.push(id);
    for (const f of FORM.values()) if (hasSprite(set, f.id)) ids.push(f.id);   // form sprites
    // Female sprites used by the Living Dex (one id per file).
    const seen = new Set();
    for (const id of LIVING_IDS) {
      const file = fileOf(id);
      if (file.startsWith("female/") && !seen.has(file) && hasSprite(set, id)) { seen.add(file); ids.push(id); }
    }
    return ids;
  }
  const notify = () => listeners.forEach((fn) => { try { fn(); } catch {} });

  async function init() {
    if (!native) return;
    try { baseUri = (await FS.getUri({ directory: DIR, path: ROOT })).uri.replace(/\/+$/, ""); } catch {}
  }

  // Called by app.js once everything is loaded. A set saved before an update added pictures is missing
  // a few: keep using it (missing ones load online) and quietly fetch just those. Far from complete = "Retry".
  const topUps = new Set();
  function recheck() {
    let changed = false;
    for (const [id, st] of Object.entries(state)) {
      const set = SPRITE_SETS.find((s) => s.id === id);
      if (!set) continue;
      const need = idsOf(set).length;
      if (st.files < need && st.files >= need * 0.9) {
        if (!st.ok) { state[id] = { ok: true, files: st.files, failed: 0 }; changed = true; }
        topUps.add(id);
        if (!queue.includes(id)) queue.push(id);
      } else if (st.ok && st.files < need) { state[id] = { ok: false, files: st.files, failed: need - st.files }; changed = true; }
    }
    if (changed) saveState();
    markShared();
    notify();
    if (topUps.size) pump();
  }

  // Some sets use the same files (X/Y animated is part of Animated 3D).
  // If one is saved and it covers every sprite of another, count that one as saved too.
  const folderOf = (set) => rel(set.url(1)).replace(/\/[^/]+$/, "");
  function markShared() {
    let changed = false;
    for (const a of SPRITE_SETS) {
      if (!isReady(a.id)) continue;
      const have = new Set(idsOf(a));
      for (const b of SPRITE_SETS) {
        if (b === a || isReady(b.id) || folderOf(b) !== folderOf(a)) continue;
        const need = idsOf(b);
        if (need.every((id) => have.has(id))) { state[b.id] = { ok: true, files: need.length, failed: 0 }; changed = true; }
      }
    }
    if (changed) saveState();
  }
  const ready = init();

  // Where an image should load from: the saved copy if its set is downloaded, otherwise online.
  function src(id, set) {
    const remote = hasSprite(set, id) ? set.url(id) : defaultSprite(id);
    const savedSet = hasSprite(set, id) ? set.id : "default";
    if (native && baseUri && isReady(savedSet)) return cap.convertFileSrc(`${baseUri}/${rel(remote)}`);
    return remote;
  }

  // ---- saving one file ----
  async function saveOne(url) {
    const path = `${ROOT}/${rel(url)}`;
    if (native) {
      try { await FS.stat({ directory: DIR, path }); return; } catch {}   // already saved
      const dir = path.slice(0, path.lastIndexOf("/"));
      try { await FS.mkdir({ directory: DIR, path: dir, recursive: true }); } catch {}
      const full = `${baseUri}/${rel(url)}`;
      await FT.downloadFile({ url, path: `${full}.part` });
      await FS.rename({ from: `${path}.part`, to: path, directory: DIR, toDirectory: DIR });
    } else {
      const c = await caches.open(CACHE);
      if (await c.match(url)) return;
      const r = await fetch(url);
      if (!r.ok) throw new Error(`HTTP ${r.status}`);
      await c.put(url, r);
    }
  }

  // ---- downloading a whole set ----
  async function run(setId) {
    await ready;
    const set = SPRITE_SETS.find((s) => s.id === setId);
    const urls = idsOf(set).map((id) => set.url(id));
    job = { setId, done: 0, total: urls.length, failed: 0, cancelled: false };
    notify();
    let next = 0;
    const worker = async () => {
      while (!job.cancelled && next < urls.length) {
        const url = urls[next++];
        try { await saveOne(url); } catch { job.failed++; }
        job.done++;
        if (job.done % 5 === 0 || job.done === job.total) notify();
      }
    };
    await Promise.all(Array.from({ length: PARALLEL }, worker));
    const finished = job;
    job = null;
    const topUp = topUps.delete(setId);
    // A top-up that couldn't finish (no internet) leaves the saved set in use; it tries again next time.
    if (!finished.cancelled && !(topUp && finished.failed)) {
      state[setId] = { ok: finished.failed === 0, files: finished.total - finished.failed, failed: finished.failed };
      saveState();
      markShared();
    }
    notify();
    return finished;
  }

  async function pump() {
    if (job) return;
    while (queue.length) {
      const setId = queue.shift();
      const r = await run(setId);
      if (r.cancelled) { queue.length = 0; break; }
    }
    notify();
  }

  function download(setId) {
    if (job?.setId === setId || queue.includes(setId)) return;
    queue.push(setId);
    pump();
  }
  function downloadAll() {
    for (const s of SPRITE_SETS) if (!isReady(s.id) && job?.setId !== s.id && !queue.includes(s.id)) queue.push(s.id);
    notify();
    pump();
  }
  function cancel() {
    queue.length = 0;
    if (job) job.cancelled = true;
    notify();
  }

  // ---- deleting ----
  async function remove(setId) {
    await ready;
    const set = SPRITE_SETS.find((s) => s.id === setId);
    const folder = folderOf(set);   // "" for the default set
    if (native) {
      if (folder) {
        try { await FS.rmdir({ directory: DIR, path: `${ROOT}/${folder}`, recursive: true }); } catch {}
      } else {
        // Default sprites sit directly in the root folder next to the other sets: delete just those files.
        await Promise.all(idsOf(set).map((id) =>
          FS.deleteFile({ directory: DIR, path: `${ROOT}/${rel(set.url(id))}` }).catch(() => {})));
      }
    } else {
      const c = await caches.open(CACHE);
      await Promise.all(idsOf(set).map((id) => c.delete(set.url(id))));
    }
    // Sets that share the same files (e.g. X/Y animated and Animated 3D) are gone too.
    for (const s of SPRITE_SETS) {
      if (folderOf(s) === folder) delete state[s.id];
    }
    saveState();
    notify();
  }

  return {
    recheck,
    native, SIZE_MB, src, isReady, download, downloadAll, cancel, remove,
    status: (setId) => state[setId] || null,
    job: () => job,
    queued: (setId) => queue.includes(setId),
    onChange: (fn) => listeners.add(fn),
    ready,
  };
})();
