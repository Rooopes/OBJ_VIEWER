// 左侧树渲染 + 搜索

import { switchToModel } from './viewer.js';
import { showContextMenu } from './context-menu.js';

const listEl = document.getElementById('model-list');
let originalTree = null;

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, c => ({
    '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;'
  }[c]));
}

function makeGroupHeader(label, count) {
  const header = document.createElement('div');
  header.className = 'group-header';
  header.innerHTML = `
    <span class="arrow">▶</span>
    <span class="label" title="${escapeHtml(label)}">${escapeHtml(label)}</span>
    <span class="count">${count}</span>
  `;
  return header;
}

function filterTree(tree, keyword) {
  const kw = keyword.toLowerCase();
  const result = new Map();

  for (const [discipline, tagMap] of tree) {
    const disciplineMatch = discipline.toLowerCase().includes(kw);
    const newTags = new Map();

    for (const [tagGroup, models] of tagMap) {
      const tagMatch = tagGroup.toLowerCase().includes(kw);
      if (disciplineMatch || tagMatch) {
        newTags.set(tagGroup, models);
      } else {
        const matched = models.filter(m => m.name.toLowerCase().includes(kw));
        if (matched.length) newTags.set(tagGroup, matched);
      }
    }

    if (newTags.size) result.set(discipline, newTags);
  }
  return result;
}

/** 全局单选：清除其他选中，只高亮当前 header */
function selectHeader(header) {
  listEl.querySelectorAll('.group-header.selected').forEach(h => h.classList.remove('selected'));
  header.classList.add('selected');
}

export function renderTree(tree, { autoSelect = false, expandAll = false, emptyMessage = null } = {}) {
  listEl.innerHTML = '';

  if (tree.size === 0) {
    const msg = emptyMessage
      || '未找到模型。<br>请确认根目录存在 <b>models.csv</b>（UTF-8 编码），且 <b>models/</b> 中有对应 .obj 文件。';
    listEl.innerHTML = `<div id="empty-tip">${msg}</div>`;
    return;
  }

  const collator = new Intl.Collator('zh-CN', { numeric: true, sensitivity: 'base' });
  const disciplineKeys = [...tree.keys()].sort(collator.compare);

  for (const discipline of disciplineKeys) {
    const tagMap = tree.get(discipline);
    let total = 0;
    for (const arr of tagMap.values()) total += arr.length;

    const disciplineGroup = document.createElement('div');
    disciplineGroup.className = 'group discipline';

    const disciplineHeader = makeGroupHeader(discipline, total);
    disciplineGroup.appendChild(disciplineHeader);

    const disciplineChildren = document.createElement('div');
    disciplineChildren.className = 'group-children';
    disciplineGroup.appendChild(disciplineChildren);

    // 只有箭头负责展开/收起
    const discArrow = disciplineHeader.querySelector('.arrow');
    discArrow.addEventListener('click', (e) => {
      e.stopPropagation();
      disciplineGroup.classList.toggle('expanded');
    });

    // 标题其余部分：只选中，不展开
    disciplineHeader.addEventListener('click', (e) => {
      if (e.target.closest('.arrow')) return;   // 双保险
      selectHeader(disciplineHeader);
    });

    const tagKeys = [...tagMap.keys()].sort(collator.compare);
    for (const tagGroup of tagKeys) {
      const models = tagMap.get(tagGroup);
      const tagGroupEl = document.createElement('div');
      tagGroupEl.className = 'group tag';

      const tagHeader = makeGroupHeader(tagGroup, models.length);
      tagGroupEl.appendChild(tagHeader);

      const tagChildren = document.createElement('div');
      tagChildren.className = 'group-children';
      tagGroupEl.appendChild(tagChildren);

      // 只有箭头负责展开/收起
      const tagArrow = tagHeader.querySelector('.arrow');
      tagArrow.addEventListener('click', (e) => {
        e.stopPropagation();
        tagGroupEl.classList.toggle('expanded');
      });

      // 标题其余部分：只选中
      tagHeader.addEventListener('click', (e) => {
        if (e.target.closest('.arrow')) return;
        selectHeader(tagHeader);
      });

      models.forEach(m => {
        const item = document.createElement('div');
        item.className = 'model-item';
        item.textContent = m.name;
        item.title = m.name;
        item.addEventListener('click', () => {
          // 点击模型时清掉分组选中，避免同时高亮
          listEl.querySelectorAll('.group-header.selected').forEach(h => h.classList.remove('selected'));
          switchToModel(m, item);
        });
        item.addEventListener('contextmenu', (e) => {
          e.preventDefault();
          e.stopPropagation();
          showContextMenu(e.clientX, e.clientY, { name: m.name, url: m.url });
        });
        tagChildren.appendChild(item);
      });

      disciplineChildren.appendChild(tagGroupEl);
    }

    listEl.appendChild(disciplineGroup);
  }

  if (expandAll) {
    listEl.querySelectorAll('.group').forEach(g => g.classList.add('expanded'));
  } else if (autoSelect) {
    const firstDiscipline = listEl.querySelector('.group.discipline');
    if (firstDiscipline) {
      firstDiscipline.classList.add('expanded');
      const firstTag = firstDiscipline.querySelector('.group.tag');
      if (firstTag) {
        firstTag.classList.add('expanded');
        const firstModel = firstTag.querySelector('.model-item');
        if (firstModel) firstModel.click();
      }
    }
  } else {
    const firstDiscipline = listEl.querySelector('.group.discipline');
    if (firstDiscipline) {
      firstDiscipline.classList.add('expanded');
      const firstTag = firstDiscipline.querySelector('.group.tag');
      if (firstTag) firstTag.classList.add('expanded');
    }
  }

  updateStickyOffsets();
}

/** 测量上方元素高度，写入 CSS 变量 */
function updateStickyOffsets() {
  const headerEl = document.getElementById('sidebar-header');
  if (!headerEl) return;
  const headerHeight = headerEl.offsetHeight;

  const disciplineHeaders = listEl.querySelectorAll('.group.discipline > .group-header');
  let maxDisciplineHeight = 0;
  disciplineHeaders.forEach(h => {
    maxDisciplineHeight = Math.max(maxDisciplineHeight, h.offsetHeight);
  });

  document.documentElement.style.setProperty('--sticky-top-discipline', headerHeight + 'px');
  document.documentElement.style.setProperty('--sticky-top-tag', (headerHeight + maxDisciplineHeight) + 'px');
}

let stickyObserver = null;
function setupStickyObserver() {
  updateStickyOffsets();
  const headerEl = document.getElementById('sidebar-header');
  if (headerEl && 'ResizeObserver' in window) {
    if (stickyObserver) stickyObserver.disconnect();
    stickyObserver = new ResizeObserver(() => updateStickyOffsets());
    stickyObserver.observe(headerEl);
  }
  window.addEventListener('resize', updateStickyOffsets);
}

export function initSidebar(tree) {
  originalTree = tree;
  renderTree(tree, { autoSelect: true });
  setupStickyObserver();

  const input = document.getElementById('search-input');
  input.addEventListener('input', () => {
    const kw = input.value.trim();

    if (!kw) {
      renderTree(originalTree);
      return;
    }

    const filtered = filterTree(originalTree, kw);
    renderTree(filtered, {
      expandAll: true,
      emptyMessage: `没有找到匹配「${escapeHtml(kw)}」的模型`
    });
  });
}