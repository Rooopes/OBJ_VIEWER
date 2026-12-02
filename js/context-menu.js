// 右键菜单 + toast

const contextMenu = document.getElementById('context-menu');
const toastEl = document.getElementById('toast');

let contextMenuData = null;
let toastTimer = null;

export function showToast(msg) {
  toastEl.textContent = msg;
  toastEl.classList.add('visible');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => toastEl.classList.remove('visible'), 1500);
}

function hideContextMenu() {
  contextMenu.classList.remove('visible');
  contextMenuData = null;
}

export function showContextMenu(x, y, data) {
  contextMenuData = data || null;
  if (!contextMenuData) {
    console.warn('showContextMenu 缺少 data 参数');
    return;
  }

  contextMenu.classList.add('visible');
  const rect = contextMenu.getBoundingClientRect();
  const maxX = window.innerWidth - rect.width - 8;
  const maxY = window.innerHeight - rect.height - 8;
  contextMenu.style.left = Math.min(x, maxX) + 'px';
  contextMenu.style.top = Math.min(y, maxY) + 'px';
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    showToast('已复制：' + text);
  } catch (err) {
    try {
      const ta = document.createElement('textarea');
      ta.value = text;
      ta.style.position = 'fixed';
      ta.style.opacity = '0';
      document.body.appendChild(ta);
      ta.select();
      document.execCommand('copy');
      document.body.removeChild(ta);
      showToast('已复制：' + text);
    } catch (e2) {
      console.error('复制失败：', e2);
      alert('复制失败，请手动复制。');
    }
  }
}

contextMenu.addEventListener('click', async (e) => {
  const item = e.target.closest('.context-menu-item');
  if (!item || !contextMenuData) return;

  const action = item.dataset.action;
  if (action === 'copy') {
    const text = contextMenuData.name || '';
    if (!text) showToast('没有可复制的内容');
    else await copyText(text);
  }
  hideContextMenu();
});

document.addEventListener('click', hideContextMenu);
document.addEventListener('contextmenu', (e) => {
  if (!contextMenu.contains(e.target)) hideContextMenu();
});
window.addEventListener('resize', hideContextMenu);
window.addEventListener('scroll', hideContextMenu, true);
document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape') hideContextMenu();
});