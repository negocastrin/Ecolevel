import { useEffect, useRef } from "react";
import type { VillageStage } from "@/lib/game";

const WIDTH = 160;
const HEIGHT = 112;

type Point = [number, number];
type House = [number, number, number];
type Stage = { houses: House[]; trees: Point[]; bare: Point[]; crops: Point[]; gardens: Point[]; flowers: number; pond: number; bridge: number; mill: number; solar: number };

const STAGES: Record<VillageStage, Stage> = {
  1: { houses: [[16,34,1],[58,28,1]], trees: [[6,8],[34,10],[96,10],[100,82],[8,88]], bare: [[70,80],[90,94]], crops: [], gardens: [], flowers: 12, pond: 0, bridge: 0, mill: 0, solar: 0 },
  2: { houses: [[16,34,1],[58,28,1],[76,74,1],[12,74,1]], trees: [[6,8],[34,10],[96,10],[100,82],[8,88],[44,86],[72,8],[108,28],[26,100],[96,100]], bare: [], crops: [[60,94],[92,92]], gardens: [[40,52],[84,40]], flowers: 34, pond: 0, bridge: 1, mill: 0, solar: 0 },
  3: { houses: [[16,34,1],[58,24,2],[84,76,1],[12,74,1],[34,76,1],[100,40,1]], trees: [[6,8],[34,10],[96,6],[104,98],[8,92],[48,98],[76,8],[110,26],[26,102],[2,50],[22,56],[96,58],[70,100],[112,8],[88,100],[2,106]], bare: [], crops: [[56,86],[74,92],[90,100]], gardens: [[40,52],[84,40],[36,60]], flowers: 70, pond: 1, bridge: 1, mill: 1, solar: 1 },
};

function seeded(seed: number) {
  return () => (seed = seed * 16807 % 2147483647) / 2147483647;
}

function palette(canvas: HTMLCanvasElement) {
  const styles = getComputedStyle(canvas);
  const get = (name: string) => styles.getPropertyValue(`--village-${name}`).trim();
  return {
    grass: get("grass"), grassDark: get("grass-dark"), forest: get("forest"), leaf: get("leaf"), leafLight: get("leaf-light"),
    water: get("water"), waterDark: get("water-dark"), waterLight: get("water-light"), path: get("path"), pathDark: get("path-dark"),
    wall: get("wall"), roof: get("roof"), roofDark: get("roof-dark"), wood: get("wood"), door: get("door"), window: get("window"),
    soil: get("soil"), crop: get("crop"), solar: get("solar"), shadow: get("shadow"),
    flowers: [get("flower-yellow"), get("white"), get("flower-pink"), get("flower-purple")],
  };
}

type Palette = ReturnType<typeof palette>;

function draw(canvas: HTMLCanvasElement, stage: VillageStage, time: number, colors: Palette) {
  const context = canvas.getContext("2d");
  if (!context) return;
  const rect = (x: number, y: number, width: number, height: number, color: string) => {
    context.fillStyle = color;
    context.fillRect(Math.floor(x), Math.floor(y), width, height);
  };
  const config = STAGES[stage];
  const random = seeded(42);
  rect(0, 0, WIDTH, HEIGHT, colors.grass);
  for (let index = 0; index < 260; index += 1) rect(random() * WIDTH, random() * HEIGHT, 2, 1, random() < 0.5 ? colors.grassDark : colors.leafLight);
  const riverX = (y: number) => 118 + Math.round(4 * Math.sin(y / 12));
  for (let y = 0; y < HEIGHT; y += 1) {
    rect(riverX(y), y, 14, 1, colors.water);
    rect(riverX(y) - 1, y, 1, 1, colors.forest);
    rect(riverX(y) + 14, y, 1, 1, colors.forest);
  }
  for (let index = 0; index < 18; index += 1) {
    const y = (index * 7 + Math.floor(time / 400)) % HEIGHT;
    rect(riverX(y) + 3 + index * 5 % 8, y, 3, 1, colors.waterLight);
  }
  rect(0, 62, riverX(62), 7, colors.path);
  rect(0, 68, riverX(68), 1, colors.pathDark);
  rect(40, 40, 7, 72, colors.path);
  rect(46, 40, 1, 72, colors.pathDark);
  if (config.bridge) {
    rect(riverX(65) - 3, 60, 20, 11, colors.wood);
    for (let index = 0; index < 20; index += 3) rect(riverX(65) - 3 + index, 60, 1, 11, colors.door);
    rect(riverX(65) - 3, 60, 20, 1, colors.forest);
    rect(riverX(65) - 3, 70, 20, 1, colors.forest);
  }
  if (config.pond) {
    rect(64, 88, 26, 14, colors.forest);
    rect(65, 89, 24, 12, colors.waterDark);
    rect(67, 90, 20, 10, colors.water);
    rect(72 + Math.floor(time / 500) % 3, 94, 4, 1, colors.waterLight);
    rect(80, 96, 3, 2, colors.leaf);
  }
  config.bare.forEach(([x, y]) => {
    rect(x, y, 16, 10, colors.soil);
    rect(x + 2, y + 2, 3, 1, colors.pathDark);
    rect(x + 9, y + 6, 4, 1, colors.pathDark);
  });
  config.gardens.forEach(([x, y]) => {
    rect(x, y, 18, 12, colors.soil);
    for (let index = 0; index < 4; index += 1) {
      rect(x + 2 + index * 4, y + 2, 2, 3, colors.leaf);
      rect(x + 2 + index * 4, y + 7, 2, 3, colors.leaf);
      rect(x + 2 + index * 4, y + 1, 2, 1, colors.flowers[(index + x) % 4] ?? colors.wall);
    }
    rect(x - 1, y - 1, 20, 1, colors.wood);
    rect(x - 1, y + 12, 20, 1, colors.wood);
  });
  config.crops.forEach(([x, y]) => {
    rect(x, y, 22, 10, colors.soil);
    for (let index = 0; index < 22; index += 4) {
      rect(x + index, y + 1, 2, 8, colors.crop);
      rect(x + index, y, 2, 1, colors.leaf);
    }
  });
  const house = (x: number, y: number, big: boolean) => {
    const width = big ? 30 : 20;
    const height = big ? 18 : 12;
    rect(x + 1, y + height + 6, width, 2, colors.shadow);
    rect(x, y + 6, width, height, colors.wall);
    rect(x, y + 6, width, 1, colors.pathDark);
    rect(x, y + height + 5, width, 1, colors.pathDark);
    for (let index = 0; index < 7; index += 1) rect(x - 2 + index, y + 6 - index, width + 4 - 2 * index, 1, colors.roof);
    rect(x - 2, y + 5, width + 4, 1, colors.roofDark);
    rect(x + width / 2 - 2, y + height, 5, 6, colors.door);
    rect(x + 3, y + 9, 4, 4, colors.window);
    rect(x + width - (big ? 7 : 6), y + 9, big ? 4 : 3, 4, colors.window);
    if (config.solar) {
      rect(x + 4, y + 1, 6, 3, colors.solar);
      rect(x + 11, y + 1, 6, 3, colors.solar);
    }
    rect(x + width - 6, y - 2, 3, 5, colors.wood);
  };
  const tree = (x: number, y: number) => {
    rect(x + 1, y + 15, 12, 2, colors.shadow);
    rect(x + 5, y + 8, 3, 8, colors.wood);
    rect(x + 2, y + 1, 10, 9, colors.forest);
    rect(x, y + 4, 14, 5, colors.forest);
    rect(x + 3, y + 2, 8, 6, colors.leaf);
    rect(x + 5, y + 3, 3, 2, colors.leafLight);
    if (stage === 3) {
      rect(x + 3, y + 6, 1, 1, colors.flowers[2] ?? colors.wall);
      rect(x + 9, y + 4, 1, 1, colors.flowers[2] ?? colors.wall);
    }
  };
  const mill = (x: number, y: number) => {
    rect(x + 3, y + 12, 8, 14, colors.wall);
    rect(x + 2, y + 8, 10, 4, colors.roof);
    rect(x + 5, y + 20, 3, 6, colors.door);
    const phase = Math.floor(time / 250) % 2;
    rect(x + 6, y - 6, 2, 16, colors.wood);
    rect(x - 2, y + 7, 16, 2, phase ? colors.wood : colors.door);
    rect(x + 6, y + 7, 2, 2, colors.pathDark);
  };
  const objects: [number, () => void][] = [];
  config.houses.forEach(([x, y, size]) => objects.push([y + 22, () => house(x, y, size === 2)]));
  config.trees.forEach(([x, y]) => objects.push([y + 16, () => tree(x, y)]));
  if (config.mill) objects.push([46, () => mill(140, 20)]);
  objects.sort((a, b) => a[0] - b[0]).forEach(([, paint]) => paint());
  const flowerRandom = seeded(7);
  for (let index = 0; index < config.flowers; index += 1) {
    const x = Math.floor(flowerRandom() * (riverX(40) - 6));
    const y = Math.floor(flowerRandom() * (HEIGHT - 4));
    if ((y > 60 && y < 70) || (x > 38 && x < 48 && y > 38)) continue;
    rect(x, y, 2, 2, colors.flowers[index % 4] ?? colors.wall);
    rect(x, y + 2, 1, 1, colors.forest);
  }
  if (stage === 3) {
    rect(48, 54, 10, 6, colors.pathDark);
    rect(50, 50, 6, 6, colors.water);
    rect(52, 46 + Math.floor(time / 200) % 2, 2, 4, colors.waterLight);
  }
}

export function VillageCanvas({ stage }: { stage: VillageStage }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    if (!canvas) return;
    canvas.width = WIDTH;
    canvas.height = HEIGHT;
    const colors = palette(canvas);
    let frame = 0;
    let last = 0;
    const loop = (time: number) => {
      if (time - last > 120) {
        draw(canvas, stage, time, colors);
        last = time;
      }
      frame = requestAnimationFrame(loop);
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) draw(canvas, stage, 0, colors);
    else frame = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(frame);
  }, [stage]);
  return <canvas ref={ref} className="village-canvas" role="img" aria-label={`Vila sustentável em pixel art, etapa ${stage}`} />;
}
