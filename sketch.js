// p5.js 初始化函式，啟動時執行一次
function setup() {
  // 建立 1x1 畫布以啟用 p5 事件生命週期
  const c = createCanvas(1, 1);
  // 隱藏 p5 自身 2D 畫布
  c.elt.style.display = 'none';
  // 呼叫 scene.js 初始化 Three.js 場景
  initThreeScene();
}

// p5.js 主繪圖迴圈，每幀自動執行
function draw() {
  // 呼叫 scene.js 更新角色與渲染 3D 畫面
  renderThreeScene();
}

// p5.js 滑鼠滾輪事件：改變 viewSize 縮放場景
function mouseWheel(event) {
  // 依滾輪增量調整 viewSize
  viewSize += event.delta * 0.015;
  // 限制 viewSize 介於 10 到 55 之間
  viewSize = constrain(viewSize, 10, 55);
  // 更新攝影機縮放位置
  updateCameraZoom();
  // 阻止瀏覽器預設頁面捲動
  return false;
}

// p5.js 視窗大小改變事件：同步更新攝影機長寬比與渲染器尺寸
function windowResized() {
  // 若攝影機與渲染器皆已建立
  if (!camera || !renderer) return;
  // 取得最新寬度
  const w = Math.max(window.innerWidth, 1);
  // 取得最新高度
  const h = Math.max(window.innerHeight, 1);
  // 更新透視攝影機長寬比
  camera.aspect = w / h;
  // 更新投影矩陣
  camera.updateProjectionMatrix();
  // 更新渲染器尺寸
  renderer.setSize(w, h);
}
