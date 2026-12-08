# WHO 2006 z-score tables (official)

Downloaded from cdn.who.int (child-growth-standards indicators), then extracted to
`_x/<name>/` (xlsx = zip) for `scripts/generate-who-data.mjs`, which regenerates
`src/data/kmsWeightForAge.ts`, `whoHeightForAge.ts`, `whoWeightForHeight.ts`.

Sources (simplified field tables, identical values in Buku KIA 2024 / Permenkes 2/2020):
- weight-for-age 0-5 y: indicators/weight-for-age/wfa_{boys,girls}_0-to-5-years_zscores.xlsx
- height-for-age 2-5 y: indicators/length-height-for-age/lhfa_{boys,girls}_2-to-5-years_zscores.xlsx
- weight-for-height 2-5 y: indicators/weight-for-length-height/wfh_{boys,girls}_2-to-5-years_zscores.xlsx
