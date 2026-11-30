import PDFDocument from "pdfkit";
import ExcelJS from "exceljs";
import { fileURLToPath } from "node:url";
import { mkdir, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { formatVND, formatDate } from "@vnwatch/shared";
import { storage } from "../config";
import type { DonHang } from "../entity";
export const pdfFont = fileURLToPath(
  new URL("../assets/DejaVuSans.ttf", import.meta.url),
);

async function pdf(draw: (doc: PDFKit.PDFDocument) => void) {
  const doc = new PDFDocument({
    size: "A4",
    margin: 50,
    info: { Author: "VNWatch" },
  });
  const chunks: Buffer[] = [];
  const finished = new Promise<Buffer>((resolve, reject) => {
    doc.on("data", (chunk: Buffer) => chunks.push(chunk));
    doc.on("end", () => resolve(Buffer.concat(chunks)));
    doc.on("error", reject);
  });
  doc.font(pdfFont);
  draw(doc);
  doc.end();
  return finished;
}
type FullOrder = NonNullable<Awaited<ReturnType<typeof DonHang.doc>>>;
export function invoice(order: FullOrder) {
  return pdf((doc) => {
    doc.fontSize(24).fillColor("#14213d").text("VNWatch");
    doc
      .moveDown(0.35)
      .fontSize(10)
      .text("298 Cầu Diễn, Phúc Diễn, Bắc Từ Liêm, Hà Nội");
    doc.moveDown().fontSize(17).text(`Hóa đơn ${order.MaDH}`);
    doc
      .moveDown(0.5)
      .fontSize(11)
      .text(`${formatDate(order.NgayDat)} · ${order.HoTenNhan}`)
      .text(order.DiaChiNhan);
    doc.moveDown();
    for (const row of order.chitietdonhang)
      doc.text(
        `${row.sanpham.TenSP} × ${row.SoLuong}     ${formatVND(String(row.ThanhTien))}`,
      );
    doc
      .moveDown()
      .text(`Tạm tính: ${formatVND(String(order.TamTinh))}`)
      .text(`Giảm giá: ${formatVND(String(order.TienGiam))}`)
      .fontSize(13)
      .text(`Tổng thanh toán: ${formatVND(String(order.TongThanhToan))}`);
  });
}
export async function saveInvoice(order: FullOrder) {
  const data = await invoice(order);
  const dir = join(storage, "invoices");
  await mkdir(dir, { recursive: true });
  await writeFile(join(dir, `${order.MaDH}.pdf`), data, { mode: 0o600 });
  return data;
}
export type Report = {
  from: string;
  to: string;
  revenue: number;
  total: number;
  visual: number;
  chat: number;
  statuses: { status: string; count: number }[];
  top: { name: string; count: number }[];
};
function reportRows(r: Report): (string | number)[][] {
  return [
    ["VNWatch – Thống kê kinh doanh"],
    ["Từ", r.from, "Đến", r.to],
    ["Doanh thu (đơn hoàn thành)", r.revenue],
    ["Số đơn", r.total],
    ["Tin nhắn khách hàng", r.chat],
    ["Tìm bằng ảnh", r.visual],
    ["Trạng thái", "Số đơn"],
    ...r.statuses.map((s) => [s.status, s.count]),
    ["Sản phẩm bán chạy", "Số lượng"],
    ...r.top.map((p) => [p.name, p.count]),
  ];
}
export const reportPdf = (r: Report) =>
  pdf((doc) => {
    doc
      .fontSize(17)
      .fillColor("#14213d")
      .text("VNWatch – Thống kê kinh doanh")
      .moveDown();
    for (const row of reportRows(r).slice(1))
      doc.fontSize(11).text(row.join("   ·   "));
  });
export async function reportXlsx(r: Report) {
  const workbook = new ExcelJS.Workbook();
  const sheet = workbook.addWorksheet("Tổng quan");
  sheet.addRows(reportRows(r));
  sheet.columns.forEach((column) => {
    column.width = 34;
  });
  sheet.getRow(1).font = { bold: true };
  return Buffer.from(await workbook.xlsx.writeBuffer());
}
