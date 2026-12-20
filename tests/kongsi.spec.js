// Ujian butang Kongsi ke Telegram (menu kongsi telefon ditiru)
import { test, expect } from '@playwright/test'

test('kongsi hantar gambar dan kapsyen ke menu kongsi', async ({ page, context }) => {
  await context.grantPermissions(['clipboard-read', 'clipboard-write'])
  await page.addInitScript(() => {
    window.__kongsi = null
    navigator.canShare = () => true
    navigator.share = async d => { window.__kongsi = { n: d.files?.length || 0, nama: d.files?.map(f => f.name), text: d.text } }
  })
  await page.goto('/')
  await page.getByRole('button', { name: '+ Bahan baru' }).first().click()
  await page.getByLabel('Tajuk (untuk cikgu sahaja)').fill('Post kongsi')
  await page.getByLabel('Kapsyen').fill('Kapsyen untuk Telegram')
  const png = Buffer.from('iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mNk+M9QDwADhgGAWjR9awAAAABJRU5ErkJggg==', 'base64')
  await page.locator('#ffail').setInputFiles([{ name: 'a.png', mimeType: 'image/png', buffer: png }, { name: 'b.png', mimeType: 'image/png', buffer: png }])
  await expect(page.locator('.mi')).toHaveCount(2)
  const d = new Date(); await page.getByLabel('Tarikh post').fill(`${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`)
  await page.getByRole('button', { name: 'Simpan' }).click()

  await page.getByRole('button', { name: /Senarai/ }).click()
  await page.getByRole('button', { name: 'Kongsi ke Telegram' }).click()
  await expect.poll(() => page.evaluate(() => window.__kongsi)).toEqual({ n: 2, nama: ['a.png', 'b.png'], text: 'Kapsyen untuk Telegram' })
  expect(await page.evaluate(() => navigator.clipboard.readText())).toBe('Kapsyen untuk Telegram')
})
