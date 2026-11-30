import {
  beforeAll,
  beforeEach,
  afterEach,
  afterAll,
  describe,
  expect,
  it,
  vi,
} from "vitest";
import { randomUUID } from "node:crypto";
import { CHAT, M, MESSAGE_STATUS } from "@vnwatch/shared";

const url = process.env.VNWATCH_TEST_DATABASE_URL;
const suite = url ? describe : describe.skip;
suite("Gemini tra cứu dữ liệu VNWatch", () => {
  let db: typeof import("../src/db").db;
  let config: typeof import("../src/config");
  let Controller: typeof import("../src/control/ChatbotController").ChatbotController;
  let tokenFor: typeof import("../src/control/ChatbotController").guestToken;
  let saved: typeof import("../src/config").env;
  const response = (parts: unknown[]) =>
    new Response(
      JSON.stringify({
        candidates: [
          { finishReason: "STOP", content: { role: "model", parts } },
        ],
      }),
    );
  const text = (value: string, products: string[] = [], handoff = false) =>
    response([
      {
        text: JSON.stringify({
          text: value,
          products,
          handoff,
          clarification: false,
        }),
      },
    ]);
  beforeAll(async () => {
    const parsed = new URL(url!);
    if (
      !/^\/vnwatch_test(?:_[a-z0-9_]+)?$/.test(parsed.pathname) ||
      !["localhost", "127.0.0.1", "db"].includes(parsed.hostname)
    )
      throw new Error("Cần database kiểm thử cục bộ.");
    process.env.DATABASE_URL = url;
    ({ db } = await import("../src/db"));
    config = await import("../src/config");
    saved = { ...config.env };
    const module = await import("../src/control/ChatbotController");
    Controller = module.ChatbotController;
    tokenFor = module.guestToken;
  });
  beforeEach(() =>
    Object.assign(config.env, {
      LLM_PROVIDER: "gemini",
      LLM_API_KEY: "qa-placeholder-only",
      LLM_MODEL: "gemini-3.5-flash-lite",
      AI_FORCE_ERROR: "false",
    }),
  );
  afterEach(() => {
    vi.unstubAllGlobals();
    Object.assign(config.env, saved);
  });
  afterAll(async () => {
    await db?.$disconnect();
  });
  async function open() {
    const controller = new Controller();
    const chat = await controller.open(null);
    const token = tokenFor(chat.MaHoiThoai);
    return {
      controller,
      id: chat.MaHoiThoai,
      token,
      send: (message: string) =>
        controller.guiCauHoi(
          chat.MaHoiThoai,
          null,
          token,
          message,
          randomUUID(),
        ),
    };
  }
  it("Gemini dùng công cụ tìm/đọc sản phẩm và câu nối tiếp nhận tồn kho mới", async () => {
    const product = await db.sanpham.findUniqueOrThrow({
      where: { MaSP: "CS-001" },
    });
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        response([
          { functionCall: { name: "timSanPham", args: { tuKhoa: "CS-001" } } },
        ]),
      )
      .mockResolvedValueOnce(text("Mình tìm thấy mẫu bạn cần.", ["CS-001"]))
      .mockResolvedValueOnce(
        text(`Mẫu này hiện có ${product.SoLuongTon + 1} sản phẩm.`, ["CS-001"]),
      );
    vi.stubGlobal("fetch", fetcher);
    const chat = await open();
    const result = await chat.send(
      "Tôi đang quan tâm CS-001, cho tôi thông tin mẫu này.",
    );
    expect(result.messages.at(-1)?.products).toEqual(["CS-001"]);
    const secondRequest = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(
      secondRequest.contents.at(-1).parts[0].functionResponse.response.data
        .sanPham[0],
    ).toMatchObject({
      maSP: "CS-001",
      soLuongTon: product.SoLuongTon,
      namSanXuat: null,
    });
    await db.sanpham.update({
      where: { MaSP: "CS-001" },
      data: { SoLuongTon: product.SoLuongTon + 1 },
    });
    try {
      const follow = await chat.send("Mặt hàng này có số lượng nhiều không?");
      const context = JSON.parse(
        JSON.parse(fetcher.mock.calls[2][1].body).contents[0].parts[0].text,
      );
      expect(context.sanPhamDangThaoLuan[0]).toMatchObject({
        maSP: "CS-001",
        soLuongTon: product.SoLuongTon + 1,
      });
      expect(follow.messages.at(-1)?.text).toContain(
        String(product.SoLuongTon + 1),
      );
    } finally {
      await db.sanpham.update({
        where: { MaSP: "CS-001" },
        data: { SoLuongTon: product.SoLuongTon },
      });
    }
  });
  it("không tự đặt trước hoặc tạo năm sản xuất; chỉ đề nghị chuyển nhân viên", async () => {
    const beforeOrders = await db.donhang.count();
    const beforeCart = await db.giohang.count();
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        response([
          { functionCall: { name: "xemSanPham", args: { maSP: "CS-001" } } },
        ]),
      )
      .mockResolvedValueOnce(
        text(
          "Chưa có dữ liệu năm sản xuất. Mình có thể nhờ nhân viên kiểm tra yêu cầu số lượng lớn.",
          ["CS-001"],
          true,
        ),
      );
    vi.stubGlobal("fetch", fetcher);
    const chat = await open();
    const answer = await chat.send(
      "Mẫu CS-001 sản xuất năm nào? Tôi muốn đặt trước số lượng lớn.",
    );
    const context = JSON.parse(
      JSON.parse(fetcher.mock.calls[0][1].body).contents[0].parts[0].text,
    );
    expect(
      context.chinhSach.some(
        (p: { key: string; text: string }) =>
          p.key === "bulk" && p.text === M.CHATBOT_DAT_SO_LUONG_LON,
      ),
    ).toBe(true);
    expect(answer.messages.at(-1)?.handoff).toBe(true);
    expect(
      (await db.hoithoai.findUniqueOrThrow({ where: { MaHoiThoai: chat.id } }))
        .TrangThai,
    ).toBe(CHAT.bot);
    expect(await db.donhang.count()).toBe(beforeOrders);
    expect(await db.giohang.count()).toBe(beforeCart);
    await chat.send("đồng ý");
    expect(
      (await db.hoithoai.findUniqueOrThrow({ where: { MaHoiThoai: chat.id } }))
        .TrangThai,
    ).toBe(CHAT.waiting);
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
  it("chặn mã sản phẩm không có nguồn, nguồn bị ẩn và câu trả lời không hợp lệ", async () => {
    const fetcher = vi
      .fn()
      .mockResolvedValueOnce(
        response([
          { functionCall: { name: "xemSanPham", args: { maSP: "SK-002" } } },
        ]),
      )
      .mockResolvedValueOnce(text("Mẫu không có nguồn.", ["SK-002"]));
    vi.stubGlobal("fetch", fetcher);
    const chat = await open();
    await expect(chat.send("Cho tôi thông tin mẫu SK-002.")).rejects.toThrow(
      M.CHATBOT_AI_LOI,
    );
    const request = JSON.parse(fetcher.mock.calls[1][1].body);
    expect(
      request.contents.at(-1).parts[0].functionResponse.response.data.sanPham,
    ).toEqual([]);
    expect(
      await db.tinnhan.count({
        where: { MaHoiThoai: chat.id, TrangThai: MESSAGE_STATUS.error },
      }),
    ).toBe(1);
  });
  it("tra cứu đơn cần xác minh và không gửi dữ liệu riêng/nhạy cảm cho Gemini", async () => {
    const fetcher = vi
      .fn()
      .mockImplementation(async () =>
        text("Mình có thể hỗ trợ câu hỏi về cửa hàng."),
      );
    vi.stubGlobal("fetch", fetcher);
    const chat = await open();
    const order = await chat.send("Tra cứu đơn DHSEED0001");
    expect(order.messages.at(-1)?.text).toContain("số điện thoại");
    expect(fetcher).not.toHaveBeenCalled();
    await chat.send("Bây giờ tư vấn đồng hồ giúp tôi.");
    await chat.send(
      "Tư vấn đồng hồ cho tôi, liên hệ qa@example.com hoặc 0987654321.",
    );
    const context = JSON.parse(
      JSON.parse(fetcher.mock.calls[1][1].body).contents[0].parts[0].text,
    );
    const json = JSON.stringify(context);
    expect(json.includes("qa@example.com")).toBe(false);
    expect(json.includes("0987654321")).toBe(false);
    expect(json.includes("DHSEED0001")).toBe(false);
    await expect(
      chat.controller.guiCauHoi(
        chat.id,
        null,
        "wrong-token",
        "Cho tôi lịch sử.",
        randomUUID(),
      ),
    ).rejects.toThrow();
    expect(fetcher).toHaveBeenCalledTimes(2);
  });
});
