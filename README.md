# Turkan Suleymanova — Portfolio

A static, responsive personal portfolio website for Turkan Suleymanova. It is built with HTML, CSS, and vanilla JavaScript, and is linked to its GitHub Pages site at [sturkan28.github.io](https://sturkan28.github.io).

## Pages

- **World** (`index.html`) — An illustrated navigation map with links to the four portfolio sections, a speech bubble, and an Achievements dialog.
- **Home** (`home.html`) — Introduction, profile photo, and shortcuts to About, Projects, and Blog.
- **About** (`about.html`) — Academic journey, volunteering, clubs, competitions and achievements, and interests.
- **Projects** (`projects.html`) — Three team project cards and an individual personal-website project card.
- **Blog** (`blog.html`) — A page-flip book with contents navigation and photo sections for EAPP Diaries and University Life. It uses PageFlip from jsDelivr and includes a CSS fallback.

All pages share `css/style.css`, `js/main.js`, and a consistent navigation and footer. The shared script handles the responsive navigation, World page interactions and achievements, visited-place progress, About section reveal animations, and Blog book navigation.

## Project files

```text
.
├── index.html
├── home.html
├── about.html
├── projects.html
├── blog.html
├── css/
│   └── style.css
├── js/
│   └── main.js
├── images/
│   ├── images.png
│   ├── project1/
│   ├── project2/
│   ├── project3/
│   ├── project4/
│   └── blog/
│       ├── eapp/
│       └── university-life/
└── ai-chat/
    ├── convert_chat.py
    ├── ai-chat.md
    └── chat-1.json … chat-6.json
```

The project image folders contain screenshots used by the cards. The Blog page loads its photos from `images/blog/`. The `ai-chat/` directory contains exported Copilot conversations and a Python standard-library converter for those exports.

## Preview locally

No package manager or build step is required. Serve the repository root with any static-file server; for example, if Python is installed:

```sh
python -m http.server 8000
```

Then open `http://localhost:8000/`. The Blog page uses the PageFlip library from jsDelivr, and the stylesheet imports fonts from Google Fonts, so those resources need an internet connection.
