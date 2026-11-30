import sharp from "sharp";
import { env } from "../config";
import { fail } from "./errors";
import { M } from "@vnwatch/shared";

export type Feature = {
  phienBan: number;
  bo: "mau-hash" | "clip";
  vector: number[];
  kichThuoc: number[];
};
export interface FeatureExtractor {
  tinhDacTrungAnh(source: Buffer, kiemTra?: boolean): Promise<Feature>;
}
const normalize = (values: number[]) => {
  const length = Math.hypot(...values) || 1;
  return values.map((v) => v / length);
};
class MauHash implements FeatureExtractor {
  async tinhDacTrungAnh(source: Buffer, kiemTra = false): Promise<Feature> {
    const image = sharp(source, {
      limitInputPixels: 20_000_000,
      failOn: "error",
    })
      .rotate()
      .flatten({ background: "#fff" });
    const meta = await image.metadata();
    if (
      !["jpeg", "png", "webp"].includes(meta.format ?? "") ||
      !meta.width ||
      !meta.height ||
      Math.min(meta.width, meta.height) < 48
    )
      return fail(422, "ANH_LOI", M.ANH_LOI);
    const pixels = await image
      .clone()
      .resize(48, 48, { fit: "cover" })
      .toColourspace("srgb")
      .raw()
      .toBuffer();
    const intensity = new Float32Array(48 * 48);
    const histogram = new Array<number>(25).fill(0);
    let clipped = 0;
    for (let i = 0; i < intensity.length; i++) {
      const [r, g, b] = pixels.subarray(i * 3, i * 3 + 3);
      const max = Math.max(r, g, b),
        min = Math.min(r, g, b),
        delta = max - min;
      intensity[i] = 0.299 * r + 0.587 * g + 0.114 * b;
      if (max < 12 || min > 247) clipped++;
      if (i % 48 < 9 || i % 48 >= 39) continue;
      let bin = 0;
      if (delta < 18) bin = Math.floor(max / 64);
      else {
        const hue =
          max === r
            ? (g - b) / delta
            : max === g
              ? 2 + (b - r) / delta
              : 4 + (r - g) / delta;
        bin = 4 + Math.floor(((hue + 6) % 6) * 3) * 1;
        if (max < 90) bin = 22;
        if (delta / max < 0.24) bin = 23;
      }
      histogram[bin]++;
    }
    let laplacian = 0,
      edges = 0;
    for (let i = 49; i < intensity.length - 49; i++) {
      if (i % 48 === 0 || i % 48 === 47) continue;
      const difference =
        4 * intensity[i] -
        intensity[i - 1] -
        intensity[i + 1] -
        intensity[i - 48] -
        intensity[i + 48];
      laplacian += difference * difference;
      if (
        Math.hypot(
          intensity[i + 1] - intensity[i - 1],
          intensity[i + 48] - intensity[i - 48],
        ) > 45
      )
        edges++;
    }
    if (
      kiemTra &&
      (laplacian / intensity.length < 35 || clipped / intensity.length > 0.97)
    )
      return fail(422, "ANH_LOI", M.ANH_LOI);
    const gray = await image
      .clone()
      .resize(9, 8, { fit: "cover" })
      .grayscale()
      .raw()
      .toBuffer();
    const hash = Array.from({ length: 64 }, (_, i) =>
      gray[Math.floor(i / 8) * 9 + (i % 8)] >
      gray[Math.floor(i / 8) * 9 + (i % 8) + 1]
        ? 0.082
        : -0.082,
    );
    const vector = normalize([
      ...normalize(histogram),
      ...hash,
      (edges / intensity.length) * 0.65,
    ]);
    return {
      phienBan: 1,
      bo: "mau-hash",
      vector,
      kichThuoc: [meta.width, meta.height],
    };
  }
}

class Clip implements FeatureExtractor {
  private loader?: Promise<{
    image: (
      input: unknown,
      options: unknown,
    ) => Promise<{ data: Iterable<number> }>;
    raw: (url: string) => Promise<unknown>;
  }>;
  async tinhDacTrungAnh(source: Buffer, kiemTra = false): Promise<Feature> {
    const local = await new MauHash().tinhDacTrungAnh(source, kiemTra);
    this.loader ??= (async () => {
      const packageName = "@xenova/transformers";
      const library = await import(packageName);
      return {
        image: await library.pipeline(
          "image-feature-extraction",
          "Xenova/clip-vit-base-patch32",
        ),
        raw: (url: string) => library.RawImage.read(url),
      };
    })();
    const { image, raw } = await this.loader;
    const png = await sharp(source)
      .rotate()
      .resize(512, 512, { fit: "inside" })
      .png()
      .toBuffer();
    const result = await image(
      await raw(`data:image/png;base64,${png.toString("base64")}`),
      { pooling: "mean", normalize: true },
    );
    return { ...local, bo: "clip", vector: normalize(Array.from(result.data)) };
  }
}
export const featureExtractor: FeatureExtractor =
  env.VISUAL_SEARCH_MODE === "clip" ? new Clip() : new MauHash();
export function similarity(a: Feature, b: Feature) {
  if (
    a.bo !== b.bo ||
    a.phienBan !== b.phienBan ||
    a.vector.length !== b.vector.length
  )
    return 0;
  if (a.bo === "mau-hash") {
    // Thành phần màu không được quyết định kết quả khi cấu trúc ảnh khác nhau.
    const shape = a.vector.slice(25, 89);
    const same = shape.filter(
      (value, index) => Math.sign(value) === Math.sign(b.vector[index + 25]),
    ).length;
    if (same < 48) return 0;
  }
  return a.vector.reduce((sum, v, i) => sum + v * b.vector[i], 0);
}

export async function optimizeImage(bytes: Buffer) {
  const src = sharp(bytes, { limitInputPixels: 20_000_000, failOn: "error" });
  const { format } = await src.metadata();
  if (!["jpeg", "png", "webp"].includes(format ?? ""))
    return fail(422, "ANH_LOI", M.ANH_LOI);
  let data = await src
    .rotate()
    .resize(1000, 1000, { fit: "inside", withoutEnlargement: true })
    .webp({ quality: 84 })
    .toBuffer();
  if (data.length >= 500_000)
    data = await sharp(data)
      .resize(720, 720, { fit: "inside" })
      .webp({ quality: 72 })
      .toBuffer();
  if (data.length >= 500_000) return fail(422, "ANH_LOI", M.ANH_LOI);
  return data;
}
