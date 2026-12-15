import { expect, test } from './auth.fixture.js';

const TINY_PNG_DATA_URI =
  'data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNkYAAAAAYAAjCB0C8AAAAASUVORK5CYII=';

test.describe('Portal SKL Ujian Komprehensif (/SKL-Komprehensif)', () => {
  test('renders native UI, searches student, previews A4 canvas, downloads & archives PDF, and links cleanly', async ({
    page
  }) => {
    let archivedRow = null;

    await page.route('**/api/v1/skl-komprehensif/search**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          needsAppsScriptDeploy: false,
          data: {
            items: [
              {
                rowNumber: 8,
                nama: 'Siti Aisyah',
                nim: '220105001',
                programStudi: 'Pendidikan Agama Islam',
                tanggalUjian: '12 Desember 2026',
                keterangan: 'LULUS'
              }
            ],
            total: 1
          }
        })
      });
    });

    await page.route('**/api/v1/skl-komprehensif/preview/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: true,
          needsAppsScriptDeploy: false,
          data: {
            certificate: {
              rowNumber: 8,
              nama: 'Siti Aisyah',
              nim: '220105001',
              programStudi: 'Pendidikan Agama Islam',
              tanggalUjian: '12 Desember 2026',
              keterangan: 'LULUS',
              namaWadek: 'Dr. Wakil Dekan I, M.Pd.I',
              nidn: '0611223344'
            },
            assets: {
              kopDataUri: TINY_PNG_DATA_URI,
              bgDataUri: '',
              stampDataUri: TINY_PNG_DATA_URI,
              signatureDataUri: TINY_PNG_DATA_URI,
              hasKop: true,
              hasStamp: true,
              hasSignature: true
            },
            tanggalSurat: '15 Desember 2026',
            pdfOwnerSecret: 'owner-secret-e2e'
          }
        })
      });
    });

    await page.route('**/api/v1/skl-komprehensif/archive', async (route) => {
      const payload = route.request().postDataJSON();
      archivedRow = payload?.rowNumber || null;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, fileName: 'SKL_220105001_Siti_Aisyah.pdf', fileId: 'drv-e2e-1' })
      });
    });

    await page.goto('/akademik/ujian-komprehensif');
    await page.keyboard.press('Escape');
    await page.getByRole('link', { name: 'Surat Keterangan Lulus' }).click();
    await expect(page).toHaveURL(/\/SKL-Komprehensif/);
    await expect(page.getByRole('heading', { level: 1, name: 'Surat Keterangan Lulus Ujian Lisan' })).toBeVisible();
    const breadcrumb = page.getByRole('navigation', { name: 'Breadcrumb' });
    await expect(breadcrumb).toContainText('Beranda');
    await expect(breadcrumb).not.toContainText('nav.home');
    await expect(page.getByText('Masukkan Nama atau NIM minimal 2 karakter, lalu klik Lihat Surat')).toBeVisible();
    await expect(page.getByRole('link', { name: 'Kembali ke Beranda' })).toHaveCount(0);

    await page.getByPlaceholder('Masukan Nama atau NIM anda').fill('a');
    await page.getByRole('button', { name: 'Cari Nama' }).click();
    await expect(page.getByRole('alert')).toContainText('minimal 2 karakter');

    await page.getByPlaceholder('Masukan Nama atau NIM anda').fill('Siti Aisyah');
    await page.getByRole('button', { name: 'Cari Nama' }).click();
    await expect(page.getByRole('button', { name: 'Cari Nama' })).toBeVisible();
    await expect(page.getByRole('heading', { level: 2, name: 'Siti Aisyah' })).toBeVisible();
    await expect(page.getByText('NIM: 220105001')).toBeVisible();
    await expect(page.getByText('LULUS', { exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Lihat Surat' }).click();
    const previewDialog = page.getByRole('dialog', { name: 'Pratinjau Surat Keterangan Lulus' });
    await expect(previewDialog).toBeVisible();
    await expect(previewDialog.locator('canvas')).toBeVisible();

    const downloadPromise = page.waitForEvent('download');
    await previewDialog.getByRole('button', { name: /^Unduh$/i }).click();
    const download = await downloadPromise;
    expect(download.suggestedFilename()).toBe('SKL_220105001_Siti_Aisyah.pdf');
    await expect.poll(() => archivedRow).toBe(8);

    await page.keyboard.press('Escape');
    await expect(previewDialog).toHaveCount(0);
  });

  test('falls back cleanly to embedded Apps Script URL when JSON API is not yet deployed', async ({ page }) => {
    await page.route('https://script.google.com/**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'text/html',
        body: '<!doctype html><html><body>Mocked SKL Apps Script Frame</body></html>'
      });
    });

    await page.route('**/api/v1/skl-komprehensif/search**', async (route) => {
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({
          ok: false,
          needsAppsScriptDeploy: true,
          fallbackUrl:
            'https://script.google.com/macros/s/AKfycbx9POCBCg9pnPIRmhir0Xe0vDArAYdwzfeijBuO4RXcu5tQvIYuMfwChGdHHnDly0DudA/exec',
          data: null
        })
      });
    });

    await page.goto('/SKL-Komprehensif');
    await page.getByPlaceholder('Masukan Nama atau NIM anda').fill('Budi');
    await page.getByRole('button', { name: 'Cari Nama' }).click();
    const frame = page.locator('iframe[title="Surat Keterangan Lulus Ujian Lisan"]');
    await expect(frame).toBeVisible();
  });

  test('syncs Admin Panel SKL assets management under Halaman Akademik tree branch', async ({
    page,
    createIsolatedAdmin,
    loginViaApi
  }) => {
    const isolatedAdmin = await createIsolatedAdmin('E2E SKL Admin');
    let uploadedAssetType = null;

    await page.route('**/api/v1/admin/skl/assets', async (route) => {
      if (route.request().method() === 'GET') {
        await route.fulfill({
          status: 200,
          contentType: 'application/json',
          body: JSON.stringify({
            ok: true,
            relaySecretConfigured: true,
            assets: { kopDataUri: TINY_PNG_DATA_URI, stampDataUri: '', signatureDataUri: '' }
          })
        });
        return;
      }
      const body = route.request().postDataJSON();
      uploadedAssetType = body?.assetType || null;
      await route.fulfill({
        status: 200,
        contentType: 'application/json',
        body: JSON.stringify({ ok: true, assetType: uploadedAssetType, dataUri: body?.dataUrl || TINY_PNG_DATA_URI })
      });
    });

    await loginViaApi(isolatedAdmin.email, isolatedAdmin.password);
    await page.goto('/admin');
    await page.getByTestId('admin-tree-group-academic').click();
    await page.getByTestId('admin-nav-skl-assets').click();

    await expect(page.getByRole('heading', { name: /Portal SKL Ujian Komprehensif/i })).toBeVisible();
    await expect(page.getByText('Relay Secret Aktif')).toBeVisible();

    const tinyPngBuffer = Buffer.from(TINY_PNG_DATA_URI.split(',')[1], 'base64');
    await page.locator('#admin-skl-stamp-input').setInputFiles({
      name: 'stempel.png',
      mimeType: 'image/png',
      buffer: tinyPngBuffer
    });
    await page.getByRole('button', { name: 'Simpan & Sinkronkan Stempel' }).click();
    await expect.poll(() => uploadedAssetType).toBe('stamp');
  });
});
