// 侧边栏拖拽 + 窗口尺寸自适应

import { updateRendererSize } from './viewer.js';

const MIN_WIDTH = 180;
const MIN_VIEWPORT = 240;

export function initResizer() {
  const sidebar = document.getElementById('sidebar');
  const resizer = document.getElementById('resizer');

  let isResizing = false;

  window.addEventListener('resize', updateRendererSize);

  resizer.addEventListener('pointerdown', (e) => {
    isResizing = true;
    resizer.setPointerCapture(e.pointerId);
    resizer.classList.add('dragging');
    document.body.classList.add('resizing');
    e.preventDefault();
  });

  resizer.addEventListener('pointermove', (e) => {
    if (!isResizing) return;
    let newWidth = e.clientX;
    const maxWidth = window.innerWidth - MIN_VIEWPORT;
    newWidth = Math.max(MIN_WIDTH, Math.min(newWidth, maxWidth));
    sidebar.style.width = newWidth + 'px';
    updateRendererSize();
  });

  function stopResize(e) {
    if (!isResizing) return;
    isResizing = false;
    if (e && resizer.hasPointerCapture(e.pointerId)) {
      resizer.releasePointerCapture(e.pointerId);
    }
    resizer.classList.remove('dragging');
    document.body.classList.remove('resizing');
  }

  resizer.addEventListener('pointerup', stopResize);
  resizer.addEventListener('pointercancel', stopResize);

  resizer.addEventListener('dblclick', () => {
    sidebar.style.width = '300px';
    updateRendererSize();
  });
}