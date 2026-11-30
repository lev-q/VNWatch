import { formatVND, normalizeText } from "@vnwatch/shared";
import type { Classification } from "../boundary/AIServiceGateway";

type Criteria = Classification["tieuChi"];
const amount =
  "(\\d+(?:[.,]\\d+)*)\\s*(trieu|tr\\b|nghin|ngan|k\\b|vnd\\b|d\\b)?";
function money(value: string, unit?: string) {
  const multiplier =
    unit === "trieu" || unit === "tr"
      ? 1_000_000
      : unit && ["nghin", "ngan", "k"].includes(unit)
        ? 1000
        : 1;
  const amount = Number(
    multiplier === 1
      ? value.replace(/[.,](?=\d{3}(?:[.,]|$))/g, "")
      : value.replace(",", "."),
  );
  const result = Math.round(amount * multiplier);
  return Number.isSafeInteger(result) &&
    result >= 1000 &&
    result <= 1_000_000_000
    ? result
    : null;
}
function parseBudget(text: string): Partial<Criteria> | undefined {
  const range = new RegExp(
    `\\b(?:tu\\s+)?${amount}\\s*(?:den|toi|-|–)\\s*${amount}`,
    "g",
  );
  for (const match of text.matchAll(range)) {
    const min = money(match[1], match[2] || match[4]);
    const max = money(match[3], match[4] || match[2]);
    if (min != null && max != null)
      return { giaTu: min, giaDen: max, giaTuChat: false, giaDenChat: false };
  }
  const prefix =
    "khong duoi|khong qua|khong vuot qua|toi da|toi thieu|it nhat|tu|tren|hon|duoi|nho hon|lon hon|tam|khoang|ngan sach";
  const tagged = new RegExp(
    `\\b(${prefix})\\s*(?::|la|muc)?\\s*${amount}`,
    "g",
  );
  const bounds: Partial<Criteria> = {};
  for (const [, qualifier, value, unit] of text.matchAll(tagged)) {
    const price = money(value, unit);
    if (price == null) continue;
    if (
      [
        "tren",
        "hon",
        "lon hon",
        "tu",
        "toi thieu",
        "it nhat",
        "khong duoi",
      ].includes(qualifier)
    ) {
      bounds.giaTu = price;
      bounds.giaTuChat = ["tren", "hon", "lon hon"].includes(qualifier);
    } else {
      bounds.giaDen = price;
      bounds.giaDenChat = ["duoi", "nho hon"].includes(qualifier);
    }
  }
  if (Object.keys(bounds).length) return bounds;
  for (const [, value, unit] of [
    ...text.matchAll(new RegExp(amount, "g")),
  ].reverse()) {
    if (!unit && !/^\d{1,3}(?:[.,]\d{3})+$|^\d{5,}$/.test(value)) continue;
    const price = money(value, unit);
    if (price != null) return { giaDen: price };
  }
}

export function readCriteria(
  message: string,
  brands: string[],
  previous: Criteria = {},
) {
  const text = normalizeText(message)
    .replaceAll("₫", "d")
    .replace(/\b\d{1,3}(?: \d{3})+\b/g, (value) => value.replaceAll(" ", "."));
  const accessory =
    (/\b(?:day dong ho|day deo(?: dong ho)?|day thay the|day thay cho|day cho|thay day|mua day|tim day|cho xem day)\b/.test(
      text,
    ) ||
      /^day (?:rong|da|thep|cao su|silicone|vai|\d)/.test(text)) &&
    !/dong ho (?:nam |nu )?day (?:da|thep|vai|cao su|kim loai)\b/.test(text);
  const explicitWatch =
    !accessory &&
    /^(?:(?:cho (?:toi|minh)|toi muon|tim giup (?:toi|minh)|hay goi y)(?: xem| tim| mua)?\s+)?(?:(?:cac|nhung) )?(?:mau )?dong ho\b/.test(
      text,
    );
  const group = accessory ? "day-deo" : explicitWatch ? "dong-ho" : undefined;
  const reset =
    /\b(?:tim lai tu dau|bat dau lai|yeu cau moi|doi sang yeu cau moi)\b/.test(
      text,
    ) ||
    explicitWatch ||
    (accessory && previous.nhomSanPham !== "day-deo");
  const criteria: Criteria = reset ? {} : { ...previous };
  if (group) criteria.nhomSanPham = group;
  const strap = criteria.nhomSanPham === "day-deo";
  let matched = reset || accessory;
  const budget = parseBudget(text);
  const clearsBudget = /khong gioi han gia|gia nao cung duoc|bo ngan sach/.test(
    text,
  );
  if (budget || clearsBudget) {
    delete criteria.giaTu;
    delete criteria.giaDen;
    delete criteria.giaTuChat;
    delete criteria.giaDenChat;
    Object.assign(criteria, budget ?? { giaTu: null, giaDen: null });
    matched = true;
  }
  const brand = brands
    .map((name) => ({
      name,
      normalized: normalizeText(name)
        .replace(/[^a-z0-9]+/g, " ")
        .trim(),
    }))
    .filter(
      ({ normalized }) =>
        normalized.length > 1 &&
        ` ${text.replace(/[^a-z0-9]+/g, " ")} `.includes(` ${normalized} `),
    )
    .sort((a, b) => b.normalized.length - a.normalized.length)[0]?.name;
  const mentionsWatchToFit =
    strap && /(?:\bcho |\bphu hop voi |\bcua dong ho )/.test(text);
  if (brand && !mentionsWatchToFit) {
    criteria.thuongHieu = brand;
    delete criteria.loaiThuongHieu;
    matched = true;
  } else if (
    /hang khac|thuong hieu khac|khong gioi han thuong hieu|hang nao cung duoc|bo thuong hieu/.test(
      text,
    )
  ) {
    criteria.loaiThuongHieu = /hang khac|thuong hieu khac/.test(text)
      ? criteria.thuongHieu
      : undefined;
    criteria.thuongHieu = null;
    matched = true;
  }
  const movement = /solar|eco[ -]?drive|nang luong/.test(text)
    ? "Solar"
    : /len cot tay|hand winding|manual wind/.test(text)
      ? "Lên cót tay"
      : /automatic|tu dong|\bmay co\b/.test(text)
        ? "Automatic"
        : /quartz|\bmay pin\b|\bpin\b/.test(text)
          ? "Quartz"
          : /smartwatch|thong minh/.test(text)
            ? "Smartwatch"
            : undefined;
  const gender = /\b(cap doi|unisex|nu|nam)\b/.exec(text)?.[1];
  const mat =
    /\b(?:(duoi|tren|tu)\s+)?(\d{2}(?:[.,]\d)?)\s*(?:(?:den|toi|-|–)\s*(\d{2}(?:[.,]\d)?)\s*)?mm\b/.exec(
      text,
    );
  const purpose = /\b(?:di boi|boi loi)\b/.test(text)
    ? "bơi"
    : /\b(?:lan bien|lan sau)\b/.test(text)
      ? "lặn"
      : /\b(?:di lam|cong so|van phong)\b/.test(text)
        ? "đi làm"
        : /\b(?:qua tang|lam qua|tang bo|tang me|tang ban)\b/.test(text)
          ? "quà tặng"
          : /\b(?:the thao|chay bo)\b/.test(text)
            ? "thể thao"
            : undefined;
  const material = /\bday\s+(da|thep|vai|cao su|silicone|kim loai)\b/.exec(
    text,
  )?.[1];
  if (material)
    criteria.chatLieuDay = (
      {
        da: "Da",
        thep: "Thép",
        vai: "Vải",
        "cao su": "Cao su",
        silicone: "Silicone",
        "kim loai": "Kim loại",
      } as Record<string, string>
    )[material];
  if (movement && !strap) criteria.kieuMay = movement;
  if (gender && !strap)
    criteria.gioiTinh = (
      {
        nam: "Nam",
        nu: "Nữ",
        "cap doi": "Nam & Nữ",
        unisex: "Unisex",
      } as Record<string, string>
    )[gender];
  if (purpose && !strap) criteria.mucDich = purpose;
  if (mat && strap) criteria.doRongDay = Number(mat[2].replace(",", "."));
  else if (mat) {
    const size = Number(mat[2].replace(",", "."));
    delete criteria.duongKinh;
    delete criteria.matTu;
    delete criteria.matDen;
    if (mat[3]) {
      criteria.matTu = size;
      criteria.matDen = Number(mat[3].replace(",", "."));
    } else if (mat[1] === "duoi") criteria.matDen = size - 0.01;
    else if (mat[1]) criteria.matTu = size + (mat[1] === "tren" ? 0.01 : 0);
    else criteria.duongKinh = size;
  }
  return {
    criteria,
    matched:
      matched ||
      !!(
        movement ||
        gender ||
        mat ||
        purpose ||
        material ||
        mentionsWatchToFit
      ),
    reset,
  };
}

export function describeBudget(c: Criteria) {
  return [
    c.giaTu == null
      ? ""
      : `${c.giaTuChat ? "trên" : "từ"} ${formatVND(c.giaTu)}`,
    c.giaDen == null
      ? ""
      : `${c.giaDenChat ? "dưới" : "tối đa"} ${formatVND(c.giaDen)}`,
  ]
    .filter(Boolean)
    .join(" và ");
}
