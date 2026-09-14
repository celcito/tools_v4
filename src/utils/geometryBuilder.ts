import * as THREE from 'three';
import type { Font, Path } from 'opentype.js';
import { Evaluator, Brush, SUBTRACTION } from 'three-bvh-csg';
import { InterlockModelConfig, ModelDimensions, GeneratedModelData } from '../types';

export type { GeneratedModelData };

/**
 * Converts an opentype.js Path into THREE.Shape array with holes.
 */
export function opentypePathToShapes(path: Path): THREE.Shape[] {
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
        // ShapePath handles closure on toShapes()
        break;
    }
  }

  return shapePath.toShapes();
}

/**
 * Creates a rounded rectangle shape in 2D.
 */
function createRoundedRectShape(x: number, y: number, width: number, height: number, radius: number): THREE.Shape {
  const shape = new THREE.Shape();
  const r = Math.min(radius, width / 2, height / 2);

  shape.moveTo(x + r, y);
  shape.lineTo(x + width - r, y);
  shape.quadraticCurveTo(x + width, y, x + width, y + r);
  shape.lineTo(x + width, y + height - r);
  shape.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  shape.lineTo(x + r, y + height);
  shape.quadraticCurveTo(x, y + height, x, y + height - r);
  shape.lineTo(x, y + r);
  shape.quadraticCurveTo(x, y, x + r, y);

  return shape;
}

/**
 * Creates a rounded rectangle path for holes.
 */
function createRoundedRectPath(x: number, y: number, width: number, height: number, radius: number): THREE.Path {
  const path = new THREE.Path();
  const r = Math.min(radius, width / 2, height / 2);

  path.moveTo(x + r, y);
  path.lineTo(x + width - r, y);
  path.quadraticCurveTo(x + width, y, x + width, y + r);
  path.lineTo(x + width, y + height - r);
  path.quadraticCurveTo(x + width, y + height, x + width - r, y + height);
  path.lineTo(x + r, y + height);
  path.quadraticCurveTo(x, y + height, x, y + height - r);
  path.lineTo(x, y + r);
  path.quadraticCurveTo(x, y, x + r, y);

  return path;
}

/**
 * Cleans and converts a CSG result geometry so that it is free of dead vertices,
 * compatible with Three.js BufferGeometry, Raycaster, STL, and 3MF exporters.
 */
function cleanCsgGeometry(geom: THREE.BufferGeometry): THREE.BufferGeometry {
  const clean = new THREE.BufferGeometry();
  const pos = geom.getAttribute('position');
  const index = geom.index;

  if (index && pos) {
    const start = geom.drawRange.start || 0;
    const count =
      geom.drawRange.count !== Infinity && geom.drawRange.count > 0
        ? geom.drawRange.count
        : index.count;

    const newPos: number[] = [];
    const newIndices: number[] = [];

    for (let i = 0; i < count; i++) {
      const idx = index.getX(start + i);
      newPos.push(pos.getX(idx), pos.getY(idx), pos.getZ(idx));
      newIndices.push(i);
    }

    clean.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
    clean.setIndex(newIndices);
  } else if (pos) {
    const start = geom.drawRange.start || 0;
    const count =
      geom.drawRange.count !== Infinity && geom.drawRange.count > 0
        ? geom.drawRange.count
        : pos.count;

    const newPos: number[] = [];
    for (let i = 0; i < count; i++) {
      newPos.push(pos.getX(start + i), pos.getY(start + i), pos.getZ(start + i));
    }
    clean.setAttribute('position', new THREE.Float32BufferAttribute(newPos, 3));
  }

  clean.computeVertexNormals();
  clean.computeBoundingBox();
  return clean;
}

/**
 * Merges multiple BufferGeometries into a single unified BufferGeometry.
 */
export function mergeGeometries(geometries: THREE.BufferGeometry[]): THREE.BufferGeometry {
  if (geometries.length === 0) return new THREE.BufferGeometry();
  if (geometries.length === 1) return geometries[0].clone();

  let totalPositions = 0;
  let totalNormals = 0;
  let totalIndices = 0;

  for (const geom of geometries) {
    const pos = geom.getAttribute('position');
    if (pos) totalPositions += pos.count * 3;
    const norm = geom.getAttribute('normal');
    if (norm) totalNormals += norm.count * 3;
    if (geom.index) totalIndices += geom.index.count;
  }

  const mergedPos = new Float32Array(totalPositions);
  const mergedNorm = new Float32Array(totalNormals);
  const mergedIndices = new (totalPositions / 3 > 65535 ? Uint32Array : Uint16Array)(totalIndices);

  let posOffset = 0;
  let normOffset = 0;
  let indexOffset = 0;
  let vertexOffset = 0;

  for (const geom of geometries) {
    const pos = geom.getAttribute('position');
    const norm = geom.getAttribute('normal');
    const index = geom.index;

    if (pos) {
      mergedPos.set(pos.array, posOffset);
      posOffset += pos.array.length;
    }

    if (norm) {
      mergedNorm.set(norm.array, normOffset);
      normOffset += norm.array.length;
    }

    if (index) {
      for (let i = 0; i < index.count; i++) {
        mergedIndices[indexOffset + i] = index.getX(i) + vertexOffset;
      }
      indexOffset += index.count;
    }

    if (pos) {
      vertexOffset += pos.count;
    }
  }

  const merged = new THREE.BufferGeometry();
  merged.setAttribute('position', new THREE.BufferAttribute(mergedPos, 3));
  if (totalNormals > 0) {
    merged.setAttribute('normal', new THREE.BufferAttribute(mergedNorm, 3));
  } else {
    merged.computeVertexNormals();
  }
  if (totalIndices > 0) {
    merged.setIndex(new THREE.BufferAttribute(mergedIndices, 1));
  }

  return merged;
}

/**
 * Builds the complete 3D models for Initial letter and Composed Name with interlocking fit.
 */
export function buildInterlockGeometries(
  config: InterlockModelConfig,
  fontInitial: Font,
  fontName: Font
): GeneratedModelData {
  const initialChar = (config.initialLetter || 'V').trim().toUpperCase().charAt(0) || 'V';
  const targetInitialHeight = Math.max(20, config.initialSize); // e.g. 215 mm
  const initialThick = Math.max(4, config.initialThickness); // e.g. 19 mm
  const depth = Math.min(config.encaixeDepth, initialThick - 2); // e.g. 4.5 mm
  const baseThick = initialThick - depth; // e.g. 14.5 mm

  // 1. Generate Initial Letter Path at raw scale 100
  const rawInitialPath = fontInitial.getPath(initialChar, 0, 0, 100);
  const rawInitialBounding = rawInitialPath.getBoundingBox();
  const rawH = Math.max(1, rawInitialBounding.y2 - rawInitialBounding.y1);
  const scaleInitial = targetInitialHeight / rawH;

  // Generate scaled path centered at (0, 0)
  const initialPath = fontInitial.getPath(initialChar, 0, 0, 100 * scaleInitial);
  const scaledBounding = initialPath.getBoundingBox();
  const centerX = (scaledBounding.x1 + scaledBounding.x2) / 2;
  const centerY = (scaledBounding.y1 + scaledBounding.y2) / 2;

  // Offset commands to center initial at (0, 0)
  for (const cmd of initialPath.commands) {
    if (cmd.type !== 'Z') {
      cmd.x -= centerX;
      if ('x1' in cmd && cmd.x1 !== undefined) cmd.x1 -= centerX;
      if ('x2' in cmd && cmd.x2 !== undefined) cmd.x2 -= centerX;
      // Keep Y centered
      cmd.y -= centerY;
      if ('y1' in cmd && cmd.y1 !== undefined) cmd.y1 -= centerY;
      if ('y2' in cmd && cmd.y2 !== undefined) cmd.y2 -= centerY;
    }
  }

  // 2. Build Name Text Geometries
  const nameLine1 = (config.nameLine1 || 'Victor').trim();
  const nameLine2 = config.isCompoundName ? (config.nameLine2 || 'Hugo').trim() : '';
  const targetNameSize = Math.max(10, config.nameSize); // e.g. 46 mm
  const nameThick = Math.max(2, config.nameThickness); // e.g. 8 mm

  // Raw measurement for Line 1
  const rawPath1 = fontName.getPath(nameLine1, 0, 0, 100);
  const bb1 = rawPath1.getBoundingBox();
  const rawNameH = Math.max(1, bb1.y2 - bb1.y1);
  const scaleName = targetNameSize / rawNameH;
  const actualFontSize = 100 * scaleName;

  // Line 1 scaled path
  const path1 = fontName.getPath(nameLine1, 0, 0, actualFontSize);
  const box1 = path1.getBoundingBox();
  const w1 = box1.x2 - box1.x1;
  const h1 = box1.y2 - box1.y1;

  // Center line 1 horizontally at 0
  const l1CenterX = (box1.x1 + box1.x2) / 2;
  const l1CenterY = (box1.y1 + box1.y2) / 2;

  // Line 2
  let path2: Path | null = null;
  let w2 = 0;
  let h2 = 0;
  let lineSpacingOffset = 0;

  if (config.isCompoundName && nameLine2.length > 0) {
    path2 = fontName.getPath(nameLine2, 0, 0, actualFontSize);
    const box2 = path2.getBoundingBox();
    w2 = box2.x2 - box2.x1;
    h2 = box2.y2 - box2.y1;
    lineSpacingOffset = targetNameSize * config.lineSpacing;
  }

  // Position lines relative to each other:
  // If compound, Line 1 is on top (Y > 0), Line 2 on bottom (Y < 0) with line2OffsetX
  const totalNameHeight = config.isCompoundName && nameLine2.length > 0 ? h1 + lineSpacingOffset : h1;
  const halfTotalH = totalNameHeight / 2;

  const yLine1 = config.isCompoundName && nameLine2.length > 0 ? halfTotalH - h1 / 2 : 0;
  const yLine2 = config.isCompoundName && nameLine2.length > 0 ? yLine1 - lineSpacingOffset : 0;
  const xLine2 = config.isCompoundName && nameLine2.length > 0 ? config.line2OffsetX : 0;

  // Adjust Line 1 commands
  for (const cmd of path1.commands) {
    if (cmd.type !== 'Z') {
      cmd.x -= l1CenterX;
      if ('x1' in cmd && cmd.x1 !== undefined) cmd.x1 -= l1CenterX;
      if ('x2' in cmd && cmd.x2 !== undefined) cmd.x2 -= l1CenterX;
      cmd.y = cmd.y - l1CenterY + yLine1;
      if ('y1' in cmd && cmd.y1 !== undefined) cmd.y1 = cmd.y1 - l1CenterY + yLine1;
      if ('y2' in cmd && cmd.y2 !== undefined) cmd.y2 = cmd.y2 - l1CenterY + yLine1;
    }
  }

  // Adjust Line 2 commands if exists
  if (path2) {
    const box2 = path2.getBoundingBox();
    const l2CenterX = (box2.x1 + box2.x2) / 2;
    const l2CenterY = (box2.y1 + box2.y2) / 2;

    for (const cmd of path2.commands) {
      if (cmd.type !== 'Z') {
        cmd.x = cmd.x - l2CenterX + xLine2;
        if ('x1' in cmd && cmd.x1 !== undefined) cmd.x1 = cmd.x1 - l2CenterX + xLine2;
        if ('x2' in cmd && cmd.x2 !== undefined) cmd.x2 = cmd.x2 - l2CenterX + xLine2;
        cmd.y = cmd.y - l2CenterY + yLine2;
        if ('y1' in cmd && cmd.y1 !== undefined) cmd.y1 = cmd.y1 - l2CenterY + yLine2;
        if ('y2' in cmd && cmd.y2 !== undefined) cmd.y2 = cmd.y2 - l2CenterY + yLine2;
      }
    }
  }

  // Calculate overall bounds of the name text
  let minNameX = Infinity;
  let maxNameX = -Infinity;
  let minNameY = Infinity;
  let maxNameY = -Infinity;

  for (const cmd of path1.commands) {
    if (cmd.type !== 'Z') {
      minNameX = Math.min(minNameX, cmd.x);
      maxNameX = Math.max(maxNameX, cmd.x);
      minNameY = Math.min(minNameY, cmd.y);
      maxNameY = Math.max(maxNameY, cmd.y);
    }
  }

  if (path2) {
    for (const cmd of path2.commands) {
      if (cmd.type !== 'Z') {
        minNameX = Math.min(minNameX, cmd.x);
        maxNameX = Math.max(maxNameX, cmd.x);
        minNameY = Math.min(minNameY, cmd.y);
        maxNameY = Math.max(maxNameY, cmd.y);
      }
    }
  }

  const nameW = maxNameX - minNameX;
  const nameH = maxNameY - minNameY;

  // 3. Name Text Geometry (ONLY the silhouette of the text - NO square box)
  const shapes1 = opentypePathToShapes(path1);
  const shapes2 = path2 ? opentypePathToShapes(path2) : [];
  const allNameShapes = [...shapes1, ...shapes2];

  const lettersGeom = new THREE.ExtrudeGeometry(allNameShapes, {
    depth: nameThick,
    bevelEnabled: true,
    bevelThickness: 0.4,
    bevelSize: 0.3,
    bevelSegments: 2,
  });

  const nameGeomList: THREE.BufferGeometry[] = [lettersGeom];

  // Optional: subtle internal connector rail at base of letters (only if user chose 'connected')
  if (config.nameSilhouetteStyle === 'connected') {
    const barHeight = 2.5;
    const barDepth = Math.max(1.5, depth - 0.8);
    const bar1Shape = createRoundedRectShape(box1.x1 - l1CenterX, yLine1 - barHeight / 2, w1, barHeight, 1);
    const bar1Geom = new THREE.ExtrudeGeometry(bar1Shape, { depth: barDepth, bevelEnabled: false });
    nameGeomList.push(bar1Geom);

    if (path2) {
      const box2 = path2.getBoundingBox();
      const bar2Shape = createRoundedRectShape(
        box2.x1 - ((box2.x1 + box2.x2) / 2) + xLine2,
        yLine2 - barHeight / 2,
        w2,
        barHeight,
        1
      );
      const bar2Geom = new THREE.ExtrudeGeometry(bar2Shape, { depth: barDepth, bevelEnabled: false });
      nameGeomList.push(bar2Geom);
    }
  }

  const rawNameGeometry = mergeGeometries(nameGeomList);
  rawNameGeometry.computeVertexNormals();

  // Position Name in Assembled space:
  // In the Initial letter, the pocket is positioned at:
  // X = config.posX, Y = config.posY, Z = baseThick
  const assembledNameGeometry = rawNameGeometry.clone();
  assembledNameGeometry.translate(config.posX, config.posY, baseThick);

  // 4. Initial Letter Geometry with Carved Pocket Matching the Exact Text Silhouette
  const initialShapesBase = opentypePathToShapes(initialPath);

  // Full Initial Letter
  const initialFullGeom = new THREE.ExtrudeGeometry(initialShapesBase, {
    depth: initialThick,
    bevelEnabled: true,
    bevelThickness: 0.5,
    bevelSize: 0.4,
    bevelSegments: 2,
  });

  // Pocket Cutter: Exact silhouette of the text, expanded slightly by tolerance and placed at (posX, posY, baseThick)
  const cutterShapes = [...shapes1, ...shapes2];
  const cutterGeom = new THREE.ExtrudeGeometry(cutterShapes, {
    depth: depth + 3, // slightly deeper so it breaks through the top surface cleanly
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: Math.max(0.04, config.tolerance),
    bevelSegments: 1,
  });
  cutterGeom.translate(config.posX, config.posY, baseThick);

  // Pocket preview geometry (used in exploded view and pocket outline)
  const pocketGeom = cutterGeom.clone();

  let initialGeometry: THREE.BufferGeometry;
  try {
    const evaluator = new Evaluator();
    evaluator.useGroups = false;

    const initialBrush = new Brush(initialFullGeom);
    initialBrush.updateMatrixWorld();

    const cutterBrush = new Brush(cutterGeom);
    cutterBrush.updateMatrixWorld();

    const resultBrush = evaluator.evaluate(initialBrush, cutterBrush, SUBTRACTION);
    initialGeometry = cleanCsgGeometry(resultBrush.geometry);
  } catch (err) {
    console.warn('CSG subtraction error, using base geometry:', err);
    initialGeometry = initialFullGeom;
  }

  // Compute Bounding Boxes & Dimensions
  initialGeometry.computeBoundingBox();
  assembledNameGeometry.computeBoundingBox();

  const initBox = initialGeometry.boundingBox || new THREE.Box3();
  const nameBox = assembledNameGeometry.boundingBox || new THREE.Box3();

  const totalMin = new THREE.Vector3().copy(initBox.min).min(nameBox.min);
  const totalMax = new THREE.Vector3().copy(initBox.max).max(nameBox.max);
  const totalSize = new THREE.Vector3().subVectors(totalMax, totalMin);

  // Estimated filament weight & print time:
  // PLA density ~1.24 g/cm3, 15% gyroid infill + 3 perimeters => effective density ~0.35 g/cm3
  const approxVolumeCm3 = ((totalSize.x * totalSize.y * totalSize.z) / 1000) * 0.28;
  const estimatedWeightGrams = Math.round(approxVolumeCm3 * 1.24);
  // Estimate ~20g per hour at standard 0.2mm Bambu/Prusa speeds
  const estimatedPrintTimeMinutes = Math.round((estimatedWeightGrams / 22) * 60) + 15;

  const dimensions: ModelDimensions = {
    x: Number(totalSize.x.toFixed(1)),
    y: Number(totalSize.y.toFixed(1)),
    z: Number(totalSize.z.toFixed(1)),
    initialX: Number((initBox.max.x - initBox.min.x).toFixed(1)),
    initialY: Number((initBox.max.y - initBox.min.y).toFixed(1)),
    initialZ: Number((initBox.max.z - initBox.min.z).toFixed(1)),
    nameX: Number((nameBox.max.x - nameBox.min.x).toFixed(1)),
    nameY: Number((nameBox.max.y - nameBox.min.y).toFixed(1)),
    nameZ: Number((nameBox.max.z - nameBox.min.z).toFixed(1)),
    estimatedWeightGrams,
    estimatedPrintTimeMinutes,
  };

  return {
    initialGeometry,
    nameGeometry: rawNameGeometry,
    pocketGeometry: pocketGeom,
    dimensions,
    initialBounds: {
      min: initBox.min,
      max: initBox.max,
      size: new THREE.Vector3().subVectors(initBox.max, initBox.min),
    },
    nameBounds: {
      min: nameBox.min,
      max: nameBox.max,
      size: new THREE.Vector3().subVectors(nameBox.max, nameBox.min),
    },
    pocketBounds: {
      x: config.posX + minNameX - config.tolerance,
      y: config.posY + minNameY - config.tolerance,
      width: nameW + config.tolerance * 2,
      height: nameH + config.tolerance * 2,
      depth,
    },
  };
}
