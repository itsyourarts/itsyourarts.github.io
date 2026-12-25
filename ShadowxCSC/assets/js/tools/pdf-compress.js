/* PDF Compressor — rasterise pages via pdf.js, rebuild with jsPDF */
(function () {
  'use strict';
  pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';

  var el = {
    drop: document.getElementById('drop'), input: document.getElementById('fileInput'),
    list: document.getElementById('fileList'), status: document.getElementById('status'),
    result: document.getElementById('result'), bar: document.getElementById('bar'),
    mode: document.getElementById('mode'), quality: document.getElementById('quality'),
    dpi: document.getElementById('dpi'), gray: document.getElementById('gray'),
    targetKb: document.getElementById('targetKb'), run: document.getElementById('run'),
    download: document.getElementById('download'), reset: document.getElementById('reset'),
    qVal: document.getElementById('qVal'), dpiVal: document.getElementById('dpiVal')
  };
  var file = null, outBlob = null, srcSize = 0;

  el.drop.addEventListener('click', function () { el.input.click(); });
  ['dragenter', 'dragover'].forEach(function (e) { el.drop.addEventListener(e, function (ev) { ev.preventDefault(); el.drop.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (e) { el.drop.addEventListener(e, function (ev) { ev.preventDefault(); el.drop.classList.remove('drag'); }); });
  el.drop.addEventListener('drop', function (e) { if (e.dataTransfer.files[0]) setFile(e.dataTransfer.files[0]); });
  el.input.addEventListener('change', function () { if (el.input.files[0]) setFile(el.input.files[0]); });

  function setFile(f) {
    if (!/pdf$/i.test(f.name) && f.type !== 'application/pdf') { el.status.textContent = 'That is not a PDF.'; el.status.className = 'status err'; return; }
    file = f; srcSize = f.size; outBlob = null;
    el.list.innerHTML = '<li><span>📄</span><span class="name">' + SX.esc(f.name) + '</span><span class="size">' + SX.fmtBytes(f.size) + '</span></li>';
    el.status.textContent = 'File loaded'; el.status.className = 'status ok';
    el.run.disabled = false; el.download.disabled = true;
    el.result.textContent = '';
  }

  el.mode.addEventListener('change', function () {
    var m = el.mode.value;
    el.targetKb.disabled = m !== 'target';
    if (m === 'high') { el.quality.value = 0.85; el.dpi.value = 170; }
    if (m === 'balanced') { el.quality.value = 0.7; el.dpi.value = 120; }
    if (m === 'small') { el.quality.value = 0.45; el.dpi.value = 80; }
    syncLabels();
  });
  function syncLabels() { el.qVal.textContent = el.quality.value; el.dpiVal.textContent = el.dpi.value; }
  el.quality.addEventListener('input', function () { el.qVal.textContent = el.quality.value; });
  el.dpi.addEventListener('input', function () { el.dpiVal.textContent = el.dpi.value; });
  el.reset.addEventListener('click', function () {
    file = null; outBlob = null; el.list.innerHTML = ''; el.result.textContent = '';
    el.run.disabled = true; el.download.disabled = true; el.bar.style.width = '0';
    el.status.textContent = 'Ready'; el.status.className = 'status';
  });

  async function renderPass(doc, dpi, quality, gray) {
    var jsPDF = window.jspdf.jsPDF;
    var out = null;
    for (var i = 1; i <= doc.numPages; i++) {
      var page = await doc.getPage(i);
      var base = page.getViewport({ scale: 1 });
      var scale = dpi / 72;
      var vp = page.getViewport({ scale: scale });
      var cvs = document.createElement('canvas');
      cvs.width = Math.round(vp.width); cvs.height = Math.round(vp.height);
      var ctx = cvs.getContext('2d');
      ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, cvs.width, cvs.height);
      await page.render({ canvasContext: ctx, viewport: vp }).promise;

      if (gray) {
        var img = ctx.getImageData(0, 0, cvs.width, cvs.height);
        var d = img.data;
        for (var p = 0; p < d.length; p += 4) {
          var g = 0.299 * d[p] + 0.587 * d[p + 1] + 0.114 * d[p + 2];
          d[p] = d[p + 1] = d[p + 2] = g;
        }
        ctx.putImageData(img, 0, 0);
      }

      var data = cvs.toDataURL('image/jpeg', quality);
      var wpt = base.width, hpt = base.height;
      if (!out) out = new jsPDF({ unit: 'pt', format: [wpt, hpt], orientation: wpt > hpt ? 'landscape' : 'portrait', compress: true });
      else out.addPage([wpt, hpt], wpt > hpt ? 'landscape' : 'portrait');
      out.addImage(data, 'JPEG', 0, 0, wpt, hpt);
      el.bar.style.width = Math.round(i / doc.numPages * 100) + '%';
      el.result.textContent = 'Compressing page ' + i + ' / ' + doc.numPages + '…';
      await new Promise(function (r) { setTimeout(r, 0); });
    }
    return out.output('blob');
  }

  el.run.addEventListener('click', async function () {
    if (!file) return;
    el.run.disabled = true; el.download.disabled = true; el.result.className = 'status';
    el.result.textContent = 'Opening PDF…';
    try {
      var buf = await file.arrayBuffer();
      var doc = await pdfjsLib.getDocument({ data: new Uint8Array(buf) }).promise;
      var blob;

      if (el.mode.value === 'target') {
        var target = Math.max(20, parseInt(el.targetKb.value, 10) || 200) * 1024;
        var tries = [
          [160, 0.8], [130, 0.7], [110, 0.6], [90, 0.5], [75, 0.42], [60, 0.35], [50, 0.3]
        ];
        for (var t = 0; t < tries.length; t++) {
          el.result.textContent = 'Attempt ' + (t + 1) + ' — ' + tries[t][0] + ' DPI @ ' + tries[t][1] + '…';
          blob = await renderPass(doc, tries[t][0], tries[t][1], el.gray.checked);
          if (blob.size <= target) break;
        }
      } else {
        blob = await renderPass(doc, parseInt(el.dpi.value, 10), parseFloat(el.quality.value), el.gray.checked);
      }

      outBlob = blob;
      var save = (1 - blob.size / srcSize) * 100;
      el.result.className = 'status ok';
      el.result.innerHTML = 'Before <b>' + SX.fmtBytes(srcSize) + '</b> → after <b>' + SX.fmtBytes(blob.size) + '</b> ' +
        '(' + (save > 0 ? save.toFixed(0) + '% smaller' : 'larger — try a lower DPI') + ')';
      el.download.disabled = false;
      SX.toast('Compressed: ' + SX.fmtBytes(blob.size), 'ok');
    } catch (e) {
      console.error(e);
      el.result.className = 'status err';
      el.result.textContent = 'Failed: ' + e.message;
    }
    el.run.disabled = false;
  });

  el.download.addEventListener('click', function () {
    if (outBlob) SX.download(outBlob, (file ? file.name.replace(/\.pdf$/i, '') : 'document') + '-compressed.pdf');
  });

  syncLabels();
})();
