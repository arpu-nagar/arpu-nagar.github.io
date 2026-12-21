# Arpan Nagar

Personal website for [Arpan Nagar](https://www.arpannagar.tech/).

The site is a static Jekyll build: semantic HTML, a crisp white technical design, and writing published from `_posts`.

## Local development

```bash
bundle install
bundle exec jekyll serve
```

Then open `http://127.0.0.1:4000`.

## Tests

```bash
bundle exec jekyll build
npm install
npx playwright install --with-deps chromium
npm test
```

## Writing

Add a Markdown file to `_posts` with this front matter:

```yaml
---
layout: post
title: Title
date: 2026-01-01
description: One-sentence summary.
---
```

The post will appear on the homepage and at `/blog/`.
