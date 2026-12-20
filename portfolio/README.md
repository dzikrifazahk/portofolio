# Dzikri Faza — Detail Portfolio Page

The full scrolling portfolio linked from the 3D landing at the repo root.

## Single source of truth: `js/data.js`

```
portfolio/
├── index.html          # shell: static hero/about + empty section mounts
├── css/                # base, layout, components
├── resume/             # CV-Dzikri-Faza.pdf (Download CV button)
└── js/
    ├── data.js         # all repeating content: stats, education, experience,
    │                   #   certifications, skills, projects, organizations, awards, contact
    ├── render.js       # builds section DOM from data.js
    └── ui.js           # nav, scroll-spy, filters, tabs, expandable cards, counters
```

## Sections
Home · About · Education · Experience · Certifications · Skills · Projects · Organizations · Awards · Contact

## Local preview
ES modules need an HTTP server. Run it from the **repo root**:

```bash
python3 -m http.server 8000   # then open http://localhost:8000/portfolio/
```
