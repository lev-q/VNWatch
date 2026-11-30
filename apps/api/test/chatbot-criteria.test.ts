import { describe, expect, it } from "vitest";
import { readCriteria } from "../src/control/chatbot-criteria";

const brands = ["Casio", "Orient", "Orient Star", "Maurice Lacroix"];
describe("Tiêu chí tư vấn đồng hồ", () => {
  it("đọc đúng chiều so sánh và số tiền tiếng Việt", () => {
    expect(readCriteria("dưới 2,5 triệu", brands).criteria).toMatchObject({
      giaDen: 2_500_000,
      giaDenChat: true,
    });
    expect(readCriteria("trên 30.000.000 đ", brands).criteria).toMatchObject({
      giaTu: 30_000_000,
      giaTuChat: true,
    });
    expect(readCriteria("từ 20 đến 30 triệu", brands).criteria).toMatchObject({
      giaTu: 20_000_000,
      giaDen: 30_000_000,
      giaTuChat: false,
      giaDenChat: false,
    });
    expect(
      readCriteria("ít nhất 500k, không quá 2 000 000 đồng", brands).criteria,
    ).toMatchObject({
      giaTu: 500_000,
      giaDen: 2_000_000,
    });
  });
  it("giữ ngữ cảnh cho câu nối tiếp và bắt đầu lại khi khách yêu cầu một lượt tìm mới", () => {
    const first = readCriteria("Casio quartz dưới 3 triệu", brands).criteria;
    expect(
      readCriteria("còn mẫu trên 30 triệu", brands, first).criteria,
    ).toEqual({
      thuongHieu: "Casio",
      kieuMay: "Quartz",
      giaTu: 30_000_000,
      giaTuChat: true,
    });
    expect(
      readCriteria("cho tôi các mẫu đồng hồ trên 30 triệu", brands, first)
        .criteria,
    ).toEqual({
      nhomSanPham: "dong-ho",
      giaTu: 30_000_000,
      giaTuChat: true,
    });
    expect(readCriteria("thử hãng khác", brands, first).criteria).toMatchObject(
      {
        thuongHieu: null,
        loaiThuongHieu: "Casio",
        giaDen: 3_000_000,
      },
    );
  });
  it("đổi sang dây rời thì bỏ giá và thông số đồng hồ đã chọn", () => {
    const watch = readCriteria(
      "đồng hồ Casio quartz trên 30 triệu",
      brands,
    ).criteria;
    const strap = readCriteria(
      "Tôi muốn mua dây đồng hồ",
      brands,
      watch,
    ).criteria;
    expect(strap).toEqual({ nhomSanPham: "day-deo" });
    expect(
      readCriteria("dây da 20 mm cho Casio", brands, strap).criteria,
    ).toEqual({
      nhomSanPham: "day-deo",
      doRongDay: 20,
      chatLieuDay: "Da",
    });
    expect(
      readCriteria("đồng hồ dây da dưới 3 triệu", brands, strap).criteria,
    ).toMatchObject({
      nhomSanPham: "dong-ho",
      giaDen: 3_000_000,
      chatLieuDay: "Da",
    });
  });
  it("nhận biết thương hiệu nhiều từ, khoảng mặt và mục đích", () => {
    expect(
      readCriteria("Orient Star tự động mặt 38–42 mm để đi làm", brands)
        .criteria,
    ).toMatchObject({
      thuongHieu: "Orient Star",
      kieuMay: "Automatic",
      matTu: 38,
      matDen: 42,
      mucDich: "đi làm",
    });
    expect(readCriteria("Maurice Lacroix", brands).criteria.thuongHieu).toBe(
      "Maurice Lacroix",
    );
  });
});
