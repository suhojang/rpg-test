// 첫 화면의 뛰어나오기, 칸 펼치기, 한 방, 등불, 여섯 폭, 「해 볼 것」. 그림은 모두 미리 찍어 둔 것이고, 보내는 곳은 없다
window.ready = true;
const root = document.documentElement, $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const move = root.classList.contains("move"), clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x)), wait = ms => new Promise(r => setTimeout(r, ms));
const narrow = matchMedia("(max-width: 860px)"), buzz = ms => { try { navigator.vibrate?.(ms); } catch {} };

// 1. 첫 화면: 그림 속에 납작하게 있던 영웅이 뛰어나와 쿵. 빈 자리를 누르면 다시 한다
const hero = $(".hero"), again = $(".again");
let busy = false;
const shown = () => new Promise(r => document.hidden ? document.addEventListener("visibilitychange", r, { once: true }) : r());      // 뒤에서 열린 쪽은 보일 때 시작한다
async function leap(first) {
  busy = true;
  hero.classList.remove("go", "land", "still");
  await wait(first ? 1200 : 550);
  hero.classList.add("go");
  await wait(440);
  hero.classList.add("land", "seen");
  if (!first) buzz(40);
  await wait(620);
  hero.classList.add("still");
  busy = false;
}
if (move) {
  if (scrollY > innerHeight / 2) hero.classList.add("go", "land", "seen", "still");
  else {
    busy = true;
    Promise.race([Promise.all([...hero.querySelectorAll("img")].map(i => i.decode().catch(() => {}))), wait(4500)]).then(shown).then(() => leap(true));
  }
  again.hidden = false;
  again.addEventListener("click", () => busy || leap(false));
  addEventListener("pointermove", e => {
    if (e.pointerType !== "mouse" || scrollY > innerHeight) return;
    hero.style.setProperty("--mx", (e.clientX / innerWidth * 2 - 1).toFixed(3));
    hero.style.setProperty("--my", (e.clientY / innerHeight * 2 - 1).toFixed(3));
  }, { passive: true });
}

// 2. 내려갈 때 칸이 병풍처럼 펼쳐진다. 다 펼친 칸은 그대로 둔다
const leaves = move ? $$("main .leaf") : [];
leaves.forEach(x => x.classList.add("turn"));
const fold = $("#fold"), panels = [...fold.children], doors = panels.map(p => p.firstElementChild);
panels.forEach((p, i) => p.style.setProperty("--i", i));      // 여섯 폭이 한 자리에서 본 것처럼 휘게
let open = -1, wide = 0;      // wide: 지금까지 가장 많이 펼친 만큼
function screen6() {
  const box = fold.getBoundingClientRect(), t = move ? clamp((innerHeight * 1.02 - box.top) / (innerHeight * 0.62)) : 1;
  if (narrow.matches) {      // 좁은 화면: 옆으로 넘기는 폭이 가운데에 오면 바로 선다
    const mid = innerWidth / 2;
    panels.forEach((p, i) => {
      const b = p.getBoundingClientRect(), d = clamp((b.left + b.width / 2 - mid) / b.width, -1, 1);
      doors[i].style.transformOrigin = d > 0 ? "0 50%" : "100% 50%";
      doors[i].style.transform = move ? `perspective(1100px) rotateY(${(d * -34).toFixed(2)}deg)` : "";
      doors[i].style.setProperty("--k", (Math.abs(d) * 0.8).toFixed(3));
    });
    return;
  }
  wide = Math.max(wide, t);
  const deg = 9 + (1 - wide) * 58, a = deg * Math.PI / 180, w = panels[0].offsetWidth, c = Math.cos(a), s = Math.sin(a);
  doors.forEach((d, i) => {
    const x = (i - 3) * w * (c - 1), z = i % 2 ? -w * s : 0;
    d.style.transformOrigin = "0 50%";
    d.style.transform = i === open ? "translateZ(70px)" : `translate3d(${x.toFixed(1)}px,0,${z.toFixed(1)}px) rotateY(${(i % 2 ? -deg : deg).toFixed(2)}deg)`;
    panels[i].style.zIndex = i === open ? 1 : 0;
    d.style.setProperty("--k", i === open ? 0 : (deg / 67).toFixed(3));
  });
}
const pick = i => { if (narrow.matches || i === open) return; open = i; if (move) doors.forEach(d => { d.style.transition = "transform .35s cubic-bezier(.2,.8,.3,1)"; }); screen6(); };
doors.forEach((d, i) => {
  d.addEventListener("pointerenter", e => e.pointerType === "mouse" && pick(i));
  d.addEventListener("pointerleave", e => e.pointerType === "mouse" && pick(-1));
  d.addEventListener("click", () => narrow.matches ? panels[i].scrollIntoView({ behavior: move ? "smooth" : "auto", inline: "center", block: "nearest" }) : pick(i));
  d.addEventListener("focus", () => d.matches(":focus-visible") && pick(i));
  d.addEventListener("blur", () => pick(-1));
});
let queued = false;
function look() {
  queued = false;
  if (scrollY < innerHeight) hero.style.setProperty("--sy", (scrollY * 0.05).toFixed(1));
  const rest = root.scrollHeight - innerHeight - scrollY;      // 맨 아래에 닿으면 마지막 칸도 다 펼친다
  for (const x of leaves) {
    if (!x.classList.contains("turn")) continue;
    const u = Math.max(clamp((innerHeight - x.parentElement.getBoundingClientRect().top) / (innerHeight * 0.55)), rest < innerHeight * 0.2 ? clamp(1 - rest / (innerHeight * 0.2)) : 0);
    x.style.setProperty("--u", u.toFixed(3));
    if (u >= 1) x.classList.remove("turn");
  }
  const b = fold.getBoundingClientRect();
  if (b.top < innerHeight * 1.2 && b.bottom > -innerHeight * 0.2) screen6();
}
const ask = () => { if (!queued) { queued = true; requestAnimationFrame(look); } };
addEventListener("scroll", ask, { passive: true });
addEventListener("resize", ask);
fold.addEventListener("scroll", ask, { passive: true });

// 처음 눈에 들어올 때 한 번
const seen = (el, share, f) => { const o = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { o.disconnect(); f(); } }), { threshold: share }); o.observe(el); };

// 3. 한 방: 누르면 바로 친다. 게임의 조작이 아니라 구경이다
const ring = $("#ring");
let back = 0, touched = false;
async function strike() {
  clearTimeout(back);
  ring.querySelectorAll("img").forEach(i => i.decode?.().catch(() => {}));      // 내지르는 순간에 빈 그림이 보이지 않게
  ring.classList.remove("now");
  ring.dataset.s = "low";
  await wait(90);
  ring.style.setProperty("--turn", (Math.random() * 50 - 25).toFixed(0) + "deg");
  ring.dataset.s = "hit";
  ring.classList.add("now");
  if (touched) buzz(45);
  back = setTimeout(() => { ring.classList.remove("now"); ring.dataset.s = "wait"; }, 1700);
}
ring.dataset.s = "wait";
for (const el of [$("#press"), ring]) el.addEventListener("click", () => { touched = true; strike(); });
if (move) seen(ring, 0.5, async () => { await wait(500); if (!touched) strike(); });

// 4. 등불: 자리에 따라 미리 찍어 둔 열세 빛 가운데 둘을 섞는다
const room = $("#room"), lamp = $("#lamp"), light = $(".light .leaf"), faces = $$(".face img");
let at = 3, held = false, sway = 0;
const middle = () => { const r = room.getBoundingClientRect(), f = $(".face").getBoundingClientRect(); return clamp((f.left + f.width * 0.42 - r.left) / r.width, 0.3, 0.8); };
const left = c => narrow.matches ? 0.07 : c - 0.26;      // 넓은 화면에서는 등불이 글을 지나가지 않는다
function shine(v) {
  v = clamp(v, 0, 12);
  const c = middle(), l = left(c), x = v < 6 ? l + (c - l) * v / 6 : c + (0.94 - c) * (v - 6) / 6, i = Math.min(11, Math.floor(v)), f = v - i;
  light.style.setProperty("--x", (x * 100).toFixed(2) + "%");
  faces.forEach((img, k) => { img.style.opacity = k === i ? 1 : k === i + 1 ? f.toFixed(3) : 0; });
  sway = clamp((at - v) * 14, -16, 16);
  light.style.setProperty("--sway", move ? sway.toFixed(1) + "deg" : "0deg");
  at = v; lamp.value = v;
}
const toward = e => { const r = room.getBoundingClientRect(), x = clamp((e.clientX - r.left) / r.width), c = middle(), l = left(c); return x < c ? 6 * (x - l) / (c - l) : 6 + 6 * (x - c) / (0.94 - c); };
faces.forEach(f => f.classList.remove("on"));
shine(3);
lamp.addEventListener("input", () => { held = true; shine(+lamp.value); });
$(".light").addEventListener("pointermove", e => { if (e.pointerType === "mouse" && e.target !== lamp) { held = true; shine(at + (toward(e) - at) * 0.25); } }, { passive: true });
room.addEventListener("pointerdown", e => { held = true; shine(toward(e)); });
room.addEventListener("pointermove", e => { if (e.pointerType !== "mouse" && e.buttons) shine(at + (toward(e) - at) * 0.4); }, { passive: true });
if (move) {
  seen(room, 0.45, () => {      // 처음 한 번은 등불이 스스로 얼굴 앞을 지나간다
    const t0 = performance.now();
    (function step(t) { const u = clamp((t - t0) / 4200); if (held) return; shine(6 - Math.cos(u * 2 * Math.PI - 0.982) * 5.4); if (u < 1) requestAnimationFrame(step); })(t0);
  });
  setInterval(() => { if (Math.abs(sway) > 0.3) { sway *= -0.72; light.style.setProperty("--sway", sway.toFixed(1) + "deg"); } }, 260);
}
look();
screen6();

// 5. 「해 볼 것」에 적은 것을 이 기기에만 남기고, 누르면 한 덩어리의 글로 복사한다. 앱이 나온 뒤에만 있다
const sheet = $("#sheet");
if (sheet) {
  const note = $("#note"), said = $("#said"), boxes = [...sheet.querySelectorAll("input")], key = "trial-" + sheet.dataset.no;
  const keep = () => { try { localStorage.setItem(key, JSON.stringify({ note: note.value, done: boxes.filter(b => b.checked).map(b => b.value) })); } catch {} };
  try {
    const was = JSON.parse(localStorage.getItem(key)) || {};
    note.value = was.note || "";
    boxes.forEach(b => { b.checked = (was.done || []).includes(b.value); });
  } catch {}
  sheet.addEventListener("input", keep);
  $("#copy").hidden = false;
  sheet.addEventListener("submit", async e => {
    e.preventDefault();
    const text = ["[시험판 " + sheet.dataset.no + "]", ...boxes.map(b => (b.checked ? "해 봄: " : "아직: ") + b.value), "", "느낀 점: " + (note.value.trim() || "없음")].join("\n");
    try { await navigator.clipboard.writeText(text); said.textContent = "복사했습니다. 대화에 붙여 넣어 주세요."; }
    catch { said.textContent = "복사하지 못했습니다. 적은 글을 길게 눌러 복사해 주세요."; }
  });
}
