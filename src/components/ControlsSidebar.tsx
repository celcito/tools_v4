import React, { useRef, useState } from 'react';
import {
  InterlockModelConfig,
  ModelDimensions,
  ColorPreset,
} from '../types';
import { BUILTIN_FONTS, parseUploadedFontFile } from '../utils/fontLoader';
import { formatMeasurement } from '../utils/units';
import { MeasurementSlider } from './MeasurementSlider';
import { PrintTipsCard, PrintTipsModal } from './PrintTipsModal';
import {
  Sparkles,
  Type,
  Maximize2,
  Sliders,
  Palette,
  Upload,
  ChevronDown,
  ChevronUp,
  Download,
  FileDown,
  Layers,
  Check,
  Info,
  Archive,
  SplitSquareVertical,
  Ruler,
} from 'lucide-react';

interface ControlsSidebarProps {
  config: InterlockModelConfig;
  dimensions: ModelDimensions | null;
  onUpdateConfig: (partial: Partial<InterlockModelConfig>) => void;
  onDownload3mf: () => void;
  onDownloadStl: (part: 'initial' | 'name' | 'assembled') => void;
  onDownloadBatchZip: () => void;
  isExporting: boolean;
}

const COLOR_PRESETS: ColorPreset[] = [
  { name: 'Azul & Branco', initialColor: '#38BDF8', nameColor: '#FFFFFF' },
  { name: 'Verde & Branco', initialColor: '#22C55E', nameColor: '#FFFFFF' },
  { name: 'Preto & Ouro', initialColor: '#18181B', nameColor: '#EAB308' },
  { name: 'Laranja & Grafite', initialColor: '#F97316', nameColor: '#27272A' },
  { name: 'Rosa & Branco', initialColor: '#EC4899', nameColor: '#FFFFFF' },
  { name: 'Vermelho & Preto', initialColor: '#EF4444', nameColor: '#18181B' },
];

export const ControlsSidebar: React.FC<ControlsSidebarProps> = ({
  config,
  dimensions,
  onUpdateConfig,
  onDownload3mf,
  onDownloadStl,
  onDownloadBatchZip,
  isExporting,
}) => {
  const fileInputInitialRef = useRef<HTMLInputElement>(null);
  const fileInputNameRef = useRef<HTMLInputElement>(null);

  // Collapsible section state (all expanded by default for full visibility)
  const [openSections, setOpenSections] = useState<Record<string, boolean>>({
    viewMode: true,
    batch: true,
    initialLetter: true,
    nameEncaixe: true,
    positioning: true,
    colors: true,
  });

  const [stlMenuOpen, setStlMenuOpen] = useState(false);
  const [showPrintTips, setShowPrintTips] = useState(false);

  const toggleSection = (key: string) => {
    setOpenSections(prev => ({ ...prev, [key]: !prev[key] }));
  };

  // Custom font upload handler
  const handleUploadFont = async (
    e: React.ChangeEvent<HTMLInputElement>,
    target: 'initial' | 'name'
  ) => {
    const file = e.target.files?.[0];
    if (!file) return;
    try {
      const { name, buffer } = await parseUploadedFontFile(file);
      if (target === 'initial') {
        onUpdateConfig({
          initialFontFamily: name,
          initialFontCustomBuffer: buffer,
          initialFontCustomName: name,
        });
      } else {
        onUpdateConfig({
          nameFontFamily: name,
          nameFontCustomBuffer: buffer,
          nameFontCustomName: name,
        });
      }
    } catch (err) {
      alert('Erro ao carregar fonte TTF/OTF: ' + (err as Error).message);
    }
  };

  // Parse batch names
  const batchList = config.batchRawInput
    .split('\n')
    .map(line => line.trim())
    .filter(Boolean);

  const selectBatchName = (index: number) => {
    const item = batchList[index];
    if (!item) return;
    const parts = item.split('|').map(s => s.trim());
    const line1 = parts[0] || 'Victor';
    const line2 = parts[1] || '';
    const initial = line1.charAt(0).toUpperCase() || 'V';

    onUpdateConfig({
      activeBatchIndex: index,
      nameLine1: line1,
      nameLine2: line2,
      isCompoundName: line2.length > 0,
      initialLetter: initial,
    });
  };

  return (
    <div className="w-full md:w-[410px] h-full flex flex-col bg-neutral-900 border-r border-neutral-800 shrink-0 select-none overflow-y-auto overflow-x-hidden">
      {/* Sidebar Header */}
      <div className="p-4 border-b border-neutral-800/80 bg-neutral-950/60 sticky top-0 z-10 backdrop-blur-md">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2">
            <div className="w-7 h-7 rounded-lg bg-sky-500/20 border border-sky-500/30 flex items-center justify-center text-sky-400">
              <Sparkles className="w-4 h-4" />
            </div>
            <div>
              <h1 className="text-sm font-bold text-neutral-100 tracking-tight">
                Encaixe 3D Maker
              </h1>
              <p className="text-[11px] text-neutral-400">Letra com Nome Intertravado</p>
            </div>
          </div>
          <div className="flex items-center gap-1.5 px-2 py-0.5 rounded-full bg-emerald-500/10 border border-emerald-500/20 text-[10px] font-mono font-medium text-emerald-400">
            Pronto p/ FDM
          </div>
        </div>
      </div>

      {/* Seletor de Unidade de Medida (mm ou polegadas) */}
      <div className="px-4 py-2.5 bg-neutral-950/70 border-b border-neutral-800/80 flex items-center justify-between">
        <div className="flex items-center gap-1.5 text-neutral-300">
          <Ruler className="w-3.5 h-3.5 text-sky-400" />
          <span className="text-xs font-semibold">Unidade de Medida:</span>
        </div>
        <div className="flex items-center p-0.5 bg-neutral-900 rounded-lg border border-neutral-800">
          <button
            id="unit-selector-mm"
            type="button"
            onClick={() => onUpdateConfig({ unit: 'mm' })}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              config.unit === 'mm'
                ? 'bg-sky-500 text-neutral-950 shadow-sm font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            mm
          </button>
          <button
            id="unit-selector-in"
            type="button"
            onClick={() => onUpdateConfig({ unit: 'in' })}
            className={`px-2.5 py-1 rounded-md text-xs font-semibold transition-all ${
              config.unit === 'in'
                ? 'bg-amber-400 text-neutral-950 shadow-sm font-bold'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            pol / in
          </button>
        </div>
      </div>

      {/* Sections Container */}
      <div className="p-4 space-y-4 text-xs">
        {/* ========================================= */}
        {/* 1. MODO DE VISUALIZAÇÃO */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3.5 space-y-3">
          <button
            onClick={() => toggleSection('viewMode')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs"
          >
            <span className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-sky-400" />
              Modo de Visualização
            </span>
            {openSections.viewMode ? (
              <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            )}
          </button>

          {openSections.viewMode && (
            <div className="space-y-3 pt-1">
              {/* 3 Main View Buttons */}
              <div className="grid grid-cols-3 gap-1.5 p-1 bg-neutral-900 rounded-lg border border-neutral-800">
                <button
                  onClick={() => onUpdateConfig({ viewMode: 'assembled' })}
                  className={`py-2 px-1 rounded-md text-xs font-semibold transition-all ${
                    config.viewMode === 'assembled'
                      ? 'bg-sky-500 text-neutral-950 shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Encaixado
                </button>
                <button
                  onClick={() => onUpdateConfig({ viewMode: 'exploded' })}
                  className={`py-2 px-1 rounded-md text-xs font-semibold transition-all ${
                    config.viewMode === 'exploded'
                      ? 'bg-sky-500 text-neutral-950 shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  Montado
                </button>
                <button
                  onClick={() => onUpdateConfig({ viewMode: 'plates' })}
                  className={`py-2 px-1 rounded-md text-xs font-semibold transition-all ${
                    config.viewMode === 'plates'
                      ? 'bg-amber-400 text-neutral-950 shadow-sm'
                      : 'text-neutral-400 hover:text-neutral-200'
                  }`}
                >
                  2 Plates
                </button>
              </div>

              {/* ✨ Impressão Invertida (Face no PEI) */}
              <div className="p-3 rounded-lg bg-amber-500/5 border border-amber-500/20 space-y-2">
                <div className="flex items-center justify-between">
                  <label
                    htmlFor="toggle-invert-pei"
                    className="flex items-center gap-1.5 text-amber-300 font-semibold cursor-pointer"
                  >
                    <Sparkles className="w-3.5 h-3.5 text-amber-400" />
                    ✨ Impressão Invertida (Face no PEI)
                  </label>
                  <input
                    id="toggle-invert-pei"
                    type="checkbox"
                    checked={config.invertPeiPlate2}
                    onChange={e => onUpdateConfig({ invertPeiPlate2: e.target.checked })}
                    className="w-4 h-4 rounded accent-amber-500 bg-neutral-800 border-neutral-700 cursor-pointer"
                  />
                </div>
                <p className="text-[11px] text-neutral-300 leading-relaxed">
                  O nome do encaixe é posicionado virado com a face para baixo (Plate 2) para
                  garantir que a superfície frontal da letra seja impressa em contato com a mesa PEI
                  lisa/texturizada, resultando em acabamento impecável.
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 2. NOMES DO LOTE */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3.5 space-y-3">
          <button
            onClick={() => toggleSection('batch')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs"
          >
            <span className="flex items-center gap-2">
              <SplitSquareVertical className="w-4 h-4 text-emerald-400" />
              Nomes do Lote
            </span>
            {openSections.batch ? (
              <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            )}
          </button>

          {openSections.batch && (
            <div className="space-y-2.5 pt-1">
              <div>
                <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                  Nomes para gerar (Separe os nomes com |)
                </label>
                <textarea
                  id="batch-names-input"
                  rows={2}
                  value={config.batchRawInput}
                  onChange={e => onUpdateConfig({ batchRawInput: e.target.value })}
                  placeholder="Victor|Hugo&#10;Arthur|Miguel&#10;Lucas|Gabriel"
                  className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-100 font-mono text-xs focus:border-sky-500 focus:outline-hidden"
                />
              </div>

              {/* Quick Batch Pill Selector */}
              {batchList.length > 0 && (
                <div className="flex flex-wrap gap-1.5 pt-1">
                  {batchList.map((item, idx) => (
                    <button
                      key={idx}
                      onClick={() => selectBatchName(idx)}
                      className={`px-2 py-1 rounded-md text-[11px] font-mono transition-colors ${
                        config.activeBatchIndex === idx
                          ? 'bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 font-semibold'
                          : 'bg-neutral-800 text-neutral-300 hover:bg-neutral-700'
                      }`}
                    >
                      {item.replace('|', ' ')}
                    </button>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 3. LETRA INICIAL */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3.5 space-y-3">
          <button
            onClick={() => toggleSection('initialLetter')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs"
          >
            <span className="flex items-center gap-2">
              <Type className="w-4 h-4 text-sky-400" />
              Letra Inicial
            </span>
            {openSections.initialLetter ? (
              <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            )}
          </button>

          {openSections.initialLetter && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-2.5">
                {/* Letra */}
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                    Letra
                  </label>
                  <input
                    id="initial-letter-input"
                    type="text"
                    maxLength={2}
                    value={config.initialLetter}
                    onChange={e => onUpdateConfig({ initialLetter: e.target.value.toUpperCase() })}
                    className="w-full text-center font-bold text-lg px-2 py-1 rounded-lg bg-neutral-900 border border-neutral-800 text-sky-400 focus:border-sky-500 focus:outline-hidden"
                  />
                </div>

                {/* Fonte da Letra */}
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                    Fonte da Letra
                  </label>
                  <select
                    id="initial-font-select"
                    value={config.initialFontFamily}
                    onChange={e => onUpdateConfig({ initialFontFamily: e.target.value })}
                    className="w-full px-2 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs focus:border-sky-500 focus:outline-hidden cursor-pointer"
                  >
                    {BUILTIN_FONTS.map(f => (
                      <option key={f.id} value={f.id}>
                        {f.name}
                      </option>
                    ))}
                    {config.initialFontCustomName && (
                      <option value={config.initialFontCustomName}>
                        {config.initialFontCustomName} (Upload)
                      </option>
                    )}
                  </select>
                </div>
              </div>

              {/* Upload Fonte */}
              <div className="flex items-center justify-between p-2 rounded-lg bg-neutral-900 border border-neutral-800">
                <div className="space-y-0.5">
                  <span className="font-semibold text-neutral-200 text-[11px] block">
                    Upload Fonte
                  </span>
                  <span className="text-[10px] text-neutral-400">Use uma fonte personalizada</span>
                </div>
                <input
                  type="file"
                  accept=".ttf,.otf"
                  ref={fileInputInitialRef}
                  onChange={e => handleUploadFont(e, 'initial')}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => fileInputInitialRef.current?.click()}
                  className="px-2.5 py-1 rounded bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-[11px] font-medium flex items-center gap-1 transition-colors"
                >
                  <Upload className="w-3 h-3 text-sky-400" />
                  Arquivo TTF
                </button>
              </div>

              {/* Negrito (Bold) */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                <div className="space-y-0.5 pr-2">
                  <span className="font-semibold text-neutral-200 text-xs block">
                    Negrito (Bold)
                  </span>
                  <span className="text-[10px] text-neutral-400">
                    Reforça a espessura dos traços da inicial
                  </span>
                </div>
                <input
                  type="checkbox"
                  checked={config.initialBold}
                  onChange={e => onUpdateConfig({ initialBold: e.target.checked })}
                  className="w-4 h-4 rounded accent-sky-500 bg-neutral-800 border-neutral-700 cursor-pointer"
                />
              </div>

              {/* Tamanho da Letra */}
              <MeasurementSlider
                id="initial-size-slider"
                label="Tamanho da Letra"
                valueMm={config.initialSize}
                minMm={60}
                maxMm={320}
                stepMm={1}
                stepIn={0.05}
                unit={config.unit}
                accentColor="accent-sky-500"
                textColor="text-sky-400"
                onChangeMm={newMm => onUpdateConfig({ initialSize: newMm })}
              />

              {/* Altura / Espessura da Letra */}
              <MeasurementSlider
                id="initial-thickness-slider"
                label="Altura / Espessura da Letra"
                valueMm={config.initialThickness}
                minMm={5}
                maxMm={40}
                stepMm={0.5}
                stepIn={0.02}
                unit={config.unit}
                accentColor="accent-sky-500"
                textColor="text-sky-400"
                onChangeMm={newMm => onUpdateConfig({ initialThickness: newMm })}
              />
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 4. NOME DO ENCAIXE */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3.5 space-y-3">
          <button
            onClick={() => toggleSection('nameEncaixe')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs"
          >
            <span className="flex items-center gap-2">
              <Type className="w-4 h-4 text-emerald-400" />
              Nome do Encaixe
            </span>
            {openSections.nameEncaixe ? (
              <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            )}
          </button>

          {openSections.nameEncaixe && (
            <div className="space-y-3 pt-1">
              {/* Nome Composto Toggle */}
              <div className="flex items-center justify-between p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                <div className="space-y-0.5">
                  <span className="font-semibold text-neutral-200 text-xs block">
                    Nome Composto
                  </span>
                  <span className="text-[10px] text-neutral-400">
                    Duas linhas que encaixam na inicial
                  </span>
                </div>
                <input
                  id="compound-name-toggle"
                  type="checkbox"
                  checked={config.isCompoundName}
                  onChange={e => onUpdateConfig({ isCompoundName: e.target.checked })}
                  className="w-4 h-4 rounded accent-emerald-500 bg-neutral-800 border-neutral-700 cursor-pointer"
                />
              </div>

              {/* Linha 1 & Linha 2 Inputs */}
              <div className="grid grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                    Linha 1
                  </label>
                  <input
                    id="name-line-1-input"
                    type="text"
                    value={config.nameLine1}
                    onChange={e => onUpdateConfig({ nameLine1: e.target.value })}
                    className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-100 font-semibold focus:border-emerald-500 focus:outline-hidden"
                  />
                </div>

                {config.isCompoundName && (
                  <div>
                    <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                      Linha 2
                    </label>
                    <input
                      id="name-line-2-input"
                      type="text"
                      value={config.nameLine2}
                      onChange={e => onUpdateConfig({ nameLine2: e.target.value })}
                      className="w-full px-2.5 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-100 font-semibold focus:border-emerald-500 focus:outline-hidden"
                    />
                  </div>
                )}
              </div>

              {/* Fonte do Nome */}
              <div>
                <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                  Fonte do Nome
                </label>
                <select
                  id="name-font-select"
                  value={config.nameFontFamily}
                  onChange={e => onUpdateConfig({ nameFontFamily: e.target.value })}
                  className="w-full px-2 py-1.5 rounded-lg bg-neutral-900 border border-neutral-800 text-neutral-200 text-xs focus:border-emerald-500 focus:outline-hidden cursor-pointer"
                >
                  {BUILTIN_FONTS.map(f => (
                    <option key={f.id} value={f.id}>
                      {f.name}
                    </option>
                  ))}
                  {config.nameFontCustomName && (
                    <option value={config.nameFontCustomName}>
                      {config.nameFontCustomName} (Upload)
                    </option>
                  )}
                </select>
              </div>

              {/* Tamanho do Nome */}
              <MeasurementSlider
                id="name-size-slider"
                label="Tamanho do Nome"
                valueMm={config.nameSize}
                minMm={15}
                maxMm={90}
                stepMm={1}
                stepIn={0.05}
                unit={config.unit}
                accentColor="accent-emerald-500"
                textColor="text-emerald-400"
                onChangeMm={newMm => onUpdateConfig({ nameSize: newMm })}
              />

              {/* Espaçamento entre Linhas (if compound) */}
              {config.isCompoundName && (
                <>
                  <div className="space-y-1">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="font-medium text-neutral-400">Espaçamento entre Linhas</span>
                      <span className="font-mono text-emerald-400 font-semibold">
                        {config.lineSpacing}x
                      </span>
                    </div>
                    <input
                      id="line-spacing-slider"
                      type="range"
                      min={0.6}
                      max={1.4}
                      step={0.05}
                      value={config.lineSpacing}
                      onChange={e => onUpdateConfig({ lineSpacing: Number(e.target.value) })}
                      className="w-full accent-emerald-500 h-1.5 bg-neutral-800 rounded-lg cursor-pointer"
                    />
                  </div>

                  {/* Deslocamento X Linha 2 */}
                  <MeasurementSlider
                    id="line2-offset-x-slider"
                    label="Deslocamento X Linha 2"
                    valueMm={config.line2OffsetX}
                    minMm={-40}
                    maxMm={60}
                    stepMm={1}
                    stepIn={0.05}
                    unit={config.unit}
                    accentColor="accent-emerald-500"
                    textColor="text-emerald-400"
                    onChangeMm={newMm => onUpdateConfig({ line2OffsetX: newMm })}
                  />
                </>
              )}

              {/* Espessura / Relevo 3D */}
              <MeasurementSlider
                id="name-thickness-slider"
                label="Espessura / Relevo 3D"
                valueMm={config.nameThickness}
                minMm={3}
                maxMm={22}
                stepMm={0.5}
                stepIn={0.02}
                unit={config.unit}
                accentColor="accent-emerald-500"
                textColor="text-emerald-400"
                onChangeMm={newMm => onUpdateConfig({ nameThickness: newMm })}
              />

              {/* Formato / Silhueta do Texto */}
              <div className="pt-1.5 border-t border-neutral-800/80 space-y-1.5">
                <div className="flex items-center justify-between text-[11px]">
                  <span className="font-medium text-neutral-400">Silhueta do Nome</span>
                  <span className="font-mono text-[10px] text-emerald-400 font-semibold">
                    {config.nameSilhouetteStyle === 'connected' ? 'Haste Oculta' : 'Só Silhueta'}
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1.5 p-1 bg-neutral-900/80 rounded-lg border border-neutral-800">
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ nameSilhouetteStyle: 'pure' })}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                      config.nameSilhouetteStyle !== 'connected'
                        ? 'bg-emerald-500 text-neutral-950 font-bold shadow-sm'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Só Silhueta
                  </button>
                  <button
                    type="button"
                    onClick={() => onUpdateConfig({ nameSilhouetteStyle: 'connected' })}
                    className={`py-1.5 px-2 text-[11px] font-medium rounded-md transition-all cursor-pointer ${
                      config.nameSilhouetteStyle === 'connected'
                        ? 'bg-emerald-500 text-neutral-950 font-bold shadow-sm'
                        : 'text-neutral-400 hover:text-neutral-200'
                    }`}
                  >
                    Silhueta Unida
                  </button>
                </div>
                <p className="text-[10px] text-neutral-400 leading-tight">
                  {config.nameSilhouetteStyle === 'connected'
                    ? 'Letras com haste de ligação embutida na base para manuseio em peça única.'
                    : 'Apenas a silhueta 3D das letras, sem caixa quadrada de fundo.'}
                </p>
              </div>
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 5. POSICIONAMENTO & ENCAIXE */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3.5 space-y-3">
          <button
            onClick={() => toggleSection('positioning')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs"
          >
            <span className="flex items-center gap-2">
              <Sliders className="w-4 h-4 text-purple-400" />
              Posicionamento & Encaixe
            </span>
            {openSections.positioning ? (
              <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            )}
          </button>

          {openSections.positioning && (
            <div className="space-y-3 pt-1">
              {/* Posição Vertical (Y / Altura) */}
              <MeasurementSlider
                id="pos-y-slider"
                label="Posição Vertical (Y / Altura)"
                valueMm={config.posY}
                minMm={-60}
                maxMm={60}
                stepMm={1}
                stepIn={0.05}
                unit={config.unit}
                accentColor="accent-purple-500"
                textColor="text-purple-400"
                onChangeMm={newMm => onUpdateConfig({ posY: newMm })}
              />

              {/* Posição Horizontal (X) */}
              <MeasurementSlider
                id="pos-x-slider"
                label="Posição Horizontal (X)"
                valueMm={config.posX}
                minMm={-80}
                maxMm={80}
                stepMm={1}
                stepIn={0.05}
                unit={config.unit}
                accentColor="accent-purple-500"
                textColor="text-purple-400"
                onChangeMm={newMm => onUpdateConfig({ posX: newMm })}
              />

              {/* Profundidade do Encaixe */}
              <MeasurementSlider
                id="encaixe-depth-slider"
                label="Profundidade do Encaixe"
                valueMm={config.encaixeDepth}
                minMm={2}
                maxMm={12}
                stepMm={0.5}
                stepIn={0.02}
                unit={config.unit}
                accentColor="accent-purple-500"
                textColor="text-purple-400"
                onChangeMm={newMm => onUpdateConfig({ encaixeDepth: newMm })}
              />

              {/* Folga / Tolerância */}
              <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800">
                <MeasurementSlider
                  id="tolerance-slider"
                  label="Folga / Tolerância"
                  valueMm={config.tolerance}
                  minMm={0.05}
                  maxMm={0.4}
                  stepMm={0.01}
                  stepIn={0.001}
                  precisionIn={3}
                  precisionMm={2}
                  unit={config.unit}
                  accentColor="accent-amber-500"
                  textColor="text-amber-400"
                  helperText="Tolerância de encaixe entre peças 3D (0.15 mm / ~0.006 in recomendado para impressoras calibradas)."
                  onChangeMm={newMm => onUpdateConfig({ tolerance: newMm })}
                />
              </div>
            </div>
          )}
        </div>

        {/* ========================================= */}
        {/* 6. CORES DO MODELO */}
        {/* ========================================= */}
        <div className="rounded-xl border border-neutral-800 bg-neutral-950/40 p-3.5 space-y-3">
          <button
            onClick={() => toggleSection('colors')}
            className="w-full flex items-center justify-between text-neutral-200 font-bold tracking-tight text-xs"
          >
            <span className="flex items-center gap-2">
              <Palette className="w-4 h-4 text-sky-400" />
              Cores do Modelo
            </span>
            {openSections.colors ? (
              <ChevronUp className="w-3.5 h-3.5 text-neutral-400" />
            ) : (
              <ChevronDown className="w-3.5 h-3.5 text-neutral-400" />
            )}
          </button>

          {openSections.colors && (
            <div className="space-y-3 pt-1">
              <div className="grid grid-cols-2 gap-2.5">
                {/* Cor da Inicial */}
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                    Cor da Inicial
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.initialColor}
                      onChange={e => onUpdateConfig({ initialColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-neutral-700 bg-neutral-800 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={config.initialColor}
                      onChange={e => onUpdateConfig({ initialColor: e.target.value })}
                      className="w-full font-mono text-xs px-2 py-1 rounded bg-neutral-900 border border-neutral-800 text-neutral-200 uppercase"
                    />
                  </div>
                </div>

                {/* Cor do Nome */}
                <div>
                  <label className="text-[11px] font-medium text-neutral-400 block mb-1">
                    Cor do Nome
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      value={config.nameColor}
                      onChange={e => onUpdateConfig({ nameColor: e.target.value })}
                      className="w-8 h-8 rounded-lg border border-neutral-700 bg-neutral-800 cursor-pointer p-0.5"
                    />
                    <input
                      type="text"
                      value={config.nameColor}
                      onChange={e => onUpdateConfig({ nameColor: e.target.value })}
                      className="w-full font-mono text-xs px-2 py-1 rounded bg-neutral-900 border border-neutral-800 text-neutral-200 uppercase"
                    />
                  </div>
                </div>
              </div>

              {/* Combinações Rápidas */}
              <div>
                <label className="text-[11px] font-medium text-neutral-400 block mb-1.5">
                  Combinações Rápidas:
                </label>
                <div className="grid grid-cols-2 gap-1.5">
                  {COLOR_PRESETS.map((preset, idx) => (
                    <button
                      key={idx}
                      onClick={() =>
                        onUpdateConfig({
                          initialColor: preset.initialColor,
                          nameColor: preset.nameColor,
                        })
                      }
                      className="flex items-center gap-2 p-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-left transition-colors"
                    >
                      <div className="flex items-center -space-x-1 shrink-0">
                        <div
                          className="w-4 h-4 rounded-full border border-neutral-950"
                          style={{ backgroundColor: preset.initialColor }}
                        />
                        <div
                          className="w-4 h-4 rounded-full border border-neutral-950"
                          style={{ backgroundColor: preset.nameColor }}
                        />
                      </div>
                      <span className="text-[11px] text-neutral-300 font-medium truncate">
                        {preset.name}
                      </span>
                    </button>
                  ))}
                </div>
              </div>
            </div>
          )}
        </div>

        {/* Dicas de Impressão 3D (PLA/PETG, Infill, Suportes) */}
        <PrintTipsCard
          activeMode="interlock"
          onOpenFullTips={() => setShowPrintTips(true)}
        />
      </div>

      {/* Full Print Tips Modal */}
      <PrintTipsModal
        isOpen={showPrintTips}
        onClose={() => setShowPrintTips(false)}
        activeMode="interlock"
      />

      {/* Sticky Bottom Actions & Export Bar */}
      <div className="p-4 border-t border-neutral-800 bg-neutral-950 sticky bottom-0 z-10 space-y-3">
        {/* Dimensões 3D Status */}
        {dimensions && (
          <div className="p-2.5 rounded-lg bg-neutral-900 border border-neutral-800 space-y-1">
            <div className="flex items-center justify-between text-[11px] text-neutral-400">
              <span>Dimensões 3D ({config.unit === 'in' ? 'Polegadas' : 'Milímetros'}):</span>
              <span className="text-emerald-400 font-medium">~{dimensions.estimatedWeightGrams}g PLA</span>
            </div>
            <div className="font-mono text-xs text-neutral-100 flex items-center justify-between">
              <span>
                <strong className="text-sky-400">X</strong> {formatMeasurement(dimensions.x, config.unit)}
              </span>
              <span>
                <strong className="text-emerald-400">Y</strong> {formatMeasurement(dimensions.y, config.unit)}
              </span>
              <span>
                <strong className="text-amber-400">Z</strong> {formatMeasurement(dimensions.z, config.unit)}
              </span>
            </div>
            {config.unit === 'in' && (
              <div className="text-[10px] text-neutral-500 font-mono text-right pt-0.5">
                Exportação 3MF/STL canônica em mm (padrão FDM)
              </div>
            )}
          </div>
        )}

        {/* Primary Export Button: Baixar 3MF */}
        <div className="space-y-1.5">
          <button
            id="download-3mf-main-btn"
            onClick={onDownload3mf}
            disabled={isExporting}
            className="w-full py-3 px-4 rounded-xl bg-gradient-to-r from-sky-500 to-cyan-500 hover:from-sky-400 hover:to-cyan-400 text-neutral-950 font-bold text-sm flex items-center justify-center gap-2 shadow-lg shadow-sky-500/20 active:scale-[0.99] transition-all disabled:opacity-50 cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Baixar 3MF</span>
          </button>

          {/* Secondary STL & Batch Options */}
          <div className="grid grid-cols-2 gap-1.5 relative">
            <div className="relative">
              <button
                onClick={() => setStlMenuOpen(!stlMenuOpen)}
                className="w-full py-2 px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
              >
                <FileDown className="w-3.5 h-3.5 text-neutral-400" />
                <span>Opções STL</span>
                <ChevronDown className="w-3 h-3 text-neutral-400" />
              </button>

              {/* STL Dropdown */}
              {stlMenuOpen && (
                <div className="absolute bottom-full left-0 mb-1.5 w-52 p-1 bg-neutral-900 rounded-xl border border-neutral-800 shadow-2xl z-30 space-y-1">
                  <button
                    onClick={() => {
                      setStlMenuOpen(false);
                      onDownloadStl('initial');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-neutral-200 hover:bg-neutral-800 transition-colors"
                  >
                    STL Plate 1 (Inicial)
                  </button>
                  <button
                    onClick={() => {
                      setStlMenuOpen(false);
                      onDownloadStl('name');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-neutral-200 hover:bg-neutral-800 transition-colors"
                  >
                    STL Plate 2 (Nome {config.invertPeiPlate2 ? 'Invertido' : ''})
                  </button>
                  <button
                    onClick={() => {
                      setStlMenuOpen(false);
                      onDownloadStl('assembled');
                    }}
                    className="w-full text-left px-2.5 py-1.5 rounded-lg text-xs text-neutral-200 hover:bg-neutral-800 transition-colors"
                  >
                    STL Completo (Montado)
                  </button>
                </div>
              )}
            </div>

            <button
              onClick={onDownloadBatchZip}
              className="w-full py-2 px-2 rounded-lg bg-neutral-800 hover:bg-neutral-700 text-neutral-200 text-xs font-medium flex items-center justify-center gap-1 transition-colors"
              title="Baixar todos os nomes do lote em um único arquivo ZIP"
            >
              <Archive className="w-3.5 h-3.5 text-emerald-400" />
              <span>Baixar Lote (.ZIP)</span>
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
