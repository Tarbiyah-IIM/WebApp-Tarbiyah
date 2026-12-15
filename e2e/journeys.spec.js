import { test, expect } from './auth.fixture.js';

async function switchLanguage(page, code) {
  await page.getByTestId('lang-dropdown-toggle').click();
  await page.getByTestId(`lang-switch-${code}`).click();
}

test.describe('Fakultas Tarbiyah Critical User Journeys', () => {
  test('J1: Landing sections, theme toggle, i18n, global search, /courses removal redirect, and static navbar logo', async ({ page }) => {
    const pageErrors = [];
    page.on('pageerror', (err) => pageErrors.push(err.message));

    await page.goto('/');
    await expect(page).toHaveTitle('Fakultas Tarbiyah | Institut Islam Mambaul Ulum Surakarta');
    await expect(page.locator('link[rel="icon"]')).toHaveAttribute('href', '/favicon.png');
    const mainNav = page.getByLabel('Main Navigation');
    await expect(mainNav.getByAltText('Logo Fakultas Tarbiyah')).toBeVisible();
    await expect(mainNav.getByText('Fakultas Tarbiyah', { exact: true })).toBeVisible();
    await expect(mainNav.getByText('Institut Islam Mambaul Ulum Surakarta', { exact: true })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Beranda' })).toHaveAttribute('href', '/');
    await expect(mainNav.getByRole('button', { name: 'Program Studi' })).toBeVisible();
    await expect(mainNav.getByRole('button', { name: 'Akademik' })).toBeVisible();
    await expect(mainNav.getByRole('button', { name: 'Publikasi' })).toBeVisible();
    await expect(mainNav.getByRole('button', { name: 'RPL' })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Login' })).toHaveCount(0);
    await expect(mainNav.getByTestId('search-toggle')).toBeVisible();

    await mainNav.getByRole('button', { name: 'Program Studi' }).click();
    await expect(mainNav.getByRole('link', { name: 'Pendidikan Agama Islam' })).toHaveAttribute('href', '/program-studi/pai');
    const pgmiMenuLink = mainNav.getByRole('link', { name: 'Pendidikan Guru Madrasah Ibtidaiyah' });
    await expect(pgmiMenuLink).toHaveAttribute('href', '/program-studi/pgmi');
    await expect(pgmiMenuLink).toHaveCSS('white-space', 'nowrap');
    await expect(mainNav.getByRole('link', { name: 'Pendidikan Islam Anak Usia Dini' })).toHaveAttribute('href', '/program-studi/piaud');

    await mainNav.getByRole('button', { name: 'Akademik' }).click();
    await expect(mainNav.getByRole('link', { name: 'Surat Aktif Mahasiswa' })).toHaveAttribute(
      'href',
      'https://baau.iim.ac.id/index.php/layanan/surat-aktif-kuliah/'
    );
    await expect(mainNav.getByRole('link', { name: 'Administrasi Persuratan' })).toHaveAttribute(
      'href',
      '/akademik/administrasi-persuratan'
    );
    await expect(mainNav.getByRole('link', { name: 'Ujian Komprehensif' })).toHaveAttribute(
      'href',
      '/akademik/ujian-komprehensif'
    );
    await expect(mainNav.getByRole('link', { name: 'Munaqasyah' })).toHaveAttribute(
      'href',
      'https://www.myskripsi.iimsurakarta.ac.id/myskripsi/dashboard/'
    );

    await mainNav.getByRole('button', { name: 'Publikasi' }).click();
    const pplMenuLink = mainNav.getByRole('link', { name: 'Praktek Pengalaman Lapangan (PPL)' });
    await expect(pplMenuLink).toHaveAttribute('href', '/publikasi/ppl');
    await expect(pplMenuLink).toHaveCSS('white-space', 'nowrap');
    await expect(mainNav.getByRole('link', { name: 'Praktek Kerja Nyata (PKN)' })).toHaveAttribute('href', '/publikasi/pkn');
    await expect(mainNav.getByRole('link', { name: 'Jurnal' })).toHaveAttribute('href', '/publikasi/jurnal');
    await expect(mainNav.getByRole('button', { name: 'Penelitian dan Pengabdian' })).toBeVisible();

    await mainNav.getByRole('button', { name: 'RPL' }).click();
    await expect(mainNav.getByRole('link', { name: 'Pedoman RPL' })).toHaveAttribute(
      'href',
      'https://drive.google.com/drive/folders/1knidvsDcia_CmXB4wfi81Xrr9RPImn7l?usp=sharing'
    );
    await expect(mainNav.getByRole('button', { name: 'SK Pengelola' })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mainNav.getByRole('button', { name: 'SK Pengelola' })).toHaveCount(0);

    await expect(page.getByRole('heading', { level: 1 })).toContainText('Selamat Datang di Fakultas Tarbiyah');
    await expect(page.getByRole('button', { name: 'Profil', exact: true })).toBeVisible();
    await expect(page.getByRole('button', { name: 'Beasiswa', exact: true })).toBeVisible();

    await page.getByRole('button', { name: 'Profil', exact: true }).click();
    const profilDialog = page.getByRole('dialog', { name: 'Profil Fakultas Tarbiyah' });
    await expect(profilDialog).toBeVisible();
    await expect(profilDialog).toContainText('Ilmu Pendidikan Islam Rahmatan Lil’alamin pada tahun 2035');
    await profilDialog.getByRole('button', { name: 'Close modal' }).click();
    await expect(profilDialog).toHaveCount(0);

    await page.getByRole('button', { name: 'Beasiswa', exact: true }).click();
    const beasiswaDialog = page.getByRole('dialog', { name: 'Program Beasiswa' });
    await expect(beasiswaDialog).toBeVisible();
    await expect(beasiswaDialog.getByText('Peringkat 1 – 3')).toBeVisible();
    await expect(beasiswaDialog.getByText('SPP/UKT selama 2 semester')).toBeVisible();
    await beasiswaDialog.getByRole('button', { name: /Beasiswa Prestasi Non-akademik/ }).click();
    await expect(beasiswaDialog.getByText('Nasional/Provinsi (Kuota 5)')).toBeVisible();
    await beasiswaDialog.getByRole('button', { name: /Beasiswa Tahfidz/ }).click();
    await expect(beasiswaDialog.getByText('Bebas Biaya SPP/UKT 8 Semester (30 Juz)')).toBeVisible();
    await beasiswaDialog.getByRole('button', { name: /Beasiswa KIP \(Yatim & Dhuafa\)/ }).click();
    await expect(beasiswaDialog.getByText('Semua (Kuota Kebijakan Pemerintah)')).toBeVisible();
    await beasiswaDialog.getByRole('button', { name: /Beasiswa Aktivis/ }).click();
    await expect(beasiswaDialog.getByText('Mahasiswa Baru (Kuota 10)')).toBeVisible();
    await beasiswaDialog.getByRole('button', { name: /Beasiswa Alumni/ }).click();
    await expect(beasiswaDialog.getByText('Sekolah Pascasarjana')).toBeVisible();
    await beasiswaDialog.getByRole('button', { name: 'Close modal' }).click();
    await expect(beasiswaDialog).toHaveCount(0);

    await expect(page.getByText('Become Future Educators with Global Impact')).toBeVisible();
    await expect(page.locator('#courses-section').getByText('Akademik', { exact: true })).toBeVisible();
    await expect(page.getByText('Program Studi Unggulan')).toBeVisible();
    await expect(page.getByText('Tarbiyah dalam Angka')).toBeVisible();
    await expect(page.getByText('Lembaga Akreditasi Mandiri Kependidikan')).toBeVisible();
    await expect(page.getByText('Dosen', { exact: true })).toBeVisible();
    await expect(page.getByText('Learners', { exact: true })).toHaveCount(0);
    await expect(page.getByText('Mahasiswa Aktif', { exact: true })).toBeVisible();
    await expect(page.getByText('Total Alumni')).toBeVisible();
    await expect(page.getByText('Doktor (S3)')).toBeVisible();
    await expect(page.getByText('Graduation Rate')).toBeVisible();
    await expect(page.getByText('Academic System', { exact: true })).toBeVisible();
    await expect(page.getByText('academic system', { exact: true })).toHaveCount(0);
    await expect(page.getByText('47+')).toBeVisible();
    await expect(page.getByText('Alasan Kuliah')).toBeVisible();
    await expect(page.getByText('Kenapa Harus Kuliah di Fakultas Tarbiyah?')).toBeVisible();

    const servicesSection = page.locator('#layanan-section');
    await expect(servicesSection.getByText('Layanan Kami')).toBeVisible();
    await expect(servicesSection.getByRole('link', { name: /SIAKAD/ })).toHaveAttribute(
      'href',
      'https://iimsurakarta.siakadcloud.com/gate/login'
    );
    await expect(servicesSection.getByRole('link', { name: /Jurnal Tarbiyah/ })).toHaveAttribute('href', '/publikasi/jurnal');

    const landingNewsCheck = await page.request.get('/api/v1/landing');
    expect(landingNewsCheck.ok()).toBeTruthy();
    const landingNewsPayload = await landingNewsCheck.json();
    const publishedNewsCount = Array.isArray(landingNewsPayload.testimonials)
      ? landingNewsPayload.testimonials.length
      : 0;

    const newsSection = page.locator('#testimonials');
    await expect(newsSection.getByRole('heading', { name: 'Berita Fakultas' })).toBeVisible();
    if (publishedNewsCount > 0) {
      await expect(newsSection.locator('article')).toHaveCount(Math.min(3, publishedNewsCount));
    } else {
      await expect(newsSection.locator('article')).toHaveCount(0);
      await expect(newsSection.getByText('Belum ada berita fakultas yang dipublikasikan.')).toBeVisible();
    }

    await expect(page.getByText('Berbagai macam pertanyaan yang sering ditanyakan antara lain')).toBeVisible();
    const firstFaqBtn = page.getByRole('button', { name: 'Nilai pada KHS tidak muncul, bagaimana solusinya?' });
    await firstFaqBtn.click();
    await expect(page.getByText('Pastikan anda sudah mengisi kuisioner evaluasi pembelajaran sebelum melihat KHS')).toBeVisible();

    const footerSection = page.locator('#footer-cta');
    await expect(
      footerSection.getByText(
        'Join more than 2K+ students who are developing the skills to become the educators and professionals of the future.'
      )
    ).toBeVisible();
    await expect(footerSection.getByText('2,000 students')).toHaveCount(0);
    await expect(footerSection.getByRole('link', { name: 'PMB Center' })).toHaveAttribute('href', 'https://wa.link/agu1p5');
    await expect(footerSection.getByRole('link', { name: 'Admin Fakultas' })).toHaveAttribute('href', 'https://wa.link/qrwv15');
    await expect(footerSection.getByRole('link', { name: /PAI \(Al'ulum/ })).toHaveAttribute(
      'href',
      'https://jurnal.iimsurakarta.ac.id/index.php/alulum'
    );
    await expect(footerSection.getByRole('link', { name: /PGMI \(Journal of Research/ })).toHaveAttribute(
      'href',
      'https://jurnal.iimsurakarta.ac.id/index.php/rimie'
    );
    await expect(footerSection.getByRole('link', { name: /PIAUD \(Education Journal/ })).toHaveAttribute(
      'href',
      'https://jurnal.iimsurakarta.ac.id/index.php/emerald'
    );
    await expect(footerSection.getByRole('link', { name: /Institut \(Mamba'ul 'Ulum\)/ })).toHaveAttribute(
      'href',
      'https://jurnal.iimsurakarta.ac.id/index.php/mu'
    );
    await expect(
      footerSection.locator('iframe[title="Peta Lokasi Kampus Fakultas Tarbiyah IIM Surakarta"]')
    ).toBeVisible();

    const courseArticles = page.locator('#courses-section article');
    await expect(courseArticles).toHaveCount(3);
    const courseImages = page.locator('#courses-section img');
    await expect(courseImages.first()).toBeHidden();
    const stackTrigger = page.getByTestId('courses-stack-trigger');
    await expect(stackTrigger).toBeVisible();
    await expect(page.getByTestId('courses-collapse-btn')).toHaveCount(0);
    await expect(page.locator('#courses-section a', { hasText: 'Info PMB' }).first()).toBeHidden();
    await stackTrigger.click();
    await expect(stackTrigger).toHaveCount(0);
    await expect(courseImages).toHaveCount(3);
    await expect(page.locator('#courses-section h3', { hasText: /^Pendidikan Agama Islam$/ })).toBeVisible();
    await expect(page.locator('#courses-section h3', { hasText: /^Pendidikan Guru Madrasah Ibtidaiyah$/ })).toBeVisible();
    await expect(page.locator('#courses-section h3', { hasText: /^Pendidikan Islam Anak Usia Dini$/ })).toBeVisible();
    await expect(page.locator('#courses-section h3', { hasText: 'Program Studi Pendidikan Agama Islam' })).toHaveCount(0);
    const pmbLinks = page.locator('#courses-section a', { hasText: 'Info PMB' });
    await expect(pmbLinks).toHaveCount(3);
    await expect(pmbLinks.first()).toBeVisible();
    await expect(page.locator('#courses-section').getByText('Terakreditasi LAMDIK')).toHaveCount(3);
    for (let idx = 0; idx < 3; idx += 1) {
      await expect(courseImages.nth(idx)).toBeVisible();
      await expect.poll(async () => courseImages.nth(idx).evaluate((img) => img.naturalWidth)).toBeGreaterThan(0);
      await expect
        .poll(async () => {
          const [cardBox, imgBox] = await Promise.all([
            courseArticles.nth(idx).boundingBox(),
            courseImages.nth(idx).boundingBox()
          ]);
          if (!cardBox || !imgBox) return false;
          return (
            imgBox.height >= 220 &&
            imgBox.x >= cardBox.x - 1 &&
            imgBox.x + imgBox.width <= cardBox.x + cardBox.width + 1
          );
        })
        .toBe(true);
    }
    await courseArticles.nth(0).hover();
    await expect(courseArticles.nth(0)).toHaveCSS('filter', /grayscale\(0\)|none/);
    await expect(courseArticles.nth(1)).toHaveCSS('filter', /grayscale\(1\)/);
    await expect(courseArticles.nth(2)).toHaveCSS('filter', /grayscale\(1\)/);
    await page.locator('#courses-section h2').click();
    await expect(stackTrigger).toBeVisible();
    await expect(courseImages.first()).toBeHidden();
    await expect(pmbLinks.first()).toBeHidden();

    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');
    await expect(page.getByTestId('theme-toggle')).toHaveText('');

    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await expect(page.locator('html')).toHaveClass(/dark/);
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
    await page.getByTestId('theme-toggle').click();
    await expect(page.locator('html')).toHaveAttribute('data-theme', 'light');

    await switchLanguage(page, 'en');
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await expect(mainNav.getByText('Faculty of Tarbiyah', { exact: true })).toBeVisible();
    await expect(mainNav.getByRole('link', { name: 'Home' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText('Welcome to the Faculty of Tarbiyah');
    await expect(page.getByText('Featured Study Programs')).toBeVisible();
    await expect(page.getByRole('heading', { name: 'Faculty News' })).toBeVisible();
    await expect(footerSection.getByText('Office Address')).toBeVisible();
    await page.reload();
    await expect(page.locator('html')).toHaveAttribute('lang', 'en');
    await switchLanguage(page, 'id');
    await expect(page.locator('html')).toHaveAttribute('lang', 'id');

    await page.getByTestId('search-toggle').click();
    const searchDialog = page.getByRole('dialog', { name: 'Pencarian Cepat Tarbiyah' });
    await expect(searchDialog).toBeVisible();
    const searchDialogBox = await searchDialog.boundingBox();
    expect(searchDialogBox.height).toBeGreaterThanOrEqual(500);
    const searchInputBox = await searchDialog.getByTestId('global-search-input').boundingBox();
    expect(searchInputBox.y).toBeGreaterThan(0);
    await expect(searchDialog.getByText('Program Studi Unggulan')).toHaveCount(0);
    await expect(searchDialog.getByText('Layanan Kampus')).toHaveCount(0);
    await expect(searchDialog.getByRole('button', { name: 'Program Studi' })).toHaveCount(0);
    await expect(searchDialog.getByRole('button', { name: 'Berita Fakultas' })).toHaveCount(0);
    await expect(searchDialog.getByRole('button', { name: 'FAQ' })).toHaveCount(0);
    await expect(searchDialog.getByTestId('search-catalog-submit')).toHaveCount(0);
    await searchDialog.getByTestId('global-search-input').fill('KHS');
    await expect(searchDialog.getByText('FAQ')).toBeVisible();
    await searchDialog.getByTestId('global-search-input').fill('zzznonexistentquery999');
    await expect(searchDialog.getByText('Tidak ada hasil yang cocok di portal.')).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(searchDialog).toHaveCount(0);

    await page.goto('/program-studi/pai');
    await expect(page.getByRole('heading', { level: 1, name: 'Pendidikan Agama Islam' })).toBeVisible();
    await expect(page.locator('main section img')).toHaveCount(0);
    await expect(page.getByText('Terakreditasi LAMDIK')).toBeVisible();
    await expect(page.locator('main aside').getByText('Terakreditasi BAIK SEKALI')).toBeVisible();
    await expect(page.locator('main a', { hasText: 'Info PMB' })).toHaveCount(0);
    await expect(page.locator('main a', { hasText: 'Sertifikat Akreditasi' })).toHaveCount(0);
    await page.getByTestId('prodi-accreditation-btn').click();
    const paiCertModal = page.getByRole('dialog', { name: 'Sertifikat Akreditasi' });
    await expect(paiCertModal).toBeVisible();
    await expect(paiCertModal.locator('iframe')).toHaveAttribute(
      'src',
      'https://drive.google.com/embeddedfolderview?id=1ZFCUeq0-_wgpt0aqk42FUYi_CYDwkVnW#list'
    );
    await expect(paiCertModal.getByRole('link', { name: 'Buka di Tab Baru' })).toHaveCount(0);
    await paiCertModal.getByRole('button', { name: 'Close modal' }).click();
    await expect(page.locator('main aside').getByText('Pusat Layanan Tarbiyah')).toHaveCount(0);
    await expect(page.locator('main aside').getByText('Email Resmi')).toHaveCount(0);
    await expect(page.locator('main aside').getByText(/tarbiyah platform/i)).toHaveCount(0);
    await expect(page.locator('main aside').getByRole('heading', { name: 'Staf Pengajar' })).toBeVisible();
    await page.locator('main aside').getByRole('button', { name: /Visi, Misi & Tujuan Prodi/ }).click();
    const visiMisiModal = page.getByRole('dialog', { name: 'Visi, Misi & Tujuan Prodi' });
    await expect(visiMisiModal).toBeVisible();
    await expect(visiMisiModal.getByText('Segera hadir', { exact: true })).toBeVisible();
    await visiMisiModal.getByRole('button', { name: 'Close modal' }).click();
    await page.getByTestId('prodi-leadership-btn').click();
    const pimpinanModal = page.getByRole('dialog', { name: 'Pimpinan Prodi' });
    await expect(pimpinanModal).toBeVisible();
    await expect(pimpinanModal.getByText('Segera hadir', { exact: true })).toBeVisible();
    await pimpinanModal.getByRole('button', { name: 'Close modal' }).click();
    await expect(page.getByTestId('prodi-lecturers-link')).toHaveAttribute('href', '/program-studi/pai/dosen');
    await page.getByTestId('prodi-lecturers-link').click();
    await expect(page).toHaveURL(/\/program-studi\/pai\/dosen$/);
    await expect(page.getByRole('heading', { level: 1, name: 'Dosen Prodi' })).toBeVisible();
    await expect(page.getByTestId('lecturers-filter-leadership')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Staf Pengajar' })).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Program Studi Lainnya' })).toHaveCount(0);
    await expect(page.getByText('Data dosen belum tersedia')).toBeVisible();
    await page.getByRole('link', { name: 'Kembali ke Detail Prodi' }).click();
    await expect(page).toHaveURL(/\/program-studi\/pai$/);
    await page.goto('/program-studi/pgmi');
    await expect(page.getByRole('heading', { level: 1, name: 'Pendidikan Guru Madrasah Ibtidaiyah' })).toBeVisible();
    await expect(page.getByText('Terakreditasi LAMDIK')).toBeVisible();
    await expect(page.locator('main aside').getByText('Terakreditasi BAIK SEKALI')).toBeVisible();
    await page.getByTestId('prodi-accreditation-btn').click();
    const pgmiCertModal = page.getByRole('dialog', { name: 'Sertifikat Akreditasi' });
    await expect(pgmiCertModal).toBeVisible();
    await expect(pgmiCertModal.locator('iframe')).toHaveAttribute(
      'src',
      'https://drive.google.com/embeddedfolderview?id=1R5GGMKOZiAbvHLmWEZK1UOIAdJB6mMnx#list'
    );
    await expect(pgmiCertModal.getByRole('link', { name: 'Buka di Tab Baru' })).toHaveCount(0);
    await pgmiCertModal.getByRole('button', { name: 'Close modal' }).click();
    await page.goto('/program-studi/piaud');
    await expect(page.getByRole('heading', { level: 1, name: 'Pendidikan Islam Anak Usia Dini' })).toBeVisible();
    await expect(page.getByText('Terakreditasi LAMDIK')).toBeVisible();
    await expect(page.locator('main aside').getByText('Terakreditasi BAIK', { exact: true })).toBeVisible();
    await page.getByTestId('prodi-accreditation-btn').click();
    const piaudCertModal = page.getByRole('dialog', { name: 'Sertifikat Akreditasi' });
    await expect(piaudCertModal).toBeVisible();
    await expect(piaudCertModal.locator('iframe')).toHaveAttribute(
      'src',
      'https://drive.google.com/embeddedfolderview?id=1NCyskHHOpq9thdt646_y3A0X7CYndSEp#list'
    );
    await expect(piaudCertModal.getByRole('link', { name: 'Buka di Tab Baru' })).toHaveCount(0);
    await piaudCertModal.getByRole('button', { name: 'Close modal' }).click();
    await page.getByTestId('prodi-vision-mission-btn').click();
    const piaudVisionModal = page.getByRole('dialog', { name: /Visi, Misi & Tujuan Prodi/ });
    await expect(piaudVisionModal).toBeVisible();
    await expect(piaudVisionModal.getByText(/holistik integratif dan berorientasi global.*2035/)).toBeVisible();
    await expect(piaudVisionModal.getByText(/Menghasilkan edupreneur dan pengembang bahan ajar/)).toBeVisible();
    await piaudVisionModal.getByRole('button', { name: 'Close modal' }).click();
    await page.goto('/program-studi/unknown-slug');
    await expect(page.getByRole('heading', { name: 'Halaman tidak ditemukan' })).toBeVisible();

    await page.goto('/akademik/administrasi-persuratan');
    await expect(page.getByRole('heading', { level: 1, name: 'Administrasi Persuratan' })).toBeVisible();
    await expect(page.getByText('PASTIKAN DATA YANG ANDA ISI SUDAH BENAR, CEK KEMBALI DATA YANG ANDA ISI SEBELUM TERBUBUHI STEMPEL DAN TANDA TANGAN')).toBeVisible();
    await expect(page.locator('main a', { hasText: 'Unduh Surat Permohonan' })).toHaveAttribute(
      'href',
      'https://drive.google.com/drive/folders/1D7KqdUPHy4nH5W1gxo2PWJyFImmKLwLI?usp=sharing'
    );
    await expect(page.locator('main a', { hasText: 'Ambil Nomor Surat' })).toHaveAttribute(
      'href',
      'https://drive.google.com/open?authuser=0&id=1MayDKlAWQH0-i58i-1CenBr2Zg00ofyFB3DiBLL_95s'
    );
    await expect(page.locator('main aside')).toHaveCount(0);
    await expect(page.getByText('Surat Izin Observasi & Penelitian')).toBeVisible();
    await expect(page.getByText('Surat Keterangan Aktif Kuliah')).toHaveCount(0);
    await expect(page.getByText('Pastikan Nomor Surat sesuai dengan yang terbaru')).toBeVisible();
    await expect(page.getByText('Staf Pengajaran memverifikasi kelengkapan data dan format keaslian Surat Permohonan.')).toBeVisible();
    await expect(
      page.getByText(
        'Dokumen surat resmi diterbitkan dalam bentuk cetak berstempel dan sudah di Tanda Tangani oleh Dosen Mata Kuliah & Wakil Dekan I.'
      )
    ).toBeVisible();
    await page.goto('/akademik/ujian-komprehensif');
    const infoAutoDialog = page.getByRole('dialog', { name: 'Informasi Ujian Komprehensif' });
    await expect(infoAutoDialog).toBeVisible();
    await expect(infoAutoDialog.getByRole('link', { name: 'Buka di Tab Baru' })).toHaveCount(0);
    await expect(infoAutoDialog.locator('> div').first()).toHaveClass(/max-w-5xl/);
    await expect(infoAutoDialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://drive.google.com/file/d/1OupeEudGEKYwPlw2aMSzFsID_i6MfeQJ/preview'
    );
    await page.keyboard.press('Escape');
    await expect(infoAutoDialog).toHaveCount(0);

    await expect(page.getByRole('heading', { level: 1, name: 'Ujian Komprehensif' })).toBeVisible();
    await expect(page.locator('main a', { hasText: 'Registrasi' }).first()).toHaveAttribute(
      'href',
      'https://forms.gle/ZZWzX2kp2QbEdC9C8'
    );
    await page.getByRole('button', { name: 'Administrasi', exact: true }).click();
    const adminSheetDialog = page.getByRole('dialog', { name: 'Administrasi' });
    await expect(adminSheetDialog).toBeVisible();
    await expect(adminSheetDialog.getByRole('link', { name: 'Buka di Tab Baru' })).toHaveCount(0);
    await expect(adminSheetDialog.locator('> div').first()).toHaveClass(/max-w-7xl/);
    await expect(adminSheetDialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://docs.google.com/spreadsheets/d/e/2PACX-1vRPYJahHtAr141UqzZbKnTqMWrUAkD_U1pBFOImm6ii6kYjxNSa1GdT6FRDM3jIJvyvbDjhwSEkwWNk/pubhtml?gid=1154988954&single=true'
    );
    await page.keyboard.press('Escape');
    await expect(adminSheetDialog).toHaveCount(0);

    await expect(page.locator('main aside').getByText('Pusat Layanan Tarbiyah')).toHaveCount(0);
    await expect(page.locator('main aside').getByText('Kembali ke Beranda')).toHaveCount(0);
    await expect(page.locator('main a', { hasText: 'Kembali ke Beranda' })).toHaveAttribute('href', '/');
    await expect(page.getByRole('heading', { name: 'Dokumen Terkait Ujian Lisan' })).toBeVisible();
    await expect(page.locator('main aside').getByText('Jurnal Fakultas Tarbiyah')).toHaveCount(0);
    await expect(page.getByRole('link', { name: 'Surat Keterangan Lulus' })).toHaveAttribute('href', '/SKL-Komprehensif');
    await expect(page.getByText('Portal SKL Komprehensif (Cetak Mandiri)')).toHaveCount(0);

    await expect(page.getByRole('heading', { name: 'Lembar Penilaian Ujian Lisan' })).toBeVisible();
    await expect(page.getByRole('link', { name: 'Form Mahasiswa PAI' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1Unz0osSSdOqsAQ_A2g-9HCboVORaOGYF'
    );
    await expect(page.getByRole('link', { name: 'Form Mahasiswa PGMI' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1O-qKbgZBfCrhY2AdippnxV0zg9vuz9gA'
    );
    await expect(page.getByRole('link', { name: 'Form Mahasiswa PIAUD' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1wHLIhHPY-9Bg3JXTv_eJNtL0vQQ3jPH_'
    );

    await page.getByRole('button', { name: /Panduan Akses laman MySkripsi/ }).click();
    const mySkripsiDialog = page.getByRole('dialog', { name: 'Panduan Akses laman MySkripsi' });
    await expect(mySkripsiDialog).toBeVisible();
    await expect(mySkripsiDialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://drive.google.com/file/d/1wwc73lS43GiK-CFxXNS9PFANYLyOlK3A/preview'
    );
    await page.keyboard.press('Escape');
    await expect(mySkripsiDialog).toHaveCount(0);

    await page.getByRole('button', { name: /Matriks\/Panduan\/Kisi-Kisi Ujian Komprehensif/ }).click();
    const matriksDialog = page.getByRole('dialog', { name: 'Matriks/Panduan/Kisi-Kisi Ujian Komprehensif' });
    await expect(matriksDialog).toBeVisible();
    await expect(matriksDialog.locator('iframe')).toHaveAttribute(
      'src',
      'https://drive.google.com/file/d/1YnuiT6SpPbanfejjqEwZITB6bwY0evCu/preview'
    );
    await page.keyboard.press('Escape');
    await expect(matriksDialog).toHaveCount(0);

    await switchLanguage(page, 'en');
    await expect(page.getByRole('heading', { level: 1, name: 'Comprehensive Examination' })).toBeVisible();
    await expect(page.locator('main a', { hasText: 'Back to Home' })).toHaveAttribute('href', '/');
    await switchLanguage(page, 'id');
    await page.goto('/publikasi/ppl');
    await expect(page.getByRole('heading', { level: 1, name: 'Praktek Pengalaman Lapangan (PPL)' })).toBeVisible();
    await expect(page.locator('main a', { hasText: 'Kembali ke Beranda' })).toHaveAttribute('href', '/');
    await expect(page.getByText('Pendaftaran (Akses Awal)')).toBeVisible();
    await expect(page.getByRole('button', { name: 'Closed' })).toBeVisible();
    await expect(page.getByText('Pusat Layanan Tarbiyah')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Administrasi' })).toBeVisible();
    await expect(page.getByRole('button', { name: /Surat Ijin Kerja/ })).toBeVisible();
    await expect(page.getByRole('button', { name: /Surat Ijin PPL/ })).toBeVisible();
    await page.getByRole('button', { name: /Surat Ijin Kerja/ }).click();
    const kerjaDialog = page.getByRole('dialog', { name: 'Formulir Pengajuan Surat Ijin Kerja (PPL)' });
    await expect(kerjaDialog).toBeVisible();
    await expect(kerjaDialog.locator('iframe')).toHaveCount(0);
    await expect(kerjaDialog.getByLabel(/Kepada \(Yth\.\)/)).toBeVisible();
    await expect(kerjaDialog.getByLabel(/Nama Lengkap Mahasiswa/)).toBeVisible();
    await expect(kerjaDialog.getByLabel(/NIM/)).toBeVisible();
    await expect(kerjaDialog.getByLabel(/Program Studi/)).toBeVisible();
    await expect(kerjaDialog.getByLabel(/Semester/)).toBeVisible();
    await expect(kerjaDialog.getByLabel(/Instansi \/ Tempat PPL/)).toBeVisible();
    await expect(kerjaDialog.getByLabel(/Alamat Lengkap Instansi PPL/)).toBeVisible();
    await kerjaDialog.getByRole('button', { name: 'Buat & Unduh Surat' }).click();
    await expect(kerjaDialog.getByText(/Kepada \(Yth\.\) wajib diisi\./)).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(kerjaDialog).toHaveCount(0);

    await page.getByRole('button', { name: /Surat Ijin PPL/ }).click();
    const pplPermitDialog = page.getByRole('dialog', { name: 'Surat Ijin PPL' });
    await expect(pplPermitDialog).toBeVisible();
    await expect(pplPermitDialog.getByText('Coming Soon', { exact: true })).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(pplPermitDialog).toHaveCount(0);
    await expect(page.locator('main aside').getByText('Jurnal Fakultas Tarbiyah')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Unduh Dokumen Pelengkap Laporan (Form) PPL' })).toBeVisible();
    await expect(page.locator('main a', { hasText: 'Form Observasi Sekolah' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1xeq4m-ocSmBaqsYDXPQG0X00BtHUJvSa'
    );
    await expect(page.locator('main a', { hasText: 'Form Jurnal Harian Mahasiswa' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1oxm5Et4KTyXe6wUkskF-MRS2meVDWfRa'
    );
    await expect(page.locator('main a', { hasText: 'Form Observasi Kelas Guru Mengajar' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1FThthx6Unb6mH1_gHyhY9mhIGR_juuit'
    );
    await expect(page.locator('main a', { hasText: 'Form Penilaian Latihan Mengajar N3' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1n0Ju1xzW_Qr6HUEtIrcCGjwchVYJM9cu'
    );
    await expect(page.locator('main a', { hasText: 'Form Penilaian Ujian Praktek Mengajar N4' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1dY6O_gtnFmDsFdXWzjkWgatTuDtyJBiV'
    );
    await expect(page.locator('main a', { hasText: 'Form Laporan PPL' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1g-z4PkwEtoNm_yJ3OUoxQmv7RZSBMsrW'
    );
    await expect(page.locator('main a', { hasText: 'Form Bimbingan DPL' })).toHaveAttribute(
      'href',
      'https://drive.google.com/uc?export=download&id=1jDeI8ABs3nj1At35BpUQqjrARkjX08HG'
    );
    await page.goto('/publikasi/pkn');
    await expect(page.getByRole('heading', { level: 1, name: 'Praktek Kerja Nyata (PKN)' })).toBeVisible();
    await switchLanguage(page, 'en');
    await expect(page.getByRole('heading', { level: 1, name: 'Community Fieldwork (PKN)' })).toBeVisible();
    await switchLanguage(page, 'id');
    await page.goto('/publikasi/jurnal');
    await expect(page.getByRole('heading', { level: 1, name: 'Jurnal Fakultas Tarbiyah' })).toBeVisible();
    await expect(page.locator('main aside')).toHaveCount(0);
    await expect(page.getByRole('heading', { name: 'Jurnal Terbitan & Fokus Kajian' })).toBeVisible();
    const journalCards = page.locator('main section', { hasText: 'Jurnal Terbitan & Fokus Kajian' });
    await expect(journalCards.locator('a', { hasText: 'Al’ulum Jurnal Pendidikan Islam' })).toHaveAttribute(
      'href',
      'https://jurnal.iimsurakarta.ac.id/index.php/alulum'
    );
    await expect(journalCards.getByText('Jurnal Pendidikan Agama Islam (PAI)')).toBeVisible();
    await expect(
      journalCards.locator('a', { hasText: 'Journal of Research and Innovation in Madrasah Ibtidaiyah Education' })
    ).toHaveAttribute('href', 'https://jurnal.iimsurakarta.ac.id/index.php/rimie');
    await expect(journalCards.getByText('Jurnal Pendidikan Guru MI (PGMI)')).toBeVisible();
    await expect(
      journalCards.locator('a', { hasText: "Education Journal of Mamba'ul 'Ulum for Early Childhood Development" })
    ).toHaveAttribute('href', 'https://jurnal.iimsurakarta.ac.id/index.php/emerald');
    await expect(journalCards.getByText('Jurnal Pendidikan Islam Anak Usia Dini (PIAUD)')).toBeVisible();
    await expect(journalCards.locator('a', { hasText: 'Jurnal Institut' })).toHaveAttribute(
      'href',
      'https://jurnal.iimsurakarta.ac.id/index.php/mu'
    );
    await expect(journalCards.locator('a', { hasText: 'Jurnal Institut' })).toContainText("Mamba'ul 'Ulum");

    await page.goto('/courses');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/checkout');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/dashboard');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/mentor');
    await expect(page).toHaveURL(/\/$/);

    await page.setViewportSize({ width: 390, height: 844 });
    const bottomNav = page.getByTestId('mobile-bottom-nav');
    await expect(bottomNav).toBeVisible();
    await expect(bottomNav.getByTestId('bottom-nav-home')).toBeVisible();
    const prodiBtn = bottomNav.getByTestId('bottom-nav-prodi');
    const searchFab = bottomNav.getByTestId('mobile-bottom-search');
    const academicBtn = bottomNav.getByTestId('bottom-nav-akademik');
    const moreBtn = bottomNav.getByTestId('bottom-nav-more');
    await expect(prodiBtn).toBeVisible();
    await expect(searchFab).toBeVisible();
    await expect(academicBtn).toBeVisible();
    await expect(moreBtn).toBeVisible();

    const [prodiBox, searchBox, academicBox] = await Promise.all([
      prodiBtn.boundingBox(),
      searchFab.boundingBox(),
      academicBtn.boundingBox()
    ]);
    expect(prodiBox.x).toBeLessThan(searchBox.x);
    expect(searchBox.x).toBeLessThan(academicBox.x);

    await prodiBtn.click();
    const mobileSheet = page.getByTestId('mobile-bottom-sheet');
    await expect(mobileSheet).toBeVisible();
    await expect(mobileSheet.getByRole('link', { name: 'Pendidikan Agama Islam' })).toHaveAttribute('href', '/program-studi/pai');

    await academicBtn.click();
    await expect(mobileSheet.getByRole('link', { name: 'Ujian Komprehensif' })).toHaveAttribute('href', '/akademik/ujian-komprehensif');

    await moreBtn.click();
    await expect(mobileSheet.getByRole('heading', { name: 'Menu', exact: true })).toBeVisible();
    await expect(mobileSheet.getByText('Beranda')).toHaveCount(0);
    await expect(mobileSheet.getByRole('link', { name: 'Jurnal' })).toHaveCount(0);
    await mobileSheet.getByRole('button', { name: 'Publikasi' }).click();
    await expect(mobileSheet.getByRole('link', { name: 'Jurnal' })).toHaveAttribute('href', '/publikasi/jurnal');
    await mobileSheet.getByRole('button', { name: 'RPL' }).click();
    await expect(mobileSheet.getByRole('link', { name: 'Pedoman RPL' })).toHaveAttribute(
      'href',
      'https://drive.google.com/drive/folders/1knidvsDcia_CmXB4wfi81Xrr9RPImn7l?usp=sharing'
    );
    await page.keyboard.press('Escape');
    await expect(mobileSheet).toHaveCount(0);

    await searchFab.click();
    const mobileSearchDialog = page.getByRole('dialog', { name: 'Pencarian Cepat Tarbiyah' });
    await expect(mobileSearchDialog).toBeVisible();
    await page.keyboard.press('Escape');
    await expect(mobileSearchDialog).toHaveCount(0);

    const [mobileImgBox, mobileTitleBox] = await Promise.all([
      courseImages.first().boundingBox(),
      page.locator('#courses-section article h3').first().boundingBox()
    ]);
    expect(mobileImgBox.x + mobileImgBox.width).toBeLessThanOrEqual(mobileTitleBox.x + 8);

    await page.setViewportSize({ width: 1280, height: 720 });
    await expect(bottomNav).toBeHidden();

    await page.evaluate(() => window.scrollTo({ top: 900, behavior: 'instant' }));
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(200);
    await mainNav.getByTestId('navbar-logo').click();
    await page.waitForTimeout(300);
    expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(700);

    await mainNav.getByRole('link', { name: 'Beranda' }).click();
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBe(0);

    await page.goto('/program-studi/pai');
    await expect(page).toHaveURL(/\/program-studi\/pai$/);
    await mainNav.getByTestId('navbar-logo').click();
    await page.waitForTimeout(200);
    await expect(page).toHaveURL(/\/program-studi\/pai$/);

    await mainNav.getByRole('link', { name: 'Beranda' }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.waitForTimeout(1100);
    await mainNav.getByTestId('navbar-logo').click();
    await mainNav.getByTestId('navbar-logo').click();
    await mainNav.getByTestId('navbar-logo').click();
    await page.waitForTimeout(200);
    await expect(page).toHaveURL(/\/$/);

    expect(pageErrors).toEqual([]);
  });

  test('J2: Pop-up login without background, stealth /admin guard, forgot-password, and RBAC guard', async ({
    page,
    createIsolatedAdmin,
    createIsolatedStudent
  }) => {
    const nonAdmin = await createIsolatedStudent('E2E Portal NonAdmin');
    const isolatedAdmin = await createIsolatedAdmin('E2E Portal Admin');

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/login');
    await expect(page).toHaveURL(/\/login$/);
    await expect(page.getByRole('navigation', { name: 'Main Navigation' })).toHaveCount(0);
    await expect(page.locator('[style*="background-image"]')).toHaveCount(0);
    const loginDialog = page.getByRole('dialog', { name: 'Masuk Portal Tarbiyah' });
    await expect(loginDialog).toBeVisible();
    await expect(loginDialog.getByRole('heading', { name: 'Masuk Portal Tarbiyah' })).toHaveCSS('text-align', 'center');
    await expect(loginDialog.getByText('Masuk ke panel manajemen Fakultas Tarbiyah')).toHaveCSS('text-align', 'center');
    await expect(loginDialog.getByPlaceholder('Masukkan Email atau ID Anda')).toBeVisible();
    await expect(loginDialog.getByPlaceholder('Masukkan Kata Sandi Anda')).toBeVisible();

    await page.keyboard.press('Escape');
    await expect(page).toHaveURL(/\/$/);
    await page.goto('/login');

    await page.getByLabel('Email / ID').fill('tarbiyah@iim.ac.id');
    await page.getByLabel('Kata Sandi').fill('WrongPass!');
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page.getByRole('alert')).toContainText('Email atau password salah');

    await page.getByRole('link', { name: 'Lupa kata sandi?' }).click();
    await expect(page).toHaveURL(/\/forgot-password/);
    await expect(page.locator('[style*="background-image"]')).toHaveCount(0);
    await expect(page.getByRole('dialog')).toBeVisible();
    await page.getByLabel('Email Pemulihan Admin').fill('bukanemailadmin@gmail.com');
    await page.getByRole('button', { name: 'Kirim Token Pemulihan' }).click();
    await expect(page.getByRole('alert')).toContainText('Email pemulihan salah');

    await page.getByLabel('Email Pemulihan Admin').fill('iimtarbiyah20232@gmail.com');
    await page.getByRole('button', { name: 'Kirim Token Pemulihan' }).click();
    await expect(page.getByRole('heading', { name: 'Atur Kata Sandi Baru' })).toBeVisible();

    await page.getByRole('link', { name: 'Kembali ke Halaman Masuk' }).click();
    await expect(page).toHaveURL(/\/login/);

    await page.getByLabel('Email / ID').fill(isolatedAdmin.email);
    await page.getByLabel('Kata Sandi').fill(isolatedAdmin.password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/\/admin/);

    await expect(page.getByTestId('admin-sync-badge').first()).toContainText('Tersinkron ke Portal');
    await expect(page.locator('aside').first().getByText('Admin Panel', { exact: false })).toHaveCount(0);

    await page.goto('/');
    await page.getByTestId('navbar-profile-trigger').click();
    await expect(page.getByTestId('navbar-profile-dashboard')).toHaveText('Dashboard');
    await expect(page.getByTestId('navbar-profile-logout')).toHaveText('Log Out');
    await page.getByTestId('navbar-profile-dashboard').click();
    await expect(page).toHaveURL(/\/admin/);

    await page.getByTestId('admin-profile-trigger').click();
    await expect(page.getByRole('dialog', { name: 'Pengaturan Akun (ID/Email & Passcode)' })).toHaveCount(0);
    await expect(page.getByTestId('admin-profile-settings')).toHaveText('Pengaturan');
    await expect(page.getByTestId('admin-profile-logout')).toHaveText('Log Out');
    await page.getByTestId('admin-profile-logout').click();
    await expect(page).toHaveURL('/');

    await page.goto('/login');
    await page.getByLabel('Email / ID').fill(nonAdmin.email);
    await page.getByLabel('Kata Sandi').fill(nonAdmin.password);
    await page.getByRole('button', { name: 'Masuk', exact: true }).click();
    await expect(page).toHaveURL(/\/$/);

    await page.goto('/admin');
    await expect(page).toHaveURL(/\/$/);
  });

  test('J3: Admin Control Center CMS updates Hero Title, switches i18n, and syncs to Home', async ({ page, loginViaApi }) => {
    const admin = await loginViaApi();
    await page.goto('/admin');

    const adminTree = page.getByTestId('admin-sidebar-tree');
    await expect(adminTree.getByRole('button', { name: 'Pengguna & Peran' })).toBeVisible();
    await expect(adminTree.getByRole('button', { name: 'CMS Halaman Utama' })).toHaveCount(0);
    await expect(adminTree.getByRole('button', { name: 'Katalog & Persetujuan' })).toHaveCount(0);
    await expect(page.getByText('Email Kontak')).toHaveCount(0);

    await page.getByTestId('admin-tree-group-home').click();
    await expect(adminTree.getByRole('button', { name: 'CMS Halaman Utama' })).toBeVisible();
    await expect(adminTree.getByRole('button', { name: 'Pengguna & Peran' })).toHaveCount(0);

    const landingRes = await page.request.get('/api/v1/landing');
    expect(landingRes.ok()).toBeTruthy();
    const landingPayload = await landingRes.json();
    expect(landingPayload.settings.contact_email).toBeUndefined();

    await expect(page.getByTestId('theme-toggle')).toHaveText('');
    await switchLanguage(page, 'en');
    await expect(page.getByRole('heading', { name: 'Faculty of Tarbiyah Portal Management' })).toBeVisible();
    await page.getByTestId('admin-tree-group-site').click();
    await expect(adminTree.getByRole('button', { name: 'Users & Roles' })).toBeVisible();
    await expect(adminTree.getByRole('button', { name: 'Home Page CMS' })).toHaveCount(0);
    await switchLanguage(page, 'id');

    await page.getByTestId('admin-tree-group-home').click();
    await adminTree.getByRole('button', { name: 'Statistik', exact: true }).click();
    await expect(page.getByTestId('stats-filtered-heading')).toHaveText('Strip Hero');
    await expect(page.locator('article .rounded-full', { hasText: /^journey$/i })).toHaveCount(0);
    await page.getByTestId('stat-group-select').selectOption('journey');
    await expect(page.getByTestId('stats-filtered-heading')).toHaveText('Tarbiyah dalam Angka');
    await expect(page.locator('article .rounded-full', { hasText: /^hero$/i })).toHaveCount(0);

    await page.getByTestId('admin-tree-group-site').click();
    await expect(adminTree.getByRole('button', { name: 'Statistik', exact: true })).toHaveCount(0);
    await adminTree.getByRole('button', { name: 'Pengguna & Peran', exact: true }).click();
    await page.getByTestId('open-account-modal-btn').click();
    const accountDialog = page.getByRole('dialog', { name: 'Pengaturan Akun (ID/Email & Passcode)' });
    await expect(accountDialog).toBeVisible();
    await expect(accountDialog.getByLabel('ID / Email Login')).toHaveValue(admin.email);
    await page.keyboard.press('Escape');
    await expect(accountDialog).toHaveCount(0);

    await page.getByTestId('admin-tree-group-home').click();
    await adminTree.getByRole('button', { name: 'CMS Halaman Utama', exact: true }).click();
    const titleInput = page.getByLabel('Judul Hero');
    await expect(titleInput).toHaveValue(/.+/);
    const originalTitle = await titleInput.inputValue();
    const updatedTitle = 'E2E Synced Hero Title 2026';

    await titleInput.fill(updatedTitle);
    await page.getByRole('button', { name: 'Simpan & Sinkronkan Landing' }).click();
    await expect(page.getByText('Pengaturan situs disimpan & halaman utama diperbarui!')).toBeVisible();

    await page.goto('/');
    await expect(page.getByRole('heading', { level: 1 })).toContainText(updatedTitle);

    await page.goto('/admin');
    await page.getByTestId('admin-tree-group-home').click();
    await adminTree.getByRole('button', { name: 'CMS Halaman Utama', exact: true }).click();
    const restoreInput = page.getByLabel('Judul Hero');
    await expect(restoreInput).toHaveValue(/.+/);
    await restoreInput.fill(originalTitle);
    await page.getByRole('button', { name: 'Simpan & Sinkronkan Landing' }).click();
    await expect(page.getByText('Pengaturan situs disimpan & halaman utama diperbarui!')).toBeVisible();
  });

  test('J4: Admin Partners CRUD succeeds without logoUrl and CSP allows dist/theme-init without console errors', async ({
    page,
    loginViaApi,
    request
  }) => {
    const admin = await loginViaApi('tarbiyah@iim.ac.id');
    const headers = { Authorization: `Bearer ${admin.accessToken}` };
    const partnerName = `Layanan Uji ${Date.now()} | Verifikasi Partner`;
    let createdPartnerId = null;

    try {
      await page.goto('/admin');
      await page.getByTestId('admin-tree-group-home').click();
      await page.getByTestId('admin-nav-partners').click();
      await page.getByPlaceholder('Nama Layanan / Mitra').fill(partnerName);
      await page.getByPlaceholder('https://...', { exact: true }).fill('https://ft.iim.ac.id/layanan-uji');
      await page.getByRole('button', { name: 'Simpan', exact: true }).click();

      await expect(page.getByText('Layanan/Mitra disimpan & disinkronkan.')).toBeVisible();
      await expect(page.getByText(partnerName)).toBeVisible();

      const partnersRes = await request.get('http://localhost:3001/api/v1/admin/partners', { headers });
      expect(partnersRes.ok()).toBeTruthy();
      const created = (await partnersRes.json()).items.find((p) => p.name === partnerName);
      expect(created).toBeTruthy();
      createdPartnerId = created.id;

      const cspViolations = [];
      page.on('console', (msg) => {
        if (msg.type() === 'error' && msg.text().toLowerCase().includes('content security policy')) {
          cspViolations.push(msg.text());
        }
      });
      await page.goto('http://localhost:3001/');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      const mapFrame = page.locator('footer iframe').first();
      await mapFrame.scrollIntoViewIfNeeded();
      await expect(mapFrame).toBeVisible();
      await page.waitForTimeout(300);

      await page.getByTestId('search-toggle').click();
      await page.keyboard.type('Pendidikan Agama Islam');
      await expect(page.getByTestId('global-search-input')).toHaveValue('Pendidikan Agama Islam');
      await page
        .getByRole('dialog')
        .getByRole('button', { name: /Pendidikan Agama Islam/ })
        .first()
        .click();
      await expect(page).toHaveURL(/\/program-studi\/pai/);

      await page.getByTestId('theme-toggle').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', 'night');
      await page.goto('http://localhost:3001/privacy');
      await expect(page.getByRole('heading', { level: 1 })).toBeVisible();

      expect(cspViolations).toHaveLength(0);
    } finally {
      if (createdPartnerId) {
        await request.delete(`http://localhost:3001/api/v1/admin/partners/${createdPartnerId}`, { headers });
      }
    }
  });
});
