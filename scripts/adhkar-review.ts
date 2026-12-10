// Generates docs/adhkar-review.md from src/data/adhkar.ts for the owner to review.
import { writeFileSync } from 'node:fs';
import { ADHKAR } from '../src/data/adhkar.ts';

let out = '# مراجعة نصوص الأذكار\n\nالمصدر: حصن المسلم. راجع كل ذكر وعدد مراته، وأي تصحيح اكتبه تحت الذكر نفسه.\n';
for (const s of ADHKAR) {
  out += `\n## ${s.title} (${s.items.length})\n`;
  s.items.forEach((i, n) => {
    out += `\n### ${n + 1}. التكرار: ${i.repeat}\n\n${i.text.split('\n').map((l) => `> ${l}`).join('\n')}\n`;
    if (i.note) out += `\n*الفضل:* ${i.note}\n`;
    out += '\n- [ ] صحيح\n';
  });
}
writeFileSync('docs/adhkar-review.md', out);
console.log('wrote docs/adhkar-review.md');
