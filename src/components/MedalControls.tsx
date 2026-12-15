import React, { useState, useRef } from 'react';
import {
  Upload,
  Sparkles,
  Award,
  Circle,
  Palette,
  ChevronDown,
  ChevronUp,
  Download,
  FileCheck,
  RotateCcw,
  Shield,
  Layers,
  Type,
} from 'lucide-react';
import { MedalConfig, GeneratedMedalData, MedalBodyShape, MedalRimScope, MedalRimLoopStyle } from '../types/medal';
import { MEDAL_PLACEHOLDERS, MEDAL_PALETTES } from '../utils/medalPlaceholders';
import { BUILTIN_FONTS } from '../utils/fontLoader';
import { MeasurementSlider } from './MeasurementSlider';
import { PrintTipsCard, PrintTipsModal } from './PrintTipsModal';
import { convertImageFileToSvg } from '../utils/imageToSvg';
import { formatMeasurement } from '../utils/units';

interface MedalControlsProps {
  config: MedalConfig;
  modelData: GeneratedMedalData | null;
  isExporting: boolean;
  onUpdateConfig: (partial: Partial<MedalConfig>) => void;
  onExport3mf: () => void;
  onExportStl: () => void;
}

export const MedalControls: React.FC<MedalControlsProps> = ({
  config,
  modelData,
  isExporting,
  onUpdateConfig,
  onExport3mf,
  onExportStl,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [isDragging, setIsDragging] = useState(false);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [showPrintTips, setShowPrintTips] = useState(false);

  // Collapsible sections
  const [openSections, setOpenSections] = useState({
    art: true,
    text: true,
    dimensions: true,
    rim: true,
    ribbon: true,
    palettes: true,
  });

  const toggleSection = (key: keyof typeof openSections) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  const handleFileUpload = async (file: File) => {
    setUploadError(null);
    try {
      if (file.name.toLowerCase().endsWith('.svg') || file.type.includes('svg')) {
        const text = await file.text();
        onUpdateConfig({
          artSvgContent: text,
          artFileName: file.name,
          isPlaceholderActive: false,
        });
      } else if (
        file.type.includes('image') ||
        file.name.toLowerCase().endsWith('.png') ||
        file.name.toLowerCase().endsWith('.jpg') ||
        file.name.toLowerCase().endsWith('.jpeg')
      ) {
        const svgString = await convertImageFileToSvg(file);
        onUpdateConfig({
          artSvgContent: svgString,
          artFileName: file.name,
          isPlaceholderActive: false,
        });
      } else {
        setUploadError('Formato não suportado. Envie um arquivo SVG ou imagem PNG com fundo transparente.');
      }
    } catch (err: any) {
      setUploadError(`Erro ao carregar arquivo: ${err.message || err}`);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files[0]) {
      handleFileUpload(e.dataTransfer.files[0]);
    }
  };

  const restorePlaceholder = () => {
    onUpdateConfig({
      isPlaceholderActive: true,
      artFileName: '',
    });
  };

  return (
    <aside className="w-84 xl:w-92 h-full bg-neutral-900/95 border-r border-neutral-800 flex flex-col shrink-0 select-none z-10 text-neutral-200">
      {/* Sidebar Header */}
      <div className="p-3.5 border-b border-neutral-800 bg-neutral-950/60">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="p-1 rounded-lg bg-amber-500/10 border border-amber-500/20 text-amber-400">
              <Award className="w-4 h-4" />
            </span>
            <div>
              <div className="flex items-center gap-1.5">
                <h1 className="text-xs font-bold tracking-tight text-neutral-100">
                  Gerador de Medalhas 3D
                </h1>
                <span className="px-1.5 py-0.2 rounded bg-amber-500/20 text-amber-400 text-[9px] font-extrabold tracking-wider uppercase border border-amber-500/30">
                  NOVO
                </span>
              </div>
              <p className="text-[10px] text-neutral-400">
                SVG em relevo, passador de fita e exportação 3MF
              </p>
            </div>
          </div>
        </div>
      </div>

      {/* Scrollable Control Form */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3 custom-scrollbar text-xs">
        {/* ========================================= */}
        {/* 1. ARTE DA MEDALHA (SVG OU IMAGEM) */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('art')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Sparkles className="w-3.5 h-3.5 text-amber-400" />
              Arte da Medalha (SVG ou Imagem)
            </span>
            {openSections.art ? <ChevronUp className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />}
          </button>

          {openSections.art && (
            <div className="space-y-2.5 pt-1">
              {/* Dropzone */}
              <div
                onDragOver={e => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={() => fileInputRef.current?.click()}
                className={`border-2 border-dashed rounded-xl p-3 text-center transition-all cursor-pointer ${
                  isDragging
                    ? 'border-amber-400 bg-amber-500/10'
                    : 'border-neutral-700/80 hover:border-amber-500/60 bg-neutral-900/60'
                }`}
              >
                <input
                  ref={fileInputRef}
                  type="file"
                  accept=".svg,image/png,image/jpeg,image/svg+xml"
                  className="hidden"
                  onChange={e => {
                    if (e.target.files && e.target.files[0]) {
                      handleFileUpload(e.target.files[0]);
                    }
                  }}
                />
                <div className="flex flex-col items-center gap-1">
                  <div className="w-7 h-7 rounded-full bg-amber-500/10 text-amber-400 flex items-center justify-center">
                    <Upload className="w-3.5 h-3.5" />
                  </div>
                  <span className="font-semibold text-neutral-200 text-[11px]">
                    Conversor SVG & Imagem
                  </span>
                  <span className="text-[10px] text-neutral-400 leading-tight">
                    Clique ou arraste seu arquivo SVG ou PNG transparente
                  </span>
                </div>
              </div>

              {uploadError && (
                <div className="p-2 rounded-lg bg-red-500/10 border border-red-500/20 text-red-400 text-[10px]">
                  {uploadError}
                </div>
              )}

              {/* Status / Placeholder info */}
              {config.isPlaceholderActive ? (
                <div className="p-2.5 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-2">
                  <div className="flex items-center justify-between">
                    <span className="font-bold text-amber-300 text-[11px] flex items-center gap-1.5">
                      <Sparkles className="w-3.5 h-3.5" />
                      Medalha Base Pronta (Placeholder)
                    </span>
                    <span className="text-[9px] px-1.5 py-0.5 rounded bg-amber-500/20 text-amber-300 font-semibold">
                      Ativo
                    </span>
                  </div>
                  <p className="text-[10px] text-neutral-300 leading-tight">
                    Envie um arquivo SVG ou imagem acima para personalizar, ou escolha um dos modelos clássicos abaixo:
                  </p>

                  {/* Placeholder selector */}
                  <div className="grid grid-cols-2 gap-1.5 pt-0.5">
                    {MEDAL_PLACEHOLDERS.map(p => {
                      const isSel = config.activePlaceholderId === p.id;
                      return (
                        <button
                          key={p.id}
                          type="button"
                          onClick={() => onUpdateConfig({ activePlaceholderId: p.id })}
                          className={`p-1.5 rounded-lg border text-left flex items-center gap-1.5 transition-all cursor-pointer ${
                            isSel
                              ? 'bg-amber-500/20 border-amber-500/50 text-amber-200 shadow-sm'
                              : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                          }`}
                        >
                          <span className="text-sm">{p.icon}</span>
                          <span className="text-[10px] font-medium truncate">{p.name}</span>
                        </button>
                      );
                    })}
                  </div>
                </div>
              ) : (
                <div className="p-2.5 rounded-xl bg-emerald-500/10 border border-emerald-500/20 flex items-center justify-between">
                  <div className="flex items-center gap-2 overflow-hidden">
                    <FileCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <div className="truncate">
                      <span className="text-[11px] font-bold text-emerald-300 block truncate">
                        {config.artFileName || 'Arquivo Personalizado'}
                      </span>
                      <span className="text-[9px] text-neutral-400">Arte vetorial ativa</span>
                    </div>
                  </div>
                  <button
                    type="button"
                    onClick={restorePlaceholder}
                    title="Restaurar modelo pronto"
                    className="p-1 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-300 hover:text-white transition-colors cursor-pointer"
                  >
                    <RotateCcw className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}

              {/* Altura do Relevo Geral da Arte */}
              <MeasurementSlider
                id="art-relief-height"
                label="Altura do Relevo Geral da Arte"
                valueMm={config.artReliefHeight}
                minMm={0.4}
                maxMm={4.0}
                stepMm={0.1}
                stepIn={0.01}
                unit={config.unit}
                accentColor="accent-amber-500"
                textColor="text-amber-400"
                onChangeMm={val => onUpdateConfig({ artReliefHeight: val })}
              />

              {/* Enquadramento / Escala da Arte */}
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
                  <span className="font-medium text-neutral-400">Enquadramento / Escala da Arte</span>
                  <span className="font-mono text-amber-400 font-bold">{config.artScalePercent}%</span>
                </div>
                <input
                  type="range"
                  min={50}
                  max={150}
                  step={2}
                  value={config.artScalePercent}
                  onChange={e => onUpdateConfig({ artScalePercent: Number(e.target.value) })}
                  className="w-full accent-amber-500 h-1.5 bg-neutral-800 rounded-lg cursor-pointer"
                />
              </div>
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 2. TEXTO EM ARCO & RELEVO CIRCULAR (NOVO) */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3 space-y-2.5">
          <div className="flex items-center justify-between">
            <button
              type="button"
              onClick={() => toggleSection('text')}
              className="flex-1 flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs cursor-pointer text-left mr-2"
            >
              <span className="flex items-center gap-1.5">
                <Type className="w-3.5 h-3.5 text-amber-400" />
                Texto em Arco & Relevo Circular
              </span>
              {openSections.text ? <ChevronUp className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />}
            </button>
            <label className="flex items-center gap-1.5 cursor-pointer select-none">
              <input
                type="checkbox"
                checked={config.textEnabled}
                onChange={e => onUpdateConfig({ textEnabled: e.target.checked })}
                className="w-3.5 h-3.5 rounded border-neutral-700 bg-neutral-900 text-amber-500 focus:ring-amber-500/20 accent-amber-500 cursor-pointer"
              />
              <span className="text-[10px] font-semibold text-neutral-300">Ativo</span>
            </label>
          </div>

          {openSections.text && config.textEnabled && (
            <div className="space-y-3 pt-1 border-t border-neutral-800/60">
              {/* Texto Superior (Arco Topo) */}
              <div className="space-y-1.5 p-2 rounded-lg bg-neutral-900/60 border border-neutral-800/80">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-semibold text-neutral-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"></span>
                    Arco Superior (Topo)
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono">Curvatura circular</span>
                </div>
                <input
                  type="text"
                  placeholder="Ex: CAMPEONATO NACIONAL"
                  value={config.topText}
                  onChange={e => onUpdateConfig({ topText: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-700 text-neutral-100 placeholder-neutral-500 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />

                {config.topText.trim() && (
                  <div className="space-y-2 pt-1.5">
                    {/* Raio do Arco Superior */}
                    <MeasurementSlider
                      id="top-text-radius"
                      label="Raio do Arco Superior"
                      valueMm={config.topTextRadius}
                      minMm={15}
                      maxMm={Math.max(20, config.diameter / 2 - 2)}
                      stepMm={0.5}
                      stepIn={0.02}
                      unit={config.unit}
                      accentColor="accent-amber-500"
                      textColor="text-amber-400"
                      onChangeMm={val => onUpdateConfig({ topTextRadius: val })}
                    />

                    {/* Tamanho da Fonte Superior */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-neutral-400">Tamanho da Fonte</span>
                        <span className="font-mono text-amber-400 font-bold">{config.topTextSize.toFixed(1)} mm</span>
                      </div>
                      <input
                        type="range"
                        min={3.0}
                        max={14.0}
                        step={0.2}
                        value={config.topTextSize}
                        onChange={e => onUpdateConfig({ topTextSize: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Espaçamento entre Letras */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-neutral-400">Espaçamento entre Letras</span>
                        <span className="font-mono text-amber-400 font-bold">{config.topTextSpacing.toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={1.6}
                        step={0.02}
                        value={config.topTextSpacing}
                        onChange={e => onUpdateConfig({ topTextSpacing: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Rotação / Deslocamento de Ângulo */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-neutral-400">Deslocamento de Rotação</span>
                        <span className="font-mono text-amber-400 font-bold">{config.topTextAngleOffset}°</span>
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={1}
                        value={config.topTextAngleOffset}
                        onChange={e => onUpdateConfig({ topTextAngleOffset: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Texto Inferior (Arco Base) */}
              <div className="space-y-1.5 p-2 rounded-lg bg-neutral-900/60 border border-neutral-800/80">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-semibold text-neutral-200 flex items-center gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-amber-400 inline-block"></span>
                    Arco Inferior (Base)
                  </span>
                  <span className="text-[10px] text-neutral-500 font-mono">Curvatura circular</span>
                </div>
                <input
                  type="text"
                  placeholder="Ex: SÃO PAULO • 2026"
                  value={config.bottomText}
                  onChange={e => onUpdateConfig({ bottomText: e.target.value })}
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-700 text-neutral-100 placeholder-neutral-500 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                />

                {config.bottomText.trim() && (
                  <div className="space-y-2 pt-1.5">
                    {/* Raio do Arco Inferior */}
                    <MeasurementSlider
                      id="bottom-text-radius"
                      label="Raio do Arco Inferior"
                      valueMm={config.bottomTextRadius}
                      minMm={15}
                      maxMm={Math.max(20, config.diameter / 2 - 2)}
                      stepMm={0.5}
                      stepIn={0.02}
                      unit={config.unit}
                      accentColor="accent-amber-500"
                      textColor="text-amber-400"
                      onChangeMm={val => onUpdateConfig({ bottomTextRadius: val })}
                    />

                    {/* Tamanho da Fonte Inferior */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-neutral-400">Tamanho da Fonte</span>
                        <span className="font-mono text-amber-400 font-bold">{config.bottomTextSize.toFixed(1)} mm</span>
                      </div>
                      <input
                        type="range"
                        min={3.0}
                        max={14.0}
                        step={0.2}
                        value={config.bottomTextSize}
                        onChange={e => onUpdateConfig({ bottomTextSize: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Espaçamento entre Letras */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-neutral-400">Espaçamento entre Letras</span>
                        <span className="font-mono text-amber-400 font-bold">{config.bottomTextSpacing.toFixed(2)}x</span>
                      </div>
                      <input
                        type="range"
                        min={0.8}
                        max={1.6}
                        step={0.02}
                        value={config.bottomTextSpacing}
                        onChange={e => onUpdateConfig({ bottomTextSpacing: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                      />
                    </div>

                    {/* Rotação / Deslocamento de Ângulo */}
                    <div className="space-y-1">
                      <div className="flex justify-between text-[10px]">
                        <span className="text-neutral-400">Deslocamento de Rotação</span>
                        <span className="font-mono text-amber-400 font-bold">{config.bottomTextAngleOffset}°</span>
                      </div>
                      <input
                        type="range"
                        min={-45}
                        max={45}
                        step={1}
                        value={config.bottomTextAngleOffset}
                        onChange={e => onUpdateConfig({ bottomTextAngleOffset: Number(e.target.value) })}
                        className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                      />
                    </div>
                  </div>
                )}
              </div>

              {/* Texto Reto Central (Opcional) */}
              <div className="space-y-1.5 p-2 rounded-lg bg-neutral-900/60 border border-neutral-800/80">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-semibold text-neutral-200">Texto Reto Central</span>
                  <label className="flex items-center gap-1 cursor-pointer select-none">
                    <input
                      type="checkbox"
                      checked={config.centerTextEnabled}
                      onChange={e => onUpdateConfig({ centerTextEnabled: e.target.checked })}
                      className="w-3 h-3 rounded border-neutral-700 bg-neutral-900 text-amber-500 accent-amber-500 cursor-pointer"
                    />
                    <span className="text-[10px] text-neutral-400">Incluir</span>
                  </label>
                </div>
                {config.centerTextEnabled && (
                  <div className="space-y-2 pt-1">
                    <input
                      type="text"
                      placeholder="Ex: 1º LUGAR ou 2026"
                      value={config.centerText}
                      onChange={e => onUpdateConfig({ centerText: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-950 border border-neutral-700 text-neutral-100 placeholder-neutral-500 text-xs focus:outline-none focus:border-amber-500 focus:ring-1 focus:ring-amber-500"
                    />
                    {config.centerText.trim() && (
                      <div className="grid grid-cols-2 gap-2">
                        <div className="space-y-1">
                          <span className="text-[10px] text-neutral-400 block">Tamanho</span>
                          <input
                            type="range"
                            min={4.0}
                            max={16.0}
                            step={0.5}
                            value={config.centerTextSize}
                            onChange={e => onUpdateConfig({ centerTextSize: Number(e.target.value) })}
                            className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                          />
                        </div>
                        <div className="space-y-1">
                          <span className="text-[10px] text-neutral-400 block">Posição Vertical Y</span>
                          <input
                            type="range"
                            min={-25}
                            max={25}
                            step={1}
                            value={config.centerTextOffsetY}
                            onChange={e => onUpdateConfig({ centerTextOffsetY: Number(e.target.value) })}
                            className="w-full accent-amber-500 h-1 bg-neutral-800 rounded-lg cursor-pointer"
                          />
                        </div>
                      </div>
                    )}
                  </div>
                )}
              </div>

              {/* Tipografia & Estilo 3D */}
              <div className="space-y-2 pt-1">
                {/* Seleção de Fonte */}
                <div className="space-y-1">
                  <span className="text-[11px] font-medium text-neutral-400">Fonte Tipográfica</span>
                  <div className="grid grid-cols-2 gap-1.5">
                    {BUILTIN_FONTS.map(f => (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => onUpdateConfig({ textFontFamily: f.id })}
                        className={`py-1.5 px-2 text-[10px] font-medium rounded-lg border text-center transition-all cursor-pointer ${
                          config.textFontFamily === f.id
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-sm'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {f.id}
                      </button>
                    ))}
                  </div>
                </div>

                {/* Altura do Relevo do Texto */}
                <MeasurementSlider
                  id="text-relief-height"
                  label="Altura do Relevo do Texto"
                  valueMm={config.textReliefHeight}
                  minMm={0.4}
                  maxMm={3.0}
                  stepMm={0.1}
                  stepIn={0.01}
                  unit={config.unit}
                  accentColor="accent-amber-500"
                  textColor="text-amber-400"
                  onChangeMm={val => onUpdateConfig({ textReliefHeight: val })}
                />

                {/* Cor do Texto */}
                <div className="space-y-1.5 pt-1">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-medium text-neutral-400">Cor do Texto 3D</span>
                    <label className="flex items-center gap-1.5 cursor-pointer text-[10px] text-neutral-400">
                      <input
                        type="checkbox"
                        checked={config.syncTextColorWithRim}
                        onChange={e => onUpdateConfig({ syncTextColorWithRim: e.target.checked })}
                        className="w-3 h-3 rounded border-neutral-700 bg-neutral-900 text-amber-500 accent-amber-500 cursor-pointer"
                      />
                      Igual à Borda
                    </label>
                  </div>
                  {!config.syncTextColorWithRim && (
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-[10px] text-neutral-400 uppercase">{config.textColor}</span>
                      <input
                        type="color"
                        value={config.textColor}
                        onChange={e => onUpdateConfig({ textColor: e.target.value })}
                        className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer p-0"
                      />
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 3. DIMENSÕES & FORMATO DA MEDALHA */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('dimensions')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Circle className="w-3.5 h-3.5 text-amber-400" />
              Dimensões & Formato da Medalha
            </span>
            {openSections.dimensions ? <ChevronUp className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />}
          </button>

          {openSections.dimensions && (
            <div className="space-y-3 pt-1">
              {/* Diâmetro Externo */}
              <MeasurementSlider
                id="medal-diameter"
                label="Diâmetro Externo"
                valueMm={config.diameter}
                minMm={45}
                maxMm={120}
                stepMm={1}
                stepIn={0.05}
                unit={config.unit}
                accentColor="accent-amber-500"
                textColor="text-amber-400"
                onChangeMm={val => onUpdateConfig({ diameter: val })}
              />

              {/* Quick Diameter Presets */}
              <div className="grid grid-cols-6 gap-1">
                {[50, 60, 70, 80, 90, 100].map(d => (
                  <button
                    key={d}
                    type="button"
                    onClick={() => onUpdateConfig({ diameter: d })}
                    className={`py-1 text-[10px] font-mono rounded border transition-all cursor-pointer ${
                      Math.round(config.diameter) === d
                        ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-sm'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    {d}mm
                  </button>
                ))}
              </div>

              {/* Espessura da Base */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-neutral-400 block">
                  Espessura da Base
                </label>
                <div className="grid grid-cols-3 gap-1.5">
                  {[
                    { label: '2.5mm Leve', val: 2.5 },
                    { label: '3.5mm Padrão Oficial', val: 3.5 },
                    { label: '5.0mm Pesada', val: 5.0 },
                  ].map(item => (
                    <button
                      key={item.val}
                      type="button"
                      onClick={() => onUpdateConfig({ baseThickness: item.val })}
                      className={`p-1.5 text-[10px] font-medium rounded-lg border text-center transition-all cursor-pointer ${
                        config.baseThickness === item.val
                          ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-sm'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {item.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Formato do Corpo */}
              <div className="space-y-1.5">
                <label className="text-[11px] font-medium text-neutral-400 block">
                  Formato do Corpo
                </label>
                <div className="grid grid-cols-4 gap-1">
                  {[
                    { id: 'round', label: 'Redonda' },
                    { id: 'hexagon', label: 'Hexagonal' },
                    { id: 'octagon', label: 'Octogonal' },
                    { id: 'shield', label: 'Escudo' },
                  ].map(shape => (
                    <button
                      key={shape.id}
                      type="button"
                      onClick={() => onUpdateConfig({ bodyShape: shape.id as MedalBodyShape })}
                      className={`py-1.5 px-1 text-[10px] font-medium rounded-lg border text-center transition-all cursor-pointer ${
                        config.bodyShape === shape.id
                          ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-sm'
                          : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                      }`}
                    >
                      {shape.label}
                    </button>
                  ))}
                </div>
              </div>

              {/* Cor do Fundo da Medalha */}
              <div className="flex items-center justify-between pt-1">
                <span className="text-[11px] font-medium text-neutral-400">Cor do Fundo da Medalha</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-neutral-400 uppercase">{config.bgColor}</span>
                  <input
                    type="color"
                    value={config.bgColor}
                    onChange={e => onUpdateConfig({ bgColor: e.target.value })}
                    className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer p-0"
                  />
                </div>
              </div>
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 4. BORDA PERIMETRAL EM RELEVO (RIM) */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('rim')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Layers className="w-3.5 h-3.5 text-amber-400" />
              Borda Perimetral em Relevo (Rim)
            </span>
            {openSections.rim ? <ChevronUp className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />}
          </button>

          {openSections.rim && (
            <div className="space-y-3 pt-1">
              {/* Largura da Borda */}
              <MeasurementSlider
                id="rim-width"
                label="Largura da Borda"
                valueMm={config.rimWidth}
                minMm={0.8}
                maxMm={5.0}
                stepMm={0.1}
                stepIn={0.01}
                unit={config.unit}
                accentColor="accent-amber-500"
                textColor="text-amber-400"
                onChangeMm={val => onUpdateConfig({ rimWidth: val })}
              />

              {/* Altura do Relevo da Borda */}
              <MeasurementSlider
                id="rim-relief-height"
                label="Altura do Relevo da Borda"
                valueMm={config.rimReliefHeight}
                minMm={0.4}
                maxMm={3.0}
                stepMm={0.1}
                stepIn={0.01}
                unit={config.unit}
                accentColor="accent-amber-500"
                textColor="text-amber-400"
                onChangeMm={val => onUpdateConfig({ rimReliefHeight: val })}
              />

              {/* Cor da Borda */}
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-medium text-neutral-400">Cor da Borda</span>
                <div className="flex items-center gap-2">
                  <span className="font-mono text-[10px] text-neutral-400 uppercase">{config.rimColor}</span>
                  <input
                    type="color"
                    value={config.rimColor}
                    onChange={e => onUpdateConfig({ rimColor: e.target.value })}
                    className="w-7 h-7 rounded border border-neutral-700 bg-transparent cursor-pointer p-0"
                  />
                </div>
              </div>

              {/* Abrangência da Borda */}
              <div className="space-y-1.5 pt-1">
                <label className="text-[11px] font-medium text-neutral-400 block">
                  Abrangência da Borda
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ rimScope: 'disk_only' })}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                      config.rimScope === 'disk_only'
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <span className="font-bold text-[11px] block">Apenas no Disco</span>
                    <span className="text-[9px] text-neutral-400 block">Borda clássica ao redor do corpo</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ rimScope: 'general_with_loop' })}
                    className={`p-2 rounded-lg border text-left transition-all cursor-pointer ${
                      config.rimScope === 'general_with_loop'
                        ? 'bg-amber-500/20 border-amber-500/50 text-amber-200'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    <span className="font-bold text-[11px] block">Borda Geral (+ Alça)</span>
                    <span className="text-[9px] text-neutral-400 block">Contorno na alça estilo esportivo</span>
                  </button>
                </div>
              </div>

              {/* Estilo da Borda na Alça */}
              {config.rimScope === 'general_with_loop' && config.ribbonType === 'loop' && (
                <div className="space-y-1.5 p-2 rounded-lg bg-neutral-900/60 border border-neutral-800">
                  <label className="text-[10px] font-semibold text-amber-400 block">
                    Estilo da Borda na Alça:
                  </label>
                  <div className="grid grid-cols-3 gap-1">
                    {[
                      { id: 'double_channel', label: 'Canal Duplo' },
                      { id: 'solid', label: 'Maciça' },
                      { id: 'contour', label: 'Contorno' },
                    ].map(st => (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onUpdateConfig({ rimLoopStyle: st.id as MedalRimLoopStyle })}
                        className={`py-1 text-[10px] font-medium rounded border transition-all cursor-pointer ${
                          config.rimLoopStyle === st.id
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400'
                            : 'bg-neutral-800 border-neutral-700 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        {st.label}
                      </button>
                    ))}
                  </div>
                  <p className="text-[9px] text-neutral-400 pt-0.5 leading-tight">
                    {config.rimLoopStyle === 'contour' &&
                      'A moldura contorna a alça e o vão da fita na cor da borda, deixando o canal central na cor da base.'}
                    {config.rimLoopStyle === 'solid' &&
                      'A alça é renderizada como bloco maciço destacado na cor perimetral.'}
                    {config.rimLoopStyle === 'double_channel' &&
                      'Duplo filete em relevo na alça para acabamento automotivo esportivo.'}
                  </p>
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 5. PASSADOR DE FITA (ALÇA DA MEDALHA) */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('ribbon')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Shield className="w-3.5 h-3.5 text-amber-400" />
              Passador de Fita (Alça da Medalha)
            </span>
            {openSections.ribbon ? <ChevronUp className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />}
          </button>

          {openSections.ribbon && (
            <div className="space-y-3 pt-1">
              {/* Encaixe para fitas */}
              <div className="space-y-1.5">
                <div className="flex justify-between items-center text-[11px]">
                  <span className="font-medium text-neutral-400">Encaixe para fitas</span>
                  <span className="text-[10px] text-neutral-400 font-mono">
                    {config.ribbonType === 'loop' ? 'Passante' : 'Sem alça'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ ribbonType: 'loop' })}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-lg border text-center transition-all cursor-pointer ${
                      config.ribbonType === 'loop'
                        ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-sm'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Passante
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ ribbonType: 'none' })}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-lg border text-center transition-all cursor-pointer ${
                      config.ribbonType === 'none'
                        ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400 shadow-sm'
                        : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Sem Alça
                  </button>
                </div>
              </div>

              {config.ribbonType === 'loop' && (
                <>
                  {/* Largura da Fita (Vão Livre) */}
                  <MeasurementSlider
                    id="ribbon-width"
                    label="Largura da Fita (Vão Livre)"
                    valueMm={config.ribbonWidth}
                    minMm={15}
                    maxMm={40}
                    stepMm={1}
                    stepIn={0.05}
                    unit={config.unit}
                    accentColor="accent-amber-500"
                    textColor="text-amber-400"
                    onChangeMm={val => onUpdateConfig({ ribbonWidth: val })}
                  />

                  {/* Quick Ribbon Presets */}
                  <div className="grid grid-cols-4 gap-1">
                    {[20, 22, 25, 30].map(w => (
                      <button
                        key={w}
                        type="button"
                        onClick={() => onUpdateConfig({ ribbonWidth: w })}
                        className={`py-1 text-[10px] font-medium rounded border transition-all cursor-pointer ${
                          Math.round(config.ribbonWidth) === w
                            ? 'bg-amber-500 text-neutral-950 font-bold border-amber-400'
                            : 'bg-neutral-900 border-neutral-800 text-neutral-400 hover:text-neutral-200'
                        }`}
                      >
                        Fita {w}mm
                      </button>
                    ))}
                  </div>

                  {/* Abertura Interna (Altura da Fenda) */}
                  <MeasurementSlider
                    id="slot-height"
                    label="Abertura Interna (Altura da Fenda)"
                    valueMm={config.slotHeight}
                    minMm={2.0}
                    maxMm={6.0}
                    stepMm={0.1}
                    stepIn={0.01}
                    unit={config.unit}
                    accentColor="accent-amber-500"
                    textColor="text-amber-400"
                    helperText="Recomendado 3.5mm para passar fitas de cetim ou gorgurão com folga"
                    onChangeMm={val => onUpdateConfig({ slotHeight: val })}
                  />

                  {/* Espessura da Parede (Resistência) */}
                  <MeasurementSlider
                    id="wall-thickness"
                    label="Espessura da Parede (Resistência)"
                    valueMm={config.wallThickness}
                    minMm={1.8}
                    maxMm={5.0}
                    stepMm={0.1}
                    stepIn={0.01}
                    unit={config.unit}
                    accentColor="accent-amber-500"
                    textColor="text-amber-400"
                    onChangeMm={val => onUpdateConfig({ wallThickness: val })}
                  />

                  {/* Espessura da Alça (Z) */}
                  <MeasurementSlider
                    id="loop-thickness-z"
                    label="Espessura da Alça (Z)"
                    valueMm={config.loopThicknessZ}
                    minMm={2.0}
                    maxMm={6.0}
                    stepMm={0.1}
                    stepIn={0.01}
                    unit={config.unit}
                    accentColor="accent-amber-500"
                    textColor="text-amber-400"
                    onChangeMm={val => onUpdateConfig({ loopThicknessZ: val })}
                  />

                  {/* Cor do Passador de Fita */}
                  <div className="space-y-1 pt-1">
                    <div className="flex items-center justify-between">
                      <span className="text-[11px] font-medium text-neutral-400">Cor do Passador de Fita</span>
                      <div className="flex items-center gap-2">
                        <span className="font-mono text-[10px] text-neutral-400 uppercase">{config.loopColor}</span>
                        <input
                          type="color"
                          disabled={config.syncLoopColorWithRim}
                          value={config.loopColor}
                          onChange={e => onUpdateConfig({ loopColor: e.target.value })}
                          className={`w-7 h-7 rounded border border-neutral-700 bg-transparent p-0 ${
                            config.syncLoopColorWithRim ? 'opacity-40 cursor-not-allowed' : 'cursor-pointer'
                          }`}
                        />
                      </div>
                    </div>

                    <label className="flex items-center gap-2 cursor-pointer pt-0.5">
                      <input
                        type="checkbox"
                        checked={config.syncLoopColorWithRim}
                        onChange={e =>
                          onUpdateConfig({
                            syncLoopColorWithRim: e.target.checked,
                            loopColor: e.target.checked ? config.rimColor : config.loopColor,
                          })
                        }
                        className="rounded border-neutral-700 text-amber-500 focus:ring-amber-500"
                      />
                      <span className="text-[10px] text-neutral-400">Sincronizado com a Borda Geral</span>
                    </label>
                  </div>
                </>
              )}
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 6. PALETAS RÁPIDAS DE CORES */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3 space-y-2.5">
          <button
            type="button"
            onClick={() => toggleSection('palettes')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs cursor-pointer"
          >
            <span className="flex items-center gap-1.5">
              <Palette className="w-3.5 h-3.5 text-amber-400" />
              Paletas Rápidas de Cores
            </span>
            {openSections.palettes ? <ChevronUp className="w-3.5 h-3.5 text-neutral-400" /> : <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />}
          </button>

          {openSections.palettes && (
            <div className="grid grid-cols-2 gap-1.5 pt-1">
              {MEDAL_PALETTES.map(pal => (
                <button
                  key={pal.id}
                  type="button"
                  onClick={() =>
                    onUpdateConfig({
                      bgColor: pal.bgColor,
                      rimColor: pal.rimColor,
                      loopColor: pal.loopColor,
                      artColor: pal.artColor,
                    })
                  }
                  className="p-2 rounded-lg border border-neutral-800 bg-neutral-900/80 hover:bg-neutral-850 hover:border-neutral-700 text-left transition-all flex items-center gap-2 cursor-pointer"
                >
                  <span className="text-base">{pal.icon}</span>
                  <div className="overflow-hidden">
                    <span className="text-[10px] font-bold text-neutral-200 block truncate">{pal.name}</span>
                    <div className="flex items-center gap-1 pt-0.5">
                      <span className="w-2.5 h-2.5 rounded-full border border-neutral-700" style={{ backgroundColor: pal.bgColor }} />
                      <span className="w-2.5 h-2.5 rounded-full border border-neutral-700" style={{ backgroundColor: pal.rimColor }} />
                    </div>
                  </div>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Dicas de Impressão 3D (PLA/PETG, Infill, Suportes) */}
        <PrintTipsCard
          activeMode="medal"
          onOpenFullTips={() => setShowPrintTips(true)}
        />
      </div>

      {/* Full Print Tips Modal */}
      <PrintTipsModal
        isOpen={showPrintTips}
        onClose={() => setShowPrintTips(false)}
        activeMode="medal"
      />

      {/* Sidebar Footer: Dimensions & 3MF / STL Downloads */}
      <div className="p-3 border-t border-neutral-800 bg-neutral-950/80 space-y-2.5 shrink-0">
        {/* Dimensions badge */}
        {modelData && (
          <div className="p-2 rounded-lg bg-neutral-900 border border-neutral-800/80 flex items-center justify-between text-[11px]">
            <span className="text-neutral-400 font-medium">Dimensões 3D:</span>
            <span className="font-mono text-amber-400 font-bold">
              X {formatMeasurement(modelData.dimensions.x, config.unit)} Y{' '}
              {formatMeasurement(modelData.dimensions.y, config.unit)} Z{' '}
              {formatMeasurement(modelData.dimensions.z, config.unit)}
            </span>
          </div>
        )}

        {/* Action Buttons */}
        <div className="grid grid-cols-2 gap-2">
          <button
            type="button"
            disabled={isExporting || !modelData}
            onClick={onExport3mf}
            className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 disabled:opacity-50 text-neutral-950 font-black text-xs transition-all shadow-md shadow-amber-500/20 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5" />
            <span>Baixar 3MF</span>
          </button>
          <button
            type="button"
            disabled={isExporting || !modelData}
            onClick={onExportStl}
            className="py-2.5 px-3 rounded-xl bg-neutral-800 hover:bg-neutral-700 disabled:opacity-50 text-neutral-200 font-bold text-xs transition-all border border-neutral-700 flex items-center justify-center gap-1.5 cursor-pointer"
          >
            <Download className="w-3.5 h-3.5 text-neutral-400" />
            <span>Baixar STL</span>
          </button>
        </div>
      </div>
    </aside>
  );
};
