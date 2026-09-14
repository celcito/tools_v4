import JSZip from 'jszip';
import * as THREE from 'three';
import { InterlockModelConfig, GeneratedModelData } from '../types';

/**
 * Converts a THREE.BufferGeometry into vertices and triangles lists.
 */
function extractMeshTriangles(geometry: THREE.BufferGeometry, transform?: THREE.Matrix4): {
  vertices: Array<{ x: number; y: number; z: number }>;
  triangles: Array<{ v1: number; v2: number; v3: number }>;
} {
  const geom = transform ? geometry.clone().applyMatrix4(transform) : geometry;
  const posAttr = geom.getAttribute('position');
  const indexAttr = geom.index;

  const vertices: Array<{ x: number; y: number; z: number }> = [];
  const triangles: Array<{ v1: number; v2: number; v3: number }> = [];

  if (!posAttr) return { vertices, triangles };

  // Collect vertices
  for (let i = 0; i < posAttr.count; i++) {
    vertices.push({
      x: Number(posAttr.getX(i).toFixed(3)),
      y: Number(posAttr.getY(i).toFixed(3)),
      z: Number(posAttr.getZ(i).toFixed(3)),
    });
  }

  // Collect triangles
  if (indexAttr) {
    for (let i = 0; i < indexAttr.count; i += 3) {
      triangles.push({
        v1: indexAttr.getX(i),
        v2: indexAttr.getX(i + 1),
        v3: indexAttr.getX(i + 2),
      });
    }
  } else {
    for (let i = 0; i < posAttr.count; i += 3) {
      triangles.push({
        v1: i,
        v2: i + 1,
        v3: i + 2,
      });
    }
  }

  return { vertices, triangles };
}

/**
 * Generates a valid .3mf ZIP package with two colored parts, compatible with Bambu Studio, OrcaSlicer, PrusaSlicer, Creality, and Cura.
 */
export async function generate3mfBlob(
  config: InterlockModelConfig,
  modelData: GeneratedModelData
): Promise<Blob> {
  const zip = new JSZip();

  // 1. [Content_Types].xml
  zip.file(
    '[Content_Types].xml',
    `<?xml version="1.0" encoding="UTF-8"?>
<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types">
  <Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/>
  <Default Extension="model" ContentType="application/vnd.ms-package.3dmanufacturing-3dmodel+xml"/>
</Types>`
  );

  // 2. _rels/.rels
  zip.file(
    '_rels/.rels',
    `<?xml version="1.0" encoding="UTF-8"?>
<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships">
  <Relationship Target="/3D/3dmodel.model" Id="rel0" Type="http://schemas.microsoft.com/3dmanufacturing/2013/01/3dmodel"/>
</Relationships>`
  );

  // Matrix transformations
  // Initial: at origin (Z=0)
  const initialTransform = new THREE.Matrix4();

  // Name:
  // If viewMode === 'plates' or user chose 2 Plates:
  // Plate 1: Initial letter at (0, 0, 0)
  // Plate 2: Name letter at (PlateOffset, 0, 0)
  // If invertPeiPlate2 is true, rotate name 180 deg around X so front face is on Z=0!
  const nameTransform = new THREE.Matrix4();

  if (config.viewMode === 'plates') {
    // Offset for Plate 2: placed beside Plate 1 or oriented for bed
    const bedOffset = (modelData.dimensions.initialX / 2) + (modelData.dimensions.nameX / 2) + 20;
    if (config.invertPeiPlate2) {
      // Invert face-down: rotate 180° around X axis, then translate Z so bottom is at 0
      nameTransform.makeRotationX(Math.PI);
      // After rotation around X, Z ranges from -nameThickness to 0. Translate +nameThickness
      const matTranslate = new THREE.Matrix4().makeTranslation(bedOffset, 0, config.nameThickness);
      nameTransform.premultiply(matTranslate);
    } else {
      nameTransform.makeTranslation(bedOffset, 0, 0);
    }
  } else {
    // Assembled: Name fits into pocket at (posX, posY, baseThick)
    const baseThick = config.initialThickness - config.encaixeDepth;
    nameTransform.makeTranslation(config.posX, config.posY, baseThick);
  }

  const initMeshData = extractMeshTriangles(modelData.initialGeometry, initialTransform);
  const nameMeshData = extractMeshTriangles(modelData.nameGeometry, nameTransform);

  const initColorHex = (config.initialColor + 'FF').replace('#', '#');
  const nameColorHex = (config.nameColor + 'FF').replace('#', '#');

  const initialVertXml = initMeshData.vertices
    .map(v => `        <vertex x="${v.x}" y="${v.y}" z="${v.z}" />`)
    .join('\n');
  const initialTriXml = initMeshData.triangles
    .map(t => `        <triangle v1="${t.v1}" v2="${t.v2}" v3="${t.v3}" />`)
    .join('\n');

  const nameVertXml = nameMeshData.vertices
    .map(v => `        <vertex x="${v.x}" y="${v.y}" z="${v.z}" />`)
    .join('\n');
  const nameTriXml = nameMeshData.triangles
    .map(t => `        <triangle v1="${t.v1}" v2="${t.v2}" v3="${t.v3}" />`)
    .join('\n');

  const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="pt-BR" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02">
  <metadata name="Title">Letra Intertravada ${config.initialLetter} - ${config.nameLine1} ${config.nameLine2}</metadata>
  <metadata name="Designer">Encaixe 3D Maker</metadata>
  <metadata name="Application">3D Name Maker Studio</metadata>
  <metadata name="Tolerance">${config.tolerance}mm</metadata>
  <metadata name="Plate2Orientation">${config.invertPeiPlate2 ? 'Face-Down (PEI Texture)' : 'Face-Up'}</metadata>
  <resources>
    <m:colorgroup id="1">
      <m:color color="${initColorHex}" />
      <m:color color="${nameColorHex}" />
    </m:colorgroup>
    <object id="2" type="model" name="Plate1_Inicial_${config.initialLetter}" pid="1" pindex="0">
      <mesh>
        <vertices>
${initialVertXml}
        </vertices>
        <triangles>
${initialTriXml}
        </triangles>
      </mesh>
    </object>
    <object id="3" type="model" name="Plate2_Nome_${config.nameLine1}_${config.nameLine2 || ''}" pid="1" pindex="1">
      <mesh>
        <vertices>
${nameVertXml}
        </vertices>
        <triangles>
${nameTriXml}
        </triangles>
      </mesh>
    </object>
  </resources>
  <build>
    <item objectid="2" partnumber="1" />
    <item objectid="3" partnumber="2" />
  </build>
</model>`;

  zip.file('3D/3dmodel.model', modelXml);

  return await zip.generateAsync({ type: 'blob', mimeType: 'model/3mf' });
}
