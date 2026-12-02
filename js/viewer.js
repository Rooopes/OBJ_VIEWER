// Three.js 场景与单模型加载
import * as THREE from 'three';
import { OBJLoader } from 'three/addons/loaders/OBJLoader.js';
import { MTLLoader } from 'three/addons/loaders/MTLLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { showToast } from './context-menu.js';

let viewport, loadingTip;
let scene, camera, renderer, controls;
let objLoader;
const modelCache = new Map();   // url -> Object3D
const mtlCache = new Map();     // mtlUrl -> MaterialCreator
let currentModel = null;
let currentActiveEl = null;
let isInfoPanelOpen = false;     // 信息面板默认关闭
let isWireframe = false;         // 默认实体模式

export function initViewer() {
  viewport = document.getElementById('viewport');
  loadingTip = document.getElementById('loading-tip');

  scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf0f0f5);

  camera = new THREE.PerspectiveCamera(45, viewport.clientWidth / viewport.clientHeight, 0.1, 100000);
  camera.position.set(3, 2, 5);

  renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(window.devicePixelRatio);
  renderer.setSize(viewport.clientWidth, viewport.clientHeight);
  viewport.appendChild(renderer.domElement);

  controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;

  scene.add(new THREE.HemisphereLight(0xffffff, 0xb0b0c0, 2.2));
  const dirLight = new THREE.DirectionalLight(0xffffff, 2.5);
  dirLight.position.set(5, 10, 7);
  scene.add(dirLight);
  const backLight = new THREE.DirectionalLight(0xffffff, 1.2);
  backLight.position.set(-5, 6, -7);
  scene.add(backLight);

  objLoader = new OBJLoader();
  animate();

  // 绑定右上角信息面板的显隐按钮 (ID 必须与 HTML 一致)
  const toggleBtn = document.getElementById('info-toggle-btn');
  const panel = document.getElementById('info-panel');
  
  if (toggleBtn && panel) {
    // 初始化按钮状态
    toggleBtn.classList.toggle('active', isInfoPanelOpen);
    
    toggleBtn.addEventListener('click', () => {
      isInfoPanelOpen = !isInfoPanelOpen;
      toggleBtn.classList.toggle('active', isInfoPanelOpen);
      panel.classList.toggle('visible', isInfoPanelOpen);
    });
  } else {
    console.warn('未找到信息面板或切换按钮，请检查 index.html');
  }

  // 绑定线框/实体模式切换按键
  const wireframeBtn = document.getElementById('wireframe-toggle-btn');
  if (wireframeBtn) {
    // 初始化状态
    wireframeBtn.textContent = isWireframe ? 'WIREFRAME' : 'SOLID';
    wireframeBtn.classList.toggle('active', isWireframe);
    wireframeBtn.addEventListener('click', () => {
      if (!currentModel) return;
      isWireframe = !isWireframe;
      wireframeBtn.textContent = isWireframe ? 'WIREFRAME' : 'SOLID';
      wireframeBtn.classList.toggle('active', isWireframe);

      applyWireframeMode(currentModel, isWireframe);
    });

  }


}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

function applyDefaultMaterial(object) {
  const material = new THREE.MeshStandardMaterial({
    color: 0x89b4fa,
    roughness: 0.4,
    metalness: 0.1,
    side: THREE.DoubleSide,
  });
  object.traverse((child) => {
    if (child.isMesh) {
      child.material = material;
      child.geometry.computeVertexNormals();
    }
  });
}

/* 应用线框/实体状态到当前模型 */

function applyWireframeMode(model, wireframe) {
  if (!model) return;
  model.traverse((child) => {
    if (child.isMesh && child.material) {
      // 如果材质是数组（多材质模型），需要遍历
      if (Array.isArray(child.material)) {
        child.material.forEach((mat) => {
          mat.wireframe = wireframe;
        });
      } else {
        child.material.wireframe = wireframe;
      }
    }
  });
}

/** 把相机对准模型包围盒，动态调整 near/far 避免裁剪 */
function frameModel(object) {
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) {
    console.warn('模型包围盒为空，几何可能退化');
    return;
  }
  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxDim = Math.max(size.x, size.y, size.z);
  const distance = maxDim / (2 * Math.tan((camera.fov * Math.PI) / 360));
  const dir = new THREE.Vector3(1, 0.6, 1).normalize();
  
  camera.position.copy(center).addScaledVector(dir, distance * 1.5);
  controls.target.copy(center);
  
  camera.near = Math.max(distance / 1000, 0.01);
  camera.far = distance * 200;
  camera.updateProjectionMatrix();
  controls.update();
}

/** 更新右上角模型信息面板 */
function updateInfoPanel(modelData, object, box) {
  const panel = document.getElementById('info-panel');
  if (!panel) return;

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  
  let faceCount = 0;
  let vertexCount = 0;
  object.traverse((child) => {
    if (child.isMesh && child.geometry) {
      const geom = child.geometry;
      if (geom.index) faceCount += geom.index.count / 3;
      else if (geom.attributes.position) faceCount += geom.attributes.position.count / 3;
      
      if (geom.attributes.position && geom.attributes.position.count) {
        vertexCount += geom.attributes.position.count;
      }
    }
  });

  const fmt = (n) => Number(n || 0).toFixed(2);
  const formatNum = (n) => Math.floor(Number(n) || 0).toLocaleString();

  // 准备数据对象
  const infoData = [
    { label: 'OBJ_CODE', value: modelData.name },
    { label: 'DISCIPLINE', value: modelData.discipline || '-' },
    { label: 'TAG_GROUP', value: modelData.tagGroup || '-' },
    { label: '---', value: '---' }, // 分隔线
    { label: 'SIZE(X Y Z)', value: `${fmt(size.x)} * ${fmt(size.y)} * ${fmt(size.z)}` },
    { label: 'CENTER_LOCATION', value: `${fmt(center.x)}, ${fmt(center.y)}, ${fmt(center.z)}` },
    { label: 'FACE_COUNT', value: formatNum(faceCount) },
    { label: 'VERTEX_COUNT', value: formatNum(vertexCount) }
  ];

  // 生成 HTML
  let html = '';
  infoData.forEach(item => {
    if (item.label === '---') {
      html += `<div class="info-divider"></div>`;
    } else {
      // data-copy 存储实际要复制的文字
      html += `
        <div class="info-row" data-copy="${item.value.replace(/"/g, '&quot;')}">
          <span class="info-label">${item.label}</span>
          <span class="info-value">${item.value}</span>
        </div>
      `;
    }
  });

  panel.innerHTML = html;

  // 绑定点击复制事件
  panel.querySelectorAll('.info-row').forEach(row => {
    row.addEventListener('click', async () => {
      const textToCopy = row.getAttribute('data-copy');
      if (!textToCopy) return;
      try {
        await navigator.clipboard.writeText(textToCopy);
        showToast('已复制：' + textToCopy);
      } catch (err) {
        // 兼容非 https 环境
        const ta = document.createElement('textarea');
        ta.value = textToCopy;
        ta.style.position = 'fixed';
        ta.style.opacity = '0';
        document.body.appendChild(ta);
        ta.select();
        document.execCommand('copy');
        document.body.removeChild(ta);
        showToast('已复制：' + textToCopy);
      }
    });
  });
  
  // 根据用户的偏好决定是否显示
  if (isInfoPanelOpen) {
    panel.classList.add('visible');
  }
}

async function loadModel(url) {
  if (modelCache.has(url)) return modelCache.get(url);

  const res = await fetch(url);
  if (!res.ok) throw new Error(`OBJ 不存在: ${url}`);
  const objText = await res.text();

  const mtlMatch = objText.match(/^mtllib\s+(.+)$/m);
  let materials = null;

  if (mtlMatch) {
    const mtlFile = mtlMatch[1].trim();
    const baseDir = url.substring(0, url.lastIndexOf('/') + 1);
    const mtlUrl = baseDir + encodeURIComponent(mtlFile);

    if (mtlCache.has(mtlUrl)) {
      materials = mtlCache.get(mtlUrl);
    } else {
      try {
        const mtlLoader = new MTLLoader();
        mtlLoader.setResourcePath(baseDir);
        materials = await mtlLoader.loadAsync(mtlUrl);
        materials.preload();
        mtlCache.set(mtlUrl, materials);
      } catch (e) {
        console.warn('MTL 加载失败，使用默认材质:', mtlUrl);
      }
    }
  }

  let object;
  if (materials) {
    const loader = new OBJLoader();
    loader.setMaterials(materials);
    object = loader.parse(objText);
  } else {
    object = objLoader.parse(objText);
    applyDefaultMaterial(object);
  }

  modelCache.set(url, object);
  return object;
}

export async function switchToModel(modelData, el) {
  const url = modelData.url;
  const prevEl = currentActiveEl;
  
  if (el) {
    if (currentActiveEl) currentActiveEl.classList.remove('active');
    el.classList.add('active');
    currentActiveEl = el;
  }

  loadingTip.style.display = 'block';
  try {
    if (currentModel) { 
      scene.remove(currentModel); 
      currentModel = null; 
    }
    
    const object = await loadModel(url);
    currentModel = object;
    scene.add(currentModel);

    applyWireframeMode(currentModel, isWireframe);
    
    // 1. 计算包围盒
    const box = new THREE.Box3().setFromObject(currentModel);
    
    // 2. 调整相机
    frameModel(currentModel);
    
    // 3. 传入 3 个参数更新面板
    updateInfoPanel(modelData, currentModel, box);

  } catch (err) {
    console.error('加载模型失败：', url, err);
    if (currentActiveEl === el) {
      el.classList.remove('active');
      currentActiveEl = prevEl;
      if (prevEl) prevEl.classList.add('active');
    }
    alert('模型加载失败：' + decodeURIComponent(url.split('/').pop()) +
          '\n请检查文件是否存在于 models 文件夹，或 CSV 中的文件名是否拼写正确。');
  } finally {
    loadingTip.style.display = 'none';
  }
}

export function updateRendererSize() {
  if (!viewport) return;
  const w = viewport.clientWidth;
  const h = viewport.clientHeight;
  if (w === 0 || h === 0) return;
  camera.aspect = w / h;
  camera.updateProjectionMatrix();
  renderer.setSize(w, h);
}