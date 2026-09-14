import * as THREE from 'three';
import type { Font } from 'opentype.js';
import { MedalConfig, GeneratedMedalData, MedalBodyShape } from '../types/medal';
import { parseSvgToArtLayers } from './svgToGeometry';
import { MEDAL_PLACEHOLDERS } from './medalPlaceholders';
import { mergeGeometries } from './geometryBuilder';
import { buildAllMedalTextGeometries } from './medalTextBuilder';

/**
 * Creates the 2D Shape for the medal body based on bodyShape and diameter.
 */
export function createBodyShape(shape: MedalBodyShape, diameter: number): THREE.Shape {
  const r = diameter / 2;
  const path = new THREE.Shape();

  switch (shape) {
    case 'round': {
      path.absarc(0, 0, r, 0, Math.PI * 2, false);
      break;
    }

    case 'hexagon': {
      const sides = 6;
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
        const x = r * Math.cos(angle);
        const y = r * Math.sin(angle);
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
      break;
    }

    case 'octagon': {
      const sides = 8;
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides - Math.PI / 8;
        const x = r * Math.cos(angle);
        const y = r * Math.sin(angle);
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
      break;
    }

    case 'shield': {
      // European Tournament Crest
      const w = r * 0.95;
      const topY = r * 0.92;
      const midY = -r * 0.15;
      const botY = -r * 1.05;

      path.moveTo(-w, topY);
      path.lineTo(w, topY);
      path.lineTo(w, midY);
      // Smooth curve towards bottom tip
      path.bezierCurveTo(w, midY - r * 0.45, w * 0.45, botY + r * 0.15, 0, botY);
      path.bezierCurveTo(-w * 0.45, botY + r * 0.15, -w, midY - r * 0.45, -w, midY);
      path.closePath();
      break;
    }
  }

  return path;
}

/**
 * Creates the inner hole path for the perimeter rim.
 */
function createInnerRimPath(shape: MedalBodyShape, diameter: number, rimWidth: number): THREE.Path {
  const innerR = Math.max(5, diameter / 2 - rimWidth);
  const path = new THREE.Path();

  switch (shape) {
    case 'round': {
      path.absarc(0, 0, innerR, 0, Math.PI * 2, true); // clockwise hole
      break;
    }

    case 'hexagon': {
      const sides = 6;
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides - Math.PI / 2;
        const x = innerR * Math.cos(angle);
        const y = innerR * Math.sin(angle);
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
      break;
    }

    case 'octagon': {
      const sides = 8;
      for (let i = 0; i < sides; i++) {
        const angle = (i * 2 * Math.PI) / sides - Math.PI / 8;
        const x = innerR * Math.cos(angle);
        const y = innerR * Math.sin(angle);
        if (i === 0) path.moveTo(x, y);
        else path.lineTo(x, y);
      }
      path.closePath();
      break;
    }

    case 'shield': {
      const scale = innerR / (diameter / 2);
      const w = innerR * 0.95;
      const topY = innerR * 0.92;
      const midY = -innerR * 0.15;
      const botY = -innerR * 1.05;

      path.moveTo(-w, topY);
      path.lineTo(w, topY);
      path.lineTo(w, midY);
      path.bezierCurveTo(w, midY - innerR * 0.45, w * 0.45, botY + innerR * 0.15, 0, botY);
      path.bezierCurveTo(-w * 0.45, botY + innerR * 0.15, -w, midY - innerR * 0.45, -w, midY);
      path.closePath();
      break;
    }
  }

  return path;
}

/**
 * Creates the ribbon loop (passador de fita) 2D shape with inner slot hole.
 */
function createRibbonLoopShape(
  ribbonWidth: number,
  slotHeight: number,
  wallThickness: number,
  topContactY: number
): THREE.Shape {
  const outerW = ribbonWidth + wallThickness * 2;
  const outerH = slotHeight + wallThickness * 2;
  const radius = wallThickness * 0.9;

  // Position: bottom of loop overlaps slightly with top of medal
  const overlap = 2.0;
  const bottomY = topContactY - overlap;
  const topY = bottomY + outerH;
  const leftX = -outerW / 2;
  const rightX = outerW / 2;

  const shape = new THREE.Shape();
  // Outer rounded rectangle
  shape.moveTo(leftX + radius, bottomY);
  shape.lineTo(rightX - radius, bottomY);
  shape.quadraticCurveTo(rightX, bottomY, rightX, bottomY + radius);
  shape.lineTo(rightX, topY - radius);
  shape.quadraticCurveTo(rightX, topY, rightX - radius, topY);
  shape.lineTo(leftX + radius, topY);
  shape.quadraticCurveTo(leftX, topY, leftX, topY - radius);
  shape.lineTo(leftX, bottomY + radius);
  shape.quadraticCurveTo(leftX, bottomY, leftX + radius, bottomY);

  // Inner slot (hole)
  const innerLeftX = -ribbonWidth / 2;
  const innerRightX = ribbonWidth / 2;
  const innerBottomY = bottomY + wallThickness;
  const innerTopY = innerBottomY + slotHeight;
  const innerRadius = Math.min(slotHeight / 2, 1.5);

  const hole = new THREE.Path();
  hole.moveTo(innerLeftX + innerRadius, innerBottomY);
  hole.lineTo(innerRightX - innerRadius, innerBottomY);
  hole.quadraticCurveTo(innerRightX, innerBottomY, innerRightX, innerBottomY + innerRadius);
  hole.lineTo(innerRightX, innerTopY - innerRadius);
  hole.quadraticCurveTo(innerRightX, innerTopY, innerRightX - innerRadius, innerTopY);
  hole.lineTo(innerLeftX + innerRadius, innerTopY);
  hole.quadraticCurveTo(innerLeftX, innerTopY, innerLeftX, innerTopY - innerRadius);
  hole.lineTo(innerLeftX, innerBottomY + innerRadius);
  hole.quadraticCurveTo(innerLeftX, innerBottomY, innerLeftX + innerRadius, innerBottomY);

  shape.holes.push(hole);
  return shape;
}

/**
 * Builds all 3D geometries for the Medal Generator.
 */
export function buildMedalGeometries(config: MedalConfig, font?: Font | null): GeneratedMedalData {
  const r = config.diameter / 2;
  const baseThick = config.baseThickness;

  // 1. Base Medal Body
  const bodyShape = createBodyShape(config.bodyShape, config.diameter);
  const baseGeom = new THREE.ExtrudeGeometry(bodyShape, {
    depth: baseThick,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.3,
    bevelSegments: 2,
  });

  // 2. Ribbon Loop (Passador de Fita)
  let loopGeom: THREE.BufferGeometry | null = null;
  const baseParts: THREE.BufferGeometry[] = [baseGeom];

  if (config.ribbonType === 'loop') {
    const loopShape = createRibbonLoopShape(
      config.ribbonWidth,
      config.slotHeight,
      config.wallThickness,
      r
    );
    loopGeom = new THREE.ExtrudeGeometry(loopShape, {
      depth: config.loopThicknessZ,
      bevelEnabled: true,
      bevelThickness: 0.3,
      bevelSize: 0.3,
      bevelSegments: 2,
    });

    if (config.syncLoopColorWithRim) {
      // Loop is colored with Rim
    } else {
      // If same color as base, merge into base
      if (config.loopColor.toLowerCase() === config.bgColor.toLowerCase()) {
        baseParts.push(loopGeom);
        loopGeom = null;
      }
    }
  }

  const unifiedBaseGeom = mergeGeometries(baseParts);
  unifiedBaseGeom.computeVertexNormals();
  unifiedBaseGeom.computeBoundingBox();

  // 3. Perimeter Rim (Borda Perimetral em Relevo)
  const rimShape = createBodyShape(config.bodyShape, config.diameter);
  const innerHole = createInnerRimPath(config.bodyShape, config.diameter, config.rimWidth);
  rimShape.holes.push(innerHole);

  const rimGeom = new THREE.ExtrudeGeometry(rimShape, {
    depth: config.rimReliefHeight,
    bevelEnabled: true,
    bevelThickness: 0.25,
    bevelSize: 0.2,
    bevelSegments: 2,
  });
  // Lift rim so it rests on top of base
  rimGeom.translate(0, 0, baseThick);

  // If rimScope includes loop or loop is synced with rim
  const rimParts: THREE.BufferGeometry[] = [rimGeom];
  if (config.ribbonType === 'loop' && loopGeom) {
    if (config.syncLoopColorWithRim || config.rimScope === 'general_with_loop') {
      rimParts.push(loopGeom);
      loopGeom = null;
    }
  }

  const unifiedRimGeom = mergeGeometries(rimParts);
  unifiedRimGeom.computeVertexNormals();
  unifiedRimGeom.computeBoundingBox();

  // 4. Art Relief Layer (SVG / Image)
  let activeSvg = config.artSvgContent;
  if (config.isPlaceholderActive || !activeSvg) {
    const p = MEDAL_PLACEHOLDERS.find(item => item.id === config.activePlaceholderId) || MEDAL_PLACEHOLDERS[0];
    activeSvg = p.svg;
  }

  const innerDiameter = config.diameter - config.rimWidth * 2;
  const artLayers = parseSvgToArtLayers(
    activeSvg,
    innerDiameter,
    config.artReliefHeight,
    config.artScalePercent,
    config.artColor || config.rimColor,
    baseThick,
    config.artOffsetX || 0,
    config.artOffsetY || 0
  );

  // 5. Circular Arc & Custom Text Layer
  const textGeometry = buildAllMedalTextGeometries(config, font || null);

  // 6. Combined Geometry for fallback / single mesh export
  const allMeshes: THREE.BufferGeometry[] = [unifiedBaseGeom, unifiedRimGeom];
  if (loopGeom) {
    allMeshes.push(loopGeom);
  }
  if (textGeometry) {
    allMeshes.push(textGeometry);
  }
  for (const layer of artLayers) {
    allMeshes.push(layer.geometry);
  }
  const combinedGeometry = mergeGeometries(allMeshes);
  combinedGeometry.computeVertexNormals();
  combinedGeometry.computeBoundingBox();

  // 7. Dimensions Calculation
  const box = combinedGeometry.boundingBox || new THREE.Box3();
  const dimX = Number((box.max.x - box.min.x).toFixed(1));
  const dimY = Number((box.max.y - box.min.y).toFixed(1));
  const dimZ = Number((box.max.z - box.min.z).toFixed(1));

  // Approx Volume in cm3
  const approxVolumeCm3 = ((Math.PI * Math.pow(config.diameter / 20, 2) * (baseThick / 10)) * 0.85);
  const estimatedWeightGrams = Math.max(8, Math.round(approxVolumeCm3 * 1.24));
  const estimatedPrintTimeMinutes = Math.round((estimatedWeightGrams / 22) * 60) + 12;

  return {
    baseGeometry: unifiedBaseGeom,
    rimGeometry: unifiedRimGeom,
    loopGeometry: loopGeom,
    textGeometry,
    artLayers,
    combinedGeometry,
    dimensions: {
      x: dimX,
      y: dimY,
      z: dimZ,
      estimatedWeightGrams,
      estimatedPrintTimeMinutes,
    },
  };
}
