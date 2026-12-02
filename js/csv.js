// CSV 读取与树构建 —— 纯数据层，不操作 DOM

export const MODELS_DIR = './models/';
export const CSV_URL = './models.csv';

/** 简易 CSV 解析：支持引号、引号内逗号/换行、双引号转义、BOM */
export function parseCSV(text) {
  text = text.replace(/^\uFEFF/, '');
  const rows = [];
  let row = [];
  let field = '';
  let inQuotes = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (inQuotes) {
      if (c === '"') {
        if (text[i + 1] === '"') { field += '"'; i++; }
        else inQuotes = false;
      } else field += c;
    } else {
      if (c === '"') inQuotes = true;
      else if (c === ',') { row.push(field); field = ''; }
      else if (c === '\n' || c === '\r') {
        if (c === '\r' && text[i + 1] === '\n') i++;
        row.push(field); field = '';
        if (row.some(v => v !== '')) rows.push(row);
        row = [];
      } else field += c;
    }
  }
  if (field !== '' || row.length > 0) {
    row.push(field);
    if (row.some(v => v !== '')) rows.push(row);
  }
  if (rows.length === 0) return [];
  const headers = rows[0].map(h => h.trim());
  return rows.slice(1).map(r => {
    const obj = {};
    headers.forEach((h, i) => obj[h] = (r[i] || '').trim());
    return obj;
  });
}

export async function loadRows() {
  try {
    const res = await fetch(CSV_URL, { cache: 'no-cache' });
    if (!res.ok) throw new Error('models.csv 不存在');
    const text = await res.text();
    return parseCSV(text);
  } catch (err) {
    console.warn('读取 models.csv 失败：', err);
    return [];
  }
}

/** 按多个候选列名取值，兼容中英文表头 */
function pick(row, keys) {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== '') return row[k];
  }
  return '';
}

/** 构建树：discipline -> tag_group -> [model]（按文件名全局去重） */
export function buildTree(rows) {
  const tree = new Map();
  const seen = new Set();
  rows.forEach(row => {
    let file = pick(row, ['node_code', 'obj_code', 'file', 'filename', '节点', '名称', '模型']).trim();
    if (!file) return;
    if (!/\.obj$/i.test(file)) {
      if (/\.[a-z0-9]+$/i.test(file)) return;
      file += '.obj';
    }
    const discipline = pick(row, ['discipline', '专业', '专业名称']) || '未分配专业';
    const tagGroup = pick(row, ['tag_group', 'tag', '标签组', '标签']) || '未分组';

    if (seen.has(file)) return;
    seen.add(file);

    if (!tree.has(discipline)) tree.set(discipline, new Map());
    const tagMap = tree.get(discipline);
    if (!tagMap.has(tagGroup)) tagMap.set(tagGroup, []);
    tagMap.get(tagGroup).push({
      name: file.replace(/\.obj$/i, ''),
      url: MODELS_DIR + encodeURIComponent(file),
      discipline: discipline,
      tagGroup: tagGroup,
    });
  });
  return tree;
}