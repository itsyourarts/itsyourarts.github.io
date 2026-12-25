/* Passport photo sheet builder — Cropper.js + canvas tiling + jsPDF */
(function () {
  'use strict';
  var el = {
    drop: document.getElementById('drop'), input: document.getElementById('fileInput'),
    cropWrap: document.getElementById('cropWrap'), cropImg: document.getElementById('cropImg'),
    rotateBtn: document.getElementById('rotateBtn'), changeBtn: document.getElementById('changeBtn'),
    sizePreset: document.getElementById('sizePreset'), paper: document.getElementById('paper'),
    customRow: document.getElementById('customRow'), cw: document.getElementById('cw'), ch: document.getElementById('ch'),
    copies: document.getElementById('copies'), dpi: document.getElementById('dpi'), gap: document.getElementById('gap'),
    bg: document.getElementById('bg'), guides: document.getElementById('guides'),
    makeSheet: document.getElementById('makeSheet'), dlJpg: document.getElementById('dlJpg'),
    dlPdf: document.getElementById('dlPdf'), dlSingle: document.getElementById('dlSingle'),
    result: document.getElementById('result'), status: document.getElementById('status'),
    previewPanel: document.getElementById('previewPanel'), sheetCanvas: document.getElementById('sheetCanvas'),
    sheetInfo: document.getElementById('sheetInfo')
  };

  var cropper = null, singleDataUrl = null, sheetDataUrl = null, lastCount = 0;
  var PAPERS = { a4: [210, 297], a5: [148, 210], '4x6': [101.6, 152.4] };
  var PRESETS = { '35x45': [35, 45], '51x51': [51, 51], '25x35': [25, 35], '35x35': [35, 35] };

  /* ---------- upload ---------- */
  el.drop.addEventListener('click', function () { el.input.click(); });
  ['dragenter', 'dragover'].forEach(function (e) { el.drop.addEventListener(e, function (ev) { ev.preventDefault(); el.drop.classList.add('drag'); }); });
  ['dragleave', 'drop'].forEach(function (e) { el.drop.addEventListener(e, function (ev) { ev.preventDefault(); el.drop.classList.remove('drag'); }); });
  el.drop.addEventListener('drop', function (e) { if (e.dataTransfer.files[0]) open(e.dataTransfer.files[0]); });
  el.input.addEventListener('change', function () { if (el.input.files[0]) open(el.input.files[0]); });
  el.changeBtn.addEventListener('click', function () { el.input.click(); });

  function size() {
    if (el.sizePreset.value === 'custom') {
      return [Math.max(15, +el.cw.value || 35), Math.max(15, +el.ch.value || 45)];
    }
    return PRESETS[el.sizePreset.value].slice();
  }

  async function open(file) {
    var url = URL.createObjectURL(file);
    el.cropImg.src = url;
    el.cropWrap.classList.remove('hidden');
    el.rotateBtn.classList.remove('hidden');
    el.changeBtn.classList.remove('hidden');
    el.status.textContent = 'Crop your face inside the frame';
    el.status.className = 'status ok';
    el.cropImg.onload = function () {
      if (cropper) cropper.destroy();
      var s = size();
      cropper = new Cropper(el.cropImg, {
        aspectRatio: s[0] / s[1],
        viewMode: 1,
        autoCropArea: 0.9,
        background: false,
        movable: true,
        zoomable: true,
        rotatable: true
      });
      el.makeSheet.disabled = false;
    };
  }
  el.rotateBtn.addEventListener('click', function () { if (cropper) cropper.rotate(90); });
  el.sizePreset.addEventListener('change', function () {
    el.customRow.classList.toggle('hidden', el.sizePreset.value !== 'custom');
    if (cropper) { var s = size(); cropper.setAspectRatio(s[0] / s[1]); }
    rebuildIfReady();
  });
  ['paper', 'copies', 'dpi', 'gap', 'bg', 'guides', 'cw', 'ch'].forEach(function (id) {
    el[id] && el[id].addEventListener('change', rebuildIfReady);
  });

  function rebuildIfReady() {
    if (singleDataUrl) buildSheet();
  }

  /* ---------- build single photo at print resolution ---------- */
  function grabSingle(pxPerMm) {
    var s = size();
    var w = Math.round(s[0] * pxPerMm), h = Math.round(s[1] * pxPerMm);
    var cvs = document.createElement('canvas');
    cvs.width = w; cvs.height = h;
    var ctx = cvs.getContext('2d');
    ctx.fillStyle = '#fff'; ctx.fillRect(0, 0, w, h);
    var src = cropper.getCroppedCanvas({ width: w, height: h, imageSmoothingQuality: 'high' });
    ctx.drawImage(src, 0, 0, w, h);
    return cvs;
  }

  el.makeSheet.addEventListener('click', function () {
    if (!cropper) return;
    var dpi = +el.dpi.value;
    var perMm = dpi / 25.4;
    var cvs = grabSingle(perMm);
    singleDataUrl = cvs.toDataURL('image/jpeg', 0.95);
    buildSheet();
    SX.toast('Sheet built', 'ok');
  });

  function buildSheet() {
    if (!singleDataUrl) return;
    var dpi = +el.dpi.value, perMm = dpi / 25.4;
    var s = size();
    var paper = PAPERS[el.paper.value];
    var pw = Math.round(paper[0] * perMm), ph = Math.round(paper[1] * perMm);
    var gap = (+el.gap.value || 0);
    var margin = 6; /* mm */

    var availW = paper[0] - margin * 2 + gap, availH = paper[1] - margin * 2 + gap;
    var cols = Math.max(1, Math.floor(availW / (s[0] + gap)));
    var rows = Math.max(1, Math.floor(availH / (s[1] + gap)));
    var maxFit = cols * rows;
    var want = el.copies.value === 'auto' ? maxFit : Math.min(+el.copies.value, maxFit);
    lastCount = want;

    var sheet = el.sheetCanvas;
    sheet.width = pw; sheet.height = ph;
    var ctx = sheet.getContext('2d');
    ctx.fillStyle = el.bg.value; ctx.fillRect(0, 0, pw, ph);

    var img = new Image();
    img.onload = function () {
      var totalW = cols * s[0] + (cols - 1) * gap;
      var totalH = rows * s[1] + (rows - 1) * gap;
      var startX = (paper[0] - totalW) / 2 * perMm;
      var startY = Math.max(margin * perMm, (paper[1] - totalH) / 2 * perMm);

      var drawn = 0;
      for (var r = 0; r < rows && drawn < want; r++) {
        for (var c = 0; c < cols && drawn < want; c++) {
          var x = startX + c * (s[0] + gap) * perMm;
          var y = startY + r * (s[1] + gap) * perMm;
          ctx.drawImage(img, x, y, s[0] * perMm, s[1] * perMm);

          if (el.guides.checked) {
            ctx.strokeStyle = 'rgba(120,120,140,.6)';
            ctx.setLineDash([6, 6]);
            ctx.lineWidth = Math.max(1, perMm * 0.2);
            ctx.strokeRect(x, y, s[0] * perMm, s[1] * perMm);
            ctx.setLineDash([]);
          }
          drawn++;
        }
      }
      sheetDataUrl = sheet.toDataURL('image/jpeg', 0.95);
      el.previewPanel.style.display = '';
      el.sheetInfo.textContent = drawn + ' photos · ' + el.paper.value.toUpperCase() + ' · ' + dpi + ' DPI · ' + s[0] + '×' + s[1] + ' mm';
      el.dlJpg.disabled = el.dlPdf.disabled = el.dlSingle.disabled = false;
      el.result.className = 'status ok';
      el.result.textContent = 'Sheet ready — ' + drawn + ' photos on ' + el.paper.value.toUpperCase() + ' at ' + dpi + ' DPI.';
    };
    img.src = singleDataUrl;
  }

  /* ---------- downloads ---------- */
  el.dlJpg.addEventListener('click', function () {
    el.sheetCanvas.toBlob(function (b) { SX.download(b, 'passport-sheet-' + el.paper.value + '.jpg'); }, 'image/jpeg', 0.95);
  });
  el.dlSingle.addEventListener('click', function () {
    if (!singleDataUrl) return;
    var a = document.createElement('a');
    a.href = singleDataUrl; a.download = 'passport-photo.jpg'; a.click();
  });
  el.dlPdf.addEventListener('click', function () {
    if (!sheetDataUrl) return;
    var jsPDF = window.jspdf.jsPDF;
    var paper = PAPERS[el.paper.value];
    var wpt = paper[0] * 72 / 25.4, hpt = paper[1] * 72 / 25.4;
    var doc = new jsPDF({ unit: 'pt', format: [wpt, hpt], orientation: wpt > hpt ? 'landscape' : 'portrait' });
    doc.addImage(sheetDataUrl, 'JPEG', 0, 0, wpt, hpt);
    SX.download(doc.output('blob'), 'passport-sheet-' + el.paper.value + '.pdf');
    SX.toast('PDF downloaded', 'ok');
  });
})();
