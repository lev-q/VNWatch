import { createHash, randomUUID } from "node:crypto";
import { mkdir, readFile, rename, rm, writeFile } from "node:fs/promises";
import { join } from "node:path";
import mysql, { type RowDataPacket } from "mysql2/promise";
import sharp from "sharp";
import { PRODUCT } from "@vnwatch/shared";
import { db } from "../src/db";
import { env, root, storage } from "../src/config";
import { featureExtractor, optimizeImage } from "../src/services/visual";
import { catalogArt } from "./catalog-art";

const groups = {
  Nam: { name: "Đồng hồ Nam", prefix: "Đồng hồ nam", kind: "wrist" },
  Nữ: { name: "Đồng hồ Nữ", prefix: "Đồng hồ nữ", kind: "wrist" },
  Đôi: { name: "Đồng hồ Cặp đôi", prefix: "Đồng hồ đôi", kind: "pair" },
  "Treo tường": {
    name: "Đồng hồ Treo tường",
    prefix: "Đồng hồ treo tường",
    kind: "wall",
  },
  "Để bàn": { name: "Đồng hồ để bàn", prefix: "Đồng hồ để bàn", kind: "desk" },
  "Báo thức": {
    name: "Đồng hồ báo thức",
    prefix: "Đồng hồ báo thức",
    kind: "alarm",
  },
  "Trang sức": { name: "Trang sức", prefix: "Trang sức", kind: "jewelry" },
  "Dây đeo": { name: "Dây đeo đồng hồ", prefix: "Dây đeo", kind: "strap" },
} as const;
type Group = keyof typeof groups;

const countries: Record<string, string> = {
  "Daniel Wellington": "Thụy Điển",
  "Frederique Constant": "Thụy Sĩ",
  "Maurice Lacroix": "Thụy Sĩ",
  "Orient Star": "Nhật Bản",
  Longines: "Thụy Sĩ",
  Hamilton: "Thụy Sĩ",
  Tissot: "Thụy Sĩ",
  Rhythm: "Nhật Bản",
  Citizen: "Nhật Bản",
  Seiko: "Nhật Bản",
  Mido: "Thụy Sĩ",
  "ZRC-Rochet": "Pháp",
};

const movements: Record<string, string> = {
  AUTOMATIC: "Automatic",
  "AUTOMATIC COSC": "Automatic",
  QUARTZ: "Quartz",
  "QUARTZ CHRONOG": "Quartz",
  "HAND WINDING": "Lên cót tay",
  "ECO-DRIVE": "Solar",
  "QUARTZ SOLAR": "Solar",
};

async function readCatalog() {
  const raw = await readFile(
    join(root, "seed-assets/catalog-reference.txt"),
    "utf8",
  );
  let group: Group | undefined;
  return raw.split(/\r?\n/).flatMap((line) => {
    const row = line.trim();
    if (!row || row.startsWith("#")) return [];
    if (row.startsWith("[") && row.endsWith("]")) {
      const header = row.slice(1, -1);
      if (!Object.hasOwn(groups, header))
        throw new Error(`Nhóm sản phẩm không hợp lệ: ${header}`);
      group = header as Group;
      return [];
    }
    if (!group) throw new Error("Thiếu nhóm cho dòng catalog.");
    const [name, spec, list, sale = list] = row.split("~");
    const [motion, size] = spec.split("|");
    const brand = Object.keys(countries).find((candidate) =>
      name.includes(candidate),
    );
    const match = name.match(
      /([A-Z0-9.-]*\d[A-Z0-9.-]*)(?: và ([A-Z0-9.-]*\d[A-Z0-9.-]*))?$/,
    );
    if (
      !brand ||
      !match ||
      !/^\d+$/.test(list) ||
      !/^\d+$/.test(sale) ||
      Number(sale) > Number(list)
    )
      throw new Error(`Dữ liệu catalog không hợp lệ: ${row}`);
    const ref = match[0];
    const hash = createHash("sha256")
      .update(`${group}/${brand}/${ref}`)
      .digest("hex");
    return [
      {
        group,
        name,
        brand,
        ref,
        motion,
        size: size
          ?.toLowerCase()
          .replace(/(\d)(mm|cm)\b/g, "$1 $2")
          .replace(/ x /g, " × "),
        list: Number(list),
        sale: Number(sale),
        sku: `VN-${hash.slice(0, 12).toUpperCase()}`,
        visual: Number.parseInt(hash.slice(12, 18), 16),
      },
    ];
  });
}
type Entry = Awaited<ReturnType<typeof readCatalog>>[number];

async function findOrCreateCategory(
  name: string,
  parent: number | null,
  order: number,
) {
  const existing = await db.danhmuc.findFirst({
    where: { TenDM: name, MaDMCha: parent },
    orderBy: { MaDM: "asc" },
  });
  return (
    existing ??
    db.danhmuc.create({
      data: { TenDM: name, MaDMCha: parent, ThuTuHienThi: order },
    })
  );
}

async function createProduct(entry: Entry, category: number) {
  const { sku, brand, ref, visual, group, name, motion, size, list, sale } =
    entry;
  const { prefix, kind } = groups[group];
  const dir = join(storage, "uploads/products", sku);
  await mkdir(dir, { recursive: true });
  const images = await Promise.all(
    Array.from({ length: 5 }, async (_, index) => {
      const supplied = await readFile(
        join(root, "seed-assets/products", sku, `${index + 1}.jpg`),
      ).catch((error: NodeJS.ErrnoException) => {
        if (error.code === "ENOENT") return null;
        throw error;
      });
      const bytes = supplied
        ? await optimizeImage(supplied)
        : await sharp(
            Buffer.from(
              catalogArt(
                kind,
                visual,
                index,
                /\b(?:Bound|Fiaba|SWR\d|American Classic)\b/i.test(name),
              ),
            ),
          )
            .webp({ quality: 76 })
            .toBuffer();
      const filename = `${index + 1}.webp`;
      const temporary = join(dir, `${filename}.${randomUUID()}.tmp`);
      try {
        await writeFile(temporary, bytes);
        await rename(temporary, join(dir, filename));
      } finally {
        await rm(temporary, { force: true });
      }
      return {
        illustrated: supplied === null,
        DuongDan: `/uploads/products/${sku}/${filename}`,
        ThuTu: index + 1,
        DacTrungAnh: await featureExtractor.tinhDacTrungAnh(bytes),
      };
    }),
  );
  const gender =
    group === "Đôi" ? "Nam & Nữ" : kind === "wrist" ? group : undefined;
  await db.sanpham.create({
    data: {
      MaSP: sku,
      TenSP: `${prefix} ${name}`,
      ThuongHieu: brand,
      MaDM: category,
      KieuMay: movements[motion] ?? null,
      GiaGoc: list,
      GiaBan: sale,
      SoLuongTon: 5 + (visual % 14),
      TrangThai: PRODUCT.active,
      HinhAnh: images[0].DuongDan,
      ThongSoChiTiet: {
        maSanPham: ref,
        xuatXuThuongHieu: countries[brand],
        ...(gender ? { gioiTinh: gender } : {}),
        ...(size ? { duongKinhMat: size } : {}),
        ...(motion ? { boMay: motion } : {}),
        anhMinhHoa: images.some((image) => image.illustrated)
          ? "Ảnh minh họa. Giá và tồn kho phục vụ bản demo."
          : "Giá tham khảo. Tồn kho phục vụ bản demo.",
      },
      hinhanhsanpham: {
        create: images.map(({ DuongDan, ThuTu, DacTrungAnh }) => ({
          DuongDan,
          ThuTu,
          DacTrungAnh,
        })),
      },
    },
  });
}
const connection = await mysql.createConnection(env.DATABASE_URL);
try {
  const [lock] = await connection.query<RowDataPacket[]>(
    "SELECT GET_LOCK(CONCAT('vnwatch_catalog_', MD5(DATABASE())), 15) AS acquired",
  );
  if (Number(lock[0].acquired) !== 1)
    throw new Error("Đang có một lượt nhập catalog khác.");
  const entries = await readCatalog();
  if (new Set(entries.map((row) => row.sku)).size !== entries.length)
    throw new Error("Catalog có mã sản phẩm trùng.");
  const other = await findOrCreateCategory("Sản phẩm khác", null, 80);
  const categoryIds = new Map<Group, number>();
  for (const [group, { name, kind }] of Object.entries(groups)) {
    const parent = ["wrist", "pair", "wall"].includes(kind) ? null : other.MaDM;
    const category = await findOrCreateCategory(
      name,
      parent,
      70 + categoryIds.size,
    );
    categoryIds.set(group as Group, category.MaDM);
  }
  const men = categoryIds.get("Nam")!;
  const automatic = await findOrCreateCategory("Automatic", men, 5);
  const quartz = await findOrCreateCategory("Quartz", men, 6);
  const existing = await db.sanpham.findMany({
    where: { MaSP: { in: entries.map((row) => row.sku) } },
    select: { MaSP: true },
  });
  const known = new Set(existing.map((row) => row.MaSP));
  const missing = entries.filter((row) => !known.has(row.sku));
  for (let i = 0; i < missing.length; i += 4) {
    await Promise.allSettled(
      missing.slice(i, i + 4).map((row) => {
        const type = movements[row.motion];
        const category =
          row.group === "Nam" && type === "Automatic"
            ? automatic.MaDM
            : row.group === "Nam" && type === "Quartz"
              ? quartz.MaDM
              : categoryIds.get(row.group)!;
        return createProduct(row, category);
      }),
    ).then((results) => {
      const failed = results.find((result) => result.status === "rejected");
      if (failed) throw failed.reason;
    });
  }
  console.log(
    `VNWatch: thêm ${missing.length} mẫu. Tổng số mẫu trong gói danh mục: ${entries.length}.`,
  );
} finally {
  await Promise.all([connection.end(), db.$disconnect()]);
}
