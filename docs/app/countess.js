// Runs Countess in a page: hands events to the Blood program, draws what it returns, and keeps the notes.
import { openWindow } from './blood/window.js'
import { decodeHalf, drawQuads2d, labels } from './blood/render.js'

const EV = { resize: 2, move: 3, down: 4, up: 5, scroll: 6, key: 7, blur: 12, mods: 14, access: 17 }
const TELL = { rates: 2, note: 3, prefs: 4, start: 5, clock: 6, type: 7, compose: 8, mono: 9, pc: 10, dark: 11, zones: 12, focus: 13, reach: 14, keys: 15, paste: 16, place: 17, bar: 18 }
const KEYS = {
  Enter: 13, Tab: 9, Escape: 27, Backspace: 127, Delete: 63272, ArrowUp: 63232, ArrowDown: 63233,
  ArrowLeft: 63234, ArrowRight: 63235, Home: 63273, End: 63275, PageUp: 63276, PageDown: 63277,
}
// The icons, which are lines and arcs. Blood's own renderer for pages leaves them out.
const num = (v, p) => v.getFloat32(p, true)
const byte = v => Math.round(255 * (v <= 0.0031308 ? v * 12.92 : 1.055 * v ** (1 / 2.4) - 0.055))

function triangles(ctx, f, scale, overlay) {
  if (!f.triCount) return
  const d = new DataView(f.tris.buffer, f.tris.byteOffset), clips = new DataView(f.clips.buffer, f.clips.byteOffset)
  const half = p => decodeHalf(d.getUint16(p, true))
  for (let i = 0; i < f.triCount; i++) {
    const p = i * 64, slot = d.getUint32(p + 48, true), a = half(p + 30)
    if (!!(d.getUint32(p + 52, true) & 4) !== overlay || !(a > 0)) continue
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    if (slot < f.clipCount) { ctx.beginPath(); ctx.rect(num(clips, slot * 32), num(clips, slot * 32 + 4), num(clips, slot * 32 + 8), num(clips, slot * 32 + 12)); ctx.clip() }
    ctx.fillStyle = `rgba(${byte(half(p + 24) / a)},${byte(half(p + 26) / a)},${byte(half(p + 28) / a)},${a})`
    ctx.beginPath()
    for (const q of [0, 8, 16]) ctx.lineTo(num(d, p + q), num(d, p + q + 4))
    ctx.fill()
    ctx.restore()
  }
}

function strokes(ctx, f, scale, overlay) {
  if (!f.strokeCount) return
  const d = new DataView(f.strokes.buffer, f.strokes.byteOffset), clips = new DataView(f.clips.buffer, f.clips.byteOffset)
  const half = p => decodeHalf(d.getUint16(p, true))
  for (let i = 0; i < f.strokeCount; i++) {
    const p = i * 64, slot = d.getUint32(p + 48, true), caps = d.getUint32(p + 56, true), a = half(p + 46)
    if (!!(caps & 4) !== overlay || !(a > 0)) continue
    ctx.save()
    ctx.setTransform(scale, 0, 0, scale, 0, 0)
    if (slot < f.clipCount) { ctx.beginPath(); ctx.rect(num(clips, slot * 32), num(clips, slot * 32 + 4), num(clips, slot * 32 + 8), num(clips, slot * 32 + 12)); ctx.clip() }
    ctx.strokeStyle = `rgba(${byte(half(p + 40) / a)},${byte(half(p + 42) / a)},${byte(half(p + 44) / a)},${a})`
    ctx.lineWidth = num(d, p + 24) * 2
    ctx.lineCap = caps & 1 ? 'round' : 'butt'
    ctx.beginPath()
    if (d.getUint32(p + 60, true) === 2) ctx.arc(num(d, p), num(d, p + 4), num(d, p + 16), num(d, p + 8), num(d, p + 12))
    else { ctx.moveTo(num(d, p), num(d, p + 4)); ctx.lineTo(num(d, p + 16), num(d, p + 20)) }
    ctx.stroke()
    ctx.restore()
  }
}

const MONO = 'ui-monospace,SFMono-Regular,Menlo,monospace'
const NOTE = 'countess:note:', PREFS = 'countess:prefs', RATES = 'countess:rates'
const SHARED = 'shared.txt'
const HOUR = 3600e3
// What the app calls its colours, in its order. The page around it can use them as --bg, --text and so on.
const INKS = ['bg', 'side', 'line', 'text', 'muted', 'faint', 'answer', 'caret', 'unit', 'name', 'func', 'head', 'bad', 'here']
const pc = !/Mac|iPhone|iPad/.test(navigator.platform)
const coder = new TextEncoder(), decoder = new TextDecoder('utf-8', { ignoreBOM: true })

// Without storage, as in some private windows, notes last as long as the page.
const memory = new Map()
const store = {
  get(k) { try { return localStorage.getItem(k) } catch { return memory.get(k) ?? null } },
  set(k, v) { try { localStorage.setItem(k, v) } catch { memory.set(k, v) } },
  remove(k) { try { localStorage.removeItem(k) } catch { memory.delete(k) } },
  keys() { try { return Object.keys(localStorage) } catch { return [...memory.keys()] } },
}

// Puts the app's colours on the page: `look` is a name, `dark` or `light`, and a number for each of `INKS`.
export function wear(look) {
  const [name, kind, ...inks] = look.split(' '), root = document.documentElement
  root.dataset.look = name
  root.style.colorScheme = kind
  INKS.forEach((k, i) => root.style.setProperty('--' + k, '#' + Number(inks[i]).toString(16).padStart(6, '0')))
}

// What to do when the window's settings change.
const followers = []
// The window and the quick bar on one page share these.
const files = new Map()
const unzip = name => files.get(name) ?? files.set(name, load(name)).get(name)
async function load(name) {
  const r = await fetch(new URL(name, import.meta.url))
  if (!r.ok) throw Error(`${name}: HTTP ${r.status}`)
  return new Uint8Array(await new Response(r.body.pipeThrough(new DecompressionStream('gzip'))).arrayBuffer())
}

/**
 * Starts the app inside `box`. `full` is for a page with nothing else on it. With `bar` it's the quick bar, with that
 * text in it, and `onShut` hears when Return or Escape would have closed it.
 */
export async function start(box, { full = false, bar = null, draft = null, onLook = () => {}, onShut = () => {} } = {}) {
  // What's above the note, or nothing.
  const top = bar === null ? 52 : 0
  const [wasm, zones] = await Promise.all([unzip('countess.wasm.gz'), unzip('zones.gz')])
  const canvas = document.createElement('canvas')
  const ctx = canvas.getContext('2d')
  const keys = document.createElement('textarea')
  const access = document.createElement('div')
  canvas.setAttribute('aria-hidden', 'true')
  for (const [k, v] of [['aria-label', bar === null ? 'Note' : 'Quick bar'], ['autocapitalize', 'off'], ['autocomplete', 'off'], ['autocorrect', 'off'], ['spellcheck', 'false'], ['rows', '1']]) keys.setAttribute(k, v)
  canvas.style.cssText = `position:absolute;inset:0;width:100%;height:100%;touch-action:${full ? 'none' : 'pan-y'}`
  // 16px, or iPhones zoom in on it.
  keys.style.cssText = 'position:absolute;width:2px;height:20px;padding:0;border:0;outline:0;opacity:0;resize:none;overflow:hidden;font-size:16px;pointer-events:none;white-space:pre'
  access.style.cssText = 'position:absolute;inset:0;overflow:hidden;pointer-events:none;opacity:0'
  box.replaceChildren(canvas, access, keys)

  let w = box.clientWidth, h = box.clientHeight, scale = 1
  const ui = await openWindow(wasm, w, h, matchMedia('(prefers-reduced-motion: reduce)').matches)
  const e = ui.exports
  let raf = 0, timer = 0, leaving = false, composing = false, frame = null
  const spot = { x: 0, y: 0, scroll: 0, cursor: 0, side: 0, foot: 30, edge: 0, plot: [0, 0, 0, 0], dot: false }

  function tell(kind, data = '') {
    const bytes = typeof data === 'string' ? coder.encode(data) : data
    return ui.guard(() => {
      const n = Math.max(bytes.length, 1), p = ui.alloc(n)
      new Uint8Array(e.memory.buffer, p, bytes.length).set(bytes)
      const ok = e.tell_surface(ui.handle, kind, p, bytes.length)
      e.blood_free(p, n)
      return !!ok
    })
  }

  let room = 1 << 16, desk = ui.alloc(room)
  function ask() {
    for (;;) {
      const n = ui.guard(() => e.ask_surface(ui.handle, desk, room)) >>> 0
      if (!n) return
      if (n > room) {
        e.blood_free(desk, room)
        room = n * 2
        desk = ui.alloc(room)
        continue
      }
      const text = decoder.decode(new Uint8Array(e.memory.buffer, desk, n))
      const rest = text.slice(1)
      if (text[0] === 'c') navigator.clipboard?.writeText(rest).catch(() => {})
      else if (draft !== null && 'sdp'.includes(text[0])) continue
      else if (text[0] === 's') { const at = rest.indexOf('\n'); store.set(NOTE + rest.slice(0, at), rest.slice(at + 1)) }
      else if (text[0] === 'd') store.remove(NOTE + rest)
      else if (text[0] === 'p') { store.set(PREFS, rest); for (const f of followers) f() }
      else if (text[0] === 'l') onLook(rest)
      else if (text[0] === 'o') window.open(rest, '_blank', 'noopener')
      else if (text[0] === 'q') onShut()
    }
  }

  const eyes = ui.alloc(52)
  function look() {
    ui.guard(() => e.look_surface(ui.handle, eyes, 13))
    const f = new Float32Array(e.memory.buffer, eyes, 13)
    ;[spot.x, spot.y, spot.scroll, spot.cursor, spot.side] = f
    keys.style.transform = `translate(${Math.min(Math.max(spot.x, 0), w - 4)}px,${Math.min(Math.max(spot.y, 0), h - 24)}px)`
    spot.foot = f[6]
    spot.edge = f[7]
    spot.plot = [f[8], f[9], f[10], f[11]]
    spot.dot = f[12] > 0
  }

  // Real buttons over the drawn ones, for screen readers.
  const buttons = new Map()
  function mirror(controls) {
    const seen = new Set()
    for (const c of controls) {
      if (!c.name) continue
      seen.add(c.id)
      let b = buttons.get(c.id)
      if (!b) {
        b = document.createElement('button')
        b.type = 'button'
        b.tabIndex = -1
        b.style.position = 'absolute'
        b.onclick = () => send(EV.access, 1, Number(BigInt.asIntN(32, c.id)), Number(BigInt.asIntN(32, c.id >> 32n)))
        buttons.set(c.id, b)
        access.append(b)
      }
      if (b.textContent !== c.name) b.textContent = c.name
      const [x, y, cw, ch] = c.rect
      b.style.left = `${x}px`; b.style.top = `${y}px`; b.style.width = `${cw}px`; b.style.height = `${ch}px`
    }
    for (const [id, b] of buttons) if (!seen.has(id)) { b.remove(); buttons.delete(id) }
  }

  function send(kind = 0, mods = 0, a = 0, b = 0) {
    if (ui.dead) return
    cancelAnimationFrame(raf)
    clearTimeout(timer)
    raf = timer = 0
    frame = ui.step(performance.now(), kind, mods, a, b)
    drawQuads2d(ctx, frame, w, h, scale, 'base', true)
    triangles(ctx, frame, scale, false)
    strokes(ctx, frame, scale, false)
    labels(ctx, frame.runs, w, h, scale, 'base', false)
    drawQuads2d(ctx, frame, w, h, scale, 'overlay', false)
    triangles(ctx, frame, scale, true)
    strokes(ctx, frame, scale, true)
    labels(ctx, frame.runs, w, h, scale, 'overlay', false)
    ask()
    look()
    mirror(frame.controls)
    if (frame.wakeup.kind === 'now') raf = requestAnimationFrame(() => send())
    else if (frame.wakeup.kind === 'at') timer = setTimeout(() => send(), Math.max(0, Math.min(frame.wakeup.deadline - performance.now(), 1e9)))
  }

  function resize() {
    const dpr = Math.min(devicePixelRatio || 1, 3)
    if (!box.clientWidth || !box.clientHeight || (box.clientWidth === w && box.clientHeight === h && dpr === scale && frame)) return
    w = box.clientWidth; h = box.clientHeight; scale = dpr
    canvas.width = Math.round(w * scale); canvas.height = Math.round(h * scale)
    send(EV.resize, 0, Math.round(w * 16), Math.round(h * 16))
  }

  const bits = ev => ((pc ? ev.ctrlKey : ev.metaKey) ? 1 : 0) | (ev.shiftKey ? 2 : 0) | (ev.altKey ? 4 : 0) | (!pc && ev.ctrlKey ? 8 : 0)
  const at = ev => { const r = canvas.getBoundingClientRect(); return [Math.round((ev.clientX - r.left) * 16), Math.round((ev.clientY - r.top) * 16)] }

  // Whether a place, in sixteenths of a pixel, is on the open graph.
  const onPlot = ([x, y]) => { const [l, t, pw, ph] = spot.plot; return x >= l * 16 && y >= t * 16 && x < (l + pw) * 16 && y < (t + ph) * 16 }

  function point(ev) {
    const [x, y] = at(ev).map(v => v / 16)
    const inNote = x > spot.side && y > top && y < h - spot.foot
    const over = frame?.controls.some(c => x >= c.rect[0] && y >= c.rect[1] && x < c.rect[0] + c.rect[2] && y < c.rect[1] + c.rect[3])
    if (onPlot(at(ev))) { canvas.style.cursor = spot.dot ? 'ew-resize' : 'crosshair'; return }
    canvas.style.cursor = inNote ? ['default', 'text', 'ew-resize', 'pointer'][spot.cursor] : over ? 'pointer' : 'default'
  }

  let finger = null
  canvas.addEventListener('pointerdown', ev => {
    if (ev.button !== 0 || !ev.isPrimary) return
    if (ev.pointerType === 'touch') {
      finger = { x: ev.clientX, y: ev.clientY, moved: false, edge: null, plot: onPlot(at(ev)) && at(ev) }
      // A finger is wider than the edge of the answers, so near it counts as on it.
      const [x, y] = at(ev).map(v => v / 16)
      if (spot.edge && Math.abs(x - spot.edge) < 14 && y > top && y < h - spot.foot) finger.edge = spot.edge - x
      return
    }
    rest()
    ev.preventDefault()
    keys.focus({ preventScroll: true })
    canvas.setPointerCapture(ev.pointerId)
    send(EV.down, bits(ev), ...at(ev))
  })
  canvas.addEventListener('pointermove', ev => {
    if (!ev.isPrimary) return
    if (ev.pointerType !== 'touch') { send(EV.move, bits(ev), ...at(ev)); point(ev); return }
    if (!finger) return
    if (Math.hypot(ev.clientX - finger.x, ev.clientY - finger.y) > 8) finger.moved = true
    if (finger.moved && finger.edge !== null && !pan?.mine && (finger.part || Math.abs(ev.clientX - finger.x) > Math.abs(ev.clientY - finger.y))) {
      const [x, y] = at(ev), by = Math.round(finger.edge * 16)
      if (!finger.part) { send(EV.move, 0, Math.round(spot.edge * 16), y); send(EV.down, 0, Math.round(spot.edge * 16), y); canvas.setPointerCapture(ev.pointerId) }
      finger.part = true
      send(EV.move, 0, x + by, y)
      return
    }
    // On a graph it takes the dot if it's on it, and otherwise reads the curve.
    if (finger.plot && (finger.part || (finger.moved && Math.abs(ev.clientX - finger.x) > Math.abs(ev.clientY - finger.y)))) {
      if (!finger.part) {
        send(EV.move, 0, ...finger.plot)
        finger.dot = spot.dot
        if (finger.dot) send(EV.down, 0, ...finger.plot)
        canvas.setPointerCapture(ev.pointerId)
      }
      finger.part = true
      send(EV.move, 0, ...at(ev))
      return
    }
    if (finger.moved) finger.edge = finger.plot = null
  })

  // Swiping. What's under the finger scrolls if it can, and otherwise the page does. The browser
  // only asks once, at the first move, so that's when a swipe becomes the app's or the page's.
  let pan = null, gliding = 0
  const rest = () => { cancelAnimationFrame(gliding); gliding = 0 }
  const scroll = by => send(EV.scroll, 1 << 22, 0, Math.round(by * 16))
  // Whether what's at a place, in sixteenths of a pixel, can still follow a finger that goes `by`.
  const reach = ([x, y], by) => tell(TELL.reach, `${x} ${y} ${by < 0 ? 1 : 0}`)
  function glide(speed, place) {
    let then = performance.now()
    const on = now => {
      const ms = Math.min(Math.max(now - then, 1), 64)
      then = now
      speed *= 0.998 ** ms
      if (Math.abs(speed) < 0.03 || !reach(place, speed)) { rest(); send(EV.move, 0, -16, -16); return }
      scroll(speed * ms)
      gliding = requestAnimationFrame(on)
    }
    gliding = requestAnimationFrame(on)
  }
  canvas.addEventListener('touchstart', ev => {
    // A swipe over a graph is for the page, as a scroll there zooms.
    if (ev.touches.length > 1 || onPlot(at(ev.touches[0]))) { pan = null; return }
    const t = ev.touches[0], place = at(t), y = place[1] / 16
    // A touch stops a glide, and does nothing else then. The buttons above and below always work.
    const caught = !!gliding && y > top && y < h - spot.foot
    pan = { place, x: t.clientX, y: t.clientY, last: t.clientY, moved: false, mine: null, caught, trail: [] }
    rest()
  }, { passive: true })
  canvas.addEventListener('touchmove', ev => {
    if (finger?.part && ev.cancelable) ev.preventDefault()
    if (!pan || finger?.part) return
    const t = ev.touches[0], x = t.clientX - pan.x, y = t.clientY - pan.y
    if (pan.mine === null) {
      if (!y || Math.abs(x) > Math.abs(y)) return
      // While the page glides, it keeps the finger.
      pan.mine = (full || ev.cancelable) && reach(pan.place, y)
      if (pan.mine) send(EV.move, 0, ...pan.place)
    }
    if (!pan.mine) return
    if (ev.cancelable) ev.preventDefault()
    if (!pan.moved) {
      if (Math.hypot(x, y) <= 8) return
      pan.moved = true
      pan.last = t.clientY
    }
    if (t.clientY !== pan.last) scroll(t.clientY - pan.last)
    pan.last = t.clientY
    pan.trail.push([ev.timeStamp, t.clientY])
    while (ev.timeStamp - pan.trail[0][0] > 100) pan.trail.shift()
  }, { passive: false })
  canvas.addEventListener('touchend', ev => {
    const was = pan
    pan = null
    // No click either, or the keyboard would come up.
    if (was?.caught && !was.moved) ev.preventDefault()
    if (!was?.mine) return
    if (!was.moved) {
      // A tap that wavered. The browser may not call that a click.
      const y = was.y - canvas.getBoundingClientRect().top
      if (!was.caught && y > top && y < h - spot.foot) keys.focus({ preventScroll: true })
      return
    }
    const [from, to] = [was.trail[0], was.trail.at(-1)]
    const speed = ev.timeStamp - to[0] < 60 && to[0] > from[0] ? (to[1] - from[1]) / (to[0] - from[0]) : 0
    if (Math.abs(speed) > 0.1) glide(speed, was.place); else send(EV.move, 0, -16, -16)
  })
  canvas.addEventListener('touchcancel', () => { pan = null })
  canvas.addEventListener('pointerup', ev => {
    if (!ev.isPrimary) return
    if (ev.pointerType === 'touch') {
      // A tap counts once the finger is up, so that scrolling never types or presses anything.
      if (finger && !finger.moved && !pan?.caught) {
        send(EV.move, 0, ...at(ev))
        send(EV.down, 0, ...at(ev))
        send(EV.up, 0, ...at(ev))
        // A finger that's gone doesn't point at anything, but what it read off a graph stays.
        if (!finger.plot) send(EV.move, 0, -16, -16)
      }
      if (finger?.part && (!finger.plot || finger.dot)) { send(EV.up, 0, ...at(ev)); send(EV.move, 0, -16, -16) }
      finger = null
      return
    }
    send(EV.up, bits(ev), ...at(ev))
  })
  // After a tap, the browser would give the focus to the page. Phones only show the keyboard from a click.
  canvas.addEventListener('mousedown', ev => ev.preventDefault())
  // The footer and the formula above it are for reading, so they don't call it up.
  canvas.addEventListener('click', ev => { const y = at(ev)[1] / 16; if (y > top && y < h - spot.foot) keys.focus({ preventScroll: true }) })
  canvas.addEventListener('pointercancel', () => { finger = null; send(EV.blur) })
  canvas.addEventListener('pointerleave', ev => { if (ev.pointerType !== 'touch' && !canvas.hasPointerCapture(ev.pointerId)) send(EV.move, 0, -16, -16) })
  canvas.addEventListener('wheel', ev => {
    // A pinch on a trackpad comes as a scroll with ⌃, and zooms the graph rather than the page.
    const plot = onPlot(at(ev))
    if ((ev.ctrlKey && !plot) || ev.metaKey) return
    const by = ev.deltaMode === 1 ? 24 : ev.deltaMode === 2 ? h : 1
    rest()
    const more = full || plot || reach(at(ev), -ev.deltaY)
    send(EV.move, 0, ...at(ev))
    send(EV.scroll, 1 << 22, Math.round(-ev.deltaX * by * 16), Math.round(-ev.deltaY * by * 16))
    // At either end, the page scrolls instead.
    if (more) ev.preventDefault()
  }, { passive: false })

  // The text area always holds one character, so that phones have something to delete.
  const reset = () => { keys.value = ' '; keys.setSelectionRange(1, 1) }
  const type = (text, how = TELL.type) => { rest(); if (text) { tell(how, text); send() } }
  // Shortcuts the app takes. Others stay with the browser, which won't give up a few like ⌘N and ⌘T.
  const taken = (c, ev) => bar !== null && !'zacxy'.includes(c) ? false : pc && c === 'y' ? !ev.shiftKey && !ev.altKey : ev.shiftKey ? 'zck/?=+'.includes(c) : ev.altKey ? c === 'c' : 'zacxdefk/\\=+-0[],'.includes(c)

  keys.addEventListener('keydown', ev => {
    rest()
    if (ev.isComposing || ev.keyCode === 229) return
    if (ev.key === 'Alt' || ev.key === 'Shift') {
      if (pc && ev.key === 'Alt') ev.preventDefault()
      send(EV.mods, bits(ev))
      return
    }
    const code = KEYS[ev.key], mods = bits(ev)
    // Esc and then Tab moves on to the rest of the page.
    if (ev.key === 'Tab' && leaving) { leaving = false; return }
    leaving = ev.key === 'Escape'
    if (code) {
      ev.preventDefault()
      send(EV.key, mods, code)
      return
    }
    const c = /^Key[A-Z]$/.test(ev.code) && ev.altKey ? ev.code[3].toLowerCase() : ev.key.toLowerCase()
    if (c.length !== 1) return
    if (mods & 1 ? taken(c, ev) : mods & 8 && 'aek'.includes(c)) {
      ev.preventDefault()
      send(EV.key, mods, c.codePointAt(0))
    }
  })
  keys.addEventListener('keyup', ev => { if (ev.key === 'Alt' || ev.key === 'Shift') { ev.preventDefault(); send(EV.mods, bits(ev)) } })
  keys.addEventListener('beforeinput', ev => {
    if (composing || ev.isComposing) return
    const code = { deleteContentBackward: 127, deleteContentForward: 63272, insertLineBreak: 13, insertParagraph: 13 }[ev.inputType]
    const word = ev.inputType === 'deleteWordBackward'
    if (code || word) { ev.preventDefault(); send(EV.key, word ? 4 : 0, code ?? 127) }
  })
  keys.addEventListener('input', () => {
    if (composing) return
    const gone = keys.value === '', text = keys.value.replace(/^ /, '')
    reset()
    // Some keyboards delete without asking first.
    if (gone) send(EV.key, 0, 127)
    type(text)
  })
  keys.addEventListener('compositionstart', () => { composing = true })
  keys.addEventListener('compositionupdate', ev => { tell(TELL.compose, ev.data); send() })
  keys.addEventListener('compositionend', ev => {
    composing = false
    reset()
    tell(TELL.compose, '')
    if (ev.data) type(ev.data); else send()
  })
  keys.addEventListener('paste', ev => {
    ev.preventDefault()
    type((ev.clipboardData?.getData('text/plain') ?? '').replace(/\r\n?/g, '\n'), TELL.paste)
  })
  keys.addEventListener('blur', () => { leaving = false; if (!ui.dead) send(EV.mods, 0) })

  let told = 0
  async function rates() {
    const old = JSON.parse(store.get(RATES) ?? 'null')
    // Another tab or the quick bar may have got newer ones.
    if (old && old.at !== told && tell(TELL.rates, old.text)) { told = old.at; send() }
    if (old && Date.now() - old.at < HOUR) return
    try {
      const r = await fetch('https://api.coinbase.com/v2/exchange-rates?currency=USD')
      const text = await r.text()
      if (r.ok && tell(TELL.rates, text)) { store.set(RATES, JSON.stringify({ at: told = Date.now(), text })); send() }
    } catch {}
  }

  const probe = document.createElement('canvas').getContext('2d')
  probe.font = `400 100px ${MONO}`
  tell(TELL.mono, String(Math.round(probe.measureText('0'.repeat(100)).width * 10)))
  if (pc) tell(TELL.pc)
  const night = matchMedia('(prefers-color-scheme: dark)')
  tell(TELL.dark, night.matches ? '1' : '0')
  night.addEventListener('change', () => { tell(TELL.dark, night.matches ? '1' : '0'); send() })
  tell(TELL.zones, zones)
  const saved = JSON.parse(store.get(RATES) ?? 'null')
  if (saved) { tell(TELL.clock, String(saved.at)); tell(TELL.rates, saved.text); told = saved.at }
  tell(TELL.clock, String(Date.now()))
  // A page's own example. It isn't one of the reader's notes, and changes none of their settings.
  const show = text => { tell(TELL.note, `1.txt\n${text}`); send() }
  if (draft !== null) tell(TELL.note, `1.txt\n${draft}`)
  else if (bar === null) {
    const files = store.keys().filter(k => k.startsWith(NOTE)).map(k => k.slice(NOTE.length))
    files.sort((a, b) => (a === SHARED) - (b === SHARED) || (a < b ? 1 : -1))
    for (const f of files) tell(TELL.note, `${f}\n${store.get(NOTE + f)}`)
  }
  // The money in use comes from the country until it's saved with the settings.
  const country = /-([A-Z]{2})\b/.exec(navigator.language ?? '')?.[1] ?? ''
  const prefs = () => tell(TELL.prefs, `country=${country}\n${store.get(PREFS) ?? ''}${draft === null ? '' : '\nsidebar=off'}`)
  prefs()
  const zone = () => (Intl.DateTimeFormat().resolvedOptions().timeZone ?? 'UTC').split('/').pop().replaceAll('_', ' ')
  let place = zone()
  if (bar === null) tell(TELL.start, place)
  else {
    tell(TELL.place, place)
    tell(TELL.bar, bar)
    // It looks and rounds the way the window's settings say.
    followers.push(() => { prefs(); send() })
  }

  reset()
  resize()
  tell(TELL.focus)
  send()
  if (full) keys.focus()
  new ResizeObserver(resize).observe(box)
  addEventListener('resize', resize)
  // A phone's keyboard covers the page instead of making it smaller, so leave room for it.
  const seen = full && window.visualViewport
  let up = false
  const fit = () => {
    if (seen.scale > 1.01) return
    // Nothing else takes this much of the page.
    const now = document.activeElement === keys && innerHeight - seen.height > 140
    if (now !== up) tell(TELL.keys, (up = now) ? '1' : '0')
    box.style.height = `${seen.height}px`
    box.style.top = `${seen.offsetTop}px`
    resize()
  }
  if (seen) { seen.addEventListener('resize', fit); seen.addEventListener('scroll', fit) }
  if (bar === null && draft === null) addEventListener('storage', ev => {
    if (ev.key?.startsWith(NOTE) && ev.newValue !== null) { tell(TELL.note, `${ev.key.slice(NOTE.length)}\n${ev.newValue}`); send() }
  })
  rates()
  setInterval(() => {
    if (document.hidden) return
    tell(TELL.clock, String(Date.now()))
    if (zone() !== place) { place = zone(); tell(TELL.place, place) }
    send()
    rates()
  }, 5000)
  return { send, tell, show, keys, canvas, spot }
}
