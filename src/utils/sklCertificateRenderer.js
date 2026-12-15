function loadImageElement(dataUri) {
  return new Promise((resolve) => {
    if (!dataUri) {
      resolve(null);
      return;
    }
    const img = new Image();
    img.onload = () => resolve(img);
    img.onerror = () => resolve(null);
    img.src = dataUri;
  });
}

function drawWrappedText(ctx, text, x, y, maxWidth, lineHeight) {
  const words = String(text || '').split(' ');
  let line = '';
  let currentY = y;

  for (let i = 0; i < words.length; i += 1) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
    currentY += lineHeight;
  }
  return currentY;
}

function drawFallbackKop(ctx) {
  ctx.fillStyle = '#0f3d2e';
  ctx.textAlign = 'center';
  ctx.font = 'bold 42px "Times New Roman", Georgia, serif';
  ctx.fillText('YAYASAN PERGURUAN TINGGI ISLAM SURAKARTA', 1240, 195);
  ctx.font = 'bold 54px "Times New Roman", Georgia, serif';
  ctx.fillText("INSTITUT ISLAM MAMBA'UL ULUM SURAKARTA", 1240, 260);
  ctx.font = 'bold 48px "Times New Roman", Georgia, serif';
  ctx.fillText('FAKULTAS TARBIYAH', 1240, 320);

  ctx.fillStyle = '#222222';
  ctx.font = '32px "Times New Roman", Georgia, serif';
  ctx.fillText('Jl. Sadewa No. 14, Serengan, Surakarta 57155, Jawa Tengah · Telp. (0271) 633253', 1240, 372);
  ctx.fillText('Website: https://iim.ac.id · Email: ft@iim.ac.id', 1240, 414);

  ctx.strokeStyle = '#111111';
  ctx.lineWidth = 8;
  ctx.beginPath();
  ctx.moveTo(220, 448);
  ctx.lineTo(2260, 448);
  ctx.stroke();

  ctx.lineWidth = 3;
  ctx.beginPath();
  ctx.moveTo(220, 462);
  ctx.lineTo(2260, 462);
  ctx.stroke();
}

function drawContainedImage(ctx, img, boxX, boxY, boxW, boxH, alignCenter) {
  const ratio = Math.min(boxW / img.width, boxH / img.height);
  const w = img.width * ratio;
  const h = img.height * ratio;
  const drawX = alignCenter ? boxX + (boxW - w) / 2 : boxX;
  const drawY = boxY + (boxH - h) / 2;
  ctx.drawImage(img, drawX, drawY, w, h);
}

function getTransparentBgAlpha(img) {
  try {
    const probe = document.createElement('canvas');
    probe.width = 48;
    probe.height = 48;
    const pctx = probe.getContext('2d');
    pctx.drawImage(img, 0, 0, 48, 48);
    const data = pctx.getImageData(0, 0, 48, 48).data;
    let sumAlpha = 0;
    let nonZero = 0;
    for (let i = 3; i < data.length; i += 4) {
      if (data[i] > 10) {
        sumAlpha += data[i];
        nonZero += 1;
      }
    }
    if (nonZero === 0) return 1;
    const avgAlpha = sumAlpha / nonZero;
    return avgAlpha < 145 ? 1 : 0.14;
  } catch {
    return 0.14;
  }
}

function drawBackgroundWatermark(ctx, bgImg, canvasW, canvasH) {
  const alpha = getTransparentBgAlpha(bgImg);
  const aspect = bgImg.width / Math.max(1, bgImg.height);
  ctx.save();
  ctx.globalAlpha = alpha;
  if (aspect >= 0.58 && aspect <= 0.86) {
    drawContainedImage(ctx, bgImg, 0, 0, canvasW, canvasH, true);
  } else {
    drawContainedImage(ctx, bgImg, 490, 950, 1500, 1500, true);
  }
  ctx.restore();
}

export async function renderSklCertificateToCanvas(canvas, payload) {
  if (!canvas) throw new Error('Canvas sertifikat belum siap.');
  const ctx = canvas.getContext('2d');
  const cert = payload?.certificate || {};
  const assets = payload?.assets || {};

  ctx.fillStyle = '#ffffff';
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const [kopImg, bgImg, stampImg, sigImg] = await Promise.all([
    loadImageElement(assets.kopDataUri),
    loadImageElement(assets.bgDataUri),
    loadImageElement(assets.stampDataUri),
    loadImageElement(assets.signatureDataUri)
  ]);

  if (bgImg) {
    drawBackgroundWatermark(ctx, bgImg, canvas.width, canvas.height);
  }

  if (kopImg) {
    drawContainedImage(ctx, kopImg, 160, 90, 2160, 400, true);
  } else {
    drawFallbackKop(ctx);
  }

  ctx.fillStyle = '#111111';
  ctx.textAlign = 'center';
  ctx.font = 'bold 58px "Times New Roman", Georgia, serif';
  ctx.fillText('SURAT KETERANGAN LULUS', 1240, 620);
  ctx.fillText('UJIAN KOMPREHENSIF', 1240, 690);

  ctx.textAlign = 'left';
  ctx.font = '48px "Times New Roman", Georgia, serif';
  ctx.fillText('Dengan ini menerangkan bahwa mahasiswa berikut:', 300, 845);

  ctx.font = 'bold 48px "Times New Roman", Georgia, serif';
  let yCursor = 965;
  const rows = [
    { label: 'Nama', val: cert.nama || '' },
    { label: 'NIM', val: cert.nim || '' },
    { label: 'Program Studi', val: cert.programStudi || '' }
  ];
  for (const row of rows) {
    ctx.fillText(row.label, 300, yCursor);
    ctx.fillText(':', 730, yCursor);
    yCursor = drawWrappedText(ctx, row.val, 780, yCursor, 1400, 68);
    yCursor += 18;
  }

  ctx.font = '48px "Times New Roman", Georgia, serif';
  yCursor += 44;
  const statement = `Telah melaksanakan ujian komprehensif pada hari ${cert.tanggalUjian || '-'} dan dinyatakan,`;
  yCursor = drawWrappedText(ctx, statement, 300, yCursor, 1880, 74);

  yCursor += 84;
  ctx.textAlign = 'center';
  ctx.font = 'bold 64px "Times New Roman", Georgia, serif';
  ctx.fillStyle = '#EE0000';
  ctx.fillText(cert.keterangan || '', 1240, yCursor);

  ctx.fillStyle = '#111111';
  ctx.textAlign = 'left';
  ctx.font = '48px "Times New Roman", Georgia, serif';
  yCursor += 140;
  const closing =
    'Demikian surat ini kami buat dengan sebenar-benarnya dan digunakan untuk memenuhi persyaratan sidang skripsi.';
  yCursor = drawWrappedText(ctx, closing, 300, yCursor, 1880, 74);

  const signX = 1380;
  const signY = Math.max(yCursor + 150, 2040);
  ctx.font = '48px "Times New Roman", Georgia, serif';
  ctx.fillText(`Surakarta, ${payload?.tanggalSurat || ''}`, signX, signY);

  ctx.font = 'bold 48px "Times New Roman", Georgia, serif';
  ctx.fillText('Wakil Dekan I', signX, signY + 72);

  if (sigImg) {
    drawContainedImage(ctx, sigImg, signX + 10, signY + 95, 520, 250, false);
  }

  if (stampImg) {
    ctx.save();
    ctx.globalAlpha = 0.88;
    drawContainedImage(ctx, stampImg, signX - 210, signY + 60, 380, 380, true);
    ctx.restore();
  }

  ctx.fillStyle = '#111111';
  ctx.font = 'bold 48px "Times New Roman", Georgia, serif';
  ctx.fillText(cert.namaWadek || '', signX, signY + 415);
  ctx.fillText(`NIDN. ${cert.nidn || ''}`, signX, signY + 485);
}

export function buildSafeSklFilename(cert) {
  const cleanNim = String(cert?.nim || 'NIM').replace(/[^a-zA-Z0-9._-]+/g, '_');
  const cleanNama = String(cert?.nama || 'Mahasiswa').replace(/[^a-zA-Z0-9._-]+/g, '_');
  return `SKL_${cleanNim}_${cleanNama}.pdf`;
}

export async function generateProtectedSklPdf(canvas, payload) {
  const { jsPDF } = await import('jspdf');
  const cert = payload?.certificate || {};
  const ownerSecret = String(payload?.pdfOwnerSecret || 'tarbiyah-skl-protected');
  const imgDataUrl = canvas.toDataURL('image/jpeg', 0.96);

  const doc = new jsPDF({
    orientation: 'portrait',
    unit: 'mm',
    format: 'a4',
    compress: true,
    encryption: {
      userPassword: '',
      ownerPassword: ownerSecret,
      userPermissions: ['print']
    }
  });

  doc.addImage(imgDataUrl, 'JPEG', 0, 0, 210, 297, undefined, 'FAST');
  const fileName = buildSafeSklFilename(cert);
  const pdfDataUri = doc.output('datauristring');
  const commaIdx = pdfDataUri.indexOf(',');
  const pureBase64 = commaIdx !== -1 ? pdfDataUri.slice(commaIdx + 1) : pdfDataUri;
  doc.save(fileName);

  return { fileName, base64Pdf: pureBase64 };
}
