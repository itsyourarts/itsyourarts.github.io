/* ATS-friendly resume maker — live HTML preview + real text PDF via jsPDF */
(function () {
  'use strict';

  var expData = [
    { title: 'Senior Accounts Executive', org: 'Sunrise Traders Pvt Ltd', from: 'Jun 2023', to: 'Present', loc: 'Lucknow', points: 'Handle monthly GST returns (GSTR-1, 3B) for 4 group companies\nReconcile 30+ bank accounts and clear vendor ageing above 60 days\nBuilt Excel MIS dashboard used by management for pricing decisions' },
    { title: 'Accounts Assistant', org: 'Mehta & Associates (CA Firm)', from: 'Jul 2021', to: 'May 2023', loc: 'Kanpur', points: 'Prepared TDS returns and Form 16 for 180 clients\nAssisted in statutory audit documentation and stock verification' }
  ];
  var eduData = [
    { degree: 'B.Com (Hons.)', org: 'University of Lucknow', year: '2018 – 2021', score: '72%' },
    { degree: 'Senior Secondary (Commerce)', org: 'UP Board', year: '2018', score: '81%' }
  ];

  var el = {
    root: document.getElementById('resume'), tpl: document.getElementById('tpl'),
    expList: document.getElementById('expList'), eduList: document.getElementById('eduList'),
    atsResult: document.getElementById('atsResult'), pageInfo: document.getElementById('pageInfo')
  };

  function v(id) { var n = document.getElementById(id); return n ? n.value : ''; }

  /* ---------------- editors ---------------- */
  function renderEditors() {
    el.expList.innerHTML = expData.map(function (e, i) {
      return '<div class="exp-item" data-i="' + i + '">' +
        '<button class="del" data-del-exp="' + i + '">✕</button>' +
        '<div class="row"><div class="field"><label>Job title</label><input data-exp="title" data-i="' + i + '" value="' + SX.esc(e.title) + '"></div>' +
        '<div class="field"><label>Company</label><input data-exp="org" data-i="' + i + '" value="' + SX.esc(e.org) + '"></div></div>' +
        '<div class="row-3"><div class="field"><label>From</label><input data-exp="from" data-i="' + i + '" value="' + SX.esc(e.from) + '"></div>' +
        '<div class="field"><label>To</label><input data-exp="to" data-i="' + i + '" value="' + SX.esc(e.to) + '"></div>' +
        '<div class="field"><label>Location</label><input data-exp="loc" data-i="' + i + '" value="' + SX.esc(e.loc) + '"></div></div>' +
        '<div class="field"><label>Key points (one per line)</label><textarea data-exp="points" data-i="' + i + '" rows="3">' + SX.esc(e.points) + '</textarea></div>' +
        '</div>';
    }).join('');

    el.eduList.innerHTML = eduData.map(function (e, i) {
      return '<div class="exp-item"><button class="del" data-del-edu="' + i + '">✕</button>' +
        '<div class="row"><div class="field"><label>Degree</label><input data-edu="degree" data-i="' + i + '" value="' + SX.esc(e.degree) + '"></div>' +
        '<div class="field"><label>Institute / board</label><input data-edu="org" data-i="' + i + '" value="' + SX.esc(e.org) + '"></div></div>' +
        '<div class="row"><div class="field"><label>Year</label><input data-edu="year" data-i="' + i + '" value="' + SX.esc(e.year) + '"></div>' +
        '<div class="field"><label>Score</label><input data-edu="score" data-i="' + i + '" value="' + SX.esc(e.score) + '"></div></div></div>';
    }).join('');
  }

  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.exp) {
      expData[+t.dataset.i][t.dataset.exp] = t.value; render();
    } else if (t.dataset.edu) {
      eduData[+t.dataset.i][t.dataset.edu] = t.value; render();
    } else {
      render();
    }
  });
  document.addEventListener('click', function (e) {
    if (e.target.dataset.delExp !== undefined) {
      expData.splice(+e.target.dataset.delExp, 1); renderEditors(); render();
    }
    if (e.target.dataset.delEdu !== undefined) {
      eduData.splice(+e.target.dataset.delEdu, 1); renderEditors(); render();
    }
  });

  document.getElementById('addExp').addEventListener('click', function () {
    expData.unshift({ title: '', org: '', from: '', to: '', loc: '', points: '' });
    renderEditors(); render();
  });
  document.getElementById('addEdu').addEventListener('click', function () {
    eduData.unshift({ degree: '', org: '', year: '', score: '' });
    renderEditors(); render();
  });

  /* ---------------- preview ---------------- */
  function headerBlock() {
    return '<h1>' + SX.esc(v('r_name') || 'Your Name') + '</h1>' +
      '<div class="role">' + SX.esc(v('r_role')) + '</div>' +
      '<div class="contact">' +
        (v('r_phone') ? '<span>📞 ' + SX.esc(v('r_phone')) + '</span>' : '') +
        (v('r_email') ? '<span>✉ ' + SX.esc(v('r_email')) + '</span>' : '') +
        (v('r_city') ? '<span>📍 ' + SX.esc(v('r_city')) + '</span>' : '') +
        (v('r_link') ? '<span>🔗 ' + SX.esc(v('r_link')) + '</span>' : '') +
      '</div>';
  }

  function experienceBlock() {
    if (!expData.length) return '';
    return '<div class="sec"><h2>Work Experience</h2>' + expData.map(function (e) {
      var pts = (e.points || '').split('\n').filter(function (p) { return p.trim(); });
      return '<div class="job"><div class="top"><b>' + SX.esc(e.title) + (e.org ? ' — ' + SX.esc(e.org) : '') + '</b>' +
        '<span>' + SX.esc([e.from, e.to].filter(Boolean).join(' – ')) + '</span></div>' +
        (e.loc ? '<div class="sub">' + SX.esc(e.loc) + '</div>' : '') +
        (pts.length ? '<ul>' + pts.map(function (p) { return '<li>' + SX.esc(p.trim()) + '</li>'; }).join('') + '</ul>' : '') +
        '</div>';
    }).join('') + '</div>';
  }

  function educationBlock() {
    if (!eduData.length) return '';
    return '<div class="sec"><h2>Education</h2>' + eduData.map(function (e) {
      return '<div class="job"><div class="top"><b>' + SX.esc(e.degree) + '</b><span>' + SX.esc(e.year) + '</span></div>' +
        '<div class="sub">' + SX.esc(e.org) + (e.score ? ' · ' + SX.esc(e.score) : '') + '</div></div>';
    }).join('') + '</div>';
  }

  function skillsBlock() {
    var skills = v('r_skills').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (!skills.length) return '';
    return '<div class="sec"><h2>Skills</h2><div class="skills">' +
      skills.map(function (s) { return '<span>' + SX.esc(s) + '</span>'; }).join('') + '</div></div>';
  }

  function extraBlock() {
    var certs = v('r_certs').split('\n').filter(function (c) { return c.trim(); });
    var langs = v('r_langs').trim();
    if (!certs.length && !langs) return '';
    return '<div class="sec"><h2>' + (certs.length ? 'Certifications &amp; Achievements' : 'Languages') + '</h2>' +
      (certs.length ? '<ul>' + certs.map(function (c) { return '<li>' + SX.esc(c.trim()) + '</li>'; }).join('') + '</ul>' : '') +
      (langs ? '<p style="margin:6px 0 0"><b>Languages:</b> ' + SX.esc(langs) + '</p>' : '') + '</div>';
  }

  function summaryBlock() {
    return v('r_summary').trim() ? '<div class="sec"><h2>Profile</h2><p style="margin:0">' + SX.esc(v('r_summary')) + '</p></div>' : '';
  }

  function render() {
    var tpl = el.tpl.value;
    el.root.className = 'rz tpl-' + tpl;
    if (tpl === 'side') {
      el.root.innerHTML =
        '<div class="side">' + headerBlock() + skillsBlock() + extraBlock() + '</div>' +
        '<div class="main">' + summaryBlock() + experienceBlock() + educationBlock() + '</div>';
    } else {
      el.root.innerHTML = headerBlock() + summaryBlock() + experienceBlock() + educationBlock() + skillsBlock() + extraBlock();
    }
    var words = el.root.innerText.trim().split(/\s+/).length;
    el.pageInfo.textContent = words + ' words · ATS-safe text layout';
  }
  el.tpl.addEventListener('change', render);

  /* ---------------- ATS check ---------------- */
  document.getElementById('atsCheck').addEventListener('click', function () {
    var text = el.root.innerText.toLowerCase();
    var issues = [];
    var words = el.root.innerText.trim().split(/\s+/).length;
    if (words < 180) issues.push('Content is thin (' + words + ' words). Aim for 300–600.');
    if (!/[\w.+-]+@[\w-]+\.[\w.]+/.test(text)) issues.push('No email address found.');
    if (!/\d{5}/.test(text.replace(/\s/g, ''))) issues.push('No phone number detected.');
    if (!/experience|employment/.test(text)) issues.push('Add a clear “Work Experience” heading.');
    if (!/education/.test(text)) issues.push('Add an “Education” section.');
    if (!/skill/.test(text)) issues.push('Add a “Skills” section with keywords from the job ad.');
    if (/\t|\|/.test(text)) issues.push('Table-like characters detected — plain bullets parse better.');
    var score = Math.max(0, 100 - issues.length * 14);
    el.atsResult.className = 'status ' + (issues.length ? '' : 'ok');
    el.atsResult.innerHTML = '<b>ATS score: ' + score + '/100</b>' +
      (issues.length ? '<br>' + issues.map(function (i) { return '• ' + i; }).join('<br>') : '<br>Looks clean — keywords and sections are all readable.');
  });

  /* ---------------- PDF export (real text) ---------------- */
  document.getElementById('dlPdf').addEventListener('click', function () {
    var jsPDF = window.jspdf.jsPDF;
    var doc = new jsPDF({ unit: 'pt', format: 'a4' });
    var M = 46, W = 595 - M * 2, y = 56;
    var ink = [17, 24, 39], brand = [109, 40, 217], muted = [90, 100, 120];

    function set(color, size, style) {
      doc.setTextColor(color[0], color[1], color[2]);
      doc.setFont('helvetica', style || 'normal');
      doc.setFontSize(size);
    }
    function wrapText(text, size, style, color, indent) {
      set(color, size, style);
      var lines = doc.splitTextToSize(text, W - (indent || 0));
      lines.forEach(function (line) {
        if (y > 800) { doc.addPage(); M = 46; y = 56; }
        doc.text(line, M + (indent || 0), y);
        y += size * 1.35;
      });
    }
    function section(title) {
      y += 8;
      if (y > 780) { doc.addPage(); y = 56; }
      set(brand, 10.5, 'bold');
      doc.text(title.toUpperCase(), M, y);
      y += 5;
      doc.setDrawColor(225, 228, 235); doc.setLineWidth(0.8);
      doc.line(M, y, M + W, y);
      y += 14;
    }

    /* header */
    set(ink, 21, 'bold'); doc.text(v('r_name') || 'Your Name', M, y); y += 18;
    if (v('r_role')) { set(brand, 11.5, 'bold'); doc.text(v('r_role'), M, y); y += 15; }
    set(muted, 9.5, 'normal');
    var contact = [v('r_phone'), v('r_email'), v('r_city'), v('r_link')].filter(Boolean).join('  |  ');
    doc.text(contact, M, y); y += 8;

    if (v('r_summary').trim()) {
      section('Profile');
      wrapText(v('r_summary').trim(), 10, 'normal', [40, 48, 62]);
    }

    if (expData.length) {
      section('Work Experience');
      expData.forEach(function (e) {
        if (y > 780) { doc.addPage(); y = 56; }
        set(ink, 10.5, 'bold');
        doc.text(e.title || '', M, y);
        set(muted, 9.5, 'normal');
        var dates = [e.from, e.to].filter(Boolean).join(' - ');
        if (dates) doc.text(dates, M + W - doc.getTextWidth(dates), y);
        y += 12;
        if (e.org) { set(muted, 9.5, 'italic'); doc.text(e.org + (e.loc ? ', ' + e.loc : ''), M, y); y += 12; }
        var pts = (e.points || '').split('\n').filter(function (p) { return p.trim(); });
        pts.forEach(function (p) {
          set([40, 48, 62], 10, 'normal');
          var lines = doc.splitTextToSize('• ' + p.trim(), W - 12);
          lines.forEach(function (ln, idx) {
            if (y > 800) { doc.addPage(); y = 56; }
            doc.text(ln, M + (idx === 0 ? 6 : 12), y); y += 13.5;
          });
        });
        y += 4;
      });
    }

    if (eduData.length) {
      section('Education');
      eduData.forEach(function (e) {
        if (y > 790) { doc.addPage(); y = 56; }
        set(ink, 10.5, 'bold'); doc.text(e.degree || '', M, y);
        set(muted, 9.5, 'normal'); doc.text(e.year || '', M + W - doc.getTextWidth(e.year || ''), y);
        y += 12;
        set(muted, 9.5, 'normal'); doc.text([e.org, e.score].filter(Boolean).join(' - '), M, y); y += 14;
      });
    }

    var skills = v('r_skills').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (skills.length) {
      section('Skills');
      wrapText(skills.join('  •  '), 10, 'normal', [40, 48, 62]);
    }

    var certs = v('r_certs').split('\n').filter(function (c) { return c.trim(); });
    if (certs.length) {
      section('Certifications & Achievements');
      certs.forEach(function (c) {
        set([40, 48, 62], 10, 'normal');
        doc.text('• ' + c.trim(), M + 4, y); y += 13.5;
        if (y > 800) { doc.addPage(); y = 56; }
      });
    }

    if (v('r_langs').trim()) {
      section('Languages');
      wrapText(v('r_langs').trim(), 10, 'normal', [40, 48, 62]);
    }

    var name = (v('r_name') || 'resume').replace(/[^a-z0-9]+/gi, '-').toLowerCase();
    doc.save('shadowxcsc-' + name + '-resume.pdf');
    SX.toast('Resume PDF downloaded', 'ok');
  });

  document.getElementById('printBtn').addEventListener('click', function () { window.print(); });

  renderEditors();
  render();
})();
