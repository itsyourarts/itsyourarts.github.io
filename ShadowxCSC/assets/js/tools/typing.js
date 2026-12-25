/* Typing master — passage render, key tracking, WPM & accuracy */
(function () {
  'use strict';

  var PASSAGES = {
    en: {
      easy: [
        'A good day starts with a clean desk and a short list. Keep the list small, finish one thing at a time, and stop when the work is done.',
        'The shop opens at nine. We count the cash, check the stock, and write down what is short before the first customer walks in.',
        'Type slowly and look at the screen, not at your hands. Speed comes on its own when your fingers stop guessing where the next key is.'
      ],
      normal: [
        'Learning to type well is less about speed and more about rhythm. When your fingers move in a steady pattern, the words arrive without effort, and your mistakes drop on their own.',
        'Every government form asks for the same details in a slightly different order. Keep one clean copy of your name, address and qualification marks, and you will never have to hunt for them again.',
        'A resume is read twice: once by software looking for keywords, and once by a person looking for reasons to say yes. Write for both readers and keep the layout honest and simple.'
      ],
      hard: [
        'Invoice #INV-2026/118 dated 24-12-2026 totals Rs. 12,480.50 (incl. 18% GST); payment is due within 15 days, i.e. by 08-01-2027 per clause 4(b) of the agreement.',
        'The candidate scored 78/100 in Part-II, with 92% attendance between June 2025 and March 2026; her Roll No. was UP-24-5591/A, declared on 14.08.2026 at 11:30 a.m.',
        'Verify: Aadhaar (12 digits), PAN (ABCDE1234F), IFSC (HDFC0001234), GSTIN (09ABCDE1234F1Z5) — cross-check each field before you press "Submit" once, and only once.'
      ]
    },
    hi: {
      easy: [
        'अच्छा काम करने के लिए मन शांत होना चाहिए। सुबह जल्दी उठो, अपना काम तय करो और एक समय में एक ही काम पूरा करो।',
        'दुकान सुबह नौ बजे खुलती है। पहले गल्ला गिनो, सामान देखो और जो कम है उसे बही में लिख लो।',
        'टाइपिंग धीरे सीखो और स्क्रीन देखो। जब अंगुलियाँ सही जगह जान जाती हैं, तो गति अपने आप बढ़ जाती है।'
      ],
      normal: [
        'हिन्दी टाइपिंग सीखने का सबसे अच्छा तरीका है रोज़ थोड़ा अभ्यास करना। पहले धीरे टाइप करो, गलती कम करो और फिर गति बढ़ाओ।',
        'सरकारी फॉर्म में हर जगह आपका नाम, पता और योग्यता मांगी जाती है। इनकी एक साफ कॉपी अपने पास रखो ताकि हर बार ढूंढना न पड़े।',
        'बायोडाटा दो बार पढ़ा जाता है। पहले सॉफ्टवेयर कीमती शब्द ढूंढता है और फिर इंसान देखता है कि हाँ क्यों कहें। दोनों के लिए साफ लिखो।'
      ],
      hard: [
        'बिल संख्या INV-2026/118 दिनांक 24-12-2026 कुल रु. 12,480.50 (18% जीएसटी सहित); भुगतान 15 दिन में अर्थात 08-01-2027 तक अनिवार्य है।',
        'उम्मीदवार ने भाग-2 में 100 में से 78 अंक पाए तथा जून 2025 से मार्च 2026 तक 92% उपस्थिति रही; रोल नंबर UP-24-5591/A था।',
        'जाँच करें: आधार (12 अंक), पैन (ABCDE1234F), आईएफएससी (HDFC0001234), जीएसटीआईएन (09ABCDE1234F1Z5) — हर जानकारी भरने के बाद एक बार सब देख लें।'
      ]
    }
  };

  var el = {
    passage: document.getElementById('passage'), hidden: document.getElementById('hidden'),
    lang: document.getElementById('lang'), dur: document.getElementById('dur'), diff: document.getElementById('diff'),
    start: document.getElementById('start'), restart: document.getElementById('restart'),
    sWpm: document.getElementById('sWpm'), sAcc: document.getElementById('sAcc'), sErr: document.getElementById('sErr'),
    sTime: document.getElementById('sTime'), sChars: document.getElementById('sChars'),
    resultCard: document.getElementById('resultCard'), rWpm: document.getElementById('rWpm'), rNet: document.getElementById('rNet'),
    rAcc: document.getElementById('rAcc'), rErr: document.getElementById('rErr'), rMsg: document.getElementById('rMsg'),
    kbd: document.getElementById('kbd'), status: document.getElementById('status')
  };

  var ROWS = ['qwertyuiop', 'asdfghjkl', 'zxcvbnm'];
  el.kbd.innerHTML = ROWS.map(function (row) {
    return '<div style="display:flex;gap:.3rem">' + row.split('').map(function (k) {
      return '<span class="kbd" data-k="' + k + '">' + k.toUpperCase() + '</span>';
    }).join('') + '</div>';
  }).join('') + '<div style="display:flex;gap:.3rem;margin-top:.3rem"><span class="kbd" style="min-width:140px">space</span></div>';

  var state = { running: false, text: '', typed: '', startTime: 0, timer: null, limit: 120 };

  function pickPassage() {
    var lang = el.lang.value, diff = el.diff.value;
    var list = PASSAGES[lang][diff];
    return list[Math.floor(Math.random() * list.length)];
  }

  function paint() {
    var text = state.text, typed = state.typed;
    var html = '';
    for (var i = 0; i < text.length; i++) {
      var ch = text[i].replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
      if (i < typed.length) {
        html += '<span class="' + (typed[i] === text[i] ? 'correct' : 'wrong') + '">' + ch + '</span>';
      } else if (i === typed.length) {
        html += '<span class="cursor">' + ch + '</span>';
      } else {
        html += ch;
      }
    }
    el.passage.innerHTML = html;
  }

  function stats() {
    var elapsed = state.running ? (Date.now() - state.startTime) / 1000 : state.endElapsed || 0;
    var typed = state.typed.length;
    var errors = 0;
    for (var i = 0; i < typed; i++) if (state.typed[i] !== state.text[i]) errors++;
    var minutes = Math.max(elapsed / 60, 1 / 60);
    var gross = (typed / 5) / minutes;
    var net = (Math.max(0, typed - errors) / 5) / minutes;
    var acc = typed ? Math.max(0, Math.round((typed - errors) / typed * 100)) : 100;
    el.sWpm.textContent = Math.round(gross);
    el.sAcc.textContent = acc + '%';
    el.sErr.textContent = errors;
    el.sTime.textContent = Math.round(elapsed) + 's';
    el.sChars.textContent = typed;
    return { gross: Math.round(gross), net: Math.round(net), acc: acc, errors: errors, elapsed: elapsed };
  }

  function finish() {
    state.running = false;
    clearInterval(state.timer);
    state.endElapsed = (Date.now() - state.startTime) / 1000;
    var s = stats();
    el.resultCard.classList.add('show');
    el.rWpm.textContent = s.gross;
    el.rNet.textContent = s.net;
    el.rAcc.textContent = s.acc + '%';
    el.rErr.textContent = s.errors;
    var verdict = s.net >= 45 ? 'Excellent — that is faster than most clerk-level requirements.'
      : s.net >= 30 ? 'Good — comfortably above the usual 25–30 WPM cut-off.'
      : s.net >= 18 ? 'Fair. Slow down slightly and accuracy will lift your net speed.'
      : 'Keep practising daily for 15 minutes; consistency beats long sessions.';
    el.rMsg.textContent = 'You typed ' + state.typed.length + ' characters in ' + Math.round(s.elapsed) + 's. ' + verdict;
    el.status.textContent = 'Finished';
    el.status.className = 'status ok';
    el.hidden.blur();
  }

  function start() {
    state.text = pickPassage();
    state.typed = '';
    state.running = true;
    state.startTime = Date.now();
    state.endElapsed = 0;
    state.limit = parseInt(el.dur.value, 10);
    el.resultCard.classList.remove('show');
    paint();
    stats();
    el.hidden.value = '';
    el.hidden.focus();
    el.status.textContent = 'Typing… timer running';
    el.status.className = 'status';
    clearInterval(state.timer);
    state.timer = setInterval(function () {
      var s = stats();
      if (state.limit > 0 && s.elapsed >= state.limit) finish();
      if (state.typed.length >= state.text.length) finish();
    }, 200);
  }

  el.start.addEventListener('click', start);
  el.restart.addEventListener('click', start);
  el.passage.addEventListener('click', function () { if (state.running) el.hidden.focus(); });

  el.hidden.addEventListener('input', function () {
    if (!state.running) return;
    state.typed = el.hidden.value.replace(/\n/g, ' ');
    if (state.typed.length > state.text.length) state.typed = state.typed.slice(0, state.text.length);
    paint();
    stats();
    var last = state.typed[state.typed.length - 1] || '';
    el.kbd.querySelectorAll('.kbd').forEach(function (k) {
      k.classList.toggle('active', k.dataset.k === last.toLowerCase());
    });
  });

  el.passage.textContent = 'Press “Start typing test” to load a passage.';
})();
