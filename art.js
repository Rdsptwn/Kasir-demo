'use strict';
// Ilustrasi bawaan (digambar sendiri) untuk produk yang belum punya foto.
const ART = (() => {
  const svg = (bg, body) => 'data:image/svg+xml,' + encodeURIComponent(`<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 160 120"><rect width="160" height="120" fill="${bg}"/><ellipse cx="80" cy="104" rx="52" ry="7" fill="#0002"/>${body}</svg>`);
  const glass = (bg, drink, top) => svg(bg, `<path d="M93 34L106 8" stroke="#d9482b" stroke-width="5" stroke-linecap="round"/><path d="M52 28h56l-8 74H60z" fill="#fff9"/><path d="M55 46h50l-6 52H61z" fill="${drink}"/><path d="M55 46h50l-2 16c-14 8-30-6-46 2z" fill="${top}"/><g fill="#fff8"><rect x="62" y="56" width="15" height="15" rx="3" transform="rotate(12 70 63)"/><rect x="82" y="66" width="15" height="15" rx="3" transform="rotate(-14 90 73)"/></g><path d="M52 28h56" stroke="#fff" stroke-width="4"/>`);
  const cup = (bg, drink) => svg(bg, `<g fill="none" stroke="#fff" stroke-width="4" stroke-linecap="round" opacity=".8"><path d="M66 36c-8-9 8-12 0-22M84 36c-8-9 8-12 0-22"/></g><path d="M108 58c22-4 22 30-4 28" fill="none" stroke="#fff" stroke-width="8"/><path d="M46 46h66v24c0 46-66 46-66 0z" fill="#fff"/><ellipse cx="79" cy="48" rx="29" ry="7" fill="${drink}"/><ellipse cx="80" cy="102" rx="46" ry="6" fill="#fff"/>`);
  const plate = (bg, food) => svg(bg, `<ellipse cx="80" cy="74" rx="64" ry="34" fill="#fff"/><ellipse cx="80" cy="71" rx="49" ry="24" fill="#eee7dc"/>${food}`);
  const bowl = (bg, broth, food) => svg(bg, `<path d="M106 20L76 60M120 26L90 62" stroke="#8a5a33" stroke-width="4" stroke-linecap="round"/><ellipse cx="80" cy="60" rx="56" ry="17" fill="#fff"/><ellipse cx="80" cy="60" rx="48" ry="12" fill="${broth}"/>${food}<path d="M24 60c3 56 109 56 112 0-14 24-98 24-112 0z" fill="#fff"/><path d="M40 84c20 12 60 12 80 0" fill="none" stroke="#c0392b" stroke-width="4"/>`);
  const bottle = (bg, liquid, label) => svg(bg, `<rect x="70" y="10" width="20" height="14" rx="3" fill="${label}"/><path d="M70 24h20v8c12 8 14 12 14 22v44c0 4-3 6-7 6H63c-4 0-7-2-7-6V54c0-10 2-14 14-22z" fill="${liquid}"/><rect x="56" y="58" width="48" height="28" fill="${label}"/><path d="M64 46v50" stroke="#fff8" stroke-width="4"/>`);
  const pack = (bg, main, mark) => svg(bg, `<path d="M46 20l8 6 9-6 9 6 8-6 9 6 8-6 9 6 8-6v82l-8-6-9 6-8-6-9 6-8-6-9 6-9-6-8 6z" fill="${main}"/><circle cx="80" cy="62" r="22" fill="#fff"/>${mark}`);
  const sack = (bg, main, mark) => svg(bg, `<path d="M58 22h44l-8 12c22 14 26 40 20 62-2 7-66 7-68 0-6-22-2-48 20-62z" fill="${main}"/><path d="M64 34h32" stroke="#0004" stroke-width="5"/><circle cx="80" cy="70" r="18" fill="#fff"/>${mark}`);
  const dots = (c, list) => list.map(([x, y, r]) => `<circle cx="${x}" cy="${y}" r="${r}" fill="${c}"/>`).join('');
  const egg = (x, y) => `<ellipse cx="${x}" cy="${y}" rx="14" ry="10" fill="#fff"/><circle cx="${x}" cy="${y}" r="5.5" fill="#f5a623"/>`;
  const noodle = '<path d="M38 60q10-14 20 0t20 0 20 0 24-2M46 56q10-10 20 0t22 0 22 0" fill="none" stroke="#f2cf63" stroke-width="5" stroke-linecap="round"/>';
  const sticks = c => [52, 68, 84, 100].map(x => `<rect x="${x}" y="52" width="10" height="30" rx="5" fill="${c}" transform="rotate(24 ${x} 66)"/>`).join('');
  return {
    'kopi susu': glass('#f3e3cc', '#a9744f', '#efe0c6'),
    'kopi hitam': cup('#c89f7a', '#3b2116'),
    'matcha': glass('#e3eed2', '#8fb35c', '#eef3dc'),
    'teh': glass('#fbe6c4', '#b8611d', '#d88a35'),
    'jeruk': glass('#fff0c9', '#f59e0b', '#fbbf24'),
    'coklat': cup('#d9b99b', '#6b3f23'),
    'nasi goreng': plate('#f6d7b0', '<path d="M46 76c4-34 64-34 68 0-14 14-54 14-68 0z" fill="#c9742b"/>' + dots('#3f8f46', [[62,70,3],[94,72,3],[76,80,3]]) + dots('#d9482b', [[88,62,3],[66,80,3]]) + egg(80, 58)),
    'ayam': plate('#f4d3c0', '<ellipse cx="66" cy="70" rx="24" ry="17" fill="#b5651d" transform="rotate(-20 66 70)"/><path d="M84 62l24-12" stroke="#fdf3e3" stroke-width="8" stroke-linecap="round"/><path d="M96 74c14-6 20 8 6 10z" fill="#3f8f46"/>' + dots('#d9482b', [[96,86,6]])),
    'mie': bowl('#fde3b0', '#d98c2b', noodle + egg(98, 56)),
    'bakso': bowl('#e9d8c3', '#c8a46a', dots('#8d6a52', [[60,56,12],[82,62,12],[102,56,11]]) + dots('#3f8f46', [[72,50,3],[94,66,3]])),
    'roti': plate('#efd9b4', '<path d="M50 80V56c-10-16 8-22 30-22s40 6 30 22v24z" fill="#b9772f"/><path d="M57 74V55c-6-10 6-15 23-15s29 5 23 15v19z" fill="#f4d08a"/><path d="M64 56q16 12 32 0" stroke="#7a3f1d" stroke-width="6" fill="none" stroke-linecap="round"/>'),
    'pisang': plate('#fce9a8', sticks('#c98a1c') + dots('#7a3f1d', [[60,60,2.5],[76,72,2.5],[92,62,2.5],[84,80,2.5]])),
    'kentang': plate('#f9dfae', sticks('#f2c14e') + dots('#c0392b', [[118,82,9]])),
    'air': bottle('#d6ecf5', '#9fd3ea', '#2f7fb5'),
    'minyak': bottle('#f8ecc0', '#f0b92e', '#c0392b'),
    'beras': sack('#e8ddcb', '#d8c3a0', '<path d="M80 58c8 8 8 18 0 26-8-8-8-18 0-26z" fill="#c9a227"/>'),
    'gula': sack('#dceaf0', '#7fb2c9', '<path d="M70 62h20v18H70z" fill="#cfe4ee" stroke="#4d8aa5" stroke-width="3"/>'),
    'telur': plate('#eadfce', [[60,66],[88,62],[74,80],[102,76]].map(([x,y]) => `<ellipse cx="${x}" cy="${y}" rx="13" ry="16" fill="#e0a96d"/>`).join('')),
    'mie instan': pack('#fde2c8', '#d9482b', noodle.replace(/#f2cf63/g, '#e0a921').replace('M38', 'M62').replace(/ 20 0 20 0 24-2.*$/, '" fill="none" stroke="#e0a921" stroke-width="5"/>')),
    'sabun': pack('#dcefe2', '#2f8f6b', dots('#8fd0c0', [[74,58,8],[88,68,10],[76,74,6]])),
    'umum': pack('#e6e2da', '#8a7f73', dots('#8a7f73', [[80,62,9]])),
  };
})();
// data lama belum punya kolom art, jadi dicocokkan dari nama
const ART_NAME = {'es kopi susu':'kopi susu','americano':'kopi hitam','matcha latte':'matcha','teh manis':'teh','nasi goreng':'nasi goreng','mie rebus':'mie','roti bakar':'roti','pisang goreng':'pisang','air mineral':'air'};
