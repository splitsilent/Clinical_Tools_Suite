# Clinical Tools Suite

An offline desktop suite for occupational therapy. The app includes eight tools for date and time calculations, hand strength, the Nine-Hole Peg Test, QuickDASH, handwriting comparison, the Box and Block Test, range of motion, and developmental milestones.

## Run and verify

Use Node.js 24 and the committed lockfile.

```sh
npm ci
npm start
npm test
npx playwright install chromium
npm run test:web
npm run test:desktop
```

`npm run build:web` creates `dist/web`, the static version with bundled assets. Serve that directory over HTTP for local development or HTTPS when deployed. Chromium is used for browser tests. The desktop build provides an additional sandbox, network allowlist, and an in-memory session.

## Start a new patient session

Select **New patient / Clear session** to clear entered responses and dates, selected files, previews, and summaries across every tool. Pending handwriting analysis is canceled. Switching tools during analysis cancels the analysis and retains inputs for the current patient.

The app processes PDFs and images locally without writing patient files or results to disk. An explicit QuickDASH copy writes the score summary to the OS clipboard. The clipboard, its history and sync, saved source files, screenshots, crash data, and system-level storage policies are controlled by the OS or organization. No patient data is needed to report errors or run tests.

## Clinical references and scoring

| Tool | Method and reference |
| --- | --- |
| Date and age | Date-only Gregorian arithmetic. Adding months or years clamps to the last valid day of the target month. Completed months are counted from those clamped anniversaries. Weeks and days use elapsed calendar days. |
| Hand strength | Mean and SD by right or left hand, age, and sex. Mathiowetz et al. (1985), Tables 2–5, ages 20–94. The source used a Jamar dynamometer at handle position 2 and a B&L pinch gauge. [Original study](https://pubmed.ncbi.nlm.nih.gov/3970660/) |
| Nine-Hole Peg Test | Poole et al., Table 2, ages 4–19, dominant and nondominant. Grice et al., Tables 1–2, ages 21 and older, right and left on the commercial board. Reported means and SDs are descriptive. [Pediatric study](https://doi.org/10.1197/j.jht.2005.04.003) · [Adult study](https://doi.org/10.5014/ajot.57.5.570) |
| QuickDASH | Enter responses from the official questionnaire. The core needs at least 10 of 11 items and each optional module needs all four. The app displays the calculated scores. [Official scoring instructions](https://dash.iwh.on.ca/scoring-instructions) |
| Box and Block Test | Age is entered in completed years or decimal years and grouped by completed years. Enter 0–150 blocks transferred in 60 seconds. Estimated percentiles use the normal CDF applied to the study mean and SD. [Adult study](https://doi.org/10.5014/ajot.39.6.386) · [Pediatric study](https://doi.org/10.1177/000841748505200505) · [Pediatric table reproduction](https://www.sralab.org/rehabilitation-measures/box-and-block-test) |
| Range of motion | Compare with 0° neutral for elbow extension. Positive means degrees lacking, negative means hyperextension. Other motions report the measured arc. Available comparison values show the source, cohort and method in the result. [CDC measurement protocol](https://stacks.cdc.gov/view/cdc/153156) |
| Developmental milestones | Selected examples from each CDC checklist, with the younger published checkpoint used between checklist ages. Reflex timing is presented as descriptive reference information with source labels. [CDC milestones and screening schedule](https://www.cdc.gov/act-early/milestones/) |
| Handwriting | Visual comparison measures foreground differences. The glyph table lists how many glyphs were detected in each sample and which positions have no pair. Experimental OCR estimates content only when there are usable recognitions. Confirm glyph detection and OCR against the source image. |

Check that measurement devices, positioning, and samples match the source protocols before interpreting reference values. The records for the included data are under `src/clinical-data`. Handwriting comparisons are algorithmic and have no validated clinical cutoffs in this app.

## Package and review a release

`npm run package:desktop` builds a versioned desktop package for the host platform. For Windows x64, run Inno Setup’s `ISCC.exe /DAppVersion=1.1.0 packaging/windows.iss`, using the version from `package.json`. The validation workflow builds the Windows installer, exercises install, launch, reinstall, and uninstall, then uploads the installer and its SHA-256 checksum. Review Windows scaling, keyboard navigation, and an offline Windows run before publishing. When an earlier installer exists, test upgrading from that actual release.

The repository owner selects the project’s distribution license and any signing credentials. Third-party PDF.js notices are bundled with each build. Avoid including any patient samples in fixtures or release artifacts.
