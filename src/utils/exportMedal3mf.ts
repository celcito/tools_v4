import JSZip from 'jszip';
import * as THREE from 'three';
import { MedalConfig, GeneratedMedalData } from '../types/medal';

function extractMeshTriangles(geometry: THREE.BufferGeometry): {
  vertices: Array<{ x: number; y: number; z: number }>;
  triangles: Array<{ v1: number; v2: number; v3: number }>;
} {
  const posAttr = geometry.getAttribute('position');
  const indexAttr = geometry.index;

  const vertices: Array<{ x: number; y: number; z: number }> = [];
  const triangles: Array<{ v1: number; v2: number; v3: number }> = [];

  if (!posAttr) return { vertices, triangles };

  for (let i = 0; i < posAttr.count; i++) {
    vertices.push({
      x: Number(posAttr.getX(i).toFixed(3)),
      y: Number(posAttr.getY(i).toFixed(3)),
      z: Number(posAttr.getZ(i).toFixed(3)),
    });
  }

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
 * Exports the Medal as a multicolor 3MF file with distinct parts and materials
 * ready for Bambu Studio, OrcaSlicer, PrusaSlicer, Creality, and Cura.
 */
export async function generateMedal3mfBlob(
  config: MedalConfig,
  modelData: GeneratedMedalData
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

  // Gather parts
  interface PartItem {
    id: number;
    name: string;
    colorHex: string;
    geom: THREE.BufferGeometry;
  }

  const parts: PartItem[] = [];
  let nextId = 1;

  // Base
  parts.push({
    id: nextId++,
    name: 'Medal_Base',
    colorHex: (config.bgColor + 'FF').replace('##', '#'),
    geom: modelData.baseGeometry,
  });

  // Rim
  if (modelData.rimGeometry) {
    parts.push({
      id: nextId++,
      name: 'Medal_Rim',
      colorHex: (config.rimColor + 'FF').replace('##', '#'),
      geom: modelData.rimGeometry,
    });
  }

  // Loop (if separate)
  if (modelData.loopGeometry) {
    parts.push({
      id: nextId++,
      name: 'Medal_RibbonLoop',
      colorHex: (config.loopColor + 'FF').replace('##', '#'),
      geom: modelData.loopGeometry,
    });
  }

  // Art Layers
  modelData.artLayers.forEach((art, idx) => {
    parts.push({
      id: nextId++,
      name: `Medal_Art_${idx + 1}`,
      colorHex: (art.color + 'FF').replace('##', '#'),
      geom: art.geometry,
    });
  });

  // Custom Circular & Relief Text
  if (modelData.textGeometry) {
    const textColor = config.syncTextColorWithRim ? config.rimColor : (config.textColor || '#E2A829');
    parts.push({
      id: nextId++,
      name: 'Medal_Texto_Personalizado',
      colorHex: (textColor + 'FF').replace('##', '#'),
      geom: modelData.textGeometry,
    });
  }

  // Build colors definition
  const colorItemsXml = parts
    .map(p => `      <color color="${p.colorHex}" />`)
    .join('\n');

  // Build objects
  const objectsXml = parts
    .map((p, idx) => {
      const data = extractMeshTriangles(p.geom);
      const vertXml = data.vertices
        .map(v => `        <vertex x="${v.x}" y="${v.y}" z="${v.z}" />`)
        .join('\n');
      const triXml = data.triangles
        .map(t => `        <triangle v1="${t.v1}" v2="${t.v2}" v3="${t.v3}" p1="${idx}" />`)
        .join('\n');

      return `    <object id="${p.id}" type="model" name="${p.name}" pid="1" pindex="${idx}">
      <mesh>
        <vertices>
${vertXml}
        </vertices>
        <triangles>
${triXml}
        </triangles>
      </mesh>
    </object>`;
    })
    .join('\n');

  // Build build item references
  const buildItemsXml = parts
    .map(p => `    <item objectid="${p.id}" />`)
    .join('\n');

  const modelXml = `<?xml version="1.0" encoding="UTF-8"?>
<model unit="millimeter" xml:lang="en-US" xmlns="http://schemas.microsoft.com/3dmanufacturing/core/2015/02" xmlns:m="http://schemas.microsoft.com/3dmanufacturing/material/2015/02">
  <metadata name="Title">Gerador de Medalhas 3D em SVG</metadata>
  <metadata name="Designer">AI Studio 3D Maker</metadata>
  <metadata name="Application">Gerador de Medalhas 3D</metadata>
  <resources>
    <m:colorgroup id="1">
${colorItemsXml}
    </m:colorgroup>
${objectsXml}
  </resources>
  <build>
${buildItemsXml}
  </build>
</model>`;

  zip.file('3D/3dmodel.model', modelXml);

  return await zip.generateAsync({
    type: 'blob',
    mimeType: 'application/vnd.ms-package.3dmanufacturing-3dmodel+xml',
    compression: 'DEFLATE',
    compressionOptions: { level: 6 },
  });
}
