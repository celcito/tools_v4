import React, { useState } from 'react';
import { Printer, Award, Type, Ruler, LampDesk } from 'lucide-react';
import { PrintTipsModal } from './PrintTipsModal';

export type AppMode = 'interlock' | 'medal' | 'drafting' | 'lamp';

interface HeaderProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeMode, onModeChange }) => {
  const [showTips, setShowTips] = useState(false);

  return (
    <>
      <header className="h-14 border-b border-neutral-800 bg-neutral-950/90 px-4 flex items-center justify-between gap-4 z-20 shrink-0 select-none">
        {/* Logo and Title */}
        <div className="flex items-center gap-3 min-w-0">
          <div
            className={`w-8 h-8 rounded-xl p-0.5 shadow-md transition-all shrink-0 ${
              activeMode === 'medal'
                ? 'bg-gradient-to-tr from-amber-500 to-yellow-300 shadow-amber-500/20'
                : activeMode === 'drafting'
                ? 'bg-gradient-to-tr from-emerald-500 to-teal-300 shadow-emerald-500/20'
                : activeMode === 'lamp'
                ? 'bg-gradient-to-tr from-violet-500 to-fuchsia-400 shadow-violet-500/20'
                : 'bg-gradient-to-tr from-sky-500 to-cyan-400 shadow-sky-500/20'
            }`}
          >
            <div
              className={`w-full h-full bg-neutral-950 rounded-[10px] flex items-center justify-center font-black text-sm ${
                activeMode === 'medal'
                  ? 'text-amber-400'
                  : activeMode === 'drafting'
                  ? 'text-emerald-400'
                  : activeMode === 'lamp'
                  ? 'text-violet-400'
                  : 'text-sky-400'
              }`}
            >
              {activeMode === 'medal' ? (
                <Award className="w-4 h-4" />
              ) : activeMode === 'drafting' ? (
                <Ruler className="w-4 h-4" />
              ) : activeMode === 'lamp' ? (
                <LampDesk className="w-4 h-4" />
              ) : (
                '3D'
              )}
            </div>
          </div>
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-neutral-100 tracking-tight whitespace-nowrap truncate">
                {activeMode === 'medal'
                  ? 'Gerador de Medalhas 3D'
                  : activeMode === 'drafting'
                  ? 'Réguas, Transferidores & Stencil 3D'
                  : activeMode === 'lamp'
                  ? 'Luminária Stencil & Projeção SVG'
                  : 'Letra com Nome Intertravado'}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 hidden lg:block truncate">
              {activeMode === 'medal'
                ? 'Personalize camadas, passador de fita, cores e alturas de relevo para impressão 3D'
                : activeMode === 'drafting'
                ? 'Crie réguas, transferidores 180°/360° e esquadros com formas stencil vazadas em 3MF e STL'
                : activeMode === 'lamp'
                ? 'Transforme SVGs em caixas luminárias com recorte stencil, pontes automáticas e projeção de sombra'
                : 'Gerador paramétrico de placas e letras 3D bicolores para Bambu Lab, Prusa e Creality'}
            </p>
          </div>
        </div>

        {/* Center Mode Switcher Tabs */}
        <div className="flex items-center bg-neutral-900/90 border border-neutral-800 rounded-xl p-0.5 shadow-inner shrink-0">
          <button
            type="button"
            onClick={() => onModeChange('interlock')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeMode === 'interlock'
                ? 'bg-sky-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden md:inline">Encaixe 3D</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('medal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeMode === 'medal'
                ? 'bg-amber-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Medalhas</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('drafting')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeMode === 'drafting'
                ? 'bg-emerald-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Ruler className="w-3.5 h-3.5" />
            <span>Réguas & Stencil</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('lamp')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer whitespace-nowrap shrink-0 ${
              activeMode === 'lamp'
                ? 'bg-violet-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <LampDesk className="w-3.5 h-3.5" />
            <span>Luminária SVG</span>
          </button>
        </div>

        {/* Right Action Items */}
        <div className="flex items-center gap-2 shrink-0">
          <button
            onClick={() => setShowTips(true)}
            className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap shrink-0"
            title="Recomendações de material, infill e suportes"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden sm:inline">Dicas de Impressão 3D</span>
          </button>
        </div>
      </header>

      {/* 3D Printing & Slicer Tips Modal */}
      <PrintTipsModal
        isOpen={showTips}
        onClose={() => setShowTips(false)}
        activeMode={activeMode}
      />
    </>
  );
};
