import './style.css';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { GLTFExporter } from 'three/examples/jsm/exporters/GLTFExporter.js';
import { mergeGeometries } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

const SAMPLE_SVG = `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 420 420" fill="none">
  <path d="M210 20l40 41 57-7 20 54 56 13-7 57 41 40-41 40 7 57-56 13-20 54-57-7-40 41-40-41-57 7-20-54-56-13 7-57-41-40 41-40-7-57 56-13 20-54 57 7 40-41z" fill="#c6a06b"/>
  <path d="M210 78c73 0 132 59 132 132s-59 132-132 132-132-59-132-132 59-132 132-132zm0 25c-59 0-107 48-107 107s48 107 107 107 107-48 107-107-48-107-107-107z" fill="#e5d0ac"/>
  <path d="M146 258c16 0 29 13 29 29s-13 29-29 29-29-13-29-29 13-29 29-29zm128-90c16 0 29 13 29 29s-13 29-29 29-29-13-29-29 13-29 29-29z" fill="#f8ebd4"/>
  <path d="M148 270l26-15m95-65l26-15" stroke="#2a1a0e" stroke-width="16" stroke-linecap="round"/>
  <path d="M213 120l22 18-7 28h-30l-7-28 22-18zm0 136l22 18-7 28h-30l-7-28 22-18z" fill="#f6e4c8"/>
</svg>`;

const DEFAULT_OPTIONS = {
  mode: 'auto',
  includeFills: true,
  includeStrokes: true,
  depth: 8,
  layerStep: 0.08,
  curveSegments: 12,
  steps: 1,
  bevelEnabled: true,
  bevelThickness: 0.9,
  bevelSize: 0.5,
  bevelOffset: 0,
  bevelSegments: 3,
  strokeWidthMultiplier: 1,
  strokeArcDivisions: 12,
  strokeMinDistance: 0.001,
  mergeByMaterial: true,
  normalizeSize: true,
  targetSize: 120,
  centerModel: true,
  liftToGround: true,
  flipY: true,
  materialMode: 'source',
  singleColor: '#d0ae7d',
  tintColor: '#f0b26f',
  tintStrength: 0.35,
  metalness: 0.6,
  roughness: 0.4,
  envMapIntensity: 1,
  opacity: 1,
  doubleSided: false,
  backgroundColor: '#b8f0ed',
  transparentPreview: false,
  exposure: 1.15,
  autoRotate: true,
  hemiSkyColor: '#faf6ef',
  hemiGroundColor: '#1f3e52',
  hemiIntensity: 0.9,
  keyColor: '#ffffff',
  keyIntensity: 1.25,
  fillColor: '#b6d4ff',
  fillIntensity: 0.45,
  rasterResolution: 2048,
  rasterThickness: 1,
  autoRebuild: true,
  filename: 'svg-model'
};

const app = document.querySelector('#app');
app.innerHTML = `
<div class="app-shell">
  <header class="glass-card topbar">
    <div>
      <h1>SVG → GLB Studio</h1>
      <p>Vector extrusion + fallback raster mode with downloadable GLB, PNG, and JPEG export</p>
    </div>
    <div class="top-actions">
      <button id="loadSample" class="glass-button">Load Sample</button>
      <button id="rebuild" class="glass-button">Rebuild</button>
      <button id="downloadPng" class="glass-button" disabled>Download PNG</button>
      <button id="downloadJpeg" class="glass-button" disabled>Download JPEG</button>
      <button id="download" class="glass-button primary" disabled>Download GLB</button>
    </div>
  </header>

  <main class="workspace">
    <section class="glass-card viewer-card">
      <div class="drop-zone" id="dropZone">
        <canvas id="viewerCanvas" aria-label="3D preview"></canvas>
        <div class="viewer-hud">
          <p id="status" class="status info">Drop or upload an SVG to begin.</p>
          <div id="stats" class="stats">No geometry generated yet.</div>
        </div>
      </div>
    </section>

    <aside class="glass-card controls">
      <section class="group">
        <h2>Input</h2>
        <label class="field">
          <span>Upload SVG</span>
          <input id="svgFile" type="file" accept=".svg,image/svg+xml" />
        </label>
        <label class="field">
          <span>Paste SVG source</span>
          <textarea id="svgText" rows="5" spellcheck="false" placeholder="Paste raw &lt;svg&gt; markup here"></textarea>
        </label>
        <div class="row-buttons">
          <button id="useText" class="glass-button">Use Pasted SVG</button>
          <button id="resetOptions" class="glass-button">Reset Options</button>
        </div>
      </section>

      <section class="group">
        <h2>Conversion</h2>
        <label class="field"><span>Mode</span><select id="mode"><option value="auto">Auto (vector then fallback)</option><option value="vector">Vector Extrusion</option><option value="raster">Raster Billboard</option></select></label>
        <label class="field check"><input id="includeFills" type="checkbox" /><span>Include fills</span></label>
        <label class="field check"><input id="includeStrokes" type="checkbox" /><span>Include strokes</span></label>
        <label class="field"><span>Depth</span><input id="depth" type="number" min="0" max="60" step="0.1" /></label>
        <label class="field"><span>Layer step</span><input id="layerStep" type="number" min="0" max="4" step="0.01" /></label>
        <label class="field"><span>Curve segments</span><input id="curveSegments" type="number" min="2" max="64" step="1" /></label>
        <label class="field"><span>Steps</span><input id="steps" type="number" min="1" max="8" step="1" /></label>
        <label class="field check"><input id="bevelEnabled" type="checkbox" /><span>Enable bevel</span></label>
        <label class="field"><span>Bevel thickness</span><input id="bevelThickness" type="number" min="0" max="12" step="0.1" /></label>
        <label class="field"><span>Bevel size</span><input id="bevelSize" type="number" min="0" max="12" step="0.1" /></label>
        <label class="field"><span>Bevel offset</span><input id="bevelOffset" type="number" min="-6" max="6" step="0.05" /></label>
        <label class="field"><span>Bevel segments</span><input id="bevelSegments" type="number" min="0" max="12" step="1" /></label>
        <label class="field"><span>Stroke width multiplier</span><input id="strokeWidthMultiplier" type="number" min="0.1" max="12" step="0.1" /></label>
        <label class="field"><span>Stroke arc divisions</span><input id="strokeArcDivisions" type="number" min="2" max="48" step="1" /></label>
        <label class="field"><span>Stroke min distance</span><input id="strokeMinDistance" type="number" min="0.0001" max="1" step="0.0001" /></label>
        <label class="field check"><input id="mergeByMaterial" type="checkbox" /><span>Merge meshes by material</span></label>
        <label class="field check"><input id="normalizeSize" type="checkbox" /><span>Normalize scale</span></label>
        <label class="field"><span>Target size</span><input id="targetSize" type="number" min="1" max="1000" step="1" /></label>
        <label class="field check"><input id="centerModel" type="checkbox" /><span>Center model</span></label>
        <label class="field check"><input id="liftToGround" type="checkbox" /><span>Lift base to Z=0</span></label>
        <label class="field check"><input id="flipY" type="checkbox" /><span>Flip Y axis to 3D coordinates</span></label>
      </section>

      <section class="group">
        <h2>Material</h2>
        <label class="field"><span>Color mode</span><select id="materialMode"><option value="source">Use SVG source colors</option><option value="tint">Tint source colors</option><option value="single">Use single color</option></select></label>
        <label class="field"><span>Single color</span><input id="singleColor" type="color" /></label>
        <label class="field"><span>Tint color</span><input id="tintColor" type="color" /></label>
        <label class="field"><span>Tint strength</span><input id="tintStrength" type="number" min="0" max="1" step="0.01" /></label>
        <label class="field"><span>Metalness</span><input id="metalness" type="number" min="0" max="1" step="0.01" /></label>
        <label class="field"><span>Roughness</span><input id="roughness" type="number" min="0" max="1" step="0.01" /></label>
        <label class="field"><span>Environment intensity</span><input id="envMapIntensity" type="number" min="0" max="10" step="0.05" /></label>
        <label class="field"><span>Opacity</span><input id="opacity" type="number" min="0.01" max="1" step="0.01" /></label>
        <label class="field check"><input id="doubleSided" type="checkbox" /><span>Double-sided materials</span></label>
      </section>

      <section class="group">
        <h2>Lighting</h2>
        <label class="field"><span>Sky light color</span><input id="hemiSkyColor" type="color" /></label>
        <label class="field"><span>Ground light color</span><input id="hemiGroundColor" type="color" /></label>
        <label class="field"><span>Sky light intensity</span><input id="hemiIntensity" type="number" min="0" max="8" step="0.05" /></label>
        <label class="field"><span>Key light color</span><input id="keyColor" type="color" /></label>
        <label class="field"><span>Key light intensity</span><input id="keyIntensity" type="number" min="0" max="8" step="0.05" /></label>
        <label class="field"><span>Fill light color</span><input id="fillColor" type="color" /></label>
        <label class="field"><span>Fill light intensity</span><input id="fillIntensity" type="number" min="0" max="8" step="0.05" /></label>
      </section>

      <section class="group">
        <h2>Preview & Export</h2>
        <label class="field"><span>Background color</span><input id="backgroundColor" type="color" /></label>
        <label class="field check"><input id="transparentPreview" type="checkbox" /><span>Transparent preview background</span></label>
        <label class="field"><span>Exposure</span><input id="exposure" type="number" min="0.1" max="5" step="0.01" /></label>
        <label class="field check"><input id="autoRotate" type="checkbox" /><span>Auto rotate camera</span></label>
        <label class="field"><span>Raster resolution</span><input id="rasterResolution" type="number" min="256" max="8192" step="64" /></label>
        <label class="field"><span>Raster thickness</span><input id="rasterThickness" type="number" min="0" max="100" step="0.1" /></label>
        <label class="field check"><input id="autoRebuild" type="checkbox" /><span>Auto rebuild on option changes</span></label>
        <label class="field"><span>Export filename</span><input id="filename" type="text" maxlength="120" /></label>
      </section>
    </aside>
  </main>
</div>
`;

const state = structuredClone(DEFAULT_OPTIONS);
let currentSvgText = SAMPLE_SVG;
let currentSvgName = 'sample-badge';
let currentModel = null;
let rebuildTimer = null;
let buildToken = 0;

const renderer = new THREE.WebGLRenderer({
  canvas: document.querySelector('#viewerCanvas'),
  antialias: true,
  alpha: true,
  powerPreference: 'high-performance'
});
renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
renderer.setSize(300, 300, false);
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.outputColorSpace = THREE.SRGBColorSpace;

const scene = new THREE.Scene();
const camera = new THREE.PerspectiveCamera(42, 1, 0.1, 2000);
camera.position.set(160, 110, 160);

const controls = new OrbitControls(camera, renderer.domElement);
controls.enableDamping = true;
controls.dampingFactor = 0.08;
controls.autoRotateSpeed = 1.7;

const hemiLight = new THREE.HemisphereLight(0xfaf6ef, 0x1f3e52, 0.9);
scene.add(hemiLight);

const keyLight = new THREE.DirectionalLight(0xffffff, 1.25);
keyLight.position.set(80, 140, 120);
scene.add(keyLight);

const fillLight = new THREE.DirectionalLight(0xb6d4ff, 0.45);
fillLight.position.set(-80, -40, 90);
scene.add(fillLight);

const ground = new THREE.GridHelper(280, 20, 0x6ea0b6, 0x9bc8d5);
ground.position.z = -0.02;
scene.add(ground);

const pmrem = new THREE.PMREMGenerator(renderer);
scene.environment = pmrem.fromScene(new THREE.Scene(), 0.04).texture;
pmrem.dispose();

const dom = {
  status: document.querySelector('#status'),
  stats: document.querySelector('#stats'),
  svgFile: document.querySelector('#svgFile'),
  svgText: document.querySelector('#svgText'),
  useText: document.querySelector('#useText'),
  loadSample: document.querySelector('#loadSample'),
  rebuild: document.querySelector('#rebuild'),
  downloadPng: document.querySelector('#downloadPng'),
  downloadJpeg: document.querySelector('#downloadJpeg'),
  download: document.querySelector('#download'),
  resetOptions: document.querySelector('#resetOptions'),
  dropZone: document.querySelector('#dropZone')
};

const sceneOptionKeys = new Set([
  'backgroundColor',
  'transparentPreview',
  'exposure',
  'autoRotate',
  'hemiSkyColor',
  'hemiGroundColor',
  'hemiIntensity',
  'keyColor',
  'keyIntensity',
  'fillColor',
  'fillIntensity'
]);
const numericOptionKeys = [
  'depth',
  'layerStep',
  'curveSegments',
  'steps',
  'bevelThickness',
  'bevelSize',
  'bevelOffset',
  'bevelSegments',
  'strokeWidthMultiplier',
  'strokeArcDivisions',
  'strokeMinDistance',
  'targetSize',
  'metalness',
  'roughness',
  'envMapIntensity',
  'tintStrength',
  'opacity',
  'exposure',
  'hemiIntensity',
  'keyIntensity',
  'fillIntensity',
  'rasterResolution',
  'rasterThickness'
];
const booleanOptionKeys = [
  'includeFills',
  'includeStrokes',
  'bevelEnabled',
  'mergeByMaterial',
  'normalizeSize',
  'centerModel',
  'liftToGround',
  'flipY',
  'doubleSided',
  'transparentPreview',
  'autoRotate',
  'autoRebuild'
];
const stringOptionKeys = [
  'mode',
  'materialMode',
  'singleColor',
  'tintColor',
  'backgroundColor',
  'hemiSkyColor',
  'hemiGroundColor',
  'keyColor',
  'fillColor',
  'filename'
];

wireControls();
hydrateForm();
applySceneOptions();
attachInputHandlers();
setStatus('Sample SVG loaded. Adjust options and export your GLB/PNG/JPEG.', 'info');
dom.svgText.value = SAMPLE_SVG;
scheduleRebuild(true);

window.addEventListener('resize', onResize);
renderer.domElement.addEventListener('pointerdown', () => {
  controls.autoRotate = false;
  state.autoRotate = false;
  const autoRotateCheckbox = document.querySelector('#autoRotate');
  if (autoRotateCheckbox) autoRotateCheckbox.checked = false;
});
onResize();
animate();

function wireControls() {
  for (const key of numericOptionKeys) {
    const input = document.querySelector(`#${key}`);
    if (!input) continue;

    input.addEventListener('input', () => {
      state[key] = Number.parseFloat(input.value);
      if (!Number.isFinite(state[key])) state[key] = DEFAULT_OPTIONS[key];
      if (sceneOptionKeys.has(key)) {
        applySceneOptions();
        return;
      }
      scheduleRebuild();
    });
  }

  for (const key of booleanOptionKeys) {
    const input = document.querySelector(`#${key}`);
    if (!input) continue;

    input.addEventListener('change', () => {
      state[key] = input.checked;
      if (sceneOptionKeys.has(key)) {
        applySceneOptions();
        return;
      }
      scheduleRebuild();
    });
  }

  for (const key of stringOptionKeys) {
    const input = document.querySelector(`#${key}`);
    if (!input) continue;

    const eventName = input.tagName === 'SELECT' ? 'change' : 'input';
    input.addEventListener(eventName, () => {
      state[key] = input.value;
      if (sceneOptionKeys.has(key)) {
        applySceneOptions();
        return;
      }
      if (key === 'filename') return;
      scheduleRebuild();
    });
  }
}

function hydrateForm() {
  for (const key of numericOptionKeys) {
    const input = document.querySelector(`#${key}`);
    if (input) input.value = String(state[key]);
  }

  for (const key of booleanOptionKeys) {
    const input = document.querySelector(`#${key}`);
    if (input) input.checked = Boolean(state[key]);
  }

  for (const key of stringOptionKeys) {
    const input = document.querySelector(`#${key}`);
    if (input) input.value = String(state[key]);
  }
}

function attachInputHandlers() {
  dom.svgFile.addEventListener('change', async (event) => {
    const file = event.target.files?.[0];
    if (!file) return;

    await loadSvgFromFile(file);
  });

  dom.useText.addEventListener('click', () => {
    const value = dom.svgText.value.trim();
    if (!value.startsWith('<svg')) {
      setStatus('Pasted content does not look like SVG markup.', 'error');
      return;
    }

    currentSvgText = value;
    currentSvgName = 'pasted-svg';
    state.filename = currentSvgName;
    document.querySelector('#filename').value = state.filename;
    setStatus('Using pasted SVG source.', 'info');
    scheduleRebuild(true);
  });

  dom.loadSample.addEventListener('click', () => {
    currentSvgText = SAMPLE_SVG;
    currentSvgName = 'sample-badge';
    state.filename = currentSvgName;
    document.querySelector('#filename').value = state.filename;
    dom.svgText.value = SAMPLE_SVG;
    setStatus('Sample SVG loaded.', 'info');
    scheduleRebuild(true);
  });

  dom.rebuild.addEventListener('click', () => scheduleRebuild(true));

  dom.downloadPng.addEventListener('click', async () => {
    await exportImage('png');
  });

  dom.downloadJpeg.addEventListener('click', async () => {
    await exportImage('jpeg');
  });

  dom.download.addEventListener('click', async () => {
    await exportGlb();
  });

  dom.resetOptions.addEventListener('click', () => {
    Object.assign(state, structuredClone(DEFAULT_OPTIONS));
    hydrateForm();
    applySceneOptions();
    setStatus('Options reset to defaults.', 'info');
    scheduleRebuild(true);
  });

  dom.dropZone.addEventListener('dragover', (event) => {
    event.preventDefault();
    dom.dropZone.classList.add('dragging');
  });

  dom.dropZone.addEventListener('dragleave', () => {
    dom.dropZone.classList.remove('dragging');
  });

  dom.dropZone.addEventListener('drop', async (event) => {
    event.preventDefault();
    dom.dropZone.classList.remove('dragging');

    const file = event.dataTransfer?.files?.[0];
    if (!file) return;

    await loadSvgFromFile(file);
  });
}

async function loadSvgFromFile(file) {
  if (!file.name.toLowerCase().endsWith('.svg') && file.type !== 'image/svg+xml') {
    setStatus('Only SVG files are supported.', 'error');
    return;
  }

  try {
    const text = await file.text();
    currentSvgText = text;
    currentSvgName = file.name.replace(/\.svg$/i, '') || 'svg-model';
    state.filename = currentSvgName;
    document.querySelector('#filename').value = state.filename;
    dom.svgText.value = text;
    setStatus(`Loaded ${file.name}.`, 'info');
    scheduleRebuild(true);
  } catch (error) {
    setStatus(`Failed to read file: ${error.message}`, 'error');
  }
}

function applySceneOptions() {
  renderer.toneMappingExposure = clamp(state.exposure, 0.1, 5);
  controls.autoRotate = Boolean(state.autoRotate);

  hemiLight.color.set(safeColor(state.hemiSkyColor, '#faf6ef'));
  hemiLight.groundColor.set(safeColor(state.hemiGroundColor, '#1f3e52'));
  hemiLight.intensity = clamp(state.hemiIntensity, 0, 8);

  keyLight.color.set(safeColor(state.keyColor, '#ffffff'));
  keyLight.intensity = clamp(state.keyIntensity, 0, 8);

  fillLight.color.set(safeColor(state.fillColor, '#b6d4ff'));
  fillLight.intensity = clamp(state.fillIntensity, 0, 8);

  if (state.transparentPreview) {
    renderer.setClearColor(0x000000, 0);
    scene.background = null;
  } else {
    const color = safeColor(state.backgroundColor, '#b8f0ed');
    renderer.setClearColor(color, 1);
    scene.background = new THREE.Color(color);
  }
}

function scheduleRebuild(force = false) {
  if (!force && !state.autoRebuild) return;

  if (rebuildTimer) {
    window.clearTimeout(rebuildTimer);
  }

  rebuildTimer = window.setTimeout(() => {
    rebuildTimer = null;
    rebuildModel();
  }, force ? 0 : 150);
}

async function rebuildModel() {
  if (!currentSvgText.trim()) {
    setStatus('Provide an SVG first.', 'error');
    return;
  }

  const token = ++buildToken;
  setControlsBusy(true);
  setStatus('Converting SVG to mesh...', 'busy');

  try {
    const analysis = inspectSvg(currentSvgText);
    const warnings = [...analysis.warnings];

    let result;
    if (state.mode === 'vector') {
      result = buildVectorModel(currentSvgText, state);
    } else if (state.mode === 'raster') {
      result = await buildRasterModel(currentSvgText, state);
    } else {
      try {
        result = buildVectorModel(currentSvgText, state);
      } catch (error) {
        warnings.push(`Vector mode failed (${error.message}). Switched to raster fallback.`);
        result = await buildRasterModel(currentSvgText, state);
      }
    }

    if (token !== buildToken) {
      disposeObject(result.group);
      return;
    }

    if (currentModel) {
      scene.remove(currentModel);
      disposeObject(currentModel);
    }

    currentModel = result.group;
    scene.add(currentModel);
    fitCameraToObject(currentModel);

    const warningText = warnings.length > 0 ? ` Warnings: ${warnings.join(' ')}` : '';
    const modeLabel = result.modeUsed === 'vector' ? 'Vector extrusion' : 'Raster fallback';
    setStatus(`${modeLabel} ready.${warningText}`.trim(), warnings.length > 0 ? 'warn' : 'success');

    dom.stats.textContent = [
      `Mode: ${modeLabel}`,
      `Paths: ${result.stats.paths}`,
      `Meshes: ${result.stats.meshes}`,
      `Vertices: ${result.stats.vertices}`,
      `Triangles: ${result.stats.triangles}`,
      `Skipped paths: ${result.stats.skippedPaths}`
    ].join(' • ');

    setExportButtonsDisabled(false);
  } catch (error) {
    if (token !== buildToken) return;

    if (currentModel) {
      scene.remove(currentModel);
      disposeObject(currentModel);
      currentModel = null;
    }

    setExportButtonsDisabled(true);
    dom.stats.textContent = 'No geometry generated yet.';
    setStatus(error.message || 'Failed to convert SVG.', 'error');
  } finally {
    if (token === buildToken) {
      setControlsBusy(false);
    }
  }
}

function inspectSvg(svgText) {
  const doc = new DOMParser().parseFromString(svgText, 'image/svg+xml');
  const parserError = doc.querySelector('parsererror');
  if (parserError || doc.documentElement.nodeName.toLowerCase() === 'parsererror') {
    throw new Error('SVG parsing failed. Check markup and XML validity.');
  }

  if (doc.documentElement.nodeName.toLowerCase() !== 'svg') {
    throw new Error('Input is not an <svg> document.');
  }

  const warningTags = ['text', 'filter', 'mask', 'pattern', 'foreignObject', 'image', 'linearGradient', 'radialGradient'];
  const found = warningTags.filter((tag) => doc.querySelector(tag));
  const warnings = [];

  if (found.length > 0) {
    warnings.push(`Complex nodes found (${found.join(', ')}). Some details may differ in vector mode.`);
  }

  return { warnings };
}

function buildVectorModel(svgText, options) {
  const loader = new SVGLoader();
  const data = loader.parse(svgText);
  if (!data.paths || data.paths.length === 0) {
    throw new Error('No vector paths found in SVG.');
  }

  const group = new THREE.Group();
  group.name = 'VectorSVGRoot';

  const extrudeSettings = {
    depth: Math.max(0, options.depth),
    steps: Math.max(1, Math.round(options.steps)),
    curveSegments: Math.max(2, Math.round(options.curveSegments)),
    bevelEnabled: Boolean(options.bevelEnabled),
    bevelThickness: Math.max(0, options.bevelThickness),
    bevelSize: Math.max(0, options.bevelSize),
    bevelOffset: options.bevelOffset,
    bevelSegments: Math.max(0, Math.round(options.bevelSegments))
  };

  const materialBuckets = new Map();
  const materialCache = new Map();
  let skippedPaths = 0;

  data.paths.forEach((path, pathIndex) => {
    const style = path.userData?.style || {};
    const pathOffset = pathIndex * Math.max(0, options.layerStep);

    try {
      if (options.includeFills) {
        const fillOpacity = resolveOpacity(style.fillOpacity, style.opacity);
        const fillColor = resolveSvgColor(style.fill, path.color?.getStyle?.(), '#ffffff');
        if (fillOpacity > 0 && style.fill !== 'none') {
          const shapes = SVGLoader.createShapes(path);
          for (const shape of shapes) {
            let geometry = new THREE.ExtrudeGeometry(shape, extrudeSettings);
            geometry.translate(0, 0, pathOffset);
            if (options.flipY) geometry.scale(1, -1, 1);
            geometry.computeVertexNormals();
            geometry = ensureNonIndexed(geometry);

            addMeshGeometry({
              geometry,
              group,
              materialBuckets,
              materialCache,
              options,
              color: fillColor,
              opacity: fillOpacity,
              part: 'fill'
            });
          }
        }
      }

      if (options.includeStrokes) {
        const strokeWidth = parseSvgNumber(style.strokeWidth, 0);
        const strokeOpacity = resolveOpacity(style.strokeOpacity, style.opacity);
        const strokeColor = resolveSvgColor(style.stroke, path.color?.getStyle?.(), '#101010');

        if (style.stroke !== 'none' && strokeWidth > 0 && strokeOpacity > 0) {
          for (const subPath of path.subPaths) {
            const points = subPath.getPoints(Math.max(4, Math.round(options.curveSegments * 2)));
            if (!points || points.length < 2) continue;

            const strokeStyle = SVGLoader.getStrokeStyle(
              Math.max(0.001, strokeWidth * Math.max(0.1, options.strokeWidthMultiplier)),
              strokeColor,
              style.strokeLineJoin || 'round',
              style.strokeLineCap || 'round',
              parseSvgNumber(style.strokeMiterLimit, 4)
            );

            let geometry = SVGLoader.pointsToStroke(
              points,
              strokeStyle,
              Math.max(2, Math.round(options.strokeArcDivisions)),
              Math.max(0.0001, options.strokeMinDistance)
            );
            if (!geometry) continue;

            geometry.translate(0, 0, pathOffset + Math.max(0.001, options.depth));
            if (options.flipY) geometry.scale(1, -1, 1);
            geometry.computeVertexNormals();
            geometry = ensureNonIndexed(geometry);

            addMeshGeometry({
              geometry,
              group,
              materialBuckets,
              materialCache,
              options,
              color: strokeColor,
              opacity: strokeOpacity,
              part: 'stroke'
            });
          }
        }
      }
    } catch {
      skippedPaths += 1;
    }
  });

  flushMergedBuckets(materialBuckets, group);

  if (group.children.length === 0) {
    throw new Error('No mesh could be built from this SVG with current options.');
  }

  normalizeGroup(group, options);
  const stats = collectMeshStats(group);
  stats.paths = data.paths.length;
  stats.skippedPaths = skippedPaths;

  return {
    group,
    stats,
    modeUsed: 'vector'
  };
}

function addMeshGeometry({ geometry, group, materialBuckets, materialCache, options, color, opacity, part }) {
  if (options.mergeByMaterial) {
    const key = materialKey(color, opacity, part, options);
    let bucket = materialBuckets.get(key);

    if (!bucket) {
      bucket = {
        material: getSharedMaterial(materialCache, color, opacity, part, options),
        geometries: []
      };
      materialBuckets.set(key, bucket);
    }

    bucket.geometries.push(geometry);
    return;
  }

  const material = getSharedMaterial(materialCache, color, opacity, part, options);
  group.add(new THREE.Mesh(geometry, material));
}

function flushMergedBuckets(materialBuckets, group) {
  for (const bucket of materialBuckets.values()) {
    if (bucket.geometries.length === 1) {
      group.add(new THREE.Mesh(bucket.geometries[0], bucket.material));
      continue;
    }

    const merged = mergeGeometries(bucket.geometries, false);
    if (merged) {
      for (const geometry of bucket.geometries) geometry.dispose();
      group.add(new THREE.Mesh(merged, bucket.material));
      continue;
    }

    for (const geometry of bucket.geometries) {
      group.add(new THREE.Mesh(geometry, bucket.material));
    }
  }
}

async function buildRasterModel(svgText, options) {
  const raster = await rasterizeSvg(svgText, Math.max(256, Math.round(options.rasterResolution)));
  const group = new THREE.Group();
  group.name = 'RasterSVGFallback';

  const majorSize = Math.max(1, options.targetSize);
  const aspect = raster.aspect || 1;
  let width = majorSize;
  let height = majorSize;

  if (aspect >= 1) {
    height = majorSize / aspect;
  } else {
    width = majorSize * aspect;
  }

  const colorModeColor = resolveRasterColor(options);
  const faceMaterial = new THREE.MeshStandardMaterial({
    color: safeColor(colorModeColor, '#ffffff'),
    map: raster.texture,
    transparent: true,
    alphaTest: 0.01,
    metalness: clamp(options.metalness, 0, 1),
    roughness: clamp(options.roughness, 0, 1),
    envMapIntensity: Math.max(0, options.envMapIntensity),
    opacity: clamp(options.opacity, 0.01, 1),
    side: options.doubleSided ? THREE.DoubleSide : THREE.FrontSide
  });

  const thickness = Math.max(0, options.rasterThickness);
  let mesh;

  if (thickness > 0) {
    const sideColor = options.materialMode === 'single'
      ? options.singleColor
      : options.materialMode === 'tint'
        ? options.tintColor
        : '#cccccc';

    const sideMaterial = new THREE.MeshStandardMaterial({
      color: safeColor(sideColor, '#cccccc'),
      metalness: clamp(options.metalness, 0, 1),
      roughness: clamp(options.roughness + 0.1, 0, 1),
      envMapIntensity: Math.max(0, options.envMapIntensity),
      opacity: clamp(options.opacity, 0.01, 1),
      transparent: options.opacity < 1,
      side: options.doubleSided ? THREE.DoubleSide : THREE.FrontSide
    });

    const geometry = new THREE.BoxGeometry(width, height, thickness);
    mesh = new THREE.Mesh(geometry, [sideMaterial, sideMaterial, sideMaterial, sideMaterial, faceMaterial, faceMaterial]);
  } else {
    const geometry = new THREE.PlaneGeometry(width, height);
    mesh = new THREE.Mesh(geometry, faceMaterial);
  }

  if (options.flipY) mesh.scale.y = -1;

  group.add(mesh);
  normalizeGroup(group, { ...options, normalizeSize: false });

  const stats = collectMeshStats(group);
  stats.paths = 0;
  stats.skippedPaths = 0;

  return {
    group,
    stats,
    modeUsed: 'raster'
  };
}

async function rasterizeSvg(svgText, targetMaxDimension) {
  const blob = new Blob([svgText], { type: 'image/svg+xml' });
  const url = URL.createObjectURL(blob);

  try {
    const image = await loadImage(url);
    const sourceWidth = Math.max(1, image.width || 1);
    const sourceHeight = Math.max(1, image.height || 1);
    const maxDim = Math.max(sourceWidth, sourceHeight);
    const scale = targetMaxDimension / maxDim;

    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(sourceWidth * scale));
    canvas.height = Math.max(1, Math.round(sourceHeight * scale));

    const ctx = canvas.getContext('2d');
    if (!ctx) throw new Error('Could not create raster fallback context.');

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(image, 0, 0, canvas.width, canvas.height);

    const texture = new THREE.CanvasTexture(canvas);
    texture.colorSpace = THREE.SRGBColorSpace;
    texture.needsUpdate = true;

    return {
      texture,
      aspect: sourceWidth / sourceHeight
    };
  } catch {
    throw new Error('Raster fallback failed. Ensure the SVG has valid dimensions and embedded assets are accessible.');
  } finally {
    URL.revokeObjectURL(url);
  }
}

function loadImage(url) {
  return new Promise((resolve, reject) => {
    const image = new Image();
    image.decoding = 'async';
    image.onload = () => resolve(image);
    image.onerror = () => reject(new Error('Image load failed'));
    image.src = url;
  });
}

function normalizeGroup(group, options) {
  let box = new THREE.Box3().setFromObject(group);
  if (box.isEmpty()) return;

  if (options.normalizeSize) {
    const size = box.getSize(new THREE.Vector3());
    const maxAxis = Math.max(size.x, size.y, size.z, 0.0001);
    const target = Math.max(1, options.targetSize);
    const scale = target / maxAxis;
    group.scale.multiplyScalar(scale);
    box = new THREE.Box3().setFromObject(group);
  }

  if (options.centerModel) {
    const center = box.getCenter(new THREE.Vector3());
    group.position.sub(center);
    box = new THREE.Box3().setFromObject(group);
  }

  if (options.liftToGround) {
    const minZ = box.min.z;
    group.position.z -= minZ;
  }
}

function fitCameraToObject(object) {
  const box = new THREE.Box3().setFromObject(object);
  if (box.isEmpty()) return;

  const size = box.getSize(new THREE.Vector3());
  const center = box.getCenter(new THREE.Vector3());
  const maxSize = Math.max(size.x, size.y, size.z, 1);
  const fov = THREE.MathUtils.degToRad(camera.fov);
  const distance = (maxSize * 1.35) / Math.tan(fov / 2);

  camera.near = Math.max(0.1, distance / 100);
  camera.far = Math.max(1000, distance * 30);
  camera.position.copy(center).add(new THREE.Vector3(1, 0.78, 1).normalize().multiplyScalar(distance));
  camera.updateProjectionMatrix();

  controls.target.copy(center);
  controls.update();
}

function collectMeshStats(root) {
  let meshes = 0;
  let triangles = 0;
  let vertices = 0;

  root.traverse((child) => {
    if (!child.isMesh || !child.geometry) return;

    meshes += 1;
    const geometry = child.geometry;
    const position = geometry.getAttribute('position');
    if (!position) return;

    vertices += position.count;
    triangles += geometry.index ? geometry.index.count / 3 : position.count / 3;
  });

  return {
    meshes,
    vertices: Math.round(vertices),
    triangles: Math.round(triangles)
  };
}

async function exportGlb() {
  if (!currentModel) {
    setStatus('Nothing to export. Build a model first.', 'error');
    return;
  }

  setControlsBusy(true);
  setStatus('Exporting GLB...', 'busy');

  try {
    const exporter = new GLTFExporter();
    const blobBuffer = await new Promise((resolve, reject) => {
      exporter.parse(
        currentModel,
        (output) => {
          if (output instanceof ArrayBuffer) {
            resolve(output);
            return;
          }

          reject(new Error('Unexpected exporter output.'));
        },
        (error) => reject(error || new Error('GLB export failed.')),
        {
          binary: true,
          onlyVisible: true,
          maxTextureSize: 4096,
          includeCustomExtensions: true
        }
      );
    });

    const filename = sanitizeFileName(state.filename || currentSvgName || 'svg-model');
    const blob = new Blob([blobBuffer], { type: 'model/gltf-binary' });
    const url = URL.createObjectURL(blob);

    const link = document.createElement('a');
    link.href = url;
    link.download = `${filename}.glb`;
    link.click();

    URL.revokeObjectURL(url);
    setStatus(`Downloaded ${filename}.glb`, 'success');
  } catch (error) {
    setStatus(error.message || 'GLB export failed.', 'error');
  } finally {
    setControlsBusy(false);
  }
}

async function exportImage(format) {
  if (!currentModel) {
    setStatus('Nothing to export. Build a model first.', 'error');
    return;
  }

  const isJpeg = format === 'jpeg';
  const mimeType = isJpeg ? 'image/jpeg' : 'image/png';
  const extension = isJpeg ? 'jpeg' : 'png';
  const quality = isJpeg ? 0.92 : undefined;

  setControlsBusy(true);
  setStatus(`Exporting ${extension.toUpperCase()}...`, 'busy');

  const originalBackground = scene.background;
  const originalClearColor = renderer.getClearColor(new THREE.Color());
  const originalClearAlpha = renderer.getClearAlpha();

  try {
    if (isJpeg) {
      const jpgBackground = state.transparentPreview ? '#ffffff' : safeColor(state.backgroundColor, '#ffffff');
      scene.background = new THREE.Color(jpgBackground);
      renderer.setClearColor(jpgBackground, 1);
    }

    renderer.render(scene, camera);
    const blob = await canvasToBlob(renderer.domElement, mimeType, quality);
    const filename = sanitizeFileName(state.filename || currentSvgName || 'svg-model');
    triggerFileDownload(blob, `${filename}.${extension}`);
    setStatus(`Downloaded ${filename}.${extension}`, 'success');
  } catch (error) {
    setStatus(error.message || `${extension.toUpperCase()} export failed.`, 'error');
  } finally {
    scene.background = originalBackground;
    renderer.setClearColor(originalClearColor, originalClearAlpha);
    renderer.render(scene, camera);
    setControlsBusy(false);
  }
}

function onResize() {
  const viewer = document.querySelector('.viewer-card');
  const rect = viewer.getBoundingClientRect();
  const width = Math.max(320, rect.width - 20);
  const height = Math.max(320, rect.height - 20);

  renderer.setSize(width, height, false);
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
}

function animate() {
  requestAnimationFrame(animate);
  controls.update();
  renderer.render(scene, camera);
}

function setControlsBusy(isBusy) {
  dom.rebuild.disabled = isBusy;
  const disableExport = isBusy || !currentModel;
  setExportButtonsDisabled(disableExport);
}

function setExportButtonsDisabled(disabled) {
  dom.download.disabled = disabled;
  dom.downloadPng.disabled = disabled;
  dom.downloadJpeg.disabled = disabled;
}

function setStatus(message, kind = 'info') {
  dom.status.textContent = message;
  dom.status.className = `status ${kind}`;
}

function resolveOpacity(primaryOpacity, sharedOpacity) {
  const a = parseSvgNumber(primaryOpacity, 1);
  const b = parseSvgNumber(sharedOpacity, 1);
  return clamp(a * b, 0, 1);
}

function resolveSvgColor(svgValue, fallbackValue, hardFallback) {
  if (svgValue && svgValue !== 'none') {
    return safeColor(svgValue, hardFallback);
  }

  if (fallbackValue && fallbackValue !== 'none') {
    return safeColor(fallbackValue, hardFallback);
  }

  return safeColor(hardFallback, '#ffffff');
}

function materialKey(color, opacity, part, options) {
  const paint = resolveVectorColor(color, options);
  return [
    part,
    options.materialMode,
    paint,
    Number(clamp(opacity * options.opacity, 0.01, 1).toFixed(3)),
    Number(clamp(options.metalness, 0, 1).toFixed(3)),
    Number(clamp(options.roughness, 0, 1).toFixed(3)),
    Number(Math.max(0, options.envMapIntensity).toFixed(3)),
    options.doubleSided ? 'double' : 'front'
  ].join('|');
}

function getSharedMaterial(cache, color, opacity, part, options) {
  const key = materialKey(color, opacity, part, options);
  const existing = cache.get(key);
  if (existing) return existing;

  const paint = resolveVectorColor(color, options);
  const finalOpacity = clamp(opacity * options.opacity, 0.01, 1);

  const material = new THREE.MeshStandardMaterial({
    color: safeColor(paint, '#ffffff'),
    metalness: clamp(options.metalness, 0, 1),
    roughness: clamp(options.roughness, 0, 1),
    envMapIntensity: Math.max(0, options.envMapIntensity),
    opacity: finalOpacity,
    transparent: finalOpacity < 1,
    side: options.doubleSided ? THREE.DoubleSide : THREE.FrontSide
  });

  cache.set(key, material);
  return material;
}

function resolveVectorColor(baseColor, options) {
  if (options.materialMode === 'single') {
    return safeColor(options.singleColor, '#ffffff');
  }

  if (options.materialMode === 'tint') {
    const source = new THREE.Color(safeColor(baseColor, '#ffffff'));
    const tint = new THREE.Color(safeColor(options.tintColor, '#ffffff'));
    source.lerp(tint, clamp(options.tintStrength, 0, 1));
    return `#${source.getHexString()}`;
  }

  return safeColor(baseColor, '#ffffff');
}

function resolveRasterColor(options) {
  if (options.materialMode === 'single') {
    return safeColor(options.singleColor, '#ffffff');
  }

  if (options.materialMode === 'tint') {
    const white = new THREE.Color('#ffffff');
    const tint = new THREE.Color(safeColor(options.tintColor, '#ffffff'));
    white.lerp(tint, clamp(options.tintStrength, 0, 1));
    return `#${white.getHexString()}`;
  }

  return '#ffffff';
}

function ensureNonIndexed(geometry) {
  if (!geometry.index) return geometry;

  const converted = geometry.toNonIndexed();
  geometry.dispose();
  return converted;
}

function disposeObject(object) {
  object.traverse((child) => {
    if (child.geometry) child.geometry.dispose();

    if (!child.material) return;

    const materials = Array.isArray(child.material) ? child.material : [child.material];
    for (const material of materials) {
      for (const value of Object.values(material)) {
        if (value && value.isTexture) value.dispose();
      }
      material.dispose();
    }
  });
}

function parseSvgNumber(value, fallback) {
  if (value === undefined || value === null || value === '') return fallback;

  const numeric = Number.parseFloat(String(value).replace(',', '.'));
  return Number.isFinite(numeric) ? numeric : fallback;
}

function triggerFileDownload(blob, fileName) {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = fileName;
  link.click();
  URL.revokeObjectURL(url);
}

function canvasToBlob(canvas, mimeType, quality) {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) {
          resolve(blob);
          return;
        }

        reject(new Error('Image export failed.'));
      },
      mimeType,
      quality
    );
  });
}

function sanitizeFileName(value) {
  return String(value)
    .trim()
    .replace(/\s+/g, '-')
    .replace(/[^a-zA-Z0-9-_]/g, '')
    .slice(0, 80) || 'svg-model';
}

function safeColor(color, fallback) {
  const parsed = new THREE.Color();

  try {
    parsed.set(color);
    return `#${parsed.getHexString()}`;
  } catch {
    try {
      parsed.set(fallback);
      return `#${parsed.getHexString()}`;
    } catch {
      return '#ffffff';
    }
  }
}

function clamp(value, min, max) {
  return Math.min(Math.max(value, min), max);
}
