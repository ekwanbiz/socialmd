// Hantar bahan (gambar/video + kapsyen) ke group Telegram melalui bot.
// Id group disimpan dalam pelayar (localStorage).
const TG = (() => {
  const API = 'https://api.telegram.org/bot'
  // Token bot Cikgu Ikhwan (dimasukkan atas permintaan cikgu, repo public).
  // Tetapan dalam pelayar akan mengatasi token ini jika diisi.
  const TOKEN_ASAL = '9056333299:AAEROzmKHHJfCr_0gDqmuXUb5CJ3riEh0ns'
  const tetapan = () => { const t = DB.tetapan('telegram', null) || {}; return { ...t, token: t.token || TOKEN_ASAL } }
  const sedia = () => { const t = tetapan(); return !!(t?.token && t?.chat) }

  async function panggil(token, kaedah, data) {
    const r = await fetch(API + token + '/' + kaedah, { method: 'POST', body: data })
    let j = null
    try { j = await r.json() } catch { /* bukan JSON */ }
    if (!j?.ok) throw new Error(terangRalat(j?.description || 'HTTP ' + r.status))
    return j.result
  }
  function terangRalat(d) {
    if (/webhook is active/i.test(d)) return 'Bot ini sedang guna webhook, jadi Cari group tak boleh. Taip ID group sendiri.'
    if (/Unauthorized/i.test(d)) return 'Token bot salah.'
    if (/chat not found/i.test(d)) return 'Group tak dijumpai. Pastikan bot ada dalam group.'
    if (/not enough rights|have no rights/i.test(d)) return 'Bot tiada kebenaran hantar mesej dalam group.'
    if (/too big|Too Large/i.test(d)) return 'Fail terlalu besar untuk Telegram (had bot 50MB).'
    return 'Telegram: ' + d
  }
  const borang = obj => { const f = new FormData(); for (const [k, v] of Object.entries(obj)) if (v != null) f.append(k, v); return f }

  // Cari group yang bot pernah nampak (selepas ada mesej dalam group)
  async function cariGroup(token) {
    const sen = await panggil(token, 'getUpdates', borang({ allowed_updates: '[]' }))
    const chat = new Map()
    for (const u of sen) {
      const c = (u.message || u.channel_post || u.my_chat_member || u.edited_message)?.chat
      if (c && c.type !== 'private') chat.set(String(c.id), c.title || String(c.id))
    }
    return [...chat].map(([id, nama]) => ({ id, nama }))
  }

  // Hantar satu bahan. media: [{ file: File, type: 'image'|'video' }]
  async function hantar({ token, chat }, teks, media) {
    teks = teks || ''
    const capOk = teks.length <= 1024 // had kapsyen Telegram
    const cap = capOk ? teks : undefined
    if (!media.length) {
      if (!teks.trim()) throw new Error('Tiada kapsyen atau media untuk dihantar.')
      return panggil(token, 'sendMessage', borang({ chat_id: chat, text: teks }))
    }
    if (media.length === 1) {
      const m = media[0], vid = m.type === 'video'
      await panggil(token, vid ? 'sendVideo' : 'sendPhoto', borang({ chat_id: chat, caption: cap, [vid ? 'video' : 'photo']: m.file }))
    } else {
      // Album: maks 10 setiap hantaran. Kapsyen pada gambar pertama.
      for (let i = 0; i < media.length; i += 10) {
        const kump = media.slice(i, i + 10)
        if (kump.length === 1) { await hantar({ token, chat }, '', kump); continue }
        const f = borang({ chat_id: chat })
        f.append('media', JSON.stringify(kump.map((m, j) => ({
          type: m.type === 'video' ? 'video' : 'photo', media: 'attach://f' + j,
          ...(i === 0 && j === 0 && cap ? { caption: cap } : {}),
        }))))
        kump.forEach((m, j) => f.append('f' + j, m.file))
        await panggil(token, 'sendMediaGroup', f)
      }
    }
    // Kapsyen panjang (>1024) dihantar sebagai mesej berasingan
    if (!capOk) await panggil(token, 'sendMessage', borang({ chat_id: chat, text: teks.slice(0, 4096) }))
  }

  return { tetapan, sedia, cariGroup, hantar, uji: (t, c) => panggil(t, 'sendMessage', borang({ chat_id: c, text: 'socialMd: sambungan berjaya ✅' })) }
})()
