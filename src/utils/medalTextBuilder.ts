import * as THREE from 'three';
import type { Font, Path, Glyph } from 'opentype.js';
import { MedalConfig } from '../types/medal';
import { mergeGeometries } from './geometryBuilder';

/**
 * Converts an opentype.js Path into Three.js Shape array, correctly identifying
 * outer boundaries and internal holes for letters (like O, A, P, R, D, B, 0, 4, 8, etc.)
 */
export function opentypePathToThreeShapes(path: Path): THREE.Shape[] {
  const shapePath = new THREE.ShapePath();

  for (const cmd of path.commands) {
    switch (cmd.type) {
      case 'M':
        shapePath.moveTo(cmd.x, cmd.y);
        break;
      case 'L':
        shapePath.lineTo(cmd.x, cmd.y);
        break;
      case 'Q':
        shapePath.quadraticCurveTo(cmd.x1, cmd.y1, cmd.x, cmd.y);
        break;
      case 'C':
        shapePath.bezierCurveTo(cmd.x1, cmd.y1, cmd.x2, cmd.y2, cmd.x, cmd.y);
        break;
      case 'Z':
        break;
    }
  }

  return shapePath.toShapes(true);
}

/**
 * Transforms an opentype path command point using an arbitrary 2D mapping function.
 */
function transformCommand(
  cmd: any,
  transformFn: (gx: number, gy: number) => { x: number; y: number }
): any {
  const clone = { ...cmd };
  if (clone.type === 'M' || clone.type === 'L') {
    const p = transformFn(clone.x, clone.y);
    clone.x = p.x;
    clone.y = p.y;
  } else if (clone.type === 'Q') {
    const p1 = transformFn(clone.x1, clone.y1);
    const p = transformFn(clone.x, clone.y);
    clone.x1 = p1.x;
    clone.y1 = p1.y;
    clone.x = p.x;
    clone.y = p.y;
  } else if (clone.type === 'C') {
    const p1 = transformFn(clone.x1, clone.y1);
    const p2 = transformFn(clone.x2, clone.y2);
    const p = transformFn(clone.x, clone.y);
    clone.x1 = p1.x;
    clone.y1 = p1.y;
    clone.x2 = p2.x;
    clone.y2 = p2.y;
    clone.x = p.x;
    clone.y = p.y;
  }
  return clone;
}

/**
 * Generates 3D Extruded Geometry for Top Arc text following the upper circle contour.
 */
export function buildTopArcTextGeometry(
  font: Font,
  text: string,
  radius: number,
  fontSize: number,
  charSpacing: number,
  angleOffsetDeg: number,
  reliefHeight: number,
  baseThickness: number
): THREE.BufferGeometry | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const glyphs: Glyph[] = font.stringToGlyphs(trimmed);
  if (glyphs.length === 0) return null;

  let totalW = 0;
  const advances: number[] = [];
  const safeSpacing = Math.max(0.7, Math.min(2.0, charSpacing || 1.0));

  for (const g of glyphs) {
    const rawAdv = g.advanceWidth ?? (font.unitsPerEm * 0.5);
    const adv = (rawAdv * (fontSize / font.unitsPerEm)) * safeSpacing;
    advances.push(adv);
    totalW += adv;
  }

  const combinedPath = new ((font as any).Path || (glyphs[0].path?.constructor) || Path)();
  combinedPath.commands = [];

  let curDist = 0;
  const theta0 = (Math.PI / 2) - ((angleOffsetDeg || 0) * Math.PI) / 180;

  for (let i = 0; i < glyphs.length; i++) {
    const g = glyphs[i];
    const adv = advances[i];
    const midDist = curDist + adv / 2;
    curDist += adv;

    // Top arc: text reads left-to-right clockwise along upper rim
    const theta = theta0 - (midDist - totalW / 2) / Math.max(5, radius);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const glyphPath = g.getPath(0, 0, fontSize);
    if (!glyphPath || !glyphPath.commands || glyphPath.commands.length === 0) continue;

    const bound = glyphPath.getBoundingBox();
    const gcx = (bound.x1 + bound.x2) / 2;

    const transformFn = (gx: number, gy: number) => {
      const gxPrime = gx - gcx;
      const x = radius * cosT + gxPrime * sinT + gy * cosT;
      const y = radius * sinT - gxPrime * cosT + gy * sinT;
      return { x, y };
    };

    for (const cmd of glyphPath.commands) {
      combinedPath.commands.push(transformCommand(cmd, transformFn));
    }
  }

  if (combinedPath.commands.length === 0) return null;

  const shapes = opentypePathToThreeShapes(combinedPath);
  if (shapes.length === 0) return null;

  const geom = new THREE.ExtrudeGeometry(shapes, {
    depth: reliefHeight,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 2,
  });

  geom.translate(0, 0, baseThickness);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  return geom;
}

/**
 * Generates 3D Extruded Geometry for Bottom Arc text following the lower circle contour.
 * Curved concave-up so it is upright and easily legible from left-to-right.
 */
export function buildBottomArcTextGeometry(
  font: Font,
  text: string,
  radius: number,
  fontSize: number,
  charSpacing: number,
  angleOffsetDeg: number,
  reliefHeight: number,
  baseThickness: number
): THREE.BufferGeometry | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const glyphs: Glyph[] = font.stringToGlyphs(trimmed);
  if (glyphs.length === 0) return null;

  let totalW = 0;
  const advances: number[] = [];
  const safeSpacing = Math.max(0.7, Math.min(2.0, charSpacing || 1.0));

  for (const g of glyphs) {
    const rawAdv = g.advanceWidth ?? (font.unitsPerEm * 0.5);
    const adv = (rawAdv * (fontSize / font.unitsPerEm)) * safeSpacing;
    advances.push(adv);
    totalW += adv;
  }

  const combinedPath = new ((font as any).Path || (glyphs[0].path?.constructor) || Path)();
  combinedPath.commands = [];

  let curDist = 0;
  const theta0 = (-Math.PI / 2) + ((angleOffsetDeg || 0) * Math.PI) / 180;

  for (let i = 0; i < glyphs.length; i++) {
    const g = glyphs[i];
    const adv = advances[i];
    const midDist = curDist + adv / 2;
    curDist += adv;

    // Bottom arc: reads left-to-right concave up
    const theta = theta0 + (midDist - totalW / 2) / Math.max(5, radius);
    const cosT = Math.cos(theta);
    const sinT = Math.sin(theta);

    const glyphPath = g.getPath(0, 0, fontSize);
    if (!glyphPath || !glyphPath.commands || glyphPath.commands.length === 0) continue;

    const bound = glyphPath.getBoundingBox();
    const gcx = (bound.x1 + bound.x2) / 2;

    const transformFn = (gx: number, gy: number) => {
      const gxPrime = gx - gcx;
      const x = radius * cosT + gxPrime * (-sinT) - gy * cosT;
      const y = radius * sinT + gxPrime * cosT - gy * sinT;
      return { x, y };
    };

    for (const cmd of glyphPath.commands) {
      combinedPath.commands.push(transformCommand(cmd, transformFn));
    }
  }

  if (combinedPath.commands.length === 0) return null;

  const shapes = opentypePathToThreeShapes(combinedPath);
  if (shapes.length === 0) return null;

  const geom = new THREE.ExtrudeGeometry(shapes, {
    depth: reliefHeight,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 2,
  });

  geom.translate(0, 0, baseThickness);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  return geom;
}

/**
 * Generates 3D Extruded Geometry for Center/Subtitle Straight Text.
 */
export function buildCenterTextGeometry(
  font: Font,
  text: string,
  fontSize: number,
  offsetY: number,
  reliefHeight: number,
  baseThickness: number
): THREE.BufferGeometry | null {
  const trimmed = text.trim();
  if (!trimmed) return null;

  const rawPath = font.getPath(trimmed, 0, 0, fontSize);
  if (!rawPath || !rawPath.commands || rawPath.commands.length === 0) return null;

  const bound = rawPath.getBoundingBox();
  const cx = (bound.x1 + bound.x2) / 2;
  const cy = (bound.y1 + bound.y2) / 2;

  const centeredPath = new ((font as any).Path || (rawPath.constructor) || Path)();
  centeredPath.commands = [];

  for (const cmd of rawPath.commands) {
    const clone = { ...cmd };
    if (clone.type === 'M' || clone.type === 'L') {
      clone.x -= cx;
      clone.y = clone.y - cy + offsetY;
    } else if (clone.type === 'Q') {
      clone.x1 -= cx;
      clone.y1 = clone.y1 - cy + offsetY;
      clone.x -= cx;
      clone.y = clone.y - cy + offsetY;
    } else if (clone.type === 'C') {
      clone.x1 -= cx;
      clone.y1 = clone.y1 - cy + offsetY;
      clone.x2 -= cx;
      clone.y2 = clone.y2 - cy + offsetY;
      clone.x -= cx;
      clone.y = clone.y - cy + offsetY;
    }
    centeredPath.commands.push(clone);
  }

  const shapes = opentypePathToThreeShapes(centeredPath);
  if (shapes.length === 0) return null;

  const geom = new THREE.ExtrudeGeometry(shapes, {
    depth: reliefHeight,
    bevelEnabled: true,
    bevelThickness: 0.15,
    bevelSize: 0.12,
    bevelSegments: 2,
  });

  geom.translate(0, 0, baseThickness);
  geom.computeVertexNormals();
  geom.computeBoundingBox();
  return geom;
}

/**
 * Builds all custom text geometries for the medal (Top arc + Bottom arc + Center)
 */
export function buildAllMedalTextGeometries(
  config: MedalConfig,
  font: Font | null
): THREE.BufferGeometry | null {
  if (!config.textEnabled || !font) return null;

  const relief = config.textReliefHeight || 1.2;
  const baseThick = config.baseThickness || 3.5;
  const parts: THREE.BufferGeometry[] = [];

  // 1. Top Arc Text
  if (config.topText && config.topText.trim().length > 0) {
    const topGeom = buildTopArcTextGeometry(
      font,
      config.topText,
      config.topTextRadius || (config.diameter / 2 - config.rimWidth - 8),
      config.topTextSize || 6.0,
      config.topTextSpacing || 1.05,
      config.topTextAngleOffset || 0,
      relief,
      baseThick
    );
    if (topGeom) parts.push(topGeom);
  }

  // 2. Bottom Arc Text
  if (config.bottomText && config.bottomText.trim().length > 0) {
    const botGeom = buildBottomArcTextGeometry(
      font,
      config.bottomText,
      config.bottomTextRadius || (config.diameter / 2 - config.rimWidth - 8),
      config.bottomTextSize || 5.5,
      config.bottomTextSpacing || 1.05,
      config.bottomTextAngleOffset || 0,
      relief,
      baseThick
    );
    if (botGeom) parts.push(botGeom);
  }

  // 3. Optional Center Text
  if (config.centerTextEnabled && config.centerText && config.centerText.trim().length > 0) {
    const centerGeom = buildCenterTextGeometry(
      font,
      config.centerText,
      config.centerTextSize || 7.0,
      config.centerTextOffsetY || -12,
      relief,
      baseThick
    );
    if (centerGeom) parts.push(centerGeom);
  }

  if (parts.length === 0) return null;
  return mergeGeometries(parts);
}
