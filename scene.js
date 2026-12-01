// 宣告全域 Three.js 場景、透視攝影機與渲染器變數
let scene, camera, renderer;
// 宣告視角縮放參數 viewSize，滾輪滾動時改變此數值
let viewSize = 25;
// 宣告儲存所有走路路人與騎腳踏車者的陣列
let travelers = [];
// 宣告 Three.js 時鐘物件，用來計算每一幀的經過時間
let clock;

// 在畫面上顯示除錯或狀態訊息的輔助函式
function showDebugMessage(text, isError = false) {
  // 尋找除錯訊息元素
  let box = document.getElementById('debug-box');
  // 若元素不存在則建立一個新的 div
  if (!box) {
    box = document.createElement('div');
    // 設定元素 ID
    box.id = 'debug-box';
    // 設定固定定位在左上角
    box.style.position = 'fixed';
    // 設定距離上方 10px
    box.style.top = '10px';
    // 設定距離左側 10px
    box.style.left = '10px';
    // 設定高 z-index 確保不被畫布蓋住
    box.style.zIndex = '9999';
    // 設定內距
    box.style.padding = '8px 12px';
    // 設定圓角
    box.style.borderRadius = '6px';
    // 設定字型大小
    box.style.fontSize = '13px';
    // 設定字型
    box.style.fontFamily = 'sans-serif';
    // 加入至 body
    document.body.appendChild(box);
  }
  // 依是否為錯誤設定背景顏色
  box.style.background = isError ? 'rgba(220, 38, 38, 0.92)' : 'rgba(255, 255, 255, 0.88)';
  // 依是否為錯誤設定文字顏色
  box.style.color = isError ? '#ffffff' : '#1d3557';
  // 設定顯示文字
  box.textContent = text;
}

// 初始化 3D 場景的主函式
function initThreeScene() {
  // 使用 try...catch 捕捉初始化過程中的任何錯誤
  try {
    // 檢查 THREE 是否已載入
    if (typeof THREE === 'undefined') {
      throw new Error('THREE 未定義，請檢查網路連線或 index.html 的 Three.js 腳本是否成功載入。');
    }

    // 若先前已有渲染器畫布則移除
    if (renderer && renderer.domElement && renderer.domElement.parentNode) {
      renderer.domElement.parentNode.removeChild(renderer.domElement);
    }

    // 重設角色陣列
    travelers = [];
    // 建立 Three.js 時鐘
    clock = new THREE.Clock();

    // 建立場景物件
    scene = new THREE.Scene();
    // 設定淡藍色背景
    scene.background = new THREE.Color(0xcaf0f8);
    // 設定淡藍色霧氣
    scene.fog = new THREE.FogExp2(0xcaf0f8, 0.01);

    // 取得視窗寬度（至少 1）
    const w = Math.max(window.innerWidth, 1);
    // 取得視窗高度（至少 1）
    const h = Math.max(window.innerHeight, 1);

    // 建立透視攝影機（視角 45 度、長寬比、近平面 0.1、遠平面 1000）
    camera = new THREE.PerspectiveCamera(45, w / h, 0.1, 1000);
    // 設定右上方斜俯視位置
    updateCameraZoom();

    // 建立 WebGL 渲染器並啟用抗鋸齒
    renderer = new THREE.WebGLRenderer({ antialias: true });
    // 設定渲染器尺寸
    renderer.setSize(w, h);
    // 設定像素比上限為 2
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    // 啟用陰影貼圖
    renderer.shadowMap.enabled = true;
    // 設定柔和陰影類型
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    // 將渲染器畫布加入 body
    document.body.appendChild(renderer.domElement);

    // 設定燈光與柔和陰影
    setupLights();
    // 建立淡藍色水面
    createWater();
    // 建立 3 塊方形平台與黃黑斜條紋側邊
    createPlatforms();
    // 建立黃色欄杆橋樑
    createBridges();
    // 建立低多邊形樹、長椅與路燈
    populateProps();
    // 建立走路路人與騎腳踏車的人
    createTravelers();

    // 顯示正常啟動與目前 viewSize
    showDebugMessage('3D 場景已啟動｜滾輪縮放 viewSize: ' + viewSize.toFixed(1), false);
  } catch (err) {
    // 印出錯誤至 Console
    console.error(err);
    // 在畫面上顯示錯誤訊息
    showDebugMessage('初始化錯誤：' + err.message, true);
  }
}

// 依據 viewSize 調整透視攝影機位置（從右上方斜俯視）
function updateCameraZoom() {
  // 攝影機尚未建立時返回
  if (!camera) return;
  // 設定攝影機在右上方（+X, +Y, +Z）斜俯視
  camera.position.set(viewSize * 1.15, viewSize * 0.95, viewSize * 1.15);
  // 讓攝影機注視原點 (0, 0, 0)
  camera.lookAt(0, 0, 0);
  // 同步更新左上角狀態文字
  if (renderer && renderer.domElement) {
    showDebugMessage('3D 場景已啟動｜滾輪縮放 viewSize: ' + viewSize.toFixed(1), false);
  }
}

// 設定環境光、平行光與柔和陰影
function setupLights() {
  // 建立半球光提供柔和環境光
  const hemiLight = new THREE.HemisphereLight(0xffffff, 0x90e0ef, 0.72);
  // 加入半球光至場景
  scene.add(hemiLight);

  // 建立平行光模擬太陽光投射陰影
  const dirLight = new THREE.DirectionalLight(0xfffcf2, 0.85);
  // 設定平行光位置在左上方高處
  dirLight.position.set(-20, 45, 20);
  // 開啟陰影投射
  dirLight.castShadow = true;
  // 設定陰影貼圖寬度
  dirLight.shadow.mapSize.width = 2048;
  // 設定陰影貼圖高度
  dirLight.shadow.mapSize.height = 2048;
  // 設定陰影相機範圍半徑
  const d = 36;
  // 設定左邊界
  dirLight.shadow.camera.left = -d;
  // 設定右邊界
  dirLight.shadow.camera.right = d;
  // 設定上邊界
  dirLight.shadow.camera.top = d;
  // 設定下邊界
  dirLight.shadow.camera.bottom = -d;
  // 設定近平面
  dirLight.shadow.camera.near = 5;
  // 設定遠平面
  dirLight.shadow.camera.far = 120;
  // 設定陰影偏移量減少瑕疵
  dirLight.shadow.bias = -0.0005;
  // 加入平行光至場景
  scene.add(dirLight);
}

// 建立淡藍色水面
function createWater() {
  // 建立大平面作為水面
  const waterGeo = new THREE.PlaneGeometry(300, 300);
  // 建立淡藍色標準材質
  const waterMat = new THREE.MeshStandardMaterial({
    color: 0x90e0ef,
    roughness: 0.25,
    metalness: 0.1
  });
  // 建立水面網格
  const water = new THREE.Mesh(waterGeo, waterMat);
  // 旋轉平面使其水平朝上
  water.rotation.x = -Math.PI / 2;
  // 設定水面高度在 Y = -0.6
  water.position.y = -0.6;
  // 允許水面接收陰影
  water.receiveShadow = true;
  // 加入水面至場景
  scene.add(water);
}

// 繪製黃黑斜條紋 Canvas 貼圖
function createHazardTexture() {
  // 建立 2D 畫布
  const canvas = document.createElement('canvas');
  // 設定寬度
  canvas.width = 128;
  // 設定高度
  canvas.height = 128;
  // 取得 2D 繪圖環境
  const ctx = canvas.getContext('2d');

  // 填滿警示黃色
  ctx.fillStyle = '#ffd166';
  // 繪製背景矩形
  ctx.fillRect(0, 0, 128, 128);

  // 設定深炭黑色斜條紋
  ctx.fillStyle = '#2b2d42';
  // 迴圈繪製 45 度斜條紋
  for (let i = -128; i < 256; i += 32) {
    // 開始路徑
    ctx.beginPath();
    // 移至起點
    ctx.moveTo(i, 0);
    // 畫頂邊
    ctx.lineTo(i + 16, 0);
    // 畫右下斜線
    ctx.lineTo(i - 112, 128);
    // 畫底邊
    ctx.lineTo(i - 128, 128);
    // 閉合路徑
    ctx.closePath();
    // 填滿黑色
    ctx.fill();
  }

  // 建立 Three.js 貼圖物件
  const texture = new THREE.CanvasTexture(canvas);
  // 設定水平重複
  texture.wrapS = THREE.RepeatWrapping;
  // 設定垂直重複
  texture.wrapT = THREE.RepeatWrapping;
  // 設定水平重複次數
  texture.repeat.set(8, 1);
  // 標記貼圖需要更新
  texture.needsUpdate = true;
  // 回傳貼圖
  return texture;
}

// 建立 3 塊浮在水面上的方形平台（側面貼黃黑斜條紋）
function createPlatforms() {
  // 取得黃黑斜條紋貼圖
  const stripeTex = createHazardTexture();
  // 建立側面黃黑斜條紋材質
  const sideMat = new THREE.MeshStandardMaterial({ map: stripeTex, roughness: 0.7 });
  // 建立頂面淺灰白色材質
  const topMat = new THREE.MeshStandardMaterial({ color: 0xf8f9fa, roughness: 0.85 });
  // 建立底面深色材質
  const bottomMat = new THREE.MeshStandardMaterial({ color: 0x495057 });
  // 六面材質陣列：[右, 左, 上, 下, 前, 後]
  const materials = [sideMat, sideMat, topMat, bottomMat, sideMat, sideMat];

  // 3 塊方形平台設定
  const configs = [
    { x: -12, z: -8, size: 12 },
    { x: 10, z: -8, size: 12 },
    { x: 10, z: 12, size: 12 }
  ];

  // 逐一建立平台
  configs.forEach(cfg => {
    // 建立長方體幾何體
    const geo = new THREE.BoxGeometry(cfg.size, 1.2, cfg.size);
    // 建立平台網格
    const mesh = new THREE.Mesh(geo, materials);
    // 設定平台位置（頂面在 Y = 0.3）
    mesh.position.set(cfg.x, -0.3, cfg.z);
    // 開啟投射與接收陰影
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    // 加入場景
    scene.add(mesh);
  });
}

// 建立連接平台之間的黃色欄杆橋樑
function createBridges() {
  // 連接平台 1 與平台 2 的橋樑
  buildSingleBridge(-6, -8, 4, -8);
  // 連接平台 2 與平台 3 的橋樑
  buildSingleBridge(10, -2, 10, 6);
}

// 建立單座橋樑與兩側黃色欄杆
function buildSingleBridge(x1, z1, x2, z2) {
  // 建立橋樑群組
  const bridgeGroup = new THREE.Group();
  // 計算 X 差值
  const dx = x2 - x1;
  // 計算 Z 差值
  const dz = z2 - z1;
  // 計算橋長
  const length = Math.hypot(dx, dz);
  // 設定橋寬
  const width = 3.2;

  // 建立橋面方塊
  const deckGeo = new THREE.BoxGeometry(width, 0.3, length);
  // 建立橋面材質
  const deckMat = new THREE.MeshStandardMaterial({ color: 0xe9ecef, roughness: 0.8 });
  // 建立橋面網格
  const deck = new THREE.Mesh(deckGeo, deckMat);
  // 啟用陰影
  deck.castShadow = true;
  deck.receiveShadow = true;
  // 加入橋樑群組
  bridgeGroup.add(deck);

  // 建立黃色欄杆材質
  const railMat = new THREE.MeshStandardMaterial({ color: 0xffb703, roughness: 0.4 });
  // 左右兩側欄杆 X 偏移量
  const sideOffsets = [-width / 2 + 0.15, width / 2 - 0.15];

  // 建立兩側扶手與欄杆柱
  sideOffsets.forEach(offsetX => {
    // 頂部橫向扶手方塊
    const topRailGeo = new THREE.BoxGeometry(0.15, 0.15, length);
    // 建立扶手網格
    const topRail = new THREE.Mesh(topRailGeo, railMat);
    // 設定扶手高度
    topRail.position.set(offsetX, 0.9, 0);
    // 啟用陰影
    topRail.castShadow = true;
    // 加入橋樑群組
    bridgeGroup.add(topRail);

    // 欄杆柱數量
    const postCount = Math.floor(length / 1.5) + 1;
    // 等距排列欄杆柱
    for (let i = 0; i < postCount; i++) {
      // 計算 Z 位置
      const posZ = -length / 2 + (i * (length / (postCount - 1)));
      // 欄杆柱方塊幾何體
      const postGeo = new THREE.BoxGeometry(0.14, 0.9, 0.14);
      // 建立欄杆柱網格
      const post = new THREE.Mesh(postGeo, railMat);
      // 設定欄杆柱位置
      post.position.set(offsetX, 0.45, posZ);
      // 啟用陰影
      post.castShadow = true;
      // 加入橋樑群組
      bridgeGroup.add(post);
    }
  });

  // 設定橋樑群組中心座標
  bridgeGroup.position.set((x1 + x2) / 2, 0.25, (z1 + z2) / 2);
  // 旋轉橋樑對準起點到終點方向
  bridgeGroup.rotation.y = Math.atan2(dx, dz);
  // 加入場景
  scene.add(bridgeGroup);
}

// 建立低多邊形樹：圓柱樹幹 ＋ 三顆大小不同的綠色或紫色多面體球
function createLowPolyTree(x, z, isPurple = false) {
  // 建立樹木群組
  const treeGroup = new THREE.Group();

  // 圓柱樹幹幾何體
  const trunkGeo = new THREE.CylinderGeometry(0.2, 0.3, 1.8, 8);
  // 深棕色樹幹材質
  const trunkMat = new THREE.MeshStandardMaterial({ color: 0x7f4f24, flatShading: true });
  // 建立樹幹網格
  const trunk = new THREE.Mesh(trunkGeo, trunkMat);
  // 設定樹幹高度
  trunk.position.y = 0.9;
  // 啟用陰影
  trunk.castShadow = true;
  trunk.receiveShadow = true;
  // 加入樹木群組
  treeGroup.add(trunk);

  // 依 isPurple 選擇紫色或綠色多面體球色票
  const palette = isPurple
    ? [0x9d4edd, 0x7b2cbf, 0xc77dff]
    : [0x52b788, 0x40916c, 0x74c69d];

  // 三顆大小不同的多面體球設定
  const spheres = [
    { radius: 1.15, x: 0, y: 2.3, z: 0, color: palette[0] },
    { radius: 0.85, x: 0.45, y: 2.9, z: 0.3, color: palette[1] },
    { radius: 0.65, x: -0.35, y: 3.3, z: -0.2, color: palette[2] }
  ];

  // 逐一建立三顆多面體球
  spheres.forEach(cfg => {
    // 二十面體低多邊形幾何體
    const leafGeo = new THREE.IcosahedronGeometry(cfg.radius, 0);
    // 平面著色材質
    const leafMat = new THREE.MeshStandardMaterial({
      color: cfg.color,
      flatShading: true,
      roughness: 0.8
    });
    // 建立樹冠網格
    const leafMesh = new THREE.Mesh(leafGeo, leafMat);
    // 設定位置
    leafMesh.position.set(cfg.x, cfg.y, cfg.z);
    // 隨機旋轉
    leafMesh.rotation.set(Math.random(), Math.random(), Math.random());
    // 啟用陰影
    leafMesh.castShadow = true;
    leafMesh.receiveShadow = true;
    // 加入樹木群組
    treeGroup.add(leafMesh);
  });

  // 放在平台頂面（Y = 0.3）
  treeGroup.position.set(x, 0.3, z);
  // 加入場景
  scene.add(treeGroup);
}

// 建立低多邊形長椅（方塊 ＋ 圓柱）
function createBench(x, z, rotationY = 0) {
  // 建立長椅群組
  const benchGroup = new THREE.Group();
  // 木頭材質
  const woodMat = new THREE.MeshStandardMaterial({ color: 0xd4a373, roughness: 0.7 });
  // 椅腳材質
  const legMat = new THREE.MeshStandardMaterial({ color: 0x343a40, roughness: 0.5 });

  // 椅面方塊
  const seat = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.12, 0.6), woodMat);
  // 設定椅面高度
  seat.position.set(0, 0.45, 0);
  // 啟用陰影
  seat.castShadow = true;
  seat.receiveShadow = true;
  // 加入長椅群組
  benchGroup.add(seat);

  // 椅背方塊
  const back = new THREE.Mesh(new THREE.BoxGeometry(1.8, 0.5, 0.1), woodMat);
  // 設定椅背位置與角度
  back.position.set(0, 0.75, -0.25);
  back.rotation.x = -0.15;
  // 啟用陰影
  back.castShadow = true;
  back.receiveShadow = true;
  // 加入長椅群組
  benchGroup.add(back);

  // 左右兩根圓柱椅腳
  [-0.7, 0.7].forEach(offsetX => {
    // 建立圓柱椅腳網格
    const leg = new THREE.Mesh(new THREE.CylinderGeometry(0.06, 0.06, 0.45, 8), legMat);
    // 設定椅腳位置
    leg.position.set(offsetX, 0.225, 0);
    // 啟用陰影
    leg.castShadow = true;
    // 加入長椅群組
    benchGroup.add(leg);
  });

  // 設定長椅位置與轉向
  benchGroup.position.set(x, 0.3, z);
  benchGroup.rotation.y = rotationY;
  // 加入場景
  scene.add(benchGroup);
}

// 建立低多邊形路燈（方塊底座 ＋ 圓柱燈桿 ＋ 球形燈罩）
function createStreetLamp(x, z) {
  // 建立路燈群組
  const lampGroup = new THREE.Group();
  // 燈柱材質
  const poleMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42, roughness: 0.4 });
  // 燈罩發光材質
  const bulbMat = new THREE.MeshStandardMaterial({
    color: 0xfff3b0,
    emissive: 0xffd166,
    emissiveIntensity: 0.8
  });

  // 方塊底座
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.3, 0.5), poleMat);
  // 設定底座高度
  base.position.y = 0.15;
  // 啟用陰影
  base.castShadow = true;
  // 加入路燈群組
  lampGroup.add(base);

  // 圓柱燈桿
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.1, 3.2, 8), poleMat);
  // 設定燈桿高度
  pole.position.y = 1.6;
  // 啟用陰影
  pole.castShadow = true;
  // 加入路燈群組
  lampGroup.add(pole);

  // 橫向懸臂方塊
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.7, 0.08, 0.08), poleMat);
  // 設定懸臂位置
  arm.position.set(0.25, 3.15, 0);
  // 啟用陰影
  arm.castShadow = true;
  // 加入路燈群組
  lampGroup.add(arm);

  // 球形燈罩
  const bulb = new THREE.Mesh(new THREE.IcosahedronGeometry(0.25, 1), bulbMat);
  // 設定燈罩位置
  bulb.position.set(0.55, 3.0, 0);
  // 加入路燈群組
  lampGroup.add(bulb);

  // 設定路燈在平台上的座標
  lampGroup.position.set(x, 0.3, z);
  // 加入場景
  scene.add(lampGroup);
}

// 在 3 塊方形平台上放置樹（含紫色樹）、長椅與路燈
function populateProps() {
  // 平台 1 物件
  createLowPolyTree(-15.5, -11.5, false);
  createLowPolyTree(-15.0, -4.5, true);
  createLowPolyTree(-9.0, -11.8, false);
  createBench(-12.0, -11.2, 0);
  createStreetLamp(-8.5, -5.5);

  // 平台 2 物件
  createLowPolyTree(13.5, -11.5, true);
  createLowPolyTree(14.0, -5.0, false);
  createLowPolyTree(7.0, -11.5, false);
  createBench(13.2, -8.0, -Math.PI / 2);
  createStreetLamp(6.8, -5.5);

  // 平台 3 物件
  createLowPolyTree(13.8, 15.2, false);
  createLowPolyTree(6.5, 14.8, true);
  createLowPolyTree(13.5, 8.8, false);
  createBench(10.0, 15.2, Math.PI);
  createStreetLamp(13.0, 7.0);
}

// 路人與單車騎士類別：可從一個路徑點移動到另一個路徑點
class Traveler {
  // 建構子初始化類型、路徑點與速度
  constructor(type, waypoints, speed) {
    // 角色類型 ('walker' 或 'cyclist')
    this.type = type;
    // 路徑點陣列
    this.waypoints = waypoints;
    // 移動速度
    this.speed = speed;
    // 目前起點索引
    this.currentIdx = 0;
    // 下一個目標點索引
    this.targetIdx = waypoints.length > 1 ? 1 : 0;
    // 移動方向（1 正向，-1 反向折返）
    this.direction = 1;
    // 動畫相位計時器
    this.animTime = Math.random() * 10;
    // 角色 3D 群組
    this.mesh = new THREE.Group();

    // 依類型建立模型
    if (this.type === 'cyclist') {
      this.buildCyclistMesh();
    } else {
      this.buildWalkerMesh();
    }

    // 設定初始座標
    const startPt = this.waypoints[0];
    this.mesh.position.set(startPt.x, 0.3, startPt.z);
    // 加入場景
    scene.add(this.mesh);
  }

  // 建立走路路人模型
  buildWalkerMesh() {
    // 衣服顏色候選
    const colors = [0xe63946, 0x457b9d, 0x2a9d8f, 0xf4a261];
    // 隨機衣服材質
    const shirtMat = new THREE.MeshStandardMaterial({
      color: colors[Math.floor(Math.random() * colors.length)]
    });
    // 膚色材質
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2 });
    // 褲子材質
    const pantsMat = new THREE.MeshStandardMaterial({ color: 0x1d3557 });

    // 身體方塊
    const body = new THREE.Mesh(new THREE.BoxGeometry(0.4, 0.55, 0.25), shirtMat);
    // 設定身體高度
    body.position.y = 0.75;
    // 啟用陰影
    body.castShadow = true;
    // 加入群組
    this.mesh.add(body);

    // 頭部球體
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.18, 10, 10), skinMat);
    // 設定頭部高度
    head.position.y = 1.22;
    // 啟用陰影
    head.castShadow = true;
    // 加入群組
    this.mesh.add(head);

    // 左腿圓柱
    this.leftLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), pantsMat);
    // 設定左腿位置
    this.leftLeg.position.set(-0.1, 0.25, 0);
    // 啟用陰影
    this.leftLeg.castShadow = true;
    // 加入群組
    this.mesh.add(this.leftLeg);

    // 右腿圓柱
    this.rightLeg = new THREE.Mesh(new THREE.CylinderGeometry(0.07, 0.07, 0.5, 8), pantsMat);
    // 設定右腿位置
    this.rightLeg.position.set(0.1, 0.25, 0);
    // 啟用陰影
    this.rightLeg.castShadow = true;
    // 加入群組
    this.mesh.add(this.rightLeg);
  }

  // 建立騎腳踏車的人模型
  buildCyclistMesh() {
    // 車架材質
    const bikeMat = new THREE.MeshStandardMaterial({ color: 0xef233c });
    // 車輪與把手材質
    const wheelMat = new THREE.MeshStandardMaterial({ color: 0x2b2d42 });
    // 騎士上衣材質
    const riderMat = new THREE.MeshStandardMaterial({ color: 0x3a86ff });
    // 騎士頭部材質
    const skinMat = new THREE.MeshStandardMaterial({ color: 0xffcdb2 });

    // 車輪圓柱幾何體
    const wheelGeo = new THREE.CylinderGeometry(0.28, 0.28, 0.08, 12);
    // 旋轉成車輪方向
    wheelGeo.rotateZ(Math.PI / 2);

    // 前輪網格
    this.frontWheel = new THREE.Mesh(wheelGeo, wheelMat);
    // 設定前輪位置
    this.frontWheel.position.set(0, 0.28, 0.45);
    // 啟用陰影
    this.frontWheel.castShadow = true;
    // 加入群組
    this.mesh.add(this.frontWheel);

    // 後輪網格
    this.backWheel = new THREE.Mesh(wheelGeo, wheelMat);
    // 設定後輪位置
    this.backWheel.position.set(0, 0.28, -0.45);
    // 啟用陰影
    this.backWheel.castShadow = true;
    // 加入群組
    this.mesh.add(this.backWheel);

    // 車架方塊
    const frame = new THREE.Mesh(new THREE.BoxGeometry(0.1, 0.15, 0.9), bikeMat);
    // 設定車架位置
    frame.position.set(0, 0.42, 0);
    // 啟用陰影
    frame.castShadow = true;
    // 加入群組
    this.mesh.add(frame);

    // 車把手圓柱
    const handleBar = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.5, 8), wheelMat);
    // 旋轉把手為橫向
    handleBar.rotation.z = Math.PI / 2;
    // 設定把手位置
    handleBar.position.set(0, 0.75, 0.38);
    // 加入群組
    this.mesh.add(handleBar);

    // 騎士身體方塊
    const riderBody = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.5, 0.24), riderMat);
    // 設定騎士身體位置與前傾角度
    riderBody.position.set(0, 0.85, -0.05);
    riderBody.rotation.x = 0.25;
    // 啟用陰影
    riderBody.castShadow = true;
    // 加入群組
    this.mesh.add(riderBody);

    // 騎士頭部球體
    const riderHead = new THREE.Mesh(new THREE.SphereGeometry(0.17, 10, 10), skinMat);
    // 設定騎士頭部位置
    riderHead.position.set(0, 1.25, 0.05);
    // 啟用陰影
    riderHead.castShadow = true;
    // 加入群組
    this.mesh.add(riderHead);
  }

  // 每幀更新移動與動畫
  update(dt) {
    // 路徑點少於 2 個則不移動
    if (!this.waypoints || this.waypoints.length < 2) return;

    // 取得目標路徑點
    const target = this.waypoints[this.targetIdx];
    // 計算 X 距離差
    const dx = target.x - this.mesh.position.x;
    // 計算 Z 距離差
    const dz = target.z - this.mesh.position.z;
    // 計算距離
    const dist = Math.hypot(dx, dz);

    // 到達目標點附近時切換下一個點
    if (dist < 0.15) {
      // 更新目前點索引
      this.currentIdx = this.targetIdx;
      // 計算下一個索引
      this.targetIdx += this.direction;

      // 到達末端則折返
      if (this.targetIdx >= this.waypoints.length) {
        this.direction = -1;
        this.targetIdx = this.waypoints.length - 2;
      } else if (this.targetIdx < 0) {
        // 回到起點則正向繼續
        this.direction = 1;
        this.targetIdx = 1;
      }
    } else {
      // 計算位移
      const moveX = (dx / dist) * this.speed * dt;
      // 計算 Z 位移
      const moveZ = (dz / dist) * this.speed * dt;
      // 更新位置
      this.mesh.position.x += moveX;
      this.mesh.position.z += moveZ;
      // 面向前進方向
      this.mesh.rotation.y = Math.atan2(dx, dz);
    }

    // 累加動畫計時
    this.animTime += dt * this.speed * 4;

    // 走路雙腿擺動
    if (this.type === 'walker') {
      this.leftLeg.rotation.x = Math.sin(this.animTime) * 0.5;
      this.rightLeg.rotation.x = -Math.sin(this.animTime) * 0.5;
    } else if (this.type === 'cyclist') {
      // 騎車車輪轉動
      this.frontWheel.rotation.x += dt * this.speed * 3;
      this.backWheel.rotation.x += dt * this.speed * 3;
    }
  }
}

// 建立多個走路路人與騎腳踏車的人
function createTravelers() {
  // 跨平台長路線
  const longRoute = [
    { x: -12, z: -8 },
    { x: -6, z: -8 },
    { x: 4, z: -8 },
    { x: 10, z: -8 },
    { x: 10, z: -2 },
    { x: 10, z: 6 },
    { x: 10, z: 12 }
  ];
  // 新增單車騎士 1
  travelers.push(new Traveler('cyclist', longRoute, 4.2));

  // 新增反向單車騎士 2
  travelers.push(new Traveler('cyclist', [...longRoute].reverse(), 3.8));

  // 走路路人 1 路線
  const walkRoute1 = [
    { x: -12, z: -8 },
    { x: -6, z: -8 },
    { x: 4, z: -8 },
    { x: 9, z: -8 }
  ];
  // 新增走路路人 1
  travelers.push(new Traveler('walker', walkRoute1, 1.6));

  // 走路路人 2 路線
  const walkRoute2 = [
    { x: 10, z: -7 },
    { x: 10, z: -2 },
    { x: 10, z: 6 },
    { x: 10, z: 11 }
  ];
  // 新增走路路人 2
  travelers.push(new Traveler('walker', walkRoute2, 1.4));

  // 走路路人 3 路線
  const walkRoute3 = [
    { x: 10, z: 13.5 },
    { x: 12.2, z: 10.5 }
  ];
  // 新增走路路人 3
  travelers.push(new Traveler('walker', walkRoute3, 1.2));
}

// 更新並渲染 3D 場景
function renderThreeScene() {
  // 若尚未建立完成則返回
  if (!renderer || !scene || !camera || !clock) return;

  // 取得時間差（上限 0.1 秒）
  const dt = Math.min(clock.getDelta(), 0.1);

  // 更新所有路人與單車騎士
  for (let i = 0; i < travelers.length; i++) {
    travelers[i].update(dt);
  }

  // 渲染畫面
  renderer.render(scene, camera);
}
