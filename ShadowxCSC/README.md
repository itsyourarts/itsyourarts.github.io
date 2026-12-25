# ShadowxCSC — free browser tools + CSC portal links

A completely static toolbox website: 26 working tools and 37 pages, no backend, no database,
no build step. Every file is processed **inside the visitor's browser** — nothing is uploaded anywhere.

Live demo structure: `index.html` is the homepage.

## What's inside

- **PDF** — editor (merge / reorder / rotate / delete / split), compressor with a target KB, PDF → JPG/PNG, PDF → text
- **Documents** — letterhead maker, GST invoice generator, ID card maker (QR + barcode), marriage biodata, calendar maker, ID auto-crop to A4, file organizer (ZIP), 8 printable templates
- **Images** — passport photo sheets (35×45 / 51×51 mm, A4 / 4×6, 300 DPI), image compressor (MB → KB), batch image converter, background remover, Meta-glasses EXIF writer, text repeater
- **Career** — ATS-friendly resume maker (real text PDF), typing master (English + Hindi, WPM + accuracy), timed mock test, age calculator, animated invitation cards, AI prompt library
- **Extras** — QR + Code-128 generator, directory of official Aadhaar / PAN / Voter / Ayushman / DL / RC links, blog guides, a complete legal page set

## Tech

Plain HTML, CSS and JavaScript. Libraries are bundled in `assets/vendor/` (not loaded from a CDN),
so the site keeps working offline and behind restrictive networks:

`pdf-lib` · `pdf.js` · `jsPDF` · `html2canvas` · `JSZip` · `JsBarcode` · `qrcode-generator` · `Cropper.js`

## Run locally

```bash
# any static server works
python3 -m http.server 8080
# open http://localhost:8080
```

## Deploy on GitHub Pages

1. Push this folder to a repository.
2. **Settings → Pages → Source: Deploy from a branch → Branch: `main` / root → Save.**
3. The site appears at `https://<username>.github.io/<repo>/` in about a minute.

`.nojekyll` is included, so no Jekyll processing is needed and all asset paths stay untouched.
All internal links are relative, so the site works at a domain root *and* in a sub-folder.

## Customisation

| Change | File |
|---|---|
| Brand colours | `assets/css/app.css` → `:root` (`--brand`, `--brand-2`, `--accent`) |
| Logo | `assets/img/logo.svg` |
| Nav links & tool registry (powers search + directory) | `assets/js/app.js` → `SX_TOOLS`, `headerHTML()` |
| Footer credit | `assets/js/app.js` → `footerHTML()` |
| Ads | the `.ad-slot` divs in each page |
| Domain in SEO tags | `sitemap.xml`, `robots.txt`, `<link rel="canonical">` in each page |

## Disclaimer

Independent website. Not affiliated with UIDAI, NSDL/Protean, the Election Commission of India,
the National Health Authority, Parivahan, ServicePlus or any Government body. Portal pages only link
to official Government websites; no Government service is offered or charged for here.

---

© 2026 **GodXShadow** — by Krishna UPX61
