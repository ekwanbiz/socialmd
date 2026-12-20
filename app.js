// socialMd: susun bahan post dan jadual. Tiada auto post.
{
const $ = i => document.getElementById(i)

// ---------- maklumat tetap ----------
const PF = {
  th: { n: 'Threads', r: 'bebas', tip: 'Tiada nisbah tetap. 4:5 (1080×1350) atau 1:1 selamat. Kapsyen maks 500 aksara.', ar: null, max: 500 },
  tt: { n: 'TikTok', r: '9:16', tip: '1080×1920 (9:16). Untuk post foto, 4:5 juga boleh.', ar: [9, 16], max: 4000 },
  fb: { n: 'Facebook', r: '4:5', tip: '1080×1350 (4:5) atau 1080×1080 (1:1).', ar: [4, 5], max: 0 },
}
const ST = [['idea', 'Idea'], ['tulis', 'Sedang buat'], ['siap', 'Siap'], ['jadual', 'Dijadual'], ['post', 'Dah post']]
const GAYA = [['papan', 'Papan'], ['kalendar', 'Kalendar'], ['galeri', 'Galeri + minggu'], ['feed', 'Pratonton'], ['senarai', 'Senarai']]
const HARI = ['Ahad', 'Isnin', 'Selasa', 'Rabu', 'Khamis', 'Jumaat', 'Sabtu']
const BLN = ['Januari', 'Februari', 'Mac', 'April', 'Mei', 'Jun', 'Julai', 'Ogos', 'September', 'Oktober', 'November', 'Disember']

// ---------- fungsi kecil ----------
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]))
const ymd = d => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
const pd = s => { const [a, b, c] = s.split('-').map(Number); return new Date(a, b - 1, c) }
const tambahHari = (d, n) => { const x = new Date(d); x.setDate(x.getDate() + n); return x }
const hariIni = () => { const t = new Date(); t.setHours(0, 0, 0, 0); return t }
const awalMinggu = d => tambahHari(d, -((d.getDay() + 6) % 7))
const ikutMasa = (a, b) => ((a.date || '') + (a.time || '')).localeCompare((b.date || '') + (b.time || ''))
const idBaru = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7)
const bila = i => {
  if (!i.date) return 'Belum ada tarikh'
  const d = pd(i.date)
  return `${HARI[d.getDay()].slice(0, 3)} ${d.getDate()} ${BLN[d.getMonth()].slice(0, 3)}${i.time ? ' · ' + i.time : ''}`
}

// ---------- keadaan app ----------
let semua = []
let gaya = DB.tetapan('gaya', 'senarai')
const tapis = { th: 1, tt: 1, fb: 1 }
let tunjukDah = false
let bulan = new Date(hariIni().getFullYear(), hariIni().getMonth(), 1)
let minggu = awalMinggu(hariIni())
let edit = null      // bahan yang sedang diubah (null = baru)
let draf = null      // salinan dalam borang

const toast = m => { if (!m) return; const t = $('toast'); t.textContent = m; t.style.display = 'block'; clearTimeout(toast.h); toast.h = setTimeout(() => t.style.display = 'none', 2500) }
const cari = id => semua.find(x => x.id === id)
const nampak = () => semua.filter(i => i.pl.some(p => tapis[p]) && (tunjukDah || i.st !== 'post'))

// ---------- kepingan HTML ----------
const lencana = pl => pl.map(p => `<span class="pf ${p}">${p.toUpperCase()}</span>`).join('')
function gambarKecil(b, kosong = true) {
  const m = b.media?.[0]
  if (!m) return kosong ? '<div class="ph">Tiada gambar</div>' : ''
  return `<div class="tw">${m.thumb ? `<img class="thumb" src="${m.thumb}" alt="">` : `<div class="ph">${m.type === 'video' ? 'Video' : 'Gambar'}: ${esc(m.name)}</div>`}${m.type === 'video' ? '<span class="main">▶</span>' : ''}${b.media.length > 1 ? `<span class="kira">1/${b.media.length}</span>` : ''}</div>`
}
const kad = (b, o = {}) => `<div class="card${b.st === 'post' ? ' done' : ''}" draggable="true" data-id="${b.id}" tabindex="0" role="button">${o.gambar ? gambarKecil(b) : ''}<div class="t">${esc(b.title)}</div><div class="m">${lencana(b.pl)}${o.tanpaMasa ? '' : ' ' + bila(b)}</div></div>`
const tindakan = (b, penuh) => `<button data-muat="${b.id}">${penuh ? 'Muat turun media' : 'Muat turun'}</button><button data-salin="${b.id}">${penuh ? 'Salin kapsyen' : 'Salin'}</button><button class="tgk" data-tg="${b.id}">${penuh ? 'Hantar ke Telegram' : 'Telegram'}</button><button data-ubah="${b.id}">Ubah</button>${b.st !== 'post' ? `<button class="${penuh ? 'pri' : ''}" data-dah="${b.id}">Dah post</button>` : ''}`

// ---------- 5 gaya paparan ----------
const PAPARAN = {
  papan(it) {
    return `<div class="kb">${ST.filter(([k]) => tunjukDah || k !== 'post').map(([k, n]) => {
      const c = it.filter(i => i.st === k)
      return `<div class="kc dz" data-st="${k}"><h3>${n}<span>${c.length}</span></h3>${c.map(i => kad(i, { gambar: !!i.media?.length })).join('')}${c.length ? '' : '<p class="kosong">Seret kad ke sini</p>'}</div>`
    }).join('')}</div>`
  },
  kalendar(it) {
    const y = bulan.getFullYear(), m = bulan.getMonth(), mula = awalMinggu(bulan), hi = ymd(hariIni())
    let sel = ''
    for (let n = 0; n < 42; n++) {
      const d = tambahHari(mula, n), k = ymd(d)
      if (n >= 35 && d.getMonth() !== m) break
      sel += `<div class="day dz${d.getMonth() !== m ? ' out' : ''}${k === hi ? ' today' : ''}" data-date="${k}"><button class="num" data-baru="${k}" aria-label="Bahan baru ${d.getDate()} ${BLN[d.getMonth()]}">${d.getDate()}</button>${it.filter(i => i.date === k).sort(ikutMasa).map(i => `<div class="ev${i.st === 'post' ? ' done' : ''}" draggable="true" data-id="${i.id}">${lencana(i.pl.slice(0, 1))}<span>${esc(i.time)} ${esc(i.title)}</span></div>`).join('')}</div>`
    }
    const nd = it.filter(i => !i.date)
    return `<div class="calh"><button data-nav="bl" aria-label="Bulan lepas">‹</button><h2>${BLN[m]} ${y}</h2><button data-nav="bi">Hari ini</button><button data-nav="bd" aria-label="Bulan depan">›</button></div>
<div class="cal">${['Isn', 'Sel', 'Rab', 'Kha', 'Jum', 'Sab', 'Ahd'].map(x => `<div class="dn">${x}</div>`).join('')}${sel}</div>
${nd.length ? `<h3 class="sub2">Belum ada tarikh. Seret ke kalendar, atau buka dan pilih tarikh.</h3><div class="grid-nd dz" data-date="">${nd.map(i => kad(i)).join('')}</div>` : ''}`
  },
  galeri(it) {
    const nd = it.filter(i => !i.date), hi = ymd(hariIni())
    let hari = ''
    for (let n = 0; n < 7; n++) {
      const d = tambahHari(minggu, n), k = ymd(d)
      hari += `<div class="wd dz${k === hi ? ' today' : ''}" data-date="${k}"><h4>${HARI[d.getDay()]} ${d.getDate()}/${d.getMonth() + 1}</h4>${it.filter(i => i.date === k).sort(ikutMasa).map(i => kad(i, { gambar: 1, tanpaMasa: 1 })).join('')}</div>`
    }
    return `<div class="gal"><div class="side dz" data-date=""><h3>Bank bahan (${nd.length})</h3><p class="kecil">Seret ke hari untuk jadualkan.</p><div class="mg">${nd.map(i => kad(i, { gambar: 1, tanpaMasa: 1 })).join('') || '<span class="kecil">Kosong</span>'}</div></div>
<div><div class="calh"><button data-nav="ml" aria-label="Minggu lepas">‹</button><h2>Minggu ${minggu.getDate()} ${BLN[minggu.getMonth()].slice(0, 3)}</h2><button data-nav="mi">Minggu ini</button><button data-nav="md" aria-label="Minggu depan">›</button></div><div class="wk">${hari}</div></div></div>`
  },
  feed(it) {
    const baris = []
    it.filter(i => i.date).sort(ikutMasa).forEach(i => i.pl.filter(p => tapis[p]).forEach(p => baris.push([i, p])))
    if (!baris.length) return '<p class="empty">Tiada post dijadual. Tekan "+ Bahan baru" dan pilih tarikh.</p>'
    return `<div class="feed">${baris.map(([i, p]) => {
      const m = i.media?.[0], ar = p === 'tt' ? '9/16' : '4/5'
      const med = (p === 'tt' || m) ? `<div class="fmed" style="aspect-ratio:${ar}">${m?.thumb ? `<img src="${m.thumb}" alt="">` : m ? `${m.type === 'video' ? 'Video' : 'Gambar'}: ${esc(m.name)}` : `Tiada gambar · ${PF[p].r}`}${m?.type === 'video' ? '<span class="main">▶</span>' : ''}${i.media?.length > 1 ? `<span class="kira">1/${i.media.length}</span>` : ''}</div>` : ''
      const teks = `<div class="ftx">${esc(i.cap || i.title)}</div>`
      return `<div class="fp${i.st === 'post' ? ' done' : ''}" data-p="${p}"><div class="fh"><div class="av"></div><div><b>${PF[p].n}</b><small>${bila(i)}</small></div><span class="pf ${p}" style="margin-left:auto">${p.toUpperCase()}</span></div>${p === 'tt' ? med + teks : teks + med}${p === 'th' && (i.cap || '').length > 500 ? '<div class="warn pad">Kapsyen melebihi 500 aksara untuk Threads.</div>' : ''}<div class="fft">${tindakan(i)}</div></div>`
    }).join('')}</div>`
  },
  senarai(it) {
    const ada = it.filter(i => i.date).sort(ikutMasa), kump = {}
    ada.forEach(i => (kump[i.date] ??= []).push(i))
    if (!ada.length) return '<p class="empty">Tiada post dijadual. Tekan "+ Bahan baru" dan pilih tarikh.</p>'
    const t = hariIni()
    const label = k => { const d = pd(k), beza = Math.round((d - t) / 864e5); return (beza === 0 ? 'Hari ini' : beza === 1 ? 'Esok' : beza === -1 ? 'Semalam' : HARI[d.getDay()]) + `, ${d.getDate()} ${BLN[d.getMonth()]}` }
    const tiada = it.length - ada.length
    return `<div class="lst">${Object.entries(kump).map(([k, sen]) => `<section><h3><span>${label(k)}</span><span class="kecil">${sen.length} post</span></h3>${sen.map(i => `<div class="row${i.st === 'post' ? ' done' : ''}"><span class="tm">${esc(i.time || '--')}</span><div class="rx">${i.media?.length ? `<div class="rthumb">${gambarKecil(i, false)}</div>` : ''}<div><div class="t">${lencana(i.pl)} <b>${esc(i.title)}</b></div><div class="cap1">${esc(i.cap)}</div></div></div><div class="act">${tindakan(i, true)}</div></div>`).join('')}</section>`).join('')}${tiada ? `<p class="empty">${tiada} bahan belum ada tarikh. Lihat dalam Papan.</p>` : ''}</div>`
  },
}

function render() {
  $('nav').innerHTML = GAYA.map(([k, n], i) => `<button data-gaya="${k}" aria-pressed="${gaya === k}"><b>${i + 1}</b>${n}</button>`).join('')
  $('view').innerHTML = semua.length ? (PAPARAN[gaya] || PAPARAN.senarai)(nampak()) : `<div class="mula"><h2>Mula di sini</h2><ol>
<li>Tekan <b>+ Bahan baru</b>. Isi tajuk, kapsyen, pilih platform, dan masukkan gambar atau video.</li>
<li>Pilih tarikh dan masa post (boleh tetapkan kemudian).</li>
<li>Bila tiba masa, buka gaya <b>5 Senarai</b>: tekan <b>Muat turun media</b>, <b>Salin kapsyen</b>, post sendiri, kemudian tekan <b>Dah post</b>.</li></ol>
<button class="pri" data-baru="">+ Bahan baru</button></div>`
}

// ---------- simpan / ubah ----------
async function kemas(b) { await DB.simpanBahan(b); semua = semua.map(x => x.id === b.id ? b : x); render() }
function alih(id, sasaran) {
  const b = cari(id); if (!b) return
  const n = { ...b }
  if ('st' in sasaran) n.st = sasaran.st
  else {
    n.date = sasaran.date
    if (n.date) { if (!n.time) n.time = '21:00'; if (n.st !== 'post') n.st = 'jadual' }
    else if (n.st === 'jadual') n.st = 'siap'
  }
  kemas(n)
}

// ---------- muat turun & salin ----------
async function muatTurun(b) {
  const sen = b?.media || []
  if (!sen.length) return toast('Bahan ini belum ada gambar atau video.')
  const fail = (await failMedia(b)).map(x => x.file)
  if (!fail.length) return toast('Fail media tak dijumpai dalam pelayar ini.')
  // Telefon: menu kongsi, pilih "Simpan" ke galeri. Komputer: terus ke Downloads.
  if (matchMedia('(pointer: coarse)').matches && navigator.canShare?.({ files: fail })) {
    try { await navigator.share({ files: fail }); return toast('Pilih "Simpan" untuk masuk ke galeri.') }
    catch (e) { if (e.name === 'AbortError') return }
  }
  for (const f of fail) {
    const url = URL.createObjectURL(f), a = document.createElement('a')
    a.href = url; a.download = f.name; document.body.appendChild(a); a.click(); a.remove()
    setTimeout(() => URL.revokeObjectURL(url), 4000)
    await new Promise(r => setTimeout(r, 300))
  }
  toast(fail.length > 1 ? `${fail.length} fail dimuat turun` : 'Fail dimuat turun')
}
// Kumpul fail media asal satu bahan
async function failMedia(b) {
  const hasil = []
  for (const m of b?.media || []) {
    const blob = m.fail || await DB.ambilMedia(m.id)
    if (blob) hasil.push({ type: m.type, file: new File([blob], m.name || 'media', { type: blob.type || m.mime }) })
  }
  return hasil
}

// ---------- Telegram ----------
async function hantarTelegram(b, btn) {
  if (!TG.sedia()) { toast('Pilih group Telegram dahulu'); bukaTetapanTg(); return $('tgcari').click() }
  if (btn) btn.disabled = true
  toast('Menghantar ke Telegram...')
  try {
    await TG.hantar(TG.tetapan(), b.cap, await failMedia(b))
    toast('Dihantar ke ' + (TG.tetapan().nama || 'group Telegram'))
  } catch (e) { toast(e.message || 'Tak dapat hantar. Semak internet.') }
  finally { if (btn) btn.disabled = false }
}
function lukisTg() { $('bukaTg').classList.toggle('on', TG.sedia()) }
function bukaTetapanTg() {
  const t = TG.tetapan()
  $('tgtoken').value = t.token || ''
  $('tgchat').innerHTML = '<option value="">Belum dipilih</option>' + (t.chat ? `<option value="${esc(t.chat)}" selected>${esc(t.nama || t.chat)}</option>` : '')
  $('tgid').value = ''
  $('tgstatus').textContent = t.chat ? 'Tersambung.' : ''
  $('dtg').showModal()
}
const tgStatus = m => { $('tgstatus').textContent = m }
$('bukaTg').addEventListener('click', bukaTetapanTg)
$('tgbatal').addEventListener('click', () => $('dtg').close())
$('tgcari').addEventListener('click', async e => {
  const token = $('tgtoken').value.trim()
  if (!token) return tgStatus('Tampal token bot dahulu.')
  e.target.disabled = true; tgStatus('Mencari group...')
  try {
    const g = await TG.cariGroup(token)
    if (!g.length) tgStatus('Tiada group dijumpai. Pastikan bot dalam group, hantar satu mesej dalam group, kemudian cuba lagi.')
    else {
      $('tgchat').innerHTML = g.map(x => `<option value="${esc(x.id)}">${esc(x.nama)}</option>`).join('')
      tgStatus(g.length + ' group dijumpai. Pilih dan tekan Simpan.')
    }
  } catch (err) { tgStatus(err.message || 'Tak dapat sambung ke Telegram.') }
  finally { e.target.disabled = false }
})
$('tguji').addEventListener('click', async e => {
  const token = $('tgtoken').value.trim(), chat = $('tgid').value.trim() || $('tgchat').value
  if (!token || !chat) return tgStatus('Isi token dan pilih group dahulu.')
  e.target.disabled = true; tgStatus('Menghantar mesej uji...')
  try { await TG.uji(token, chat); tgStatus('Mesej uji dihantar. Semak group.') }
  catch (err) { tgStatus(err.message) }
  finally { e.target.disabled = false }
})
$('tgbuang').addEventListener('click', () => { DB.simpanTetapan('telegram', null); $('dtg').close(); lukisTg(); toast('Group Telegram dibuang') })
$('ftg').addEventListener('submit', e => {
  e.preventDefault()
  const token = $('tgtoken').value.trim(), sel = $('tgchat'), id = $('tgid').value.trim()
  const chat = id || sel.value
  if (!token || !chat) return tgStatus('Isi token dan pilih group dahulu.')
  DB.simpanTetapan('telegram', { token, chat, nama: id ? '' : sel.selectedOptions[0]?.textContent || '' })
  $('dtg').close(); lukisTg(); toast('Telegram disambung')
})

async function salin(teks) {
  try { await navigator.clipboard.writeText(teks || ''); toast('Kapsyen disalin') }
  catch {
    const t = document.createElement('textarea'); t.value = teks || ''; document.body.appendChild(t); t.select()
    const ok = document.execCommand('copy'); t.remove()
    toast(ok ? 'Kapsyen disalin' : 'Tak dapat salin. Pilih teks dan salin sendiri.')
  }
}

// Gambar kecil (~480px) untuk paparan. Fail asal disimpan berasingan.
function buatGambarKecil(fail) {
  return new Promise(ok => {
    const url = URL.createObjectURL(fail)
    const habis = r => { URL.revokeObjectURL(url); ok(r) }
    const lukis = (src, w, h) => {
      const sk = Math.min(1, 480 / Math.max(w, h)), cv = document.createElement('canvas')
      cv.width = Math.round(w * sk); cv.height = Math.round(h * sk)
      cv.getContext('2d').drawImage(src, 0, 0, cv.width, cv.height)
      let thumb = ''; try { thumb = cv.toDataURL('image/jpeg', 0.75) } catch { /* tiada */ }
      habis({ w, h, thumb })
    }
    if (fail.type.startsWith('video/')) {
      const v = document.createElement('video'); v.muted = true; v.playsInline = true; v.preload = 'auto'
      const had = setTimeout(() => habis({ w: 0, h: 0, thumb: '' }), 8000)
      v.onloadeddata = () => { v.currentTime = Math.min(1, (v.duration || 2) / 2) }
      v.onseeked = () => { clearTimeout(had); lukis(v, v.videoWidth, v.videoHeight) }
      v.onerror = () => { clearTimeout(had); habis({ w: 0, h: 0, thumb: '' }) }
      v.src = url
    } else {
      const im = new Image()
      im.onload = () => lukis(im, im.naturalWidth, im.naturalHeight)
      im.onerror = () => habis({ w: 0, h: 0, thumb: '' })
      im.src = url
    }
  })
}

// ---------- borang ----------
$('fst').innerHTML = ST.map(([k, n]) => `<option value="${k}">${n}</option>`).join('')
let proses = 0

function bukaBorang(b, awal = {}) {
  edit = b || null
  draf = b ? structuredClone(b) : { id: idBaru(), title: '', cap: '', pl: ['th'], st: 'idea', date: '', time: '', media: [], ...awal }
  $('dt').textContent = b ? 'Ubah bahan' : 'Bahan baru'
  $('ftajuk').value = draf.title; $('fcap').value = draf.cap; $('fst').value = draf.st
  $('ftarikh').value = draf.date; $('fmasa').value = draf.time; $('ffail').value = ''
  document.querySelectorAll('[name=pl]').forEach(c => c.checked = draf.pl.includes(c.value))
  $('bpadam').hidden = !b; $('bmuat').hidden = !b
  lukisBorang(); $('dlg').showModal()
  if (!b) $('ftajuk').focus()
}
function lukisBorang() {
  draf.pl = [...document.querySelectorAll('[name=pl]:checked')].map(c => c.value)
  const len = $('fcap').value.length, lebih = draf.pl.filter(p => PF[p].max && len > PF[p].max)
  $('fcnt').textContent = `${len} aksara` + (lebih.length ? ` · melebihi had ${lebih.map(p => PF[p].n + ' ' + PF[p].max).join(', ')}` : '')
  $('fcnt').className = 'cnt' + (lebih.length ? ' bad' : '')
  $('fproses').textContent = proses ? `Memproses ${proses} fail...` : ''
  $('fmedia').innerHTML = draf.media.map((m, i) => `<div class="mi">${m.thumb ? `<img src="${m.thumb}" alt="">` : `<div class="ph">${m.type === 'video' ? 'Video' : 'Gambar'}</div>`}${m.type === 'video' ? '<span class="main">▶</span>' : ''}<span class="kira">${i + 1}</span><div class="mib"><button type="button" data-kiri="${i}" aria-label="Ke kiri" ${i === 0 ? 'disabled' : ''}>‹</button><button type="button" data-buang="${i}" aria-label="Buang ${esc(m.name)}">✕</button><button type="button" data-kanan="${i}" aria-label="Ke kanan" ${i === draf.media.length - 1 ? 'disabled' : ''}>›</button></div></div>`).join('')
  const g = draf.media.find(m => m.type === 'image' && m.thumb) || draf.media.find(m => m.thumb)
  const nisbah = g?.w ? g.w / g.h : 0
  $('fformat').innerHTML = draf.pl.length ? `<div class="f"><span>Saiz gambar ikut platform${g ? ` (gambar 1: ${g.w}×${g.h})` : ''}</span><div class="fmt">${draf.pl.map(p => {
    const ar = PF[p].ar, sasar = ar ? ar[0] / ar[1] : 0, potong = nisbah && sasar && Math.abs(nisbah - sasar) > 0.06
    return `<div><div class="fr" style="aspect-ratio:${ar ? ar[0] + '/' + ar[1] : (nisbah || 0.8)}">${g?.thumb ? `<img src="${g.thumb}" alt="">` : PF[p].r}</div><b><span class="pf ${p}">${p.toUpperCase()}</span>${PF[p].n}</b>${PF[p].tip}${potong ? `<div class="warn">Gambar ini akan dipotong untuk ${PF[p].n}.</div>` : ''}</div>`
  }).join('')}</div></div>` : ''
}

$('fcap').addEventListener('input', lukisBorang)
document.querySelectorAll('[name=pl]').forEach(c => c.addEventListener('change', lukisBorang))
$('ffail').addEventListener('change', async e => {
  const fail = [...e.target.files]; e.target.value = ''
  proses += fail.length; lukisBorang()
  for (const f of fail) {
    const info = await buatGambarKecil(f)
    draf.media.push({ id: idBaru(), type: f.type.startsWith('video/') ? 'video' : 'image', name: f.name, mime: f.type, saiz: f.size, ...info, fail: f })
    proses--; lukisBorang()
  }
})
$('fmedia').addEventListener('click', e => {
  const b = e.target.closest('button'); if (!b) return
  const s = draf.media
  if (b.dataset.buang) s.splice(+b.dataset.buang, 1)
  else { const i = +(b.dataset.kiri ?? b.dataset.kanan), j = i + (b.dataset.kiri ? -1 : 1); if (j >= 0 && j < s.length) [s[i], s[j]] = [s[j], s[i]] }
  lukisBorang()
})
$('bbatal').addEventListener('click', () => $('dlg').close())
$('bsalin').addEventListener('click', () => salin($('fcap').value))
$('bmuat').addEventListener('click', () => muatTurun(draf))
$('btg').addEventListener('click', e => hantarTelegram({ ...draf, cap: $('fcap').value }, e.target))
let sediaPadam = 0
$('bpadam').addEventListener('click', async () => {
  if (!sediaPadam) { sediaPadam = 1; $('bpadam').textContent = 'Tekan lagi untuk padam'; setTimeout(() => { sediaPadam = 0; $('bpadam').textContent = 'Padam' }, 3000); return }
  sediaPadam = 0; $('bpadam').textContent = 'Padam'
  for (const m of edit.media || []) await DB.padamMedia(m.id)
  await DB.padamBahan(edit.id)
  semua = semua.filter(x => x.id !== edit.id)
  $('dlg').close(); render(); toast('Dipadam')
})
$('frm').addEventListener('submit', async e => {
  e.preventDefault()
  lukisBorang()
  if (!draf.pl.length) return toast('Pilih sekurang-kurangnya satu platform')
  if (proses) return toast('Tunggu, media sedang diproses')
  const o = { ...draf, title: $('ftajuk').value.trim(), cap: $('fcap').value, st: $('fst').value, date: $('ftarikh').value, time: $('fmasa').value }
  if (o.date && ['idea', 'tulis', 'siap'].includes(o.st)) o.st = 'jadual'
  if (!o.date && o.st === 'jadual') o.st = 'siap'
  try {
    for (const m of o.media) if (m.fail) await DB.simpanMedia(m.id, m.fail)
    for (const m of edit?.media || []) if (!o.media.some(x => x.id === m.id)) await DB.padamMedia(m.id)
    o.media = o.media.map(({ fail: _f, ...m }) => m)
    await DB.simpanBahan(o)
    semua = [...semua.filter(x => x.id !== o.id), o]
    $('dlg').close(); render(); toast('Disimpan')
  } catch (err) {
    toast(err?.name === 'QuotaExceededError' ? 'Storan pelayar penuh. Padam bahan lama dahulu.' : 'Tak dapat simpan. Cuba lagi.')
  }
})

// ---------- klik & seret dalam paparan ----------
$('tambah').addEventListener('click', () => bukaBorang())
$('nav').addEventListener('click', e => { const b = e.target.closest('[data-gaya]'); if (b) { gaya = b.dataset.gaya; DB.simpanTetapan('gaya', gaya); render() } })
document.querySelectorAll('.tools [data-p]').forEach(c => c.addEventListener('change', () => { tapis[c.dataset.p] = c.checked ? 1 : 0; render() }))
$('tunjukDah').addEventListener('change', e => { tunjukDah = e.target.checked; render() })

$('view').addEventListener('click', e => {
  const b = e.target.closest('[data-nav],[data-baru],[data-muat],[data-salin],[data-tg],[data-ubah],[data-dah],[data-id]')
  if (!b) return
  const d = b.dataset
  if (d.nav) {
    const y = bulan.getFullYear(), m = bulan.getMonth(), t = hariIni()
    if (d.nav === 'bl') bulan = new Date(y, m - 1, 1)
    if (d.nav === 'bd') bulan = new Date(y, m + 1, 1)
    if (d.nav === 'bi') bulan = new Date(t.getFullYear(), t.getMonth(), 1)
    if (d.nav === 'ml') minggu = tambahHari(minggu, -7)
    if (d.nav === 'md') minggu = tambahHari(minggu, 7)
    if (d.nav === 'mi') minggu = awalMinggu(t)
    return render()
  }
  if ('baru' in d) return bukaBorang(null, d.baru ? { date: d.baru } : {})
  if (d.muat) return muatTurun(cari(d.muat))
  if (d.salin) return salin(cari(d.salin).cap)
  if (d.tg) return hantarTelegram(cari(d.tg), b)
  if (d.dah) { kemas({ ...cari(d.dah), st: 'post' }); return toast('Ditanda dah post') }
  bukaBorang(cari(d.ubah || d.id))
})
$('view').addEventListener('keydown', e => { const c = e.target.closest('.card'); if (c && e.key === 'Enter') bukaBorang(cari(c.dataset.id)) })

let seret = null
$('view').addEventListener('dragstart', e => { const c = e.target.closest('[data-id]'); if (c) { seret = c.dataset.id; e.dataTransfer.setData('text/plain', seret) } })
$('view').addEventListener('dragover', e => { const z = e.target.closest('.dz'); if (z && seret) { e.preventDefault(); document.querySelectorAll('.over').forEach(x => x !== z && x.classList.remove('over')); z.classList.add('over') } })
$('view').addEventListener('dragleave', e => { const z = e.target.closest('.dz'); if (z && !z.contains(e.relatedTarget)) z.classList.remove('over') })
$('view').addEventListener('drop', e => {
  const z = e.target.closest('.dz'); if (!z || !seret) return
  e.preventDefault(); const id = seret; seret = null
  alih(id, 'st' in z.dataset ? { st: z.dataset.st } : { date: z.dataset.date })
})
$('view').addEventListener('dragend', () => { seret = null; document.querySelectorAll('.over').forEach(x => x.classList.remove('over')) })

// ---------- mula ----------
lukisTg()
DB.mintaKekal()
DB.senaraiBahan().then(s => { semua = s; render() }).catch(() => { semua = []; render(); toast('Pelayar ini tak benarkan simpanan.') })
}
