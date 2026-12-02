// 入口：按顺序初始化各模块

import { loadRows, buildTree } from './csv.js';
import { initViewer } from './viewer.js';
import { initSidebar } from './sidebar.js';
import { initResizer } from './resizer.js';

initViewer();
initResizer();

const rows = await loadRows();
const tree = buildTree(rows);
initSidebar(tree);