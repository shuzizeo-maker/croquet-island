// 14 套配色。皆為原創，刻意避開原靈感站台的綠色系。
// sky: 天空上/下，sea: 海淺/深，grass: 草淺/深，sand 沙，roof 屋頂，wood 木頭，accent 強調，
// bg 頁面底色，ink 文字，primary 主要按鈕，night 為 true 時使用夜間光線
export const THEMES = [
  { id: 'dawn',    name: '蜜桃晨光', sky: ['#ffe2cf', '#fff3e6'], sea: ['#f7b79d', '#ef9a86'], grass: ['#f4d98f', '#e5b970'], sand: '#fbe9c9', roof: '#d2563f', wood: '#8a5a3c', accent: '#e4572e', bg: '#fff8f1', ink: '#5a2d22', primary: '#c2452d', leaf: ['#9fd48a', '#5fae6e'] },
  { id: 'winter',  name: '冬夜藍',   sky: ['#162447', '#3b5a98'], sea: ['#2d4f86', '#1c3563'], grass: ['#dfe9f5', '#b7cbe3'], sand: '#eef3fa', roof: '#c93a4f', wood: '#6a5648', accent: '#ffd166', bg: '#f1f5fb', ink: '#14274d', primary: '#2c4a86', night: true, leaf: ['#6f9e8c', '#3f6f63'] },
  { id: 'minty',   name: '薄荷海',   sky: ['#b8ece3', '#e7fbf6'], sea: ['#7fd6cb', '#4eb8ad'], grass: ['#c8ec9c', '#9ed27a'], sand: '#fff3cf', roof: '#ff7a59', wood: '#8a6a4a', accent: '#ff7a59', bg: '#f4fffc', ink: '#0f4d47', primary: '#0f8a7e', leaf: ['#8fdba0', '#3fae7a'] },
  { id: 'maple',   name: '楓葉秋',   sky: ['#f6c58e', '#ffe9c7'], sea: ['#c9a27a', '#a97d56'], grass: ['#e08a3c', '#bf5f2b'], sand: '#f2d9a8', roof: '#7a2f24', wood: '#5a3a28', accent: '#b4361f', bg: '#fff6e8', ink: '#4a2616', primary: '#a8431f', leaf: ['#f2a03d', '#c8532a'] },
  { id: 'sakura',  name: '櫻花粉',   sky: ['#ffd3e2', '#fff0f5'], sea: ['#f6a9c4', '#e486ab'], grass: ['#fbd7e3', '#f0b3cb'], sand: '#fff0f4', roof: '#a14a7a', wood: '#7d5a5a', accent: '#d6457f', bg: '#fff6f9', ink: '#5a2740', primary: '#c23a74', leaf: ['#ffc2d6', '#f08cb0'] },
  { id: 'desert',  name: '暖沙漠',   sky: ['#ffd29a', '#fff0d2'], sea: ['#6fb7d0', '#3c92b4'], grass: ['#e9c77f', '#cfa254'], sand: '#f7e3b6', roof: '#9a4f2a', wood: '#6b4a2e', accent: '#d9741f', bg: '#fff8e8', ink: '#4a3216', primary: '#b4601a', leaf: ['#a6c56a', '#6d9a48'] },
  { id: 'aurora',  name: '極光紫',   sky: ['#241b4d', '#6a4fb0'], sea: ['#4a3a94', '#2d2370'], grass: ['#b9a8f0', '#8c78d6'], sand: '#e5dcff', roof: '#35e0b4', wood: '#4b3b6e', accent: '#35e0b4', bg: '#f5f2ff', ink: '#2a1f5e', primary: '#5b44b8', night: true, leaf: ['#7fe0c4', '#3fae9a'] },
  { id: 'peach',   name: '桃子汽水', sky: ['#ffc9b0', '#ffe8de'], sea: ['#7fc4f2', '#4a9fe0'], grass: ['#ffc28a', '#f79d5c'], sand: '#ffe9d2', roof: '#e8466b', wood: '#7f5440', accent: '#e8466b', bg: '#fff5ef', ink: '#53281f', primary: '#d33b5f', leaf: ['#a8dc7e', '#5fb064'] },
  { id: 'reef',    name: '珊瑚礁',   sky: ['#a8e6ff', '#ecfbff'], sea: ['#2ea6c8', '#1b7fa3'], grass: ['#ff9f87', '#f26f64'], sand: '#ffe6d6', roof: '#ffd23f', wood: '#7a5238', accent: '#ff6b5e', bg: '#f1fcff', ink: '#0f3d52', primary: '#1b7fa3', leaf: ['#7fd38a', '#3fa66a'] },
  { id: 'star',    name: '星空島',   sky: ['#0c1030', '#2a2f6e'], sea: ['#1f2a66', '#10173f'], grass: ['#8d9be0', '#5d6bc2'], sand: '#d4d9f7', roof: '#ffcf5a', wood: '#4a4a72', accent: '#ffcf5a', bg: '#eef0fb', ink: '#161a4a', primary: '#3b46a8', night: true, leaf: ['#7fb0a0', '#4a7f72'] },
  { id: 'lavender',name: '薰衣草',   sky: ['#e1d4ff', '#f6f0ff'], sea: ['#b9a2ee', '#9a80de'], grass: ['#f4dcf9', '#dcb4ec'], sand: '#faf1ff', roof: '#6f4bb5', wood: '#7b6290', accent: '#ff8fb8', bg: '#faf6ff', ink: '#3f2a6b', primary: '#7447c6', leaf: ['#c9b3f0', '#9c7fdc'] },
  { id: 'lemon',   name: '檸檬汽泡', sky: ['#fff3a6', '#fffbe0'], sea: ['#8fd3ff', '#5db6ef'], grass: ['#fff09a', '#f3d94e'], sand: '#fffbe4', roof: '#2f6fdb', wood: '#7e6a3c', accent: '#2f6fdb', bg: '#fffdf0', ink: '#4a4208', primary: '#2f6fdb', leaf: ['#9be07a', '#52b45a'] },
  { id: 'graphite',name: '石墨水墨', sky: ['#cfd4da', '#eef0f3'], sea: ['#8e99a6', '#6a7684'], grass: ['#e8e6df', '#c9c5b8'], sand: '#f5f3ec', roof: '#2b3138', wood: '#58514a', accent: '#d94b3d', bg: '#f6f7f8', ink: '#1f2428', primary: '#2f3a45', leaf: ['#9aa59a', '#5f6b60'] },
  { id: 'xmas',    name: '平安夜紅綠', sky: ['#1b2a41', '#3d5a80'], sea: ['#2a4d69', '#1b3550'], grass: ['#f2f7f5', '#cfe3d9'], sand: '#fffaf0', roof: '#c62828', wood: '#6b4a32', accent: '#2e9e5b', bg: '#fbfaf5', ink: '#1f3a2c', primary: '#b32121', night: true, leaf: ['#4fa86a', '#2a6e48'] },
];

export function themeById(id) { return THEMES.find(t => t.id === id) || THEMES[0]; }

export function applyCssVars(t) {
  const r = document.documentElement.style;
  r.setProperty('--bg', t.bg);
  r.setProperty('--ink', t.ink);
  r.setProperty('--primary', t.primary);
  r.setProperty('--accent', t.accent);
  r.setProperty('--sky1', t.sky[0]);
  r.setProperty('--sky2', t.sky[1]);
  r.setProperty('--sea1', t.sea[0]);
  r.setProperty('--sea2', t.sea[1]);
  document.documentElement.dataset.night = t.night ? '1' : '0';
}
