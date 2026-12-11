// Renders scripts/og-image.html to public/og-image.png (1200x630) with headless Edge.
import { execFileSync } from 'node:child_process';
import { existsSync, statSync } from 'node:fs';
import { resolve } from 'node:path';
import { pathToFileURL } from 'node:url';

const edge = ['C:/Program Files (x86)/Microsoft/Edge/Application/msedge.exe', 'C:/Program Files/Microsoft/Edge/Application/msedge.exe'].find(existsSync);
if (!edge) throw new Error('Microsoft Edge not found');
const out = resolve('public/og-image.png');
execFileSync(edge, [
  '--headless=new', '--disable-gpu', '--hide-scrollbars', '--force-device-scale-factor=1',
  '--window-size=1200,630', '--virtual-time-budget=8000', `--screenshot=${out}`,
  pathToFileURL(resolve('scripts/og-image.html')).href,
], { stdio: 'inherit' });
console.log(out, statSync(out).size, 'bytes');
