import React, { useState } from 'react';
import { Sparkles, HelpCircle, X, CheckCircle2, FileText, Printer, Award, Type } from 'lucide-react';

export type AppMode = 'interlock' | 'medal';

interface HeaderProps {
  activeMode: AppMode;
  onModeChange: (mode: AppMode) => void;
}

export const Header: React.FC<HeaderProps> = ({ activeMode, onModeChange }) => {
  const [showTips, setShowTips] = useState(false);

  return (
    <>
      <header className="h-14 border-b border-neutral-800 bg-neutral-950/80 backdrop-blur-md px-4 flex items-center justify-between z-20 shrink-0 select-none">
        {/* Logo and Title */}
        <div className="flex items-center gap-3">
          <div
            className={`w-8 h-8 rounded-xl p-0.5 shadow-md transition-all ${
              activeMode === 'medal'
                ? 'bg-gradient-to-tr from-amber-500 to-yellow-300 shadow-amber-500/20'
                : 'bg-gradient-to-tr from-sky-500 to-cyan-400 shadow-sky-500/20'
            }`}
          >
            <div
              className={`w-full h-full bg-neutral-950 rounded-[10px] flex items-center justify-center font-black text-sm ${
                activeMode === 'medal' ? 'text-amber-400' : 'text-sky-400'
              }`}
            >
              {activeMode === 'medal' ? '🏅' : '3D'}
            </div>
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="font-extrabold text-sm text-neutral-100 tracking-tight">
                {activeMode === 'medal' ? 'Gerador de Medalhas 3D' : 'Letra com Nome Intertravado'}
              </span>
              <span
                className={`px-2 py-0.5 rounded-full text-[10px] font-semibold border ${
                  activeMode === 'medal'
                    ? 'bg-amber-500/10 text-amber-400 border-amber-500/20'
                    : 'bg-sky-500/10 text-sky-400 border-sky-500/20'
                }`}
              >
                {activeMode === 'medal' ? 'SVG & Relevo' : 'Encaixe 3D Maker'}
              </span>
            </div>
            <p className="text-[11px] text-neutral-400 hidden sm:block">
              {activeMode === 'medal'
                ? 'Personalize camadas, passador de fita, cores e alturas de relevo para impressão 3D'
                : 'Gerador paramétrico de placas e letras 3D bicolores para Bambu Lab, Prusa e Creality'}
            </p>
          </div>
        </div>

        {/* Center Mode Switcher Tabs */}
        <div className="flex items-center bg-neutral-900/90 border border-neutral-800 rounded-xl p-0.5 shadow-inner">
          <button
            type="button"
            onClick={() => onModeChange('interlock')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeMode === 'interlock'
                ? 'bg-sky-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Type className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Encaixe 3D</span>
          </button>

          <button
            type="button"
            onClick={() => onModeChange('medal')}
            className={`px-3 py-1.5 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeMode === 'medal'
                ? 'bg-amber-500 text-neutral-950 shadow-sm'
                : 'text-neutral-400 hover:text-neutral-200'
            }`}
          >
            <Award className="w-3.5 h-3.5" />
            <span>Medalhas 3D</span>
            <span
              className={`px-1 py-0.2 rounded text-[8px] font-black uppercase tracking-wider ${
                activeMode === 'medal'
                  ? 'bg-neutral-950 text-amber-400'
                  : 'bg-amber-500/20 text-amber-400 border border-amber-500/30'
              }`}
            >
              NOVO
            </span>
          </button>
        </div>

        {/* Right Action Items */}
        <div className="flex items-center gap-2">
          <button
            onClick={() => setShowTips(true)}
            className="px-3 py-1.5 rounded-lg bg-neutral-900 hover:bg-neutral-800 border border-neutral-800 text-neutral-300 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <Printer className="w-3.5 h-3.5 text-amber-400" />
            <span className="hidden md:inline">Dicas de Fatiamento</span>
          </button>
        </div>
      </header>

      {/* Slicer Tips Modal */}
      {showTips && (
        <div className="fixed inset-0 bg-neutral-950/80 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-neutral-900 border border-neutral-800 rounded-2xl max-w-lg w-full p-5 shadow-2xl space-y-4">
            <div className="flex items-center justify-between border-b border-neutral-800 pb-3">
              <div className="flex items-center gap-2">
                <Printer className="w-5 h-5 text-sky-400" />
                <h2 className="text-base font-bold text-neutral-100">
                  Recomendações para Impressão 3D
                </h2>
              </div>
              <button
                onClick={() => setShowTips(false)}
                className="p-1 rounded-lg text-neutral-400 hover:text-white hover:bg-neutral-800 transition-colors cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="space-y-3 text-xs text-neutral-300 leading-relaxed max-h-[70vh] overflow-y-auto pr-1">
              <div className="p-3 rounded-xl bg-amber-500/10 border border-amber-500/20 space-y-1">
                <span className="font-bold text-amber-300 flex items-center gap-1.5">
                  <Sparkles className="w-3.5 h-3.5" />
                  Segredo do Acabamento: Impressão Invertida no PEI
                </span>
                <p className="text-neutral-300 text-[11px]">
                  Ao imprimir o Plate 2 (Nome) com a face voltada para a mesa PEI texturizada ou lisa,
                  a frente das letras ganha um acabamento de nível industrial sem linhas de camadas
                  visíveis e sem necessidade de lixamento.
                </p>
              </div>

              <div className="p-3 rounded-xl bg-neutral-950 border border-neutral-800 space-y-2">
                <span className="font-bold text-neutral-100 block">Configurações Recomendadas no Slicer:</span>
                <ul className="space-y-1.5 text-[11px] text-neutral-300">
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Altura de Camada (Layer Height):</strong> 0.20 mm standard (ou 0.16 mm para texto menor).</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Paredes (Perimeters/Walls):</strong> 3 ou 4 voltas para rigidez mecânica do encaixe.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Preenchimento (Infill):</strong> 15% a 20% no padrão Giroide (Gyroid) para evitar deformações.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Ironing (Alisamento):</strong> Ative "Ironing em todas as superfícies superiores" no Plate 1 (Inicial) caso queira topo super liso.</span>
                  </li>
                  <li className="flex items-start gap-2">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0 mt-0.5" />
                    <span><strong>Tolerância de Encaixe:</strong> Se ficar muito apertado, aumente a Folga para 0.20mm. Se solto, reduza para 0.10mm.</span>
                  </li>
                </ul>
              </div>
            </div>

            <div className="pt-2 flex justify-end">
              <button
                onClick={() => setShowTips(false)}
                className="px-4 py-2 rounded-xl bg-sky-500 hover:bg-sky-400 text-neutral-950 font-bold text-xs transition-colors cursor-pointer"
              >
                Entendi, voltar ao Modelo
              </button>
            </div>
          </div>
        </div>
      )}
    </>
  );
};
