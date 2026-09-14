import * as THREE from 'three';
import { SVGLoader } from 'three/examples/jsm/loaders/SVGLoader.js';
import { MedalArtLayer } from '../types/medal';

/**
 * Parses SVG string, normalizes bounding box, centers at (0,0),
 * scales according to target inner diameter and artScalePercent,
 * and extrudes each colored shape group into 3D BufferGeometries.
 */
export function parseSvgToArtLayers(
  svgString: string,
  targetInnerDiameter: number,
  artReliefHeight: number,
  artScalePercent: number,
  fallbackColor: string,
  baseThickness: number,
  artOffsetX: number = 0,
  artOffsetY: number = 0
): MedalArtLayer[] {
  const loader = new SVGLoader();
  const svgData = loader.parse(svgString);

  if (!svgData.paths || svgData.paths.length === 0) {
    return [];
  }

  // 1. Group shapes by fill color
  const colorMap = new Map<string, THREE.Shape[]>();
  let minX = Infinity;
  let maxX = -Infinity;
  let minY = Infinity;
  let maxY = -Infinity;

  for (const path of svgData.paths) {
    let hexColor = fallbackColor;
    const style = (path.userData as Record<string, any> | undefined)?.style;
    if (style && typeof style.fill === 'string' && style.fill !== 'none') {
      const fill: string = style.fill;
      if (fill.startsWith('#')) {
        hexColor = fill;
      } else if (fill.startsWith('rgb')) {
        // RGB parser
        const match = fill.match(/\d+/g);
        if (match && match.length >= 3) {
          const r = parseInt(match[0], 10).toString(16).padStart(2, '0');
          const g = parseInt(match[1], 10).toString(16).padStart(2, '0');
          const b = parseInt(match[2], 10).toString(16).padStart(2, '0');
          hexColor = `#${r}${g}${b}`;
        }
      }
    } else if (path.color && typeof path.color.getHexString === 'function') {
      hexColor = `#${path.color.getHexString()}`;
    }

    const shapes = SVGLoader.createShapes(path);
    if (!shapes || shapes.length === 0) continue;

    if (!colorMap.has(hexColor)) {
      colorMap.set(hexColor, []);
    }
    const targetShapes = colorMap.get(hexColor)!;

    for (const shape of shapes) {
      targetShapes.push(shape);

      // Measure bounding box
      const points = shape.getPoints();
      for (const p of points) {
        minX = Math.min(minX, p.x);
        maxX = Math.max(maxX, p.x);
        minY = Math.min(minY, p.y);
        maxY = Math.max(maxY, p.y);
      }
    }
  }

  if (minX === Infinity || maxX === -Infinity) {
    return [];
  }

  const rawWidth = Math.max(1, maxX - minX);
  const rawHeight = Math.max(1, maxY - minY);
  const centerX = (minX + maxX) / 2;
  const centerY = (minY + maxY) / 2;

  // Maximum dimension should fit nicely within inner disk (with some breathing room, ~80%)
  const maxRawDim = Math.max(rawWidth, rawHeight);
  const targetAreaDim = targetInnerDiameter * 0.78 * (artScalePercent / 100);
  const scale = targetAreaDim / maxRawDim;

  const layers: MedalArtLayer[] = [];

  for (const [color, shapes] of colorMap.entries()) {
    if (shapes.length === 0) continue;

    // Transform shapes: center around (0,0), invert Y (SVGs have Y pointing downwards), scale
    const transformedShapes: THREE.Shape[] = shapes.map(origShape => {
      const newShape = new THREE.Shape();
      const origPoints = origShape.getPoints();
      if (origPoints.length === 0) return origShape;

      const transformPoint = (p: THREE.Vector2) => {
        // SVG Y is inverted relative to Three.js coordinate system
        const nx = (p.x - centerX) * scale + artOffsetX;
        const ny = -(p.y - centerY) * scale + artOffsetY;
        return new THREE.Vector2(nx, ny);
      };

      const start = transformPoint(origPoints[0]);
      newShape.moveTo(start.x, start.y);

      for (let i = 1; i < origPoints.length; i++) {
        const pt = transformPoint(origPoints[i]);
        newShape.lineTo(pt.x, pt.y);
      }

      // Handle holes in shape
      if (origShape.holes && origShape.holes.length > 0) {
        newShape.holes = origShape.holes.map(holePath => {
          const newHole = new THREE.Path();
          const holePts = holePath.getPoints();
          if (holePts.length > 0) {
            const hStart = transformPoint(holePts[0]);
            newHole.moveTo(hStart.x, hStart.y);
            for (let j = 1; j < holePts.length; j++) {
              const hPt = transformPoint(holePts[j]);
              newHole.lineTo(hPt.x, hPt.y);
            }
          }
          return newHole;
        });
      }

      return newShape;
    });

    const extrudeSettings: THREE.ExtrudeGeometryOptions = {
      depth: artReliefHeight,
      bevelEnabled: true,
      bevelThickness: Math.min(0.25, artReliefHeight * 0.2),
      bevelSize: 0.15,
      bevelSegments: 2,
    };

    const geom = new THREE.ExtrudeGeometry(transformedShapes, extrudeSettings);
    // Position on top of medal base
    geom.translate(0, 0, baseThickness);
    geom.computeVertexNormals();
    geom.computeBoundingBox();

    layers.push({
      geometry: geom,
      color,
    });
  }

  return layers;
}
