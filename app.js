// Dex Box Tracker
//
// Gen 1–6 tabs: the National Dex as it stood at that generation (Gen 2 = #1–251, ...),
//   filled straight through the boxes in Dex order.
// Gen 7–9 tabs: a game switcher. Each game (e.g. Ultra Sun/Moon vs Let's Go) is its own
//   tracker holding only the Pokémon in that game, with its own progress.
// Every tracker keeps its OWN progress: marking Bulbasaur in Gen 1 doesn't mark it anywhere else.

// Gen 1 and 2 games had 20-slot boxes (4 across × 5 down); later games use 30 (6 × 5).
const GENS = [
  { gen: 1, region: "Kanto",  start: 1,   end: 151, boxSize: 20, cols: 4 },
  { gen: 2, region: "Johto",  start: 152, end: 251, boxSize: 20, cols: 4 },
  { gen: 3, region: "Hoenn",  start: 252, end: 386 },
  { gen: 4, region: "Sinnoh", start: 387, end: 493 },
  { gen: 5, region: "Unova",  start: 494, end: 649 },
  { gen: 6, region: "Kalos",  start: 650, end: 721 },
  { gen: 7, region: "Alola",  start: 722, end: 809 },
  { gen: 8, region: "Galar",  start: 810, end: 905 },
  { gen: 9, region: "Paldea", start: 906, end: 1025 },
];
for (const g of GENS) { g.boxSize ??= 30; g.cols ??= 6; g.label = `Gen ${g.gen}`; }
// The Pokémon HOME tab: the whole National Dex, and every generation starts in a new box.
const HOME_G = { gen: 10, label: "HOME", region: "All regions", start: 1, end: 1025, boxSize: 30, cols: 6, home: true };
// HOME "All dexes": Gen 1–6's National Dex one after another (Gen 1's 151, then Gen 2's 251, ...), then each
// Gen 7–9 game's own dex, each section starting a new box, no forms. Every section shares progress with its tab.
const HOME_ALL_G = { gen: 11, label: "HOME", region: "Every dex", start: 1, end: 1025, boxSize: 30, cols: 6, homeAll: true };
// Dex Box Tracker (base) gets the every-dex HOME tab; Living Dex Tracker gets the new-box-per-generation one.
// The switch at the top: "national" (no forms, HOME = every dex in a row) or "living" (forms, HOME = a new
// box each generation). The two sides keep separate progress (living keys start with "L:").
const MODE_KEY = "dexBoxTracker.mode";
let dexMode = localStorage.getItem(MODE_KEY) === "living" ? "living" : "national";
const MODE_TABS = { national: [...GENS, HOME_ALL_G], living: [...GENS, HOME_G] };
const tabsNow = () => MODE_TABS[dexMode];
const prefixOf = (m) => (m === "living" ? "L:" : "");
// Slots on the HOME All tab are numbered section × 1,000,000 + Dex number, so the same Pokémon can
// appear once per section. baseId() turns that back into the Dex number.
const SEC = 1000000;
const baseId = (x) => x % SEC;
const secOf = (x) => Math.floor(x / SEC);

// Games with their own tracker. dex = the Pokémon in that game (National Dex numbers, as ranges);
// "avail:<set>" means "use the list of Pokémon that game's sprite set has".
const GAMES = {
  7: [
    { id: "usum", name: "Sun / Moon · Ultra Sun / Ultra Moon", short: "SM/USUM", dex: "1-807", sprite: "usum" },
    { id: "lgpe", name: "Let's Go Pikachu / Eevee", short: "Let's Go", dex: "avail:lgpe", sprite: "lgpe" },
  ],
  8: [
    { id: "swsh", name: "Sword / Shield", short: "SwSh", dex: "avail:swsh", sprite: "swsh" },
    // DLC Pokédexes (dlc: true). Their National HOME sections come after all the others, so adding them
    // didn't move any existing sheet rows.
    { id: "ioa", name: "Isle of Armor Dex", short: "Isle of Armor", dex: "1-3,7-9,25-28,39-40,54-55,60-65,72-73,79-82,90-91,98-99,102-105,108,111-121,123,127-130,132,137,170-172,174,183-184,186,194-195,199,206,212,214,223-224,226-227,230,233,241-242,278-282,293-295,298,318-321,324,339-342,403-405,415-416,425-428,440,451-454,458,462-465,474-475,506-508,524-528,543-545,548-549,551-553,557-560,570-571,587-593,616-617,619-621,624-630,636-637,661-663,686-687,690-693,702,704-707,744-748,753-754,757-758,764-770,782-784,819-820,824-826,833-834,840-847,852-853,871,877,891-893", sprite: "swsh", dlc: true },
    { id: "ct", name: "Crown Tundra Dex", short: "Crown Tundra", dex: "29-36,41-42,77-78,122,124-126,129-131,133-136,138-149,169,173,196-197,213,215,220-221,225,238-240,246-248,263-264,302-306,333-334,339-340,343-350,359,361-365,369,371-379,436-437,439,442-448,459-461,466-467,470-471,473,478,531-534,546-547,550,554-555,564-567,574-579,582-584,588-589,595-598,607-609,613-617,621-623,631-635,638-640,696-700,703,708-709,712-715,751-752,778,781,819-823,829-832,835-839,850-851,854-862,866,871-879,885-887,894-898", sprite: "swsh", dlc: true },
    { id: "bdsp", name: "Brilliant Diamond / Shining Pearl", short: "BDSP", dex: "1-493", sprite: "bdsp" },
    { id: "pla",  name: "Legends: Arceus", short: "Arceus", dex: "avail:pla", sprite: "pla" },
  ],
  9: [
    { id: "sv", name: "Scarlet / Violet", short: "SV", dex: "avail:sv", sprite: "sv" },
    { id: "kitakami", name: "Kitakami Dex (The Teal Mask)", short: "Kitakami", dex: "23-28,35-38,56-62,69-71,74-76,92-94,109-110,129-130,143,161-164,167-168,172-173,185-186,190,193-195,206-207,214-215,218-221,228-229,234,261-262,270-275,280-284,299,313-314,325-326,339-342,349-350,355-356,358,361-362,396-398,401-405,417,424,433,436-438,443-448,461,469,472-473,475-478,532-534,540-542,548-550,580-581,602-604,607-609,619-620,624-625,629-630,703-706,708-709,714-715,736-738,741-745,749-750,753-754,757-758,778,782-784,819-820,833-834,840-842,845-847,856-861,876-877,901-902,924-925,948-949,962,968-970,979,982-983,1011-1017", sprite: "sv", dlc: true },
    { id: "blueberry", name: "Blueberry Dex (The Indigo Disk)", short: "Blueberry", dex: "1-9,27-28,37-38,43-45,48-51,72-76,79-82,84-89,102-103,106-107,111-113,116-117,123,125-126,128,131,137,152-160,170-171,182,199,203,209-212,227,230,233,235-237,239-240,242,252-260,287-289,311-312,322-324,328-330,333-336,370,374-376,387-395,408-411,440,456-457,459-460,462,464,466-467,474,479,495-503,522-523,529-530,546-547,551-553,559-560,572-579,585-586,594-596,602-604,610-614,622-623,627-630,650-658,661-663,667-668,677-678,686-687,722-733,739-741,751-752,764,774,779,810-818,854-855,868-869,884,900,904,953-954,981,1009-1010,1018-1025", sprite: "sv", dlc: true },
    { id: "za", name: "Legends: Z-A", short: "Z-A", dex: "avail:za", sprite: "za" },
    { id: "megadim", name: "Hyperspace Dex (Mega Dimension)", short: "Mega Dimension", dex: "39-42,52-53,56-57,83,104-105,122,137,169,174,211,233,252-260,316-317,325-326,335-336,349-350,352,358,380-384,396-398,433,439,474,479,485,491,509-510,517-518,538-539,562-563,590-591,615,622-623,638-640,647-649,720-721,739-740,767-770,778,801-802,807-809,821-823,827-828,848-849,852-853,863,865-867,876-877,900,904,926-927,931-937,942-945,951-952,957-959,967,969-973,977-979,996-1000", sprite: "za", dlc: true },
  ],
};

const OLD_STORE_KEY = "dexBoxTracker.done";      // oldest format (one list for all tabs)
const STORE_KEY = "dexBoxTracker.progress";      // { "1": "1-151", "7:usum": "1-30", ... }
const TAB_KEY = "dexBoxTracker.tab";
const GAME_KEY = "dexBoxTracker.game";           // { "7": "usum", ... } which game each tab shows
const MISSING_KEY = "dexBoxTracker.missingOnly";
const SPRITES_KEY = "dexBoxTracker.sprites";     // keyed by tracker
const GAME_ONLY_KEY = "dexBoxTracker.gameOnly";  // keyed by tracker (Gen 1–6 only)

const pad = (n) => String(n).padStart(3, "0");
const regionsUpTo = (g) => g.gen === 1 ? "Kanto" : `Kanto–${g.region}`;
// ---------- forms (from forms.js) ----------
// Form slots use PokeAPI's form id (always above 10000); normal slots use the Dex number.
const FORM = new Map(FORMS.map(([id, species, name, gen, file]) => [id, { id, species, name, gen, file }]));
const FORM_GEN_BY_FILE = new Map(FORMS.map(([, , , gen, file]) => [file, gen]));   // Living slots know forms by sprite file
// Living Dex slots (from living.js, the LivingForm sheet) use ids from 50,000,001 up.
const LIV = 50000000;
const isLiv = (id) => id > LIV;
const livOf = (id) => LIVING[id - LIV - 1];          // [dex, name, file, box, slot]
const LIVING_IDS = LIVING.map((_, i) => LIV + i + 1);
// Living species with more than one slot (gender or form differences: Venusaur ♂/♀, Deerling seasons...).
const LIV_MULTI = new Set(LIVING.map((e) => e[0]).filter((d, i, all) => all.indexOf(d) !== i));
const variantClass = (id) => !isLiv(id) || isForm(id) || !LIV_MULTI.has(livOf(id)[0]) ? "" : / [♂♀]$/.test(livOf(id)[1]) ? " gender" : " variant";
const isForm = (id) => (isLiv(id) ? +livOf(id)[2] > 10000 : baseId(id) > 10000);   // females show ♀ instead
const speciesOf = (id) => (isLiv(id) ? livOf(id)[0] : isForm(id) ? FORM.get(baseId(id)).species : baseId(id));
const nameOf = (id) => (isLiv(id) ? livOf(id)[1] : isForm(id) ? FORM.get(baseId(id)).name : POKEMON[baseId(id) - 1]);
// Sprite file name: a Dex number, a form id, or "female/<n>".
const fileOf = (id) => (isLiv(id) ? livOf(id)[2] : isForm(id) ? FORM.get(baseId(id)).file : baseId(id));
const FORMS_BY_SPECIES = new Map();
for (const f of FORM.values()) {
  if (!FORMS_BY_SPECIES.has(f.species)) FORMS_BY_SPECIES.set(f.species, []);
  FORMS_BY_SPECIES.get(f.species).push(f);
}
// Every Pokémon and form, in Dex order (each form right after its Pokémon).
const ALL_IDS = [];
for (let id = 1; id <= 1025; id++) { ALL_IDS.push(id); for (const f of FORMS_BY_SPECIES.get(id) || []) ALL_IDS.push(f.id); }

const genOf = (id) => { const sp = speciesOf(id); return GENS.find((x) => sp >= x.start && sp <= x.end).gen; };

// ---------- saved data helpers ----------
function readStore(key, fallback) {
  try { const v = localStorage.getItem(key); return v === null ? fallback : JSON.parse(v); }
  catch { return fallback; }
}
function writeStore(key, value) {
  try { localStorage.setItem(key, JSON.stringify(value)); } catch {}
  if (syncedSettings().includes(key) && !settingsApplying) settingsChanged();
}
// Settings that follow you between the phone app and the website (saved through the sheet script).
const BASE_SYNCED_SETTINGS = ["dexBoxTracker.sprites", "dexBoxTracker.gameOnly", "dexBoxTracker.game",
  "dexBoxTracker.forms", "dexBoxTracker.colors", "dexBoxTracker.missingOnly", "dexBoxTracker.catchOnly", "dexBoxTracker.genOnly", "dexBoxTracker.exclOnly", "dexBoxTracker.evoOnly", "dexBoxTracker.breedOnly", "dexBoxTracker.compact", "dexBoxTracker.bestOdds", "dexBoxTracker.underLevel", "dexBoxTracker.pctMode", "dexBoxTracker.nextBest"];
// Box layout (4 side by side) only syncs if you turn that on (on each device that should follow it).
const LAYOUT_KEY = "dexBoxTracker.layout", LAYOUT_SYNC_KEY = "dexBoxTracker.layoutSync";
const syncedSettings = () => {
  let on = false;
  try { on = JSON.parse(localStorage.getItem(LAYOUT_SYNC_KEY)) === true; } catch {}
  return on ? [...BASE_SYNCED_SETTINGS, LAYOUT_KEY] : BASE_SYNCED_SETTINGS;
};
const SETTINGS_TIME_KEY = "dexBoxTracker.settingsTime";
var settingsApplying = false, settingsTimer = null;
function settingsChanged() {
  try { localStorage.setItem(SETTINGS_TIME_KEY, JSON.stringify(Date.now())); } catch {}
  clearTimeout(settingsTimer);
  settingsTimer = setTimeout(() => pushSettings(), 1500);
}
// Number lists are stored as short ranges: [1,2,3,7,9,10] <-> "1-3,7,9-10"
function toRanges(set) {
  const ids = [...set].sort((a, b) => a - b), out = [];
  for (let i = 0; i < ids.length; i++) {
    let j = i;
    while (j + 1 < ids.length && ids[j + 1] === ids[j] + 1) j++;
    out.push(i === j ? `${ids[i]}` : `${ids[i]}-${ids[j]}`);
    i = j;
  }
  return out.join(",");
}
function fromRanges(text, max) {
  const set = new Set();
  for (const part of String(text).split(",")) {
    const m = part.trim().match(/^(\d+)(?:-(\d+))?$/);
    if (!m) continue;
    const a = +m[1], b = m[2] ? +m[2] : a;
    for (let i = a; i <= Math.min(b, max); i++) if (i >= 1) set.add(i);
  }
  return set;
}

// ---------- sprite sets (from the PokeAPI sprites collection) ----------
const SPRITE_BASE = "https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/";
const defaultSprite = (id) => `${SPRITE_BASE}${fileOf(id)}.png`;
// Animated 3D models in the style used from X/Y onward.
const showdown = (id) => `${SPRITE_BASE}other/showdown/${fileOf(id)}.gif`;
const game = (folder, ext = "png") => (id) => `${SPRITE_BASE}versions/${folder}/${fileOf(id)}.${ext}`;
// In Legends: Arceus these Pokémon only exist in their Hisuian form, so a plain slot for them
// (e.g. Growlithe on the National Dex tab) shows the Hisuian sprite.
const PLA_HISUI = { 58: 10229, 59: 10230, 100: 10231, 101: 10232, 157: 10233, 211: 10234, 503: 10236,
  549: 10237, 550: 10247, 570: 10238, 571: 10239, 628: 10240, 705: 10241, 706: 10242, 713: 10243, 724: 10244 };
const SHEET_HAS_PLA_HISUI = true;    // the National sheet has rows for them (added Dec 2026)
const SHEET_HAS_REGIONAL = true;     // same, for regional-form slots on the Gen 7+ game tabs
const plaSprite = (id) => {
  const file = fileOf(id), hisui = /^\d+$/.test(file) && PLA_HISUI[+file];
  return `${SPRITE_BASE}versions/generation-viii/legends-arceus/${hisui || file}.webp`;
};
// max = highest Dex number the set has. Anything missing falls back to the default sprite.
// smooth = 3D renders (don't use the pixel-art scaling). whiteBg = sprite has a white background.
const SPRITE_SETS = [
  { id: "default", group: "Any tab", name: "Default (modern pixel)", url: defaultSprite, max: 1025 },
  { id: "home", group: "Any tab", name: "Pokémon HOME", url: (id) => `${SPRITE_BASE}other/home/${fileOf(id)}.png`, max: 1025, smooth: true },
  { id: "anim3d", group: "Any tab", name: "Animated 3D (Gen 6+ style)", url: showdown, max: 1025 },

  { id: "rb", group: "Gen 1 games", name: "Red / Blue", url: game("generation-i/red-blue/transparent"), max: 151 },
  { id: "yellow", group: "Gen 1 games", name: "Yellow", url: game("generation-i/yellow/transparent"), max: 151 },
  { id: "yellow-gbc", group: "Gen 1 games", name: "Yellow (Game Boy Color)", url: game("generation-i/yellow/gbc"), max: 151, whiteBg: true },
  { id: "rg-jp", group: "Gen 1 games", name: "Red / Green (Japan)", url: game("generation-i/red-green-japan"), max: 151 },

  { id: "gold", group: "Gen 2 games", name: "Gold", url: game("generation-ii/gold/transparent"), max: 251 },
  { id: "silver", group: "Gen 2 games", name: "Silver", url: game("generation-ii/silver/transparent"), max: 251 },
  { id: "crystal", group: "Gen 2 games", name: "Crystal", url: game("generation-ii/crystal/transparent"), max: 251 },
  { id: "crystal-anim", group: "Gen 2 games", name: "Crystal (animated)", url: game("generation-ii/crystal/animated", "gif"), max: 251 },

  { id: "rs", group: "Gen 3 games", name: "Ruby / Sapphire", url: game("generation-iii/ruby-sapphire"), max: 386 },
  { id: "emerald", group: "Gen 3 games", name: "Emerald", url: game("generation-iii/emerald"), max: 386 },
  { id: "frlg", group: "Gen 3 games", name: "FireRed / LeafGreen", url: game("generation-iii/firered-leafgreen"), max: 386 },

  { id: "dp", group: "Gen 4 games", name: "Diamond / Pearl", url: game("generation-iv/diamond-pearl"), max: 493 },
  { id: "platinum", group: "Gen 4 games", name: "Platinum", url: game("generation-iv/platinum"), max: 493 },
  { id: "hgss", group: "Gen 4 games", name: "HeartGold / SoulSilver", url: game("generation-iv/heartgold-soulsilver"), max: 493 },

  { id: "bw", group: "Gen 5 games", name: "Black / White", url: game("generation-v/black-white"), max: 649 },
  { id: "bw-anim", group: "Gen 5 games", name: "Black / White (animated)", url: game("generation-v/black-white/animated", "gif"), max: 1025 },

  { id: "xy-anim", group: "Gen 6 games", name: "X / Y (animated)", url: showdown, max: 1025 },
  { id: "xy", group: "Gen 6 games", name: "X / Y (still)", url: game("generation-vi/x-y"), max: 721 },
  { id: "oras", group: "Gen 6 games", name: "Omega Ruby / Alpha Sapphire", url: game("generation-vi/omega-ruby-alpha-sapphire"), max: 721 },

  { id: "usum", group: "Gen 7 games", name: "Ultra Sun / Ultra Moon", url: game("generation-vii/ultra-sun-ultra-moon", "gif"), max: 1025 },
  { id: "lgpe", group: "Gen 7 games", name: "Let's Go Pikachu / Eevee", url: game("generation-vii/lets-go-pikachu-lets-go-eevee", "gif"), max: 809 },

  { id: "swsh", group: "Gen 8 games", name: "Sword / Shield", url: game("generation-viii/sword-shield", "webp"), max: 905, smooth: true },
  { id: "bdsp", group: "Gen 8 games", name: "Brilliant Diamond / Shining Pearl", url: game("generation-viii/brilliant-diamond-shining-pearl", "webp"), max: 905, smooth: true },
  { id: "pla", group: "Gen 8 games", name: "Legends: Arceus", url: plaSprite, max: 905, smooth: true },

  { id: "sv", group: "Gen 9 games", name: "Scarlet / Violet", url: game("generation-ix/scarlet-violet", "webp"), max: 1025, smooth: true },
  { id: "za", group: "Gen 9 games", name: "Legends: Z-A", url: game("generation-ix/legends-za", "webp"), max: 1025, smooth: true },
];
// Pictures the sprite collection has under another name, mixed up or missing: set -> { file the app asks for: file to use }.
const SHOW = "other/showdown/", USUM_DIR = "versions/generation-vii/ultra-sun-ultra-moon/", SV_DIR = "versions/generation-ix/scarlet-violet/";
const BW_ANIM = "versions/generation-v/black-white/animated/", FURFROU_BW = BW_ANIM + "676-";
const FIX_3D = {
  925: SHOW + "925-four.gif", 10257: SHOW + "925.gif",                      // 925.gif there is the Family of Three
  10158: SHOW + "25.gif", 10160: "versions/generation-viii/sword-shield/10160.webp",   // both had the wrong cap
  "666-high-plains": SHOW + "666-highplains.gif", "666-poke-ball": SHOW + "666-pokeball.gif", "666-icy-snow": USUM_DIR + "666-icy-snow.gif",
  "676-la-reine": SHOW + "676-lareine.gif", "412-sandy": USUM_DIR + "412-sandy.gif", "412-trash": USUM_DIR + "412-trash.gif",
  "592-female": SHOW + "female/592.gif", "593-female": SHOW + "female/593.gif", "668-female": SHOW + "female/668.gif",
  // These look the same as the normal form (only the stamp underneath differs).
  "854-antique": SHOW + "854.gif", "1012-artisan": SHOW + "1012.gif", "1013-masterpiece": SHOW + "1013.gif",
  "172-spiky-eared": "versions/generation-v/black-white/animated/172-spiky-eared.gif",
};
// No Animated 3D picture at all: use Scarlet/Violet's animation.
for (const n of [990, 991, 992, 993, 994, 995, 1006, 1008, 1010, 1017, 1022, 1023, 1024, 1025, 10273, 10274, 10275]) FIX_3D[n] = `${SV_DIR}${n}.webp`;
// Alcremie is saved without "-sweet" there ("869-ruby-cream-berry").
for (const f of FORM.values()) if (/^869-.*-sweet$/.test(f.file)) FIX_3D[f.file] = `${SHOW}${f.file.replace(/-sweet$/, "")}.gif`;
const HOME_DIR = "other/home/";
const SPRITE_FIX = {
  anim3d: FIX_3D, "xy-anim": FIX_3D,
  home: {
    "592-female": HOME_DIR + "female/592.png", "593-female": HOME_DIR + "female/593.png", "668-female": HOME_DIR + "female/668.png",
    10158: HOME_DIR + "25.png", 10159: HOME_DIR + "133.png",
    "854-antique": HOME_DIR + "854.png", "855-antique": HOME_DIR + "855.png", "1012-artisan": HOME_DIR + "1012.png", "1013-masterpiece": HOME_DIR + "1013.png",
  },
  // Furfrou's trims are saved under each other's names.
  "bw-anim": {
    "676-heart": FURFROU_BW + "kabuki.gif", "676-kabuki": FURFROU_BW + "star.gif", "676-la-reine": FURFROU_BW + "heart.gif",
    "676-matron": FURFROU_BW + "la-reine.gif", "676-star": FURFROU_BW + "matron.gif",
    843: SHOW + "843.gif",   // that file is Sandaconda
    716: BW_ANIM + "716-active.gif", 10159: BW_ANIM + "133.gif", "1012-artisan": BW_ANIM + "1012.gif", "1013-masterpiece": BW_ANIM + "1013.gif",
  },
  // The Original Cap had no cap, Blue-Striped Basculin was red, female Meowstic was the male, Komala didn't move.
  usum: { 10094: SHOW + "10094.gif", 10016: SHOW + "10016.gif", 10025: USUM_DIR + "female/678.gif", 775: SHOW + "775.gif" },
  sv: { 10022: SV_DIR + "10023.webp", 10023: SV_DIR + "10022.webp" },       // Black and White Kyurem are swapped
};
// That folder stops at #802: the rest (and later forms) come from Animated 3D, which looks the same.
for (let n = 803; n <= 1025; n++) SPRITE_FIX.usum[n] = FIX_3D[n] || `${SHOW}${n}.gif`;
for (const f of new Set([...FORM_FILES.anim3d, ...Object.keys(FIX_3D)])) {
  if ((!/^\d+$/.test(f) || +f > 10000) && !FORM_FILES.usum.includes(f)) SPRITE_FIX.usum[f] ??= FIX_3D[f] || `${SHOW}${f}.gif`;
}
for (const f of FEMALE_FILES.anim3d) if (!FEMALE_FILES.usum.includes(f)) SPRITE_FIX.usum[f] = `${SHOW}${f}.gif`;
// Sets that are one game's own Pokédex: on Gen 1–6 tabs these can hide Pokémon not in that game.
const GAME_DEX = new Set(["lgpe", "swsh", "bdsp", "pla", "sv", "za"]);
for (const s of SPRITE_SETS) {
  if (SPRITE_AVAIL[s.id]) s.avail = fromRanges(SPRITE_AVAIL[s.id], 1025);
  s.gameDex = GAME_DEX.has(s.id);
  // Which form sprites the set has (X/Y animated uses the Animated 3D files).
  const files = s.id === "default" ? [...FORM.values()].map((f) => f.file)
    : FORM_FILES[s.id === "xy-anim" ? "anim3d" : s.id] || [];
  s.formFiles = new Set(files);
  s.femaleFiles = new Set(FEMALE_FILES[s.id === "xy-anim" ? "anim3d" : s.id] || []);
  const fix = SPRITE_FIX[s.id];
  if (fix) {
    const plain = s.url;
    s.url = (id) => (fix[fileOf(id)] ? SPRITE_BASE + fix[fileOf(id)] : plain(id));
    for (const f of Object.keys(fix)) {
      if (f.startsWith("female/")) s.femaleFiles.add(f);
      else if (!/^\d+$/.test(f) || +f > 10000) s.formFiles.add(f);
      else s.avail?.add(+f);
    }
  }
  // A female without her own picture looks the same as the male in that set (always so before Gen 4).
  const own = s.url;
  s.url = (id) => own(maleLook(s, id));
}
function maleLook(set, id) {
  const file = String(fileOf(id));
  if (!file.startsWith("female/") || set.femaleFiles.has(file)) return id;
  const male = file.slice(7);
  return +male > 10000 ? [...FORM.values()].find((f) => f.file === male).id : +male;
}
function hasSprite(set, id) {
  if (isLiv(id)) {
    const file = fileOf(id);
    if (file.startsWith("female/")) return set.femaleFiles.has(file) || hasSprite(set, maleLook(set, id));
    // Forms are a number over 10000 or a name ("201-b", "666-polar").
    return !/^\d+$/.test(file) || +file > 10000 ? set.formFiles.has(String(file)) : +file <= set.max && (!set.avail || set.avail.has(+file));
  }
  return isForm(id) ? set.formFiles.has(fileOf(id)) : baseId(id) <= set.max && (!set.avail || set.avail.has(baseId(id)));
}
const sprite = (id, set) => (hasSprite(set, id) ? set.url(id) : defaultSprite(id));
// What each Gen 1–6 tab starts with (each game tab starts with its own game's sprites).
const DEFAULT_SPRITES = { 1: "rb", 2: "crystal", 3: "emerald", 4: "platinum", 5: "bw", 6: "xy-anim", 10: "home", 11: "home" };

// ---------- trackers ----------
// A tracker is one thing you fill in: a Gen 1–6 tab, or one game on a Gen 7–9 tab.
const TRACKERS = [];
for (const living of [false, true]) {
  const pre = living ? "L:" : "";
  for (const g of GENS) {
    // Living Dex tabs are plain generation tabs (only that generation's Pokémon), no game switcher.
    if (GAMES[g.gen] && !living) {
      for (const gm of GAMES[g.gen]) {
        const dex = gm.dex.startsWith("avail:") ? SPRITE_AVAIL[gm.dex.slice(6)] : gm.dex;
        TRACKERS.push({ key: `${pre}${g.gen}:${gm.id}`, g, game: gm, living, ids: [...fromRanges(dex, g.end)].sort((a, b) => a - b) });
      }
    } else {
      TRACKERS.push({ key: `${pre}${g.gen}`, g, living });
    }
  }
}
TRACKERS.push({ key: "homeall", g: HOME_ALL_G, composite: true, living: false });
TRACKERS.push({ key: "L:home", g: HOME_G, living: true });
const REGIONAL_FORM = /\b(Alolan|Galarian|Hisuian|Paldean)\b/;   // regional forms (National Gen 7+ game tabs)
// National HOME's sections, numbered from 1: the Gen 1–6 tabs, then every Gen 7–9 game tracker.
const SECTIONS = TRACKERS.filter((t) => !t.living && !t.g.home && !t.g.homeAll)
  .sort((a, b) => !!a.game?.dlc - !!b.game?.dlc)   // DLC dexes last (stable sort keeps the rest in order)
  .map((t, i) => ({
  n: i + 1, key: t.key,
  label: t.game ? `Gen ${t.g.gen} · ${t.game.short}` : `Gen ${t.g.gen} Dex`,
  ids: t.game ? withForms(t, t.ids, t.g.gen >= 7 && !t.game.dlc ? "regional" : "off") : Array.from({ length: t.g.end }, (_, k) => k + 1),
}));
const SECTION_KEYS = Object.fromEntries(SECTIONS.map((x) => [x.n, x.key]));
const SHOWN = () => TRACKERS.filter((t) => t.living === (dexMode === "living"));   // this side's dexes
const trackerByKey = (key) => TRACKERS.find((t) => t.key === key);

let spriteChoice = readStore(SPRITES_KEY, {});
let gameOnly = readStore(GAME_ONLY_KEY, {});
let gameChoice = readStore(GAME_KEY, {});

function trackerFor(gen, m = dexMode) {
  const pre = prefixOf(m);
  if (gen === HOME_G.gen) return trackerByKey("L:home");
  if (gen === HOME_ALL_G.gen) return trackerByKey("homeall");
  if (!GAMES[gen] || m === "living") return trackerByKey(`${pre}${gen}`);
  return trackerByKey(`${pre}${gen}:${gameChoice[gen]}`) || trackerByKey(`${pre}${gen}:${GAMES[gen][0].id}`);
}
function setFor(t) {
  const id = spriteChoice[t.key] || (t.game ? t.game.sprite : DEFAULT_SPRITES[t.g.gen]);
  return SPRITE_SETS.find((s) => s.id === id) || SPRITE_SETS[0];
}
const isFiltered = (t) => !t.game && !t.composite && !!gameOnly[t.key] && setFor(t).gameDex;
// Forms (Living Dex side only). Each tab picks "all" (forms that existed by that generation),
// "every" (all of its Pokémon's forms, later ones too) or "off". An older saved "new" counts as "all".
const FORMS_KEY = "dexBoxTracker.forms";
let formSettings = readStore(FORMS_KEY, { on: true, gens: {} });
// National Dex Gen 7+ game tabs: just the regional forms that game has (Alolan Raichu next to Raichu...).
const formModeFor = (t) => (!t.living ? (t.game && t.g.gen >= 7 && !t.game.dlc ? "regional" : "off") : formSettings.gens[t.g.gen] || "all");

// Add the forms that belong after each Pokémon.
function withForms(t, ids, mode = formModeFor(t)) {
  if (mode === "off" || t.composite) return ids;
  const gameSet = t.game ? SPRITE_SETS.find((s) => s.id === t.game.sprite) : null;  // the game's own forms
  const filterSet = mode !== "regional" && isFiltered(t) ? setFor(t) : null;
  const out = [];
  for (const id of ids) {
    out.push(id);
    for (const f of FORMS_BY_SPECIES.get(id) || []) {
      if (mode === "regional") {
        if (!REGIONAL_FORM.test(f.name)) continue;
        // Legends: Arceus: these only exist as Hisuian there, and their plain slot already shows that form.
        if (t.game.id === "pla" && PLA_HISUI[id]) continue;
      }
      if (mode !== "every" && f.gen > t.g.gen) continue;      // didn't exist yet in that generation
      if (gameSet && !hasSprite(gameSet, f.id)) continue;      // not in that game
      if (filterSet && !hasSprite(filterSet, f.id)) continue;
      out.push(f.id);
    }
  }
  return out;
}
// The Pokémon a tracker shows, in Dex order.
function targetIds(t) {
  // Living Dex: the LivingForm sheet's list (HOME = all of it, a Gen tab = that generation's part).
  if (t.living) return t.g.home ? LIVING_IDS : LIVING_IDS.filter((id) => genOf(id) === t.g.gen);
  if (t.game) return withForms(t, t.ids);
  if (t.composite) {
    const ids = [];
    for (const sec of SECTIONS) for (const id of sec.ids) ids.push(sec.n * SEC + id);
    return ids;
  }
  const set = setFor(t), filter = isFiltered(t), ids = [];
  // Living Dex generation tabs start at that generation's first Pokémon (HOME has them all).
  const from = t.living && !t.g.home ? t.g.start : 1;
  for (let id = from; id <= t.g.end; id++) if (!filter || hasSprite(set, id)) ids.push(id);
  return withForms(t, ids);
}
// Split into boxes. On the HOME tab every generation starts a new box.
function layoutBoxes(t, ids) {
  if (t.living) {   // the sheet's own HOME boxes (box.num = HOME box number)
    const boxes = [];
    for (const id of ids) {
      const n = livOf(id)[3];
      if (!boxes.length || boxes[boxes.length - 1].num !== n) { const b = []; b.num = n; boxes.push(b); }
      boxes[boxes.length - 1].push(id);
    }
    return boxes;
  }
  const size = t.g.boxSize, boxes = [];
  let box = null, gen = null;
  for (const id of ids) {
    const g = t.g.homeAll ? secOf(id) : genOf(id);
    if (!box || box.length === size || ((t.g.home || t.g.homeAll) && g !== gen)) { box = []; boxes.push(box); }
    box.push(id); gen = g;
  }
  return boxes;
}

// ---------- progress ----------
// Turn saved or backup data into { trackerKey: Set }.
function loadProgress(data) {
  const p = {};
  // Living Dex: one list shared by its Gen tabs and HOME (they show parts of the same sheet).
  const living = data && !Array.isArray(data) && data["L:living"] ? fromRanges(data["L:living"], LIV + LIVING.length) : new Set();
  for (const t of TRACKERS) {
    if (t.composite) continue;
    if (t.living) { p[t.key] = living; continue; }
    const max = 20000;   // Dex numbers, plus form ids (10001+)
    let set = new Set();
    if (Array.isArray(data)) {
      // Oldest format: one shared list. Copy it into every tracker.
      if (!t.living) set = new Set(data.map(Number).filter((n) => n >= 1 && n <= t.g.end));
    } else if (data && typeof data === "object") {
      if (data[t.key] != null) set = fromRanges(data[t.key], max);
      // Before game trackers existed, Gen 7–9 progress was saved under "7"/"8"/"9":
      // give it to that gen's first game.
      else if (!t.living && t.game && t.game === GAMES[t.g.gen][0] && data[t.g.gen] != null) set = fromRanges(data[t.g.gen], max);
    }
    p[t.key] = set;
  }
  // HOME All: one "set" that reads and writes each section's own list, so it stays in sync.
  const listOf = (uid) => p[SECTION_KEYS[secOf(uid)]] || new Set();
  p.homeall = {
    has: (uid) => listOf(uid).has(baseId(uid)),
    add: (uid) => listOf(uid).add(baseId(uid)),
    delete: (uid) => listOf(uid).delete(baseId(uid)),
  };
  // Sun/Moon used to be its own tracker; fold any of its progress into SM/USUM.
  if (data && !Array.isArray(data) && data["7:sm"]) {
    for (const id of fromRanges(data["7:sm"], 809)) p["7:usum"].add(id);
  }
  return p;
}
function exportProgress() {
  const out = {};
  for (const t of TRACKERS) if (!t.composite && !t.living && progress[t.key].size) out[t.key] = toRanges(progress[t.key]);
  const living = progress["L:home"];
  if (living.size) out["L:living"] = toRanges(living);
  return out;
}

let saved = readStore(STORE_KEY, null);
if (saved === null) saved = readStore(OLD_STORE_KEY, {});
let progress = loadProgress(saved);
let currentGen = readStore(TAB_KEY, 1);
if (currentGen === 10 && dexMode === "national") currentGen = 11;
if (currentGen === 11 && dexMode === "living") currentGen = 10;
if (!tabsNow().some((g) => g.gen === currentGen)) currentGen = 1;
let cur = trackerFor(currentGen);     // the tracker on screen
let done = progress[cur.key];         // its progress

const save = () => { writeStore(STORE_KEY, exportProgress()); AutoBackup.schedule(); updateWidget(); };

// Home-screen widgets (Android): hand them the Living and National HOME totals, a second after the last change.
// newPokemon = also pick a fresh random Pokémon for each widget (done when the app opens).
function updateWidget(newPokemon = false) {
  const plugin = window.Capacitor?.Plugins?.ProgressWidget;
  if (!plugin) return;
  updateWidget.wantNew = updateWidget.wantNew || newPokemon;   // a later quick update mustn't cancel a new pick
  clearTimeout(updateWidget.timer);
  updateWidget.timer = setTimeout(async () => {
    newPokemon = updateWidget.wantNew; updateWidget.wantNew = false;
    const living = TRACKERS.find((t) => t.living && t.g.home);
    const national = TRACKERS.find((t) => !t.living && t.g.homeAll) || TRACKERS.find((t) => !t.living && t.g.home);
    const count = (t) => { if (!t) return [0, 0]; const ids = targetIds(t); return [gotOf(t, ids), ids.length]; };
    const [livingGot, livingTotal] = count(living), [nationalGot, nationalTotal] = count(national);
    const time = new Date().toLocaleTimeString([], { hour: "numeric", minute: "2-digit" });
    const data = { livingGot, livingTotal, nationalGot, nationalTotal, foot: `Updated ${time}` };
    if (newPokemon) {
      for (const [side, t] of [["living", living], ["national", national]]) {
        const pick = t && (await widgetPokemon(t));
        if (pick) {
          data[side + "Img"] = pick.img; data[side + "Caption"] = pick.caption;
          data[side + "Color"] = pick.color; data[side + "Ink"] = pick.ink;
        }
      }
    }
    plugin.update(data).catch(() => {});
  }, newPokemon ? 0 : 1000);
}

// A random Pokémon you've caught in this dex, drawn with the sprite from a random game it appears in.
// Returns { img: base64 PNG, caption } or null if nothing could be loaded (or nothing caught yet).
async function widgetPokemon(t) {
  const ids = targetIds(t).filter((id) => progress[t.key].has(id)), games = SPRITE_SETS.filter((s) => s.group !== "Any tab");
  if (!ids.length) return null;
  for (let tries = 0; tries < 8; tries++) {
    const id = ids[Math.floor(Math.random() * ids.length)];
    // Only count games from the generation the Pokémon or form was introduced on.
    const formGen = isLiv(id) ? FORM_GEN_BY_FILE.get(fileOf(id)) || 0 : isForm(id) ? FORM.get(baseId(id)).gen : 0;
    const sets = games.filter((s) => hasSprite(s, id) && +s.group.match(/\d+/)[0] >= Math.max(formGen, genOf(id)));
    if (!sets.length) continue;
    const set = sets[Math.floor(Math.random() * sets.length)];
    try {
      const img = await new Promise((res, rej) => {
        const im = new Image();
        im.crossOrigin = "anonymous";
        im.onload = () => res(im); im.onerror = rej;
        im.src = Offline.src(id, set);
        setTimeout(rej, 8000);
      });
      // Pixel sprites are scaled up by whole steps without blurring; 3D renders are scaled smoothly.
      const S = 192, c = document.createElement("canvas");
      c.width = c.height = S;
      const ctx = c.getContext("2d");
      const k = set.smooth ? S / Math.max(img.naturalWidth, img.naturalHeight)
        : Math.max(1, Math.floor(S / Math.max(img.naturalWidth, img.naturalHeight)));
      ctx.imageSmoothingEnabled = !!set.smooth;
      const w = img.naturalWidth * k, h = img.naturalHeight * k;
      ctx.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
      // The widget takes a random one of the app's color choices for the generation this Pokémon comes from.
      const choices = GEN_COLORS[genOf(id)], color = choices[Math.floor(Math.random() * choices.length)][1];
      return { img: c.toDataURL("image/png").split(",")[1], caption: `#${pad(speciesOf(id))} ${nameOf(id)} · ${set.name}`,
        color, ink: inkFor(color) };
    } catch { /* that sprite didn't load (offline, or blocked) — try another */ }
  }
  return null;
}
const gotOf = (t, ids = targetIds(t)) => ids.filter((id) => progress[t.key].has(id)).length;
const isComplete = (t) => { const ids = targetIds(t); return ids.length > 0 && gotOf(t, ids) === ids.length; };

// ---------- elements ----------
const $ = (id) => document.getElementById(id);
$("formsOnRow").hidden = true;
const tabsEl = $("tabs");
const gameTabsEl = $("gameTabs");
const boxesEl = $("boxes");
const missingEl = $("missingOnly");
const spriteSel = $("spriteSel");

// Build the Sprites menu, grouped by generation.
spriteSel.innerHTML = [...new Set(SPRITE_SETS.map((s) => s.group))].map((grp) =>
  `<optgroup label="${grp}">${SPRITE_SETS.filter((s) => s.group === grp)
    .map((s) => `<option value="${s.id}">${s.name}</option>`).join("")}</optgroup>`
).join("");

// ---------- rendering ----------
function renderTabs() {
  tabsEl.innerHTML = tabsNow().map((g) => {
    const t = trackerFor(g.gen), ids = targetIds(t), got = gotOf(t, ids);
    return `<button class="tab${g.gen === currentGen ? " active" : ""}${got === ids.length ? " complete" : ""}"
      role="tab" data-gen="${g.gen}">${g.label}${got === ids.length ? " ✓" : ""}<small>${got}/${ids.length}</small></button>`;
  }).join("");
  tabsEl.querySelector(".active")?.scrollIntoView({ inline: "center", block: "nearest" });
}

function renderGameTabs() {
  const games = dexMode === "living" ? null : GAMES[currentGen];
  gameTabsEl.hidden = !games;
  if (!games) { gameTabsEl.innerHTML = ""; return; }
  gameTabsEl.innerHTML = games.map((gm) => {
    const t = trackerByKey(`${prefixOf(dexMode)}${currentGen}:${gm.id}`);
    return `<button class="game-tab${t === cur ? " active" : ""}${isComplete(t) ? " complete" : ""}" data-key="${t.key}">
      <span>${gm.name}</span><small>${gotOf(t)}/${targetIds(t).length}</small></button>`;
  }).join("");
}

// "211 boxes · 30 per box" (the old "211 boxes of 30" read like "211 out of 30")
const boxCountText = (n, size) => `${n} ${n === 1 ? "box" : "boxes"} · ${size} per box`;

function renderGen() {
  const t = cur, g = t.g, set = setFor(t), BOX_SIZE = t.living ? 30 : g.boxSize;
  $("undoBar").hidden = true;   // an undo only applies to the screen it came from
  boxesEl.style.setProperty("--cols", t.living ? 6 : g.cols);
  boxesEl.classList.toggle("smooth", !!set.smooth);
  boxesEl.classList.toggle("white-bg", !!set.whiteBg);
  spriteSel.value = set.id;
  renderOfflineBadge();
  // The "hide Pokémon not in this game" switch is only for Gen 1–6 tabs; game tabs already do that.
  $("gameOnlyRow").hidden = !!t.game || !set.gameDex;
  $("gameOnly").checked = !!gameOnly[t.key];
  $("gameOnlyText").textContent = `Only show Pokémon in ${set.name}`;

  const ids = targetIds(t), boxes = layoutBoxes(t, ids);
  let html = "", prev = null;
  boxes.forEach((chunk, b) => {
    const first = chunk[0], last = chunk[chunk.length - 1];
    const got = chunk.filter((id) => done.has(id)).length, size = chunk.length;
    let slots = "";
    for (let i = 0; i < BOX_SIZE; i++) {
      const id = chunk[i];
      if (id === undefined) { slots += `<div class="slot empty"></div>`; continue; }
      const name = nameOf(id), num = speciesOf(id);
      // Tag the first Pokémon of each new generation (HOME boxes already start with one).
      const newGen = !g.home && prev !== null && genOf(prev) !== genOf(id) && secOf(prev) === secOf(id) ? genOf(id) : null;
      prev = id;
      slots += `<button class="slot${done.has(id) ? " done" : ""}${newGen ? " gen-start" : ""}${isForm(id) ? " form" : ""}${variantClass(id)}" data-id="${id}" data-base="${baseId(id)}"
        ${newGen ? `data-gen-label="Gen ${newGen}"` : ""} title="#${pad(num)} ${name}">
        <img src="${Offline.src(id, set)}" data-remote="${sprite(id, set)}" alt="" loading="lazy">
        <span class="num">#${pad(num)}${/ [♂♀]$/.test(name) ? ` ${name.slice(-1)}` : ""}</span><span class="name">${name.replace(/ [♂♀]$/, "")}</span></button>`;
    }
    const range = `#${pad(speciesOf(first))}–#${pad(speciesOf(last))}`;
    html += `<section class="box${got === size ? " full" : ""}">
      <div class="box-head">
        <h3>Box ${chunk.num || b + 1}<span>${g.home ? `Gen ${genOf(first)} · ` : g.homeAll ? `${SECTIONS[secOf(first) - 1].label} · ` : ""}${range}</span></h3>
        <div><span class="count">${got}/${size}</span><button class="box-all">${got === size ? "Clear" : "All"}</button></div>
      </div>
      <div class="grid">${slots}</div></section>`;
  });
  boxesEl.innerHTML = html;
  if (typeof markCatchable === "function") markCatchable();
  if (typeof markGen === "function") markGen();
  window.markExcl?.();
  window.markBadges?.();
  window.markEvo?.();
  renderBoxJump(boxes);
  renderCounts();
}

const PCT_KEY = "dexBoxTracker.pctMode";
$("genPct").addEventListener("click", () => {
  writeStore(PCT_KEY, readStore(PCT_KEY, "done") === "left" ? "done" : "left");
  renderCounts();
});
function renderCounts() {
  const t = cur, g = t.g, ids = targetIds(t), got = gotOf(t, ids);
  const scope = t.game ? "Pokémon in this game" : isFiltered(t) ? `in ${setFor(t).name}` : g.home ? "new box each generation"
    : g.homeAll ? "Gen 1–6 dexes + each game, in new boxes" : t.living ? `${g.region} only` : regionsUpTo(g);
  const forms = ids.filter(isForm).length;
  $("genTitle").textContent = t.game ? `Gen ${g.gen} · ${t.game.name}` : g.home ? "Pokémon HOME"
    : g.homeAll ? "Pokémon HOME" : `Gen ${g.gen} ${t.living ? "Living" : "National"} Dex`;
  $("genSub").textContent = `${got} / ${ids.length} done${forms ? ` (${forms} forms)` : ""} · ${scope} · ${boxCountText(layoutBoxes(t, ids).length, t.living ? 30 : g.boxSize)}`;
  $("genFill").style.width = `${ids.length ? (got / ids.length) * 100 : 0}%`;
  // Percentage next to the bar: tap it to switch between done and left.
  const pctDone = ids.length ? Math.floor((got / ids.length) * 1000) / 10 : 0;
  const left = readStore(PCT_KEY, "done") === "left";
  $("genPct").textContent = left ? `${got === ids.length ? 0 : Math.max(0.1, Math.round((100 - pctDone) * 10) / 10)}% left` : `${pctDone}% done`;
  const shown = SHOWN(), finished = shown.filter(isComplete).length;
  $("overallText").textContent = `${finished} / ${shown.length} dexes complete`;
  $("overallFill").style.width = `${(finished / shown.length) * 100}%`;
}

// Hidden by Catchable only, this gen's Pokémon only, Exclusives or Can evolve / breed now.
const filteredOut = (s) => s.classList.contains("noevo") || s.classList.contains("uncatch") || s.classList.contains("offgen") || s.classList.contains("offver");
// Nothing on screen with these filters: say so instead of leaving it blank. Worked out once after a batch of changes.
function markEmpty() {
  clearTimeout(markEmpty.timer);
  markEmpty.timer = setTimeout(() => {
    const has = (c) => document.body.classList.contains(c), on = ["missing-only", "catch-only", "gen-only", "excl-only", "evo-only", "breed-only"].filter(has);
    const seen = (s) => s.classList.contains("peek") || (!filteredOut(s) && !(has("missing-only") && s.classList.contains("done") && !s.classList.contains("keep")));
    const none = on.length > 0 && ![...boxesEl.querySelectorAll(".slot[data-id]")].some(seen);
    boxesEl.classList.toggle("nothing", none);
    if (none) boxesEl.dataset.empty = on.length > 1 ? "Nothing matches these filters" : { "missing-only": "Nothing missing here 🎉", "catch-only": "Nothing catchable here",
      "gen-only": "Nothing from this generation here", "excl-only": "No version exclusives here", "evo-only": "Nothing can evolve right now", "breed-only": "Nothing can be bred right now" }[on[0]];
  }, 0);
}
function updateBox(boxEl) {
  markEmpty();
  const slots = [...boxEl.querySelectorAll(".slot[data-id]")];
  const got = slots.filter((s) => done.has(+s.dataset.id)).length, size = slots.length;
  boxEl.classList.toggle("full", got === size);
  // Catchable only + Missing only: nothing left here that can be caught.
  boxEl.classList.toggle("catch-full", slots.every((s) => filteredOut(s) || done.has(+s.dataset.id)));
  boxEl.classList.toggle("all-off", slots.every(filteredOut));   // every Pokémon here is hidden by some filter
  boxEl.querySelector(".count").textContent = `${got}/${size}`;
  const seen = slots.filter((s) => !filteredOut(s));   // the All button only covers these
  boxEl.querySelector(".box-all").textContent = seen.every((s) => done.has(+s.dataset.id)) ? "Clear" : "All";
}

function afterChange(boxEl) {
  save();
  boxEl.classList.add("keep");   // with "Missing only" on, a box you just finished stays until you leave the screen
  updateBox(boxEl);
  window.markEvo?.();   // its evolution may have become possible (or not any more)
  renderCounts();
  const ids = targetIds(cur), got = gotOf(cur, ids);
  const tab = tabsEl.querySelector(".active");
  tab.classList.toggle("complete", got === ids.length);
  tab.querySelector("small").textContent = `${got}/${ids.length}`;
  const gt = gameTabsEl.querySelector(".game-tab.active");
  if (gt) {
    gt.classList.toggle("complete", got === ids.length);
    gt.querySelector("small").textContent = `${got}/${ids.length}`;
  }
}

// ---------- generation colors ----------
// Each generation's version colors (its games, including remakes released in that gen).
// The first one is the default. The header, tabs and buttons use the chosen color.
const GEN_COLORS = {
  1: [["Red", "#d63c3c"], ["Blue", "#2f63c9"], ["Yellow", "#f2c12e"], ["Green", "#3a9d4a"]],
  2: [["Gold", "#c9a227"], ["Silver", "#9aa5b1"], ["Crystal", "#3fb0c9"]],
  3: [["Ruby", "#c0223b"], ["Sapphire", "#2550b8"], ["Emerald", "#1e9e63"], ["FireRed", "#e2542a"], ["LeafGreen", "#5fa832"]],
  4: [["Diamond", "#4f86d9"], ["Pearl", "#d98fb0"], ["Platinum", "#8c9099"], ["HeartGold", "#d4a62a"], ["SoulSilver", "#a7b2bf"]],
  5: [["Black", "#25272c"], ["White", "#f1f1f3"]],
  6: [["X", "#1e88c8"], ["Y", "#d23c4b"], ["Omega Ruby", "#b5202e"], ["Alpha Sapphire", "#1f4fa8"]],
  7: [["Sun", "#ef7d2d"], ["Moon", "#5a4fcf"], ["Ultra Sun", "#f05a1d"], ["Ultra Moon", "#7b3bd1"], ["Let's Go Pikachu", "#f2c12e"], ["Let's Go Eevee", "#a8703c"]],
  8: [["Sword", "#2a9fd0"], ["Shield", "#c2185b"], ["Brilliant Diamond", "#3d7ee0"], ["Shining Pearl", "#e08fb2"], ["Legends: Arceus", "#b89a5a"]],
  9: [["Scarlet", "#d6392f"], ["Violet", "#7b3fb8"], ["Legends: Z-A", "#2fa37a"]],
  10: [["HOME teal", "#1fa9a4"], ["HOME navy", "#27407f"]],
  11: [["HOME teal", "#1fa9a4"], ["HOME navy", "#27407f"]],
};
const COLORS_KEY = "dexBoxTracker.colors";
let colorSettings = readStore(COLORS_KEY, { on: true, gens: {} });
// The saved choice is a version name (e.g. "Yellow"); anything else falls back to the first one.
const genColor = (gen) => { if (gen === 10) gen = 11;   // both HOME tabs share a color
  return (GEN_COLORS[gen].find(([name]) => name === colorSettings.gens[gen]) || GEN_COLORS[gen][0])[1]; };
// Light colors (Yellow, White, Silver...) need dark text on top of them.
function inkFor(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b > 0.4 ? "#1f1d1a" : "#ffffff";
}

function luminance(hex) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}
function applyColor() {
  const root = document.documentElement.style;
  const meta = document.querySelector('meta[name="theme-color"]');
  let c = "#d63c3c";
  if (colorSettings.on) {
    c = genColor(currentGen);
    root.setProperty("--accent", c);
    root.setProperty("--on-accent", inkFor(c));
  } else {
    root.removeProperty("--accent");
    root.removeProperty("--on-accent");
  }
  meta.content = c;
  // The progress bar under the sprites uses the tab's color too; very dark colors (Black) are lightened
  // on the dark theme and very light ones (White) darkened on the light theme so the bar stays visible.
  const dark = matchMedia("(prefers-color-scheme: dark)").matches, lum = luminance(c);
  root.setProperty("--bar-fill", dark && lum < 0.05 ? `color-mix(in srgb, ${c} 45%, #fff)`
    : !dark && lum > 0.75 ? `color-mix(in srgb, ${c} 55%, #000)` : c);
  // The phone's status bar sits on top of the colored header: make its clock/icons dark on light colors.
  if (SystemBars) {
    SystemBars.setStyle({ style: inkFor(c) === "#ffffff" ? "DARK" : "LIGHT", bar: "StatusBar" }).catch(() => {});
  }
}
const SystemBars = window.Capacitor?.isNativePlatform?.()
  ? (window.Capacitor.Plugins?.SystemBars || window.Capacitor.registerPlugin("SystemBars")) : null;

function renderColorList() {
  $("genColorsOn").checked = colorSettings.on;
  $("colorList").classList.toggle("off", !colorSettings.on);
  $("colorList").innerHTML = [...GENS, HOME_ALL_G].map((g) => {
    const chosen = genColor(g.gen);
    return `<div class="color-gen"><h4>${g.label} · ${g.region}</h4><div class="swatches">${
      GEN_COLORS[g.gen].map(([name, hex]) =>
        `<button class="swatch${hex === chosen ? " selected" : ""}" data-gen="${g.gen}" data-name="${name}"
          style="--c:${hex};--ink:${inkFor(hex)}"><i></i>${name}</button>`).join("")
    }</div></div>`;
  }).join("");
}
const saveColors = () => writeStore(COLORS_KEY, colorSettings);

$("genColorsOn").addEventListener("change", (e) => {
  colorSettings.on = e.target.checked;
  saveColors(); renderColorList(); applyColor();
});
$("colorList").addEventListener("click", (e) => {
  const s = e.target.closest(".swatch");
  if (!s) return;
  colorSettings.gens[s.dataset.gen] = s.dataset.name;
  saveColors(); renderColorList(); applyColor();
});
$("resetColors").addEventListener("click", () => {
  colorSettings.gens = {};
  saveColors(); renderColorList(); applyColor();
  toast("Colors reset");
});

// Backup / Colors / Offline tabs inside the menu
function showMenuPanel(panelId) {
  document.querySelectorAll(".menu-tab").forEach((x) => x.classList.toggle("active", x.dataset.panel === panelId));
  document.querySelectorAll(".menu-panel").forEach((p) => (p.hidden = p.id !== panelId));
  if (panelId === "offlinePanel") renderOffline();
  if (panelId === "syncPanel") SheetSync.renderPanel();
  if (panelId === "statsPanel") renderStats();
  if (panelId === "formsPanel") renderForms();
  if (panelId === "backupPanel") renderAutoBackups();
}
document.querySelector(".menu-tabs").addEventListener("click", (e) => {
  const b = e.target.closest(".menu-tab");
  if (b) showMenuPanel(b.dataset.panel);
});

// ---------- offline sprites ----------
const fmtMB = (mb) => mb >= 1000 ? `${(mb / 1000).toFixed(1)} GB` : mb >= 1 ? `${Math.round(mb)} MB` : "under 1 MB";

function renderOfflineBadge() {
  const set = setFor(cur), b = $("offlineBadge"), job = Offline.job();
  if (job?.setId === set.id) b.textContent = `⬇ ${Math.floor((job.done / job.total) * 100)}%`;
  else if (Offline.isReady(set.id)) b.textContent = "✓ Offline";
  else b.textContent = "⬇ Save";
  b.classList.toggle("saved", Offline.isReady(set.id));
}
$("offlineBadge").addEventListener("click", () => {
  $("backupText").value = JSON.stringify(exportProgress());
  renderColorList();
  $("menu").showModal();
  showMenuPanel("offlinePanel");
});

function renderOffline() {
  const job = Offline.job();
  const jobEl = $("offlineJob");
  jobEl.hidden = !job;
  if (job) {
    const name = SPRITE_SETS.find((s) => s.id === job.setId).name;
    jobEl.innerHTML = `Downloading <b>${name}</b> · ${job.done} / ${job.total}${job.failed ? ` · ${job.failed} failed` : ""}
      <div class="bar"><span style="width:${(job.done / job.total) * 100}%"></span></div>
      <button id="cancelDownload">Stop</button>`;
  }
  const missing = SPRITE_SETS.filter((s) => !Offline.isReady(s.id));
  const leftMB = missing.reduce((a, s) => a + (Offline.SIZE_MB[s.id] || 0), 0);
  $("downloadAll").textContent = missing.length ? `Download all (about ${fmtMB(leftMB)})` : "Everything is downloaded ✓";
  $("downloadAll").disabled = !missing.length;

  $("offlineList").innerHTML = [...new Set(SPRITE_SETS.map((s) => s.group))].map((grp) =>
    `<h4>${grp}</h4>` + SPRITE_SETS.filter((s) => s.group === grp).map((s) => {
      const st = Offline.status(s.id), running = job?.setId === s.id, queued = Offline.queued(s.id);
      let line = `<small>${fmtMB(Offline.SIZE_MB[s.id] || 0)}</small>`, btn = `<button data-dl="${s.id}">Download</button>`;
      if (running) { line = `<small>Downloading… ${job.done} / ${job.total}</small>`; btn = ""; }
      else if (queued) { line = `<small>Waiting…</small>`; btn = ""; }
      else if (st?.ok) { line = `<small class="ok">✓ Saved · ${st.files} sprites</small>`; btn = `<button data-del="${s.id}">Delete</button>`; }
      else if (st) { line = `<small>${st.failed} didn't download · tap to retry</small>`; btn = `<button data-dl="${s.id}">Retry</button>`; }
      return `<div class="off-row"><div class="info">${s.name}${line}</div>${btn}</div>`;
    }).join("")
  ).join("");
}

$("offlinePanel").addEventListener("click", async (e) => {
  const dl = e.target.closest("[data-dl]"), del = e.target.closest("[data-del]");
  if (e.target.id === "cancelDownload") Offline.cancel();
  else if (e.target.id === "downloadAll") {
    if (confirm("Download every sprite set? This is a lot of data, so use Wi-Fi.")) Offline.downloadAll();
  } else if (dl) Offline.download(dl.dataset.dl);
  else if (del) {
    const name = SPRITE_SETS.find((s) => s.id === del.dataset.del).name;
    if (confirm(`Delete the saved ${name} sprites from this phone? You can download them again later.`)) {
      await Offline.remove(del.dataset.del);
      renderGen();
    }
  }
});

let lastReadyCurrent = null;
Offline.onChange(() => {
  if (!$("offlinePanel").hidden && $("menu").open) renderOffline();
  renderOfflineBadge();
  // When the set on screen finishes downloading, switch its pictures to the saved copies.
  const nowReady = Offline.isReady(setFor(cur).id);
  if (lastReadyCurrent === false && nowReady) renderGen();
  lastReadyCurrent = nowReady;
});
Offline.ready.then(() => { if (Offline.native) renderGen(); });

// ---------- search & jump to box ----------
let boxOfId = new Map();   // id -> box number on the current screen
const headerEl = document.querySelector(".top");
const setHeaderHeight = () => document.documentElement.style.setProperty("--header-h", `${headerEl.offsetHeight}px`);
window.addEventListener("resize", setHeaderHeight);

function renderBoxJump(boxes) {
  boxOfId = new Map();
  let html = `<option value="">Box…</option>`;
  boxes.forEach((chunk, b) => {
    const num = chunk.num || b + 1;
    for (const id of chunk) { boxOfId.set(id, num); if (!isLiv(id) && !boxOfId.has(baseId(id))) boxOfId.set(baseId(id), num); }
    html += `<option value="${b}">Box ${num} · ${nameOf(chunk[0])} – ${nameOf(chunk[chunk.length - 1])}</option>`;
  });
  $("boxJump").innerHTML = html;
}
$("boxJump").addEventListener("change", (e) => {
  const box = boxesEl.querySelectorAll(".box")[+e.target.value];
  e.target.value = "";
  if (!box) return;
  box.classList.add("keep");   // show it even if "Missing only" is hiding finished boxes
  setHeaderHeight();
  box.scrollIntoView({ behavior: "smooth", block: "start" });
});

function goToPokemon(id) {
  closeSearch();
  const slot = boxesEl.querySelector(`.slot[data-id="${id}"]`) || boxesEl.querySelector(`.slot[data-base="${id}"]`);
  if (!slot) return;
  slot.closest(".box")?.classList.add("keep");
  boxesEl.querySelectorAll(".slot.peek").forEach((x) => x.classList.remove("peek"));
  // Hidden by a filter: show it only while it's highlighted, so it doesn't look like part of the filtered list.
  if (filteredOut(slot) || (document.body.classList.contains("missing-only") && slot.matches(".done:not(.keep)"))) {
    slot.classList.add("peek");
    toast(`${nameOf(id)} is hidden by your filters. Showing it for a moment.`);
  }
  setHeaderHeight();
  slot.scrollIntoView({ behavior: "smooth", block: "center" });
  // Highlight the box it lands on: a bright pulsing outline that stays a few seconds (or until the next search).
  boxesEl.querySelectorAll(".slot.found").forEach((x) => x.classList.remove("found"));
  void slot.offsetWidth;   // restart the animation
  slot.classList.add("found");
  clearTimeout(goToPokemon.timer);
  goToPokemon.timer = setTimeout(() => { slot.classList.remove("found", "peek"); markEmpty(); }, 6000);
  markEmpty();
}

function runSearch() {
  const q = $("searchInput").value.trim().toLowerCase().replace(/^#/, "");
  const out = $("searchResults");
  if (!q) { out.innerHTML = ""; return; }
  const here = cur.living ? targetIds(cur) : [...new Set(targetIds(cur).map(baseId))], inHere = new Set(here);
  const num = /^\d+$/.test(q) ? +q : null;
  // Everything we know a name for: this screen's Pokémon first, then the rest of the Dex.
  const pool = cur.living ? here : [...here, ...ALL_IDS.filter((id) => !inHere.has(id))];
  const hits = [];
  for (const id of pool) {
    const name = nameOf(id).toLowerCase();
    const species = speciesOf(id);
    let score = -1;
    if (num !== null) { if (species === num) score = id === num ? 0 : 1; }
    else if (name.startsWith(q)) score = 0;
    else if (name.includes(q)) score = 1;
    if (score >= 0) hits.push({ id, score: score + (inHere.has(id) ? 0 : 10) });
    if (hits.length > 200) break;
  }
  hits.sort((a, b) => a.score - b.score || speciesOf(a.id) - speciesOf(b.id));
  const set = setFor(cur);
  out.innerHTML = hits.slice(0, 15).map(({ id }) => {
    const where = inHere.has(id) ? `Box ${boxOfId.get(id)}` : "not in this dex";
    return `<button data-go="${id}" ${inHere.has(id) ? "" : "disabled"}>
      <img src="${Offline.src(id, set)}" alt="" loading="lazy" onerror="this.onerror=null;this.src='${defaultSprite(id)}'">
      <span>#${pad(speciesOf(id))} ${nameOf(id)} ${done.has(id) ? '<span class="done-mark">✓</span>' : ""}</span>
      <span class="where">${where}</span></button>`;
  }).join("") || `<button disabled>No Pokémon found</button>`;
}
function openSearch() {
  $("searchBar").hidden = false;
  $("searchInput").value = "";
  $("searchResults").innerHTML = "";
  setHeaderHeight();
  $("searchInput").focus();
}
function closeSearch() {
  $("searchBar").hidden = true;
  $("searchInput").blur();
  setHeaderHeight();
}
$("searchBtn").addEventListener("click", () => ($("searchBar").hidden ? openSearch() : closeSearch()));
$("searchInput").addEventListener("input", runSearch);
$("searchInput").addEventListener("keydown", (e) => {
  if (e.key === "Escape") closeSearch();
  if (e.key === "Enter") $("searchResults").querySelector("button[data-go]")?.click();
});
$("searchResults").addEventListener("click", (e) => {
  const b = e.target.closest("button[data-go]");
  if (b) goToPokemon(+b.dataset.go);
});

// ---------- National / Living switch ----------
function renderModeSwitch() {
  document.querySelectorAll(".mode-btn").forEach((b) => b.classList.toggle("active", b.dataset.mode === dexMode));
  document.body.classList.toggle("living", dexMode === "living");
  // Forms only exist on the Living Dex side.
  if (typeof SheetSync !== "undefined") SheetSync.render();
  // Forms now come from the LivingForm sheet, so there's no Forms setting.
  document.querySelector('.menu-tab[data-panel="formsPanel"]').hidden = true;
}
$("modeSwitch").addEventListener("click", (e) => {
  const b = e.target.closest(".mode-btn");
  if (!b || b.dataset.mode === dexMode) return;
  dexMode = b.dataset.mode;
  localStorage.setItem(MODE_KEY, dexMode);
  if (currentGen === 10 || currentGen === 11) currentGen = dexMode === "living" ? 10 : 11;
  writeStore(TAB_KEY, currentGen);
  renderModeSwitch();
  showTracker(trackerFor(currentGen));
  window.scrollTo({ top: 0 });
});

function showTracker(t) {
  cur = t;
  done = progress[t.key];
  if (typeof applyMissing === "function") applyMissing();   // each tab has its own "Missing only"
  if (typeof applyCatch === "function") applyCatch();
  if (typeof applyGen === "function") applyGen();
  window.applyExcl?.();
  window.applyEvo?.();
  applyColor();
  renderTabs();
  renderGameTabs();
  renderGen();
}

// ---------- interactions ----------
tabsEl.addEventListener("click", (e) => {
  const tab = e.target.closest(".tab");
  if (!tab) return;
  currentGen = +tab.dataset.gen;
  writeStore(TAB_KEY, currentGen);
  showTracker(trackerFor(currentGen));
  window.scrollTo({ top: 0 });
});

gameTabsEl.addEventListener("click", (e) => {
  const b = e.target.closest(".game-tab");
  if (!b) return;
  const t = trackerByKey(b.dataset.key);
  gameChoice[currentGen] = t.game.id;
  writeStore(GAME_KEY, gameChoice);
  showTracker(t);
});

spriteSel.addEventListener("change", () => {
  spriteChoice[cur.key] = spriteSel.value;
  writeStore(SPRITES_KEY, spriteChoice);
  showTracker(cur);
});

$("gameOnly").addEventListener("change", (e) => {
  gameOnly[cur.key] = e.target.checked;
  writeStore(GAME_ONLY_KEY, gameOnly);
  showTracker(cur);
});

// If a picture won't load: first try it online (in case a saved copy is missing),
// then fall back to the default sprite.
boxesEl.addEventListener("error", (e) => {
  const img = e.target;
  if (img.tagName !== "IMG") return;
  if (!img.dataset.triedRemote && img.dataset.remote && img.src !== img.dataset.remote) {
    img.dataset.triedRemote = "1";
    img.src = img.dataset.remote;
    return;
  }
  if (img.dataset.fellBack) return;
  img.dataset.fellBack = "1";
  img.classList.add("fallback");
  img.src = defaultSprite(+img.closest(".slot").dataset.id);
}, true);

boxesEl.addEventListener("click", (e) => {
  if (Hold.fired) { Hold.fired = false; return; }   // that tap was a long press (details), not a toggle
  const boxEl = e.target.closest(".box");
  const slot = e.target.closest(".slot[data-id]");
  if (slot) {
    const id = +slot.dataset.id;
    Undo.remember([id], `${done.has(id) ? "Unmarked" : "Caught"} ${nameOf(id)}`);
    done.has(id) ? done.delete(id) : done.add(id);
    slot.classList.toggle("done", done.has(id));
    slot.classList.add("keep");   // with "Missing only" on, stays visible until Missing only is switched off and on again
    if (navigator.vibrate) navigator.vibrate(10);
    afterChange(boxEl);
    SheetSync.queue(cur, [id]);
    return;
  }
  if (e.target.closest(".box-all")) {
    const slots = [...boxEl.querySelectorAll(".slot[data-id]")].filter((s) => !filteredOut(s));   // never touch hidden Pokémon
    if (!slots.length) return;
    const allDone = slots.every((s) => done.has(+s.dataset.id));
    Undo.remember(slots.map((s) => +s.dataset.id), `${boxEl.querySelector("h3").firstChild.textContent} ${allDone ? "cleared" : "all caught"}`);
    for (const s of slots) {
      allDone ? done.delete(+s.dataset.id) : done.add(+s.dataset.id);
      s.classList.toggle("done", !allDone);
      s.classList.add("keep");
    }
    afterChange(boxEl);
    SheetSync.queue(cur, slots.map((s) => +s.dataset.id));
  }
});

// Mark caught from a Pokémon's details (handy from "Where to go next", far from its box).
// Only for Pokémon in the tab you're on, since that's the list it's marked in.
function caughtBtn(id) {
  if (!targetIds(cur).includes(id)) return "";
  const on = done.has(id);
  return `<button class="det-caught${on ? " on" : ""}" data-id="${id}">${on ? "✓ Caught · tap to unmark" : "○ Mark as caught"}</button>`;
}
function toggleCaught(id) {
  Undo.remember([id], `${done.has(id) ? "Unmarked" : "Caught"} ${nameOf(id)}`);
  done.has(id) ? done.delete(id) : done.add(id);
  const slot = boxesEl.querySelector(`.slot[data-id="${id}"]`);
  if (slot) { slot.classList.toggle("done", done.has(id)); slot.classList.add("keep"); afterChange(slot.closest(".box")); }
  else { save(); renderCounts(); }
  if (navigator.vibrate) navigator.vibrate(10);
  SheetSync.queue(cur, [id]);
}

// ---------- undo the last tap ----------
const Undo = {
  last: null,
  remember(ids, text) {
    this.last = { tracker: cur, before: ids.map((id) => [id, done.has(id)]) };
    $("undoText").textContent = text;
    $("undoBar").hidden = false;
    clearTimeout(this.timer);
    this.timer = setTimeout(() => this.hide(), 5000);
  },
  hide() { $("undoBar").hidden = true; this.last = null; },
  run() {
    const l = this.last;
    this.hide();
    if (!l || l.tracker !== cur) return;
    const boxes = new Set();
    for (const [id, was] of l.before) {
      was ? done.add(id) : done.delete(id);
      const s = boxesEl.querySelector(`.slot[data-id="${id}"]`);
      if (s) { s.classList.toggle("done", was); s.classList.add("keep"); boxes.add(s.closest(".box")); }
    }
    boxes.forEach((b) => afterChange(b));
    SheetSync.queue(cur, l.before.map(([id]) => id));
    toast("Undone");
  },
};
$("undoBtn").addEventListener("click", () => Undo.run());

// ---------- hold a Pokémon for details ----------
const Hold = { timer: 0, fired: false, x: 0, y: 0 };
boxesEl.addEventListener("pointerdown", (e) => {
  const slot = e.target.closest(".slot[data-id]");
  if (!slot) return;
  Hold.fired = false; Hold.x = e.clientX; Hold.y = e.clientY;
  clearTimeout(Hold.timer);
  Hold.timer = setTimeout(() => {
    Hold.fired = true;
    if (navigator.vibrate) navigator.vibrate(25);
    showDetails(+slot.dataset.id);
  }, 450);
});
const cancelHold = () => clearTimeout(Hold.timer);
boxesEl.addEventListener("pointerup", cancelHold);
boxesEl.addEventListener("pointercancel", cancelHold);
boxesEl.addEventListener("pointermove", (e) => {
  if (Math.abs(e.clientX - Hold.x) > 10 || Math.abs(e.clientY - Hold.y) > 10) cancelHold();
});
boxesEl.addEventListener("contextmenu", (e) => { if (e.target.closest(".slot")) e.preventDefault(); });

const TYPE_COLORS = { Normal: "#9fa19f", Fire: "#e62829", Water: "#2980ef", Electric: "#fac000", Grass: "#3fa129",
  Ice: "#3dcef3", Fighting: "#ff8000", Poison: "#9141cb", Ground: "#915121", Flying: "#81b9ef", Psychic: "#ef4179",
  Bug: "#91a119", Rock: "#afa981", Ghost: "#704170", Dragon: "#5060e1", Dark: "#624d4e", Steel: "#60a1b8", Fairy: "#ef70ef" };
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);

function showDetails(id) {
  const sp = speciesOf(id), info = DETAILS.sp[sp] || {}, base = POKEMON[sp - 1];
  const file = String(fileOf(id)).replace(/^female\//, "");
  const types = DETAILS.types[/^\d+$/.test(file) ? file : sp] || DETAILS.types[sp] || [];
  const nameLink = (s) => `<button class="det-link" data-sp="${s}">${esc(POKEMON[s - 1])}</button>`;
  let html = `<div class="det-head"><img src="${Offline.src(id, setFor(cur))}" alt="">
    <div><small>#${pad(sp)}</small><h3>${esc(nameOf(id))}</h3>
    <div class="det-types">${types.map((t) => `<span style="background:${TYPE_COLORS[t] || "#888"}">${t}</span>`).join("")}</div>${
    window.tagsHtml ? window.tagsHtml(id) : ""}${caughtBtn(id)}</div></div>`;
  if (info.f) {
    // "[Alola]"-style methods belong to that regional form; the regular one uses the untagged ones.
    const region = { Alolan: "Alola", Galarian: "Galar", Hisuian: "Hisui", Paldean: "Paldea" }[nameOf(id).split(" ")[0]];
    const tagged = info.e.filter((c) => region && c.includes(`[${region}]`));
    const shown = tagged.length ? tagged : info.e.filter((c) => !/\[(Alola|Galar|Hisui|Paldea)\]/.test(c));
    html += `<h4>Evolves from ${nameLink(info.f)}</h4><ul>${(shown.length ? shown : info.e)
      .map((c) => `<li>${esc(c.replace(/ \[\w+\]/, ""))}</li>`).join("")}</ul>`;
  }
  const next = Object.entries(DETAILS.sp).filter(([, v]) => v.f === sp);
  if (next.length) {
    html += `<h4>Evolves into</h4>` + next.map(([s, v]) =>
      `<div class="det-evo">${nameLink(+s)}<ul>${v.e.map((c) => `<li>${esc(c.replace(/ \[(\w+)\]/, " in $1 → regional form"))}</li>`).join("")}</ul></div>`).join("");
  }
  if (!info.f && !next.length) html += `<h4>Evolution</h4><p class="det-none">Doesn't evolve.</p>`;
  if (info.d) {
    html += `<h4>Regional Dex</h4><div class="det-dex">${info.d.map(([n, num]) => `<span>${esc(n)} <b>#${pad(num)}</b></span>`).join("")}</div>`;
  }
  html += `<h4>Where to catch</h4><div id="detLocsWrap"><div id="detLocs" class="det-none">Loading…</div></div>`;
  const slug = base.toLowerCase().replace("♀", "-f").replace("♂", "-m").normalize("NFD").replace(/[̀-ͯ]/g, "")
    .replace(/[.':]/g, "").replace(/\s+/g, "-");
  html += `<div class="det-links">
    <a href="https://bulbapedia.bulbagarden.net/wiki/${encodeURIComponent(base.replace(/ /g, "_"))}_(Pok%C3%A9mon)" target="_blank" rel="noopener">Bulbapedia</a>
    <a href="https://pokemondb.net/pokedex/${slug}" target="_blank" rel="noopener">Pokémon Database</a></div>`;
  $("detailsBody").innerHTML = html;
  $("details").hidden = false;
  nextCard().scrollTop = 0;   // the card remembers its old scroll otherwise
  loadLocations().then(() => { const el = $("detLocs"); if (el) el.outerHTML = locationsHtml(id); })
    .catch(() => { const el = $("detLocs"); if (el) el.textContent = "Couldn't load catch locations."; });
}

// ---------- catch locations ----------
// locations.js is big (~1 MB), so it's only loaded the first time details are opened.
let locationsLoading = null;
function loadLocations() {
  if (typeof LOCATIONS !== "undefined") return Promise.resolve();
  return (locationsLoading ||= new Promise((ok, fail) => {
    const s = document.createElement("script");
    // "?v=": bump when locations.js changes format (browsers cache it).
    s.src = "locations.js?v=15"; s.onload = ok; s.onerror = () => { locationsLoading = null; fail(); };
    document.head.appendChild(s);
  }));
}
// A location's colored bar: the color of each version it's in, split evenly (half and half, thirds...).
function versionBar(vs) {
  const cols = vs.map((i) => LOCATIONS.versions[i][1]);
  if (!cols.length) return "";
  const stops = (dir, alpha) => `linear-gradient(${dir}, ${cols.map((c, k) => {
    const col = alpha ? `color-mix(in srgb, ${c} ${alpha}%, transparent)` : c;
    return `${col} ${(k * 100) / cols.length}% ${((k + 1) * 100) / cols.length}%`;
  }).join(", ")})`;
  return `--bar:${stops("to bottom", 0)};--tint:${stops("90deg", 22)}`;
}
const BEST_ODDS_KEY = "dexBoxTracker.bestOdds", UNDER_KEY = "dexBoxTracker.underLevel";
// The level this Pokémon evolves at from its previous stage (0 if it doesn't evolve by level).
// Regional forms use their region's method ("[Alola]"), others the untagged ones.
function evolveLevel(id) {
  const info = DETAILS.sp[speciesOf(id)];
  if (!info || !info.f) return 0;
  const region = { Alolan: "Alola", Galarian: "Galar", Hisuian: "Hisui", Paldean: "Paldea" }[nameOf(id).split(" ")[0]];
  const tagged = info.e.filter((c) => region && c.includes(`[${region}]`));
  const conds = tagged.length ? tagged : info.e.filter((c) => !/\[(Alola|Galar|Hisui|Paldea)\]/.test(c));
  const lvls = conds.map((c) => c.match(/^Level (\d+)/)).filter(Boolean).map((m) => +m[1]);
  return lvls.length ? Math.min(...lvls) : 0;
}
$("details").addEventListener("change", (e) => {
  if (e.target.id !== "bestOdds" && e.target.id !== "underLevel") return;
  writeStore(e.target.id === "bestOdds" ? BEST_ODDS_KEY : UNDER_KEY, e.target.checked);
  const id = +e.target.dataset.id, wrap = $("detLocsWrap");
  if (wrap) wrap.innerHTML = locationsHtml(id);
});
const NO_LOC_DATA = {};   // game tabs without catch data, id -> name (none right now)
// Which location-data games each game tab uses: Sword/Shield's and Scarlet/Violet's tabs cover their DLC areas too.
const locGameMatch = (tabGame, dataGame) => dataGame === tabGame || (tabGame === "swsh" && (dataGame === "ioa" || dataGame === "ct"))
  || (tabGame === "sv" && (dataGame === "kitakami" || dataGame === "blueberry")) || (tabGame === "za" && dataGame === "megadim");
// National side: only the games of the tab you're on (Gen 1 tab → Red/Blue/Yellow; a game tab → that game).
// Living Dex side: every game.
// Baby Pokémon: what to breed to hatch one, and the Incense a parent must hold for the babies added
// in Gen 3+ (Gen 3 through Sword/Shield and BDSP; Scarlet/Violet has no Incense, they hatch by default).
const BABIES = {
  172: [[25, 26]], 173: [[35, 36]], 174: [[39, 40]], 175: [[176, 468]], 236: [[106, 107, 237]], 238: [[124]], 239: [[125, 466]], 240: [[126, 467]],
  298: [[183, 184], "Sea Incense"], 360: [[202], "Lax Incense"], 406: [[315, 407], "Rose Incense"], 433: [[358], "Pure Incense"],
  438: [[185], "Rock Incense"], 439: [[122, 866], "Odd Incense"], 440: [[113, 242], "Luck Incense"], 446: [[143], "Full Incense"],
  447: [[448]], 458: [[226], "Wave Incense"], 848: [[849]],
};
const NO_BREEDING = new Set(["lgpe", "pla", "za", "megadim"]);   // games without a Day Care / picnic Eggs
// Where each Incense is, by game (Bulbapedia). From Gen 5 on, one shop sells them all.
const INCENSE_SHOP = { 5: "Driftveil Market (in B/W after the National Pokédex)", 6: "Coumarine City (X/Y) or Slateport Market (OR/AS)", 7: "Konikoni City", swsh: "the Hulbury Incense Merchant" };
const INCENSE_SPOT = {   // [D/P/Pt and BD/SP, HG/SS]
  "Sea Incense": ["Route 204", "Cerulean Cave"], "Lax Incense": ["Route 225", "Route 38"], "Rose Incense": ["Route 212", "Route 15"],
  "Pure Incense": ["Route 221", "Mt. Silver Cave"], "Rock Incense": ["Fuego Ironworks", "Diglett's Cave"], "Odd Incense": ["Solaceon Ruins", "Cerulean Cave"],
  "Luck Incense": ["Ravaged Path", "Vermilion City"], "Full Incense": ["Veilstone City", "Mt. Mortar"], "Wave Incense": ["Route 210", "Route 47"],
};
function incenseWhere(name, game, gen) {
  if (game) return game === "bdsp" ? INCENSE_SPOT[name][0] : INCENSE_SHOP[game] || INCENSE_SHOP[gen] || "";
  if (gen === 3) return "Mt. Pyre (R/S/E) or Lost Cave (FR/LG)";
  if (gen === 4) return `${INCENSE_SPOT[name][0]} (D/P/Pt) or ${INCENSE_SPOT[name][1]} (HG/SS)`;
  return INCENSE_SHOP[gen] || "";
}
// Breeding (from breeding.js), kept basic: "breed it with Ditto", shown only on the Pokémon that hatches
// from the Egg. Eggs hatch as the family's lowest stage that's in the tab's games; Incense babies
// only with their Incense (Scarlet/Violet: always).
const BR = (s) => BREEDING.sp[s - 1];
const UNDISCOVERED = 15, DITTO = 132;
const rootOf = (s) => { while (BR(s)[2]) s = BR(s)[2]; return s; };
const depthOf = (s) => { let d = 0; while (BR(s)[2]) { s = BR(s)[2]; d++; } return d; };
const FAMILY = new Map();
BREEDING.sp.forEach((_, i) => { const r = rootOf(i + 1); if (!FAMILY.has(r)) FAMILY.set(r, []); FAMILY.get(r).push(i + 1); });
function breedHtml(id, t) {
  const sp = +speciesOf(id);
  if (!sp || isForm(id) && !isLiv(id) || REGIONAL_FORM.test(nameOf(id)) || sp > BREEDING.sp.length) return "";
  const link = (s) => `<button class="det-link" data-sp="${s}">${esc(POKEMON[s - 1])}</button>`;
  const list = (ps) => ps.length > 1 ? `${ps.slice(0, -1).map(link).join(", ")} or ${link(ps.at(-1))}` : link(ps[0]);
  const card = (lines) => `<div class="det-breed"><b>🥚 Breeding</b>${lines.map((l) => `<span>${l}</span>`).join("")}</div>`;
  let game = null, gen = 9, inTab = () => true;
  if (!t.living) {
    game = t.game && ({ ioa: "swsh", ct: "swsh", kitakami: "sv", blueberry: "sv" }[t.game.id] || t.game.id);
    gen = t.g.gen;
    if (gen < 2 || NO_BREEDING.has(game)) return "";
    inTab = (s) => s <= t.g.end && (!t.game || t.ids.includes(s));
    if (!inTab(sp)) return "";
  }
  if (sp === DITTO) return card(["Ditto can't hatch from an Egg, but it can breed with almost any other Pokémon."]);
  const fam = FAMILY.get(rootOf(sp)).filter(inTab);
  const incense = (s) => BABIES[s]?.[1];
  const sv = game === "sv";
  const parents = fam.filter((s) => !BR(s)[0].includes(UNDISCOVERED));
  if (!parents.length) return BR(sp)[2] ? "" : card(["Can't be bred: it never hatches from an Egg."]);
  // What the Egg hatches as (Manaphy's Eggs are Phione).
  const eggOk = fam.filter((s) => !incense(s) || sv || t.living ? true : false);
  let egg = sp === 490 || sp === 489 ? 489 : [...(t.living ? fam.filter((s) => !incense(s)) : eggOk)].sort((a, b) => depthOf(a) - depthOf(b))[0];
  const lines = [];
  const baby = BABIES[sp];
  if (!baby && egg !== sp && sp !== 490) return "";   // only on the form that hatches from the Egg
  if (baby && baby[1]) {   // an Incense baby
    const ps = baby[0].filter(inTab);
    if (!ps.length) return "";
    if (t.living) {
      lines.push(`Breed ${list(ps)} with Ditto.`, `Gen ${sp < 400 ? 3 : 4}–8 games (incl. Sword/Shield and BDSP): one parent must hold a <b>${baby[1]}</b>.`, "Scarlet/Violet: no item needed.");
    } else {
      const needs = !sv, shop = needs && incenseWhere(baby[1], game, gen);
      lines.push(`Breed ${list(ps)} with Ditto${needs ? ` while one parent holds a <b>${baby[1]}</b> (without it the Egg is ${esc(POKEMON[ps[0] - 1])})` : ""}.`);
      if (shop) lines.push(`${baby[1]}: ${shop}.`);
    }
    return card(lines);
  }
  const who = parents.includes(sp) ? "it" : list(parents);
  if (sp === 490) lines.push(`Breed it with Ditto: the Egg hatches as ${link(489)} (Manaphy itself can't be hatched).`);
  else lines.push(`Breed ${who} with Ditto.`);
  return card(lines);
}
// "When" a catch spot works (from locations.js): time of day, season, swarm, Poké Radar, radio, slot 2...
const whenIcon = (w) => /^Resident/.test(w) ? "🏠" : /Night/.test(w) && !/Morning|Day/.test(w) ? "🌙" : /Morning|Day/.test(w) ? "☀️"
  : /Spring|Summer|Autumn|Winter/.test(w) ? "🍂" : /Swarm/.test(w) ? "🐝" : /Radar/.test(w) ? "📡" : /Sound/.test(w) ? "📻"
  : /slot 2/.test(w) ? "🎮" : "📅";
function locationsHtml(id) {
  let t = cur;
  if (t.composite) t = trackerByKey(SECTION_KEYS[secOf(id)]) || t;
  const inner = locationsInner(id), breed = breedHtml(id, t);
  // Babies and Pokémon with nowhere to catch them: breeding first; otherwise after the catch spots.
  return BABIES[speciesOf(id)] || inner.startsWith('<p class="det-none"') ? breed + inner : inner + breed;
}
function locationsInner(id) {
  let t = cur;
  if (t.composite) t = trackerByKey(SECTION_KEYS[secOf(id)]) || t;   // HOME: the slot's own section
  const sp = speciesOf(id), file = String(fileOf(id)).replace(/^female\//, "");
  const regional = REGIONAL_FORM.test(nameOf(id));
  // Cosmetic forms (Unown letters...) are caught as the regular Pokémon; regional forms have their own.
  const entries = LOCATIONS.at[file] || LOCATIONS.at[/^\d+$/.test(file) ? file : sp] || (!regional && LOCATIONS.at[sp]) || [];   // 585-summer: seasonal Deerling
  const fits = ([g]) => {
    const [gen, , gameId] = LOCATIONS.games[g];
    if (t.living) return true;
    return t.game ? locGameMatch(t.game.id, gameId) : gen === t.g.gen;
  };
  const shown = entries.filter(fits);
  if (!shown.length) {
    const missing = !t.living && t.game && NO_LOC_DATA[t.game.id];
    return `<p class="det-none">${missing ? `No catch-location data for ${NO_LOC_DATA[t.game.id]} yet (use the links below).`
      : t.living ? "No wild or gift encounters listed." : `Not catchable in the wild in Gen ${t.g.gen} games (trade, evolve or breed).`}</p>`;
  }
  // "Best odds": in each game, the spot(s) with the highest encounter rate (★). Only offered when some
  // game has more than one spot. Gifts and one-time encounters have no rate, so they never count as best.
  const bestOn = readStore(BEST_ODDS_KEY, false);
  // "Under-leveled": spots where this evolved Pokémon is found below the level it normally evolves at
  // (Pidgeotto at Lv 15 when Pidgey evolves at 18), so you get it early.
  const evoLv = evolveLevel(id), underOn = readStore(UNDER_KEY, false);
  // A location: [place, [[method, rate %, lowest Lv, highest Lv], ...], version indexes, best rate, "Red only" or ""]
  const isUnder = (l) => evoLv > 0 && Math.min(...l[1].map((m) => m[2]).filter((lv) => lv > 0)) < evoLv;   // Lv 0 = not listed (Legends: Arceus)
  const anyUnder = shown.some(([, lines]) => lines.some(isUnder));
  const multi = shown.some(([, lines]) => lines.length > 1 && lines.some((l) => l[3] > 0));   // no rates listed (SV, Z-A): nothing to pick
  const box = (key, on, label) => `<label class="toggle"><input type="checkbox" id="${key}" data-id="${id}"${on ? " checked" : ""}><span>${label}</span></label>`;
  const toggles = multi || anyUnder ? `<div class="det-best">${multi ? box("bestOdds", bestOn, "Best odds only") : ""}${
    anyUnder ? box("underLevel", underOn, `Under-leveled only <small>(evolves at Lv ${evoLv})</small>`) : ""}</div>` : "";
  const visible = shown.map(([g, lines]) => [g, underOn && anyUnder ? lines.filter(isUnder) : lines]).filter(([, l]) => l.length);
  return `${toggles}<div class="det-locs">${visible.map(([g, all]) => {
    const [gen, label] = LOCATIONS.games[g];
    const top = Math.max(...all.map((l) => l[3] || 0));
    const isBest = (l) => top > 0 && l[3] === top;
    const lines = bestOn && top > 0 ? all.filter(isBest) : all;
    return `<details${shown.length <= 3 ? " open" : ""}><summary>${t.living ? `<small>Gen ${gen}</small> ` : ""}${esc(label)}${
      all.some(isUnder) ? `<b class="next-under-flag" title="Can be caught below Lv ${evoLv} here">↓</b>` : ""}
      <span>${lines.length}${lines.length < all.length ? ` of ${all.length}` : ""}</span></summary><ul>${lines.map((l) =>
      `<li style="${versionBar(l[2])}"><div class="loc-head"><b><button class="loc-go" data-g="${g}" data-t="${esc(t.key)}" data-place="${esc(l[0])}">${esc(l[0])}</button></b>${
        l[4] ? `<span class="loc-only">${esc(l[4])}</span>` : ""}${isBest(l) && all.length > 1 ? `<span class="best-tag">★ best odds</span>` : ""}${
        isUnder(l) ? `<span class="under-tag">↓ under Lv ${evoLv}</span>` : ""}</div><ul class="loc-ways">${l[1].map(([how, pct, lo, hi, when]) =>
        `<li><span>${esc(how)}</span>${when ? `<span class="loc-when">${whenIcon(when)} ${esc(when)}</span>` : ""}${pct ? `<span class="loc-rate">${pct}%</span>` : ""}${lo ? `<span class="loc-lv">Lv ${lo}${hi !== lo ? `–${hi}` : ""}</span>` : ""}</li>`).join("")}</ul></li>`).join("")}</ul></details>`;
  }).join("")}</div>`;
}
// A Pokémon opened from "Where to go next": closing its details goes back to the list as it was
// (same search, same places open, same scroll), instead of closing everything.
let nextReturn = null;
const nextCard = () => document.querySelector("#details .details-card");
const placeKey = (d) => d.dataset.key || d.dataset.place;
async function closeDetails() {
  const r = nextReturn;
  nextReturn = null;
  if (!r) { $("details").hidden = true; return; }
  nextQuery = r.query;
  await renderNext(r.t, true);
  document.querySelectorAll(".next-list > details").forEach((d) => { if (r.open.includes(placeKey(d))) openPlace(d); });
  nextCard().scrollTop = r.scroll;
  // Marking one caught shrinks and re-sorts the places: keep the place you were in at the same height on screen
  // (or, if it's finished and gone, the next one down).
  const now = new Map([...document.querySelectorAll(".next-list > details:not([hidden])")].map((d) => [placeKey(d), d]));
  const at = r.order.indexOf(r.place), key = [...r.order.slice(at), ...r.order.slice(0, Math.max(at, 0)).reverse()].find((k) => now.has(k));
  if (key) nextCard().scrollTop += now.get(key).getBoundingClientRect().top - r.top;
}
$("detailsClose").addEventListener("click", closeDetails);
$("details").addEventListener("click", (e) => {
  if (e.target.id === "details") closeDetails();
  const caught = e.target.closest(".det-caught");
  if (caught) { const id = +caught.dataset.id; toggleCaught(id); caught.outerHTML = caughtBtn(id); return; }
  const link = e.target.closest(".det-link");
  if (link) { showDetails(+link.dataset.sp); nextCard().scrollTop = 0; }   // jump to the related Pokémon's details
  const mon = e.target.closest(".next-mon");
  if (mon) {   // from the "Where to go next" list: remember where you were
    const place = mon.closest("details");
    nextReturn = { t: nextTab || cur, query: nextQuery, scroll: nextCard().scrollTop,
      place: placeKey(place), top: place.getBoundingClientRect().top,
      order: [...document.querySelectorAll(".next-list > details:not([hidden])")].map(placeKey),
      open: [...document.querySelectorAll(".next-list > details[open]")].map((d) => d.dataset.key || d.dataset.place) };
    showDetails(+mon.dataset.id);
    nextCard().scrollTop = 0;
  }
  const go = e.target.closest(".loc-go");     // a catch spot in details → that place in "Where to go next"
  if (go) { nextReturn = null; nextQuery = ""; nextMethod = ""; nextFocus = { key: `${go.dataset.g}|${go.dataset.place}`, place: go.dataset.place };
    const t = trackerByKey(go.dataset.t) || cur;
    nextAll = !!t.living && !t.g.home && !nextGames(t)(+go.dataset.g);   // a spot in another generation's game
    renderNext(t); }
});

// "Missing only" is remembered per tab (each dex / game tab has its own), e.g. { "homeall": true }.
function missingTabs() {
  const v = readStore(MISSING_KEY, {});
  if (v === true) return { [cur.key]: true };   // older saves were one switch for every tab: keep it on this tab
  return v && typeof v === "object" ? v : {};
}
function applyMissing() {
  missingEl.checked = !!missingTabs()[cur.key];
  document.body.classList.toggle("missing-only", missingEl.checked);
}
applyMissing();
missingEl.addEventListener("change", () => {
  const tabs = missingTabs();
  if (missingEl.checked) tabs[cur.key] = true; else delete tabs[cur.key];
  writeStore(MISSING_KEY, tabs);
  document.body.classList.toggle("missing-only", missingEl.checked);
  boxesEl.querySelectorAll(".box.keep, .slot.keep").forEach((b) => b.classList.remove("keep"));
  window.markEvo?.();   // those were also kept in "Can evolve now"
  markEmpty();
});

// "Catchable only" (National side, per tab like Missing only): hide Pokémon with no place to catch or
// receive them in this tab's games (Gen 1 tab → Red/Blue/Yellow; a game tab → that game), i.e. ones you'd
// have to trade for, breed or evolve. No data for BDSP, Legends: Arceus, Scarlet/Violet or Z-A, so not there.
const CATCH_KEY = "dexBoxTracker.catchOnly";
const catchEl = $("catchOnly");
const catchTabs = () => { const v = readStore(CATCH_KEY, {}); return v && typeof v === "object" ? v : {}; };
const catchGamesOf = (t) => (t.living || t.composite ? null : t.game ? (NO_LOC_DATA[t.game.id] ? null : (g) => locGameMatch(t.game.id, CATCHABLE.games[g][2]))
  : (g) => CATCHABLE.games[g][0] === t.g.gen && !CATCHABLE.games[g][2]);
const catchAvailable = (t) => !t.living && (t.composite || !!catchGamesOf(t));
function isCatchable(id) {
  let t = cur;
  if (t.composite) t = trackerByKey(SECTION_KEYS[secOf(id)]);
  const fits = t && catchGamesOf(t);
  if (!fits) return true;                       // no data for that game: don't hide anything
  const sp = speciesOf(id), file = String(fileOf(id)).replace(/^female\//, "");
  const games = CATCHABLE.at[/^\d+$/.test(file) ? file : sp] || (!REGIONAL_FORM.test(nameOf(id)) && CATCHABLE.at[sp]) || [];
  return games.some(fits);
}
function markCatchable() {
  const on = document.body.classList.contains("catch-only");
  boxesEl.querySelectorAll(".box").forEach((box) => {
    const slots = [...box.querySelectorAll(".slot[data-id]")];
    for (const s of slots) s.classList.toggle("uncatch", on && !isCatchable(+s.dataset.id));
    box.classList.toggle("nocatch", on && slots.every((s) => s.classList.contains("uncatch")));
    updateBox(box);
  });
}
function applyCatch() {
  const ok = catchAvailable(cur);
  $("catchOnlyWrap").hidden = !ok;
  catchEl.checked = ok && !!catchTabs()[cur.key];
  document.body.classList.toggle("catch-only", catchEl.checked);
}
applyCatch();
catchEl.addEventListener("change", () => {
  const tabs = catchTabs();
  if (catchEl.checked) tabs[cur.key] = true; else delete tabs[cur.key];
  writeStore(CATCH_KEY, tabs);
  document.body.classList.toggle("catch-only", catchEl.checked);
  markCatchable();
});

// "This gen's Pokémon only" (National side, per tab): on Gen 5 (or a Gen 5 game) show just #494–649,
// plus regional forms that came out in that gen (Alolan in Gen 7, Galarian/Hisuian in Gen 8, Paldean in Gen 9).
const GEN_KEY = "dexBoxTracker.genOnly";
const genEl = $("genOnly");
const genTabs = () => { const v = readStore(GEN_KEY, {}); return v && typeof v === "object" ? v : {}; };
const FORM_GEN = { Alolan: 7, Galarian: 8, Hisuian: 8, Paldean: 9 };
const genAvailable = (t) => !t.living && !t.composite && !t.g.home && !t.g.homeAll && t.g.gen > 1;
function isThisGen(id, gen) {
  const g = GENS.find((x) => x.gen === gen), sp = speciesOf(id);
  if (isForm(id)) { const m = nameOf(id).match(REGIONAL_FORM); if (m) return FORM_GEN[m[1]] === gen; }
  return sp >= g.start && sp <= g.end;
}
function markGen() {
  const on = document.body.classList.contains("gen-only");
  boxesEl.querySelectorAll(".box").forEach((box) => {
    const slots = [...box.querySelectorAll(".slot[data-id]")];
    for (const s of slots) s.classList.toggle("offgen", on && !isThisGen(+s.dataset.id, cur.g.gen));
    box.classList.toggle("nogen", on && slots.every((s) => s.classList.contains("offgen")));
    updateBox(box);
  });
}
function applyGen() {
  const ok = genAvailable(cur);
  $("genOnlyWrap").hidden = !ok;
  if (ok) $("genOnlyLabel").textContent = `Gen ${cur.g.gen} Pokémon only`;
  genEl.checked = ok && !!genTabs()[cur.key];
  document.body.classList.toggle("gen-only", genEl.checked);
}
applyGen();
genEl.addEventListener("change", () => {
  const tabs = genTabs();
  if (genEl.checked) tabs[cur.key] = true; else delete tabs[cur.key];
  writeStore(GEN_KEY, tabs);
  document.body.classList.toggle("gen-only", genEl.checked);
  markGen();
});

// "Hide empty gaps": while any filter is on, the Pokémon left close up into one list instead of staying in their
// boxes. All CSS (body.compact); the switch itself only shows while a filter is on. One setting for every tab.
const COMPACT_KEY = "dexBoxTracker.compact";
function applyCompact() {
  const on = readStore(COMPACT_KEY, true) !== false;
  $("compactOn").checked = on;
  document.body.classList.toggle("compact", on);
}
applyCompact();
$("compactOn").addEventListener("change", (e) => { writeStore(COMPACT_KEY, e.target.checked); applyCompact(); markEmpty(); });

// ---------- backup menu ----------
function toast(msg) {
  const t = $("toast");
  t.textContent = msg; t.hidden = false;
  clearTimeout(toast.timer);
  toast.timer = setTimeout(() => (t.hidden = true), 1800);
}
$("menuBtn").addEventListener("click", () => {
  $("backupText").value = JSON.stringify(exportProgress());
  renderColorList();
  $("menu").showModal();
  showMenuPanel(document.querySelector(".menu-tab.active")?.dataset.panel || "backupPanel");
});
$("closeMenu").addEventListener("click", () => $("menu").close());
$("copyBtn").addEventListener("click", async () => {
  const text = $("backupText").value;
  try { await navigator.clipboard.writeText(text); toast("Backup code copied"); }
  catch { $("backupText").select(); document.execCommand("copy"); toast("Backup code copied"); }
});
$("restoreBtn").addEventListener("click", () => {
  try {
    const data = JSON.parse($("backupText").value.trim());
    if (!data || typeof data !== "object") throw 0;
    progress = loadProgress(data);
    save(); showTracker(cur);
    $("menu").close();
    toast(`Restored · ${SHOWN().filter(isComplete).length} dexes complete`);
  } catch { toast("That code doesn't look right"); }
});
$("resetBtn").addEventListener("click", () => {
  if (!confirm("Clear ALL progress? This can't be undone unless you have a backup code.")) return;
  progress = loadProgress({});
  save(); showTracker(cur);
  $("menu").close();
  toast("Progress cleared");
});

// ---------- forms setting ----------
function renderForms() {
  $("formsList").classList.remove("off");
  $("formsList").innerHTML = MODE_TABS.living.map((g) => {
    const t = trackerFor(g.gen, "living");
    const base = Array.from({ length: g.end - (g.home ? 0 : g.start - 1) }, (_, i) => i + (g.home ? 1 : g.start));
    const count = (mode) => withForms(t, base, mode).length - base.length;
    const upTo = count("all"), every = count("every");
    if (!every) return `<div class="form-row"><div class="info">${g.label}<small>No forms for these Pokémon</small></div></div>`;
    let mode = formSettings.gens[g.gen] || "all";
    if (mode === "new") mode = "all";   // older setting
    const opt = (v, text) => `<option value="${v}"${mode === v ? " selected" : ""}>${text}</option>`;
    const opts = g.home ? opt("all", `Every form (${every})`) + opt("off", "Off")
      : opt("all", `Up to Gen ${g.gen} (${upTo})`) + opt("every", `Every form (${every})`) + opt("off", "Off");
    const note = g.home ? "Every Pokémon's forms" : `${g.region} Pokémon's forms`;
    return `<div class="form-row"><div class="info">${g.label}<small>${note}</small></div>
      <select data-gen="${g.gen}">${opts}</select></div>`;
  }).join("");
}
const saveForms = () => { writeStore(FORMS_KEY, formSettings); showTracker(cur); renderForms(); };
$("formsList").addEventListener("change", (e) => {
  if (!e.target.dataset.gen) return;
  formSettings.gens[e.target.dataset.gen] = e.target.value;
  saveForms();
});

// ---------- stats ----------
function renderStats() {
  const rows = SHOWN().map((t) => {
    const ids = targetIds(t);
    return { t, got: gotOf(t, ids), total: ids.length };
  });
  const complete = rows.filter((r) => r.total && r.got === r.total).length;
  const marked = rows.reduce((a, r) => a + r.got, 0), slots = rows.reduce((a, r) => a + r.total, 0);
  const bar = (got, total) => `<div class="bar"><span style="width:${total ? (got / total) * 100 : 0}%"></span></div>`;
  const pct = (got, total) => (total ? Math.floor((got / total) * 100) : 0);
  let html = `<div class="stats-top">
    <div class="stat-card"><b>${complete}/${rows.length}</b><small>dexes complete</small></div>
    <div class="stat-card"><b>${pct(marked, slots)}%</b><small>${marked.toLocaleString()} of ${slots.toLocaleString()} slots</small></div>
  </div><div id="leftStats">${leftStatsHtml(leftTab && SHOWN().includes(leftTab) ? leftTab : cur)}</div>
  <h4 class="sub-head">Every dex</h4>`;
  html += rows.map(({ t, got, total }) => {
    const label = t.game ? `${t.g.label} · ${t.game.short}` : t.g.home ? "Pokémon HOME" : t.g.homeAll ? "Pokémon HOME" : `${t.g.label} ${t.living ? "Living" : "National"} Dex`;
    return `<div class="stat-row${total && got === total ? " complete" : ""}"><div class="line"><span>${label}</span>
      <span>${got} / ${total} · ${pct(got, total)}%</span></div>${bar(got, total)}</div>`;
  }).join("");
  // The dex on screen, split by the generation each Pokémon comes from.
  const ids = targetIds(cur), byGen = new Map();
  for (const id of ids) {
    const g = genOf(id), e = byGen.get(g) || { got: 0, total: 0 };
    e.total++; if (done.has(id)) e.got++;
    byGen.set(g, e);
  }
  const curLabel = cur.game ? cur.game.name : cur.g.home ? "Pokémon HOME" : cur.g.homeAll ? "Pokémon HOME" : `${cur.g.label} ${cur.living ? "Living" : "National"} Dex`;
  html += `<h4 class="sub-head">${curLabel} by generation</h4>`;
  html += [...byGen].map(([g, e]) => `<div class="stat-row${e.got === e.total ? " complete" : ""}"><div class="line">
    <span>Gen ${g} · ${GENS[g - 1].region}</span><span>${e.got} / ${e.total}</span></div>${bar(e.got, e.total)}</div>`).join("");
  $("statsBody").innerHTML = html;
}

// "How to get what's left": each missing Pokémon of a tab sorted by how you'd get it in that tab's games.
let leftTab = null;   // the tab picked in the Stats dropdown (defaults to the one on screen)
const LEFT_KINDS = [
  ["catch", "🌿 Catch", "Found in the wild or as a gift in these games"],
  // Catchable, but only by a special method (split out of Catch; needs locations.js), easiest first:
  ["gift", "🎁 Gifts", "Given to you: starters, Eggs, prizes and other gifts"],
  ["water", "🎣 Fishing or surfing only", "Only on the water, by fishing or surfing"],
  ["day", "☀ Daytime only", "Only in the morning or day"],
  ["night", "🌙 Night only", "Only at night"],
  ["weekday", "📅 Certain days only", "Only on certain days of the week"],
  ["season", "🍂 Certain seasons only", "Only in some seasons"],
  ["once", "📍 One-time encounters", "Legendaries and others you battle at a set spot, usually just once"],
  ["headbutt", "🌳 Headbutt only", "Only by using Headbutt on trees"],
  ["phenom", "🍃 Shaking grass / dust clouds only", "Only in rustling grass, dust clouds, rippling water or flying shadows on bridges"],
  ["horde", "👥 Horde only", "Only in Horde Encounters"],
  ["rocksmash", "🪨 Rock Smash only", "Only by breaking rocks with Rock Smash"],
  ["dive", "🤿 Underwater only", "Only in the seaweed when using Dive"],
  ["zone", "🦓 Safari Zone only", "Only in the Safari Zone or Great Marsh"],
  ["garden", "🌷 Trophy Garden only", "Only in the Trophy Garden (Mr. Backlot's garden)"],
  ["contest", "🏆 Bug-Catching Contest only", "Only in the National Park contest on Tuesday, Thursday and Saturday"],
  ["under", "⛏ Grand Underground only", "Only in the Grand Underground's hideaways"],
  ["honey", "🍯 Honey tree only", "Only from Honey trees"],
  ["radar", "📡 Poké Radar only", "Only with the Poké Radar"],
  ["swarm", "🐝 Swarm only", "Only during a swarm / mass outbreak"],
  ["sound", "📻 Radio sound only", "Only with the Hoenn/Sinnoh Sound on the radio"],
  ["alpha", "🔴 Alpha only", "Only as an Alpha Pokémon"],
  ["fossil", "🦴 Fossil only", "Only by reviving a Fossil"],
  ["feebas", "🎣 Special fishing tiles only", "Only on a few random water tiles"],
  ["soar", "🦅 Soaring only", "Only while soaring in the sky (Omega Ruby/Alpha Sapphire)"],
  ["mirage", "🏝 Mirage spot only", "Only at Mirage spots, which change daily (Omega Ruby/Alpha Sapphire)"],
  ...[1, 2, 3, 4, 5].map((n) => [`hyper${n}`, `🔷 ${n}★ Hyperspace only`, `Only in hyperspace wild zones, starting at ${n}★${n === 5 ? " (special scan)" : ""} (Mega Dimension)`]),
  ["dexnav", "📱 DexNav only", "Only as a hidden DexNav Pokémon in Omega Ruby/Alpha Sapphire"],
  ["safari", "🤝 Friend Safari only", "Only in the Friend Safari"],
  ["grotto", "🕳 Hidden Grotto only", "Only in Hidden Grottoes"],
  ["sos", "📣 SOS only", "Only when a wild Pokémon calls for help"],
  ["pelago", "🏖 Poké Pelago only", "Only by visiting Isle Abeens in Poké Pelago"],
  ["scan", "🔍 Island Scan only", "Only with Island Scan (QR scanner)"],
  ["wormhole", "🌌 Ultra Wormhole only", "Only through Ultra Wormholes in Ultra Space"],
  ["ring", "⭕ Hoopa rings only", "Legendaries from the mysterious rings and sky rifts (Omega Ruby/Alpha Sapphire)"],
  ["ramanas", "🗿 Ramanas Park only", "Only with a slate in Ramanas Park"],
  // Raids go by the lowest star rank the Pokémon appears at (most are in the higher ones too).
  ...[1, 2, 3, 4, 5].map((n) => [`raid${n}`, `⭐ ${n}★ Max Raids only`, `Only in Max Raids, starting at ${n}★ (Lv. ${n * 10 + 5}–${n * 10 + 10})`]),
  ["raid", "⭐ Max Raids only", "Only in Max Raids (star rank unknown)"],
  ["dyna", "🏔 Dynamax Adventures only", "Only in Dynamax Adventures (Max Lair, Crown Tundra)"],
  ...[1, 2, 3, 4, 5, 6].map((n) => [`tera${n}`, `💎 ${n}★ Tera Raids only`, `Only in Tera Raids, starting at ${n}★${n === 6 ? " (black crystals)" : ""}`]),
  ["treat", "🍪 Snacksworth treats only", "Only with a treat from Snacksworth at Blueberry Academy"],
  ["distortion", "🌀 Space-time distortion only", "Only in space-time distortions (some also in massive mass outbreaks)"],
  ["roam", "🏃 Roaming only", "Only as a roaming Pokémon"],
  ["forest", "🏠 White Forest only", "Only in White Forest with the right resident"],
  ["nmon", "💚 N's Pokémon only", "Only with Memory Link from Black/White"],
  ["slot2", "🎮 Dual-slot only", "Only with a GBA game in slot 2"],
  ["side", "🎮 Side games only", "Colosseum/XD, Pokéwalker, Dream Radar, Ranger, Pokémon Box…"],
  ["event", "🎟 Event ticket only", "Only with an old event ticket or item that is no longer given out"],
  ["evolve", "⤴ Evolve", "Not caught here: evolve an earlier stage (level, stone, friendship…)"],
  ["trade", "⇄ Trade evolution", "Evolves only by trading"],
  ["breed", "🥚 Breed", "Hatch it from an Egg (its parent can be a later form, like Caterpie from Metapod)"],
  ["myth", "✨ Mythical / event", "Mythical Pokémon you can't get in these games: only from events, or brought in from another game"],
  ["other", "✦ Bring in from another game", "Can't be caught, evolved or bred here: trade or transfer it in (or an in-game trade, where noted)"],
];
const KIND_SHORT = Object.fromEntries(LEFT_KINDS.map(([k, name]) => [k, name.replace(/^\S+ /, "").replace(/ only$/, "")]));
const FOSSIL_MONS = new Set([138, 140, 142, 345, 347, 408, 410, 564, 566, 696, 698, 880, 881, 882, 883]);
// Which special method a catch spot needs ("" = an ordinary one).
function specialOf(gameLabel, place, how, when = "", sp = 0, lv = 0) {
  if (/\(to |^Colosseum$|^XD$/.test(gameLabel)) return "side";
  if (how === "Hidden grotto") return "grotto";
  if (/^SOS/.test(how)) return "sos";
  if (how === "Island Scan") return "scan";
  if (/Poké Radar/.test(how) || /Poké Radar/.test(when)) return "radar";
  if (/Swarm/.test(when)) return "swarm";
  if (/in slot 2/.test(when)) return "slot2";
  if (/(Hoenn|Sinnoh) Sound/.test(when)) return "sound";
  if (how === "Honey tree") return "honey";
  if (/^DexNav/.test(how)) return "dexnav";
  if (/^Friend Safari/.test(place)) return "safari";
  if (how === "Max Raid") return lv ? `raid${Math.max(1, Math.min(5, Math.floor((lv - 5) / 10)))}` : "raid";   // Lv. 15-20 = 1★ ... 55-60 = 5★
  if (how === "Dynamax adventure") return "dyna";
  if (/^Roaming/.test(how)) return "roam";
  if (/^Tera Raid/.test(how)) return `tera${how.match(/\d/)[0]}`;
  if (how === "Space-time distortion" || how === "Massive mass outbreak") return "distortion";
  if (/^Resident/.test(when)) return "forest";
  if (how === "Headbutt") return "headbutt";
  if (/^(Rustling grass|Dust cloud|Bridge shadow)$|\(ripples\)/.test(how)) return "phenom";
  if (how === "Horde") return "horde";
  if (how === "Bug-Catching Contest") return "contest";
  if (how === "Grand Underground") return "under";
  if (how === "Alpha") return "alpha";
  if (how === "Feebas tile fishing") return "feebas";
  if (how === "N's Pokémon") return "nmon";
  if (how === "Gift" && FOSSIL_MONS.has(sp) && !/^Seafolk/.test(place)) return "fossil";
  if (/^Omega Ruby/.test(gameLabel)) {
    // Regigigas (Island Cave) and Spiritomb (Sea Mauville) don't come from a ring.
    if (how === "Static" && (/^(Trackless Forest|Nameless Cavern|Crescent Isle|Pathless Plain|Fabled Cave|Gnarled Den|Soaring)/.test(place)
      || [249, 250, 485].includes(sp))) return "ring";
    if (/^Soaring/.test(place)) return "soar";
    if (/^Mirage (Cave|Forest|Island|Mountain)/.test(place)) return "mirage";
  } else if (/^(Johto )?Safari Zone(?! Gate)|^Great Marsh/.test(place)) return "zone";
  if (/^Trophy Garden/.test(place)) return "garden";
  if (/^Poké Pelago/.test(place)) return "pelago";
  if (/^Ultra Space/.test(place)) return "wormhole";
  if (/^Ramanas Park/.test(place)) return "ramanas";
  if (/Treat from Snacksworth/.test(place)) return "treat";
  if (/^(Navel Rock|Birth Island|Faraway Island|Newmoon Island|Flower Paradise|Liberty Garden)/.test(place)
    || (/^Southern Island/.test(place) && !/^Omega/.test(gameLabel)) || (/^Hall of Origin/.test(place) && !/^Brilliant/.test(gameLabel))) return "event";
  if (how === "Rock Smash") return "rocksmash";   // after the places: Safari Zone and Mirage spots have rocks too
  if (how === "Seaweed") return "dive";
  if (/^Hyperspace \d★/.test(how)) return `hyper${how[11]}`;
  if (/^(Gift|Gift Egg|QR code gift)$/.test(how)) return "gift";
  if (/^(Static|One-time encounter|Legendary, once|Poké Flute|Squirt Bottle|Wailmer Pail|Devon Scope)$/.test(how)) return "once";
  if (/ Rod$|^Fishing|^Surfing$|water/i.test(how) || (how === "Bubbling spots" && !/^(Ultra )?Sun/.test(gameLabel))) return "water";
  if (/[a-z]day\b/.test(when)) return "weekday";
  if (/Spring|Summer|Autumn|Winter/.test(when)) return "season";
  if (when === "Night") return "night";
  if (/^(Morning|Day|Morning\/Day)$/.test(when)) return "day";
  return "";
}
// Forms without spots of their own in these games are caught as the regular Pokémon (Rotom, then changed to Heat Rotom).
// Not regional forms, and not Dusk Lycanroc (only from an Own Tempo Rockruff).
const asRegular = (id) => !REGIONAL_FORM.test(nameOf(id)) && !/^Dusk Lycanroc/.test(nameOf(id));
function spotsOf(id, fits) {
  const own = LOCATIONS.at[catchKey(id)] || [];
  return !asRegular(id) || own.some(([g]) => fits(g)) ? own : LOCATIONS.at[speciesOf(id)] || own;
}
// ["catch"], or the special methods its catch spots in these games need (SOS, Hidden Grotto...), easiest first.
function catchKind(id, key, sp, regional, fits) {
  if (typeof LOCATIONS === "undefined") return ["catch"];
  const entries = spotsOf(id, fits);
  const kinds = new Set(), seasons = new Set();
  for (const [g, lines] of entries) {
    if (!fits(g)) continue;
    for (const l of lines) for (const [how, , lv, , when] of l[1]) {
      if (/^Trade/.test(how)) continue;
      const k = specialOf(LOCATIONS.games[g][1], l[0], how, when || "", sp, lv);
      if (!k) return ["catch"];   // somewhere ordinary
      kinds.add(k);
      if (k === "season") for (const x of when.match(/Spring|Summer|Autumn|Winter/g)) seasons.add(x);
    }
  }
  // Day in one spot and night in another (or every season between them) is any time at all.
  if (!kinds.size || (kinds.has("day") && kinds.has("night")) || seasons.size === 4) return ["catch"];
  const seen = new Set();   // only the lowest star rank of each kind of raid / hyperspace zone
  return LEFT_KINDS.map(([k]) => k).filter((k) => {
    const raid = /^(raid|tera|hyper)/.exec(k);
    if (!kinds.has(k) || (raid && seen.has(raid[0]))) return false;
    if (raid) seen.add(raid[0]);
    return true;
  });
}
// The games Stats looks in. Living Dex tabs: all of that generation's games, and every game for regional forms.
const statFits = (t, id, fits) => !t.living ? fits : regionOf(id) ? () => true : (g) => CATCHABLE.games[g][0] === t.g.gen;
function howToGet(id, t, fits) {
  fits = statFits(t, id, fits);
  const sp = +speciesOf(id), key = catchKey(id), regional = !asRegular(id);
  const caughtIn = (k) => (CATCHABLE.at[k] || []).some(fits);
  if (caughtIn(key) || (!regional && caughtIn(String(sp)))) {
    const [kind, ...also] = catchKind(id, key, sp, regional, fits);
    return [kind, "", also];
  }
  // Can't be had here at all: mythicals apart from the rest, noting who an in-game trade gives you.
  const cantGet = () => {
    if (MYTHICAL.has(sp)) return ["myth"];
    const npc = typeof LOCATIONS !== "undefined" && (LOCATIONS.at[key] || (!regional && LOCATIONS.at[sp]) || []).some(([g, lines]) => fits(g) && lines.some((l) => l[1].some(([how]) => /^Trade/.test(how))));
    return ["other", "", npc ? ["npc"] : []];
  };
  const info = DETAILS.sp[sp];
  // Only if the earlier stage exists in this generation (Mr. Mime and Jynx had no baby form in Gen 1).
  if (info && info.f && info.f <= GENS[t.g.gen - 1].end) return [tradeOnly(id) ? "trade" : "evolve"];
  // The first stage (or a baby): bred, if this game has breeding and it can hatch from an Egg.
  const game = t.game && ({ ioa: "swsh", ct: "swsh", kitakami: "sv", blueberry: "sv" }[t.game.id] || t.game.id);
  if (!BR(sp) || (t.g.gen < 2 && !regionOf(id)) || (!t.living && NO_BREEDING.has(game))) return cantGet();
  // Phione is the one mythical that hatches from an Egg (breed Manaphy with Ditto).
  if (sp !== 489 && (MYTHICAL.has(sp) || (BR(sp)[0].includes(UNDISCOVERED) && !BABIES[sp]))) return cantGet();
  // Is a parent catchable here (breed from it), or does one have to be traded in first?
  return ["breed", breedParents(id, t).some((s) => caughtIn(String(s))) ? "from" : "tradein"];
}
// Later stages that only come from one regional form, so their Eggs are that form's.
const REGIONAL_LATER = { 862: "Galarian", 863: "Galarian", 864: "Galarian", 865: "Galarian", 867: "Galarian", 902: "White-Striped", 903: "Hisuian", 904: "Hisuian", 980: "Paldean" };
const regionOf = (id) => (nameOf(id).match(/\b(Alolan|Galarian|Hisuian|Paldean|White-Striped)\b/) || [])[1] || "";
// The other species whose Eggs (bred with Ditto) hatch as this one, in this tab's games.
function breedParents(id, t) {
  const sp = +speciesOf(id), region = regionOf(id);
  if (sp === 489) return [490];
  const twin = { 29: [32, 33, 34], 32: [29], 313: [314], 314: [313] }[sp] || [];   // these two hatch from each other's Eggs
  const twins = twin.filter((s) => !(t.g.gen < 5 && (sp === 29 || sp === 314)));   // Nidoran♂ / Volbeat: only since Gen 5
  return [...(FAMILY.get(rootOf(sp)) || []), ...twins].filter((s) => s !== sp && s <= (t.living && region ? BREEDING.sp.length : GENS[t.g.gen - 1].end)
    && !BR(s)[0].includes(UNDISCOVERED) && (REGIONAL_LATER[s] || "") === region);
}
function leftStatsHtml(t) {
  const label = (x) => x.game ? `${x.g.label} · ${x.game.short}` : x.g.home || x.g.homeAll ? "Pokémon HOME" : `${x.g.label} ${x.living ? "Living" : "National"} Dex`;
  const opts = SHOWN().filter((x) => !x.composite && !x.g.home).map((x) =>
    `<option value="${esc(x.key)}"${x === t ? " selected" : ""}>${esc(label(x))}${x === cur ? " (on screen)" : ""}</option>`).join("");
  let html = `<h4 class="sub-head">How to get what's left</h4><select id="leftTab" class="left-tab">${opts}</select>`;
  const fits = badgeGamesOf(t);
  if (t.composite || t.g.home || !fits) return html + `<p class="det-none">No catch data for this tab.</p>`;
  const have = progress[t.key], missing = targetIds(t).filter((id) => !have.has(id));
  if (!missing.length) return html + `<p class="det-none">Nothing left: this dex is complete! ✓</p>`;
  const groups = Object.fromEntries(LEFT_KINDS.map(([k]) => [k, []]));
  for (const id of missing) { const [k, sub, also] = howToGet(id, t, fits); groups[k].push([id, sub, also]); }
  if (typeof LOCATIONS === "undefined") {   // the special-method groups need the catch-location data
    loadLocations().then(() => { const el = $("leftStats"); if (el) el.innerHTML = leftStatsHtml(t); }).catch(() => {});
  }
  html += `<p class="det-none">${missing.length} left in ${esc(label(t))}. Tap a group to see who.</p><div class="left-kinds">`;
  for (const [k, name, desc] of LEFT_KINDS) {
    const list = groups[k];
    if (!list.length) continue;
    const from = list.filter((x) => x[1] === "from").length, tradein = list.filter((x) => x[1] === "tradein").length;
    const extra = k === "breed" ? `<small class="left-sub">${from ? `${from} from a later form you can catch` : ""}${from && tradein ? " · " : ""}${
      tradein ? `${tradein} need one traded in first` : ""}</small>` : "";
    const special = !["catch", "evolve", "trade", "breed", "myth", "other"].includes(k);
    html += `<details class="left-kind${special ? " special" : ""}"><summary><span>${name}</span><b>${list.length}</b></summary><small class="left-desc">${desc}</small>${extra}${
      ["evolve", "trade", "breed", "myth", "other"].includes(k) ? "" : `<button class="left-go" data-m="${k === "catch" ? "wild" : k}" data-t="${esc(t.key)}">📍 Show in Where to go</button>`}
      <div class="left-mons">${list.map(([id, sub, also]) => `<button class="left-mon${sub === "tradein" ? " tradein" : ""}" data-id="${id}" data-t="${esc(t.key)}"${
        sub === "tradein" ? ` title="Trade one in first, then breed it"` : ""}>${esc(nameOf(id))}${also && also.length ? ` <small>${also[0] === "npc" ? "in-game trade" : `or ${also.map((x) => esc(KIND_SHORT[x])).join(" / ")}`}</small>` : ""}</button>`).join("")}</div></details>`;
  }
  return html + `</div>` + shoppingHtml([...groups.evolve, ...groups.trade].map(([id]) => id), t) + breedingHtml(groups.breed.map(([id]) => id), t, fits);
}
// What the evolutions still needed take: items (counted), trades, levels, friendship...
// Conditions that belong to a regional form but aren't tagged with its region in the data.
const REGIONAL_EVO = { 20: "at night", 28: "Ice Stone", 38: "Ice Stone", 53: "friendship", 80: "Galarica", 101: "Leaf Stone", 199: "Galarica", 555: "Ice Stone" };
// Place evolutions list every generation's spots in the data; keep just this one's.
const EVO_PLACES = [
  [/Chargestone/, { 4: "Mt. Coronet", 5: "Chargestone Cave", 6: "Route 13 (X/Y) / New Mauville (OR/AS)", 7: "Vast Poni Canyon / Blush Mountain", 8: "Mt. Coronet" }],
  [/Pinwheel/, { 4: "Eterna Forest", 5: "Pinwheel Forest", 6: "Route 20 (X/Y) / Petalburg Woods (OR/AS)", 7: "Lush Jungle", 8: "Eterna Forest" }],
  [/Twist Mountain/, { 4: "Route 217", 5: "Twist Mountain", 6: "Frost Cavern (X/Y) / Shoal Cave (OR/AS)", 7: "Mount Lanakila", 8: "Route 217" }],
];
function evoCondition(id, t) {   // how it evolves in this tab's games, e.g. "Trade holding Metal Coat"
  const sp = +speciesOf(id), info = DETAILS.sp[sp], tag = /\[(Alola|Galar|Hisui|Paldea)\]/;
  const region = { Alolan: "Alola", Galarian: "Galar", Hisuian: "Hisui", Paldean: "Paldea" }[nameOf(id).split(" ")[0]];
  let list = info.e.filter((c) => region && c.includes(`[${region}]`));
  if (!list.length) list = info.e.filter((c) => !tag.test(c) && (!REGIONAL_EVO[sp] || c.includes(REGIONAL_EVO[sp]) === !!region));
  if (!list.length) list = info.e;
  const inGen = (c) => {
    const m = c.match(/\(((?:Gen \d[^()]*))\)$/);
    return !m || m[1].split(",").some((x) => { const [a, b] = (x.match(/\d/g) || []).map(Number); return x.includes("+") ? t.g.gen >= a : t.g.gen >= a && t.g.gen <= (b || a); });
  };
  // "Use Metal Coat (Gen 8)" and the Linking Cord are how Legends: Arceus does trade / held-item evolutions.
  const arceus = (c) => /^Use .*\(Gen 8\)$/.test(c), pla = t.game && t.game.id === "pla";
  const now = list.filter(inGen);
  const pick = (pla && now.find(arceus)) || now.find((c) => !arceus(c)) || list[0];
  return pick.replace(/ \(Gen \d[^()]*\)$/, "").replace(/ \[\w+\]/, "");
}
function shoppingHtml(ids, t) {
  if (!ids.length) return "";
  const items = new Map(), ways = new Map();
  const add = (map, k, id, note) => { if (!map.has(k)) map.set(k, []); map.get(k).push([id, note]); };
  for (const id of ids) {
    const c = evoCondition(id, t), plain = c.replace(/ — .*$/, "");
    const item = !/ times/.test(c) && (c.match(/^Use (.+?)(?: during the day| at night| under .*)?(?: \((?:fe)?male\))?$/) || c.match(/holding ([A-Z].+?)(?: during the day| at night)?$/));
    const note = plain.replace(/^Use .+?(?= during| at night| under| \(|$)/, "").replace(/ ?holding [A-Z].+?(?= during| at night|$)/, "").trim();
    if (item) add(items, item[1], id, note);
    if (/^Trade/.test(c)) add(ways, "⇄ Trade", id, plain.replace(/^Trade ?/, ""));
    else if (!item) {
      if (/^Level \d+/.test(c)) add(ways, "⬆ Just level up", id, plain.replace("Level", "Lv"));
      else if (/friendship|affection/.test(c)) add(ways, "💛 High friendship", id, plain.replace(/^Level up (with high friendship ?)?/, ""));
      else if (/^Level up knowing/.test(c)) add(ways, "📖 Level up knowing a move", id, plain.replace("Level up knowing ", ""));
      else if (/^Level up at/.test(c)) add(ways, "📍 Level up at a certain place", id, EVO_PLACES.find(([re]) => re.test(c))?.[1][t.g.gen] || plain.replace("Level up at ", ""));
      else add(ways, "✦ Something special", id, plain);
    }
  }
  const lv = (n) => +(n.match(/^Lv (\d+)/) || [])[1] || 0;
  const row = ([k, list], pre = "", suf = "") => `<details class="left-kind"><summary><span>${pre}${esc(k)}</span><b>${suf}${list.length}</b></summary><div class="left-mons">${
    list.sort((a, b) => lv(a[1]) - lv(b[1])).map(([id, note]) => `<button class="left-mon" data-id="${id}" data-t="${esc(t.key)}">${esc(nameOf(id))}${note ? ` <small>${esc(note)}</small>` : ""}</button>`).join("")}</div></details>`;
  const by = (a, b) => b[1].length - a[1].length || a[0].localeCompare(b[0]);
  const total = [...items.values()].reduce((n, l) => n + l.length, 0);
  return `<h4 class="sub-head shop-head">Evolution shopping list</h4>
    <p class="det-none">${ids.length} left to evolve${total ? `, ${total} item${total === 1 ? "" : "s"} to collect` : ""}. Tap a row to see who it's for.</p>
    <div class="left-kinds">${[...items].sort(by).map((x) => row(x, "", "×")).join("")}</div>
    ${ways.size ? `<p class="det-none shop-sub">${items.size ? "And for the evolutions themselves:" : ""}</p><div class="left-kinds">${[...ways].sort(by).map((x) => row(x)).join("")}</div>` : ""}`;
}
// Breeding list: the Eggs still needed, by whether you have a parent yet, plus the Incense to collect.
const DLC_AREAS = { ioa: ["swsh", "ct"], ct: ["swsh", "ioa"], kitakami: ["sv", "blueberry"], blueberry: ["sv", "kitakami"] };
const AREA_NAMES = { swsh: "Galar", ioa: "Isle of Armor", ct: "Crown Tundra", sv: "Paldea", kitakami: "Kitakami", blueberry: "Blueberry" };
function breedingHtml(ids, t, tabFits) {
  if (!ids.length) return "";
  const game = t.game && ({ ioa: "swsh", ct: "swsh", kitakami: "sv", blueberry: "sv" }[t.game.id] || t.game.id);
  const owned = new Set([...progress[t.key]].map((x) => `${+speciesOf(x)}${regionOf(x)}`));
  const at = (k) => CATCHABLE.at[k] || [];
  const ready = [], catchFirst = [], form = [], area = [], trade = [], incense = new Map();
  for (const id of ids) {
    const sp = +speciesOf(id), region = regionOf(id), parents = breedParents(id, t), fits = statFits(t, id, tabFits);
    const inc = game !== "sv" && BABIES[sp]?.[1];
    if (inc) { if (!incense.has(inc)) incense.set(inc, []); incense.get(inc).push([id, ""]); }
    const names = (l) => l.map((s) => POKEMON[s - 1]).join(" or ") + (inc ? ` + ${inc}` : "");
    const mine = parents.filter((s) => owned.has(`${s}${region}`) || (REGIONAL_LATER[s] && owned.has(`${s}`)));
    if (mine.length) { ready.push([id, `breed ${names(mine.slice(0, 1))}`]); continue; }
    const other = region || t.living ? [] : [...FORM.values()].filter((f) => +f.species === sp && at(String(f.file)).some(fits));
    if (other.length) { form.push([id, other.map((f) => f.name).join(" or ")]); continue; }
    const here = parents.filter((s) => at(s).some(fits));
    if (here.length) { catchFirst.push([id, `catch ${names(here)}`]); continue; }
    const near = t.game && (DLC_AREAS[t.game.id] || []).find((a) => [sp, ...parents].some((s) => at(s).some((g) => CATCHABLE.games[g][2] === a)));
    if (near) { area.push([id, `in ${AREA_NAMES[near]}`]); continue; }
    trade.push([id, inc ? `+ ${inc}` : region ? "+ Everstone" : ""]);
  }
  const row = (name, list, desc) => !list.length ? "" : `<details class="left-kind"><summary><span>${esc(name)}</span><b>${list.length}</b></summary><small class="left-desc">${esc(desc)}</small><div class="left-mons">${
    list.map(([id, note]) => `<button class="left-mon" data-id="${id}" data-t="${esc(t.key)}">${esc(nameOf(id))}${note ? ` <small>${esc(note)}</small>` : ""}</button>`).join("")}</div></details>`;
  const total = [...incense.values()].reduce((n, l) => n + l.length, 0);
  return `<h4 class="sub-head shop-head">Breeding list</h4>
    <p class="det-none">${ids.length} left to breed${ready.length ? `, ${ready.length} you can breed now` : ""}. Breed the parent with Ditto and hatch the Egg.</p>
    <div class="left-kinds">${row("✓ Ready to breed", ready, "You've marked a parent caught in this dex.")
      }${row("🎯 Catch a parent first", catchFirst, "A parent can be caught in these games.")
      }${row("🌍 Another form can be caught here", form, "These games have this form instead of the regular one. Catching it is easier than breeding.")
      }${row("🗺️ Found in another area", area, "Catch it or a parent in another part of the same game.")
      }${row("⇄ Trade one in first", trade, "Nothing in its line can be caught here, so bring one in and breed it.")}</div>
    ${incense.size ? `<p class="det-none shop-sub">${total} Incense to collect. One parent holds it while you breed:</p><div class="left-kinds">${
      [...incense].sort((a, b) => a[0].localeCompare(b[0])).map(([k, l]) => row(k, l, incenseWhere(k, game, t.g.gen))).join("")}</div>` : ""}`;
}
$("statsBody").addEventListener("change", (e) => {
  if (e.target.id !== "leftTab") return;
  leftTab = trackerByKey(e.target.value);
  $("leftStats").innerHTML = leftStatsHtml(leftTab);
});
$("statsBody").addEventListener("click", (e) => {
  const go = e.target.closest(".left-go");
  if (go) { $("menu").close(); openNext(trackerByKey(go.dataset.t) || cur, go.dataset.m); return; }
  const b = e.target.closest(".left-mon");
  if (!b) return;
  $("menu").close();
  const id = +b.dataset.id;
  if (b.dataset.t === cur.key) goToPokemon(id); else showDetails(id);   // on another tab: just its details
});

// ---------- automatic backups ----------
// Every day (and again a few seconds after each change that day) the progress is written to a file
// named backup-YYYY-MM-DD.json. On the phone it goes in Documents/DexBoxTracker so it survives
// uninstalling the app. The 14 newest days are kept.
const AutoBackup = (() => {
  const FS = Offline.native ? window.Capacitor.registerPlugin("Filesystem") : null;
  const FOLDER = "DexBoxTracker", KEEP = 14, LOCAL = "dexBoxTracker.autoBackups";
  const DIRS = ["DOCUMENTS", "EXTERNAL"];   // public Documents; the app's own folder as a fallback
  let dir = null, timer = null, lastText = null, lastError = null;
  const two = (n) => String(n).padStart(2, "0");
  const today = () => { const d = new Date(); return `${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}`; };
  const fileName = (day) => `backup-${day}.json`;

  async function list() {
    if (!FS) return Object.keys(readStore(LOCAL, {})).sort().reverse();
    for (const d of dir ? [dir] : DIRS) {
      try {
        const r = await FS.readdir({ directory: d, path: FOLDER });
        dir = d;
        return r.files.map((f) => (typeof f === "string" ? f : f.name))
          .map((n) => (n.match(/^backup-(\d{4}-\d\d-\d\d)\.json$/) || [])[1]).filter(Boolean).sort().reverse();
      } catch {}
    }
    return [];
  }
  async function read(day) {
    if (!FS) return readStore(LOCAL, {})[day];
    return (await FS.readFile({ directory: dir, path: `${FOLDER}/${fileName(day)}`, encoding: "utf8" })).data;
  }
  async function write() {
    const text = JSON.stringify(exportProgress()), day = today();
    if (text === lastText) return;
    if (!FS) {
      const all = readStore(LOCAL, {});
      all[day] = text;
      for (const old of Object.keys(all).sort().reverse().slice(KEEP)) delete all[old];
      writeStore(LOCAL, all);
      lastText = text;
      return;
    }
    for (const d of dir ? [dir] : DIRS) {
      try {
        await FS.writeFile({ directory: d, path: `${FOLDER}/${fileName(day)}`, data: text, encoding: "utf8", recursive: true });
        dir = d; lastText = text; lastError = null;
        for (const old of (await list()).slice(KEEP)) {
          await FS.deleteFile({ directory: d, path: `${FOLDER}/${fileName(old)}` }).catch(() => {});
        }
        return;
      } catch (e) { lastError = String((e && e.message) || e); }
    }
  }
  const schedule = () => { clearTimeout(timer); timer = setTimeout(() => write().catch(() => {}), 3000); };
  const where = () => (!FS ? "this browser" : dir === "DOCUMENTS" ? `Documents/${FOLDER} on your phone`
    : `the app's own folder on your phone (${FOLDER})`);
  // A backup file you save yourself (not rotated like the daily ones). Returns where it went.
  async function saveFile(name, text) {
    if (!FS) {
      const a = document.createElement("a");
      a.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
      a.download = name; document.body.append(a); a.click(); a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 5000);
      return "your Downloads";
    }
    for (const d of dir ? [dir] : DIRS) {
      try {
        await FS.writeFile({ directory: d, path: `${FOLDER}/${name}`, data: text, encoding: "utf8", recursive: true });
        dir = d;
        return d === "DOCUMENTS" ? `Documents/${FOLDER}` : `the app's folder (${FOLDER})`;
      } catch (e) { lastError = String((e && e.message) || e); }
    }
    throw new Error(lastError || "couldn't save");
  }
  return { write, schedule, list, read, where, saveFile, error: () => lastError, dir: () => dir };
})();

async function renderAutoBackups() {
  const days = await AutoBackup.list();
  $("autoInfo").textContent = days.length
    ? `Saved every day to ${AutoBackup.where()}. Tap Load to put one in the box above, then Restore from code.`
    : AutoBackup.error() ? `Couldn't save a backup file: ${AutoBackup.error()}`
    : "The first one is saved a few seconds after you open the app.";
  $("autoList").innerHTML = days.map((d) => `<div class="off-row"><div class="info">${
    new Date(d + "T12:00").toLocaleDateString(undefined, { weekday: "short", month: "short", day: "numeric", year: "numeric" })
  }</div><button data-load="${d}">Load</button></div>`).join("");
}
$("autoList").addEventListener("click", async (e) => {
  const b = e.target.closest("[data-load]");
  if (!b) return;
  try { $("backupText").value = await AutoBackup.read(b.dataset.load); toast("Loaded · tap Restore from code to use it"); }
  catch { toast("Couldn't read that backup"); }
});

// ---------- Google Sheet sync ----------
// Two-way sync with the "Complete" column of a Google Sheet, through the small Apps Script in
// sheet-sync/Code.gs. Living Dex side -> LivingForm tab, National side -> NationalForm tab (each its own
// sheet, URL and password). Taps are sent a couple of seconds later (or when you're back online);
// then the whole column is read back, so changes made in the sheet show up here.
function nationalRows() {
  // NationalForm rows: header in row 1, then each National HOME section, with a "Gen" divider row
  // between sections (same order as the app's National HOME tab).
  const out = [];
  let row = 2;
  SECTIONS.forEach((sec, i) => {
    if (i) row++;
    for (const id of sec.ids) {
      // The sheet's Legends: Arceus section was built before the 16 Hisuian-only Pokémon were added:
      // they have no row there (yet), so skip them to keep every other row lined up.
      if (sec.key === "8:pla" && PLA_HISUI[id] && !SHEET_HAS_PLA_HISUI) continue;
      // Regional-form slots (Alolan Raichu...) were added after the sheet was built: no rows for them yet.
      if (isForm(id) && !SHEET_HAS_REGIONAL) continue;
      out.push({ row: row++, dex: speciesOf(id), id: sec.n * SEC + id });
    }
  });
  return out;
}
const SYNC_SIDES = {
  living: { store: "dexBoxTracker.sheetSync", tab: "LivingForm", name: "Living Dex",
    rows: () => LIVING.map((e, i) => ({ row: e[5], dex: e[0], id: LIV + i + 1 })),
    list: () => progress["L:home"], idFor: (t, id) => id },
  national: { store: "dexBoxTracker.sheetSyncNational", tab: "NationalForm", name: "National Dex",
    rows: nationalRows, list: () => progress.homeall,
    idFor: (t, id) => (t.composite ? id : SECTIONS.find((s) => s.key === t.key).n * SEC + baseId(id)) },
};
function makeSync(side) {
  const S = SYNC_SIDES[side];
  let cfg = Object.assign({ url: "", key: "", pending: {}, last: 0 }, readStore(S.store, {}));
  let busy = false, timer = null, error = "", again = false, rows = null, byId = null;
  const on = () => !!(cfg.url && cfg.key);
  const saveCfg = () => writeStore(S.store, cfg);
  const pendingCount = () => Object.keys(cfg.pending).length;
  const getRows = () => {
    if (!rows) { rows = S.rows(); byId = new Map(rows.map((r) => [r.id, r])); }
    return rows;
  };

  async function call(body) {
    const payload = JSON.stringify(Object.assign({ key: cfg.key, tab: S.tab }, body));
    let text;
    try {
      const r = await fetch(cfg.url, { method: "POST", body: payload, headers: { "Content-Type": "text/plain;charset=utf-8" } });
      text = await r.text();
    } catch (err) {
      // Fall back to the app's own web requests (not limited by the browser's cross-site rules).
      const H = window.Capacitor?.Plugins?.CapacitorHttp;
      if (!H || !Offline.native) throw err;
      const r = await H.request({ url: cfg.url, method: "POST", data: payload, headers: { "Content-Type": "text/plain;charset=utf-8" } });
      text = typeof r.data === "string" ? r.data : JSON.stringify(r.data);
    }
    let res;
    try { res = JSON.parse(text); } catch { throw new Error("That URL didn't answer like the sync script. Check the Web app URL."); }
    if (!res.ok) throw new Error(res.error || "Sync failed");
    return res;
  }

  function queue(t, ids) {
    getRows();
    const list = S.list();
    for (const raw of ids) {
      const id = S.idFor(t, raw), r = byId.get(id);
      if (r) cfg.pending[r.row] = { dex: r.dex, value: list.has(id) };
    }
    saveCfg(); render();
    if (on()) { clearTimeout(timer); timer = setTimeout(sync, 2000); }
  }

  async function sync() {
    if (!on()) return;
    if (busy) { again = true; return; }
    if (!navigator.onLine) { error = "Offline. Your changes will sync when you're back online."; render(); return; }
    busy = true; error = ""; render();
    try {
      // 1. Send changes made in the app.
      const sent = JSON.parse(JSON.stringify(cfg.pending));
      const changes = Object.entries(sent).map(([row, c]) => ({ row: +row, dex: c.dex, value: c.value }));
      if (changes.length) {
        const res = await call({ action: "write", changes });
        for (const row of Object.keys(sent)) {
          if (cfg.pending[row] && cfg.pending[row].value === sent[row].value) delete cfg.pending[row];
        }
        if (res.skipped && res.skipped.length) error = `${res.skipped.length} slot(s) didn't match the sheet and weren't saved there.`;
      }
      // 2. Read the sheet back (this also brings in changes made in the sheet).
      const res = await call({ action: "read" });
      const list = S.list();
      let mismatch = 0, changed = false;
      for (const r of getRows()) {
        const cell = res.rows[r.row - 1];
        if (!cell || Number(cell[0]) !== r.dex) { mismatch++; continue; }
        if (cfg.pending[r.row]) continue;   // tapped again while syncing: keep the app's value
        // 0 = caught. Read it as a number so formatted cells ("000", "0.0") still count.
        const v = String(cell[1]).trim(), caught = v !== "" && Number(v) === 0;
        if (caught !== list.has(r.id)) { caught ? list.add(r.id) : list.delete(r.id); changed = true; }
      }
      if (mismatch) error = `${mismatch} slots don't line up with the sheet (was it reorganized or updated to a new version?).`;
      cfg.last = Date.now();
      if (changed) {
        save();
        if (cur.living === (side === "living")) {
          boxesEl.querySelectorAll(".slot[data-id]").forEach((s) => s.classList.toggle("done", done.has(+s.dataset.id)));
          boxesEl.querySelectorAll(".box").forEach(updateBox);
          renderTabs(); renderCounts();
        }
      }
    } catch (err) {
      error = String((err && err.message) || err);
    }
    busy = false; saveCfg(); render();
    if (again || (pendingCount() && !error)) { again = false; clearTimeout(timer); timer = setTimeout(sync, 1500); }
  }

  const ago = (t) => {
    if (!t) return "never";
    const s = Math.round((Date.now() - t) / 1000);
    return s < 60 ? "just now" : s < 3600 ? `${Math.round(s / 60)} min ago` : new Date(t).toLocaleString();
  };
  const active = () => dexMode === side;
  function render() {
    if (!active()) return;
    const b = $("syncBadge");
    b.hidden = !on();
    b.classList.toggle("error", !!error);
    b.textContent = busy ? "☁ …" : error ? "☁ !" : pendingCount() ? `☁ ${pendingCount()}` : "☁ ✓";
    if (!$("syncPanel").hidden && $("menu").open) renderStatus();
  }
  function renderStatus() {
    $("syncStatus").textContent = !on() ? "Not set up yet."
      : `${busy ? "Syncing…" : `Last synced: ${ago(cfg.last)}.`}${pendingCount() ? ` ${pendingCount()} change(s) waiting to send.` : ""}${error ? ` ⚠ ${error}` : ""}`;
    $("syncStatus").classList.toggle("error", !!error);
  }
  function renderPanel() {
    $("syncWhich").textContent = `${S.name} sheet (${S.tab} tab)`;
    $("syncUrl").value = cfg.url;
    $("syncKey").value = cfg.key;
    renderStatus();
  }
  function setup(url, key) {
    if (url !== cfg.url) cfg.last = 0;
    cfg.url = url; cfg.key = key; saveCfg(); sync();
  }
  function off() {
    cfg = { url: "", key: "", pending: {}, last: 0 }; error = ""; saveCfg(); renderPanel(); render();
  }
  return { queue, sync, render, renderPanel, setup, off, on, last: () => cfg.last };
}
const SYNCS = { living: makeSync("living"), national: makeSync("national") };
const SheetSync = {
  now: () => SYNCS[dexMode],
  queue: (t, ids) => SYNCS[t.living ? "living" : "national"].queue(t, ids),
  render: () => { $("syncBadge").hidden = true; SYNCS[dexMode].render(); },
  renderPanel: () => SYNCS[dexMode].renderPanel(),
  syncAll: () => { SYNCS.living.sync(); SYNCS.national.sync(); },
};
$("syncSave").addEventListener("click", () => {
  const url = $("syncUrl").value.trim(), key = $("syncKey").value;
  if (!/^https:\/\/script\.google\.com\/macros\/s\/.+\/exec$/.test(url)) { toast("Paste the Web app URL (ends in /exec)"); return; }
  if (!key) { toast("Type the password you put in the script"); return; }
  SheetSync.now().setup(url, key);
  setTimeout(pullSettings, 2000);   // a newly set-up device takes your saved settings
});
$("syncNow").addEventListener("click", () => SheetSync.now().sync());
$("syncOff").addEventListener("click", () => {
  if (!confirm("Stop syncing this side with its Google Sheet on this phone? Your progress stays in the app.")) return;
  SheetSync.now().off();
});
$("syncBadge").addEventListener("click", () => {
  $("backupText").value = JSON.stringify(exportProgress());
  renderColorList();
  $("menu").showModal();
  showMenuPanel("syncPanel");
});
// ---------- settings sync (phone app <-> website) ----------
// Uses the National sheet's script if it's set up, otherwise the Living one. Newest change wins.
function settingsScript() {
  for (const side of ["national", "living"]) {
    const c = readStore(SYNC_SIDES[side].store, {});
    if (c.url && c.key) return { url: c.url, key: c.key, tab: SYNC_SIDES[side].tab };
  }
  return null;
}
async function settingsCall(body) {
  const c = settingsScript();
  if (!c) return null;
  const payload = JSON.stringify(Object.assign({ key: c.key, tab: c.tab }, body));
  let text;
  try {
    const r = await fetch(c.url, { method: "POST", body: payload, headers: { "Content-Type": "text/plain;charset=utf-8" } });
    text = await r.text();
  } catch (err) {
    const H = window.Capacitor?.Plugins?.CapacitorHttp;
    if (!H || !Offline.native) throw err;
    const r = await H.request({ url: c.url, method: "POST", data: payload, headers: { "Content-Type": "text/plain;charset=utf-8" } });
    text = typeof r.data === "string" ? r.data : JSON.stringify(r.data);
  }
  return JSON.parse(text);
}
function pushSettings() {
  if (!readStore(SETTINGS_TIME_KEY, 0)) writeStore(SETTINGS_TIME_KEY, Date.now());   // first upload from this device
  const v = {};
  for (const k of syncedSettings()) { const raw = localStorage.getItem(k); if (raw != null) v[k] = JSON.parse(raw); }
  // Not syncing the layout here: pass along the shared one untouched, for devices that do.
  if (!(LAYOUT_KEY in v)) { const shared = readStore("dexBoxTracker.sharedLayout", null); if (shared) v[LAYOUT_KEY] = shared; }
  settingsCall({ action: "settings-put", settings: { t: readStore(SETTINGS_TIME_KEY, 0), v } }).catch(() => {});
}
async function pullSettings() {
  let res;
  try { res = await settingsCall({ action: "settings-get" }); } catch { return; }
  if (!res || !res.ok) return;   // not set up, or the script doesn't know settings yet
  const remote = res.settings, localT = readStore(SETTINGS_TIME_KEY, 0);
  if (remote && remote.v && remote.v[LAYOUT_KEY]) writeStore("dexBoxTracker.sharedLayout", remote.v[LAYOUT_KEY]);
  // Nothing saved yet: this device's settings become the shared ones (if it has any).
  if (!remote) { if (syncedSettings().some((k) => localStorage.getItem(k) != null)) pushSettings(); return; }
  if ((remote.t || 0) < localT) { pushSettings(); return; }   // this device is newer
  if ((remote.t || 0) === localT) return;
  // The other device changed something: take its settings and redraw.
  settingsApplying = true;
  for (const k of syncedSettings()) {
    if (k in remote.v) writeStore(k, remote.v[k]); else if (k !== LAYOUT_KEY) localStorage.removeItem(k);
  }
  writeStore(SETTINGS_TIME_KEY, remote.t);
  settingsApplying = false;
  spriteChoice = readStore(SPRITES_KEY, {});
  gameOnly = readStore(GAME_ONLY_KEY, {});
  gameChoice = readStore(GAME_KEY, {});
  formSettings = readStore(FORMS_KEY, { on: true, gens: {} });
  colorSettings = readStore(COLORS_KEY, { on: true, gens: {} });
  applyLayout();
  applyCompact();
  showTracker(trackerFor(currentGen));
  toast("Settings updated from your other device");
}

// ---------- box layout: one box under another, or 4 side by side ----------
function applyLayout() {
  const saved = readStore(LAYOUT_KEY, {});
  const perRow = saved.perRow || (saved.grid ? 4 : 1);   // older saves: { grid: true } meant 4
  document.body.classList.toggle("boxes-grid", perRow > 1);
  document.body.style.setProperty("--per-row", perRow);
  $("layoutPerRow").value = String(perRow);
  $("layoutSync").checked = readStore(LAYOUT_SYNC_KEY, false) === true;
}
$("layoutPerRow").addEventListener("change", (e) => { writeStore(LAYOUT_KEY, { perRow: +e.target.value }); applyLayout(); });
$("layoutSync").addEventListener("change", (e) => {
  writeStore(LAYOUT_SYNC_KEY, e.target.checked);
  if (e.target.checked) {
    // Turning it on: use the shared layout if another device set one, otherwise share this device's.
    const shared = readStore("dexBoxTracker.sharedLayout", null);
    if (shared) { settingsApplying = true; writeStore(LAYOUT_KEY, shared); settingsApplying = false; applyLayout(); }
    else settingsChanged();
  }
});
applyLayout();

window.addEventListener("online", () => SheetSync.syncAll());
// While the app/website stays open on screen, check every minute for changes made on your other device.
setInterval(() => {
  if (document.visibilityState !== "visible" || !navigator.onLine) return;
  pullSettings();
  for (const s of Object.values(SYNCS)) if (Date.now() - s.last() > 55000) s.sync();
}, 60000);
document.addEventListener("visibilitychange", () => {
  if (document.visibilityState !== "visible") return;
  for (const s of Object.values(SYNCS)) if (Date.now() - s.last() > 30000) s.sync();
  pullSettings();
});

Offline.recheck();
renderModeSwitch();
showTracker(cur);
SheetSync.render();
SheetSync.syncAll();
pullSettings();
updateWidget(true);   // refresh the home-screen widgets on launch, with a new random Pokémon
setTimeout(() => AutoBackup.write().catch(() => {}), 2500);

// ---------- backup files you save / open yourself ----------
$("saveFileBtn").addEventListener("click", async () => {
  const d = new Date(), two = (n) => String(n).padStart(2, "0");
  const name = `dex-backup-${d.getFullYear()}-${two(d.getMonth() + 1)}-${two(d.getDate())}-${two(d.getHours())}${two(d.getMinutes())}.json`;
  try { toast(`Saved ${name} to ${await AutoBackup.saveFile(name, JSON.stringify(exportProgress()))}`); }
  catch { toast("Couldn't save the backup file"); }
});
$("openFileBtn").addEventListener("click", () => $("openFile").click());
$("openFile").addEventListener("change", async (e) => {
  const f = e.target.files[0];
  e.target.value = "";
  if (!f) return;
  try {
    const text = await f.text();
    JSON.parse(text);
    $("backupText").value = text;
    toast("Backup loaded into the box: tap Restore from code to use it");
  } catch { toast("That file isn't a backup"); }
});

// ---------- badges: version exclusives, trade evolutions, mythicals ----------
const MYTHICAL = new Set(BREEDING.mythical);
const catchKey = (id) => { const file = String(fileOf(id)).replace(/^female\//, ""); return /^\d+$/.test(file) ? file : String(speciesOf(id)); };
// Which games count for a tab (Living tabs: that generation's games).
const badgeGamesOf = (t) => t.living ? (g) => CATCHABLE.games[g][0] === t.g.gen && !CATCHABLE.games[g][2] : catchGamesOf(t);
// Version indexes a Pokémon is limited to in this tab's games ("Red only"), or null.
function exclusiveOf(id, t = cur) {
  if (t.composite) t = trackerByKey(SECTION_KEYS[secOf(id)]);
  const fits = t && (t.living ? (g) => CATCHABLE.games[g][0] === t.g.gen : badgeGamesOf(t));   // Living tabs: all of that generation's games
  if (!fits) return null;
  // excl: which versions can get it for themselves (caught, evolved or bred), per group of games; 0 = all of them.
  const key = catchKey(id), all = CATCHABLE.excl, own = all[fileOf(id)] || all[key];
  const ex = own || (!REGIONAL_FORM.test(nameOf(id)) && !CATCHABLE.at[key] ? all[speciesOf(id)] : null);
  if (!ex) return null;
  const groups = new Set(Object.keys(CATCHABLE.exclAs).filter((g) => fits(+g)).map((g) => CATCHABLE.exclAs[g]));
  const in_ = [...groups].map((g) => ex[g]).filter((v) => v !== undefined);
  return !in_.length || in_.includes(0) ? null : [...new Set(in_.flat())].sort((a, b) => a - b);   // 0: somewhere every version has it
}
// Evolves only by trading (Alakazam, Gengar...): every listed way is a trade (or Legends: Arceus' Linking Cord).
function tradeOnly(id) {
  const info = DETAILS.sp[speciesOf(id)];
  if (!info || !info.e) return false;
  const e = info.e.filter((c) => !/\[(Alola|Galar|Hisui|Paldea)\]/.test(c));
  return e.length > 0 && e.every((c) => /^Trade|Linking Cord/.test(c));
}
// Each version as a small title badge ("Red", "B2", "Sword") in that version's color.
const VERSION_SHORT = { Red: "R", Blue: "B", Yellow: "Y", Gold: "G", Silver: "S", Crystal: "C", Ruby: "Ru", Sapphire: "Sa",
  Emerald: "E", FireRed: "FR", LeafGreen: "LG", Diamond: "D", Pearl: "P", Platinum: "Pt", HeartGold: "HG", SoulSilver: "SS",
  Black: "B", White: "W", "Black 2": "B2", "White 2": "W2", X: "X", Y: "Y", "Omega Ruby": "OR", "Alpha Sapphire": "AS",
  Sun: "Su", Moon: "Mo", "Ultra Sun": "US", "Ultra Moon": "UM", "Let's Go Pikachu": "P", "Let's Go Eevee": "E", Sword: "Sw", Shield: "Sh",
  "Brilliant Diamond": "BD", "Shining Pearl": "SP", Scarlet: "S", Violet: "V" };
function versionIcon(v) {
  const [name, color] = CATCHABLE.versions[v];
  return `<em class="ver-tag" style="--c:${color};--ink:${inkFor(color)}" title="${esc(name)}">${esc(VERSION_SHORT[name] || name)}</em>`;
}
function badgesFor(id, t) {
  const trade = tradeOnly(id), myth = MYTHICAL.has(+speciesOf(id));
  if (!trade && !myth) return "";
  const tip = [trade && "Evolves by trade", myth && "Mythical (event)"].filter(Boolean).join(" · ");
  return `<span class="badges" title="${esc(tip)}">${trade ? "<b>⇄</b>" : ""}${myth ? "<b>★</b>" : ""}</span>`;
}
// Lowest level it's caught at in this tab's games, if that's below the level it evolves at (else 0).
function underLevelOf(id, t = cur) {
  if (t.composite) t = trackerByKey(SECTION_KEYS[secOf(id)]);
  const fits = t && badgeGamesOf(t), lvl = evolveLevel(id);
  if (!fits || !lvl) return 0;
  const key = catchKey(id), regional = REGIONAL_FORM.test(nameOf(id)), all = CATCHABLE.minlv || {};
  const m = all[key] || (!regional && all[speciesOf(id)]) || {};
  const lows = Object.entries(m).filter(([g]) => fits(+g)).map(([, v]) => v);
  const low = lows.length ? Math.min(...lows) : 0;
  return low && low < lvl ? low : 0;
}
window.markBadges = () => {
  const t = cur;
  boxesEl.querySelectorAll(".slot[data-id]").forEach((el) => {
    el.querySelectorAll(".badges, .slot-ver, .slot-under").forEach((x) => x.remove());
    el.classList.remove("excl", "under"); el.style.removeProperty("--oc");
    const id = +el.dataset.id, b = badgesFor(id, t);
    if (b) (el.querySelector(".num") || el).insertAdjacentHTML("beforeend", b);   // next to "#015", off the sprite
    // Version exclusive: the game's icon in the top-right corner and the box tinted its color (like "Where to go").
    const ex = exclusiveOf(id, t);
    if (ex) {
      el.classList.add("excl"); el.style.setProperty("--oc", CATCHABLE.versions[ex[0]][1]);
      el.insertAdjacentHTML("beforeend", `<span class="slot-ver" title="${esc(ex.map((v) => CATCHABLE.versions[v][0]).join(" / "))} only">${ex.map(versionIcon).join("")}</span>`);
    }
    // Can be caught below the level it evolves at: ↓ in the top-left corner.
    const low = underLevelOf(id, t);
    if (low) { el.classList.add("under"); el.insertAdjacentHTML("beforeend", `<b class="slot-under" title="Catchable at Lv ${low} (evolves at Lv ${evolveLevel(id)})">↓</b>`); }
  });
};
window.tagsHtml = (id) => {
  const ex = exclusiveOf(id), tags = [];
  if (ex) tags.push(`<span>${ex.map((v) => `<em class="ver-tag" style="--c:${CATCHABLE.versions[v][1]};--ink:${inkFor(CATCHABLE.versions[v][1])}">${esc(CATCHABLE.versions[v][0])}</em>`).join("")} only</span>`);
  const from = evoFrom(id);
  if (from) tags.push(`<span class="evo-tag">⤴ Can evolve now: you have ${esc(nameOf(from))}${evoNote(id, from)}</span>`);
  const egg = breedFrom(id);
  if (egg) tags.push(`<span class="egg-tag">🥚 Can breed now: you have ${esc(nameOf(egg))}${breedNote(id, egg)}</span>`);
  if (tradeOnly(id)) tags.push(`<span>⇄ Evolves by trade</span>`);
  if (MYTHICAL.has(+speciesOf(id))) tags.push(`<span>★ Mythical · usually event-only</span>`);
  return tags.length ? `<div class="det-tags">${tags.join("")}</div>` : "";
};
window.markBadges();

// ---------- "Can evolve now": missing Pokémon whose earlier stage is already caught in this tab ----------
// A generation's Living tab only holds that generation, so there the earlier stage can be in another Living tab (Golbat → Crobat).
let evoSlots = null;   // slots by section and species: { tab, all: Set of this tab's ids, by: "section|species" -> ids, others: other tabs' progress }
const hasEvo = (x) => done.has(x) || evoSlots.others.some((p) => p.has(x));
function buildEvoSlots() {
  const ids = targetIds(cur), by = new Map();
  const others = cur.living && !cur.composite && !cur.g.home ? TRACKERS.filter((t) => t.living && !t.composite && !t.g.home && t !== cur) : [];
  for (const id of [...ids, ...others.flatMap((t) => targetIds(t))]) { const k = `${secOf(id)}|${+speciesOf(id)}`; if (!by.has(k)) by.set(k, []); by.get(k).push(id); }
  evoSlots = { tab: cur, all: new Set(ids), by, others: others.map((t) => progress[t.key]) };
}
const EVO_HOME = { Alolan: ["usum"], Galarian: ["swsh", "ioa", "ct"], Hisuian: ["pla"], Paldean: ["sv", "kitakami", "blueberry"] };
// In their own region these only evolve into the regional form (Pikachu in Alola, Koffing in Galar).
const EVO_REGION_ONLY = { usum: [26, 103, 105], swsh: [110, 122], ioa: [110, 122], ct: [110, 122] };
const NO_EVOLVE = /\bCap\b|Partner|Cosplay|Rock Star|Belle|Pop Star|Ph\.D|Libre|Bloodmoon|Eternal/;   // these forms never evolve, or aren't evolved into
const LATER_OF = { ...REGIONAL_LATER, 866: "Galarian" };   // later stages only one regional form evolves into
const affixOf = (id) => nameOf(id).replace(POKEMON[+speciesOf(id) - 1], "").trim();   // "Alolan", "♀", "Winter"...
// The caught earlier stage this one can evolve from, or 0.
function evoFrom(id) {
  if (!evoSlots || evoSlots.tab !== cur) buildEvoSlots();
  if (!evoSlots.all.has(id) || done.has(id)) return 0;
  const sp = +speciesOf(id), info = DETAILS.sp[sp], name = nameOf(id);
  if (!info || !info.f || NO_EVOLVE.test(name)) return 0;
  const t = cur.composite ? trackerByKey(SECTION_KEYS[secOf(id)]) : cur, game = t.game && t.game.id;
  let from = (evoSlots.by.get(`${secOf(id)}|${+info.f}`) || []).filter((x) => !NO_EVOLVE.test(nameOf(x)));
  const region = (name.match(REGIONAL_FORM) || [])[1] || "", affix = affixOf(id), need = region ? affix : LATER_OF[sp] || affix;
  const art = from.filter((x) => /Artisan/.test(nameOf(x)));
  if (art.length) from = /Masterpiece/.test(affix) ? art : from.filter((x) => !art.includes(x));
  if (/Dusk/.test(affix) && from.some((x) => /Own Tempo/.test(nameOf(x)))) from = from.filter((x) => /Own Tempo/.test(nameOf(x)));
  else {
    const same = from.filter((x) => affixOf(x) === need), alike = same.length ? same : from.filter((x) => region && nameOf(x).includes(region));
    if (alike.length) from = alike;
    else {
      if (region && t.game && !EVO_HOME[region].includes(game)) return 0;   // Pikachu only becomes Alolan Raichu in Alola
      from = from.filter((x) => !regionOf(x) && !/Own Tempo/.test(nameOf(x)));
    }
    if (!region && (EVO_REGION_ONLY[game] || []).includes(sp)) return 0;
  }
  const sex = info.e.every((c) => /\(female\)/.test(c)) ? "♀" : info.e.every((c) => /\(male\)/.test(c)) ? "♂" : "";   // Combee ♀ → Vespiquen
  if (sex) from = from.filter((x) => !/[♂♀]$/.test(nameOf(x)) || +info.f === 29 || +info.f === 32 || nameOf(x).endsWith(sex));
  return from.find(hasEvo) || 0;
}
// When only a general slot is ticked but one certain form evolves into this.
function evoNote(id, from) {
  const need = LATER_OF[+speciesOf(id)] || (/Dusk/.test(affixOf(id)) && "Own Tempo") || (/Masterpiece/.test(affixOf(id)) && "Artisan");
  return need && !nameOf(from).includes(need) ? ` (has to be the ${need} one)` : "";
}
// ---------- "Can breed now": missing Pokémon that hatch from the Eggs of a later stage you've caught ----------
const HAS_REGIONAL = new Set([...FORM.values()].filter((f) => REGIONAL_FORM.test(f.name)).map((f) => `${f.species}`));
const eggTab = (id) => cur.composite ? trackerByKey(SECTION_KEYS[secOf(id)]) : cur;
const eggGame = (t) => t.game && ({ ioa: "swsh", ct: "swsh", kitakami: "sv", blueberry: "sv" }[t.game.id] || t.game.id);
const canBreedIn = (t) => t.g.home || t.living || (t.g.gen > 1 && !NO_BREEDING.has(eggGame(t)));
// The caught later stage whose Egg (bred with Ditto) hatches as this one, or 0.
function breedFrom(id) {
  if (!evoSlots || evoSlots.tab !== cur) buildEvoSlots();
  if (!evoSlots.all.has(id) || done.has(id)) return 0;
  const sp = +speciesOf(id), t = eggTab(id), name = nameOf(id);
  if (!BR(sp) || !canBreedIn(t) || NO_EVOLVE.test(name) || /Antique|Artisan/.test(name)) return 0;
  const gen = t.g.home || t.living ? 9 : t.g.gen, end = GENS[gen - 1].end, pre = BR(sp)[2];
  // It has to hatch itself: the first stage in this generation, or the one without the Incense (Marill, Chansey...).
  if (pre && pre <= end && !(BABIES[pre]?.[1] && eggGame(t) !== "sv")) return 0;
  if (sp !== 489 && MYTHICAL.has(sp)) return 0;
  const region = regionOf(id), regional = region || HAS_REGIONAL.has(`${sp}`);
  const twin = { 29: [32, 33, 34], 32: [29], 313: [314], 314: [313] }[sp] || [];   // these hatch from each other's Eggs
  const from = sp === 489 ? [490] : [...FAMILY.get(rootOf(sp)), ...(gen < 5 && (sp === 29 || sp === 314) ? [] : twin)]
    .filter((s) => s !== sp && !BR(s)[0].includes(UNDISCOVERED));
  const plain = (x) => affixOf(x).replace(/[♂♀]|\b(Fem|M)ale\b/g, "").trim();
  // Several forms to hatch (Shellos, Flabébé, Pumpkaboo): the parent's form decides. Not for Burmy's cloaks or Deerling's seasons.
  const forms = !regional && ![412, 585, 744].includes(sp) && new Set((evoSlots.by.get(`${secOf(id)}|${sp}`) || []).map(plain)).size > 1;
  for (const s of from) for (const x of evoSlots.by.get(`${secOf(id)}|${s}`) || []) {
    if (!hasEvo(x) || NO_EVOLVE.test(nameOf(x))) continue;
    if (regional && (LATER_OF[s] || regionOf(x)) !== region) continue;
    if (forms && plain(x) !== plain(id)) continue;
    if (sp === 744 && /Own Tempo/.test(name) !== /Dusk/.test(nameOf(x))) continue;
    return x;
  }
  return 0;
}
// What a parent has to hold: an Incense for the babies that need one, an Everstone for a form from another region.
function breedNote(id, from) {
  const sp = +speciesOf(id), t = eggTab(id), game = eggGame(t), inc = BABIES[sp]?.[1], region = regionOf(id);
  if (inc && game !== "sv") return ` (holding ${/^[AEIOU]/.test(inc) ? "an" : "a"} ${inc}${t.living || t.g.home ? "; not needed in Scarlet/Violet" : ""})`;
  if (region === "White-Striped") return "";
  if (region) return t.game && EVO_HOME[region].includes(t.game.id) ? "" : ` (holding an Everstone${t.game || region === "Hisuian" ? "" : `, unless it's bred in ${{ Alolan: "Alola", Galarian: "Galar", Paldean: "Paldea" }[region]}`})`;
  const native = { usum: "Alolan", swsh: "Galarian", sv: "Paldean" }[game];
  return native && [...FORM.values()].some((f) => +f.species === sp && f.name.includes(native)) ? " (holding an Everstone)" : "";
}
window.markEvo = () => {
  buildEvoSlots();
  // With both filters on: everything you can evolve or breed.
  const evoOn = document.body.classList.contains("evo-only"), breedOn = document.body.classList.contains("breed-only"), on = evoOn || breedOn;
  boxesEl.querySelectorAll(".box").forEach((box) => {
    let changed = false;
    for (const s of box.querySelectorAll(".slot[data-id]")) {
      const id = +s.dataset.id, from = evoFrom(id), mark = s.querySelector(".slot-evo");
      if (from && !mark) s.insertAdjacentHTML("beforeend", `<b class="slot-evo" title="Can evolve now: you have ${esc(nameOf(from))}">⤴</b>`);
      else if (!from && mark) mark.remove();
      const egg = breedFrom(id), eggMark = s.querySelector(".slot-egg");
      if (egg && !eggMark) s.insertAdjacentHTML("beforeend", `<b class="slot-egg" title="Can breed now: you have ${esc(nameOf(egg))}">🥚</b>`);
      else if (!egg && eggMark) eggMark.remove();
      const hide = on && !(evoOn && from) && !(breedOn && egg) && !s.classList.contains("keep");   // "keep" = you just marked it: stays until the filter is switched again
      if (s.classList.contains("noevo") !== hide) { s.classList.toggle("noevo", hide); changed = true; }
    }
    if (changed) updateBox(box);
  });
};
const EVO_KEY = "dexBoxTracker.evoOnly";   // per tab, like Missing only
const evoTabs = () => { const v = readStore(EVO_KEY, {}); return v && typeof v === "object" ? v : {}; };
const BREED_KEY = "dexBoxTracker.breedOnly";
const breedTabs = () => { const v = readStore(BREED_KEY, {}); return v && typeof v === "object" ? v : {}; };
const tabBreeds = (t) => t.composite || canBreedIn(t);
window.applyEvo = () => {
  $("breedOnlyWrap").hidden = !tabBreeds(cur);
  $("breedOnly").checked = tabBreeds(cur) && !!breedTabs()[cur.key];
  document.body.classList.toggle("breed-only", $("breedOnly").checked);
  $("evoOnly").checked = !!evoTabs()[cur.key]; document.body.classList.toggle("evo-only", $("evoOnly").checked);
};
for (const [el, key, read, cls] of [["evoOnly", EVO_KEY, evoTabs, "evo-only"], ["breedOnly", BREED_KEY, breedTabs, "breed-only"]]) $(el).addEventListener("change", (e) => {
  const tabs = read();
  if (e.target.checked) tabs[cur.key] = true; else delete tabs[cur.key];
  writeStore(key, tabs);
  document.body.classList.toggle(cls, e.target.checked);
  boxesEl.querySelectorAll(".box.keep, .slot.keep").forEach((b) => b.classList.remove("keep"));
  markEvo();
});
window.applyEvo(); window.markEvo();

// "Exclusives" dropdown (per tab, both sides): show only this tab's version exclusives, either any version's or
// just the ones you can get in the ticked games (White + White 2). Nothing ticked = off.
const EXCL_KEY = "dexBoxTracker.exclOnly";   // { tab key: ["White", "White 2"] or ["any"] }
const exclTabs = () => { const v = readStore(EXCL_KEY, {}); return v && typeof v === "object" ? v : {}; };
const exclVersions = (t) => t.composite || !badgeGamesOf(t) ? [] :
  [...new Set(targetIds(t).flatMap((id) => exclusiveOf(id, t) || []))].sort((a, b) => a - b);
let exclPicked = [];   // version numbers; empty while the filter is on = any version
window.markExcl = () => {
  const on = document.body.classList.contains("excl-only");
  boxesEl.querySelectorAll(".box").forEach((box) => {
    for (const s of box.querySelectorAll(".slot[data-id]")) {
      const ex = on && exclusiveOf(+s.dataset.id);
      s.classList.toggle("offver", on && !(ex && (!exclPicked.length || ex.some((v) => exclPicked.includes(v)))));
    }
    updateBox(box);
  });
};
// The Display menu: its button says what's on. Every filter switches a class on the page, so that's what it watches.
const DISP_CLASS = { "missing-only": "missingOnly", "catch-only": "catchOnly", "gen-only": "genOnly", "evo-only": "evoOnly", "breed-only": "breedOnly" };
function dispSummary() {
  const on = Object.entries(DISP_CLASS).filter(([c]) => document.body.classList.contains(c)).map(([, el]) => $(el).nextElementSibling.textContent);
  if (document.body.classList.contains("excl-only")) on.push(`${exclPicked.length ? exclPicked.map((v) => CATCHABLE.versions[v][0]).join(" + ") : "Version"} exclusives`);
  $("dispText").textContent = on.join(", ") || "Showing everything";
  $("dispMenu").classList.toggle("on", on.length > 0);
  $("dispClear").hidden = !on.length;
}
new MutationObserver(dispSummary).observe(document.body, { attributes: true, attributeFilter: ["class"] });
$("dispClear").addEventListener("click", () => {
  for (const [c, el] of Object.entries(DISP_CLASS)) if (document.body.classList.contains(c)) $(el).click();
  const tabs = exclTabs();
  if (tabs[cur.key]) { delete tabs[cur.key]; writeStore(EXCL_KEY, tabs); applyExcl(); markExcl(); }
});
// A tap outside only closes it: it doesn't also mark the Pokémon under your finger.
document.addEventListener("click", (e) => {
  if (!$("dispMenu").open || !e.target.isConnected || e.target.closest("#dispMenu")) return;
  $("dispMenu").open = false;
  if (e.target.closest("#boxes")) { e.stopPropagation(); e.preventDefault(); }
}, true);
window.applyExcl = () => {
  const vers = exclVersions(cur), saved = [].concat(exclTabs()[cur.key] || []), any = saved.includes("any");
  exclPicked = any ? [] : vers.filter((v) => saved.includes(CATCHABLE.versions[v][0]));
  const on = vers.length > 0 && (any || exclPicked.length > 0);
  document.body.classList.toggle("excl-only", on);
  $("exclRow").hidden = !vers.length;
  dispSummary();
  const item = (name, checked, icon) => `<label><input type="checkbox" data-v="${esc(name)}"${checked ? " checked" : ""}><span>${name === "any" ? "Any version" : esc(name)}</span>${icon}</label>`;
  $("exclList").innerHTML = item("any", on && any, "") + vers.map((v) => item(CATCHABLE.versions[v][0], exclPicked.includes(v), versionIcon(v))).join("");
};
$("exclList").addEventListener("change", (e) => {
  const name = e.target.dataset.v, tabs = exclTabs(), was = [].concat(tabs[cur.key] || []);
  const now = !e.target.checked ? was.filter((x) => x !== name) : name === "any" ? ["any"] : [...was.filter((x) => x !== "any"), name];
  if (now.length) tabs[cur.key] = now; else delete tabs[cur.key];
  writeStore(EXCL_KEY, tabs);
  applyExcl(); markExcl();
});
window.applyExcl(); window.markExcl();

// ---------- "Where to go next": missing Pokémon grouped by catch spot ----------
// Which games "Where to go" looks in for one Pokémon. HOME: its section's games. Living tabs: that generation's games, and
// every game for regional forms (like Stats); all of them on Living HOME, or after tapping another generation's catch spot.
let nextAll = false;
const EVERY_GAME = () => true;
function nextFits(t) {
  if (t.composite) { const bySec = new Map(); return (id) => { const s = secOf(id); if (!bySec.has(s)) bySec.set(s, nextGames(trackerByKey(SECTION_KEYS[s]))); return bySec.get(s); }; }
  if (t.living && (t.g.home || nextAll)) return () => EVERY_GAME;
  const base = nextGames(t);
  return (id) => t.living && regionOf(id) ? EVERY_GAME : base;
}
function nextGames(t) {
  if (t.living) return (g) => LOCATIONS.games[g][0] === t.g.gen;
  return t.game ? (g) => locGameMatch(t.game.id, LOCATIONS.games[g][2]) : (g) => LOCATIONS.games[g][0] === t.g.gen && !LOCATIONS.games[g][2];
}
const NEXT_BEST_KEY = "dexBoxTracker.nextBest", NEXT_UNDER_KEY = "dexBoxTracker.nextUnder";
// method = open it already filtered to one way of catching (from the Stats groups).
function openNext(t, method = "") { nextQuery = ""; nextReturn = null; nextStops = 5; nextMethod = method; nextAll = false; renderNext(t); }
$("nextBtn").addEventListener("click", () => openNext(cur));
// The "How" filter: every way a catch spot counts as. A Super Rod spot is "superrod" and "water"; grass at night is "night" and "wild".
let nextMethod = "";
const TIME_KINDS = new Set(["day", "night", "weekday", "season"]);
const METHODS = [["wild", "🌿 Grass, caves and other normal spots"], ["water", "🎣 Any fishing or surfing"], ["oldrod", "🎣 Old Rod"], ["goodrod", "🎣 Good Rod"],
  ["superrod", "🎣 Super Rod"], ["surf", "🏄 Surfing"], ...LEFT_KINDS.filter(([k]) => !["catch", "water", "evolve", "trade", "breed", "myth", "other"].includes(k))
    .map(([k, name]) => [k, name.replace(/ only$/, "")])];
function methodsOf(g, place, [how, , lv, , when], sp) {
  const label = LOCATIONS.games[g][1], k = specialOf(label, place, how, when || "", sp, lv), out = new Set([k || "wild"]);
  if (TIME_KINDS.has(k)) out.add(specialOf(label, place, how, "", sp, lv) || "wild");
  const own = { "Old Rod": "oldrod", "Good Rod": "goodrod", "Super Rod": "superrod" }[how] || (/^Surfing/.test(how) ? "surf" : "");
  if (own) { out.add(own); out.add("water"); }
  return out;
}
// "Available now": the time, weekday or season a spot needs, against the phone's clock (or one you pick: only until the
// app closes, so it can't be left on the wrong time). Swarms, the radio, slot 2... aren't about the clock, so they stay.
const NEXT_NOW_KEY = "dexBoxTracker.nextNow";
const nextClock = { time: "", day: "", season: "" };   // "" = the phone's clock
const DAYS = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], SEASONS = ["Spring", "Summer", "Autumn", "Winter"];
function gameTime(gen, hour) {   // Morning / Day / Night at that hour (Bulbapedia); Gen 7 only has day and night encounters
  if (gen >= 7) return hour >= 6 && hour < 18 ? "Day" : "Night";
  return hour >= 4 && hour < 10 ? "Morning" : hour >= 10 && hour < (gen === 2 ? 18 : 20) ? "Day" : "Night";
}
const phoneDay = (d = new Date()) => DAYS[d.getDay()], phoneSeason = (d = new Date()) => SEASONS[d.getMonth() % 4];   // Gen 5: a new season every month
const isMoon = (name) => /Moon$/.test(name || "");
const playingMoon = (t) => isMoon(readStore(NEXT_VER_KEY, {})[t.key]);
const phoneTime = (gen, moon) => gameTime(gen, (new Date().getHours() + (moon ? 12 : 0)) % 24);   // Moon and Ultra Moon run 12 hours ahead
function availableNow(when, g, vs, t) {
  if (!when) return true;
  const times = when.match(/\b(Morning|Day|Night)\b/g), days = when.match(/\b(Sun|Mon|Tues|Wednes|Thurs|Fri|Satur)day\b/g), seasons = when.match(/\b(Spring|Summer|Autumn|Winter)\b/g);
  const moon = playingMoon(t) || (vs.length > 0 && vs.every((v) => isMoon(LOCATIONS.versions[v][0])));
  return (!times || times.includes(nextClock.time || phoneTime(LOCATIONS.games[g][0], moon)))
    && (!days || days.includes(nextClock.day || phoneDay())) && (!seasons || seasons.includes(nextClock.season || phoneSeason()));
}
const TIMES = ["Morning", "Day", "Night"];
function clockKinds(whens, gens) {   // which clocks matter for what's missing; gens = the generations with time-of-day spots
  const has = (re) => [...whens].some((w) => re.test(w));
  return { times: TIMES.filter((x) => has(new RegExp(`\\b${x}\\b`))), days: has(/[a-z]day\b/), seasons: has(/Spring|Summer|Autumn|Winter/), gens };
}
function clockHtml(t, kinds, on) {
  if (!kinds.times.length && !kinds.days && !kinds.seasons) return "";
  const pick = (key, now, list) => `<select data-clock="${key}" aria-label="${key}"><option value="">${now} (phone)</option>${
    list.map((x) => `<option${nextClock[key] === x ? " selected" : ""}>${x}</option>`).join("")}</select>`;
  const what = [kinds.times.length && "time", kinds.days && "day", kinds.seasons && "season"].filter(Boolean);
  return `<label class="toggle"><input type="checkbox" id="nextNow"${on ? " checked" : ""}><span>Available now <small>(hides spots the ${
    what.length > 1 ? `${what.slice(0, -1).join(", ")} or ${what.at(-1)}` : what[0]} rules out)</small></span></label>${on ? `<div class="next-clock">${
    kinds.times.length ? pick("time", kinds.gens.size === 1 ? phoneTime([...kinds.gens][0], playingMoon(t)) : "Time now", kinds.times) : ""}${kinds.days ? pick("day", phoneDay(), DAYS) : ""}${
    kinds.seasons ? pick("season", phoneSeason(), SEASONS) : ""}${kinds.gens.has(7) ? `<small>Moon and Ultra Moon run 12 hours ahead: pick your game under Best next places.</small>` : ""}</div>` : ""}`;
}
$("details").addEventListener("change", (e) => {
  if (e.target.id === "nextMethod") { nextMethod = e.target.value; nextStops = 5; renderNext(nextTab || cur, true); return; }
  if (e.target.dataset.clock) { nextClock[e.target.dataset.clock] = e.target.value; renderNext(nextTab || cur, true); return; }
  const key = { nextBest: NEXT_BEST_KEY, nextUnder: NEXT_UNDER_KEY, nextNow: NEXT_NOW_KEY }[e.target.id];
  if (!key) return;
  writeStore(key, e.target.checked);
  renderNext(nextTab || cur, true);
});
let nextTab = null;   // the tab "Where to go next" was opened for
// "Best next places": a route. Take the place with the most missing Pokémon, then keep taking the place that adds
// the most you wouldn't already have from the earlier stops. ver = only what that one version can catch ("" = any).
const NEXT_VER_KEY = "dexBoxTracker.nextVersion";   // { tab key: version name }
let nextStops = 5, nextPlaces = [];
function bestRoute(list, ver, max) {
  const left = list.map((x) => ({ x, ids: [...x.mons].filter(([, m]) => ver === "" || m.vs.includes(+ver)).map(([id]) => id) }));
  const got = new Set(), route = [];
  const all = new Set(left.flatMap((p) => p.ids)).size;
  while (route.length < max && got.size < all) {
    let best = null;
    for (const p of left) { const n = p.ids.filter((id) => !got.has(id)).length; if (n && (!best || n > best.n)) best = { x: p.x, n, ids: p.ids }; }
    best.ids.forEach((id) => got.add(id));
    route.push(best);
  }
  return { route, got: got.size, all };
}
function nextVersion(list) {   // the tab's saved version, if it's still one of the games listed
  const name = readStore(NEXT_VER_KEY, {})[nextTab.key], i = LOCATIONS.versions.findIndex((v) => v[0] === name);
  return i >= 0 && list.some((x) => [...x.mons.values()].some((m) => m.vs.includes(i))) ? String(i) : "";
}
function bestHtml(list) {
  const vers = [...new Set(list.flatMap((x) => [...x.mons.values()].flatMap((m) => m.vs)))].sort((a, b) => a - b);
  const ver = nextVersion(list), { route, got, all } = bestRoute(list, ver, nextStops);
  const games = new Set(list.map((x) => x.g)).size > 1;
  return `<div class="best-head"><b>Best next places</b>${vers.length > 1 ? `<select id="nextVer" aria-label="Game you're playing"><option value="">Any version</option>${
    vers.map((v) => `<option value="${v}"${String(v) === ver ? " selected" : ""}>${esc(LOCATIONS.versions[v][0])}</option>`).join("")}</select>` : ""}</div>
    <ol>${route.map((r) => `<li><button class="best-go" data-key="${esc(r.x.g + "|" + r.x.place)}"><span>${games ? `<small>${esc(LOCATIONS.games[r.x.g][1])}</small> ` : ""}${esc(r.x.place)}</span><b>+${r.n}</b></button></li>`).join("")}</ol>
    <p class="best-foot">${route.length === 1 ? "This place gets" : `These ${route.length} places get`} you ${got} of the ${all} you can still catch.${got < all ? ` <button id="bestMore">Show more</button>` : ""}</p>`;
}
const drawBest = () => { const el = $("nextBestPlaces"); if (el) el.innerHTML = bestHtml(nextPlaces); };
$("details").addEventListener("change", (e) => {
  if (e.target.id !== "nextVer") return;
  const all = readStore(NEXT_VER_KEY, {});
  if (e.target.value) all[nextTab.key] = LOCATIONS.versions[e.target.value][0]; else delete all[nextTab.key];
  writeStore(NEXT_VER_KEY, all);
  nextStops = 5;
  if (readStore(NEXT_NOW_KEY, false)) renderNext(nextTab, true); else drawBest();   // Moon's clock is 12 hours off
});
$("details").addEventListener("click", (e) => {
  if (e.target.id === "bestMore") { nextStops += 5; drawBest(); return; }
  const go = e.target.closest(".best-go");
  if (!go) return;
  nextQuery = $("nextSearch").value = ""; filterNext();
  document.querySelectorAll(".next-focus").forEach((d) => d.classList.remove("next-focus"));
  const d = [...document.querySelectorAll(".next-list > details")].find((x) => x.dataset.key === go.dataset.key);
  if (d) { openPlace(d); d.classList.add("next-focus"); d.scrollIntoView({ block: "start" }); }
});
async function renderNext(t, keepScroll) {
  nextTab = t;
  const head = `<h3>Where to go next</h3>`;
  if (!keepScroll) { $("detailsBody").innerHTML = `${head}<p class="det-none">Loading…</p>`; $("details").hidden = false; nextCard().scrollTop = 0; }
  try { await loadLocations(); } catch { $("detailsBody").innerHTML = `${head}<p class="det-none">Couldn't load catch locations.</p>`; return; }
  if (t.game && NO_LOC_DATA[t.game.id]) {
    $("detailsBody").innerHTML = `${head}<p class="det-none">No catch-location data for ${NO_LOC_DATA[t.game.id]} yet.</p>`;
    return;
  }
  const bestOnly = readStore(NEXT_BEST_KEY, false), underOnly = readStore(NEXT_UNDER_KEY, false);
  const fitsOf = nextFits(t), groups = new Map(), nowhere = [], later = [], byMethod = new Map();
  const clockOn = readStore(NEXT_NOW_KEY, false), whens = new Set(), timeGens = new Set();
  const have = progress[t.key], missing = targetIds(t).filter((id) => !have.has(id));   // t isn't always the tab on screen
  for (const id of missing) {
    // Every spot in this tab's games: [game, place, ways (not trades), version tag, its best rate]
    const spots = [], notNow = [], mine = new Set(), fits = fitsOf(id), entries = spotsOf(id, fits);
    let any = false;
    for (const [g, lines] of entries) {
      if (!fits(g)) continue;
      for (const l of lines) {
        let ways = l[1].filter(([how]) => !/^Trade/.test(how));
        if (ways.length) any = true;
        for (const w of ways) if (w[4]) { whens.add(w[4]); if (/\b(Morning|Day|Night)\b/.test(w[4])) timeGens.add(LOCATIONS.games[g][0]); }
        ways = ways.filter((w) => { const m = methodsOf(g, l[0], w, +speciesOf(id)); m.forEach((x) => mine.add(x)); return !nextMethod || m.has(nextMethod); });
        if (clockOn) ways = ways.filter((w) => availableNow(w[4], g, l[2], t) || !notNow.push(w));
        if (ways.length) spots.push([g, l, ways, l[4] || "", Math.max(...ways.map((w) => w[1] || 0))]);
      }
    }
    mine.forEach((m) => byMethod.set(m, (byMethod.get(m) || 0) + 1));
    if (!any) { nowhere.push(id); continue; }
    if (!spots.length) { if (notNow.length) later.push([id, notNow]); continue; }
    const evoLv = evolveLevel(id);   // found below the level it evolves at → "↓ Lv 15"
    const underOf = (ways) => { const lv = ways.map((w) => w[2]).filter((x) => x > 0); const m = lv.length ? Math.min(...lv) : 0; return evoLv && m && m < evoLv ? m : 0; };
    // Lowest under-leveled spot anywhere in this tab's games, so cards elsewhere can point to it.
    let low = null;
    for (const [g, l, ways] of spots) { const u = underOf(ways); if (u && (!low || u < low.lv)) low = { lv: u, place: l[0], g }; }
    // "Best rates only": just the spot(s) with this Pokémon's highest encounter rate (gifts etc. have none: keep them all).
    const top = Math.max(...spots.map((x) => x[4]));
    for (const [g, l, ways, only, best] of spots) {
      if (bestOnly && top > 0 && best < top) continue;
      if (underOnly && !underOf(ways)) continue;
      const k = `${g}|${l[0]}`;
      if (!groups.has(k)) groups.set(k, { g, place: l[0], mons: new Map() });
      groups.get(k).mons.set(id, { ways, only, best, vs: l[2], under: underOf(ways), evoLv, low });
    }
  }
  const kinds = clockKinds(whens, timeGens), nowOn = clockOn && (kinds.times.length > 0 || kinds.days || kinds.seasons);
  const list = [...groups.values()].sort((a, b) => b.mons.size - a.mons.size || a.place.localeCompare(b.place));
  nextPlaces = list;
  // How to find it there: each method with its rate ("Surfing 30%"), best first, levels in the tooltip.
  const waysText = (ways) => [...new Map(ways.sort((a, b) => (b[1] || 0) - (a[1] || 0)).map((w) => [w[0] + (w[4] || ""), w])).values()]
    .map(([how, pct, , , when]) => `<em>${esc(how)}${pct ? ` <b>${pct}%</b>` : ""}${when ? `<i class="next-when">${whenIcon(when)} ${esc(when)}</i>` : ""}</em>`).join("");
  // Version-exclusive spots: the game's icon in the card's top-right corner and the card tinted its color.
  const onlyVs = (info) => info && info.only && / only$/.test(info.only) && info.vs && info.vs.length ? info.vs : null;
  const chip = (id, info, vs = onlyVs(info)) => `<button class="next-mon${vs ? " only" : ""}${info && info.under ? " under" : info && info.low ? " low" : ""}" data-id="${id}"${vs ? ` title="${esc(info.only)}" style="--oc:${LOCATIONS.versions[vs[0]][1]}"` : ""}>${
    vs ? `<span class="next-ver">${vs.map((v) => { const [name, c] = LOCATIONS.versions[v];
      return `<em class="ver-tag" style="--c:${c};--ink:${inkFor(c)}">${esc(VERSION_SHORT[name] || name)}</em>`; }).join("")}</span>` : ""}${
    info && info.under ? `<b class="next-under" title="Found below the level it evolves at (Lv ${info.evoLv})">↓ Lv ${info.under}</b>`
    : info && info.low ? `<b class="next-under elsewhere" title="Can be caught under-leveled elsewhere: Lv ${info.low.lv} at ${esc(info.low.place)}${multiGame ? ` (${esc(LOCATIONS.games[info.low.g][1])})` : ""}, evolves at Lv ${info.evoLv}">↓ elsewhere</b>` : ""}<img src="${Offline.src(id, setFor(t))}" alt="" loading="lazy"><span>${esc(nameOf(id))}${
    info ? `<span class="next-ways">${waysText(info.ways)}</span>${info.only && !onlyVs(info) ? `<small>${esc(info.only)}</small>` : ""}` : ""}</span></button>`;
  const multiGame = new Set(list.map((x) => x.g)).size > 1;
  // Each place's Pokémon are only drawn when it's opened (the HOME tabs have thousands).
  nextChips = new Map(list.map((x) => [`${x.g}|${x.place}`, () => [...x.mons].sort((a, b) => b[1].best - a[1].best).map(([id, info]) => chip(id, info)).join("")]));
  nextChips.set("later", () => later.map(([id, ways]) => chip(id, { ways, only: "" })).join(""));
  nextChips.set("nowhere", () => nowhere.map((id) => chip(id, null)).join(""));
  const methodName = (METHODS.find(([k]) => k === nextMethod) || [, ""])[1];
  $("detailsBody").innerHTML = `${head}<p class="det-none">${missing.length} missing · ${list.length} place${list.length === 1 ? "" : "s"}, most missing first${nextAll ? ", in every game" : ""}. Tap a Pokémon for details.</p>
    <label class="next-how"><span>How</span><select id="nextMethod"><option value="">Any way</option>${METHODS.filter(([k]) => byMethod.has(k) || k === nextMethod)
      .map(([k, name]) => `<option value="${k}"${k === nextMethod ? " selected" : ""}>${esc(name)} (${byMethod.get(k) || 0})</option>`).join("")}</select></label>
    <div class="det-best">${clockHtml(t, kinds, nowOn)}<label class="toggle"><input type="checkbox" id="nextBest"${bestOnly ? " checked" : ""}><span>Best rates only <small>(each Pokémon only where its encounter rate is highest)</small></span></label>
    <label class="toggle"><input type="checkbox" id="nextUnder"${underOnly ? " checked" : ""}><span>Under-leveled only <small>(evolved Pokémon found below the level they evolve at)</small></span></label></div>
    ${!list.length && missing.length && (nextMethod || nowOn || underOnly) ? `<p class="det-none next-gone">Nothing you're missing ${nextMethod ? `is caught by <b>${esc(methodName.replace(/^\S+ /, ""))}</b> in this tab's games` : "can be caught"}${underOnly ? " under-leveled" : ""}${nowOn ? " right now" : ""}.</p>` : ""}
    ${list.length ? `<div id="nextBestPlaces" class="best-places">${bestHtml(list)}</div>` : ""}
    <input type="search" id="nextSearch" class="next-search" placeholder="Search places (e.g. Route 12, Cave)" value="${esc(nextQuery)}" autocomplete="off">
    <p id="nextNone" class="det-none" hidden>No places match.</p>
    <div class="det-locs next-list">${list.map((x) => `<details data-key="${esc(x.g + "|" + x.place)}" data-place="${esc((LOCATIONS.games[x.g][1] + " " + x.place).toLowerCase())}"><summary>${multiGame ? `<small>${esc(LOCATIONS.games[x.g][1])}</small> ` : ""}${esc(x.place)}${(() => { const n = [...x.mons.values()].filter((m) => m.under).length;
      return n ? `<b class="next-under-flag" title="${n} under-leveled">↓ ${n}</b>` : ""; })()}<span>${x.mons.size}</span></summary>
      <div class="next-mons"></div></details>`).join("")}
    ${later.length ? `<details class="next-later" data-chips="later" data-place="not right now other time day season"><summary>🕒 Not right now (another time, day or season)<span>${later.length}</span></summary><div class="next-mons"></div></details>` : ""}
    ${nowhere.length && !underOnly && !nextMethod ? `<details data-chips="nowhere" data-place="can't be caught here trade evolve breed"><summary>Can't be caught here (trade, evolve or breed)<span>${nowhere.length}</span></summary><div class="next-mons"></div></details>` : ""}</div>`;
  filterNext();
  if (nextFocus) {   // opened from a catch spot: show that place open, or say there's nothing left there
    const f = nextFocus; nextFocus = null;
    const d = [...document.querySelectorAll(".next-list > details")].find((x) => x.dataset.key === f.key);
    if (d) { openPlace(d); d.classList.add("next-focus"); d.scrollIntoView({ block: "start" }); }
    else $("nextNone").insertAdjacentHTML("beforebegin", `<p class="det-none next-gone">Nothing left to catch at <b>${esc(f.place)}</b> in this tab's games${
      bestOnly || nowOn || underOnly ? " (or it's hidden by a filter above)" : ""}.</p>`);
  }
}
let nextFocus = null;
let nextChips = new Map();   // place -> draws its Pokémon
function fillPlace(d) {
  const el = d.querySelector(".next-mons"), draw = nextChips.get(d.dataset.key || d.dataset.chips);
  if (el && draw && !el.childElementCount) el.innerHTML = draw();
}
function openPlace(d) { fillPlace(d); d.open = true; }
$("details").addEventListener("toggle", (e) => { if (e.target.open && e.target.closest(".next-list")) fillPlace(e.target); }, true);
$("details").addEventListener("click", (e) => { const s = e.target.closest(".next-list > details > summary"); if (s) fillPlace(s.parentNode); });   // before it opens: no jump
// Location search in "Where to go next" (kept while the list is open / redrawn).
let nextQuery = "";
function filterNext() {
  const q = nextQuery.trim().toLowerCase(), all = [...document.querySelectorAll(".next-list > details")];
  let shown = 0;
  for (const d of all) { const hit = !q || d.dataset.place.includes(q); d.hidden = !hit; if (hit) shown++; }
  $("nextNone").hidden = shown > 0 || !q;
}
$("details").addEventListener("input", (e) => {
  if (e.target.id !== "nextSearch") return;
  nextQuery = e.target.value;
  filterNext();
});

// Keep the screen on while the app is open (this device only, on by default).
// Phone app: Android's keep-screen-on flag. Browser: the Screen Wake Lock API, taken again when the tab comes back.
const AWAKE_KEY = "dexBoxTracker.keepAwake";
let keepAwake = localStorage.getItem(AWAKE_KEY) !== "false", wakeLock = null;
async function applyKeepAwake() {
  const plugin = window.Capacitor?.Plugins?.KeepAwake;
  if (plugin) { try { await plugin.set({ on: keepAwake }); } catch {} return; }
  if (!("wakeLock" in navigator)) return;
  if (keepAwake && document.visibilityState === "visible" && !wakeLock) {
    try { wakeLock = await navigator.wakeLock.request("screen"); wakeLock.addEventListener("release", () => { wakeLock = null; }); } catch {}
  } else if (!keepAwake && wakeLock) { wakeLock.release(); wakeLock = null; }
}
$("keepAwake").checked = keepAwake;
$("keepAwake").addEventListener("change", (e) => { keepAwake = e.target.checked; localStorage.setItem(AWAKE_KEY, keepAwake); applyKeepAwake(); });
document.addEventListener("visibilitychange", applyKeepAwake);
applyKeepAwake();

// Phone back button (MainActivity asks this first): close whatever is open, one layer at a time.
// true = handled here. With nothing open, the first press only warns and a second one within 2 seconds leaves the app.
let backAt = 0;
window.appBack = () => {
  if ($("menu").open) { $("menu").close(); return true; }
  if (!$("details").hidden) { closeDetails(); return true; }
  if (!$("searchBar").hidden) { closeSearch(); return true; }
  if ($("dispMenu").open) { $("dispMenu").open = false; return true; }
  if (Date.now() - backAt < 2000) { backAt = 0; return false; }
  backAt = Date.now();
  toast("Press back again to leave the app");
  return true;
};
