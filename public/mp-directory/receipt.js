const dateFormat = new Intl.DateTimeFormat('en-GB', { dateStyle: 'long', timeZone: 'UTC' });

// Lay out the actual copy before sizing the paper. Attribution and caveats must never be ellipsized.
export function makeReceipt({title, seat, change, limit, sourceLabel, source, date, href}) {
  const canvas = document.createElement('canvas');
  canvas.width = 1080;
  const ctx = canvas.getContext('2d');
  const lines = [];
  let y = 64;
  function paragraph(text, font, leading, color, gap = 12) {
    ctx.font = font;
    let line = '';
    const emit = () => { lines.push({line, font, color, y}); y += leading; line = ''; };
    for (const word of text.trim().split(/\s+/)) {
      if (line && ctx.measureText(`${line} ${word}`).width > 960) emit();
      line += (line ? ' ' : '') + word;
    }
    if (line) emit();
    y += gap;
  }
  paragraph('WESTMINSTER UNWRAPPED   /   CIVIC RECEIPT', 'bold 21px system-ui', 28, '#ffd699', 28);
  paragraph(title, 'bold 44px Georgia', 52, '#ffffff');
  paragraph(seat, '600 25px system-ui', 32, '#9ae8db', 28);
  paragraph('WHAT THE RECORD SHOWS', 'bold 19px system-ui', 26, '#9ae8db');
  paragraph(change, '26px system-ui', 35, '#f6fbff', 26);
  paragraph('WHAT THIS DOES NOT PROVE', 'bold 19px system-ui', 26, '#ffd699');
  paragraph(limit, '24px system-ui', 33, '#f8f1dd', 24);
  const citation = [sourceLabel, source && new URL(source).hostname, date && dateFormat.format(new Date(date))].filter(Boolean).join(' · ');
  paragraph(citation, '19px system-ui', 26, '#c9d9e4');
  paragraph(href, '19px system-ui', 26, '#9ae8db');
  canvas.height = y + 22;
  ctx.fillStyle = '#102a3a'; ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.fillStyle = '#68ceb9'; ctx.fillRect(0, 0, 12, canvas.height);
  for (const row of lines) { ctx.fillStyle = row.color; ctx.font = row.font; ctx.fillText(row.line, 60, row.y); }
  return canvas;
}

export function appendReceiptActions(container, record) {
  const url = new URL(location.pathname, location.origin);
  url.searchParams.set(record.kind, String(record.id));
  url.hash = record.kind === 'mp' ? 'find-mp' : 'civic-advent';
  const panel = document.createElement('div'); panel.className = 'receipt-actions';
  const button = document.createElement('button'); button.type = 'button'; button.textContent = "Share My MP's Record";
  const status = document.createElement('span'); status.setAttribute('role', 'status');
  const manual = document.createElement('input'); manual.type = 'text'; manual.readOnly = true; manual.hidden = true;
  manual.setAttribute('aria-label', 'Record link to copy'); manual.value = url.href;
  button.addEventListener('click', async () => {
    const copied = navigator.clipboard?.writeText(url.href).then(() => true, () => false);
    let png = false;
    try {
      const blob = await new Promise(resolve => makeReceipt({...record, href:url.href}).toBlob(resolve, 'image/png'));
      if (blob) {
        const anchor = document.createElement('a'); anchor.href = URL.createObjectURL(blob);
        anchor.download = `westminster-${record.kind}-${record.id}.png`; anchor.click();
        setTimeout(() => URL.revokeObjectURL(anchor.href), 60_000); png = true;
      }
    } catch { /* The permalink is useful even if canvas export is unavailable. */ }
    const ok = await copied;
    manual.hidden = !!ok;
    status.textContent = `${ok ? 'Record link copied.' : 'Copy the selected record link.'} ${png ? 'PNG download requested.' : 'PNG unavailable on this device.'}`;
    if (!ok) { manual.focus(); manual.select(); }
  });
  panel.append(button, status, manual); container.append(panel);
}
