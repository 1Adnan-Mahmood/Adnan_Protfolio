# Where to put your files

Put each file in the folder for its research area, then add a link to it in
`src/portfolio/content.js` (inside that folder's item, under `files`).

| Folder here            | Folder on the site                  |
|------------------------|-------------------------------------|
| `docs/energy/`         | Electrochemical energy storage      |
| `docs/catalysis/`      | Electrocatalysis & water splitting  |
| `docs/corrosion/`      | Corrosion, welding & fundamentals   |
| `docs/casting/`        | Casting & process metallurgy        |
| `docs/films/`          | Thin films & biosensing             |
| `docs/data/`           | Data-driven materials               |
| `docs/records/`        | Certificates & records              |

Example: a file at `public/docs/energy/fyp-poster.pdf` is linked as
`{ label: 'FYP poster', href: '/docs/energy/fyp-poster.pdf' }`.

Use short file names without spaces (for example `ielts-certificate.pdf`).
