/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useCallback } from 'react';
import confetti from 'canvas-confetti';
import { InterlockModelConfig } from './types';
import { MedalConfig, GeneratedMedalData } from './types/medal';
import { DraftingToolConfig, GeneratedDraftingData } from './types/drafting';
import { LampConfig, GeneratedLampData } from './types/lamp';
import { GeneratedModelData, buildInterlockGeometries } from './utils/geometryBuilder';
import { buildMedalGeometries } from './utils/medalGeometryBuilder';
import { buildDraftingGeometries } from './utils/draftingGeometryBuilder';
import { buildLampGeometries } from './utils/lampGeometryBuilder';
import { LAMP_SVG_PRESETS } from './utils/lampPresets';
import { loadFont } from './utils/fontLoader';
import { generate3mfBlob } from './utils/export3mf';
import { generateMedal3mfBlob } from './utils/exportMedal3mf';
import { generateDrafting3mfBlob } from './utils/exportDrafting3mf';
import { generateLamp3mfBlob } from './utils/exportLamp3mf';
import { exportBinaryStl, downloadBlob } from './utils/exportStl';
import { generateBatchZip } from './utils/batchExporter';
import { Header, AppMode } from './components/Header';
import { ControlsSidebar } from './components/ControlsSidebar';
import { Viewport3D } from './components/Viewport3D';
import { MedalControls } from './components/MedalControls';
import { MedalViewport3D } from './components/MedalViewport3D';
import { DraftingControls } from './components/DraftingControls';
import { DraftingViewport3D } from './components/DraftingViewport3D';
import { LampControls } from './components/LampControls';
import { LampViewport3D } from './components/LampViewport3D';
import { MaterialEstimatorFooter } from './components/MaterialEstimatorFooter';

const DEFAULT_CONFIG: InterlockModelConfig = {
  unit: 'mm',
  viewMode: 'assembled',
  explodedOffset: 35,
  invertPeiPlate2: true, // ✨ Impressão Invertida (Face no PEI)

  batchRawInput: 'Victor|Hugo\nArthur|Miguel\nLucas|Gabriel\nHelena|Beatriz',
  activeBatchIndex: 0,

  initialLetter: 'V',
  initialFontFamily: 'Anton',
  initialBold: true,
  initialSize: 215, // 215 mm
  initialThickness: 19, // 19 mm

  nameLine1: 'Victor',
  nameLine2: 'Hugo',
  isCompoundName: true,
  nameFontFamily: 'Anton',
  nameSize: 46, // 46 mm
  lineSpacing: 0.9, // 0.9x
  line2OffsetX: 17, // 17 mm
  nameThickness: 8, // 8 mm
  nameSilhouetteStyle: 'pure', // Só Silhueta do Texto (sem caixa quadrada)
  unifiedBacking: false,

  posY: 6, // 6 mm
  posX: -11, // -11 mm
  encaixeDepth: 4.5, // 4.5 mm
  tolerance: 0.15, // 0.15 mm

  initialColor: '#38BDF8',
  nameColor: '#FFFFFF',
};

const DEFAULT_MEDAL_CONFIG: MedalConfig = {
  unit: 'mm',
  artSvgContent: '',
  artFileName: '',
  isPlaceholderActive: true,
  activePlaceholderId: 'olympic_1st',
  artReliefHeight: 1.5,
  artScalePercent: 100,
  artOffsetX: 0,
  artOffsetY: 0,
  artColor: '#E2A829',

  diameter: 80.0,
  baseThickness: 3.5,
  bodyShape: 'round',
  bgColor: '#1A1A1A',

  rimWidth: 1.5,
  rimReliefHeight: 1.2,
  rimColor: '#E2A829',
  rimScope: 'general_with_loop',
  rimLoopStyle: 'contour',

  ribbonType: 'loop',
  ribbonWidth: 25.0,
  slotHeight: 3.5,
  wallThickness: 2.8,
  loopThicknessZ: 3.5,
  loopColor: '#E2A829',
  syncLoopColorWithRim: true,

  // Texto em Arco e Relevo Circular
  textEnabled: true,
  topText: 'CAMPEONATO NACIONAL',
  topTextRadius: 29.5,
  topTextSize: 6.0,
  topTextSpacing: 1.05,
  topTextAngleOffset: 0,

  bottomText: 'SÃO PAULO • 2026',
  bottomTextRadius: 29.5,
  bottomTextSize: 5.5,
  bottomTextSpacing: 1.05,
  bottomTextAngleOffset: 0,

  centerText: '',
  centerTextSize: 7.0,
  centerTextOffsetY: -12.0,
  centerTextEnabled: false,

  textFontFamily: 'Anton',
  textReliefHeight: 1.2,
  textColor: '#E2A829',
  syncTextColorWithRim: true,
};

const DEFAULT_DRAFTING_CONFIG: DraftingToolConfig = {
  unit: 'mm',
  toolType: 'ruler',

  thickness: 2.4,
  cornerRadius: 2.5,
  bevelEdge: false,
  hangingHole: true,
  hangingHoleDiameter: 5.0,

  edgeHolesEnabled: false,
  edgeHolesPlacement: 'edge_a',
  edgeHolesDiameter: 2.4,
  edgeHolesSpacing: 10.0,
  edgeHolesMargin: 4.5,

  rulerLength: 150, // 15 cm
  rulerWidth: 42,
  scaleSystem: 'metric',

  protractorSpan: '180',
  protractorDiameter: 120,
  protractorRingWidth: 24,
  protractorCenterCutout: true,
  protractorHasBaseRuler: true,

  setSquareType: '45_45_90',
  setSquareSize: 135,
  setSquareFrameWidth: 24,
  setSquareCenterCutout: true,

  marksEnabled: true,
  marksStyle: 'raised',
  marksDepth: 0.6,
  showNumbers: true,

  customTextEnabled: true,
  customText: 'MAKER STUDIO',
  customTextSize: 5.5,
  customTextFont: 'Poppins',
  customTextStyle: 'raised',
  customTextOffsetX: 0,
  customTextOffsetY: 0,

  stencilEnabled: true,
  stencils: [
    { id: 'st_init_1', shape: 'circle', size: 14, x: -56, y: -1.3, rotation: 0 },
    { id: 'st_init_2', shape: 'triangle', size: 14, x: -28, y: -1.3, rotation: 0 },
    { id: 'st_init_3', shape: 'square', size: 14, x: 0, y: -1.3, rotation: 0 },
    { id: 'st_init_4', shape: 'pentagon', size: 14, x: 28, y: -1.3, rotation: 0 },
    { id: 'st_init_5', shape: 'hexagon', size: 14, x: 56, y: -1.3, rotation: 0 },
  ],

  bodyColor: '#064E3B',
  marksColor: '#FFFFFF',
  textColor: '#FFFFFF',
  syncTextColorWithMarks: true,
};

const DEFAULT_LAMP_CONFIG: LampConfig = {
  unit: 'mm',
  svgContent: LAMP_SVG_PRESETS[0].svg,
  svgFileName: `${LAMP_SVG_PRESETS[0].id}.svg`,
  activePresetId: LAMP_SVG_PRESETS[0].id,
  isPresetActive: true,

  stencilMode: LAMP_SVG_PRESETS[0].recommendedMode,
  svgScalePercent: 86,
  svgOffsetX: 0,
  svgOffsetY: 0,
  autoBridges: true,
  bridgeWidth: 2.0,

  shapeType: 'square_box',
  lampWidth: 110,
  lampHeight: 130,
  wallThickness: 2.4,
  frameMargin: 10,
  activeFaces: 'front_back',
  topMode: 'svg_cutout',

  diffuserEnabled: false,
  diffuserThickness: 0.6,

  baseEnabled: true,
  baseHeight: 6,
  ledHoleDiameter: 28,
  cableSlotEnabled: true,
  baseTolerance: 0.25,
  baseLayout: 'assembled',

  housingColor: '#141418',
  baseColor: '#141418',
  diffuserColor: '#F8FAFC',
  lightEnabled: true,
  lightColor: '#FFB347',
  lightSecondaryColor: '#A78BFA',
  lightIntensity: 1.2,
  lightEffect: 'static',
  lightEffectSpeed: 1.0,
  roomBackdropEnabled: true,
};

export default function App() {
  const [activeMode, setActiveMode] = useState<AppMode>('medal');

  const [config, setConfig] = useState<InterlockModelConfig>(DEFAULT_CONFIG);
  const [modelData, setModelData] = useState<GeneratedModelData | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isExporting, setIsExporting] = useState(false);
  const [exportProgress, setExportProgress] = useState<{ current: number; total: number; name: string } | null>(null);

  // Medal Generator State
  const [medalConfig, setMedalConfig] = useState<MedalConfig>(DEFAULT_MEDAL_CONFIG);
  const [medalModelData, setMedalModelData] = useState<GeneratedMedalData | null>(null);
  const [isMedalLoading, setIsMedalLoading] = useState(true);

  // Drafting Tools & Stencils State
  const [draftingConfig, setDraftingConfig] = useState<DraftingToolConfig>(DEFAULT_DRAFTING_CONFIG);
  const [draftingModelData, setDraftingModelData] = useState<GeneratedDraftingData | null>(null);
  const [isDraftingLoading, setIsDraftingLoading] = useState(false);

  // Projection Shadow Lamp State
  const [lampConfig, setLampConfig] = useState<LampConfig>(DEFAULT_LAMP_CONFIG);
  const [lampModelData, setLampModelData] = useState<GeneratedLampData | null>(null);
  const [isLampLoading, setIsLampLoading] = useState(false);

  // Debounced geometry compilation for Medal
  useEffect(() => {
    if (activeMode !== 'medal') return;
    let isMounted = true;
    setIsMedalLoading(true);

    const timer = setTimeout(async () => {
      try {
        let font = null;
        if (medalConfig.textEnabled) {
          try {
            font = await loadFont(medalConfig.textFontFamily);
          } catch (fontErr) {
            console.warn('Erro ao carregar fonte do texto da medalha:', fontErr);
          }
        }

        if (!isMounted) return;
        const generated = buildMedalGeometries(medalConfig, font);
        setMedalModelData(generated);
      } catch (err) {
        console.error('Erro ao gerar medalha 3D:', err);
      } finally {
        if (isMounted) setIsMedalLoading(false);
      }
    }, 80);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [
    activeMode,
    medalConfig.diameter,
    medalConfig.baseThickness,
    medalConfig.bodyShape,
    medalConfig.bgColor,
    medalConfig.rimWidth,
    medalConfig.rimReliefHeight,
    medalConfig.rimColor,
    medalConfig.rimScope,
    medalConfig.rimLoopStyle,
    medalConfig.ribbonType,
    medalConfig.ribbonWidth,
    medalConfig.slotHeight,
    medalConfig.wallThickness,
    medalConfig.loopThicknessZ,
    medalConfig.loopColor,
    medalConfig.syncLoopColorWithRim,
    medalConfig.artSvgContent,
    medalConfig.isPlaceholderActive,
    medalConfig.activePlaceholderId,
    medalConfig.artReliefHeight,
    medalConfig.artScalePercent,
    medalConfig.artOffsetX,
    medalConfig.artOffsetY,
    medalConfig.artColor,
    medalConfig.textEnabled,
    medalConfig.topText,
    medalConfig.topTextRadius,
    medalConfig.topTextSize,
    medalConfig.topTextSpacing,
    medalConfig.topTextAngleOffset,
    medalConfig.bottomText,
    medalConfig.bottomTextRadius,
    medalConfig.bottomTextSize,
    medalConfig.bottomTextSpacing,
    medalConfig.bottomTextAngleOffset,
    medalConfig.centerText,
    medalConfig.centerTextSize,
    medalConfig.centerTextOffsetY,
    medalConfig.centerTextEnabled,
    medalConfig.textFontFamily,
    medalConfig.textReliefHeight,
    medalConfig.textColor,
    medalConfig.syncTextColorWithRim,
  ]);

  // Debounced geometry compilation for Drafting Tools & Stencils
  useEffect(() => {
    if (activeMode !== 'drafting') return;
    let isMounted = true;
    setIsDraftingLoading(true);

    const timer = setTimeout(async () => {
      try {
        let font = null;
        if (draftingConfig.showNumbers || draftingConfig.customTextEnabled) {
          try {
            font = await loadFont(draftingConfig.customTextFont);
          } catch (fontErr) {
            console.warn('Erro ao carregar fonte da régua/stencil:', fontErr);
          }
        }

        if (!isMounted) return;
        const generated = buildDraftingGeometries(draftingConfig, font);
        setDraftingModelData(generated);
      } catch (err) {
        console.error('Erro ao gerar instrumento 3D:', err);
      } finally {
        if (isMounted) setIsDraftingLoading(false);
      }
    }, 80);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [
    activeMode,
    draftingConfig.toolType,
    draftingConfig.thickness,
    draftingConfig.cornerRadius,
    draftingConfig.bevelEdge,
    draftingConfig.hangingHole,
    draftingConfig.hangingHoleDiameter,
    draftingConfig.edgeHolesEnabled,
    draftingConfig.edgeHolesPlacement,
    draftingConfig.edgeHolesDiameter,
    draftingConfig.edgeHolesSpacing,
    draftingConfig.edgeHolesMargin,
    draftingConfig.rulerLength,
    draftingConfig.rulerWidth,
    draftingConfig.scaleSystem,
    draftingConfig.protractorSpan,
    draftingConfig.protractorDiameter,
    draftingConfig.protractorRingWidth,
    draftingConfig.protractorCenterCutout,
    draftingConfig.protractorHasBaseRuler,
    draftingConfig.setSquareType,
    draftingConfig.setSquareSize,
    draftingConfig.setSquareFrameWidth,
    draftingConfig.setSquareCenterCutout,
    draftingConfig.marksEnabled,
    draftingConfig.marksStyle,
    draftingConfig.marksDepth,
    draftingConfig.showNumbers,
    draftingConfig.customTextEnabled,
    draftingConfig.customText,
    draftingConfig.customTextSize,
    draftingConfig.customTextFont,
    draftingConfig.customTextStyle,
    draftingConfig.customTextOffsetX,
    draftingConfig.customTextOffsetY,
    draftingConfig.stencilEnabled,
    draftingConfig.stencils,
  ]);

  // Debounced geometry compilation for SVG Projection Lamp
  useEffect(() => {
    if (activeMode !== 'lamp') return;
    let isMounted = true;
    setIsLampLoading(true);

    const timer = setTimeout(() => {
      try {
        if (!isMounted) return;
        const generated = buildLampGeometries(lampConfig);
        setLampModelData(generated);
      } catch (err) {
        console.error('Erro ao gerar luminária 3D:', err);
      } finally {
        if (isMounted) setIsLampLoading(false);
      }
    }, 80);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [
    activeMode,
    lampConfig.svgContent,
    lampConfig.stencilMode,
    lampConfig.svgScalePercent,
    lampConfig.svgOffsetX,
    lampConfig.svgOffsetY,
    lampConfig.autoBridges,
    lampConfig.bridgeWidth,
    lampConfig.shapeType,
    lampConfig.lampWidth,
    lampConfig.lampHeight,
    lampConfig.wallThickness,
    lampConfig.frameMargin,
    lampConfig.activeFaces,
    lampConfig.topMode,
    lampConfig.diffuserEnabled,
    lampConfig.diffuserThickness,
    lampConfig.baseEnabled,
    lampConfig.baseHeight,
    lampConfig.ledHoleDiameter,
    lampConfig.cableSlotEnabled,
    lampConfig.baseTolerance,
    lampConfig.baseLayout,
  ]);

  // Debounced geometry compilation
  useEffect(() => {
    let isMounted = true;
    setIsLoading(true);

    const timer = setTimeout(async () => {
      try {
        const fontInitial = await loadFont(config.initialFontFamily, config.initialFontCustomBuffer);
        const fontName = await loadFont(config.nameFontFamily, config.nameFontCustomBuffer);

        if (!isMounted) return;

        const generated = buildInterlockGeometries(config, fontInitial, fontName);
        setModelData(generated);
      } catch (err) {
        console.error('Erro ao gerar modelo 3D:', err);
      } finally {
        if (isMounted) setIsLoading(false);
      }
    }, 120);

    return () => {
      isMounted = false;
      clearTimeout(timer);
    };
  }, [
    config.initialLetter,
    config.initialFontFamily,
    config.initialFontCustomBuffer,
    config.initialBold,
    config.initialSize,
    config.initialThickness,
    config.nameLine1,
    config.nameLine2,
    config.isCompoundName,
    config.nameFontFamily,
    config.nameFontCustomBuffer,
    config.nameSize,
    config.lineSpacing,
    config.line2OffsetX,
    config.nameThickness,
    config.unifiedBacking,
    config.posY,
    config.posX,
    config.encaixeDepth,
    config.tolerance,
  ]);

  const updateConfig = useCallback((partial: Partial<InterlockModelConfig>) => {
    setConfig(prev => ({ ...prev, ...partial }));
  }, []);

  // Export 3MF
  const handleDownload3mf = async () => {
    if (!modelData) return;
    setIsExporting(true);
    try {
      const blob = await generate3mfBlob(config, modelData);
      const filename = `Letra_${config.initialLetter}_${config.nameLine1}${config.nameLine2 ? '_' + config.nameLine2 : ''}_3D.3mf`;
      downloadBlob(blob, filename);

      confetti({
        particleCount: 80,
        spread: 70,
        origin: { y: 0.8 },
      });
    } catch (err) {
      alert('Erro ao gerar arquivo 3MF: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  // Export STL
  const handleDownloadStl = (part: 'initial' | 'name' | 'assembled') => {
    if (!modelData) return;
    try {
      let blob: Blob;
      let filename: string;

      if (part === 'initial') {
        blob = exportBinaryStl(modelData.initialGeometry);
        filename = `Plate1_Inicial_${config.initialLetter}.stl`;
      } else if (part === 'name') {
        blob = exportBinaryStl(modelData.nameGeometry);
        filename = `Plate2_Nome_${config.nameLine1}${config.nameLine2 ? '_' + config.nameLine2 : ''}.stl`;
      } else {
        // Assembled: merge geometries
        blob = exportBinaryStl(modelData.initialGeometry);
        filename = `Completo_Montado_${config.initialLetter}_${config.nameLine1}.stl`;
      }

      downloadBlob(blob, filename);
    } catch (err) {
      alert('Erro ao exportar STL: ' + (err as Error).message);
    }
  };

  // Batch Export ZIP
  const handleDownloadBatchZip = async () => {
    setIsExporting(true);
    try {
      const blob = await generateBatchZip(config, (current, total, name) => {
        setExportProgress({ current, total, name });
      });
      downloadBlob(blob, 'Lote_Letras_Intertravadas_3MF_STL.zip');

      confetti({
        particleCount: 120,
        spread: 90,
        origin: { y: 0.7 },
      });
    } catch (err) {
      alert('Erro ao exportar lote: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
      setExportProgress(null);
    }
  };

  const updateMedalConfig = useCallback((partial: Partial<MedalConfig>) => {
    setMedalConfig(prev => ({ ...prev, ...partial }));
  }, []);

  // Export Medal 3MF
  const handleDownloadMedal3mf = async () => {
    if (!medalModelData) return;
    setIsExporting(true);
    try {
      const blob = await generateMedal3mfBlob(medalConfig, medalModelData);
      const filename = `Medalha_${medalConfig.bodyShape}_${medalConfig.diameter}mm_3D.3mf`;
      downloadBlob(blob, filename);

      confetti({
        particleCount: 100,
        spread: 80,
        origin: { y: 0.8 },
      });
    } catch (err) {
      alert('Erro ao gerar 3MF da medalha: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  // Export Medal STL
  const handleDownloadMedalStl = () => {
    if (!medalModelData) return;
    try {
      const blob = exportBinaryStl(medalModelData.combinedGeometry);
      const filename = `Medalha_${medalConfig.bodyShape}_${medalConfig.diameter}mm.stl`;
      downloadBlob(blob, filename);

      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.8 },
      });
    } catch (err) {
      alert('Erro ao exportar STL: ' + (err as Error).message);
    }
  };

  const updateDraftingConfig = useCallback((partial: Partial<DraftingToolConfig>) => {
    setDraftingConfig(prev => ({ ...prev, ...partial }));
  }, []);

  // Export Drafting 3MF
  const handleDownloadDrafting3mf = async () => {
    if (!draftingModelData) return;
    setIsExporting(true);
    try {
      const blob = await generateDrafting3mfBlob(draftingConfig, draftingModelData);
      const baseName =
        draftingConfig.toolType === 'ruler'
          ? `Regua_${draftingConfig.rulerLength}mm`
          : draftingConfig.toolType === 'protractor'
          ? `Transferidor_${draftingConfig.protractorSpan}graus_${draftingConfig.protractorDiameter}mm`
          : `Esquadro_${draftingConfig.setSquareType}_${draftingConfig.setSquareSize}mm`;
      downloadBlob(blob, `${baseName}_Stencil_3D.3mf`);

      confetti({
        particleCount: 90,
        spread: 75,
        origin: { y: 0.8 },
      });
    } catch (err) {
      alert('Erro ao gerar arquivo 3MF: ' + (err as Error).message);
    } finally {
      setIsExporting(false);
    }
  };

  // Export Drafting STL
  const handleDownloadDraftingStl = () => {
    if (!draftingModelData) return;
    try {
      const blob = exportBinaryStl(draftingModelData.combinedGeometry);
      const baseName =
        draftingConfig.toolType === 'ruler'
          ? `Regua_${draftingConfig.rulerLength}mm`
          : draftingConfig.toolType === 'protractor'
          ? `Transferidor_${draftingConfig.protractorSpan}graus`
          : `Esquadro_${draftingConfig.setSquareType}`;
      downloadBlob(blob, `${baseName}_Stencil.stl`);

      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.8 },
      });
    } catch (err) {
      alert('Erro ao exportar STL: ' + (err as Error).message);
    }
  };

  const updateLampConfig = useCallback((partial: Partial<LampConfig>) => {
    setLampConfig(prev => ({ ...prev, ...partial }));
  }, []);

  // Export Lamp 3MF
  const handleDownloadLamp3mf = async () => {
    if (!lampModelData) return;
    setIsExporting(true);
    try {
      const blob = await generateLamp3mfBlob(lampConfig, lampModelData);
      const presetSlug = (lampConfig.activePresetId || 'custom').replace(/[^a-z0-9_-]/gi, '_');
      downloadBlob(blob, `Luminaria_Stencil_${presetSlug}_3D.3mf`);

      confetti({
        particleCount: 95,
        spread: 80,
        origin: { y: 0.8 },
      });
    } catch (err) {
      console.error('Erro ao gerar 3MF da luminária:', err);
    } finally {
      setIsExporting(false);
    }
  };

  // Export Lamp STL
  const handleDownloadLampStl = () => {
    if (!lampModelData) return;
    try {
      const blob = exportBinaryStl(lampModelData.combinedGeometry);
      const presetSlug = (lampConfig.activePresetId || 'custom').replace(/[^a-z0-9_-]/gi, '_');
      downloadBlob(blob, `Luminaria_Stencil_${presetSlug}.stl`);

      confetti({
        particleCount: 70,
        spread: 70,
        origin: { y: 0.8 },
      });
    } catch (err) {
      console.error('Erro ao exportar STL da luminária:', err);
    }
  };

  return (
    <div className="w-screen h-screen flex flex-col bg-neutral-950 text-neutral-100 overflow-hidden font-sans">
      {/* Top Navigation / Branding with Mode Switcher */}
      <Header activeMode={activeMode} onModeChange={setActiveMode} />

      {/* Main Workspace Area */}
      <div className="flex-1 flex flex-col md:flex-row overflow-hidden relative">
        {activeMode === 'medal' ? (
          <>
            {/* Medal Controls Sidebar */}
            <MedalControls
              config={medalConfig}
              modelData={medalModelData}
              isExporting={isExporting}
              onUpdateConfig={updateMedalConfig}
              onExport3mf={handleDownloadMedal3mf}
              onExportStl={handleDownloadMedalStl}
            />

            {/* Medal 3D WebGL Viewport */}
            <main className="flex-1 h-full relative">
              <MedalViewport3D
                config={medalConfig}
                modelData={medalModelData}
                isLoading={isMedalLoading}
                onUpdateConfig={updateMedalConfig}
              />
            </main>
          </>
        ) : activeMode === 'drafting' ? (
          <>
            {/* Drafting & Stencils Controls Sidebar */}
            <DraftingControls
              config={draftingConfig}
              modelData={draftingModelData}
              isExporting={isExporting}
              onUpdateConfig={updateDraftingConfig}
              onExport3mf={handleDownloadDrafting3mf}
              onExportStl={handleDownloadDraftingStl}
            />

            {/* Drafting 3D WebGL Viewport */}
            <main className="flex-1 h-full relative">
              <DraftingViewport3D
                config={draftingConfig}
                modelData={draftingModelData}
                isLoading={isDraftingLoading}
                onUpdateConfig={updateDraftingConfig}
              />
            </main>
          </>
        ) : activeMode === 'lamp' ? (
          <>
            {/* SVG Projection Lamp Controls Sidebar */}
            <LampControls
              config={lampConfig}
              modelData={lampModelData}
              isExporting={isExporting}
              onUpdateConfig={updateLampConfig}
              onExport3mf={handleDownloadLamp3mf}
              onExportStl={handleDownloadLampStl}
            />

            {/* SVG Projection Lamp 3D WebGL Viewport */}
            <main className="flex-1 h-full relative">
              <LampViewport3D
                config={lampConfig}
                modelData={lampModelData}
                isLoading={isLampLoading}
                onUpdateConfig={updateLampConfig}
              />
            </main>
          </>
        ) : (
          <>
            {/* Controls Sidebar */}
            <ControlsSidebar
              config={config}
              dimensions={modelData ? modelData.dimensions : null}
              onUpdateConfig={updateConfig}
              onDownload3mf={handleDownload3mf}
              onDownloadStl={handleDownloadStl}
              onDownloadBatchZip={handleDownloadBatchZip}
              isExporting={isExporting}
            />

            {/* 3D WebGL Viewport */}
            <main className="flex-1 h-full relative">
              <Viewport3D
                config={config}
                modelData={modelData}
                isLoading={isLoading}
                onUpdateConfig={updateConfig}
              />
            </main>
          </>
        )}
      </div>

      {/* 3D Geometry Material & Weight Estimator Footer */}
      <MaterialEstimatorFooter
        activeMode={activeMode}
        interlockData={modelData}
        medalData={medalModelData}
        draftingData={draftingModelData}
        lampData={lampModelData}
      />

      {/* Batch Export Progress Dialog */}
      {exportProgress && (
        <div className="fixed inset-0 bg-neutral-950/85 backdrop-blur-md z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl p-6 max-w-sm w-full space-y-4 shadow-2xl">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-full border-3 border-emerald-500 border-t-transparent animate-spin shrink-0" />
              <div>
                <h3 className="text-sm font-bold text-neutral-100">Gerando Lote 3D...</h3>
                <p className="text-xs text-neutral-400">
                  {exportProgress.current} de {exportProgress.total} modelos
                </p>
              </div>
            </div>
            <div className="space-y-1.5">
              <div className="h-2 w-full bg-neutral-800 rounded-full overflow-hidden">
                <div
                  className="h-full bg-emerald-500 transition-all duration-300"
                  style={{
                    width: `${(exportProgress.current / exportProgress.total) * 100}%`,
                  }}
                />
              </div>
              <p className="text-[11px] font-mono text-neutral-400 truncate">
                Processando: {exportProgress.name}
              </p>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
