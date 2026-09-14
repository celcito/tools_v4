export type MedalBodyShape = 'round' | 'hexagon' | 'octagon' | 'shield';
export type MedalRimScope = 'disk_only' | 'general_with_loop';
export type MedalRimLoopStyle = 'double_channel' | 'solid' | 'contour';
export type MedalRibbonType = 'loop' | 'none';

export interface MedalColorPalette {
  id: string;
  name: string;
  icon: string;
  bgColor: string;
  rimColor: string;
  loopColor: string;
  artColor: string;
}

export interface MedalConfig {
  unit: 'mm' | 'in';

  // Arte da Medalha
  artSvgContent: string; // Raw SVG string or data URL
  artFileName: string;
  isPlaceholderActive: boolean;
  activePlaceholderId: 'olympic_1st' | 'champion_trophy' | 'sports_star' | 'shield_crest';
  artReliefHeight: number; // e.g. 1.5 mm (0.4 to 5.0 mm)
  artScalePercent: number; // e.g. 100% (50% to 150%)
  artOffsetX: number; // mm
  artOffsetY: number; // mm
  artColor: string; // fallback color for monochrome SVG

  // Dimensões & Formato
  diameter: number; // 80.0 mm (50 to 120 mm)
  baseThickness: number; // 3.5 mm (2.5, 3.5, 5.0 mm)
  bodyShape: MedalBodyShape;
  bgColor: string; // #1A1A1A

  // Borda Perimetral em Relevo (Rim)
  rimWidth: number; // 1.5 mm
  rimReliefHeight: number; // 1.2 mm
  rimColor: string; // #E2A829
  rimScope: MedalRimScope; // 'disk_only' | 'general_with_loop'
  rimLoopStyle: MedalRimLoopStyle; // 'double_channel' | 'solid' | 'contour'

  // Passador de Fita (Alça da Medalha)
  ribbonType: MedalRibbonType; // 'loop' | 'none'
  ribbonWidth: number; // 25.0 mm (20, 22, 25, 30 mm)
  slotHeight: number; // 3.5 mm
  wallThickness: number; // 2.8 mm
  loopThicknessZ: number; // 3.5 mm
  loopColor: string; // #E2A829
  syncLoopColorWithRim: boolean; // true

  // Texto em Arco e Relevo Circular
  textEnabled: boolean;
  topText: string;
  topTextRadius: number; // mm (raio do arco superior a partir do centro)
  topTextSize: number; // mm (tamanho da fonte)
  topTextSpacing: number; // multiplicador de espaçamento entre caracteres (ex: 1.05)
  topTextAngleOffset: number; // graus de deslocamento (-90 a 90)

  bottomText: string;
  bottomTextRadius: number; // mm (raio do arco inferior)
  bottomTextSize: number; // mm
  bottomTextSpacing: number;
  bottomTextAngleOffset: number;

  centerText: string;
  centerTextSize: number;
  centerTextOffsetY: number; // mm a partir do centro
  centerTextEnabled: boolean;

  textFontFamily: string; // 'Anton' | 'BebasNeue' | 'Oswald' | 'Poppins'
  textReliefHeight: number; // mm de relevo (ex: 1.2 mm)
  textColor: string;
  syncTextColorWithRim: boolean;
}

export interface MedalArtLayer {
  geometry: any; // THREE.BufferGeometry
  color: string;
}

export interface GeneratedMedalData {
  baseGeometry: any; // THREE.BufferGeometry
  rimGeometry: any | null; // THREE.BufferGeometry
  loopGeometry: any | null; // THREE.BufferGeometry
  textGeometry: any | null; // THREE.BufferGeometry (Texto em relevo circular)
  artLayers: MedalArtLayer[];
  combinedGeometry: any; // THREE.BufferGeometry
  dimensions: {
    x: number;
    y: number;
    z: number;
    estimatedWeightGrams: number;
    estimatedPrintTimeMinutes: number;
  };
}
