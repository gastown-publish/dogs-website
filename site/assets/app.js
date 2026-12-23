// Good Dogs: the portraits turn their heads, the walls carry paint, you stand in the queue, one dog fits.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const D = JSON.parse($('#data').textContent), quiet = matchMedia('(prefers-reduced-motion: reduce)'), phone = matchMedia('(max-aspect-ratio: 4/5)')
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), fmt = () => (phone.matches ? 'tall' : 'wide')
// Thai breaks only where the sentence breathes
const write = (el, s) => el.replaceChildren(...(D.lang === 'th' ? s.split(' ').flatMap((w) => [Object.assign(document.createElement('span'), { className: 'nb', textContent: w }), ' ']) : [s]))
const say = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k])

/* ---------- the portrait stage ----------
   Two photographs of the same dog, calm and happy, and for each pixel the way from one to the other. The shader walks
   both pictures along that way, so the head really turns. A depth map lets the nose follow the pointer. The name is
   painted on the wall in the same light as the wall, behind the fur. */
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B,M,T;uniform vec4 fit;uniform vec2 lim,par,hb;uniform float s,flip,wipe;uniform vec3 paint,mean;
float tile(vec2 p,vec2 o){return texture2D(M,(clamp(p,hb,1.-hb)+o)*vec2(.5,.25)).r;}
vec2 way(vec2 p,float r){return (vec2(tile(p,vec2(0.,r)),tile(p,vec2(1.,r)))*255.-127.5)/127.5*lim;}
void main(){
  vec2 u=flip>.5?vec2(1.-v.x,v.y):v,x=u*fit.xy+fit.zw,p=x,q=x;float d=0.;
  for(int i=0;i<5;i++){d=tile(p,vec2(0.,1.))*tile(p,vec2(0.));p=x-s*way(p,2.)-par*d;}
  for(int i=0;i<5;i++)q=x-(1.-s)*way(q,3.)-par*d;
  float k=smoothstep(.2,.8,s);
  vec3 c=mix(texture2D(A,p).rgb,texture2D(B,q).rgb,k);
  float m=mix(tile(p,vec2(0.)),tile(q,vec2(1.,0.)),k);
  vec2 t=texture2D(T,v).rg;
  float r=v.x+.012*sin(v.y*31.)+.007*sin(v.y*83.+2.),w=wipe*1.5;
  float ink=t.r*smoothstep(w-.012,w+.012,r)*step(.0001,1.-wipe)+t.g*smoothstep(w-.38,w-.40,r);
  // the light on the wall also falls on the paint; a few taps so that the grain of the photograph does not show in the letters
  float g=0.;for(int i=0;i<8;i++){float a=float(i)*.785;g+=dot(texture2D(A,p+vec2(cos(a),sin(a)*1.7)*(.007+.004*mod(float(i),2.))).rgb,vec3(.3,.59,.11));}
  float lit=clamp(1.+.55*(g*.125/dot(mean,vec3(.3,.59,.11))-1.),.86,1.07);
  c=mix(c,paint*lit,clamp(ink,0.,1.)*(1.-smoothstep(.35,.8,m)));
  gl_FragColor=vec4(c,1.);
}`
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const pictures = new Map()
const picture = (url) => pictures.get(url) || pictures.set(url, new Promise((ok, no) => { const i = new Image(); i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => { pictures.delete(url); no(new Error(url)) }; i.src = url })).get(url)

class Wall {
  constructor() {
    const c = (this.canvas = document.createElement('canvas')); c.setAttribute('aria-hidden', 'true')
    const gl = (this.gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false })); if (!gl) throw new Error('no webgl')
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o }
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0)
    this.u = {}; for (const n of ['A', 'B', 'M', 'T', 'fit', 'lim', 'par', 'hb', 's', 'flip', 'wipe', 'paint', 'mean']) this.u[n] = gl.getUniformLocation(p, n)
    this.tex = ['A', 'B', 'M', 'T'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(this.u[n], i); return t })
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    this.ink = document.createElement('canvas'); this.dog = null; this.ready = false
    c.addEventListener('webglcontextlost', (e) => { e.preventDefault(); this.ready = false; c.classList.remove('on'); walls = null })
  }
  put(i, src) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src) }
  async show(dog) {
    this.dog = dog; this.ready = false; this.canvas.classList.remove('on'); const f = fmt(), key = (this.key = dog.id + f + Math.random()), base = D.base + dog.id + '-' + f
    dog.stage.insertBefore(this.canvas, $('.hold', dog.stage))
    try {
      const [a, m, b] = await Promise.all([picture(dog.img.currentSrc || base + '-a.webp'), picture(base + '-m.webp'), picture(base + '-b.webp'), document.fonts.load('600 80px Mitr', dog.el.innerText.slice(0, 9))])
      if (this.key !== key) return
      this.put(0, a); this.put(1, b); this.put(2, m); this.f = D.dogs[dog.id][f]; this.hb = [1.5 / m.naturalWidth, 3 / m.naturalHeight]
      this.size(); this.ready = true; this.draw(); this.canvas.classList.add('on')
    } catch (e) { if (this.key === key) this.dog = null }
  }
  size() {
    const r = this.dog.stage.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, phone.matches ? 2 : 1.5), c = this.canvas, w = Math.round(r.width * k), h = Math.round(r.height * k)
    if (!w || !h) return
    if (c.width !== w || c.height !== h) { c.width = w; c.height = h }
    this.gl.viewport(0, 0, w, h); this.cw = r.width; this.ch = r.height
    // the words, exactly where the page has them
    const ink = this.ink, x = ink.getContext('2d'); ink.width = w; ink.height = h; x.setTransform(k, 0, 0, k, 0, 0); x.fillStyle = '#000'; x.fillRect(0, 0, r.width, r.height); x.globalCompositeOperation = 'lighter'; x.textBaseline = 'alphabetic'
    for (const n of $$('.name', this.dog.stage)) {
      const s = getComputedStyle(n), size = parseFloat(s.fontSize); x.font = `600 ${size}px ${s.fontFamily}`; x.fillStyle = n.classList.contains('head') ? '#f00' : '#0f0'
      const m = x.measureText('x'), up = m.fontBoundingBoxAscent, down = m.fontBoundingBoxDescent
      for (const i of $$('i', n)) { const b = i.getBoundingClientRect(); x.fillText(i.textContent, b.left - r.left, b.top - r.top + (b.height - up - down) / 2 + up) }
    }
    this.put(3, ink)
    const pos = getComputedStyle(this.dog.img).objectPosition.split(' ').map((v) => parseFloat(v) / 100), S = Math.max(r.width / this.f.w, r.height / this.f.h), sx = r.width / (this.f.w * S), sy = r.height / (this.f.h * S)
    this.fit = [sx, sy, (1 - sx) * pos[0], (1 - sy) * pos[1]]
  }
  draw() {
    if (!this.ready) return
    const { gl, u, f, dog } = this, fl = dog.flip && !phone.matches
    gl.uniform4fv(u.fit, this.fit); gl.uniform2f(u.lim, f.lim / f.w, f.lim / f.h); gl.uniform2fv(u.hb, this.hb); gl.uniform1f(u.s, dog.s); gl.uniform1f(u.flip, fl ? 1 : 0); gl.uniform1f(u.wipe, dog.open ? dog.wipe : 1)
    gl.uniform2f(u.par, dog.x * .017 * (fl ? -1 : 1), dog.y * .016 * (f.w / f.h)); gl.uniform3fv(u.paint, dog.paint); gl.uniform3fv(u.mean, rgb(f.wall)); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

class Dog {
  constructor(el) {
    Object.assign(this, { el, id: el.dataset.dog, stage: $('.stage', el), img: $('.stage img', el), flip: el.classList.contains('flip'), open: el.classList.contains('open'), s: 0, v: 0, want: 0, x: 0, y: 0, tx: 0, ty: 0, wipe: 0 })
    this.paint = rgb(D.dogs[this.id].paint); const b = $('.hold', el)
    const on = (e) => { if (e.button) return; this.hold(true); this.point(e) }, off = () => this.hold(false)
    for (const t of [this.stage, $('[data-hold]', el)].filter(Boolean)) {
      t.addEventListener('pointerdown', on); t.addEventListener('contextmenu', (e) => e.preventDefault())
      for (const n of ['pointerup', 'pointercancel', 'pointerleave']) t.addEventListener(n, off)
    }
    for (const t of [b, $('[data-hold]', el)].filter(Boolean)) {
      t.addEventListener('keydown', (e) => { if ((e.key === ' ' || e.key === 'Enter') && !e.repeat) { e.preventDefault(); this.hold(true) } })
      t.addEventListener('keyup', (e) => { if (e.key === ' ' || e.key === 'Enter') { e.preventDefault(); off() } }); t.addEventListener('blur', off)
      t.addEventListener('click', (e) => { if (!e.detail) { this.hold(true); setTimeout(off, 1500) } })
    }
    el.addEventListener('pointermove', (e) => { if (e.pointerType !== 'touch' || this.want) this.point(e) }); el.addEventListener('pointerleave', () => { this.tx = this.ty = 0; wake() })
  }
  point(e) { const r = this.stage.getBoundingClientRect(); this.tx = clamp(((e.clientX - r.left) / r.width - (phone.matches ? .5 : this.flip ? .36 : .64)) * 1.8, -1, 1); this.ty = clamp(((e.clientY - r.top) / r.height - .45) * 1.8, -1, 1); wake() }
  hold(on) {
    if (!!this.want === on) return
    this.want = on ? 1 : 0; this.el.classList.toggle('glad-now', on); $('.hold', this.el).setAttribute('aria-pressed', on)
    if (on && !painter(this)) this.plain()
    wake()
  }
  // without WebGL, or with reduced motion: one photograph, then the other
  plain() { if (this.glad) return; const i = (this.glad = new Image()); i.className = 'glad'; i.alt = ''; i.src = `${D.base}${this.id}-${fmt()}-b.webp`; this.img.after(i); i.getBoundingClientRect() }
}

let walls = null
try { if (!quiet.matches) walls = [new Wall(), new Wall()] } catch { walls = null }
const dogs = $$('.dog').map((el) => new Dog(el)), painter = (d) => walls?.find((w) => w.dog === d && w.ready)

let frame = 0, last = 0
function wake() { if (!frame) frame = requestAnimationFrame(tick) }
function tick(now) {
  frame = 0; const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; let more = false
  for (const w of walls || []) {
    const d = w.dog; if (!d || !w.ready) continue
    for (let i = 0; i < 2; i++) { d.v += ((d.want - d.s) * 95 - d.v * 14) * dt / 2; d.s += d.v * dt / 2 }
    const e = 1 - Math.exp(-dt * 7); d.x += (d.tx - d.x) * e; d.y += (d.ty - d.y) * e
    if (Math.abs(d.want - d.s) < .002 && Math.abs(d.v) < .01) { d.s = d.want; d.v = 0 } else more = true
    if (Math.abs(d.tx - d.x) + Math.abs(d.ty - d.y) > .004) more = true
    w.draw()
  }
  if (more) wake()
}

/* ---------- which walls are in view ---------- */
let queued = 0
const look = () => { if (!queued) queued = requestAnimationFrame(place) }
function place() {
  queued = 0; const vh = innerHeight, tops = dogs.map((d) => d.el.getBoundingClientRect()), seen = []
  const o = dogs[0], down = phone.matches ? 0 : clamp(scrollY / (vh * .62), 0, 1)
  if (o.wipe !== down) { o.wipe = down; o.el.classList.toggle('told', down > .5); wake() }
  dogs.forEach((d, i) => { const r = tops[i], next = tops[i + 1]?.top ?? Infinity, a = Math.max(0, r.top), b = Math.min(vh, r.bottom, phone.matches ? Infinity : next); if (b - a > vh * .04) seen.push([b - a, d]); if (phone.matches) d.ty = clamp((r.top - vh * .1) / vh, -1, 1) * .8 })
  if (!walls) return
  seen.sort((a, b) => b[0] - a[0]); const want = seen.slice(0, walls.length).map((s) => s[1])
  for (const d of want) if (!walls.some((w) => w.dog === d)) walls.find((w) => !want.includes(w.dog))?.show(d)
  if (phone.matches) wake()
}
addEventListener('scroll', look, { passive: true }); look()
let turn = 0
const again = () => { cancelAnimationFrame(turn); turn = requestAnimationFrame(() => { for (const w of walls || []) if (w.dog && w.ready) { w.size(); w.draw() } look() }) }
new ResizeObserver(again).observe(document.body); addEventListener('resize', again); document.addEventListener('appearance:change', again)
phone.addEventListener('change', () => { for (const w of walls || []) if (w.dog) w.show(w.dog); for (const d of dogs) { d.glad?.remove(); d.glad = null } })
// a wall that lies under the next one comes back when the keyboard reaches it
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('.dog'); if (!el || phone.matches || !e.target.matches(':focus-visible')) return; const i = dogs.findIndex((d) => d.el === el), next = dogs[i + 1]?.el.getBoundingClientRect().top ?? 1e9; if (next < innerHeight * .8) scrollTo({ top: i ? el.previousElementSibling.getBoundingClientRect().top + scrollY : 0 }) })

/* ---------- stand next to me ---------- */
{
  const s = $('#line'), input = $('input', s), out = $('output', s), reach = $('.reach', s), you = $('.you', s), pic = D.base.replace(/dogs\/$/, '')
  const bodies = $$('.body', s), at = [.1, .2, .26, .31, .4, .48, .56]
  let now = 'mek'
  const show = () => {
    const cm = +input.value, d = D.dogs[now], b = bodies.find((x) => x.dataset.dog === now), kid = cm < 135
    out.textContent = cm; s.style.setProperty('--you', cm); you.style.setProperty('--who', `url(${new URL(`${pic}you-${kid ? 'child' : 'adult'}.webp`, location.href)})`); you.style.setProperty('--ar', kid ? .4527 : .2447)
    let i = at.findIndex((v) => d.cm / cm < v); if (i < 0) i = 7
    write(reach, say(D.say.reach, { n: d.name, c: String(d.cm).replace(/\.5$/, D.lang === 'en' ? '.5' : '.5'), p: D.t.parts[i] }))
    for (const x of bodies) x.setAttribute('aria-pressed', x === b)
    const v = (k) => +b.style.getPropertyValue(k); s.style.setProperty('--mc', d.cm); s.style.setProperty('--mx', v('--x') + v('--w') * .42 + 66 - 14)
  }
  input.addEventListener('input', show)
  for (const b of bodies) { b.addEventListener('click', () => { now = b.dataset.dog; show() }); b.addEventListener('pointerenter', (e) => { if (e.pointerType === 'mouse') { now = b.dataset.dog; show() } }); b.addEventListener('focus', () => { if (b.matches(':focus-visible')) { now = b.dataset.dog; show() } }) }
  show()
}

/* ---------- who fits my life ---------- */
{
  const s = $('#fit'), form = $('form', s), img = $('picture img', s), src = $$('source', s), glad = $('.stage .glad', s), ans = $('.answer', s); let turnNo = 0
  form.addEventListener('submit', (e) => e.preventDefault())
  const smile = (id, n) => picture(`${D.base}${id}-${fmt()}-b.webp`).then((i) => { if (n !== turnNo) return; glad.src = i.src; requestAnimationFrame(() => s.classList.add('glad-now')) }).catch(() => {})
  form.addEventListener('change', async () => {
    const key = [0, 1, 2].map((i) => new FormData(form).get('q' + i)).join(''), [take, leave, why] = D.fit[key], a = D.dogs[take], b = D.dogs[leave], n = ++turnNo
    s.classList.remove('glad-now')
    $('.take', ans).textContent = say(D.say.take, { n: a.name }); $('.why', ans).textContent = D.t.why[take]; $('.not h3', ans).textContent = say(D.say.leave, { n: b.name }); $('.not p', ans).textContent = D.t.not[why][leave]; $('.not img', ans).src = `${D.base}${leave}-face-a.webp`
    const f = $('.first-thing', ans), bal = key[0] === '0' && key[2] === '2'; f.hidden = !bal; if (bal) f.textContent = a.she ? D.t.balcony : D.t.balconyM
    await picture(`${D.base}${take}-${fmt()}-a.webp`).catch(() => {}); if (n !== turnNo) return
    src[0].srcset = `${D.base}${take}-tall-a-720.webp`; src[1].srcset = `${D.base}${take}-tall-a.webp`; img.src = `${D.base}${take}-wide-a.webp`; img.alt = a.alt; s.style.cssText = a.vars; setTimeout(() => smile(take, n), 420)
  })
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); setTimeout(() => smile('moo-ping', turnNo), 700) } }, { threshold: .35 }).observe(s)
}

// links inside the page slide through the walls
for (const a of $$('a[href^="#"]')) a.addEventListener('click', (e) => { const t = $(a.getAttribute('href')); if (!t) return; e.preventDefault(); history.replaceState(null, '', a.hash); t.scrollIntoView({ behavior: quiet.matches ? 'auto' : 'smooth' }) })

/* ---------- keep the place when the language changes ---------- */
for (const a of $$('.swap')) a.addEventListener('click', () => {
  const vh = innerHeight; let id = ''
  dogs.forEach((d, i) => { if (d.el.getBoundingClientRect().top < vh * .4 && (i || dogs[0].wipe > .5)) id = d.id })
  for (const x of ['line', 'fit', 'all']) if ($('#' + x).getBoundingClientRect().top < vh * .4) id = x
  a.href = a.href.split('#')[0] + (id ? '#' + id : '')
})
document.addEventListener('appearance:language', ({ detail: { code } }) => { if (code && code !== D.lang) $('header .swap').click() })
