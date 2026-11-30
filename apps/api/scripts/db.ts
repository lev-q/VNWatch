import { mkdir, readFile, writeFile } from "node:fs/promises";
import { resolve } from "node:path";
import mysql from "mysql2/promise";
import { parse } from "csv-parse/sync";
import { env, root, storage } from "../src/config";
import { ORDER } from "@vnwatch/shared";

const sql = await readFile(
  resolve(
    root,
    "apps/api/prisma/migrations/202611220001_initial/migration.sql",
  ),
  "utf8",
);
const expected = new Map<string, string[]>();
for (const m of sql.matchAll(
  /CREATE TABLE (\w+) \(([\s\S]+?)\) ENGINE=InnoDB/g,
)) {
  expected.set(
    m[1],
    m[2]
      .split("\n")
      .map(
        (l) =>
          /^\s+(\w+)\s+(INT|VARCHAR|DATETIME|DECIMAL|JSON|TINYINT|SMALLINT|DATE|TEXT)\b/.exec(
            l,
          )?.[1],
      )
      .filter((v): v is string => Boolean(v)),
  );
}
const url = new URL(env.DATABASE_URL);
const name = decodeURIComponent(url.pathname.slice(1));
if (!/^[a-zA-Z_][0-9a-zA-Z_]*$/.test(name))
  throw new Error("Tên CSDL không hợp lệ.");
const c = await mysql.createConnection({
  uri: env.DATABASE_URL,
  multipleStatements: true,
});
type Column = mysql.RowDataPacket & { TABLE_NAME: string; COLUMN_NAME: string };
try {
  const action = process.argv[2] || "verify";
  if (action === "reset") {
    if (
      !["localhost", "127.0.0.1", "::1", "db"].includes(url.hostname) ||
      !/^vnwatch(?:_test)?$/.test(name)
    )
      throw new Error("Chỉ được reset cơ sở dữ liệu VNWatch cục bộ.");
    await c.query("SET FOREIGN_KEY_CHECKS=0");
    for (const table of expected.keys())
      await c.query("DROP TABLE IF EXISTS ??", [table]);
    await c.query("SET FOREIGN_KEY_CHECKS=1");
    const logs = resolve(storage, "logs");
    await mkdir(logs, { recursive: true });
    await writeFile(resolve(logs, "seed-cycle.txt"), new Date().toISOString());
  }
  if (action === "init" || action === "reset") {
    await c.query(
      sql.replaceAll("CREATE TABLE ", "CREATE TABLE IF NOT EXISTS "),
    );
  }
  const [columns] = await c.query<Column[]>(
    "SELECT TABLE_NAME,COLUMN_NAME FROM information_schema.COLUMNS WHERE TABLE_SCHEMA=? ORDER BY TABLE_NAME,ORDINAL_POSITION",
    [name],
  );
  const actual = new Map<string, string[]>();
  for (const row of columns)
    actual.set(row.TABLE_NAME, [
      ...(actual.get(row.TABLE_NAME) ?? []),
      row.COLUMN_NAME,
    ]);
  if (actual.size !== expected.size)
    throw new Error(`Cần ${expected.size} bảng, thực tế ${actual.size}.`);
  for (const [table, cols] of expected)
    if (JSON.stringify(actual.get(table)) !== JSON.stringify(cols))
      throw new Error(`Các cột bảng ${table} không khớp.`);
  if (action === "check") {
    const [rows] = await c.query<mysql.RowDataPacket[]>(
      "SELECT (SELECT COUNT(*) FROM sanpham WHERE SoLuongTon<0)+(SELECT COUNT(*) FROM donhang d WHERE TongThanhToan<>TamTinh-TienGiam OR NOT EXISTS(SELECT 1 FROM thanhtoan t WHERE t.MaDH=d.MaDH))+(SELECT COUNT(*) FROM chitietdonhang WHERE ThanhTien<>SoLuong*DonGia)+(SELECT COUNT(*) FROM magiamgia WHERE SoLuotDaDung>SoLuotToiDa) AS errors",
    );
    if (Number(rows[0].errors) > 0)
      throw new Error("Dữ liệu đơn hàng/tồn kho/mã giảm giá không toàn vẹn.");
    const [seedStock] = await c.query<mysql.RowDataPacket[]>(
      "SELECT s.MaSP,s.SoLuongTon,COALESCE(SUM(CASE WHEN d.TrangThai<>? THEN c.SoLuong ELSE 0 END),0) AS DaBan FROM sanpham s LEFT JOIN chitietdonhang c ON c.MaSP=s.MaSP LEFT JOIN donhang d ON d.MaDH=c.MaDH GROUP BY s.MaSP,s.SoLuongTon",
      [ORDER[5]],
    );
    const csv = await readFile(
      resolve(root, "seed-assets/products.csv"),
      "utf8",
    ).catch(() =>
      readFile(resolve(root, "seed-assets/products.sample.csv"), "utf8"),
    );
    const baseline = new Map(
      (
        parse(csv, { columns: true, skip_empty_lines: true, bom: true }) as {
          MaSP: string;
          SoLuongTon: string;
        }[]
      ).map((p) => [p.MaSP, Number(p.SoLuongTon)]),
    );
    const cycle = await readFile(
      resolve(storage, "logs/seed-cycle.txt"),
      "utf8",
    ).catch(() => "");
    const audit = await readFile(
      resolve(storage, "logs/audit.jsonl"),
      "utf8",
    ).catch(() => "");
    for (const raw of audit.split("\n")) {
      if (!raw) continue;
      const row = JSON.parse(raw);
      if (
        row.at < cycle ||
        row.action !== "cap_nhat_san_pham" ||
        !baseline.has(row.MaSP) ||
        !row.changes?.SoLuongTon
      )
        continue;
      const { before, after } = row.changes.SoLuongTon;
      baseline.set(
        row.MaSP,
        baseline.get(row.MaSP)! + Number(after) - Number(before),
      );
    }
    const mismatch = seedStock.filter(
      (p) =>
        baseline.has(p.MaSP) &&
        Number(p.SoLuongTon) !== baseline.get(p.MaSP)! - Number(p.DaBan),
    );
    if (mismatch.length)
      throw new Error(
        `Tồn sai lệch so với seed và nhật ký: ${mismatch.map((p) => p.MaSP).join(", ")}.`,
      );
    console.log(
      `Đã kiểm tra ${seedStock.length} dòng tồn kho và các bất biến giao dịch.`,
    );
  }
  console.log("Đúng 14 bảng và tên/thứ tự cột khớp schema.sql.");
} finally {
  await c.end();
}
