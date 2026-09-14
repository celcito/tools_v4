import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { InterlockModelConfig, GeneratedModelData } from '../types';
import { formatMeasurement, mmToDisplay, displayToMm } from '../utils/units';
import {
  RotateCcw,
  Maximize2,
  Eye,
  Grid,
  Sparkles,
  Layers,
  Box,
  Compass,
  CheckCircle2,
  Ruler,
} from 'lucide-react';

interface Viewport3DProps {
  config: InterlockModelConfig;
  modelData: GeneratedModelData | null;
  isLoading: boolean;
  onUpdateConfig: (partial: Partial<InterlockModelConfig>) => void;
}

export const Viewport3D: React.FC<Viewport3DProps> = ({
  config,
  modelData,
  isLoading,
  onUpdateConfig,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameRef = useRef<number | null>(null);

  // Mesh refs
  const initialMeshRef = useRef<THREE.Mesh | null>(null);
  const nameMeshRef = useRef<THREE.Mesh | null>(null);
  const pocketGuideRef = useRef<THREE.LineSegments | null>(null);
  const plate1GroupRef = useRef<THREE.Group | null>(null);
  const plate2GroupRef = useRef<THREE.Group | null>(null);

  // UI state
  const [wireframe, setWireframe] = useState(false);
  const [autoRotate, setAutoRotate] = useState(false);
  const [showGrid, setShowGrid] = useState(true);

  // Initialize Three.js scene
  useEffect(() => {
    if (!containerRef.current) return;
    const container = containerRef.current;
    const width = container.clientWidth || 800;
    const height = container.clientHeight || 600;

    // Scene
    const scene = new THREE.Scene();
    scene.background = new THREE.Color('#0c0d12');
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 3000);
    camera.position.set(0, -220, 240);
    camera.up.set(0, 0, 1);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(Math.floor(width), Math.floor(height), false);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.15;
    renderer.domElement.style.display = 'block';
    renderer.domElement.style.width = '100%';
    renderer.domElement.style.height = '100%';
    container.replaceChildren(renderer.domElement);
    rendererRef.current = renderer;

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxDistance = 1500;
    controls.minDistance = 30;
    controls.target.set(0, 0, 15);
    controlsRef.current = controls;

    // Lights
    const ambientLight = new THREE.AmbientLight('#ffffff', 1.2);
    scene.add(ambientLight);

    const dirLight1 = new THREE.DirectionalLight('#ffffff', 2.2);
    dirLight1.position.set(120, -180, 250);
    dirLight1.castShadow = true;
    dirLight1.shadow.mapSize.width = 2048;
    dirLight1.shadow.mapSize.height = 2048;
    dirLight1.shadow.camera.near = 10;
    dirLight1.shadow.camera.far = 800;
    const d = 160;
    dirLight1.shadow.camera.left = -d;
    dirLight1.shadow.camera.right = d;
    dirLight1.shadow.camera.top = d;
    dirLight1.shadow.camera.bottom = -d;
    dirLight1.shadow.bias = -0.0005;
    scene.add(dirLight1);

    const dirLight2 = new THREE.DirectionalLight('#60a5fa', 0.8);
    dirLight2.position.set(-150, 120, 150);
    scene.add(dirLight2);

    const underLight = new THREE.DirectionalLight('#ffffff', 0.4);
    underLight.position.set(0, 0, -100);
    scene.add(underLight);

    // Build Plates Groups
    const plate1Group = new THREE.Group();
    const plate2Group = new THREE.Group();
    scene.add(plate1Group);
    scene.add(plate2Group);
    plate1GroupRef.current = plate1Group;
    plate2GroupRef.current = plate2Group;

    // Create 3D Print Beds (PEI Sheets)
    const createPeiBed = (name: string, isPlate2 = false) => {
      const bedGroup = new THREE.Group();
      bedGroup.name = name;

      // Bed plate (256 x 256 mm standard Bambu / Prusa size)
      const bedGeom = new THREE.BoxGeometry(256, 256, 3);
      const bedMat = new THREE.MeshStandardMaterial({
        color: isPlate2 ? '#1c1917' : '#18181b',
        roughness: 0.85,
        metalness: 0.15,
      });
      const bedMesh = new THREE.Mesh(bedGeom, bedMat);
      bedMesh.position.set(0, 0, -1.5);
      bedMesh.receiveShadow = true;
      bedGroup.add(bedMesh);

      // PEI Golden Texture Surface Accent
      const peiRimGeom = new THREE.EdgesGeometry(bedGeom);
      const peiRimMat = new THREE.LineBasicMaterial({
        color: isPlate2 ? '#eab308' : '#38bdf8',
        transparent: true,
        opacity: 0.4,
      });
      const peiRim = new THREE.LineSegments(peiRimGeom, peiRimMat);
      peiRim.position.set(0, 0, -1.5);
      bedGroup.add(peiRim);

      // Grid helper on surface (Z = 0.05)
      const grid = new THREE.GridHelper(256, 25, isPlate2 ? '#ca8a04' : '#0284c7', '#27272a');
      grid.rotation.x = Math.PI / 2;
      grid.position.z = 0.05;
      bedGroup.add(grid);

      return bedGroup;
    };

    plate1Group.add(createPeiBed('bed1', false));
    plate2Group.add(createPeiBed('bed2', true));

    // Resize observer with requestAnimationFrame debouncing
    let resizeFrameId: number | null = null;
    const resizeObserver = new ResizeObserver(entries => {
      if (resizeFrameId !== null) {
        cancelAnimationFrame(resizeFrameId);
      }
      resizeFrameId = requestAnimationFrame(() => {
        for (const entry of entries) {
          const { width: w, height: h } = entry.contentRect;
          if (w > 0 && h > 0 && cameraRef.current && rendererRef.current) {
            const intW = Math.floor(w);
            const intH = Math.floor(h);
            cameraRef.current.aspect = intW / intH;
            cameraRef.current.updateProjectionMatrix();
            rendererRef.current.setSize(intW, intH, false);
          }
        }
      });
    });
    resizeObserver.observe(container);

    // Render loop
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      if (controlsRef.current) {
        if (autoRotate) {
          controlsRef.current.autoRotate = true;
          controlsRef.current.autoRotateSpeed = 2.0;
        } else {
          controlsRef.current.autoRotate = false;
        }
        controlsRef.current.update();
      }
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    return () => {
      if (resizeFrameId !== null) {
        cancelAnimationFrame(resizeFrameId);
      }
      resizeObserver.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      renderer.dispose();
    };
  }, []);

  // Update 3D Meshes when modelData, colors, or viewMode changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !modelData) return;

    // Remove existing meshes
    if (initialMeshRef.current) {
      scene.remove(initialMeshRef.current);
      initialMeshRef.current.geometry.dispose();
      (initialMeshRef.current.material as THREE.Material).dispose();
      initialMeshRef.current = null;
    }

    if (nameMeshRef.current) {
      scene.remove(nameMeshRef.current);
      nameMeshRef.current.geometry.dispose();
      (nameMeshRef.current.material as THREE.Material).dispose();
      nameMeshRef.current = null;
    }

    if (pocketGuideRef.current) {
      scene.remove(pocketGuideRef.current);
      pocketGuideRef.current.geometry.dispose();
      pocketGuideRef.current = null;
    }

    // Material definitions (Realistic PLA Filament)
    const initialMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.initialColor),
      roughness: 0.38,
      metalness: 0.08,
      wireframe: wireframe,
    });

    const nameMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.nameColor),
      roughness: 0.32,
      metalness: 0.06,
      wireframe: wireframe,
    });

    // Create Initial Mesh
    const initialMesh = new THREE.Mesh(modelData.initialGeometry, initialMaterial);
    initialMesh.castShadow = true;
    initialMesh.receiveShadow = true;
    initialMeshRef.current = initialMesh;

    // Create Name Mesh
    const nameMesh = new THREE.Mesh(modelData.nameGeometry, nameMaterial);
    nameMesh.castShadow = true;
    nameMesh.receiveShadow = true;
    nameMeshRef.current = nameMesh;

    const baseThick = config.initialThickness - config.encaixeDepth;

    // Position meshes based on View Mode
    if (config.viewMode === 'assembled') {
      // Plate 1 centered at origin
      if (plate1GroupRef.current) {
        plate1GroupRef.current.position.set(0, 0, 0);
        plate1GroupRef.current.visible = showGrid;
      }
      if (plate2GroupRef.current) {
        plate2GroupRef.current.visible = false;
      }

      initialMesh.position.set(0, 0, 0);
      initialMesh.rotation.set(0, 0, 0);

      // Name sits inside pocket
      nameMesh.position.set(config.posX, config.posY, baseThick);
      nameMesh.rotation.set(0, 0, 0);

      scene.add(initialMesh);
      scene.add(nameMesh);
    } else if (config.viewMode === 'exploded') {
      // Exploded: name pulled forward along Z with alignment visual
      if (plate1GroupRef.current) {
        plate1GroupRef.current.position.set(0, 0, 0);
        plate1GroupRef.current.visible = showGrid;
      }
      if (plate2GroupRef.current) {
        plate2GroupRef.current.visible = false;
      }

      initialMesh.position.set(0, 0, 0);
      initialMesh.rotation.set(0, 0, 0);

      const explodeZ = baseThick + (config.explodedOffset || 40);
      nameMesh.position.set(config.posX, config.posY, explodeZ);
      nameMesh.rotation.set(0, 0, 0);

      scene.add(initialMesh);
      scene.add(nameMesh);

      // Alignment dashed leader lines
      const guideLinesGeom = new THREE.BufferGeometry();
      const p = modelData.pocketBounds;
      const cornerOffsets = [
        { x: p.x, y: p.y },
        { x: p.x + p.width, y: p.y },
        { x: p.x + p.width, y: p.y + p.height },
        { x: p.x, y: p.y + p.height },
      ];
      const linePositions: number[] = [];
      for (const c of cornerOffsets) {
        // From pocket bottom at baseThick to elevated name bottom at explodeZ
        linePositions.push(c.x, c.y, baseThick);
        linePositions.push(c.x, c.y, explodeZ);
      }
      guideLinesGeom.setAttribute('position', new THREE.Float32BufferAttribute(linePositions, 3));
      const guideLinesMat = new THREE.LineDashedMaterial({
        color: '#38bdf8',
        dashSize: 3,
        gapSize: 2,
        linewidth: 1.5,
      });
      const linesMesh = new THREE.LineSegments(guideLinesGeom, guideLinesMat);
      linesMesh.computeLineDistances();
      pocketGuideRef.current = linesMesh;
      scene.add(linesMesh);
    } else if (config.viewMode === 'plates') {
      // 2 Plates side by side (Left: Plate 1 Inicial, Right: Plate 2 Nome)
      const plateSpacing = 160;

      if (plate1GroupRef.current) {
        plate1GroupRef.current.position.set(-plateSpacing, 0, 0);
        plate1GroupRef.current.visible = showGrid;
      }
      if (plate2GroupRef.current) {
        plate2GroupRef.current.position.set(plateSpacing, 0, 0);
        plate2GroupRef.current.visible = showGrid;
      }

      // Initial on Plate 1
      initialMesh.position.set(-plateSpacing, 0, 0);
      initialMesh.rotation.set(0, 0, 0);

      // Name on Plate 2
      if (config.invertPeiPlate2) {
        // ✨ Impressão Invertida (Face no PEI):
        // Flip 180° around X axis so front text face lays flush on Z = 0
        nameMesh.rotation.set(Math.PI, 0, 0);
        nameMesh.position.set(plateSpacing, 0, config.nameThickness);
      } else {
        nameMesh.rotation.set(0, 0, 0);
        nameMesh.position.set(plateSpacing, 0, 0);
      }

      scene.add(initialMesh);
      scene.add(nameMesh);
    }
  }, [modelData, config, wireframe, showGrid]);

  // Camera preset views
  const setCameraView = (type: 'iso' | 'front' | 'top' | 'plate1' | 'plate2') => {
    if (!cameraRef.current || !controlsRef.current) return;
    const camera = cameraRef.current;
    const controls = controlsRef.current;

    switch (type) {
      case 'iso':
        camera.position.set(160, -220, 220);
        controls.target.set(0, 0, 15);
        break;
      case 'front':
        camera.position.set(0, -320, 15);
        controls.target.set(0, 0, 15);
        break;
      case 'top':
        camera.position.set(0, 0, 380);
        controls.target.set(0, 0, 0);
        break;
      case 'plate1':
        camera.position.set(-160, -240, 200);
        controls.target.set(-160, 0, 10);
        break;
      case 'plate2':
        camera.position.set(160, -240, 200);
        controls.target.set(160, 0, 10);
        break;
    }
    controls.update();
  };

  const resetCamera = () => {
    setCameraView('iso');
  };

  return (
    <div className="relative w-full h-full flex flex-col bg-neutral-950 select-none overflow-hidden">
      {/* 3D Canvas Container */}
      <div ref={containerRef} className="absolute inset-0 w-full h-full cursor-grab active:cursor-grabbing overflow-hidden" />

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-neutral-950/75 backdrop-blur-xs flex flex-col items-center justify-center z-20 gap-3">
          <div className="w-9 h-9 border-3 border-sky-500 border-t-transparent rounded-full animate-spin" />
          <p className="text-sm font-medium text-neutral-300">Construindo geometria 3D...</p>
        </div>
      )}

      {/* Top Floating Badges & View Mode Selector */}
      <div className="absolute top-4 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        {/* View Mode Pills */}
        <div className="flex items-center gap-1.5 p-1 bg-neutral-900/90 backdrop-blur-md rounded-xl border border-neutral-800 pointer-events-auto shadow-lg">
          <button
            id="view-mode-assembled-btn"
            onClick={() => onUpdateConfig({ viewMode: 'assembled' })}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              config.viewMode === 'assembled'
                ? 'bg-sky-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Box className="w-3.5 h-3.5" />
            Encaixado
          </button>

          <button
            id="view-mode-exploded-btn"
            onClick={() => onUpdateConfig({ viewMode: 'exploded' })}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              config.viewMode === 'exploded'
                ? 'bg-sky-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Layers className="w-3.5 h-3.5" />
            Montado (Explodido)
          </button>

          <button
            id="view-mode-plates-btn"
            onClick={() => onUpdateConfig({ viewMode: 'plates' })}
            className={`px-3 py-1.5 rounded-lg text-xs font-semibold flex items-center gap-1.5 transition-colors ${
              config.viewMode === 'plates'
                ? 'bg-amber-400 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Grid className="w-3.5 h-3.5" />
            2 Plates
          </button>
        </div>

        {/* Real-time Dimensions Badge & Unit Selector */}
        {modelData && (
          <div className="hidden sm:flex items-center gap-3 px-3 py-1.5 bg-neutral-900/90 backdrop-blur-md rounded-xl border border-neutral-800 text-xs font-medium text-neutral-300 pointer-events-auto shadow-lg">
            <div className="flex items-center gap-1.5 text-neutral-400">
              <Compass className="w-3.5 h-3.5 text-sky-400" />
              <span>Dimensões:</span>
            </div>
            <div className="font-mono text-neutral-100 flex items-center gap-2">
              <span>
                <strong className="text-sky-400 font-semibold">X</strong> {formatMeasurement(modelData.dimensions.x, config.unit)}
              </span>
              <span className="text-neutral-600">|</span>
              <span>
                <strong className="text-emerald-400 font-semibold">Y</strong> {formatMeasurement(modelData.dimensions.y, config.unit)}
              </span>
              <span className="text-neutral-600">|</span>
              <span>
                <strong className="text-amber-400 font-semibold">Z</strong> {formatMeasurement(modelData.dimensions.z, config.unit)}
              </span>
            </div>
            <div className="flex items-center ml-1 border-l border-neutral-700/60 pl-2">
              <button
                type="button"
                onClick={() => onUpdateConfig({ unit: config.unit === 'mm' ? 'in' : 'mm' })}
                className="px-1.5 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-[10px] font-mono text-neutral-300 transition-colors cursor-pointer"
                title="Alternar entre mm e polegadas"
              >
                {config.unit === 'mm' ? 'mm ⇄ in' : 'in ⇄ mm'}
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Exploded Slider Bar (Only visible in 'exploded' view) */}
      {config.viewMode === 'exploded' && (
        <div className="absolute top-18 left-4 p-3 bg-neutral-900/90 backdrop-blur-md rounded-xl border border-neutral-800 shadow-xl z-10 w-72">
          <div className="flex items-center justify-between text-xs mb-1.5">
            <span className="font-semibold text-neutral-300 flex items-center gap-1">
              <Layers className="w-3.5 h-3.5 text-sky-400" /> Distância de Encaixe
            </span>
            <span className="font-mono text-sky-400 font-semibold">
              {formatMeasurement(config.explodedOffset, config.unit)}
            </span>
          </div>
          <input
            id="exploded-slider"
            type="range"
            min={config.unit === 'in' ? 0.2 : 5}
            max={config.unit === 'in' ? 3.5 : 90}
            step={config.unit === 'in' ? 0.05 : 1}
            value={config.unit === 'in' ? mmToDisplay(config.explodedOffset, 'in') : config.explodedOffset}
            onChange={e => {
              const val = Number(e.target.value);
              onUpdateConfig({
                explodedOffset: config.unit === 'in' ? displayToMm(val, 'in') : val,
              });
            }}
            className="w-full accent-sky-500 h-1.5 bg-neutral-800 rounded-lg cursor-pointer"
          />
          <p className="text-[11px] text-neutral-400 mt-1">
            Visualização das guias e folga de tolerância ({formatMeasurement(config.tolerance, config.unit, config.unit === 'in' ? 3 : 2)}).
          </p>
        </div>
      )}

      {/* 2 Plates Information Banner */}
      {config.viewMode === 'plates' && (
        <div className="absolute top-18 left-4 right-4 sm:right-auto sm:max-w-md p-3.5 bg-neutral-900/90 backdrop-blur-md rounded-xl border border-amber-500/30 shadow-xl z-10">
          <div className="flex items-start gap-2.5">
            <Sparkles className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-xs font-semibold text-amber-300">
                  {config.invertPeiPlate2
                    ? '✨ Impressão Invertida Ativa (Face no PEI)'
                    : 'Impressão Normal (Face para Cima)'}
                </span>
                <span className="text-[10px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-mono">
                  Plate 2
                </span>
              </div>
              <p className="text-xs text-neutral-300 leading-relaxed">
                {config.invertPeiPlate2
                  ? 'O nome do encaixe é posicionado virado com a face para baixo (Plate 2) para garantir que a superfície frontal da letra seja impressa em contato com a mesa PEI lisa/texturizada, resultando em acabamento impecável.'
                  : 'O nome está orientado com a face para cima. Para o melhor acabamento texturizado, ative a opção "Face no PEI" no menu lateral.'}
              </p>
            </div>
          </div>
        </div>
      )}

      {/* Bottom Floating View Controls Toolbar */}
      <div className="absolute bottom-4 left-4 right-4 flex items-center justify-between pointer-events-none z-10">
        {/* Camera Presets */}
        <div className="flex items-center gap-1.5 p-1 bg-neutral-900/90 backdrop-blur-md rounded-xl border border-neutral-800 pointer-events-auto shadow-lg">
          <button
            id="camera-preset-iso-btn"
            onClick={() => setCameraView('iso')}
            title="Vista Isométrica 3D"
            className="px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors flex items-center gap-1"
          >
            <Compass className="w-3.5 h-3.5 text-neutral-400" />
            <span className="hidden sm:inline">3D</span>
          </button>
          <button
            id="camera-preset-front-btn"
            onClick={() => setCameraView('front')}
            title="Vista Frontal"
            className="px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            Frontal
          </button>
          <button
            id="camera-preset-top-btn"
            onClick={() => setCameraView('top')}
            title="Vista Superior (Mesa)"
            className="px-2.5 py-1.5 text-xs text-neutral-300 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            Topo
          </button>
          {config.viewMode === 'plates' && (
            <>
              <button
                id="camera-preset-plate1-btn"
                onClick={() => setCameraView('plate1')}
                title="Focar Plate 1 (Inicial)"
                className="px-2.5 py-1.5 text-xs text-sky-400 hover:text-sky-300 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                Plate 1
              </button>
              <button
                id="camera-preset-plate2-btn"
                onClick={() => setCameraView('plate2')}
                title="Focar Plate 2 (Nome)"
                className="px-2.5 py-1.5 text-xs text-amber-400 hover:text-amber-300 rounded-lg hover:bg-neutral-800 transition-colors"
              >
                Plate 2
              </button>
            </>
          )}
          <button
            id="reset-camera-btn"
            onClick={resetCamera}
            title="Resetar Câmera"
            className="p-1.5 text-neutral-400 hover:text-white rounded-lg hover:bg-neutral-800 transition-colors"
          >
            <RotateCcw className="w-3.5 h-3.5" />
          </button>
        </div>

        {/* Viewport Toggles (Grid, Wireframe, Turntable) */}
        <div className="flex items-center gap-1.5 p-1 bg-neutral-900/90 backdrop-blur-md rounded-xl border border-neutral-800 pointer-events-auto shadow-lg">
          <button
            id="toggle-grid-btn"
            onClick={() => setShowGrid(!showGrid)}
            title="Exibir / Ocultar Mesa PEI"
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              showGrid ? 'text-sky-400 bg-sky-500/10' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Grid className="w-4 h-4" />
          </button>

          <button
            id="toggle-wireframe-btn"
            onClick={() => setWireframe(!wireframe)}
            title="Modo Wireframe (Malha Poligonal)"
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              wireframe ? 'text-sky-400 bg-sky-500/10' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Eye className="w-4 h-4" />
          </button>

          <button
            id="toggle-turntable-btn"
            onClick={() => setAutoRotate(!autoRotate)}
            title="Giro Automático 360°"
            className={`p-1.5 rounded-lg text-xs transition-colors ${
              autoRotate ? 'text-amber-400 bg-amber-500/10' : 'text-neutral-400 hover:text-white'
            }`}
          >
            <Maximize2 className="w-4 h-4" />
          </button>
        </div>
      </div>
    </div>
  );
};
