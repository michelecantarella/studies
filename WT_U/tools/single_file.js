// Makes index.html, lab.html and replay.html standalone: the code of src/gen.js, src/sim.js and src/draw.js is copied
// inside each, byte for byte, between <script data-src="..."> tags (so the game, the lab and the replay run the same code).
// Run after every change to a file in src/, from WT_U:   node tools/single_file.js   (it can be run again)
const fs = require('fs'), path = require('path'), dir = path.join(__dirname, '..'), src = path.join(dir, 'src');
for (const page of ['index.html', 'lab.html', 'replay.html']){
  const file = path.join(dir, page); let html = fs.readFileSync(file, 'utf8');
  for (const f of ['gen.js', 'sim.js', 'draw.js']){
    const code = fs.readFileSync(path.join(src, f), 'utf8');
    if (/<\/script/i.test(code)) throw new Error(f + ' contains "</script": it cannot be put inside the page as it is');
    const block = `<script data-src="${f}">\n${code}\n</script>`;
    const ext = new RegExp(`<script src="(src/)?${f.replace('.', '\\.')}"></script>`), inl = new RegExp(`<script data-src="${f.replace('.', '\\.')}">[\\s\\S]*?\\n</script>`);
    if (ext.test(html)) html = html.replace(ext, () => block);
    else if (inl.test(html)) html = html.replace(inl, () => block);
    else throw new Error(page + ' has no place for ' + f);
  }
  fs.writeFileSync(file, html);
  console.log(page, 'is standalone:', Math.round(html.length / 1024), 'KB');
}
