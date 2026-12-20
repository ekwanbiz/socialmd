// Ujian E2E: aliran utama socialMd
import { test, expect } from '@playwright/test'
import zlib from 'node:zlib'

// PNG kecil 100x200 (nisbah 1:2) dibuat terus dalam kod
function png(w, h) {
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0 })
  const crc = b => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0 }
  const chunk = (t, d) => { const l = Buffer.alloc(4); l.writeUInt32BE(d.length); const td = Buffer.concat([Buffer.from(t), d]); const c = Buffer.alloc(4); c.writeUInt32BE(crc(td)); return Buffer.concat([l, td, c]) }
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 2
  const raw = Buffer.alloc((w * 3 + 1) * h, 0x88); for (let y = 0; y < h; y++) raw[y * (w * 3 + 1)] = 0
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(raw)), chunk('IEND', Buffer.alloc(0))])
}
const hariIni = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}` }

test('tambah bahan, jadual, muat turun, salin, dah post, kekal selepas muat semula', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.goto('/')
  await expect(page.getByText('Mula di sini')).toBeVisible()

  await page.getByRole('button', { name: '+ Bahan baru' }).first().click()
  await page.getByLabel('Tajuk (untuk cikgu sahaja)').fill('Post ujian')
  await page.getByRole('dialog').getByLabel('TikTok').check()
  await page.getByLabel('Kapsyen').fill('x'.repeat(520))
  await expect(page.getByText('melebihi had Threads 500')).toBeVisible()
  await page.getByLabel('Kapsyen').fill('Kapsyen ujian')
  await page.locator('input[type=file]').setInputFiles([{ name: 'gambar.png', mimeType: 'image/png', buffer: png(100, 200) }, { name: 'dua.png', mimeType: 'image/png', buffer: png(80, 100) }])
  await expect(page.locator('.mi')).toHaveCount(2)
  await expect(page.getByText('akan dipotong untuk TikTok')).toBeVisible()
  await page.getByLabel('Tarikh post').fill(hariIni())
  await page.getByLabel('Masa').fill('21:00')
  await page.getByRole('button', { name: 'Simpan' }).click()

  // Gaya 5 Senarai
  await page.getByRole('button', { name: /Senarai/ }).click()
  await expect(page.getByText(/^Hari ini/)).toBeVisible()
  const baris = page.locator('.row', { hasText: 'Post ujian' })
  await expect(baris).toBeVisible()

  await baris.getByRole('button', { name: 'Salin kapsyen' }).click()
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Kapsyen ujian')

  const unduh = page.waitForEvent('download')
  await baris.getByRole('button', { name: 'Muat turun media' }).click()
  expect((await unduh).suggestedFilename()).toBe('gambar.png')

  await baris.getByRole('button', { name: 'Dah post' }).click()
  await expect(baris).toHaveCount(0)

  // data kekal selepas muat semula
  await page.reload()
  await page.getByLabel('Tunjuk yang dah post').check()
  await expect(page.locator('.row.done', { hasText: 'Post ujian' })).toBeVisible()

  // semua 5 gaya boleh dibuka tanpa ralat
  const ralat = []
  page.on('pageerror', e => ralat.push(e.message))
  for (const g of ['Papan', 'Kalendar', 'Galeri', 'Pratonton', 'Senarai']) {
    await page.getByRole('button', { name: new RegExp(g) }).click()
    await expect(page.getByText(/Post ujian|Kapsyen ujian/).first()).toBeVisible()
  }
  expect(ralat).toEqual([])
})

test('padam bahan perlu tekan dua kali', async ({ page }) => {
  await page.goto('/')
  await page.getByRole('button', { name: '+ Bahan baru' }).first().click()
  await page.getByLabel('Tajuk (untuk cikgu sahaja)').fill('Akan dipadam')
  await page.getByRole('button', { name: 'Simpan' }).click()
  await page.getByRole('button', { name: /Papan/ }).click()
  await page.getByText('Akan dipadam').click()
  await page.getByRole('button', { name: 'Padam', exact: true }).click()
  await expect(page.getByRole('button', { name: 'Tekan lagi untuk padam' })).toBeVisible()
  await page.getByRole('button', { name: 'Tekan lagi untuk padam' }).click()
  await expect(page.getByText('Mula di sini')).toBeVisible()
})
