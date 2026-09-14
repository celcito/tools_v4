export type ViewingMode = 'assembled' | 'exploded' | 'plates';
export type MeasurementUnit = 'mm' | 'in';

export interface InterlockModelConfig {
  // Unit
  unit: MeasurementUnit; // 'mm' (Milímetros) or 'in' (Polegadas)

  // Viewing & Printing
  viewMode: ViewingMode;
  explodedOffset: number; // 0 to 80 mm
  invertPeiPlate2: boolean; // ✨ Impressão Invertida (Face no PEI)

  // Batch
  batchRawInput: string; // e.g. "Victor|Hugo\nGabriel|Santos"
  activeBatchIndex: number;

  // Letra Inicial
  initialLetter: string; // e.g. "V"
  initialFontFamily: string; // 'Anton' | 'Bebas Neue' | 'Oswald' | 'Poppins' | 'Custom'
  initialFontCustomBuffer?: ArrayBuffer | null;
  initialFontCustomName?: string;
  initialBold: boolean; // Reforça a espessura dos traços da inicial
  initialSize: number; // e.g. 215 mm
  initialThickness: number; // e.g. 19 mm

  // Nome do Encaixe
  nameLine1: string; // "Victor"
  nameLine2: string; // "Hugo"
  isCompoundName: boolean; // true for two lines
  nameFontFamily: string; // 'Anton'
  nameFontCustomBuffer?: ArrayBuffer | null;
  nameFontCustomName?: string;
  nameSize: number; // e.g. 46 mm
  lineSpacing: number; // e.g. 0.9x
  line2OffsetX: number; // e.g. 17 mm
  nameThickness: number; // e.g. 8 mm
  nameSilhouetteStyle: 'pure' | 'connected'; // 'pure' = só silhueta das letras (sem caixa); 'connected' = com haste oculta de união
  unifiedBacking?: boolean; // legacy compatibility

  // Posicionamento & Encaixe
  posY: number; // e.g. 6 mm
  posX: number; // e.g. -11 mm
  encaixeDepth: number; // e.g. 4.5 mm
  tolerance: number; // e.g. 0.15 mm

  // Cores do Modelo
  initialColor: string; // "#38BDF8"
  nameColor: string; // "#FFFFFF"
}

export interface ModelDimensions {
  x: number; // width in mm
  y: number; // height in mm
  z: number; // total assembled height in mm
  initialX: number;
  initialY: number;
  initialZ: number;
  nameX: number;
  nameY: number;
  nameZ: number;
  estimatedWeightGrams: number;
  estimatedPrintTimeMinutes: number;
}

export interface ColorPreset {
  name: string;
  initialColor: string;
  nameColor: string;
}

export interface FontOption {
  id: string;
  name: string;
  url: string;
}

export interface GeneratedModelData {
  initialGeometry: import('three').BufferGeometry;
  nameGeometry: import('three').BufferGeometry;
  pocketGeometry?: import('three').BufferGeometry;
  dimensions: ModelDimensions;
  initialBounds: { min: import('three').Vector3; max: import('three').Vector3; size: import('three').Vector3 };
  nameBounds: { min: import('three').Vector3; max: import('three').Vector3; size: import('three').Vector3 };
  pocketBounds: { x: number; y: number; width: number; height: number; depth: number };
}
