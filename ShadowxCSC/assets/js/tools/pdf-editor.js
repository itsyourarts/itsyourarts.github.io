/* PDF Editor — merge / reorder / rotate / delete / split
   Uses pdf-lib (write) + pdf.js (thumbnails) + JSZip (split) */
(function () {
  'use strict';
  if (typeof pdfjsLib !== 'undefined') {
    pdfjsLib.GlobalWorkerOptions.workerSrc = 'assets/vendor/pdf.worker.min.js';
  }

  var state = { docs: [], pages: [], sources: [] };
  var el = {
    drop: document.getElementById('drop'),
    input: document.getElementById('fileInput'),
    grid: document.getElementById('pgGrid'),
    status: document.getElementById('status'),
    saveStatus: document.getElementById('saveStatus'),
    bar: document.getElementById('bar'),
    saveOne: document.getElementById('saveOne'),
    saveSplit: document.getElementById('saveSplit'),
    reset: document.getElementById('reset'),
    rotateAll: document.getElementById('rotateAll'),
    clearAll: document.getElementById('clearAll'),
    emptyHint: document.getElementById('emptyHint')
  };

  function setStatus(msg, cls) {
    el.status.textContent = msg;
    el.status.className = 'status' + (cls ? ' ' + cls : '');
  }
  function progress(p) { el.bar.style.width = Math.round(p * 100) + '%'; }

  el.drop.addEventListener('click', function () { el.input.click(); });
  ['dragenter', 'dragover'].forEach(function (ev) {
    el.drop.addEventListener(ev, function (e) { e.preventDefault(); el.drop.classList.add('drag'); });
  });
  ['dragleave', 'drop'].forEach(function (ev) {
    el.drop.addEventListener(ev, function (e) { e.preventDefault(); el.drop.classList.remove('drag'); });
  });
  el.drop.addEventListener('drop', function (e) {
    if (e.dataTransfer.files.length) handleFiles(e.dataTransfer.files);
  });
  el.input.addEventListener('change', function () { handleFiles(el.input.files); el.input.value = ''; });

  async function handleFiles(fileList) {
    var files = Array.prototype.slice.call(fileList).filter(function (f) {
      return /pdf$/i.test(f.name) || f.type === 'application/pdf';
    });
    if (!files.length) { setStatus('Please choose a PDF file.', 'err'); return; }

    for (var i = 0; i < files.length; i++) {
      var f = files[i];
      setStatus('Reading ' + f.name + '…');
      progress((i + 1) / files.length * 0.6);
      try {
        var buf = await f.arrayBuffer();
        var pdf = await PDFLib.PDFDocument.load(buf, { ignoreEncryption: true });
        var docId = state.sources.length;
        state.sources.push({ id: docId, name: f.name, bytes: buf });

        /* thumbnails via pdf.js */
        var jsPdf = await pdfjsLib.getDocument({ data: new Uint8Array(buf.slice(0)) }).promise;
        for (var p = 1; p <= pdf.getPageCount(); p++) {
          var thumbUrl = null;
          try {
            var page = await jsPdf.getPage(p);
            var vp = page.getViewport({ scale: 1 });
            var scale = 150 / Math.max(vp.width, vp.height);
            var vp2 = page.getViewport({ scale: scale });
            var c = document.createElement('canvas');
            c.width = vp2.width; c.height = vp2.height;
            await page.render({ canvasContext: c.getContext('2d'), viewport: vp2 }).promise;
            thumbUrl = c.toDataURL('image/jpeg', 0.7);
          } catch (err) { /* encrypted page — thumbnail skipped */ }

          state.pages.push({
            uid: 'p' + Math.random().toString(36).slice(2, 9),
            srcId: docId,
            srcName: f.name,
            index: p - 1,
            rotate: 0,
            thumb: thumbUrl
          });
        }
      } catch (err) {
        console.error(err);
        setStatus('Could not open ' + f.name + ' (maybe password protected).', 'err');
      }
    }
    progress(1);
    render();
    setStatus(state.pages.length + ' page(s) loaded', 'ok');
    setTimeout(function () { progress(0); }, 600);
  }

  function render() {
    el.grid.innerHTML = state.pages.map(function (pg, i) {
      return '<div class="pg" draggable="true" data-uid="' + pg.uid + '">' +
        '<span class="src">' + (pg.srcId + 1) + '</span>' +
        '<div class="thumb">' + (pg.thumb ? '<canvas></canvas>' : '<span class="small" style="color:#aaa">no preview</span>') + '</div>' +
        '<div class="meta"><span>#' + (i + 1) + ' · ' + (pg.rotate ? pg.rotate + '°' : '0°') + '</span>' +
        '<span class="acts">' +
          '<button data-act="rot" title="Rotate 90°">↻</button>' +
          '<button data-act="del" title="Delete page">✕</button>' +
        '</span></div></div>';
    }).join('');

    /* paint thumbnails into canvases (data URLs already available) */
    el.grid.querySelectorAll('.pg').forEach(function (node, i) {
      var pg = state.pages[i];
      var cvs = node.querySelector('canvas');
      if (cvs && pg.thumb) {
        var img = new Image();
        img.onload = function () {
          cvs.width = img.width; cvs.height = img.height;
          var ctx = cvs.getContext('2d');
          ctx.translate(cvs.width / 2, cvs.height / 2);
          ctx.rotate(pg.rotate * Math.PI / 180);
          ctx.drawImage(img, -img.width / 2, -img.height / 2);
          cvs.style.transform = '';
        };
        img.src = pg.thumb;
      }
    });

    el.emptyHint.style.display = state.pages.length ? 'none' : 'block';
    var has = state.pages.length > 0;
    el.saveOne.disabled = el.saveSplit.disabled = el.reset.disabled = !has;
    bindDnD();
  }

  /* per-page buttons */
  el.grid.addEventListener('click', function (e) {
    var btn = e.target.closest('button[data-act]');
    if (!btn) return;
    var uid = btn.closest('.pg').dataset.uid;
    var pg = state.pages.find(function (p) { return p.uid === uid; });
    if (!pg) return;
    if (btn.dataset.act === 'rot') { pg.rotate = (pg.rotate + 90) % 360; render(); }
    if (btn.dataset.act === 'del') {
      state.pages = state.pages.filter(function (p) { return p.uid !== uid; });
      render();
      setStatus(state.pages.length + ' page(s) remaining');
    }
  });

  /* drag & drop reorder */
  var dragUid = null;
  function bindDnD() {
    el.grid.querySelectorAll('.pg').forEach(function (node) {
      node.addEventListener('dragstart', function () { dragUid = node.dataset.uid; node.classList.add('dragging'); });
      node.addEventListener('dragend', function () { node.classList.remove('dragging'); el.grid.querySelectorAll('.over').forEach(function (n) { n.classList.remove('over'); }); });
      node.addEventListener('dragover', function (e) { e.preventDefault(); node.classList.add('over'); });
      node.addEventListener('dragleave', function () { node.classList.remove('over'); });
      node.addEventListener('drop', function (e) {
        e.preventDefault(); node.classList.remove('over');
        if (!dragUid || dragUid === node.dataset.uid) return;
        var from = state.pages.findIndex(function (p) { return p.uid === dragUid; });
        var to = state.pages.findIndex(function (p) { return p.uid === node.dataset.uid; });
        var moved = state.pages.splice(from, 1)[0];
        state.pages.splice(to, 0, moved);
        render();
      });
    });
  }

  el.rotateAll.addEventListener('click', function () {
    state.pages.forEach(function (p) { p.rotate = (p.rotate + 90) % 360; }); render();
  });
  el.clearAll.addEventListener('click', resetAll);
  el.reset.addEventListener('click', resetAll);

  function resetAll() {
    state = { docs: [], pages: [], sources: [] };
    render(); setStatus('Cleared');
    if (el.saveStatus) el.saveStatus.textContent = '';
  }

  /* build output */
  async function build() {
    var out = await PDFLib.PDFDocument.create();
    var cache = {};
    for (var i = 0; i < state.pages.length; i++) {
      var pg = state.pages[i];
      if (!cache[pg.srcId]) {
        cache[pg.srcId] = await PDFLib.PDFDocument.load(state.sources[pg.srcId].bytes, { ignoreEncryption: true });
      }
      var src = cache[pg.srcId];
      var copied = await out.copyPages(src, [pg.index]);
      var page = copied[0];
      var existing = page.getRotation().angle || 0;
      page.setRotation(PDFLib.degrees((existing + pg.rotate) % 360));
      out.addPage(page);
    }
    return out;
  }

  el.saveOne.addEventListener('click', async function () {
    el.saveOne.disabled = true;
    el.saveStatus.textContent = 'Building PDF…';
    try {
      var out = await build();
      var bytes = await out.save();
      SX.download(new Blob([bytes], { type: 'application/pdf' }), 'shadowxcsc-edited-' + Date.now() + '.pdf');
      el.saveStatus.className = 'status ok';
      el.saveStatus.textContent = 'Done — ' + SX.fmtBytes(bytes.length) + ' downloaded.';
      SX.toast('PDF ready', 'ok');
    } catch (e) {
      console.error(e);
      el.saveStatus.className = 'status err';
      el.saveStatus.textContent = 'Something went wrong: ' + e.message;
    }
    el.saveOne.disabled = false;
  });

  el.saveSplit.addEventListener('click', async function () {
    el.saveSplit.disabled = true;
    el.saveStatus.textContent = 'Splitting pages…';
    try {
      var zip = new JSZip();
      for (var i = 0; i < state.pages.length; i++) {
        var pg = state.pages[i];
        var one = await PDFLib.PDFDocument.create();
        var src = await PDFLib.PDFDocument.load(state.sources[pg.srcId].bytes, { ignoreEncryption: true });
        var copied = await one.copyPages(src, [pg.index]);
        one.addPage(copied[0]);
        var bytes = await one.save();
        zip.file('page-' + String(i + 1).padStart(2, '0') + '.pdf', bytes);
        el.saveStatus.textContent = 'Splitting… ' + (i + 1) + '/' + state.pages.length;
      }
      var blob = await zip.generateAsync({ type: 'blob' });
      SX.download(blob, 'shadowxcsc-pages.zip');
      el.saveStatus.className = 'status ok';
      el.saveStatus.textContent = 'Done — ZIP downloaded (' + state.pages.length + ' files).';
    } catch (e) {
      console.error(e);
      el.saveStatus.className = 'status err';
      el.saveStatus.textContent = 'Split failed: ' + e.message;
    }
    el.saveSplit.disabled = false;
  });

  render();
})();
