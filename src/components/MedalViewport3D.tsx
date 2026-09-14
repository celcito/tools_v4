import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import {
  RotateCcw,
  Grid,
  Box,
  Maximize2,
  Clock,
  Weight,
} from 'lucide-react';
import { MedalConfig, GeneratedMedalData } from '../types/medal';
import { formatMeasurement } from '../utils/units';

interface MedalViewport3DProps {
  config: MedalConfig;
  modelData: GeneratedMedalData | null;
  isLoading: boolean;
  onUpdateConfig: (partial: Partial<MedalConfig>) => void;
}

export const MedalViewport3D: React.FC<MedalViewport3DProps> = ({
  config,
  modelData,
  isLoading,
  onUpdateConfig,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const sceneRef = useRef<THREE.Scene | null>(null);
  const cameraRef = useRef<THREE.PerspectiveCamera | null>(null);
  const rendererRef = useRef<THREE.WebGLRenderer | null>(null);
  const controlsRef = useRef<OrbitControls | null>(null);
  const animFrameRef = useRef<number | null>(null);

  const baseMeshRef = useRef<THREE.Mesh | null>(null);
  const rimMeshRef = useRef<THREE.Mesh | null>(null);
  const loopMeshRef = useRef<THREE.Mesh | null>(null);
  const textMeshRef = useRef<THREE.Mesh | null>(null);
  const artMeshesRef = useRef<THREE.Mesh[]>([]);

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
    scene.background = new THREE.Color('#0a0b10');
    sceneRef.current = scene;

    // Camera
    const camera = new THREE.PerspectiveCamera(45, width / height, 1, 2000);
    camera.position.set(0, -110, 130);
    camera.up.set(0, 0, 1);
    cameraRef.current = camera;

    // Renderer
    const renderer = new THREE.WebGLRenderer({ antialias: true, alpha: false });
    renderer.setSize(width, height);
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.shadowMap.enabled = true;
    renderer.shadowMap.type = THREE.PCFSoftShadowMap;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.25;
    rendererRef.current = renderer;

    container.replaceChildren(renderer.domElement);

    // Controls
    const controls = new OrbitControls(camera, renderer.domElement);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.maxDistance = 600;
    controls.minDistance = 30;
    controls.target.set(0, 0, 0);
    controlsRef.current = controls;

    // Lighting (Optimized for Metallic / Silk Gold PLA finish)
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.2);
    scene.add(ambientLight);

    const keyLight = new THREE.DirectionalLight(0xfff7e6, 2.5);
    keyLight.position.set(70, -80, 130);
    keyLight.castShadow = true;
    keyLight.shadow.mapSize.width = 2048;
    keyLight.shadow.mapSize.height = 2048;
    keyLight.shadow.bias = -0.0002;
    scene.add(keyLight);

    const rimLight = new THREE.DirectionalLight(0x7dd3fc, 1.6);
    rimLight.position.set(-80, 80, 70);
    scene.add(rimLight);

    const fillLight = new THREE.DirectionalLight(0xffffff, 1.0);
    fillLight.position.set(0, 100, 50);
    scene.add(fillLight);

    // Bed Grid
    const gridHelper = new THREE.GridHelper(220, 22, 0x38bdf8, 0x1e293b);
    gridHelper.rotation.x = Math.PI / 2;
    gridHelper.position.z = -0.1;
    scene.add(gridHelper);

    // Resize Observer
    let resizeFrameId: number | null = null;
    const resizeObserver = new ResizeObserver(() => {
      if (resizeFrameId !== null) cancelAnimationFrame(resizeFrameId);
      resizeFrameId = requestAnimationFrame(() => {
        if (!containerRef.current || !rendererRef.current || !cameraRef.current) return;
        const w = containerRef.current.clientWidth;
        const h = containerRef.current.clientHeight;
        if (w === 0 || h === 0) return;
        cameraRef.current.aspect = w / h;
        cameraRef.current.updateProjectionMatrix();
        rendererRef.current.setSize(w, h);
      });
    });
    resizeObserver.observe(container);

    // Animation Loop
    const animate = () => {
      animFrameRef.current = requestAnimationFrame(animate);
      if (controlsRef.current) {
        controlsRef.current.autoRotate = autoRotate;
        controlsRef.current.autoRotateSpeed = 2.0;
        controlsRef.current.update();
      }
      gridHelper.visible = showGrid;
      if (rendererRef.current && sceneRef.current && cameraRef.current) {
        rendererRef.current.render(sceneRef.current, cameraRef.current);
      }
    };
    animate();

    return () => {
      if (resizeFrameId !== null) cancelAnimationFrame(resizeFrameId);
      resizeObserver.disconnect();
      if (animFrameRef.current) cancelAnimationFrame(animFrameRef.current);
      renderer.dispose();
    };
  }, []);

  // Update auto-rotate in controls
  useEffect(() => {
    if (controlsRef.current) {
      controlsRef.current.autoRotate = autoRotate;
    }
  }, [autoRotate]);

  // Update 3D Meshes when modelData changes
  useEffect(() => {
    const scene = sceneRef.current;
    if (!scene || !modelData) return;

    // Clean old meshes
    if (baseMeshRef.current) {
      scene.remove(baseMeshRef.current);
      baseMeshRef.current.geometry.dispose();
      (baseMeshRef.current.material as THREE.Material).dispose();
      baseMeshRef.current = null;
    }

    if (rimMeshRef.current) {
      scene.remove(rimMeshRef.current);
      rimMeshRef.current.geometry.dispose();
      (rimMeshRef.current.material as THREE.Material).dispose();
      rimMeshRef.current = null;
    }

    if (loopMeshRef.current) {
      scene.remove(loopMeshRef.current);
      loopMeshRef.current.geometry.dispose();
      (loopMeshRef.current.material as THREE.Material).dispose();
      loopMeshRef.current = null;
    }

    if (textMeshRef.current) {
      scene.remove(textMeshRef.current);
      textMeshRef.current.geometry.dispose();
      (textMeshRef.current.material as THREE.Material).dispose();
      textMeshRef.current = null;
    }

    for (const mesh of artMeshesRef.current) {
      scene.remove(mesh);
      mesh.geometry.dispose();
      (mesh.material as THREE.Material).dispose();
    }
    artMeshesRef.current = [];

    // Realistic Silk PLA Materials
    const baseMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.bgColor),
      roughness: 0.38,
      metalness: 0.12,
      wireframe,
    });

    const rimMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.rimColor),
      roughness: 0.22,
      metalness: 0.65, // Silk metallic finish
      wireframe,
    });

    const loopMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(config.loopColor),
      roughness: 0.28,
      metalness: 0.45,
      wireframe,
    });

    const textColorValue = config.syncTextColorWithRim ? config.rimColor : (config.textColor || '#E2A829');
    const textMaterial = new THREE.MeshStandardMaterial({
      color: new THREE.Color(textColorValue),
      roughness: 0.22,
      metalness: 0.65,
      wireframe,
    });

    // 1. Base Mesh
    const baseMesh = new THREE.Mesh(modelData.baseGeometry, baseMaterial);
    baseMesh.castShadow = true;
    baseMesh.receiveShadow = true;
    baseMeshRef.current = baseMesh;
    scene.add(baseMesh);

    // 2. Rim Mesh
    if (modelData.rimGeometry) {
      const rimMesh = new THREE.Mesh(modelData.rimGeometry, rimMaterial);
      rimMesh.castShadow = true;
      rimMesh.receiveShadow = true;
      rimMeshRef.current = rimMesh;
      scene.add(rimMesh);
    }

    // 3. Loop Mesh (if separate)
    if (modelData.loopGeometry) {
      const loopMesh = new THREE.Mesh(modelData.loopGeometry, loopMaterial);
      loopMesh.castShadow = true;
      loopMesh.receiveShadow = true;
      loopMeshRef.current = loopMesh;
      scene.add(loopMesh);
    }

    // 4. Custom Circular Text Mesh
    if (modelData.textGeometry) {
      const textMesh = new THREE.Mesh(modelData.textGeometry, textMaterial);
      textMesh.castShadow = true;
      textMesh.receiveShadow = true;
      textMeshRef.current = textMesh;
      scene.add(textMesh);
    }

    // 5. Art Layers Meshes
    for (const layer of modelData.artLayers) {
      const artMat = new THREE.MeshStandardMaterial({
        color: new THREE.Color(layer.color),
        roughness: 0.22,
        metalness: 0.65,
        wireframe,
      });
      const artMesh = new THREE.Mesh(layer.geometry, artMat);
      artMesh.castShadow = true;
      artMesh.receiveShadow = true;
      artMeshesRef.current.push(artMesh);
      scene.add(artMesh);
    }
  }, [modelData, config.bgColor, config.rimColor, config.loopColor, config.textColor, config.syncTextColorWithRim, wireframe]);

  const resetCamera = () => {
    if (!cameraRef.current || !controlsRef.current) return;
    cameraRef.current.position.set(0, -110, 130);
    controlsRef.current.target.set(0, 0, 0);
    controlsRef.current.update();
  };

  return (
    <div className="relative flex-1 h-full bg-neutral-950 overflow-hidden select-none">
      {/* 3D Canvas Container */}
      <div ref={containerRef} className="w-full h-full cursor-grab active:cursor-grabbing" />

      {/* Top Left: Dimensions & Unit Switch Badge */}
      <div className="absolute top-3 left-3 z-10 flex items-center gap-2">
        <div className="bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-xl px-3 py-1.5 shadow-xl flex items-center gap-3">
          <div className="flex items-center gap-1.5">
            <span className="w-2 h-2 rounded-full bg-amber-400 animate-pulse" />
            <span className="text-[11px] font-semibold text-neutral-300">Medalha 3D:</span>
          </div>

          {modelData && (
            <span className="font-mono text-xs font-bold text-amber-400">
              X {formatMeasurement(modelData.dimensions.x, config.unit)} Y{' '}
              {formatMeasurement(modelData.dimensions.y, config.unit)} Z{' '}
              {formatMeasurement(modelData.dimensions.z, config.unit)}
            </span>
          )}

          {/* Unit Toggle mm / in */}
          <div className="flex items-center bg-neutral-950 rounded-lg p-0.5 border border-neutral-800 ml-1">
            <button
              type="button"
              onClick={() => onUpdateConfig({ unit: 'mm' })}
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded transition-all cursor-pointer ${
                config.unit === 'mm'
                  ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              mm
            </button>
            <button
              type="button"
              onClick={() => onUpdateConfig({ unit: 'in' })}
              className={`px-1.5 py-0.5 text-[10px] font-mono rounded transition-all cursor-pointer ${
                config.unit === 'in'
                  ? 'bg-amber-500 text-neutral-950 font-bold shadow-sm'
                  : 'text-neutral-400 hover:text-neutral-200'
              }`}
            >
              pol
            </button>
          </div>
        </div>

        {/* Print Specs Badge */}
        {modelData && (
          <div className="hidden sm:flex items-center gap-3 bg-neutral-900/80 backdrop-blur-md border border-neutral-800 rounded-xl px-3 py-1.5 text-[11px] text-neutral-400">
            <span className="flex items-center gap-1">
              <Weight className="w-3.5 h-3.5 text-neutral-500" />
              <strong className="text-neutral-200">{modelData.dimensions.estimatedWeightGrams}g</strong>
            </span>
            <span className="flex items-center gap-1">
              <Clock className="w-3.5 h-3.5 text-neutral-500" />
              <strong className="text-neutral-200">~{modelData.dimensions.estimatedPrintTimeMinutes} min</strong>
            </span>
          </div>
        )}
      </div>

      {/* Top Right: Viewport Controls */}
      <div className="absolute top-3 right-3 z-10 flex items-center gap-1.5 bg-neutral-900/90 backdrop-blur-md border border-neutral-800 rounded-xl p-1 shadow-xl">
        <button
          type="button"
          onClick={() => setWireframe(!wireframe)}
          title="Modo Wireframe"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            wireframe ? 'bg-amber-500 text-neutral-950 font-bold' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Box className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setAutoRotate(!autoRotate)}
          title="Auto Rotação 360°"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            autoRotate ? 'bg-amber-500 text-neutral-950 font-bold' : 'text-neutral-400 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <RotateCcw className="w-4 h-4" />
        </button>
        <button
          type="button"
          onClick={() => setShowGrid(!showGrid)}
          title="Grade da Mesa de Impressão"
          className={`p-1.5 rounded-lg transition-colors cursor-pointer ${
            showGrid ? 'bg-neutral-800 text-neutral-200' : 'text-neutral-500 hover:text-white hover:bg-neutral-800'
          }`}
        >
          <Grid className="w-4 h-4" />
        </button>
        <div className="w-[1px] h-4 bg-neutral-800 mx-0.5" />
        <button
          type="button"
          onClick={resetCamera}
          title="Resetar Câmera"
          className="p-1.5 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
        >
          <Maximize2 className="w-4 h-4" />
        </button>
      </div>

      {/* Loading Overlay */}
      {isLoading && (
        <div className="absolute inset-0 bg-neutral-950/60 backdrop-blur-xs flex items-center justify-center z-20">
          <div className="flex items-center gap-2.5 px-4 py-2 rounded-xl bg-neutral-900 border border-neutral-800 text-neutral-200 shadow-2xl">
            <span className="w-4 h-4 border-2 border-amber-400 border-t-transparent rounded-full animate-spin" />
            <span className="text-xs font-semibold">Renderizando Medalha 3D...</span>
          </div>
        </div>
      )}
    </div>
  );
};
