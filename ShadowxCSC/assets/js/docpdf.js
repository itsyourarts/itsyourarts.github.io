/* Shared: turn a printable HTML element into a crisp A4/A5 PDF or PNG
   Requires html2canvas.min.js + jspdf.umd.min.js to be loaded first. */
(function () {
  'use strict';

  var SIZES = { a4: [210, 297], a5: [148, 210], letter: [216, 279], '4x6': [101.6, 152.4] };

  async function toCanvas(node, scale) {
    return html2canvas(node, {
      scale: scale || 2,
      useCORS: true,
      backgroundColor: '#ffffff',
      logging: false,
      windowWidth: node.scrollWidth,
      windowHeight: node.scrollHeight
    });
  }

  async function toPdf(node, filename, paper, opts) {
    opts = opts || {};
    var jsPDF = window.jspdf.jsPDF;
    var size = SIZES[paper || 'a4'];
    var canvas = await toCanvas(node, opts.scale || 2);
    var pdf = new jsPDF({ unit: 'mm', format: size, orientation: size[0] > size[1] ? 'landscape' : 'portrait', compress: true });
    var pw = size[0], ph = size[1];
    var margin = opts.margin === undefined ? 0 : opts.margin;

    var usableW = pw - margin * 2;
    var ratio = canvas.height / canvas.width;
    var imgW = usableW;
    var imgH = imgW * ratio;
    var usableH = ph - margin * 2;

    if (opts.singlePage !== false && imgH > usableH) {
      /* shrink to fit one page */
      imgH = usableH;
      imgW = imgH / ratio;
    }

    var data = canvas.toDataURL('image/jpeg', 0.95);
    if (opts.singlePage === false && imgH > usableH) {
      /* slice long content across pages */
      var pageCanvasH = canvas.width * (usableH / usableW);
      var y = 0, page = 0;
      while (y < canvas.height) {
        var sliceH = Math.min(pageCanvasH, canvas.height - y);
        var c = document.createElement('canvas');
        c.width = canvas.width; c.height = sliceH;
        c.getContext('2d').drawImage(canvas, 0, y, canvas.width, sliceH, 0, 0, canvas.width, sliceH);
        if (page > 0) pdf.addPage(size, orientation);
        pdf.addImage(c.toDataURL('image/jpeg', 0.95), 'JPEG', margin, margin, usableW, sliceH * (usableW / canvas.width));
        y += sliceH; page++;
      }
    } else {
      pdf.addImage(data, 'JPEG', margin + (usableW - imgW) / 2, margin, imgW, imgH);
    }

    var blob = pdf.output('blob');
    SX.download(blob, filename || 'shadowxcsc-document.pdf');
    return blob;
  }

  async function toPng(node, filename, opts) {
    var canvas = await toCanvas(node, (opts && opts.scale) || 2);
    return new Promise(function (res) {
      canvas.toBlob(function (blob) {
        SX.download(blob, filename || 'shadowxcsc-document.png');
        res(blob);
      }, 'image/png');
    });
  }

  window.SXDoc = { toPdf: toPdf, toPng: toPng, toCanvas: toCanvas, SIZES: SIZES };
})();
