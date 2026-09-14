import JSZip from 'jszip';
import { InterlockModelConfig } from '../types';
import { loadFont } from './fontLoader';
import { buildInterlockGeometries } from './geometryBuilder';
import { generate3mfBlob } from './export3mf';
import { exportBinaryStl } from './exportStl';

/**
 * Generates a comprehensive ZIP file containing 3MFs and STLs for all names in the batch.
 */
export async function generateBatchZip(
  config: InterlockModelConfig,
  onProgress?: (current: number, total: number, name: string) => void
): Promise<Blob> {
  const zip = new JSZip();

  const fontInitial = await loadFont(config.initialFontFamily, config.initialFontCustomBuffer);
  const fontName = await loadFont(config.nameFontFamily, config.nameFontCustomBuffer);

  const rawLines = config.batchRawInput
    .split('\n')
    .map(l => l.trim())
    .filter(Boolean);

  const total = rawLines.length;

  for (let i = 0; i < total; i++) {
    const line = rawLines[i];
    const parts = line.split('|').map(s => s.trim());
    const line1 = parts[0] || 'Victor';
    const line2 = parts[1] || '';
    const initial = line1.charAt(0).toUpperCase() || 'V';

    if (onProgress) {
      onProgress(i + 1, total, `${initial} - ${line1} ${line2}`);
    }

    const itemConfig: InterlockModelConfig = {
      ...config,
      initialLetter: initial,
      nameLine1: line1,
      nameLine2: line2,
      isCompoundName: line2.length > 0,
    };

    const modelData = buildInterlockGeometries(itemConfig, fontInitial, fontName);

    const folderName = `${initial}_${line1}${line2 ? '_' + line2 : ''}`;
    const folder = zip.folder(folderName);

    if (folder) {
      // 1. 3MF File
      const blob3mf = await generate3mfBlob(itemConfig, modelData);
      folder.file(`${folderName}_Bicolor.3mf`, blob3mf);

      // 2. STL Plate 1 (Inicial)
      const stlPlate1 = exportBinaryStl(modelData.initialGeometry);
      folder.file(`Plate1_Inicial_${initial}.stl`, stlPlate1);

      // 3. STL Plate 2 (Nome)
      const stlPlate2 = exportBinaryStl(modelData.nameGeometry);
      folder.file(`Plate2_Nome_${line1}${line2 ? '_' + line2 : ''}.stl`, stlPlate2);

      // 4. Info Readme
      folder.file(
        'LEIA-ME_CONFIGURACOES_SLICER.txt',
        `PROJETO: Letra ${initial} com Nome Intertravado (${line1} ${line2})
Gerado via: Encaixe 3D Maker

Dimensões Finais Montado:
- Largura (X): ${modelData.dimensions.x} mm
- Altura (Y): ${modelData.dimensions.y} mm
- Altura Montado (Z): ${modelData.dimensions.z} mm
- Profundidade do Encaixe: ${itemConfig.encaixeDepth} mm
- Folga de Tolerância: ${itemConfig.tolerance} mm
- Filamento estimado: ~${modelData.dimensions.estimatedWeightGrams}g PLA

Orientações de Impressão (Bambu Studio / OrcaSlicer / Prusa):
1. Plate 1 (Inicial): Imprimir com a base para baixo.
2. Plate 2 (Nome): Recomendado imprimir com a face no PEI (virado para baixo) para textura impecável.
3. Altura de camada: 0.20 mm
4. Preenchimento: 15% giroide
`
      );
    }
  }

  return await zip.generateAsync({ type: 'blob', mimeType: 'application/zip' });
}
