/* ============================================================
   ShadowxCSC — shared runtime
   Header/footer injection, tool registry, search, helpers
   ============================================================ */
(function () {
  'use strict';

  /* ---------------- Tool registry (used by nav, search, home) ---------------- */
  window.SX_TOOLS = [
    { name:'All Tools', href:'tools.html', group:'Browse', icon:'▦', desc:'Complete directory of every ShadowxCSC tool.' },

    { name:'PDF Editor', href:'pdf-editor.html', group:'PDF & Documents', icon:'✎', tag:'HOT', desc:'Merge, split, reorder, rotate and delete PDF pages.' },
    { name:'PDF Compressor', href:'pdf-compress.html', group:'PDF & Documents', icon:'⇩', tag:'FREE', desc:'Shrink heavy PDF files to a target size.' },
    { name:'PDF to Image / Text', href:'pdf-to-image.html', group:'PDF & Documents', icon:'⇄', desc:'Export PDF pages as JPG/PNG or extract text.' },
    { name:'Letterhead Maker', href:'letterhead.html', group:'PDF & Documents', icon:'✉', desc:'Design a professional letterhead and download PDF.' },
    { name:'Invoice Generator', href:'invoice.html', group:'PDF & Documents', icon:'₹', tag:'FREE', desc:'GST invoice with items, tax and print/PDF export.' },
    { name:'ID Card Maker', href:'idcard.html', group:'PDF & Documents', icon:'▭', desc:'Front/back ID cards with photo, QR and barcode.' },
    { name:'Auto Crop to A4', href:'auto-crop.html', group:'PDF & Documents', icon:'⧈', tag:'AI', desc:'Crop ID/Aadhaar photos and tile them on an A4 sheet.' },
    { name:'File Organizer', href:'file-organizer.html', group:'PDF & Documents', icon:'⌸', desc:'Sort a messy batch of files into tidy folders (ZIP).' },

    { name:'Resume Maker', href:'resume.html', group:'Career & Utility', icon:'📄', tag:'ATS', desc:'ATS-friendly resume builder with live preview.' },
    { name:'Marriage Biodata', href:'biodata.html', group:'Career & Utility', icon:'⚭', desc:'Traditional biodata with photo, ready to print.' },
    { name:'Typing Master', href:'typing.html', group:'Career & Utility', icon:'⌨', tag:'FREE', desc:'English + Hindi typing test with WPM and accuracy.' },
    { name:'Mock Test', href:'mock-test.html', group:'Career & Utility', icon:'✓', desc:'Timed objective quiz with instant scoring.' },
    { name:'Age Calculator', href:'age-calculator.html', group:'Career & Utility', icon:'⏳', desc:'Exact age in years, months, days and next birthday.' },
    { name:'Calendar Maker', href:'calendar-maker.html', group:'Career & Utility', icon:'▤', desc:'Year / month calendar with notes, print ready.' },
    { name:'Animated Invites', href:'invites.html', group:'Career & Utility', icon:'✦', desc:'Wedding / birthday animated invite cards.' },
    { name:'AI Prompt Library', href:'ai-prompts.html', group:'Career & Utility', icon:'✧', tag:'AI', desc:'Ready-to-use AI image prompt collection.' },
    { name:'Templates', href:'templates.html', group:'Career & Utility', icon:'◫', desc:'Printable document templates in one click.' },

    { name:'Passport Photo', href:'passport.html', group:'Image & Photo', icon:'👤', tag:'HOT', desc:'Passport size photo sheet on A4 / 4x6 with DPI control.' },
    { name:'Image Compressor', href:'image-compress.html', group:'Image & Photo', icon:'⇲', desc:'Compress MB to KB with a target size.' },
    { name:'Image Converter', href:'image-convert.html', group:'Image & Photo', icon:'⇄', desc:'PNG ⇄ JPG ⇄ WEBP batch converter.' },
    { name:'Background Remover', href:'bg-remove.html', group:'Image & Photo', icon:'◐', desc:'Remove plain/studio backgrounds locally in-browser.' },
    { name:'Meta Glasses EXIF', href:'meta-glasses.html', group:'Image & Photo', icon:'◎', tag:'NEW', desc:'Inject smart-glasses EXIF for the 3D spin effect.' },
    { name:'Text Repeater', href:'text-repeat.html', group:'Image & Photo', icon:'≡', desc:'Repeat any text or emoji N times instantly.' },

    { name:'Portal Services', href:'portal-services.html', group:'Services', icon:'⚑', desc:'Aadhaar, PAN, Voter, Ayushman, DL, RC official links.' },
    { name:'Blog & Guides', href:'blog.html', group:'Services', icon:'✍', desc:'Step-by-step how-to guides for our tools.' }
  ];

  /* ---------------- Header ---------------- */
  function headerHTML() {
    var here = (location.pathname.split('/').pop() || 'index.html').toLowerCase();
    function link(href, label) {
      var active = (here === href) ? ' class="active"' : '';
      return '<a href="' + href + '"' + active + '>' + label + '</a>';
    }
    return '' +
      '<div class="nav-inner">' +
        '<a class="brand" href="index.html" aria-label="ShadowxCSC home">' +
          '<span class="brand-mark">SX</span>' +
          '<span>Shadowx<span style="color:var(--brand)">CSC</span><small>Tools · Services · Free</small></span>' +
        '</a>' +
        '<button class="nav-toggle" id="navToggle" aria-label="Toggle menu"><span></span><span></span><span></span></button>' +
        '<nav class="nav-links" id="navLinks">' +
          link('index.html', 'Home') +
          link('tools.html', 'All Tools') +
          link('pdf-editor.html', 'PDF Tools') +
          link('image-compress.html', 'Image Tools') +
          link('resume.html', 'Resume') +
          link('typing.html', 'Typing') +
          link('portal-services.html', 'Portal Services') +
          link('blog.html', 'Blog') +
          '<a class="btn btn-sm nav-cta" href="tools.html">Start Free →</a>' +
        '</nav>' +
      '</div>';
  }

  /* ---------------- Footer ---------------- */
  function footerHTML() {
    var year = new Date().getFullYear();
    var col = function (title, items) {
      return '<div><h4>' + title + '</h4>' + items.map(function (i) {
        return '<a href="' + i[1] + '">' + i[0] + '</a>';
      }).join('') + '</div>';
    };
    return '' +
      '<div class="container">' +
        '<div class="footer-grid">' +
          '<div>' +
            '<a class="brand" href="index.html"><span class="brand-mark">SX</span>' +
            '<span>Shadowx<span style="color:#a78bfa">CSC</span><small>Tools · Services · Free</small></span></a>' +
            '<p style="margin-top:.8rem;max-width:34ch;color:#a99cd6;font-size:.86rem">' +
            'Premium-quality document, image and career tools for students, CSC operators, job seekers and small businesses — always free, always private.</p>' +
            '<div class="footer-badges"><span>100% Browser Side</span><span>No Sign-up</span><span>No Watermark</span></div>' +
          '</div>' +
          col('Popular Tools', [
            ['PDF Editor', 'pdf-editor.html'], ['PDF Compressor', 'pdf-compress.html'],
            ['Passport Photo', 'passport.html'], ['Resume Maker', 'resume.html'],
            ['Image Compressor', 'image-compress.html'], ['QR Generator', 'qr.html']
          ]) +
          col('Document Tools', [
            ['Letterhead Maker', 'letterhead.html'], ['Invoice Generator', 'invoice.html'],
            ['ID Card Maker', 'idcard.html'], ['Marriage Biodata', 'biodata.html'],
            ['Calendar Maker', 'calendar-maker.html'], ['Auto Crop A4', 'auto-crop.html']
          ]) +
          col('Company', [
            ['About Us', 'about.html'], ['Contact', 'contact.html'],
            ['Privacy Policy', 'privacy.html'], ['Terms of Use', 'terms.html'],
            ['Disclaimer', 'disclaimer.html'], ['Portal Services', 'portal-services.html']
          ]) +
        '</div>' +
        '<div class="footer-bottom">' +
          '<span>ShadowxCSC · All rights reserved · Made in India 🇮🇳</span>' +
          '<span>Not affiliated with UIDAI, NSDL, NVSP, Parivahan or any Government body.</span>' +
        '</div>' +
        '<div class="footer-credit">© ' + year + ' <b>God<span class="credit-x">X</span>Shadow</b> — by Krishna UPX61</div>' +
      '</div>';
  }

  /* ---------------- Toasts ---------------- */
  function toast(msg, type) {
    var wrap = document.getElementById('toast-wrap');
    if (!wrap) { wrap = document.createElement('div'); wrap.id = 'toast-wrap'; document.body.appendChild(wrap); }
    var el = document.createElement('div');
    el.className = 'toast' + (type ? ' ' + type : '');
    el.textContent = msg;
    wrap.appendChild(el);
    setTimeout(function () { el.style.opacity = '0'; el.style.transform = 'translateY(6px)'; el.style.transition = '.25s'; }, 2600);
    setTimeout(function () { el.remove(); }, 3000);
  }

  /* ---------------- Helpers ---------------- */
  function download(blobOrUrl, filename) {
    var a = document.createElement('a');
    if (typeof blobOrUrl === 'string') { a.href = blobOrUrl; }
    else { a.href = URL.createObjectURL(blobOrUrl); }
    a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    if (typeof blobOrUrl !== 'string') setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000);
  }
  function fmtBytes(b) {
    if (b < 1024) return b + ' B';
    if (b < 1048576) return (b / 1024).toFixed(1) + ' KB';
    return (b / 1048576).toFixed(2) + ' MB';
  }
  function esc(s) {
    return String(s == null ? '' : s).replace(/[&<>"']/g, function (c) {
      return ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[c];
    });
  }
  function readFile(file, as) {
    return new Promise(function (res, rej) {
      var r = new FileReader();
      r.onload = function () { res(r.result); };
      r.onerror = rej;
      if (as === 'dataURL') r.readAsDataURL(file);
      else if (as === 'arrayBuffer') r.readAsArrayBuffer(file);
      else r.readAsText(file);
    });
  }
  function loadImage(src) {
    return new Promise(function (res, rej) {
      var img = new Image();
      img.onload = function () { res(img); };
      img.onerror = rej;
      img.src = src;
    });
  }
  /* Counter animation for stats */
  function animateCounters(scope) {
    (scope || document).querySelectorAll('[data-count]').forEach(function (el) {
      var target = parseInt(el.getAttribute('data-count'), 10) || 0;
      var suffix = el.getAttribute('data-suffix') || '';
      var start = null, dur = 1400;
      function step(t) {
        if (!start) start = t;
        var p = Math.min((t - start) / dur, 1);
        var eased = 1 - Math.pow(1 - p, 3);
        el.textContent = Math.round(target * eased).toLocaleString('en-IN') + suffix;
        if (p < 1) requestAnimationFrame(step);
      }
      requestAnimationFrame(step);
    });
  }
  /* Generic search box → filtered list */
  window.sxFilterTools = function (input, container, opts) {
    opts = opts || {};
    var q = input.value.trim().toLowerCase();
    var cards = container.querySelectorAll('[data-name]');
    var shown = 0;
    cards.forEach(function (c) {
      var hay = (c.getAttribute('data-name') + ' ' + (c.getAttribute('data-keywords') || '')).toLowerCase();
      var hit = !q || hay.indexOf(q) > -1;
      c.style.display = hit ? '' : 'none';
      if (hit) shown++;
    });
    var empty = document.getElementById(opts.emptyId || 'emptyState');
    if (empty) empty.style.display = shown ? 'none' : 'block';
    container.querySelectorAll('[data-group-block]').forEach(function (block) {
      var visible = block.querySelectorAll('[data-name]:not([style*="display: none"])').length;
      block.style.display = visible ? '' : 'none';
    });
  };

  /* ---------------- Boot ---------------- */
  document.addEventListener('DOMContentLoaded', function () {
    var h = document.getElementById('site-header');
    if (h) { h.className = 'site-nav'; h.innerHTML = headerHTML(); }
    var f = document.getElementById('site-footer');
    if (f) { f.className = 'site-footer'; f.innerHTML = footerHTML(); }

    var toggle = document.getElementById('navToggle');
    if (toggle) toggle.addEventListener('click', function () {
      document.getElementById('navLinks').classList.toggle('open');
    });

    /* hero quick search */
    var q = document.getElementById('toolSearch');
    if (q) {
      var box = document.getElementById('toolSearchResults');
      function render() {
        var term = q.value.trim().toLowerCase();
        if (!term) { box.classList.remove('show'); box.innerHTML = ''; return; }
        var hits = window.SX_TOOLS.filter(function (t) {
          return (t.name + ' ' + t.group + ' ' + t.desc).toLowerCase().indexOf(term) > -1;
        }).slice(0, 8);
        box.innerHTML = hits.length
          ? hits.map(function (t) {
              return '<a href="' + t.href + '"><span>' + esc(t.name) + '</span><em>' + esc(t.group) + '</em></a>';
            }).join('')
          : '<div class="empty">No tool matched “' + esc(q.value) + '”. Try “pdf”, “photo”, “resume”.</div>';
        box.classList.add('show');
      }
      q.addEventListener('input', render);
      q.addEventListener('focus', render);
      document.addEventListener('click', function (e) {
        if (!e.target.closest('.search-wrap')) box.classList.remove('show');
      });
    }

    animateCounters();

    var y = document.getElementById('year');
    if (y) y.textContent = new Date().getFullYear();
  });

  /* ---------------- Exports ---------------- */
  window.SX = { toast: toast, download: download, fmtBytes: fmtBytes, esc: esc, readFile: readFile, loadImage: loadImage };
})();
