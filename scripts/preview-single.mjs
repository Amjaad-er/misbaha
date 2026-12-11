// Inlines the built app into one HTML file for a preview link (no service worker / manifest).
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
// The app lives in dist/app/ (dist/index.html is the landing page); read its own JS/CSS.
const appHtml = readFileSync('dist/app/index.html', 'utf8');
const asset = (re) => 'dist/assets/' + appHtml.match(re)[1];
const js = readFileSync(asset(/src="\.\.\/assets\/(app-[^"]+\.js)"/), 'utf8').replace(/<\/script/gi, '<\/script');
// Fonts are inlined as data URIs so the single file still shows Tajawal.
const css = readFileSync(asset(/href="\.\.\/assets\/(app-[^"]+\.css)"/), 'utf8').replace(/url\(\.\/([^)]+\.woff2)\)/g, (_, n) => 'url(data:font/woff2;base64,' + readFileSync('dist/assets/' + n).toString('base64') + ')');
const icon = 'data:image/svg+xml;base64,' + readFileSync('public/icon.svg').toString('base64');
const html = `<!doctype html>
<html lang="ar" dir="rtl">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>مسبحة</title>
<meta name="claude:search" content="مسبحة إلكترونية وأذكار بالعربي: عداد تسبيح كبير تضغط عليه أو يعد تلقائياً، مع دورات وإحصائيات وأذكار الصباح والمساء وبعد الصلاة والنوم. تصميم هادي بلون عنّابي وترابي وخط تجوّل." />
<meta name="theme-color" content="#8e3b46" />
<link rel="icon" href="${icon}" />
<style>${css}</style>
</head>
<body>
<div id="app"></div>
<script type="module">${js}</script>
</body>
</html>`;
mkdirSync('preview', { recursive: true });
writeFileSync('preview/index.html', html);
console.log('preview/index.html', html.length, 'bytes');
