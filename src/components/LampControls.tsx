import React, { useEffect, useRef, useState } from 'react';
import * as THREE from 'three';
import {
  LampDesk,
  Upload,
  Sparkles,
  Box,
  Lightbulb,
  Sliders,
  Download,
  ChevronDown,
  ChevronUp,
  Layers,
  AlertTriangle,
  Palette,
  RotateCw,
} from 'lucide-react';
import { LampConfig, GeneratedLampData } from '../types/lamp';
import { LAMP_SVG_PRESETS } from '../utils/lampPresets';
import { LAMP_LIGHT_EFFECT_PRESETS } from '../utils/lampRgbEffects';
import { convertImageFileToSvg } from '../utils/imageToSvg';
import {
  load3DMeshFile,
  projectGeometryToSvg,
  MeshProjectionAxis,
  MeshCoordConvention,
} from '../utils/meshToSvg';
import { MeasurementSlider } from './MeasurementSlider';
import { PrintTipsCard, PrintTipsModal } from './PrintTipsModal';
import { formatMeasurement } from '../utils/units';

interface LampControlsProps {
  config: LampConfig;
  modelData: GeneratedLampData | null;
  isExporting: boolean;
  onUpdateConfig: (partial: Partial<LampConfig>) => void;
  onExport3mf: () => void;
  onExportStl: () => void;
}

const LED_LIGHT_COLORS = [
  { name: 'Âmbar Quente', hex: '#FFB347' },
  { name: 'Branco Neutro', hex: '#F8FAFC' },
  { name: 'Violeta Místico', hex: '#A78BFA' },
  { name: 'Azul Abissal', hex: '#38BDF8' },
  { name: 'Verde Alma', hex: '#34D399' },
  { name: 'Carmesim', hex: '#FB7185' },
];

const HOUSING_COLORS = [
  { name: 'Preto Fosco', hex: '#141418' },
  { name: 'Grafite', hex: '#27272A' },
  { name: 'Azul Noite', hex: '#0F172A' },
  { name: 'Branco Marfim', hex: '#E5E7EB' },
  { name: 'Bordô', hex: '#4C0519' },
];

export const LampControls: React.FC<LampControlsProps> = ({
  config,
  modelData,
  isExporting,
  onUpdateConfig,
  onExport3mf,
  onExportStl,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const meshGeomRef = useRef<THREE.BufferGeometry | null>(null);
  const meshCoordRef = useRef<MeshCoordConvention>('z_up');
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isConvertingImg, setIsConvertingImg] = useState(false);
  const [showPrintTips, setShowPrintTips] = useState(false);
  const [has3DMeshLoaded, setHas3DMeshLoaded] = useState(false);
  const [meshAxis, setMeshAxis] = useState<MeshProjectionAxis>('front');
  const [meshRotateSteps, setMeshRotateSteps] = useState(0);

  const [openSections, setOpenSections] = useState({
    svg: true,
    enclosure: true,
    base: false,
    lighting: true,
  });

  useEffect(() => {
    return () => {
      if (meshGeomRef.current) {
        meshGeomRef.current.dispose();
        meshGeomRef.current = null;
      }
    };
  }, []);

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const clearLoaded3DMesh = () => {
    if (meshGeomRef.current) {
      meshGeomRef.current.dispose();
      meshGeomRef.current = null;
    }
    setHas3DMeshLoaded(false);
    setMeshRotateSteps(0);
  };

  const update3DMeshProjection = (nextAxis: MeshProjectionAxis, nextRotSteps: number) => {
    if (!meshGeomRef.current) return;
    try {
      const svgResult = projectGeometryToSvg(
        meshGeomRef.current,
        nextAxis,
        nextRotSteps,
        meshCoordRef.current
      );
      setMeshAxis(nextAxis);
      setMeshRotateSteps(nextRotSteps);
      onUpdateConfig({ svgContent: svgResult });
    } catch (err) {
      setUploadError((err as Error).message || 'Falha ao projetar silhueta 3D.');
    }
  };

  const handleFileUpload = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setUploadError(null);

    try {
      const lower = file.name.toLowerCase();
      if (lower.endsWith('.svg')) {
        clearLoaded3DMesh();
        const text = await file.text();
        onUpdateConfig({
          svgContent: text,
          svgFileName: file.name,
          isPresetActive: false,
          activePresetId: '',
        });
      } else if (
        lower.endsWith('.png') ||
        lower.endsWith('.jpg') ||
        lower.endsWith('.jpeg') ||
        lower.endsWith('.webp')
      ) {
        clearLoaded3DMesh();
        setIsConvertingImg(true);
        const svgResult = await convertImageFileToSvg(file);
        onUpdateConfig({
          svgContent: svgResult,
          svgFileName: file.name,
          isPresetActive: false,
          activePresetId: '',
        });
      } else if (lower.endsWith('.stl') || lower.endsWith('.obj') || lower.endsWith('.fbx')) {
        clearLoaded3DMesh();
        setIsConvertingImg(true);
        const { geometry, recommendedAxis, coordConvention } = await load3DMeshFile(file);
        meshGeomRef.current = geometry;
        meshCoordRef.current = coordConvention;
        const svgResult = projectGeometryToSvg(geometry, recommendedAxis, 0, coordConvention);
        setHas3DMeshLoaded(true);
        setMeshAxis(recommendedAxis);
        setMeshRotateSteps(0);
        onUpdateConfig({
          svgContent: svgResult,
          svgFileName: file.name,
          isPresetActive: false,
          activePresetId: '',
        });
      } else {
        setUploadError('Formato inválido. Envie .SVG, .PNG, .JPG, .STL, .OBJ ou .FBX.');
      }
    } catch (err) {
      setUploadError((err as Error).message || 'Erro ao processar arquivo.');
    } finally {
      setIsConvertingImg(false);
      if (fileInputRef.current) fileInputRef.current.value = '';
    }
  };

  return (
    <>
      <aside className="w-full md:w-[360px] lg:w-[390px] h-full bg-neutral-900 border-r border-neutral-800 flex flex-col overflow-hidden shrink-0 select-none">
        <div className="flex-1 overflow-y-auto p-3.5 space-y-3 custom-scrollbar">
          {/* Section 1: SVG / Silhouette Stencil */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('svg')}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-900/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Sparkles className="w-4 h-4 text-violet-400" />
                <span className="text-xs font-bold text-neutral-100">
                  1. Arte SVG & Recorte Stencil
                </span>
              </div>
              {openSections.svg ? (
                <ChevronUp className="w-4 h-4 text-neutral-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-500" />
              )}
            </button>

            {openSections.svg && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-neutral-800/70">
                {/* Upload SVG, Image, or 3D Mesh (.stl / .obj / .fbx) */}
                <div>
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".svg,.png,.jpg,.jpeg,.webp,.stl,.obj,.fbx"
                    onChange={handleFileUpload}
                    className="hidden"
                  />
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    disabled={isConvertingImg}
                    className="w-full py-2.5 px-3 rounded-xl border border-dashed border-violet-500/40 bg-violet-500/5 hover:bg-violet-500/10 text-violet-300 text-xs font-semibold flex items-center justify-center gap-2 transition-colors cursor-pointer"
                  >
                    <Upload className="w-4 h-4 shrink-0" />
                    <span className="truncate">
                      {isConvertingImg
                        ? 'Extraindo Silhueta...'
                        : config.isPresetActive
                        ? 'Importar SVG, PNG ou 3D (.stl / .obj / .fbx)'
                        : `Arquivo: ${config.svgFileName}`}
                    </span>
                  </button>

                  {has3DMeshLoaded && !config.isPresetActive && (
                    <div className="mt-2 p-2 rounded-lg bg-neutral-900 border border-violet-500/30 space-y-1.5">
                      <div className="flex items-center justify-between text-[10.5px]">
                        <span className="font-semibold text-violet-300">
                          Vista da Silhueta 3D
                        </span>
                        <button
                          type="button"
                          onClick={() =>
                            update3DMeshProjection(meshAxis, (meshRotateSteps + 1) % 4)
                          }
                          className="px-2 py-0.5 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 font-semibold flex items-center gap-1 cursor-pointer"
                        >
                          <RotateCw className="w-3 h-3" />
                          <span>Girar 90°</span>
                        </button>
                      </div>
                      <div className="grid grid-cols-3 gap-1">
                        {[
                          { id: 'front', label: 'Frente' },
                          { id: 'top', label: 'Topo' },
                          { id: 'side', label: 'Lateral' },
                        ].map(v => (
                          <button
                            key={v.id}
                            type="button"
                            onClick={() =>
                              update3DMeshProjection(v.id as MeshProjectionAxis, meshRotateSteps)
                            }
                            className={`py-1 rounded text-[10.5px] font-bold transition-colors cursor-pointer ${
                              meshAxis === v.id
                                ? 'bg-violet-500 text-neutral-950'
                                : 'bg-neutral-950 text-neutral-400 hover:text-neutral-200 border border-neutral-800'
                            }`}
                          >
                            {v.label}
                          </button>
                        ))}
                      </div>
                    </div>
                  )}

                  {uploadError && (
                    <p className="text-[11px] text-rose-400 mt-1">{uploadError}</p>
                  )}
                </div>

                {/* Built-in Silhouette Presets */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-neutral-400 block">
                    Modelos Prontos de Stencil
                  </span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {LAMP_SVG_PRESETS.map(preset => {
                      const active = config.isPresetActive && config.activePresetId === preset.id;
                      const thumbSrc = `data:image/svg+xml;utf8,${encodeURIComponent(
                        preset.svg.replace(/#111827/g, active ? '#DDD6FE' : '#A1A1AA')
                      )}`;
                      return (
                        <button
                          key={preset.id}
                          type="button"
                          onClick={() => {
                            clearLoaded3DMesh();
                            onUpdateConfig({
                              svgContent: preset.svg,
                              svgFileName: `${preset.id}.svg`,
                              activePresetId: preset.id,
                              isPresetActive: true,
                              stencilMode: preset.recommendedMode,
                            });
                          }}
                          className={`p-2 rounded-lg border text-left transition-all cursor-pointer flex items-center gap-2 ${
                            active
                              ? 'bg-violet-500/15 border-violet-500 text-violet-200'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-300 hover:border-neutral-700'
                          }`}
                        >
                          <img
                            src={thumbSrc}
                            alt={preset.name}
                            className="w-7 h-7 shrink-0 object-contain rounded bg-neutral-950/70 p-0.5 border border-neutral-800"
                          />
                          <div className="min-w-0">
                            <div className="text-[11px] font-bold truncate">{preset.name}</div>
                            <div className="text-[9.5px] text-neutral-400 truncate">{preset.subtitle}</div>
                          </div>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Projection Style Toggle */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-neutral-400 block">
                    Modo da Silhueta na Parede
                  </span>
                  <div className="grid grid-cols-2 gap-1.5 bg-neutral-900 p-1 rounded-lg border border-neutral-800">
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ stencilMode: 'cutout' })}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        config.stencilMode === 'cutout'
                          ? 'bg-violet-500 text-neutral-950'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      Recorte Vazado
                    </button>
                    <button
                      type="button"
                      onClick={() => onUpdateConfig({ stencilMode: 'silhouette_shadow' })}
                      className={`py-1.5 px-2 rounded-md text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                        config.stencilMode === 'silhouette_shadow'
                          ? 'bg-violet-500 text-neutral-950'
                          : 'text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      Janela c/ Sombra
                    </button>
                  </div>
                  <p className="text-[10px] text-neutral-500 leading-snug">
                    {config.stencilMode === 'cutout'
                      ? 'A luz atravessa o desenho vazado formando o personagem iluminado.'
                      : 'A figura sólida bloqueia a luz numa janela aberta (olhos e frestas brilham!).'}
                  </p>
                </div>

                {/* Scale & Position */}
                <MeasurementSlider
                  id="lamp-svg-scale"
                  label="Escala do SVG no Painel"
                  valueMm={config.svgScalePercent}
                  minMm={45}
                  maxMm={100}
                  stepMm={1}
                  unit="mm"
                  accentColor="accent-violet-500"
                  textColor="text-violet-400"
                  customDisplayValue={`${config.svgScalePercent}%`}
                  onChangeMm={val => onUpdateConfig({ svgScalePercent: val })}
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <MeasurementSlider
                    id="lamp-svg-off-x"
                    label="Ajuste X"
                    valueMm={config.svgOffsetX}
                    minMm={-20}
                    maxMm={20}
                    stepMm={1}
                    unit={config.unit}
                    accentColor="accent-violet-500"
                    textColor="text-violet-400"
                    onChangeMm={val => onUpdateConfig({ svgOffsetX: val })}
                  />
                  <MeasurementSlider
                    id="lamp-svg-off-y"
                    label="Ajuste Y"
                    valueMm={config.svgOffsetY}
                    minMm={-20}
                    maxMm={20}
                    stepMm={1}
                    unit={config.unit}
                    accentColor="accent-violet-500"
                    textColor="text-violet-400"
                    onChangeMm={val => onUpdateConfig({ svgOffsetY: val })}
                  />
                </div>

                {/* Stencil Bridges (Floating Island Prevention) */}
                <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-2">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-[11px] font-bold text-neutral-200">
                      Pontes de Stencil (Ilhas Flutuantes)
                    </span>
                    <input
                      type="checkbox"
                      checked={config.autoBridges}
                      onChange={e => onUpdateConfig({ autoBridges: e.target.checked })}
                      className="accent-violet-500 w-4 h-4 cursor-pointer"
                    />
                  </label>
                  <p className="text-[10px] text-neutral-400 leading-snug">
                    Conecta partes soltas (como olhos da máscara ou detalhes internos) às bordas para imprimir sem peças caírem.
                  </p>
                  {config.autoBridges && (
                    <MeasurementSlider
                      id="lamp-bridge-width"
                      label="Espessura da Ponte"
                      valueMm={config.bridgeWidth}
                      minMm={1.4}
                      maxMm={4.0}
                      stepMm={0.2}
                      unit={config.unit}
                      accentColor="accent-violet-500"
                      textColor="text-violet-400"
                      onChangeMm={val => onUpdateConfig({ bridgeWidth: val })}
                    />
                  )}
                </div>

                {modelData && modelData.warnings.length > 0 && (
                  <div className="flex items-start gap-2 p-2.5 rounded-lg bg-amber-950/30 border border-amber-500/30 text-[10.5px] text-amber-300">
                    <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5 text-amber-400" />
                    <span>{modelData.warnings[0]}</span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Section 2: Lamp Housing & Projection Faces */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('enclosure')}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-900/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Box className="w-4 h-4 text-violet-400" />
                <span className="text-xs font-bold text-neutral-100">
                  2. Caixa, Formato & Faces Vazadas
                </span>
              </div>
              {openSections.enclosure ? (
                <ChevronUp className="w-4 h-4 text-neutral-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-500" />
              )}
            </button>

            {openSections.enclosure && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-neutral-800/70">
                {/* Enclosure Shape */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-neutral-400 block">
                    Formato da Luminária
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'square_box', label: 'Caixa 4L' },
                      { id: 'hex_lantern', label: 'Hexágono' },
                      { id: 'octa_column', label: 'Octógono' },
                    ].map(shape => (
                      <button
                        key={shape.id}
                        type="button"
                        onClick={() =>
                          onUpdateConfig({ shapeType: shape.id as LampConfig['shapeType'] })
                        }
                        className={`py-1.5 px-2 rounded-lg border text-[11px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          config.shapeType === shape.id
                            ? 'bg-violet-500 text-neutral-950 border-violet-500'
                            : 'bg-neutral-900 text-neutral-300 border-neutral-800 hover:border-neutral-700'
                        }`}
                      >
                        {shape.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Dimensions */}
                <MeasurementSlider
                  id="lamp-width"
                  label="Largura / Diâmetro"
                  valueMm={config.lampWidth}
                  minMm={75}
                  maxMm={180}
                  stepMm={5}
                  unit={config.unit}
                  accentColor="accent-violet-500"
                  textColor="text-violet-400"
                  onChangeMm={val => onUpdateConfig({ lampWidth: val })}
                />

                <MeasurementSlider
                  id="lamp-height"
                  label="Altura da Cúpula"
                  valueMm={config.lampHeight}
                  minMm={80}
                  maxMm={200}
                  stepMm={5}
                  unit={config.unit}
                  accentColor="accent-violet-500"
                  textColor="text-violet-400"
                  onChangeMm={val => onUpdateConfig({ lampHeight: val })}
                />

                <div className="grid grid-cols-2 gap-2.5">
                  <MeasurementSlider
                    id="lamp-wall"
                    label="Parede"
                    valueMm={config.wallThickness}
                    minMm={1.8}
                    maxMm={4.0}
                    stepMm={0.2}
                    unit={config.unit}
                    accentColor="accent-violet-500"
                    textColor="text-violet-400"
                    onChangeMm={val => onUpdateConfig({ wallThickness: val })}
                  />
                  <MeasurementSlider
                    id="lamp-margin"
                    label="Moldura"
                    valueMm={config.frameMargin}
                    minMm={6}
                    maxMm={20}
                    stepMm={1}
                    unit={config.unit}
                    accentColor="accent-violet-500"
                    textColor="text-violet-400"
                    onChangeMm={val => onUpdateConfig({ frameMargin: val })}
                  />
                </div>

                {/* Active Stencil Faces */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-neutral-400 block">
                    Faces com Stencil Vazado
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'front', label: 'Só Frente' },
                      { id: 'front_back', label: 'Frente + Verso' },
                      { id: 'all_sides', label: 'Todos Lados' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() =>
                          onUpdateConfig({ activeFaces: opt.id as LampConfig['activeFaces'] })
                        }
                        className={`py-1.5 px-1.5 rounded-lg border text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          config.activeFaces === opt.id
                            ? 'bg-violet-500/20 border-violet-500 text-violet-200'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Top Lid Mode */}
                <div className="space-y-1.5">
                  <span className="text-[11px] font-semibold text-neutral-400 block">
                    Tampa Superior (Projeção no Teto)
                  </span>
                  <div className="grid grid-cols-3 gap-1.5">
                    {[
                      { id: 'svg_cutout', label: 'SVG no Teto' },
                      { id: 'solid', label: 'Fechada' },
                      { id: 'open', label: 'Aberta' },
                    ].map(opt => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateConfig({ topMode: opt.id as LampConfig['topMode'] })}
                        className={`py-1.5 px-1.5 rounded-lg border text-[10.5px] font-bold transition-colors cursor-pointer whitespace-nowrap ${
                          config.topMode === opt.id
                            ? 'bg-violet-500/20 border-violet-500 text-violet-200'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {opt.label}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Internal Diffuser Toggle */}
                <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-2">
                  <label className="flex items-center justify-between cursor-pointer">
                    <span className="text-[11px] font-bold text-neutral-200">
                      Difusor Interno Translúcido (PLA Branco)
                    </span>
                    <input
                      type="checkbox"
                      checked={config.diffuserEnabled}
                      onChange={e => onUpdateConfig({ diffuserEnabled: e.target.checked })}
                      className="accent-violet-500 w-4 h-4 cursor-pointer"
                    />
                  </label>
                  {config.diffuserEnabled && (
                    <MeasurementSlider
                      id="lamp-diffuser-thick"
                      label="Espessura do Difusor"
                      valueMm={config.diffuserThickness}
                      minMm={0.4}
                      maxMm={1.2}
                      stepMm={0.2}
                      unit={config.unit}
                      accentColor="accent-violet-500"
                      textColor="text-violet-400"
                      onChangeMm={val => onUpdateConfig({ diffuserThickness: val })}
                    />
                  )}
                </div>
              </div>
            )}
          </div>

          {/* Section 3: LED Base & Socket */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('base')}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-900/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Layers className="w-4 h-4 text-violet-400" />
                <span className="text-xs font-bold text-neutral-100">
                  3. Base Removível & Furo para LED
                </span>
              </div>
              {openSections.base ? (
                <ChevronUp className="w-4 h-4 text-neutral-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-500" />
              )}
            </button>

            {openSections.base && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-neutral-800/70">
                <label className="flex items-center justify-between p-2 rounded-lg bg-neutral-900 border border-neutral-800 cursor-pointer">
                  <span className="text-[11px] font-bold text-neutral-200">
                    Incluir Base de Encaixe LED
                  </span>
                  <input
                    type="checkbox"
                    checked={config.baseEnabled}
                    onChange={e => onUpdateConfig({ baseEnabled: e.target.checked })}
                    className="accent-violet-500 w-4 h-4 cursor-pointer"
                  />
                </label>

                {config.baseEnabled && (
                  <>
                    <MeasurementSlider
                      id="lamp-led-hole"
                      label="Diâmetro do Furo LED / Soquete"
                      valueMm={config.ledHoleDiameter}
                      minMm={0}
                      maxMm={58}
                      stepMm={1}
                      unit={config.unit}
                      accentColor="accent-violet-500"
                      textColor="text-violet-400"
                      customDisplayValue={
                        config.ledHoleDiameter === 0
                          ? 'Fechada (Velinha)'
                          : formatMeasurement(config.ledHoleDiameter, config.unit)
                      }
                      onChangeMm={val => onUpdateConfig({ ledHoleDiameter: val })}
                    />

                    <div className="grid grid-cols-2 gap-2.5">
                      <MeasurementSlider
                        id="lamp-base-height"
                        label="Altura Base"
                        valueMm={config.baseHeight}
                        minMm={5}
                        maxMm={12}
                        stepMm={1}
                        unit={config.unit}
                        accentColor="accent-violet-500"
                        textColor="text-violet-400"
                        onChangeMm={val => onUpdateConfig({ baseHeight: val })}
                      />
                      <MeasurementSlider
                        id="lamp-base-tol"
                        label="Folga Encaixe"
                        valueMm={config.baseTolerance}
                        minMm={0.15}
                        maxMm={0.4}
                        stepMm={0.05}
                        unit={config.unit}
                        accentColor="accent-violet-500"
                        textColor="text-violet-400"
                        onChangeMm={val => onUpdateConfig({ baseTolerance: val })}
                      />
                    </div>

                    <label className="flex items-center justify-between p-2 rounded-lg bg-neutral-900 border border-neutral-800 cursor-pointer">
                      <span className="text-[11px] font-semibold text-neutral-300">
                        Canaleta para Cabo USB na Base
                      </span>
                      <input
                        type="checkbox"
                        checked={config.cableSlotEnabled}
                        onChange={e => onUpdateConfig({ cableSlotEnabled: e.target.checked })}
                        className="accent-violet-500 w-4 h-4 cursor-pointer"
                      />
                    </label>
                  </>
                )}
              </div>
            )}
          </div>

          {/* Section 4: Light Projection Simulator & Colors */}
          <div className="rounded-xl border border-neutral-800 bg-neutral-950/60 overflow-hidden">
            <button
              type="button"
              onClick={() => toggleSection('lighting')}
              className="w-full px-3.5 py-2.5 flex items-center justify-between text-left hover:bg-neutral-900/60 transition-colors cursor-pointer"
            >
              <div className="flex items-center gap-2">
                <Lightbulb className="w-4 h-4 text-amber-400" />
                <span className="text-xs font-bold text-neutral-100">
                  4. Simulador de Luz & Filamentos
                </span>
              </div>
              {openSections.lighting ? (
                <ChevronUp className="w-4 h-4 text-neutral-500" />
              ) : (
                <ChevronDown className="w-4 h-4 text-neutral-500" />
              )}
            </button>

            {openSections.lighting && (
              <div className="px-3.5 pb-3.5 pt-1 space-y-3 border-t border-neutral-800/70">
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ lightEnabled: !config.lightEnabled })}
                    className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      config.lightEnabled
                        ? 'bg-amber-400 text-neutral-950 border-amber-400'
                        : 'bg-neutral-900 text-neutral-300 border-neutral-800'
                    }`}
                  >
                    <Lightbulb className="w-3.5 h-3.5" />
                    <span>{config.lightEnabled ? 'LED Acesa' : 'LED Apagada'}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({ roomBackdropEnabled: !config.roomBackdropEnabled })
                    }
                    className={`py-2 px-2 rounded-lg border text-[11px] font-bold flex items-center justify-center gap-1.5 cursor-pointer ${
                      config.roomBackdropEnabled
                        ? 'bg-violet-500/20 text-violet-200 border-violet-500'
                        : 'bg-neutral-900 text-neutral-400 border-neutral-800'
                    }`}
                  >
                    <Sliders className="w-3.5 h-3.5" />
                    <span>Parede Projeção</span>
                  </button>
                </div>

                {/* RGB Lighting Effect Selector */}
                <div className="space-y-1.5 pt-1 border-t border-neutral-800/80">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-300">
                      Efeitos RGB & Animação
                    </span>
                    <span className="text-[10px] text-neutral-400 truncate max-w-[140px]">
                      {
                        (
                          LAMP_LIGHT_EFFECT_PRESETS.find(p => p.id === config.lightEffect) ??
                          LAMP_LIGHT_EFFECT_PRESETS[0]
                        ).description
                      }
                    </span>
                  </div>
                  <div className="grid grid-cols-2 gap-1.5">
                    {LAMP_LIGHT_EFFECT_PRESETS.map(effect => {
                      const isSelected = config.lightEffect === effect.id;
                      const swatchBg =
                        effect.id === 'gradient_fade'
                          ? `linear-gradient(90deg, ${config.lightColor}, ${config.lightSecondaryColor})`
                          : effect.id === 'static'
                            ? config.lightColor
                            : effect.swatchBackground;
                      return (
                        <button
                          key={effect.id}
                          type="button"
                          onClick={() =>
                            onUpdateConfig({ lightEffect: effect.id, lightEnabled: true })
                          }
                          title={effect.description}
                          className={`px-2 py-1.5 rounded-lg border text-left transition-colors cursor-pointer flex items-center gap-2 ${
                            isSelected
                              ? 'bg-violet-500/20 border-violet-500 text-neutral-100'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200 hover:border-neutral-700'
                          }`}
                        >
                          <span
                            className="w-3.5 h-3.5 rounded border border-white/20 shrink-0"
                            style={{ background: swatchBg }}
                            aria-hidden="true"
                          />
                          <span className="text-[10.5px] font-bold truncate">
                            {effect.label}
                          </span>
                        </button>
                      );
                    })}
                  </div>
                </div>

                {/* Transition Speed Slider (when any animation is active) */}
                {config.lightEffect !== 'static' && (
                  <MeasurementSlider
                    id="lamp-rgb-speed"
                    label="Velocidade da Transição"
                    valueMm={config.lightEffectSpeed}
                    minMm={0.3}
                    maxMm={3.0}
                    stepMm={0.1}
                    unit="mm"
                    accentColor="accent-violet-500"
                    textColor="text-violet-300"
                    customDisplayValue={`${config.lightEffectSpeed.toFixed(1)}x`}
                    onChangeMm={val =>
                      onUpdateConfig({ lightEffectSpeed: val, lightEnabled: true })
                    }
                  />
                )}

                {/* Primary LED Color Presets */}
                {(() => {
                  const activePreset =
                    LAMP_LIGHT_EFFECT_PRESETS.find(p => p.id === config.lightEffect) ??
                    LAMP_LIGHT_EFFECT_PRESETS[0];
                  const nextEffectOnPrimaryPick = activePreset.usesPrimaryColor
                    ? config.lightEffect
                    : 'static';
                  return (
                    <div className="space-y-1.5">
                      <div className="flex items-center justify-between">
                        <span className="text-[11px] font-semibold text-neutral-400">
                          {config.lightEffect === 'gradient_fade'
                            ? 'Cor 1 (Início da Transição)'
                            : 'Cor do LED'}
                        </span>
                        <input
                          type="color"
                          value={config.lightColor}
                          onChange={e =>
                            onUpdateConfig({
                              lightColor: e.target.value,
                              lightEffect: nextEffectOnPrimaryPick,
                              lightEnabled: true,
                            })
                          }
                          className="w-6 h-5 rounded border border-neutral-700 bg-transparent cursor-pointer"
                        />
                      </div>
                      <div className="grid grid-cols-6 gap-1.5">
                        {LED_LIGHT_COLORS.map(c => (
                          <button
                            key={c.hex}
                            type="button"
                            title={c.name}
                            onClick={() =>
                              onUpdateConfig({
                                lightColor: c.hex,
                                lightEffect: nextEffectOnPrimaryPick,
                                lightEnabled: true,
                              })
                            }
                            className={`h-6 rounded-md border transition-transform cursor-pointer ${
                              activePreset.usesPrimaryColor &&
                              config.lightColor.toLowerCase() === c.hex.toLowerCase()
                                ? 'border-white scale-105'
                                : 'border-neutral-700'
                            }`}
                            style={{ backgroundColor: c.hex }}
                          />
                        ))}
                      </div>
                    </div>
                  );
                })()}

                {/* Secondary LED Color (only for 2-Color Gradient Fade) */}
                {config.lightEffect === 'gradient_fade' && (
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-semibold text-neutral-400">
                        Cor 2 (Fim da Transição)
                      </span>
                      <input
                        type="color"
                        value={config.lightSecondaryColor}
                        onChange={e =>
                          onUpdateConfig({
                            lightSecondaryColor: e.target.value,
                            lightEnabled: true,
                          })
                        }
                        className="w-6 h-5 rounded border border-neutral-700 bg-transparent cursor-pointer"
                      />
                    </div>
                    <div className="grid grid-cols-6 gap-1.5">
                      {LED_LIGHT_COLORS.map(c => (
                        <button
                          key={`sec-${c.hex}`}
                          type="button"
                          title={`Secundária: ${c.name}`}
                          onClick={() =>
                            onUpdateConfig({
                              lightSecondaryColor: c.hex,
                              lightEnabled: true,
                            })
                          }
                          className={`h-6 rounded-md border transition-transform cursor-pointer ${
                            config.lightSecondaryColor.toLowerCase() === c.hex.toLowerCase()
                              ? 'border-white scale-105'
                              : 'border-neutral-700'
                          }`}
                          style={{ backgroundColor: c.hex }}
                        />
                      ))}
                    </div>
                  </div>
                )}

                <MeasurementSlider
                  id="lamp-light-intensity"
                  label="Brilho do LED (Prévia)"
                  valueMm={config.lightIntensity}
                  minMm={0.5}
                  maxMm={2.5}
                  stepMm={0.1}
                  unit="mm"
                  accentColor="accent-amber-400"
                  textColor="text-amber-400"
                  customDisplayValue={`${Math.round(config.lightIntensity * 100)}%`}
                  onChangeMm={val => onUpdateConfig({ lightIntensity: val })}
                />

                {/* Filament Housing Color */}
                <div className="space-y-1.5 pt-1 border-t border-neutral-800">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-semibold text-neutral-400 flex items-center gap-1">
                      <Palette className="w-3.5 h-3.5 text-neutral-500" />
                      Cor do Filamento (Cúpula)
                    </span>
                    <input
                      type="color"
                      value={config.housingColor}
                      onChange={e =>
                        onUpdateConfig({ housingColor: e.target.value, baseColor: e.target.value })
                      }
                      className="w-6 h-5 rounded border border-neutral-700 bg-transparent cursor-pointer"
                    />
                  </div>
                  <div className="grid grid-cols-5 gap-1.5">
                    {HOUSING_COLORS.map(c => (
                      <button
                        key={c.hex}
                        type="button"
                        title={c.name}
                        onClick={() =>
                          onUpdateConfig({ housingColor: c.hex, baseColor: c.hex })
                        }
                        className={`h-6 rounded-md border cursor-pointer ${
                          config.housingColor.toLowerCase() === c.hex.toLowerCase()
                            ? 'border-violet-400'
                            : 'border-neutral-700'
                        }`}
                        style={{ backgroundColor: c.hex }}
                      />
                    ))}
                  </div>
                </div>
              </div>
            )}
          </div>

          {/* Inline 3D Print Tips Card */}
          <PrintTipsCard
            activeMode="lamp"
            onOpenFullTips={() => setShowPrintTips(true)}
          />
        </div>

        {/* Sticky Export Footer */}
        <div className="p-3.5 border-t border-neutral-800 bg-neutral-950/90 space-y-2 shrink-0">
          <button
            type="button"
            onClick={onExport3mf}
            disabled={!modelData || isExporting}
            className="w-full py-2.5 px-4 rounded-xl bg-violet-500 hover:bg-violet-400 disabled:opacity-50 text-neutral-950 font-extrabold text-xs flex items-center justify-center gap-2 transition-colors shadow-lg shadow-violet-500/15 cursor-pointer whitespace-nowrap"
          >
            <Download className="w-4 h-4" />
            <span>{isExporting ? 'Gerando .3MF...' : 'Baixar .3MF (Cúpula + Base + Difusor)'}</span>
          </button>

          <button
            type="button"
            onClick={onExportStl}
            disabled={!modelData || isExporting}
            className="w-full py-2 px-4 rounded-xl bg-neutral-900 hover:bg-neutral-800 border border-neutral-700 disabled:opacity-50 text-neutral-200 font-bold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
          >
            <LampDesk className="w-3.5 h-3.5 text-violet-400" />
            <span>Baixar .STL Completo</span>
          </button>
        </div>
      </aside>

      <PrintTipsModal
        isOpen={showPrintTips}
        onClose={() => setShowPrintTips(false)}
        activeMode="lamp"
      />
    </>
  );
};
