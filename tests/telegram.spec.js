// Ujian butang Telegram dengan Telegram tiruan (tiada mesej sebenar dihantar)
import { test, expect } from '@playwright/test'

test('sambung bot, cari group, hantar bahan ke Telegram', async ({ page }) => {
  const panggilan = []
  await page.route('https://api.telegram.org/**', async route => {
    const kaedah = route.request().url().split('/').pop()
    panggilan.push({ kaedah, body: route.request().postDataBuffer()?.toString('latin1') || '' })
    const result = kaedah === 'getUpdates'
      ? [{ update_id: 1, message: { chat: { id: -100555, type: 'supergroup', title: 'Group Bahan' } } }]
      : { message_id: 1 }
    await route.fulfill({ json: { ok: true, result }, headers: { 'access-control-allow-origin': '*' } })
  })
  await page.goto('/')

  // bahan dengan 2 gambar
  await page.getByRole('button', { name: '+ Bahan baru' }).first().click()
  await page.getByLabel('Tajuk (untuk cikgu sahaja)').fill('Post TG')
  await page.getByLabel('Kapsyen').fill('Kapsyen untuk group')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  await page.locator('#ffail').setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: png }, { name: 'b.png', mimeType: 'image/png', buffer: png }])
  await expect(page.locator('.mi')).toHaveCount(2)
  const d = new Date(); await page.getByLabel('Tarikh post').fill(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  await page.getByRole('button', { name: 'Simpan' }).click()

  // belum sambung: buka tetapan
  await page.getByRole('button', { name: /Senarai/ }).click()
  await page.getByRole('button', { name: 'Hantar ke Telegram' }).click()
  const dlg = page.getByRole('dialog')
  await expect(dlg.getByText('Hantar ke group Telegram')).toBeVisible()
  await dlg.getByLabel('Token bot').fill('123:ABC')
  await dlg.getByRole('button', { name: 'Cari group' }).click()
  await expect(dlg.getByText('1 group dijumpai')).toBeVisible()
  await dlg.getByRole('button', { name: 'Simpan' }).click()
  await expect(page.getByText('Telegram disambung')).toBeVisible()

  // hantar
  await page.getByRole('button', { name: 'Hantar ke Telegram' }).click()
  await expect(page.getByText('Dihantar ke Group Bahan')).toBeVisible()
  const album = panggilan.find(p => p.kaedah === 'sendMediaGroup')
  expect(album.body).toContain('-100555')
  expect(album.body).toContain('Kapsyen untuk group')
  expect(album.body).toContain('attach://f1')

  // tetapan kekal selepas muat semula
  await page.reload()
  await expect(page.locator('#bukaTg.on')).toBeVisible()
})
