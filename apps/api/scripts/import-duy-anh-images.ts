import { createHash, randomUUID } from "node:crypto";
import { mkdir, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import type { Prisma } from "@prisma/client";
import { db, transaction } from "../src/db";
import { storage } from "../src/config";
import { featureExtractor, optimizeImage } from "../src/services/visual";

const origin = "https://donghoduyanh.com";
const minimumImages = 5;
const normalize = (value: string) =>
  value
    .normalize("NFD")
    .replace(/\p{M}/gu, "")
    .toLowerCase()
    .replace(/[^a-z0-9]/g, "");

async function download(url: string) {
  if (new URL(url).origin !== origin)
    throw new Error("Nguồn ảnh không hợp lệ.");
  const response = await fetch(url, {
    redirect: "error",
    signal: AbortSignal.timeout(20_000),
  });
  if (!response.ok) throw new Error(`HTTP ${response.status}`);
  return response;
}

function productImages(html: string, reference: string): string[] | undefined {
  for (const match of html.matchAll(
    /<script\b[^>]*type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi,
  )) {
    try {
      const data = JSON.parse(match[1]);
      const items = Array.isArray(data["@graph"]) ? data["@graph"] : [data];
      for (const item of items) {
        if (
          item?.["@type"] !== "Product" ||
          typeof item.sku !== "string" ||
          normalize(item.sku) !== normalize(reference)
        )
          continue;
        const images: unknown[] = Array.isArray(item.image)
          ? item.image
          : [item.image];
        return [
          ...new Set<string>(
            images.filter(
              (url): url is string =>
                typeof url === "string" &&
                url.startsWith(`${origin}/images/products/`),
            ),
          ),
        ];
      }
    } catch (error) {
      if (!(error instanceof SyntaxError)) throw error;
    }
  }
  return undefined;
}

async function main() {
  const products = await db.sanpham.findMany({
    select: { MaSP: true, ThongSoChiTiet: true },
    orderBy: { MaSP: "asc" },
  });
  const xml = await (await download(`${origin}/sitemap_product.xml`)).text();
  const pages = Array.from(xml.matchAll(/<loc>([^<]+)<\/loc>/g), ([, url]) => ({
    url,
    key: normalize(new URL(url).pathname.replace(/-d\d+\.html$/, "")),
  }));

  let imported = 0;
  let alreadyImported = 0;
  let withoutReference = 0;
  let failed = 0;
  for (let index = 0; index < products.length; index += 4) {
    await Promise.all(
      products.slice(index, index + 4).map(async (product) => {
        const { MaSP, ThongSoChiTiet } = product;
        if (
          !ThongSoChiTiet ||
          typeof ThongSoChiTiet !== "object" ||
          Array.isArray(ThongSoChiTiet) ||
          typeof ThongSoChiTiet.maSanPham !== "string"
        ) {
          withoutReference++;
          return;
        }
        const details = ThongSoChiTiet as Prisma.InputJsonObject;
        if (details.nguonAnh === origin) {
          alreadyImported++;
          return;
        }
        const reference = ThongSoChiTiet.maSanPham;
        try {
          if (!/^[a-z0-9-]+$/i.test(MaSP))
            throw new Error("Mã nội bộ không hợp lệ.");
          const key = normalize(reference);
          if (key.length < 3) throw new Error("Mã mẫu không hợp lệ.");
          const candidates = pages
            .filter((page) => page.key.includes(key))
            .sort(
              (a, b) =>
                Number(b.key.endsWith(key)) - Number(a.key.endsWith(key)),
            );
          let urls: string[] | undefined;
          for (const page of candidates) {
            urls = productImages(
              await (await download(page.url)).text(),
              reference,
            );
            if (urls?.length) break;
          }
          if (!urls?.length)
            throw new Error("Không tìm thấy trang có mã mẫu khớp.");
          const images: Prisma.hinhanhsanphamCreateManyInput[] = [];
          const files = new Map<string, Buffer>();
          const hashes = new Set<string>();
          const dir = join(storage, "uploads/products", MaSP);
          for (const url of urls) {
            try {
              const bytes = await optimizeImage(
                Buffer.from(await (await download(url)).arrayBuffer()),
              );
              const hash = createHash("sha256").update(bytes).digest("hex");
              if (hashes.has(hash)) continue;
              const name = `duy-anh-${hash}.webp`;
              const DacTrungAnh = await featureExtractor.tinhDacTrungAnh(bytes);
              files.set(name, bytes);
              hashes.add(hash);
              images.push({
                MaSP,
                DuongDan: `/uploads/products/${MaSP}/${name}`,
                ThuTu: images.length + 1,
                DacTrungAnh,
              });
            } catch (error) {
              console.warn(`${MaSP} ${url} ${String(error)}`);
            }
            if (images.length === minimumImages) break;
          }
          if (images.length < minimumImages)
            throw new Error(
              `Chỉ có ${images.length}/${minimumImages} ảnh nguồn hợp lệ.`,
            );

          await mkdir(dir, { recursive: true });
          for (const [name, bytes] of files) {
            const temporary = join(dir, `${name}.${randomUUID()}.tmp`);
            try {
              await writeFile(temporary, bytes);
              await rename(temporary, join(dir, name));
            } finally {
              await rm(temporary, { force: true });
            }
          }
          const updatedDetails: Record<
            string,
            Prisma.InputJsonValue | null | undefined
          > = { ...details, nguonAnh: origin };
          if (typeof details.anhMinhHoa === "string")
            updatedDetails.anhMinhHoa =
              "Giá tham khảo. Tồn kho phục vụ bản demo.";
          await transaction(async (tx) => {
            await tx.sanpham.update({
              where: { MaSP },
              data: {
                HinhAnh: images[0].DuongDan,
                ThongSoChiTiet: updatedDetails,
              },
            });
            await tx.hinhanhsanpham.deleteMany({ where: { MaSP } });
            await tx.hinhanhsanpham.createMany({
              data: images,
            });
          });
          imported++;
          console.log(`Đã nhập ${MaSP} ${reference} từ Duy Anh.`);
        } catch (error) {
          failed++;
          console.warn(`Bỏ qua ${MaSP} ${reference} ${String(error)}`);
        }
      }),
    );
  }
  console.log(
    `Đã nhập ${imported}/${products.length} sản phẩm. Đã nhập trước đó: ${alreadyImported}. Thiếu mã mẫu: ${withoutReference}. Bỏ qua sau đối chiếu: ${failed}.`,
  );
}

try {
  await main();
} finally {
  await db.$disconnect();
}
