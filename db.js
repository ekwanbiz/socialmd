// Semua simpanan data ada dalam fail ini (IndexedDB dalam pelayar).
// Untuk guna Supabase nanti, tukar fail ini sahaja.
const DB = (() => {
  let janji = null
  const buka = () => janji ??= new Promise((ok, gagal) => {
    const r = indexedDB.open('socialmd', 1)
    r.onupgradeneeded = () => {
      const db = r.result
      if (!db.objectStoreNames.contains('bahan')) db.createObjectStore('bahan', { keyPath: 'id' })
      if (!db.objectStoreNames.contains('media')) db.createObjectStore('media')
    }
    r.onsuccess = () => ok(r.result)
    r.onerror = () => gagal(r.error)
  })
  const buat = async (store, mod, kerja) => {
    const db = await buka()
    return new Promise((ok, gagal) => {
      const tx = db.transaction(store, mod)
      const req = kerja(tx.objectStore(store))
      tx.oncomplete = () => ok(req && req.result)
      tx.onerror = tx.onabort = () => gagal(tx.error)
    })
  }
  return {
    senaraiBahan: () => buat('bahan', 'readonly', s => s.getAll()),
    simpanBahan: b => buat('bahan', 'readwrite', s => s.put(b)),
    padamBahan: id => buat('bahan', 'readwrite', s => s.delete(id)),
    simpanMedia: (id, blob) => buat('media', 'readwrite', s => s.put(blob, id)),
    ambilMedia: id => buat('media', 'readonly', s => s.get(id)),
    padamMedia: id => buat('media', 'readwrite', s => s.delete(id)),
    tetapan: (k, asal) => { try { return JSON.parse(localStorage.getItem('socialmd.' + k)) ?? asal } catch { return asal } },
    simpanTetapan: (k, v) => { try { localStorage.setItem('socialmd.' + k, JSON.stringify(v)) } catch { /* abai */ } },
    mintaKekal: () => navigator.storage?.persist?.().catch(() => {}),
  }
})()
