// node build.mjs  writes site/index.html (English) and site/th/index.html (Thai). No packages needed.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import { DOGS, FIT, T, SOURCES } from './src/content.mjs'
const P = JSON.parse(fs.readFileSync('src/pictures.json', 'utf8')), HOME = 'https://good-dogs.tenxor.sh/'
// which windows take the tall photographs: the same limits as in src/style.css and src/app.js
const TALL = '(max-aspect-ratio: 1/1), (max-aspect-ratio: 3/2) and (max-width: 959px)', SMALL = '(max-aspect-ratio: 1/1) and (max-width: 360px)', TALLER = '(max-aspect-ratio: 1/1) and (min-width: 361px), (max-aspect-ratio: 3/2) and (min-width: 361px) and (max-width: 959px)', WIDE = '(min-aspect-ratio: 3001/2000), (min-aspect-ratio: 1001/1000) and (min-width: 960px)'
// a picture that changed gets a new address, so that nobody still sees the old one out of the browser's store
const fresh = (f) => `${f}?${createHash('md5').update(fs.readFileSync('site/assets/dogs/' + f)).digest('hex').slice(0, 6)}`
const esc = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/"/g, '&quot;')
// Thai words that the browser's dictionary does not know or cuts in two. They stay whole at the end of a line, a number stays with its unit.
const WHOLE = /ลาบราดอร์|บูลด็อก|พุดเดิ้ล|คอนโด|ไรเดอร์|เอไอ|ปั๊ก|หมูปิ้ง|ดินแดน|ตัดสินใจ|ข้อเสีย|ความร้อน|ความสุข|ความเห็น|ความสูง|น้ำหนัก|ลมแดด|เก่าแก่|แปลกหน้า|ตะวันออก|คำแนะนำ|งานวิจัย|หมาในภาพ|สหราชอาณาจักร|น้อยหนึ่ง|หนักราว|สูงราว|ทาวน์เฮาส์|กลับ|บอก|ทุกวันนี้|ก่อนมีไร่นา|ก่อนมีเมือง|ก่อนมีตัวหนังสือ/g
const letters = new Intl.Segmenter('th', { granularity: 'grapheme' }), keep = (s) => s.replace(WHOLE, (w) => '\u200b' + [...letters.segment(w)].map((x) => x.segment).join('\u2060') + '\u200b').replace(/(\d) (?=[ก-๙])/g, '$1\u00a0')
const deep = (v) => (typeof v === 'string' ? keep(v) : Array.isArray(v) ? v.map(deep) : Object.fromEntries(Object.entries(v).map(([k, x]) => [k, deep(x)])))
for (const k of ['q', 'why', 'not', 'balcony', 'balconyM', 'bondSub', 'bondTap', 'foot', 'srcIntro']) T.th[k] = deep(T.th[k])
SOURCES.th = SOURCES.th.map(([h, p, links]) => [keep(h), keep(p), links])

// Width of each name in the display type, in em. Two short lines stand larger than one long one.
const NAME = {
  en: { 'moo-ping': [['Moo', 'Ping'], 2.145, 4.496], charlie: [['Charlie'], 3.544], max: [['Max'], 2.017], bella: [['Bella'], 2.451], pangpang: [['Pang', 'pang'], 2.469, 4.933], mek: [['Mek'], 1.961], mochi: [['Mochi'], 2.861], samli: [['Samli'], 2.63], oliang: [['Oliang'], 3.189], 'cha-yen': [['Cha', 'Yen'], 1.935, 4.167], lucky: [['Lucky'], 2.921], tofu: [['Tofu'], 2.299] },
  th: { 'moo-ping': [['หมูปิ้ง'], 2.494], charlie: [['ชาร์ลี'], 2.216], max: [['แม็กซ์'], 2.487], bella: [['เบลล่า'], 2.672], pangpang: [['ปังปัง'], 2.512], mek: [['เมฆ'], 1.57], mochi: [['โมจิ'], 1.593], samli: [['สำลี'], 1.705], oliang: [['โอเลี้ยง'], 3.165], 'cha-yen': [['ชาเย็น'], 2.636], lucky: [['ลัคกี้'], 1.891], tofu: [['เต้าหู้'], 2.047] }
}
// ox: which part of the wide picture stays when the window is narrower than the picture. k: how far the name goes behind the dog, the third number is for two words on one line.
const LOOK = { 'moo-ping': [0, 1.3, 1.07], charlie: [.2, 1.38], max: [.2, 1.2], bella: [.2, 1.16], pangpang: [0, 1.2, 1.06], mek: [.1, 1.08], mochi: [0, 1.1], samli: [.2, 1.14], oliang: [0, 1.12], 'cha-yen': [0, 1.16, 1.16], lucky: [0, 1.16], tofu: [0, 1.2] }

// Where the name of the chosen dog starts over its back, as a share of its length, between the head and the tail.
const TAG = { 'moo-ping': .31, pangpang: .36, oliang: .36 }

// Loose hairs, as many as the shedding level says. The same ones every time.
function hairs(id, level) {
  let seed = [...id].reduce((n, c) => (n * 31 + c.charCodeAt(0)) >>> 0, 7); const r = () => ((seed = (seed * 1664525 + 1013904223) >>> 0) / 4294967296)
  const n = { 1: 1, 3: 13, 4: 30 }[level], f = (v) => v.toFixed(1); let d = ''
  for (let i = 0; i < n; i++) {
    const x = n === 1 ? 20 : r() * 290, y = n === 1 ? 14 : 10 + r() * 22, a = n === 1 ? .2 : (r() - .5) * 1.5 + (r() < .5 ? 3.14 : 0), l = 44 + r() * 44, b = (r() < .5 ? -1 : 1) * (8 + r() * 20)
    const X = x + Math.cos(a) * l, Y = y + Math.sin(a) * l * .5
    d += `M${f(x)} ${f(y)}Q${f((x + X) / 2 - Math.sin(a) * b)} ${f((y + Y) / 2 + Math.cos(a) * b)} ${f(X)} ${f(Y)}`
  }
  const all = d.match(/-?[\d.]+/g).map(Number), xs = all.filter((_, i) => !(i % 2)), ys = all.filter((_, i) => i % 2), x0 = Math.min(...xs) - 2, y0 = Math.min(...ys) - 2, w = Math.max(...xs) - x0 + 2, h = Math.max(...ys) - y0 + 2
  return `<svg class="hairs" viewBox="${f(x0)} ${f(y0)} ${f(w)} ${f(h)}" aria-hidden="true"><path d="${d}"/></svg>`
}

function page(L) {
  const t = T[L], up = L === 'en' ? '' : '../', A = up + 'assets/', D = A + 'dogs/', byId = Object.fromEntries(DOGS.map((d) => [d.id, d]))
  const words = (list) => list.map((w) => `<i>${w}</i>`).join(list[0] === 'Pang' ? '' : ' ')
  const picture = (d, eager) => `<picture><source media="${SMALL}" srcset="${D}${d.id}-tall-a-720.webp" width="720" height="1080"><source media="${TALL}" srcset="${D}${d.id}-tall-a.webp" width="1024" height="1536"><img src="${D}${d.id}-wide-a.webp" width="${P[d.id].wide.w}" height="${P[d.id].wide.h}" alt="${esc(d[L].alt)}" ${eager ? 'fetchpriority="high"' : 'loading="lazy"'} decoding="async" draggable="false"></picture>`
  const vars = (d) => {
    const w = P[d.id].wide, m = P[d.id].tall, [ls, em, one] = NAME[L][d.id], [ox, k, k1] = LOOK[d.id]
    return `${L === 'en' && d.id === 'pangpang' ? '--cap:30.45;' : ''}${L === 'th' && d.id === 'tofu' ? '--dip:.25em;' : ''}--ww:${w.wall};--wt:${m.wall};--paint:${d.paint};--xl:${w.e1};--xb:${w.e2};--hx:${w.hx};--lx:${w.lx};--ox:${ox};--k:${L === 'th' ? Math.min(k, 1.03) : k};${one ? `--k1:${k1};` : ''}--em:${em};--em1:${one || em};--ear:${m.top};--mw:url(/assets/dogs/${d.id}-wide-w.webp);--mt:url(/assets/dogs/${d.id}-tall-w.webp);--nw:url(/assets/dogs/${d.id}-wide-v.webp);--nt:url(/assets/dogs/${d.id}-tall-v.webp)`
  }
  // Thai breaks only where the sentence breathes
  const own = (s) => (L === 'th' ? keep(esc(s)) : esc(s)), phrases = (s) => (L === 'th' ? s.split(' ').map((w) => `<span class="nb">${w}</span>`).join(' ') : s), calm = (s) => phrases(own(s))
  const whole = (s) => own(s).replace(/([\d.]+) (to|ถึง) ([\d.]+) (cm|kg|ซม\.|กก\.)/g, '$1\u00a0$2\u00a0$3\u00a0$4').replace(/([\d.]+) (cm|kg|ซม\.|กก\.)/g, '$1\u00a0$2').replace(/(about|About|ราว|สูง|หนัก) (?=\d)/g, '$1\u00a0')
  const facts = (d) => `<dl>${['size', 'walk', 'heat', 'hair'].map((k) => `<div><dt>${t.f[k]}</dt><dd>${phrases(whole(d[L][k]))}</dd></div>`).join('')}</dl>${hairs(d.id, d.hair)}`
  const text = (d, again = '') => `<div class="text">${again}<p class="breed">${own(d[L].breed)}</p>${d[L].lines.map((l) => `<p class="line">${calm(l)}</p>`).join('')}${facts(d)}</div>`
  const hold = (d) => `<button class="hold" type="button" aria-pressed="false" aria-label="${esc(t.holdName(d[L].name))}"><span>${t.holdShort}</span></button>`
  const name = (d) => `<h2 class="name${NAME[L][d.id][0].length > 1 ? ' two' : ''}" aria-label="${d[L].name}"><span class="ink">${words(NAME[L][d.id][0])}</span></h2>`
  const first = DOGS[0], rest = DOGS.slice(1)
  const head = L === 'en' ? '<i>Beware</i> <br class="d"><i>of</i> <br class="m"><i>good</i> <br class="d"><i>dogs.</i>' : '<i>ระวัง</i><br class="d"><i>หมาดี</i>'

  const dogs = `<section class="dog open" data-dog="${first.id}" style="${vars(first)};--emh:${L === 'en' ? 3.908 : 2.345};--emm:${L === 'en' ? 5.41 : 5.36}">
<div class="stage">${picture(first, true)}<h1 class="name head"><span class="ink">${head}</span></h1>${name(first)}${hold(first)}</div>
<div class="first"><p>${calm(t.sub)}</p><button class="act" type="button" data-hold>${t.hold}</button></div>
${text(first, `<p class="again" aria-hidden="true">${own(first[L].name)}</p>`)}
</section><div class="stay" id="${first.id}"></div>
${rest.map((d, i) => `<a class="at" id="${d.id}"></a><section class="dog${i % 2 ? '' : ' flip'}" data-dog="${d.id}" style="${vars(d)}">
<div class="stage">${picture(d)}${name(d)}${hold(d)}</div>
${text(d)}
</section>`).join('\n')}`

  // The queue: tallest first, everyone looks at the visitor. All numbers are centimetres.
  const queue = DOGS.map((d) => { const b = P[d.id].body, h = d.cm / b.s; return { d, h, w: h * b.w / b.h, b } }).sort((a, b) => b.h - a.h)
  let x = 0; const row = queue.map((q, i) => { const at = x, st = q.w * (i === queue.length - 1 ? 1 : i === 0 ? .5 : .5); x += st; return { ...q, x: at, st } }), total = Math.ceil(x)
  const n1 = (v) => +v.toFixed(1), pc = (v) => (v * 100).toFixed(2) + '%'
  // The figure has two layers, so that the dog can stand between the body and the arm. The arm turns at the shoulder, the hand at the wrist.
  const figure = (part) => Object.entries(P.you).map(([k, g]) => {
    const [l, u, r, b] = g.box, W = r - l, H = b - u, [al, at, ar, ab] = g.arm, aw = ar - al, ah = ab - at, box = `left:${pc((al - l) / W)};top:${pc((at - u) / H)};width:${pc(aw / W)};height:${pc(ah / H)}`
    // the cut at the wrist, square to the forearm
    const e = [(g.p[0] + g.w[0]) / 2, (g.p[1] + g.w[1]) / 2], n = Math.hypot(g.w[0] - e[0], g.w[1] - e[1]), dx = (g.w[0] - e[0]) / n, dy = (g.w[1] - e[1]) / n, q = (s, o) => `${pc((g.w[0] - al - dy * s + dx * o) / aw)} ${pc((g.w[1] - at + dx * s + dy * o) / ah)}`
    const inner = part === 'body' ? `<img data-src="${A}you-${k}-body.webp" width="${W}" height="${H}" alt="">`
      : `<span class="arm" style="${box};transform-origin:${pc((g.p[0] - al) / aw)} ${pc((g.p[1] - at) / ah)}"><img data-src="${A}you-${k}-arm.webp" width="${aw}" height="${ah}" alt="" style="clip-path:polygon(${q(2000, 10)},${q(-2000, 10)},${q(-2000, -3000)},${q(2000, -3000)})"><img class="palm" data-src="${A}you-${k}-arm.webp" width="${aw}" height="${ah}" alt="" style="transform-origin:${pc((g.w[0] - al) / aw)} ${pc((g.w[1] - at) / ah)};clip-path:polygon(${q(2000, 0)},${q(-2000, 0)},${q(-2000, 3000)},${q(2000, 3000)})"></span>`
    return `<span class="fig ${part === 'body' ? 'torso' : 'arm'}" data-pose="${k}" aria-hidden="true" style="--fh:${(H / g.one).toFixed(4)};aspect-ratio:${W}/${H}"${k === 'stand' ? '' : ' hidden'}>${inner}</span>`
  }).join('')
  const lineup = `<section class="queue" id="line" aria-labelledby="line-h" style="--total:${total};--em:${L === 'en' ? 8.76 : 6.22};--emm:${L === 'en' ? 5.5 : 6.22};--in:${L === 'en' ? 3.31 : 2.39};--hl:${L === 'en' ? .98 : 1.06}">
<div class="wall" aria-hidden="true">${[50, 100, 150, 200].map((c) => `<i${c > 100 ? ' class="high"' : ''} style="--c:${c}">${c}</i>`).join('')}</div>
<div class="ask"><h2 id="line-h">${t.you}</h2><p>${calm(t.youSub)}</p>
<label class="tall"><span>${t.iam} <output>170</output> ${t.cm}</span><input type="range" min="90" max="200" value="170" step="1"></label>
<p class="reach" aria-live="polite"></p></div>
<div class="walk" tabindex="0" role="group" aria-label="${t.you}"><div class="row">${figure('body')}<span class="grip" aria-hidden="true"></span><span class="measure" aria-hidden="true"></span>
${row.map((q, i) => `<button type="button" class="body" data-dog="${q.d.id}" aria-pressed="false" aria-label="${q.d[L].name}, ${q.d.cm} ${L === 'en' ? 'cm' : 'ซม.'}" style="--x:${n1(q.x + 90)};--h:${n1(q.h)};--w:${n1(q.w)};--s:${n1(q.st)};--cm:${q.d.cm};--hx:${n1(q.w * q.b.head[0])};--he:${n1(q.h * (1 - q.b.ear))};--lv:${i % 2};--tx:${TAG[q.d.id] || .42}"><span class="tag" aria-hidden="true">${q.d[L].name}</span><img src="${D}${fresh(q.d.id + '-body.webp')}" width="${q.b.w}" height="${q.b.h}" alt="" loading="lazy" decoding="async" draggable="false"></button>`).join('\n')}
${figure('arm')}</div></div></section>`

  const pick = '011', [take, leave, why] = FIT[pick], tk = byId[take], lv = byId[leave]
  const match = `<section class="fit" id="fit" data-dog="${take}" aria-labelledby="fit-h" style="${vars(tk)}">
<div class="stage">${picture(tk)}<img class="glad" src="data:image/gif;base64,R0lGODlhAQABAAAAACH5BAEKAAEALAAAAAABAAEAAAICTAEAOw==" alt="" aria-hidden="true"></div>
<form class="ask"><h2 id="fit-h">${t.who}</h2>
${t.q.map(([q, o], i) => `<fieldset><legend>${q}</legend>${o.map((l, j) => `<label><input type="radio" name="q${i}" value="${j}"${+pick[i] === j ? ' checked' : ''}><span>${l}</span></label>`).join('')}</fieldset>`).join('\n')}</form>
<div class="answer" aria-live="polite"><p class="first-thing" hidden></p><h3 class="take">${t.take(tk[L].name)}</h3><p class="why">${t.why[take]}</p>
<div class="not"><img src="${D}${leave}-face-a.webp" width="480" height="576" alt="" loading="lazy"><div><h3>${t.leave(lv[L].name)}</h3><p>${t.not[why][leave]}</p></div></div></div></section>`

  const all = `<section class="all" id="all" aria-labelledby="all-h"><div class="long"><h2 id="all-h">${t.bond}</h2><div><p>${t.bondSub}</p><p>${t.bondTap}</p></div></div>
<div class="faces">${DOGS.map((d) => `<a href="#${d.id}" data-dog="${d.id}" aria-label="${d[L].name}" style="--ww:${P[d.id].tall.wall}"><img src="${D}${d.id}-face-a.webp" width="480" height="576" alt="" loading="lazy" decoding="async"><img class="glad" src="${D}${d.id}-face-b.webp" width="480" height="576" alt="" loading="lazy" decoding="async"></a>`).join('')}</div></section>
<footer><p>${t.foot}</p><details><summary>${t.src}</summary><p>${t.srcIntro}</p><dl>${SOURCES[L].map(([h, p, links]) => `<div><dt>${h}</dt><dd>${p}${links.length ? ' ' + links.map(([l, u]) => `<a href="${u}">${l}</a>`).join(', ') : ''}</dd></div>`).join('')}</dl></details>
<p class="end"><a href="${L === 'en' ? 'th/' : '../'}" lang="${t.other}" class="swap">${t.otherName}</a></p></footer>`

  const data = { lang: L, base: D, fit: FIT, you: P.you, t: { parts: t.parts, hand: t.hand, why: t.why, not: t.not, balcony: t.balcony, balconyM: t.balconyM },
    say: { reach: t.reach('{n}', '{c}', '{p}'), take: t.take('{n}'), leave: t.leave('{n}') },
    dogs: Object.fromEntries(DOGS.map((d) => [d.id, { name: d[L].name, cm: d.cm, alt: d[L].alt, paint: d.paint, she: ['bella', 'mochi', 'samli', 'cha-yen'].includes(d.id), wide: P[d.id].wide, tall: P[d.id].tall, body: { h: n1(d.cm / P[d.id].body.s), w: n1(d.cm / P[d.id].body.s * P[d.id].body.w / P[d.id].body.h), head: P[d.id].body.head }, vars: vars(d) }])) }
  const sub = L === 'en' ? 'latin' : 'thai', url = HOME + (L === 'en' ? '' : 'th/')
  return `<!doctype html>
<html lang="${L}">
<head>
<meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1,viewport-fit=cover">
<title>${t.title}</title><meta name="description" content="${t.desc}"><meta name="theme-color" content="${P['moo-ping'].tall.wall}">
<link rel="canonical" href="${url}"><link rel="alternate" hreflang="en" href="${HOME}"><link rel="alternate" hreflang="th" href="${HOME}th/">
<meta property="og:type" content="website"><meta property="og:title" content="${t.title}"><meta property="og:description" content="${t.desc}"><meta property="og:url" content="${url}"><meta property="og:image" content="${HOME}assets/share.jpg"><meta property="og:image:width" content="1200"><meta property="og:image:height" content="630"><meta name="twitter:card" content="summary_large_image">
<link rel="icon" href="${A}nose.svg" type="image/svg+xml">
<link rel="preload" as="font" type="font/woff2" href="${A}fonts/mitr-600-${sub}.woff2" crossorigin><link rel="preload" as="font" type="font/woff2" href="${A}fonts/anuphan-${sub}.woff2" crossorigin>
<link rel="preload" as="image" media="${SMALL}" href="${D}moo-ping-tall-a-720.webp" fetchpriority="high"><link rel="preload" as="image" media="${TALLER}" href="${D}moo-ping-tall-a.webp" fetchpriority="high"><link rel="preload" as="image" media="${WIDE}" href="${D}moo-ping-wide-a.webp" fetchpriority="high">
<link rel="stylesheet" href="${A}style.css">
<script type="application/json" id="data">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>
<script type="module" src="${A}app.js"></script><script defer src="${up}appearance/config.js"></script><script defer src="${up}appearance/launcher.js"></script>
</head>
<body>
<header><a class="mark" href="${L === 'en' ? './' : './'}">${t.brand}</a><nav><a href="#all">${t.all}</a><a class="swap" href="${L === 'en' ? 'th/' : '../'}" lang="${t.other}" aria-label="${t.otherLabel}">${t.otherName}</a></nav></header>
<main id="page"><div class="walls">${dogs}</div>
${lineup}
${match}
${all}</main>
</body>
</html>
`
}
fs.mkdirSync('site/th', { recursive: true })
fs.writeFileSync('site/index.html', page('en')); fs.writeFileSync('site/th/index.html', page('th'))
for (const f of ['app.js', 'nose.svg']) fs.copyFileSync('src/' + f, 'site/assets/' + f)
fs.writeFileSync('site/assets/style.css', fs.readFileSync('src/style.css', 'utf8') + fs.readFileSync('src/soft.css', 'utf8'))
console.log('built', fs.statSync('site/index.html').size, fs.statSync('site/th/index.html').size)
