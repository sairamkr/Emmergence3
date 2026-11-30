// ====================================================================================================================
// TRANSITIONS: the joins between the sequences, each on its own so it can be changed without touching the
// sequences either side.
//
//   1. start -> cells        after the first split the ground turns from black to white and the torn edge goes
//   2. cells -> jali         once the card is full: the D chime, the fade to grey, and the moment presses go to the jali
//   3. cells -> environment  the green page coming through, and the old pull-back to the map (SWITCHED OFF)
//   4. jali -> environment   press 9: the arch gateway, after the last column of jali panels, at the right of the view.
//                            A moment later a person steps out from behind its jamb, through the dark doorway, and walks
//                            on to the right, the camera following, laying a line of grass blocks as they go; where they
//                            stop, the D chime and the whole picture turns white; then the view pulls back and taps pop
//                            people in two (4b)
// ====================================================================================================================

// ---------- 1. start -> cells ----------
// after the first split: the view pulls back, the ground turns white, and the torn edge gives way to plain cells
// (the pull-back itself is micro.zk easing to zoomTarget(), in updateMicro())
function updateStartToCells(dt, u, cs) {
    const split = cs.length > 1, e = 1 - Math.exp(-dt * 2.4);
    micro.white += ((split ? 1 : 0) - micro.white) * e; micro.torn += ((split ? 0 : 1) - micro.torn) * (1 - Math.exp(-dt * 3));
    u.torn.value = micro.torn; u.bgCol.value.setRGB(lerp(0.02, 0.985, micro.white), lerp(0.016, 0.98, micro.white), lerp(0.015, 0.97, micro.white));
    document.body.classList.toggle("dark", micro.white < 0.5 || u.gray.value > 0.5);
}

// ---------- 2. cells -> jali ----------
function resetCellsToJali() { micro.grayT = 0; }
function updateCellsToJali(dt, u, cs) {
    // the end: once the page is full and the last chain has settled, everything fades to grey over a few seconds
    const full = cs.length >= MICRO_MAX - 2 && !(micro.pending && micro.pending.length);
    if (full) { const was = micro.grayT || 0; micro.grayT = was + dt; if (was < 0.25 && micro.grayT >= 0.25) chimeFirst(); } // the D chime again as the fade begins
    u.gray.value = full ? smooth(Math.min(1, Math.max(0, (micro.grayT - 0.25) / 1.1))) : 0;
}
// presses go to the jali once the grey has mostly come in
const jaliReady = () => microMat.uniforms.gray.value > 0.6;

// ---------- 3. cells -> environment (switched off: GO_ON is false) ----------
const LAYER_AT = [1e9, 1e9, 1e9, 28]; // only the last is used now: at 28 cells the green page comes through // how many cells it takes for each next picture to come through: map, jali, jali, the green page cellMapsTex.minFilter = THREE.LinearMipmapLinearFilter; cellMapsTex.anisotropy = 4;
function updateCellsToEnvironment(dt, u, cs) {
    // when the map has taken over (or most of the tiling), the green page comes through by reaction diffusion
    const L = micro.layers, maps = cs.filter(c => c.kind === 2).length, jalis = cs.length - maps;
    const GO_ON = false; // the step on to the green page is switched off for now: the tiling stays
    if (GO_ON && L.t[3] < 0 && (maps >= LAYER_AT[3] || jalis === 0)) { L.t[3] = 0; frameArrival(); introZoom = arrival.z0; fitCamera(); hint(""); }
    if (L.t[3] >= 0) L.t[3] += dt;
    const T = reduced ? 0.8 : 2.8, pr = L.t[3] < 0 ? 0 : Math.min(1, L.t[3] / T);
    u.rev.value.set(0, 0, 0, pr);
    if (L.t[3] > T + 0.2) { document.body.classList.remove("dark"); micro.phase = "done"; micro.held = null; enterWait = 0.4; u.rev.value.set(0, 0, 0, 0); }
}
function updatePullBack(dt, u, cs, cx, cy) {
  // the culture has filled the screen: the view pulls back and back, the cells shrink to a fine grain, and that grain
  // is the paper; the paper (already there underneath, seen from very close) pulls back with it and takes over
  const T = reduced ? 1.5 : 5.2, s = Math.min(1, micro.t / T), e = ease(s);
  u.orbC.value.set(cx, cy); u.orbR.value = 1e5; u.wrap.value = 1 + smooth(s / 0.18);
  u.k.value = Math.exp(Math.log(0.045) * e); u.tissueA.value = 1; u.bgA.value = 1;
  u.dissolve.value = -0.12 + 1.24 * smooth((s - 0.5) / 0.5);
  layBugs(cs, true); // again, now the pull-back for this frame is known
  introZoom = arrival.z0 * Math.exp(Math.log(0.25) * (1 - e)); fitCamera();
  if (s >= 1) { micro.phase = "map"; micro.t = 0; u.dissolve.value = -1; u.wrap.value = 0; introZoom = arrival.z0; fitCamera(); }
}

// ---------- 4. jali -> environment ----------
// Once the jali is done (press 8: four columns of carved panels, jali-sequence.js), press 9 sets the arch gateway down
// straight after the last column, as tall as the card, and the camera glides on until it stands at the right of the
// view, the jali beside it, its doorway running off the edge (your mockup). A moment later the first person steps out
// from behind the arch's jamb. As they step out of it, the grass band rolls out from the doorway to the right of the
// view, the D chime plays, and the black turns white: the jali's holes, the doorway and all round go white, the carving
// stays (your Transition previs). They walk on a little and stop; from then on people keep to the line of the grass, and
// the camera follows them along it, the band rolling on ahead. Two pictures make the arch: arch.jpg, the whole of it, drawn
// behind everything; archfront.png, only its frame (the doorway clear), drawn over whoever is inside the doorway, so they
// can be behind the jamb.
const ARCH_TEX = new THREE.TextureLoader().load("arch.jpg");
const ARCH_FRONT_TEX = new THREE.TextureLoader().load("archfront.png"); ARCH_FRONT_TEX.encoding = THREE.sRGBEncoding;
const ARCH_ASP = 636 / 1491, ARCH_FRONT_TOP = 116 / 1491; // the arch's width to its height; where the front picture starts down it
const ENV_PRESSES = 9;     // the arch's press; after it, presses go to the people
const GROUND_Y = 0.985;    // the arch's floor, in card heights down it: where people stand
const PERSON_H = 0.5;      // how tall a person stands, in card heights (the arch is 1)
const ARCH_AT = 0.71;      // where the arch's right edge stands across the view (the jali to its left)
const DOOR_X = 0.47;       // the doorway's left edge (the jamb's inner face), across the arch: the grass starts here
// the arch, in card widths from the jali card's left edge: its left edge and its width (it is as tall as the card)
function archRect() { const Ac = FR.w / FR.h; return { x: jaliPanelsEnd(), w: ARCH_ASP / Ac }; }
// where the camera goes: the arch's right edge ARCH_AT across the view; later following the people along the line
function envPanTarget(stage) {
  const a = archRect(), base = a.x + a.w - ARCH_AT;
  return micro.envFollowX == null ? base : Math.max(base, micro.envFollowX - 0.55);
}
const GRASS_PATH = 0.8; // how far past the arch the first person walks before stopping, in card widths (the camera following, so the arch goes out of view)
const PATH_SPEED = 1.3; // how fast the first person walks out (in their own sizes a second)
const GRASS_TEX = new THREE.TextureLoader().load("green.jpg"); GRASS_TEX.encoding = THREE.sRGBEncoding;
// the grass: flat panels of the olive paper standing face on, side by side in one band, as in your Postcard 4, the
// walker's feet a little below its top edge; each panel a touch lighter or darker than the next, so the joins show
const GRASS_GEO = new THREE.PlaneGeometry(1, 1.6); GRASS_GEO.translate(0.5, 0.08, 0); // from its left edge; its top 0.88 of a band above the feet line, and on down well past the card's foot (cut off there: flush)
const grassMats = [1, 0.95, 1.03, 0.97].map(k => new THREE.MeshBasicMaterial({ map: GRASS_TEX, color: new THREE.Color(k, k, k), depthTest: false, depthWrite: false })); // drawn first, behind the people
const GRASS_BAND = 0.36; // the band's height, of a person's height (the previs)
const grassM = new THREE.Matrix4(), grassS = new THREE.Vector3();
// a panel of the band, from x0 along, width w, at depth z; it grows down from the feet line into place
function layGrass(x0, z, w, personH) {
  const m = new THREE.Mesh(GRASS_GEO, grassMats[micro.grass.length % grassMats.length]); m.matrixAutoUpdate = false; m.frustumCulled = false;
  m.renderOrder = -1; m.userData = { t: 0, x0, z, w, h: GRASS_BAND * personH }; scene.add(m); micro.grass.push(m); placeGrass(m, 0); return m;
}
function placeGrass(m, k) {
  const u = m.userData; m.matrix.makeTranslation(u.x0, 0, u.z).multiply(UPRIGHT).multiply(grassM.makeScale(u.w, Math.max(0.001, u.h * k), 1)); m.matrixWorldNeedsUpdate = true;
}
// the band rolling out to the right edge of the view (and on, as the camera follows): a panel at a time
function rollGrass(dt) {
  const G = micro.grassRoll; if (!G) return;
  const want = screenToTile(FR.x + FR.w * 1.02, 0)[0], g = groundOf(want, GROUND_Y - 0.02); if (!g) return;
  G.t -= dt; while (G.t <= 0 && G.end < g.x) { layGrass(G.end, G.z, G.w, G.h); G.end += G.w; G.t += 0.05; }
  if (G.t < 0) G.t = 0;
}
// the view's height (no pulling back now: the view stays as it is)
const envCyFor = Z => GROUND_Y - (GROUND_Y - 0.5) / Z;
function resetJaliToEnvironment() { (micro.grass || []).forEach(m => scene.remove(m)); micro.grass = []; micro.grassRoll = null; micro.envTapHint = false; micro.envLevel = false; micro.lineZ = null; micro.envFollowX = null; micro.envPathDone = false; micro.envWhite = 0; micro.envChimed = false; micro.envArchT = -1; micro.envWalker = null; micro.envSplitSeen = false; micro.envZoomGo = false; micro.envZ = 1; micro.envCy = 0.5; micro.envPeople = false; }
function jaliToEnvironmentPress(ev) {
  if ((micro.jStage || 0) >= ENV_PRESSES) return;   // after the arch: taps go to the people (environment-sequence.js)
  micro.jStage = (micro.jStage || 0) + 1; micro.envArchT = 0;
  if (!playSound(CRACK, 0.6)) pop(); buzz([12, 40, 20]);
}
// ---------- 4b. people at the arch ----------
// The environment's people, drawn over the screen shader. The paper world is pinned to the arch (its middle at the foot
// of the doorway, a person PERSON_H of the card tall), so as the view pulls back people stay where they stand. They are
// kept on a band of ground from the jamb to the right of the view.
const envPeopleOn = () => !!micro.envPeople;
// people can be tapped only once the arch has gone out of view; from then on it is a level: the camera stays put on the
// grass path, people keep to it within the view, and nothing is drawn behind it but the white (micro.envLevel)
const envTappable = () => envPeopleOn() && (micro.envLevel || ((micro.envWhite || 0) >= 1 && (micro.jPan || 0) >= archRect().x + archRect().w + 0.003));
const tileToScreen = (wx, wy) => { const Z = micro.envZ || 1; return [FR.x + ((wx - (micro.jPan || 0) - 0.5) * Z + 0.5) * FR.w, FR.y + ((wy - (micro.envCy || 0.5)) * Z + 0.5) * FR.h]; };
const screenToTile = (sx, sy) => { const Z = micro.envZ || 1; return [(micro.jPan || 0) + 0.5 + ((sx - FR.x) / FR.w - 0.5) / Z, (micro.envCy || 0.5) + ((sy - FR.y) / FR.h - 0.5) / Z]; };
const groundAt = (sx, sy) => floorAt(sx / innerWidth * 2 - 1, -(sy / innerHeight) * 2 + 1);
const groundOf = (wx, wy) => { const [sx, sy] = tileToScreen(wx, wy); return groundAt(sx, sy); };
function framePeopleAtArch() {
  const R = CFG.people.firstSize, Z = micro.envZ || 1, a = archRect(), want = PERSON_H * Z * FR.h;
  // size: a person PERSON_H of the card tall (at this zoom)
  for (let k = 0; k < 2; k++) {
    const p = toScreen(new THREE.Vector3(0, 0, 0)), q = toScreen(new THREE.Vector3(0, 1, 0)), unit = Math.abs(p[1] - q[1]);
    introZoom *= FIG_H * R * unit / want; fitCamera();
  }
  // place: the paper world's middle at the foot of the doorway
  const g = groundOf(a.x + a.w * 0.7, GROUND_Y - 0.03); if (g) { introCX -= g.x; introCZ -= g.z; fitCamera(); }
  // their ground: a band along the arch's floor, from behind its jamb to the right of the view; once all is white,
  // the whole width of the view and deeper
  // (once it is white, from the doorway on, a way past the right of the view, so they can lead the camera along)
  const wh = (micro.envWhite || 0) >= 1, lv = micro.envLevel;
  const xl = lv ? screenToTile(FR.x + FR.w * 0.03, 0)[0] : wh ? a.x + a.w * DOOR_X : a.x + a.w * 0.21;
  const xr = screenToTile(FR.x + FR.w * 0.97, 0)[0] + (micro.envPathDone && !lv ? 0.5 : 0); // (out of the doorway: room past the view, the camera following; in the level: the view)
  const p0 = groundOf(xl, GROUND_Y - 0.08), p1 = groundOf(xr, GROUND_Y + 0.02);
  if (p0 && p1) Object.assign(BOUNDS, { x0: Math.min(p0.x, p1.x), x1: Math.max(p0.x, p1.x), z0: Math.min(p0.z, p1.z), z1: Math.max(p0.z, p1.z) });
  // the birds' sky: the ground under the whole card (in from its sides a little, and well down from its top, as they fly
  // up above the ground they are over)
  const cs = [[0.08, 0.3], [0.92, 0.3], [0.08, 0.95], [0.92, 0.95]].map(([u, v]) => groundAt(FR.x + u * FR.w, FR.y + v * FR.h)).filter(Boolean);
  if (cs.length === 4) Object.assign(SKY_BOUNDS, { x0: Math.min(...cs.map(g => g.x)), x1: Math.max(...cs.map(g => g.x)), z0: Math.min(...cs.map(g => g.z)), z1: Math.max(...cs.map(g => g.z)) });
  // the sun follows them, so the creatures' shadows are worked out wherever they are
  const cx = (BOUNDS.x0 + BOUNDS.x1) / 2, cz = (BOUNDS.z0 + BOUNDS.z1) / 2, half = Math.max(BOUNDS.x1 - BOUNDS.x0, BOUNDS.z1 - BOUNDS.z0) / 2 + 14;
  sun.target.position.set(cx, 0, cz); sun.position.set(cx - 9, 22, cz - 4); sun.target.updateMatrixWorld();
  const sc = sun.shadow.camera; if (Math.abs(sc.right - half) > 0.5) { Object.assign(sc, { left: -half, right: half, top: half, bottom: -half }); sc.updateProjectionMatrix(); }
  shadowCatcher.position.set(cx, 0.004, cz); shadowCatcher.scale.set(half * 2.4, half * 2.4, 1);
}
// a person has been popped in two: the first time a bird flies up out of the frame from where they stood (birdFliesOff
// in environment-sequence.js; only if the creatures are on)
function envPersonSplit(o) { if (micro.envSplitSeen) return false; micro.envSplitSeen = true; birdFliesOff(o.x, o.z, o.tile); return CREATURES; } // true: the bird is this split's creature
// the first person: from behind the jamb (hidden by the arch's frame), through the dark of the doorway, and on to the
// right, laying grass from the doorway on; GRASS_PATH past the arch they stop
function startPeopleAtArch() {
  micro.envPeople = true; framePeopleAtArch();
  const a = archRect(), R = CFG.people.firstSize;
  const pts = [[a.x + a.w * 0.27, GROUND_Y - 0.02], [a.x + a.w * 0.74, GROUND_Y - 0.02]].map(([x, y]) => groundOf(x, y));
  if (pts.some(p => !p)) return;
  const o = makeCell(pts[0].x, pts[0].z, R, Math.floor(rnd(0, MAPS.length))); o.onGreen = true;
  o.walking = true; o.walkT = 1e9; o.dir = 1; o.archPath = pts.slice(1); // followed in updatePeopleAtArch
  const ae = groundOf(a.x + a.w * DOOR_X, GROUND_Y - 0.02); // the grass starts at the doorway's edge, where they step out
  o.grassFrom = ae ? ae.x : pts[1].x; o.grassTo = null; o.grassZ = pts[1].z; o.grassN = 0;
  micro.lineZ = pts[1].z; // everyone after keeps to this line
  micro.envWalker = o; // once they stop: the D chime and the white, then the view pulls back (updateJaliToEnvironment)
}
// a creature has died: a person steps out where it fell, the reaction-diffusion ink spreading from their feet
// (the name is from when a death laid a green tile)
function tileFromDeath(c) {
  if (!envPeopleOn()) return;
  const o = makeCell(c.x, c.z, CFG.people.firstSize, c.tile ?? Math.floor(rnd(0, MAPS.length))); o.onGreen = true; o.sx = 0.6; o.sy = 1.4;
  inkAt(c.x, c.z, inkSize(o));
  pop(); buzz([10, 20, 10]);
}
// every frame once they are on: the camera kept pinned, the first one led along their path, everyone kept on their
// ground, and whoever stands inside the doorway (behind the arch's floor line, between its sides) marked to be drawn
// behind the arch's frame
function updatePeopleAtArch(dt) {
  framePeopleAtArch();
  const b = BOUNDS, a = archRect(), [, floorY] = tileToScreen(0, GROUND_Y - 0.006), [ax0] = tileToScreen(a.x, 0), [ax1] = tileToScreen(a.x + a.w, 0);
  for (const o of cells) {
    if (o.archPath) {
      const t = o.archPath[0], dx = t.x - o.x, dz = t.z - o.z, d = Math.hypot(dx, dz);
      if (d < o.R * 0.35) { o.archPath.shift(); if (!o.archPath.length) { o.archPath = null; o.walking = false; o.walkT = rnd(1, 2); } }
      else { // an unhurried walk: their speed eased towards PATH_SPEED along the way
        const sp = o.R * PATH_SPEED, k = Math.min(1, dt * 4);
        o.wand = Math.atan2(dz, dx); o.walking = true; o.walkT = 1e9; o.vx += (dx / d * sp - o.vx) * k; o.vz += (dz / d * sp - o.vz) * k;
      }
    }
    if (o === micro.envWalker && o.grassFrom != null) {
      // stepping out of the jamb: the band rolls out to the right, the D chime, the white (updateJaliToEnvironment)
      if (!micro.grassRoll && o.x > o.grassFrom - o.R * 0.3) { micro.grassRoll = { end: o.grassFrom, z: o.grassZ - o.R * 0.05, w: o.R * 1.9, h: FIG_H * o.R, t: 0 }; micro.envPathDone = true; }
      // then on, GRASS_PATH past the arch, and stop
      if (!o.archPath && o.grassTo == null) { const g = groundOf(a.x + a.w + GRASS_PATH, GROUND_Y - 0.02); if (g) { o.grassTo = g.x; o.archPath = [g]; } }
      if (o.grassTo != null && !o.archPath) o.grassFrom = null;
    }
    // (any part of them, the rolling head too, still over the arch: so they are behind it until wholly clear of it)
    const [fx, fy] = toScreen(new THREE.Vector3(o.x, 0, o.z)), mw = FIG_S * o.R * 0.22;
    const [fl] = toScreen(new THREE.Vector3(o.x - mw, 0, o.z)), [fr] = toScreen(new THREE.Vector3(o.x + mw, 0, o.z));
    const inside = !micro.envLevel && fy < floorY && Math.max(fl, fr) > ax0 && Math.min(fl, fr) < ax1; // (in the level the arch is gone)
    if (inside !== o.inside) { o.inside = inside; for (const m of [...o.figs, ...(o.heads || [])]) { if (inside) m.layers.enable(1); else m.layers.disable(1); } }
    if (o.fusing) continue;
    if (micro.lineZ != null) { o.z = micro.lineZ; o.vz = 0; if (Math.abs(Math.cos(o.wand)) < 0.99) o.wand = Math.cos(o.wand) >= 0 ? 0 : Math.PI; } // only along the line, left or right
    const m = Math.min(o.R * 0.9, (b.x1 - b.x0) * 0.3), mz = Math.min(o.R * 0.9, (b.z1 - b.z0) * 0.3);
    if (!o.onGreen) { if (o.x > b.x0 + m) o.onGreen = true; else continue; }
    if (micro.envLevel && o.walking && !o.archPath) { const c = Math.cos(o.wand); if ((c > 0 && o.x > b.x1 - m * 1.6) || (c < 0 && o.x < b.x0 + m * 1.6)) o.wand = c > 0 ? Math.PI : 0; } // at the edge of the view: turn round
    if (o.x < b.x0 + m) o.vx += (b.x0 + m - o.x) * 14 * dt; if (o.x > b.x1 - m) o.vx -= (o.x - b.x1 + m) * 14 * dt;
    if (o.z < b.z0 + mz) o.vz += (b.z0 + mz - o.z) * 14 * dt; if (o.z > b.z1 - mz) o.vz -= (o.z - b.z1 + mz) * 14 * dt;
  }
}
// drawn in layers, inside the card: the screen shader (with the whole arch); whoever is inside the doorway; the arch's
// frame over them, so whoever is behind a jamb is hidden by it; then the rest of the paper world, without its ground
const frontScene = new THREE.Scene(), frontCam = new THREE.OrthographicCamera(0, 1, 0, -1, -1, 1);
// archfront.png is the frame and, left of it, the whole of the arch (its inlaid side panel too), so no part of someone
// behind it shows through; once it turns white, that side panel's darks go white as in the screen shader
const ARCH_SIDE = 0.185; // the side panel: this much of the arch's width from its left edge
const archFront = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.ShaderMaterial({
  uniforms: { map: { value: ARCH_FRONT_TEX }, white: { value: 0 } }, transparent: true, depthTest: false, depthWrite: false,
  vertexShader: "varying vec2 vUv; void main() { vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
  fragmentShader: `uniform sampler2D map; uniform float white; varying vec2 vUv;
    void main() {
      vec4 t = texture2D(map, vUv);
      if (vUv.x < ${ARCH_SIDE}) t.rgb = mix(t.rgb, mix(vec3(0.985, 0.98, 0.97), t.rgb, smoothstep(0.07, 0.24, dot(t.rgb, vec3(0.3, 0.59, 0.11)))), white);
      gl_FragColor = t;
    }` }));
frontScene.add(archFront);
const LEVEL_BG = new THREE.Color(0xfbfaf7), PAGE_BG = new THREE.Color(0x8a8a8a), keepClear = new THREE.Color();
function renderPeopleOnTiles() {
  renderer.setRenderTarget(null); renderer.autoClear = true;
  if (micro.envLevel) { // the level: no screen shader at all, only the page round the card and the white inside it
    renderer.getClearColor(keepClear); renderer.setClearColor(PAGE_BG); renderer.clear();
    renderer.setScissorTest(true); renderer.setScissor(FR.x, innerHeight - FR.y - FR.h, FR.w, FR.h); renderer.setClearColor(LEVEL_BG); renderer.clear();
    renderer.setScissorTest(false); renderer.setClearColor(keepClear);
  } else { renderer.clear(); layerMicro(); }
  const bg = scene.background; scene.background = null; floor.visible = false; shadowCatcher.visible = true; // creature shadows on the ground
  renderer.autoClear = false; renderer.clearDepth();
  renderer.setScissorTest(true); renderer.setScissor(FR.x, innerHeight - FR.y - FR.h, FR.w, FR.h);
  // the grass is drawn first of all, so no one is ever behind it: then whoever is inside the doorway, then the arch's
  // frame, then everyone else
  const inside = cells.filter(o => o.inside).flatMap(o => [...o.figs, ...(o.heads || [])]);
  (micro.grass || []).forEach(m => m.layers.enable(1));
  camera.layers.set(1); renderer.render(scene, camera); camera.layers.set(0); renderer.clearDepth();
  (micro.grass || []).forEach(m => { m.userData.vis = m.visible; m.visible = false; });
  // the arch's frame, in screen pixels (y down)
  const a = archRect(), [x0, y0] = tileToScreen(a.x, ARCH_FRONT_TOP), [x1, y1] = tileToScreen(a.x + a.w, 1);
  Object.assign(frontCam, { left: 0, right: innerWidth, top: 0, bottom: -innerHeight }); frontCam.updateProjectionMatrix();
  archFront.position.set((x0 + x1) / 2, -(y0 + y1) / 2, 0); archFront.scale.set(x1 - x0, y1 - y0, 1);
  archFront.material.uniforms.white.value = micro.envWhite || 0;
  if (!micro.envLevel) renderer.render(frontScene, frontCam); // (in the level the arch is gone)
  // everything else: the ink and the buildings (without the people), then the people over all of it, those inside the
  // doorway already drawn
  const shown = inside.filter(m => m.visible); shown.forEach(m => { m.visible = false; });
  const ppl = cells.flatMap(o => [...o.figs, ...(o.heads || [])]).filter(m => m.visible); ppl.forEach(m => { m.visible = false; });
  renderer.render(scene, camera);
  ppl.forEach(m => { m.visible = true; });
  renderer.clearDepth(); camera.layers.set(2); renderer.render(scene, camera); camera.layers.set(0);
  shown.forEach(m => { m.visible = true; });
  (micro.grass || []).forEach(m => { m.visible = m.userData.vis !== false; });
  renderer.setScissorTest(false); renderer.autoClear = true; floor.visible = true; shadowCatcher.visible = false; scene.background = bg;
}
// every frame while the tissue is up: the arch; the first person stepping out; the pull-back once they stop; the D chime
// and the white once one is popped
function updateJaliToEnvironment(dt, u) {
  const a = archRect(); u.archR.value.set(a.x, a.w);
  if (micro.envArchT >= 0) micro.envArchT += dt;
  // the arch is in place and the camera has arrived: a moment on, the first person steps out
  if (!micro.envPeople && micro.envArchT > 1.4 && Math.abs(panTarget() - (micro.jPan || 0)) < 0.02) startPeopleAtArch();
  // the first person steps out of the jamb (or is popped first): the D chime and the white
  const Wk = micro.envWalker; if (micro.envPeople && !micro.envPathDone && Wk && !cells.includes(Wk)) micro.envPathDone = true;
  if (micro.envPathDone) {
    if (!micro.envChimed) { micro.envChimed = true; chimeFirst(); }
    micro.envWhite = Math.min(1, (micro.envWhite || 0) + dt / 1.2);
  }
  // once it is white the camera follows the first person out (the arch going out of view), then the people along the line
  const W = micro.envWalker, xOf = o => screenToTile(...toScreen(new THREE.Vector3(o.x, 0, o.z)))[0];
  if (!micro.envLevel && micro.envPathDone && W && cells.includes(W) && W.archPath) micro.envFollowX = xOf(W);
  // the arch out of view: the level starts, the camera locked where it is
  if (envTappable() && !micro.envLevel) { micro.envLevel = true; micro.envFollowX = (micro.jPan || 0) + 0.55; }
  if (micro.envLevel && !micro.envTapHint) { micro.envTapHint = true; hint("tap a person to pop them in two"); }
  rollGrass(dt);
  micro.envCy = envCyFor(micro.envZ || 1);
  u.envWhite.value = smooth(micro.envWhite || 0); u.envView.value.set(micro.envZ || 1, micro.envCy);
  if (micro.envPeople) updatePeopleAtArch(dt);
  for (const m of micro.grass || []) if (m.userData.t < 1) { m.userData.t = Math.min(1, m.userData.t + dt / 0.3); placeGrass(m, ease(m.userData.t)); } // growing into place
}

// ---------- their parts of the screen shader (put together in shader.js) ----------
const TRANSITION_UNIFORMS = {
  gray: { value: 0 },
  rev: { value: new THREE.Vector4() },
  dissolve: { value: -1 },
  archFull: { value: ARCH_TEX },
  archFrontT: { value: ARCH_FRONT_TEX },
  archR: { value: new THREE.Vector2() },
  envWhite: { value: 0 },
  envView: { value: new THREE.Vector2(1, 0.5) },
};
const GLSL_TO_ENV_FRONT = `    // a reaction-diffusion front: from its own starting place it spreads across the screen; just ahead of it the new
    // picture comes through only along the pattern's fingers, and the pattern's contour is inked at the edge
    vec3 front(vec2 sp, float pr, float sd){
      if (pr <= 0.0) return vec3(0.0);
      if (pr >= 1.0) return vec3(1.0, 0.0, 0.0);
      vec2 o = res * vec2(0.5 + 0.32 * sin(sd * 2.1), 0.5 + 0.32 * cos(sd * 1.7));
      float d = length(sp - o) / length(res) + (vnoise(sp / 110.0 + sd) - 0.5) * 0.22 + (vnoise(sp / 30.0 + sd * 2.0) - 0.5) * 0.06;
      float f = pr * 1.42 - 0.16;
      vec2 q = sp / (tile * 0.45) + sd * 0.37;
      float rd = lines(q, 0.5), iso = lines(q, 0.44) - lines(q, 0.56);
      float ahead = smoothstep(f + 0.2, f + 0.02, d);
      float m = max(smoothstep(f + 0.015, f - 0.03, d), rd * ahead);
      float band = ahead * smoothstep(f - 0.08, f + 0.01, d);
      return vec3(m, iso * band, band);
    }`;
const GLSL_TO_ENV_REVEAL = `      if (mode == 1 && rev.w > 0.0) {
        vec3 f4 = front(sp, rev.w, 3.9);
        a = max(a * (1.0 - f4.x), f4.y * 0.85); c = mix(c, INK, f4.y);         // and at last the green page beneath
      }
      if (dissolve > -0.5) {
        float n2 = vnoise(sp / 170.0 + seed) * 0.5 + vnoise(sp / 60.0 + seed * 1.7) * 0.3 + vnoise(sp / 16.0) * 0.2;
        float b = smoothstep(dissolve - 0.35, dissolve + 0.35, n2);
        c = mix(mapAt(sp) * (0.96 + 0.08 * n2), c, b);
      }`;
const GLSL_CELLS_TO_JALI_GREY = `      if (!(jaliT > 0.0 && jStage > 3.5)) c = mix(c, mix(vec3(0.78), vec3(0.075), cellIn), gray); // at the end: the space between the cells fades to the jali's stone, the cells to the dark of its openings`;
const GLSL_JALI_TO_ENV = `      if (jaliT > 0.0 && jStage > 8.5) {
        // press 9: the arch, straight after the last column of jali, as tall as the card, black beyond it. When the first
        // person steps out, the black turns white: the jali's holes and the doorway go white, the carving stays
        float Z = envView.x;
        vec2 q = (sp - win.xy) / win.zw;                                        // 0..1 across the card, y down
        float inCard = step(0.0, q.x) * step(q.x, 1.0) * step(0.0, q.y) * step(q.y, 1.0);
        float wx = jPan + 0.5 + (q.x - 0.5) / Z;                                // in card widths from the jali card's left edge
        float wy = envView.y + (q.y - 0.5) / Z;                                 // in card heights from the card's top
        float ax = archR.x, aw = archR.y;
        const vec3 WH = vec3(0.985, 0.98, 0.97);
        if (wx >= ax) c = mix(c, vec3(0.02, 0.016, 0.015), inCard);
        vec3 w = WH;                                                            // what it becomes once white
        if (wx < ax) w = mix(WH, c, smoothstep(0.07, 0.24, dot(c, vec3(0.3, 0.59, 0.11))));   // the jali, its holes gone white
        if (wx >= ax && wx < ax + aw && wy >= 0.0 && wy <= 1.0) {
          vec2 au = vec2((wx - ax) / aw, 1.0 - wy);
          // sampled at a level of detail worked out here (the photo's 1491px over the card's height), not from the pixels
          // beside it, which outside the arch are something else and drew a thin line down its edge
          float lodA = log2(max(1e-3, 1491.0 * Z / (win.w * dpr)));
          vec3 full = texture2DLodEXT(archFull, au, lodA).rgb; c = mix(c, full, inCard);
          float fy = (wy - ${ARCH_FRONT_TOP.toFixed(4)}) / (1.0 - ${ARCH_FRONT_TOP.toFixed(4)});
          vec4 fr = fy >= 0.0 ? texture2DLodEXT(archFrontT, vec2(au.x, 1.0 - fy), lodA) : vec4(full, smoothstep(0.07, 0.24, dot(full, vec3(0.3, 0.59, 0.11))));
          // its frame as it is, and the rest of the photo (the inlaid side panels) with its darks gone white, the doorway too
          w = mix(mix(WH, full, smoothstep(0.07, 0.24, dot(full, vec3(0.3, 0.59, 0.11)))), fr.rgb, au.x < ${ARCH_SIDE} ? 0.0 : fr.a);
        }
        c = mix(c, w, envWhite * inCard);
      }`;
