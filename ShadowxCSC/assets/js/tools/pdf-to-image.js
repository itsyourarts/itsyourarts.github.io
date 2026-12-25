/* PDF -> Image(s) and PDF -> Text */
(function () {
  'use strict';
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';

  var el = {
    drop: document.getElementById('drop'), input: document.getElementById('fileInput'),
    status: document.getElementById('status'), result: document.getElementById('result'),
    bar: document.getElementById('bar'), format: document.getElementById('format'),
    dpi: document.getElementById('dpi'), convert: document.getElementById('convert'),
    zipBtn: document.getElementById('zipBtn'), textBtn: document.getElementById('textBtn'),
    grid: document.getElementById('pagesGrid'), imgPanel: document.getElementById('imgPanel'),
    textPanel: document.getElementById('textPanel'), textOut: document.getElementById('textOut'),
    imgCount: document.getElementById('imgCount'), copyText: document.getElementById('copyText'),
    dlText: document.getElementById('dlText')
  };

  var file = null, doc = null, images = [];

  el.drop.addEventListener('click', function () { el.input.click(); });
  ['dragenter', 'dragover'].forEach(function (e) { el.drop.addEventListener(e, function (ev) { ev.preventDefault(); el.drop.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (e) { el.drop.addEventListener(e, function (ev) { ev.preventDefault(); el.drop.classList.remove('drag'); }); });
  el.drop.addEventListener('drop', function (e) { if (e.dataTransfer.files[0]) load(e.dataTransfer.files[0]); });
  el.input.addEventListener('change', function () { if (el.input.files[0]) load(el.input.files[0]); });

  async function load(f) {
    file = f; images = []; el.grid.innerHTML = '';
    el.imgPanel.style.display = 'none'; el.textPanel.style.display = 'none';
    el.result.textContent = '';
    el.status.textContent = 'Opening ' + f.name + '…';
    try {
      var buf = await f.arrayBuffer();
      doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
      el.status.textContent = doc.numPages + ' page(s) ready';
      el.status.className = 'status ok';
      el.convert.disabled = el.zipBtn.disabled = el.textBtn.disabled = false;
    } catch (e) {
      el.status.textContent = 'Could not open this PDF.';
      el.status.className = 'status err';
    }
  }

  el.convert.addEventListener('click', async function () {
    if (!doc) return;
    el.convert.disabled = true;
    images = []; el.grid.innerHTML = '';
    var dpi = parseInt(el.dpi.value, 10);
    var type = el.format.value;
    var ext = type === 'image/png' ? 'png' : 'jpg';
    el.imgPanel.style.display = '';

    for (var i = 1; i <= doc.numPages; i++) {
      var page = await doc.getPage(i);
      var vp = page.getViewport({ scale: dpi / 72 });
      var cvs = document.createElement('canvas');
      cvs.width = Math.round(vp.width); cvs.height = Math.round(vp.height);
      var ctx = cvs.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cvs.width, cvs.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;
      var dataUrl = cvs.toDataURL(type, 0.92);
      var name = 'page-' + String(i).padStart(2, '0') + '.' + ext;
      images.push({ name: name, dataUrl: dataUrl });
      el.grid.insertAdjacentHTML('beforeend',
        '<figure><img src="' + dataUrl + '" alt="Page ' + i + '"><figcaption><span>' + name + '</span>' +
        '<a href="' + dataUrl + '" download="' + name + '">Save</a></figcaption></figure>');
      el.bar.style.width = Math.round(i / doc.numPages * 100) + '%';
      el.result.textContent = 'Rendering page ' + i + '/' + doc.numPages;
    }
    el.imgCount.textContent = images.length + ' image(s) @ ' + dpi + ' DPI';
    el.result.className = 'status ok';
    el.result.textContent = 'Done — ' + images.length + ' page image(s) ready.';
    el.zipBtn.disabled = false;
    el.convert.disabled = false;
  });

  el.zipBtn.addEventListener('click', async function () {
    if (!images.length) return;
    var zip = new JSZip();
    images.forEach(function (im) {
      zip.file(im.name, im.dataUrl.split(',')[1], { base64: true });
    });
    var blob = await zip.generateAsync({ type: 'blob' });
    SX.download(blob, 'shadowxcsc-pdf-images.zip');
    SX.toast('ZIP downloaded', 'ok');
  });

  el.textBtn.addEventListener('click', async function () {
    if (!doc) return;
    el.textBtn.disabled = true;
    el.textPanel.style.display = '';
    el.textOut.value = '';
    var all = '';
    for (var i = 1; i <= doc.numPages; i++) {
      var page = await doc.getPage(i);
      var tc = await page.getTextContent();
      var line = '', lastY = null, buf = '';
      tc.items.forEach(function (item) {
        var y = item.transform[5];
        if (lastY !== null && Math.abs(y - lastY) > 2) { buf += line.trimEnd() + '\n'; line = ''; }
        line += item.str + (item.hasEOL ? '\n' : '');
        lastY = y;
      });
      buf += line;
      all += '\n\n───── Page ' + i + ' ─────\n' + buf.trim();
      el.result.textContent = 'Reading text page ' + i + '/' + doc.numPages;
    }
    el.textOut.value = all.trim();
    el.result.className = 'status ok';
    el.result.textContent = all.trim() ? 'Text extracted (' + all.trim().split(/\s+/).length + ' words).' : 'No text layer found — this PDF is probably a scan.';
    el.textBtn.disabled = false;
  });

  el.copyText.addEventListener('click', function () {
    el.textOut.select(); document.execCommand('copy');
    navigator.clipboard && navigator.clipboard.writeText(el.textOut.value).catch(function () {});
    SX.toast('Text copied', 'ok');
  });
  el.dlText.addEventListener('click', function () {
    SX.download(new Blob([el.textOut.value], { type: 'text/plain' }), 'shadowxcsc-pdf-text.txt');
  });
})();
