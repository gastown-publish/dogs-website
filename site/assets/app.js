// Good Dogs: the portraits turn their heads, the walls carry paint, you stand in the queue, one dog fits.
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)]
const D = JSON.parse($('#data').textContent), quiet = matchMedia('(prefers-reduced-motion: reduce)')
// phone: the tall photographs. stack: the words stand under the dog (a phone, a tablet, half a screen). The same limits as in style.css
const phone = matchMedia('(max-aspect-ratio: 1/1), (max-aspect-ratio: 3/2) and (max-width: 959px)'), stack = matchMedia('(max-aspect-ratio: 3/2)')
const clamp = (v, a, b) => Math.min(b, Math.max(a, v)), fmt = () => (phone.matches ? 'tall' : 'wide')
const say = (s, o) => s.replace(/\{(\w)\}/g, (_, k) => o[k])
// one piece for each sentence: a line of its own on a wide wall, running text on the phone
const write = (el, list) => el.replaceChildren(...list.flatMap((s) => [Object.assign(document.createElement('span'), { className: 'say', textContent: s }), ' ']))

/* ---------- the portrait stage ----------
   Two photographs of the same dog, calm and happy, and for each pixel the way from one to the other. The shader walks
   both pictures along that way, so the head really turns. A depth map lets the nose follow the pointer. The name is
   painted on the wall in the same light as the wall, behind the fur. */
const VS = 'attribute vec2 a;varying vec2 v;void main(){v=vec2(a.x*.5+.5,.5-a.y*.5);gl_Position=vec4(a,0.,1.);}'
const FS = `precision highp float;varying vec2 v;uniform sampler2D A,B,M,T;uniform vec4 fit;uniform vec2 lim,par,hb;uniform float s,flip,wipe,lid;uniform vec4 E0,E1,gaze;uniform vec3 paint,mean,hue;const vec3 L=vec3(.299,.587,.114);
float tile(vec2 p,vec2 o){return texture2D(M,(clamp(p,hb,1.-hb)+o)*vec2(.5,.25)).r;}
vec2 way(vec2 p,float r){return (vec2(tile(p,vec2(0.,r)),tile(p,vec2(1.,r)))*255.-127.5)/127.5*lim;}
// an eye: the lids slide over it and meet a little below the middle, the iris moves inside the lids
vec2 eye(vec2 p,vec4 e,vec2 g){
  vec2 o=(p-e.xy)/e.zw;if(dot(o,o)>7.)return p;
  float h=.98*sqrt(max(0.,1.-o.x*o.x/2.6)),up=h*(1.24*lid-1.),low=h*(1.-.76*lid);
  if(o.y<up&&o.y>-2.4)o.y=(o.y+2.4)*(2.4-h)/(up+2.4)-2.4;else if(o.y>low&&o.y<2.4)o.y=2.4-(2.4-o.y)*(2.4-h)/(2.4-low);
  o-=g*(1.-smoothstep(.25,1.3,length(o)));
  return e.xy+o*e.zw;
}
void main(){
  vec2 u=flip>.5?vec2(1.-v.x,v.y):v,x=u*fit.xy+fit.zw,p=x,q=x;float d=0.;
  // the depth runs on past the outline of the dog, so the move is one smooth bend and no edge can tear
  for(int i=0;i<5;i++){d=tile(p,vec2(0.,1.));p=x-s*way(p,2.)-par*d;}
  for(int i=0;i<5;i++)q=x-(1.-s)*way(q,3.)-par*d;
  float k=smoothstep(.2,.8,s);
  vec3 c=mix(texture2D(A,eye(eye(p,E0,gaze.xy),E1,gaze.zw)).rgb,texture2D(B,q).rgb,k);
  vec2 t=texture2D(T,v).rg;
  float r=v.x+.012*sin(v.y*31.)+.007*sin(v.y*83.+2.),w=wipe*1.5;
  float ink=clamp(t.r*smoothstep(w-.012,w+.012,r)*step(.0001,1.-wipe)+t.g*smoothstep(w-.38,w-.40,r),0.,1.);
  if(ink>.003){
    // The wall has a hue, the fur has another one. So the part of the wall's hue in a pixel says how much wall is in it, and the paint
    // takes the place of that part only: single hairs stay in front of the letters, and between them stands the paint, not the bare wall.
    vec3 W=mean*.2,h=mean-dot(mean,L);float n=.2,deep=1.;
    for(int i=0;i<8;i++){
      float a=float(i)*.785;vec2 o=vec2(cos(a),sin(a)*1.7)*(.007+.004*mod(float(i),2.));
      float f=1.-mix(tile(p+o,vec2(0.)),tile(q+o,vec2(1.,0.)),k);W+=mix(texture2D(A,p+o).rgb,texture2D(B,q+o).rgb,k)*f*f;n+=f*f;
      deep=min(deep,mix(tile(p+o*2.6,vec2(0.)),tile(q+o*2.6,vec2(1.,0.)),k));
    }
    W/=n;
    // hue.x: the fur as a rule, hue.y: the fur where it comes closest to the wall, hue.z: the bare wall. Well behind the outline there is no wall at all.
    float fur=mix(hue.x,hue.y,mix(tile(p,vec2(0.)),tile(q,vec2(1.,0.)),k)),wall=clamp((dot(c-dot(c,L),h)/dot(h,h)-fur)/(hue.z-fur),0.,1.)*(1.-smoothstep(.6,.95,deep));
    // the light on the wall also falls on the paint; where the wall is bare the paint covers its grain
    vec3 P=paint*clamp(1.+.55*(dot(W,L)/dot(mean,L)-1.),.86,1.07);c=mix(c,mix(c+(P-W)*wall,P,smoothstep(.84,.97,wall)),ink);
  }
  gl_FragColor=vec4(c,1.);
}`
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16) / 255)
const pictures = new Map()
const picture = (url, rank = 'high') => pictures.get(url) || pictures.set(url, new Promise((ok, no) => { const i = new Image(); i.fetchPriority = rank; i.onload = () => i.decode().then(() => ok(i), () => ok(i)); i.onerror = () => { pictures.delete(url); no(new Error(url)) }; i.src = url })).get(url)
// What you look at is fetched at once. The pictures of the screens further down wait in one queue, six at a time, for as long as a wall in view still waits for its own.
let open = 0, going = 0; const queue = []
const pump = () => { while (!open && going < 6 && queue.length) { const [url, then] = queue.shift(); going++; picture(url, 'low').catch(() => {}).then(() => { going--; then?.(); pump() }) } }
const ahead = (url, then) => { queue.push([url, then]); pump() }
const first = (p) => { let on = true; const off = () => { if (on) { on = false; open--; pump() } }; open++; p.then(off, off); setTimeout(off, 4000); return p }
// the calm photograph in the size that the page itself takes
const calm = (id, f = fmt()) => `${D.base}${id}-${f}-a${f === 'tall' && innerWidth <= 360 ? '-720' : ''}.webp`

class Wall {
  constructor() {
    const c = (this.canvas = document.createElement('canvas')); c.setAttribute('aria-hidden', 'true')
    const gl = (this.gl = c.getContext('webgl', { alpha: false, antialias: false, depth: false, stencil: false, preserveDrawingBuffer: false })); if (!gl) throw new Error('no webgl')
    const sh = (t, s) => { const o = gl.createShader(t); gl.shaderSource(o, s); gl.compileShader(o); if (!gl.getShaderParameter(o, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(o)); return o }
    const p = gl.createProgram(); gl.attachShader(p, sh(gl.VERTEX_SHADER, VS)); gl.attachShader(p, sh(gl.FRAGMENT_SHADER, FS)); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error('link'); gl.useProgram(p)
    gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer()); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 3, -1, -1, 3]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.bindAttribLocation(p, 0, 'a'); gl.vertexAttribPointer(gl.getAttribLocation(p, 'a'), 2, gl.FLOAT, false, 0, 0)
    this.u = {}; for (const n of ['A', 'B', 'M', 'T', 'fit', 'lim', 'par', 'hb', 's', 'flip', 'wipe', 'lid', 'E0', 'E1', 'gaze', 'paint', 'mean', 'hue']) this.u[n] = gl.getUniformLocation(p, n)
    this.tex = ['A', 'B', 'M', 'T'].map((n, i) => { const t = gl.createTexture(); gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, t); for (const [k, v] of [[gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE], [gl.TEXTURE_MIN_FILTER, gl.LINEAR], [gl.TEXTURE_MAG_FILTER, gl.LINEAR]]) gl.texParameteri(gl.TEXTURE_2D, k, v); gl.uniform1i(this.u[n], i); return t })
    gl.pixelStorei(gl.UNPACK_COLORSPACE_CONVERSION_WEBGL, gl.NONE)
    this.ink = document.createElement('canvas'); this.dog = null; this.ready = false
    // a phone may take the graphics away from a page in the background: the photographs stand there at once, and the walls begin again, three times at most
    c.addEventListener('webglcontextlost', () => { if (!walls?.includes(this)) return; for (const w of walls) { w.ready = false; w.canvas.remove() } walls = null; if (lost++ < 3) setTimeout(rise, 500) })
  }
  put(i, src) { const gl = this.gl; gl.activeTexture(gl.TEXTURE0 + i); gl.bindTexture(gl.TEXTURE_2D, this.tex[i]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src) }
  async show(dog) {
    this.dog = dog; this.ready = false; this.canvas.classList.remove('on'); const f = fmt(), key = (this.key = dog.id + f + Math.random()), base = D.base + dog.id + '-' + f
    dog.stage.insertBefore(this.canvas, $('.hold', dog.stage))
    try {
      // the photograph first, then the two files that make it move
      dog.img.loading = 'eager'; const a = await first(picture(calm(dog.id, f))); if (this.key !== key) return
      const [m, b] = await first(Promise.all([picture(base + '-m.webp'), picture(base + '-b.webp'), document.fonts.load('600 80px Mitr', dog.el.innerText.slice(0, 9))]))
      if (this.key !== key) return
      this.put(0, a); this.put(1, b); this.put(2, m); this.f = D.dogs[dog.id][f]; this.hb = [1.5 / m.naturalWidth, 3 / m.naturalHeight]
      this.size(); this.ready = true; this.draw(); this.canvas.classList.add('on')
      const next = scrollY > 0 && dogs[dogs.indexOf(dog) + 1]; if (next) for (const k of 'mb') ahead(`${D.base}${next.id}-${f}-${k}.webp`)
    } catch (e) { if (this.key === key) { this.dog = null; setTimeout(look, 3000) } } // a file did not come: try again
  }
  size() {
    const r = this.dog.stage.getBoundingClientRect(), k = Math.min(devicePixelRatio || 1, phone.matches || innerWidth < 1000 ? 2 : 1.5), c = this.canvas, w = Math.round(r.width * k), h = Math.round(r.height * k)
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
    const pos = getComputedStyle(this.dog.img).objectPosition.split(' '), S = Math.max(r.width / this.f.w, r.height / this.f.h), from = (v, full, seen) => v.endsWith('%') ? (1 - seen) * parseFloat(v) / 100 : -parseFloat(v) / full
    const sx = r.width / (this.f.w * S), sy = r.height / (this.f.h * S); this.fit = [sx, sy, from(pos[0], this.f.w * S, sx), from(pos[1], this.f.h * S, sy)]
  }
  // where each eye would have to look to see the pointer. Close to the nose both turn inwards, as a dog's eyes do.
  aim(ease) {
    const d = this.dog, r = d.stage.getBoundingClientRect(), fl = d.flip && !phone.matches, far = r.height * .36; let rest = 0
    this.f.eyes.forEach((e, i) => {
      const sx = (e[0] - this.fit[2]) / this.fit[0], sy = (e[1] - this.fit[3]) / this.fit[1], X = r.left + (fl ? 1 - sx : sx) * r.width, Y = r.top + sy * r.height
      let x = 0, y = 0
      if (hand) { x = (hand.x - X) / far; y = (hand.y - Y) / far } else if (stack.matches) y = clamp((innerHeight * .5 - Y) / (innerHeight * .55), -1, 1)
      const l = Math.max(1, Math.hypot(x, y)); x = x / l * (fl ? -1 : 1); y /= l
      const g = d.g; g[i * 2] += (x - g[i * 2]) * ease; g[i * 2 + 1] += (y - g[i * 2 + 1]) * ease; rest += Math.abs(x - g[i * 2]) + Math.abs(y - g[i * 2 + 1])
    })
    return rest
  }
  draw() {
    if (!this.ready) return
    const { gl, u, f, dog } = this, fl = dog.flip && !phone.matches
    gl.uniform4fv(u.fit, this.fit); gl.uniform2f(u.lim, f.lim / f.w, f.lim / f.h); gl.uniform2fv(u.hb, this.hb); gl.uniform1f(u.s, dog.s); gl.uniform1f(u.flip, fl ? 1 : 0); gl.uniform1f(u.wipe, dog.open ? dog.wipe : 1)
    const calm = clamp(1 - dog.s * 1.6, 0, 1), g = dog.g; gl.uniform1f(u.lid, dog.lid * calm); gl.uniform4fv(u.E0, f.eyes[0]); gl.uniform4fv(u.E1, f.eyes[1]); gl.uniform4f(u.gaze, g[0] * .36 * calm, g[1] * .27 * calm, g[2] * .36 * calm, g[3] * .27 * calm)
    gl.uniform2f(u.par, dog.x * .017 * (fl ? -1 : 1), dog.y * .016 * (f.w / f.h)); gl.uniform3fv(u.paint, dog.paint); gl.uniform3fv(u.mean, rgb(f.wall)); gl.uniform3fv(u.hue, f.hue); gl.drawArrays(gl.TRIANGLES, 0, 3)
  }
}

class Dog {
  constructor(el) {
    Object.assign(this, { el, id: el.dataset.dog, stage: $('.stage', el), img: $('.stage img', el), flip: el.classList.contains('flip'), open: el.classList.contains('open'), s: 0, v: 0, want: 0, x: 0, y: 0, tx: 0, ty: 0, wipe: 0, g: [0, 0, 0, 0], lid: 0, shut: 0 })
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
  // without WebGL, or with reduced motion: one photograph, then the other, and the name behind the outline of each
  plain() {
    if (this.glad) return
    const i = (this.glad = new Image()), m = new Image(); i.className = 'glad'; i.alt = ''; i.src = `${D.base}${this.id}-${fmt()}-b.webp`; m.src = `${D.base}${this.id}-${fmt()}-v.webp`; this.img.parentNode.after(i); i.getBoundingClientRect()
    m.decode().then(() => this.el.classList.add('both'), () => {})
  }
}

// the hand of the visitor, anywhere in the window
let hand = null, handOff = 0
addEventListener('pointermove', (e) => { hand = { x: e.clientX, y: e.clientY }; wake() }, { passive: true })
addEventListener('pointerdown', (e) => { clearTimeout(handOff); hand = { x: e.clientX, y: e.clientY }; wake() }, { passive: true })
for (const n of ['pointerup', 'pointercancel']) addEventListener(n, (e) => { if (e.pointerType !== 'mouse') handOff = setTimeout(() => { hand = null; wake() }, 900) }, { passive: true })
document.documentElement.addEventListener('pointerleave', () => { hand = null; wake() })

let walls = null, lost = 0
const paint = () => { try { if (!quiet.matches) walls = [new Wall(), new Wall()] } catch { walls = null } }
const rise = () => { if (document.hidden) document.addEventListener('visibilitychange', rise, { once: true }); else { paint(); look() } }
paint()
const dogs = $$('.dog').map((el) => new Dog(el)), painter = (d) => walls?.find((w) => w.dog === d && w.ready)

const here = (i) => i.complete && i.naturalWidth
for (const d of dogs) if (!here(d.img)) { d.el.classList.add('wait'); d.img.addEventListener('load', () => { d.el.classList.remove('wait'); look() }, { once: true }) }

let frame = 0, last = 0
function wake() { if (!frame) frame = requestAnimationFrame(tick) }
function tick(now) {
  frame = 0; const dt = Math.min(.034, (now - last) / 1000 || .016); last = now; let more = false
  for (const w of walls || []) {
    const d = w.dog; if (!d || !w.ready) continue
    for (let i = 0; i < 2; i++) { d.v += ((d.want - d.s) * 95 - d.v * 14) * dt / 2; d.s += d.v * dt / 2 }
    const e = 1 - Math.exp(-dt * 7); d.x += (d.tx - d.x) * e; d.y += (d.ty - d.y) * e
    if (Math.abs(d.want - d.s) < .002 && Math.abs(d.v) < .01) { d.s = d.want; d.v = 0 } else more = true
    if (w.aim(1 - Math.exp(-dt * 15)) > .012) more = true
    if (d.shut) { const t = (now - d.shut) / 1000; d.lid = t < .075 ? Math.max(0, t / .075) : t < .105 ? 1 : t < .26 ? 1 - (t - .105) / .155 : 0; if (t < .26) more = true; else d.shut = 0 }
    if (Math.abs(d.tx - d.x) + Math.abs(d.ty - d.y) > .004) more = true
    w.draw()
  }
  if (more) wake()
}

// they blink, as anyone does who looks at you for a long time
const blink = () => { for (const w of walls || []) if (w.ready && w.dog && !w.dog.want) w.dog.shut = performance.now(); wake(); setTimeout(blink, 2800 + Math.random() * 4600) }
if (walls) setTimeout(blink, 2200)

/* ---------- which walls are in view ---------- */
const bar = $('meta[name=theme-color]'), grounds = [...dogs.map((d) => d.el), $('#line'), $('#fit'), $('#all')]; let queued = 0, tint = ''
const look = () => { if (!queued) queued = requestAnimationFrame(place) }
function place() {
  queued = 0; const vh = innerHeight, tops = dogs.map((d) => d.el.getBoundingClientRect()), seen = []
  // the bars of the browser, and what a finger pulls into view above the page, take the colour of the wall at the top
  const c = getComputedStyle(grounds.findLast((e) => e.getBoundingClientRect().top < 1) || grounds[0]).backgroundColor; if (c !== tint) bar.content = document.documentElement.style.backgroundColor = tint = c
  const o = dogs[0], down = stack.matches ? 0 : clamp(scrollY / (vh * .62), 0, 1)
  if (o.wipe !== down) { o.wipe = down; o.el.classList.toggle('told', down > .5); wake() }
  dogs.forEach((d, i) => { const r = tops[i], next = tops[i + 1]?.top ?? Infinity, a = Math.max(0, r.top), b = Math.min(vh, r.bottom, stack.matches ? Infinity : next); if (b - a > vh * .04) seen.push([b - a, d]); if (stack.matches) d.ty = clamp((r.top - vh * .1) / vh, -1, 1) * .8 })
  // the wall in view first, then the ones that come next
  const low = seen.at(-1)?.[1]; if (low && here(low.img)) for (const d of dogs.slice(dogs.indexOf(low) + 1).slice(0, scrollY > 0 ? 3 : 2)) if (!d.soon) { d.soon = true; ahead(calm(d.id), () => (d.img.loading = 'eager')) }
  if (!walls) { for (const [, d] of seen) d.plain(); return } // ready before the hand comes
  seen.sort((a, b) => b[0] - a[0]); const want = seen.slice(0, walls.length).map((s) => s[1])
  for (const d of want) if (!walls.some((w) => w.dog === d)) walls.find((w) => !want.includes(w.dog))?.show(d)
  wake()
}
addEventListener('scroll', look, { passive: true }); look()
/* a name keeps clear of the text under it, however many lines the window makes of that text */
const pen = document.createElement('canvas').getContext('2d')
function settle() {
  const all = dogs.flatMap((d) => $$('.name', d.stage).map((n) => { const head = n.classList.contains('head'); return [d.el, n, head ? '--maxh' : '--max', $(head ? '.first' : '.text', d.el).offsetTop] })), two = all.filter(([, n]) => n.classList.contains('two'))
  const flat = (on) => two.forEach(([, n], i) => n.classList.toggle('flat', on(i))), sizes = () => two.map(([, n]) => parseFloat(getComputedStyle(n).fontSize))
  if (stack.matches) { for (const [el, , key] of all) el.style.removeProperty(key); return flat(() => false) }
  const most = ([, n, , top]) => {
    const s = getComputedStyle($('.ink', n)), w = $$('i', n), lh = parseFloat(s.lineHeight) / parseFloat(s.fontSize) * 100, rows = [...new Set(w.map((i) => i.offsetTop))]
    pen.font = `600 100px ${s.fontFamily}`; const m = pen.measureText(w.filter((i) => i.offsetTop === rows.at(-1)).map((i) => i.textContent).join(' '))
    const deep = (rows.length - 1) * lh + (lh - m.fontBoundingBoxAscent - m.fontBoundingBoxDescent) / 2 + m.fontBoundingBoxAscent + m.actualBoundingBoxDescent
    return Math.max(32, (top - parseFloat(s.paddingTop) - 1.25 * parseFloat(getComputedStyle(document.body).fontSize)) / deep * 100)
  }
  const set = (list) => { const m = list.map(most); list.forEach(([el, , key], i) => el.style.setProperty(key, m[i].toFixed(1) + 'px')) }
  // two short lines stand larger than one long one, except in a low window: measure both and keep the larger
  flat(() => true); set(two); const one = sizes(); flat(() => false); set(all); const both = sizes()
  if (one.some((v, i) => v > both[i] * 1.03)) { flat((i) => one[i] > both[i] * 1.03); set(two) }
}
settle(); document.fonts.ready.then(() => again())
let turn = 0
const again = () => { cancelAnimationFrame(turn); turn = requestAnimationFrame(() => { settle(); for (const w of walls || []) if (w.dog && w.ready) { w.size(); w.draw() } look() }) }
new ResizeObserver(again).observe(document.body); addEventListener('resize', again); document.addEventListener('appearance:change', again)
phone.addEventListener('change', () => { for (const w of walls || []) if (w.dog) w.show(w.dog); for (const d of dogs) { d.glad?.remove(); d.glad = null; d.el.classList.remove('both') } })
// a wall that lies under the next one comes back when the keyboard reaches it
document.addEventListener('focusin', (e) => { const el = e.target.closest?.('.dog'); if (!el || stack.matches || !e.target.matches(':focus-visible')) return; const i = dogs.findIndex((d) => d.el === el), next = dogs[i + 1]?.el.getBoundingClientRect().top ?? 1e9; if (next < innerHeight * .8) scrollTo({ top: i ? el.previousElementSibling.getBoundingClientRect().top + scrollY : 0 }) })

/* ---------- stand next to me ----------
   One centimetre is the same for you and for every dog. The dog you pick steps up to you, and the arm turns at the
   shoulder until the hand lies on its head. If the hand does not reach that far down, you go down on your heels. */
{
  const s = $('#line'), input = $('input', s), out = $('output', s), reach = $('.reach', s), bodies = $$('.body', s), figs = $$('.fig', s), row = $('.row', s), grip = $('.grip', s), at = [.1, .2, .26, .31, .4, .48, .56], rad = Math.PI / 180
  const rot = ([x, y], a) => [x * Math.cos(a * rad) - y * Math.sin(a * rad), x * Math.sin(a * rad) + y * Math.cos(a * rad)], less = (a, b) => [a[0] - b[0], a[1] - b[1]], bend = (t) => clamp(-t * .72, -34, 34)
  // places for a name over its head, the best first: low and high in turn, a touch higher, beside its own line, the other height, above both. All in letter heights
  const TOP = document.documentElement.lang === 'th' ? 1.35 : .85, places = (d) => [[d, 0], [d + .15, 0], [d + .3, 0], [d, -.4], [d, .4], [1 - d, 0], [1 - d, -.4], [1 - d, .4], [2, 0], [2, -.4], [2, .4]]
  const hit = (a, b) => (a.l < b.r - .25 && a.r > b.l + .25 && a.low < b.low + TOP + .1 && a.low > b.low - 1.52) || (a.c > b.l + .05 && a.c < b.r - .05 && a.y < b.low + TOP && a.low > b.low + .32) || (b.c > a.l && b.c < a.r && b.y < a.low + 1.4 && b.low > a.low + .34)
  let now = 'charlie'; const total = +getComputedStyle(s).getPropertyValue('--total') + 92, unit = () => bodies[0].getBoundingClientRect().height / bodies[0].style.getPropertyValue('--h')
  // the point of the hand in centimetres: from the left of the figure, above the ground
  const point = (f, cm, t, c) => { const u = rot(less(f.w, f.p), t), v = rot(less(c, f.w), t + bend(t)); return [(f.p[0] + u[0] + v[0] - f.box[0]) / f.one * cm, (f.box[3] - f.p[1] - u[1] - v[1]) / f.one * cm] }
  const find = (f, cm, high, c, hang) => { let lo = -70, hi = hang; if (point(f, cm, hi, c)[1] > high) return null; for (let i = 0; i < 24; i++) { const m = (lo + hi) / 2; if (point(f, cm, m, c)[1] > high) lo = m; else hi = m } return hi }
  const show = (live) => {
    const cm = +input.value, d = D.dogs[now], b = d.body, high = b.h * (1 - b.head[1]), kid = cm < 135 && D.you.small; let pose = kid ? 'small' : 'stand', f = D.you[pose], c = f.c, t = find(f, cm, high, c, f.hang - 9), down = 0
    if (t === null) t = find(f, cm, high, (c = f.tip), f.hang)
    if (t === null && !kid) { down = 1; pose = 'crouch'; f = D.you.crouch; t = find(f, cm, high, (c = f.c), f.hang); if (t === null) t = f.hang }
    if (t === null) { down = 2; t = f.hang; c = f.tip }
    const [hx] = point(f, cm, t, c)
    s.classList.toggle('live', !!live); out.textContent = cm; s.style.setProperty('--you', cm); s.style.setProperty('--turn', t.toFixed(2) + 'deg'); s.style.setProperty('--wrist', bend(t).toFixed(2) + 'deg')
    for (const g of figs) g.hidden = g.dataset.pose !== pose
    grip.hidden = pose === 'crouch'; const room = stack.matches ? total : Math.max(total, row.clientWidth / unit())
    // the queue closes up behind the one who stepped forward
    let x = hx - b.w * b.head[0]; const mine = x, wide = (e) => D.dogs[e.dataset.dog].body.w, rest = bodies.filter((e) => e.dataset.dog !== now), last = wide(rest.at(-1)); x += Math.max(b.w * .93, 62)
    // and always ends at the right margin, however far down the hand had to go
    const step = clamp((room - x - last) / rest.slice(0, -1).reduce((n, e) => n + wide(e), 0), .38, .8)
    for (const e of bodies) if (e.dataset.dog === now) { e.style.setProperty('--x', mine.toFixed(1)); e.style.setProperty('--s', (b.w * .9).toFixed(1)); e.setAttribute('aria-pressed', 'true') }
    rest.forEach((e, i) => { const w = wide(e); e.style.setProperty('--x', x.toFixed(1)); e.style.setProperty('--s', (i === rest.length - 1 ? w : w * step).toFixed(1)); e.setAttribute('aria-pressed', 'false'); x += w * step })
    // no name touches the name or the line of another: each takes its first free place, and where there is none, the one before it moves
    const U = unit(), set = []; let tries = 3000
    const names = rest.map((e) => { const t = $('.tag', e), em = parseFloat(getComputedStyle(t).fontSize), v = (p) => +e.style.getPropertyValue(p) * U / em; return { c: v('--x') + v('--hx'), y: v('--he'), w: t.offsetWidth / em / 2 } })
    const put = (i) => i === names.length || places(i % 2).some(([lv, dx]) => { const { c, y, w } = names[i], a = { c, y, l: c + dx - w, r: c + dx + w, low: y + 1.315 + 1.69 * lv, lv, dx }; set.length = i; return tries-- > 0 && !set.some((b) => hit(a, b)) && (set.push(a), put(i + 1)) })
    const ok = put(0); rest.forEach((e, i) => { e.style.setProperty('--lv', ok ? set[i].lv : i % 2); e.style.setProperty('--dx', ok ? set[i].dx : 0) })
    s.style.setProperty('--mc', d.cm); s.style.setProperty('--mx', (mine + b.w * .42).toFixed(1))
    let i = at.findIndex((v) => d.cm / cm < v); if (i < 0) i = 7
    write(reach, [...say(D.say.reach, { n: d.name, c: String(d.cm), p: D.t.parts[i] }).split('|'), D.t.hand[down][d.she ? 1 : 0]])
  }
  input.addEventListener('input', () => show(true)); for (const t of ['resize', 'pageshow']) addEventListener(t, () => show(true))
  // or take yourself by the head and pull
  let from = null; grip.addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') return; e.preventDefault(); grip.setPointerCapture(e.pointerId); from = [e.clientY, +input.value] })
  grip.addEventListener('pointermove', (e) => { if (from) { input.value = from[1] + (from[0] - e.clientY) / unit(); show(true) } })
  for (const t of ['pointerup', 'pointercancel']) grip.addEventListener(t, () => (from = null))
  const walk = $('.walk', s)
  for (const b of bodies) b.addEventListener('click', () => { now = b.dataset.dog; show(); if (stack.matches) walk.scrollTo({ left: 0, behavior: quiet.matches ? 'auto' : 'smooth' }) })
  show(true); document.fonts.ready.then(() => show(true))
}

/* ---------- who fits my life ---------- */
{
  const s = $('#fit'), form = $('form', s), img = $('picture img', s), src = $$('source', s), glad = $('.stage .glad', s), ans = $('.answer', s); let turnNo = 0
  form.addEventListener('submit', (e) => e.preventDefault())
  if (!here(img)) { s.classList.add('wait'); img.addEventListener('load', () => { if (!turnNo) s.classList.remove('wait') }, { once: true }) }
  const smile = (id, n) => picture(`${D.base}${id}-${fmt()}-b.webp`).then((i) => { if (n !== turnNo) return; glad.src = i.src; requestAnimationFrame(() => s.classList.add('glad-now')) }).catch(() => {})
  const read = () => [0, 1, 2].map((i) => new FormData(form).get('q' + i)).join(''); let shown = $$('[checked]', form).map((i) => i.value).join('')
  form.addEventListener('change', async () => {
    const key = (shown = read()), [take, leave, why] = D.fit[key], a = D.dogs[take], b = D.dogs[leave], n = ++turnNo
    s.classList.remove('glad-now')
    $('.take', ans).textContent = say(D.say.take, { n: a.name }); $('.why', ans).textContent = D.t.why[take]; $('.not h3', ans).textContent = say(D.say.leave, { n: b.name }); $('.not p', ans).textContent = D.t.not[why][leave]; $('.not img', ans).src = `${D.base}${leave}-face-a.webp`
    const f = $('.first-thing', ans), bal = key[0] === '0' && key[2] === '2'; f.hidden = !bal; if (bal) f.textContent = a.she ? D.t.balcony : D.t.balconyM
    // the dog is there at once, out of focus, and sharp when its photograph has come
    s.dataset.dog = take; s.style.cssText = a.vars; s.classList.add('wait'); look()
    await picture(calm(take)).catch(() => {}); if (n !== turnNo) return
    src[0].srcset = `${D.base}${take}-tall-a-720.webp`; src[1].srcset = `${D.base}${take}-tall-a.webp`; img.src = `${D.base}${take}-wide-a.webp`; img.alt = a.alt
    await img.decode().catch(() => {}); if (n !== turnNo) return
    // a photograph that never comes leaves the soft picture standing
    const sharp = () => { if (n === turnNo) { s.classList.remove('wait'); setTimeout(() => smile(take, n), 420) } }; here(img) ? sharp() : img.addEventListener('load', sharp, { once: true })
  })
  new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); setTimeout(() => { if (!turnNo) smile('moo-ping', 0) }, 700) } }, { threshold: .35 }).observe(s)
  phone.addEventListener('change', () => { if (s.classList.contains('glad-now')) { s.classList.remove('glad-now'); smile(s.dataset.dog, turnNo) } })
  // after "back" or a reload some browsers tick the old answers again: the dog follows them
  const same = () => { if (read() !== shown) form.dispatchEvent(new Event('change')) }; same(); addEventListener('pageshow', same)
}

/* ---------- the pictures of the last three screens ----------
   Safari would fetch them only once they are on the screen. They join the queue one and a half screens before, in the
   order in which you meet them: you and the dog beside you, the other dogs, then what shows only after a tap. */
for (const s of $$('#line, #fit, #all')) {
  const rank = (i) => (i.matches('.glad, .fig[hidden] *') ? 2 : i.matches('.fig *, [aria-pressed=true] *') ? 0 : 1), list = $$('img', s).sort((a, b) => rank(a) - rank(b))
  const put = (i) => { if (i.dataset.src) { i.src = i.dataset.src; delete i.dataset.src } i.loading = 'eager' }
  const near = (far, go) => new IntersectionObserver((e, o) => { if (e.some((x) => x.isIntersecting)) { o.disconnect(); list.forEach(go) } }, { rootMargin: far + '% 0px' }).observe(s)
  near(150, (i) => { const url = i.closest('picture') ? calm(s.dataset.dog) : i.dataset.src || i.getAttribute('src'); if (!url.startsWith('data:')) ahead(url, () => put(i)) }); near(0, put)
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
