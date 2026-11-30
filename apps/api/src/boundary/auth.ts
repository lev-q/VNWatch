import {
  Router,
  type Request,
  type Response,
  type RequestHandler,
} from "express";
import { rateLimit } from "express-rate-limit";
import bcrypt from "bcryptjs";
import jwt from "jsonwebtoken";
import { createHash, randomUUID } from "node:crypto";
import { z } from "zod";
import {
  ACCOUNT,
  ROLE,
  M,
  normalizePhone,
  phonePattern,
} from "@vnwatch/shared";
import { db, transaction } from "../db";
import { env } from "../config";
import { fail, input } from "../services/errors";

export const wrap =
  (fn: (req: Request, res: Response) => Promise<unknown>): RequestHandler =>
  (req, res, next) => {
    void fn(req, res).catch(next);
  };
export const limit = (max: number) =>
  rateLimit({
    windowMs: 60_000,
    limit: max,
    standardHeaders: "draft-7",
    legacyHeaders: false,
    handler: (_r, res) =>
      res.status(429).json({
        code: "QUA_NHIEU_YEU_CAU",
        message: "Bạn đã gửi quá nhiều yêu cầu. Hãy thử lại sau một phút.",
      }),
  });
const profileKeys = {
  MaTK: true,
  HoTen: true,
  Email: true,
  SoDienThoai: true,
  DiaChiMacDinh: true,
  VaiTro: true,
  NhomKhachHang: true,
  TrangThai: true,
  NgayTao: true,
} as const;
export { profileKeys };
const cookie = "vnwatch_session";
const cookieOptions = (req: Request) => ({
  httpOnly: true,
  sameSite: "lax" as const,
  secure: req.secure || env.WEB_ORIGIN.startsWith("https:"),
  path: "/",
});
const proof = (hash: string | null) =>
  createHash("sha256")
    .update(hash ?? "oauth")
    .digest("hex");
function signIn(
  req: Request,
  res: Response,
  account: { MaTK: number; MatKhauHash: string | null },
) {
  res.cookie(
    cookie,
    jwt.sign(
      {
        sub: String(account.MaTK),
        proof: proof(account.MatKhauHash),
        purpose: "account",
      },
      env.JWT_SECRET,
      { algorithm: "HS256", expiresIn: "12h" },
    ),
    { ...cookieOptions(req), maxAge: 12 * 3600_000 },
  );
}
export async function getNguoiDungHienTai(req: Request) {
  const token = req.cookies?.[cookie];
  if (typeof token !== "string") return null;
  let sub: number;
  let hash: unknown;
  try {
    const data = jwt.verify(token, env.JWT_SECRET, { algorithms: ["HS256"] });
    if (typeof data === "string" || data.purpose !== "account") return null;
    sub = Number(data.sub);
    hash = data.proof;
    if (!Number.isSafeInteger(sub)) return null;
  } catch {
    return null;
  }
  const user = await db.taikhoan.findUnique({
    where: { MaTK: sub },
    select: { ...profileKeys, MatKhauHash: true },
  });
  if (
    !user ||
    user.TrangThai !== ACCOUNT.active ||
    hash !== proof(user.MatKhauHash)
  )
    return null;
  const { MatKhauHash: passwordHash, ...profile } = user;
  void passwordHash;
  return profile;
}
export async function yeuCauDangNhap(req: Request) {
  const user = await getNguoiDungHienTai(req);
  return user ?? fail(401, "CAN_DANG_NHAP", "Vui lòng đăng nhập để tiếp tục.");
}
export async function yeuCauVaiTro(req: Request, ...roles: string[]) {
  const user = await yeuCauDangNhap(req);
  if (!roles.includes(user.VaiTro))
    return fail(
      403,
      "KHONG_CO_QUYEN",
      "Bạn không có quyền thực hiện thao tác này.",
    );
  return user;
}
const email = z
  .string()
  .trim()
  .max(100)
  .email("Email không hợp lệ.")
  .transform((s) => s.toLowerCase());
const phone = z
  .string()
  .trim()
  .regex(phonePattern, "Số điện thoại Việt Nam không hợp lệ.")
  .transform(normalizePhone);
const name = z.string().trim().min(2, "Vui lòng nhập họ tên.").max(100);
const password = z
  .string()
  .min(8, "Mật khẩu cần ít nhất 8 ký tự.")
  .max(72)
  .refine(
    (s) => /\p{L}/u.test(s) && /\d/.test(s) && Buffer.byteLength(s) <= 72,
    "Mật khẩu cần có chữ và số, tối đa 72 byte.",
  );
const profile = z.object({
  hoTen: name,
  soDienThoai: phone,
  diaChi: z.string().trim().max(255),
});
const dummy = bcrypt.hashSync("vnwatch-placeholder-credentials", 10);
const loginError = {
  status: 401,
  code: "DANG_NHAP_SAI",
  message: "Email hoặc mật khẩu chưa đúng.",
};
function lockError(row: { TrangThai: string; KhoaDen: Date | null }) {
  if (row.TrangThai === ACCOUNT.blocked)
    return {
      status: 403,
      code: "TAI_KHOAN_BI_KHOA",
      message: M.TAI_KHOAN_BI_KHOA,
    };
  if (row.KhoaDen && row.KhoaDen > new Date())
    return {
      status: 423,
      code: "DANG_NHAP_TAM_KHOA",
      message: `Tài khoản tạm khóa. Thử lại sau ${Math.ceil((+row.KhoaDen - Date.now()) / 60_000)} phút.`,
    };
  return null;
}
export const auth = Router();
auth.post(
  "/dang-ky",
  limit(15),
  wrap(async (req, res) => {
    const p = input(
      z
        .object({
          hoTen: name,
          email,
          soDienThoai: phone,
          matKhau: password,
          nhapLai: z.string(),
        })
        .refine((d) => d.matKhau === d.nhapLai, {
          path: ["nhapLai"],
          message: "Mật khẩu nhập lại chưa khớp.",
        }),
      req.body,
    );
    if (await db.taikhoan.findUnique({ where: { Email: p.email } }))
      fail(422, "EMAIL_DA_CO", "Email đã được sử dụng.", {
        email: "Email đã được sử dụng.",
      });
    await db.taikhoan.create({
      data: {
        HoTen: p.hoTen,
        Email: p.email,
        SoDienThoai: p.soDienThoai,
        MatKhauHash: await bcrypt.hash(p.matKhau, 10),
      },
    });
    res
      .status(201)
      .json({ message: "Đăng ký thành công. Bạn có thể đăng nhập." });
  }),
);
auth.post(
  "/dang-nhap",
  limit(18),
  wrap(async (req, res) => {
    const p = input(
      z.object({
        email,
        matKhau: z.string().min(1, "Vui lòng nhập mật khẩu.").max(128),
      }),
      req.body,
    );
    const candidate = await db.taikhoan.findUnique({
      where: { Email: p.email },
    });
    const valid = await bcrypt.compare(
      p.matKhau,
      candidate?.MatKhauHash ?? dummy,
    );
    if (!candidate)
      return fail(loginError.status, loginError.code, loginError.message);
    const result = await transaction(async (tx) => {
      await tx.$queryRaw`SELECT MaTK FROM taikhoan WHERE MaTK=${candidate.MaTK} FOR UPDATE`;
      const account = await tx.taikhoan.findUniqueOrThrow({
        where: { MaTK: candidate.MaTK },
      });
      const locked = lockError(account);
      if (locked) return { error: locked };
      if (
        !valid ||
        account.MatKhauHash !== candidate.MatKhauHash ||
        !account.MatKhauHash
      ) {
        const count = (account.KhoaDen ? 0 : account.SoLanSaiLienTiep) + 1;
        const next = await tx.taikhoan.update({
          where: { MaTK: account.MaTK },
          data: {
            SoLanSaiLienTiep: count,
            KhoaDen: count >= 5 ? new Date(Date.now() + 900_000) : null,
          },
        });
        return { error: lockError(next) ?? loginError };
      }
      await tx.taikhoan.update({
        where: { MaTK: account.MaTK },
        data: { SoLanSaiLienTiep: 0, KhoaDen: null },
      });
      return { account };
    });
    if (result.error)
      return fail(result.error.status, result.error.code, result.error.message);
    signIn(req, res, result.account);
    res.json(
      await db.taikhoan.findUnique({
        where: { MaTK: result.account.MaTK },
        select: profileKeys,
      }),
    );
  }),
);
auth.get(
  "/me",
  wrap(async (req, res) => {
    res.json(await getNguoiDungHienTai(req));
  }),
);
auth.post(
  "/dang-xuat",
  wrap(async (req, res) => {
    res.clearCookie(cookie, cookieOptions(req)).json({ ok: true });
  }),
);
auth.patch(
  "/me",
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const p = input(profile, req.body);
    res.json(
      await db.taikhoan.update({
        where: { MaTK: u.MaTK },
        data: {
          HoTen: p.hoTen,
          SoDienThoai: p.soDienThoai,
          DiaChiMacDinh: p.diaChi || null,
        },
        select: profileKeys,
      }),
    );
  }),
);
auth.post(
  "/doi-mat-khau",
  limit(10),
  wrap(async (req, res) => {
    const u = await yeuCauDangNhap(req);
    const p = input(
      z.object({ matKhauCu: z.string().min(1).max(128), matKhauMoi: password }),
      req.body,
    );
    const row = await db.taikhoan.findUniqueOrThrow({
      where: { MaTK: u.MaTK },
    });
    if (
      !row.MatKhauHash ||
      !(await bcrypt.compare(p.matKhauCu, row.MatKhauHash))
    )
      fail(422, "MAT_KHAU_SAI", "Mật khẩu hiện tại chưa đúng.", {
        matKhauCu: "Mật khẩu hiện tại chưa đúng.",
      });
    const hash = await bcrypt.hash(p.matKhauMoi, 10);
    const changed = await db.taikhoan.updateMany({
      where: { MaTK: u.MaTK, MatKhauHash: row.MatKhauHash },
      data: { MatKhauHash: hash },
    });
    if (!changed.count)
      fail(409, "TAI_KHOAN_DA_DOI", "Tài khoản đã thay đổi. Vui lòng thử lại.");
    signIn(req, res, { MaTK: u.MaTK, MatKhauHash: hash });
    res.json({ ok: true });
  }),
);
const oauthProvider = z.enum(["google", "facebook"]);
type Provider = z.infer<typeof oauthProvider>;
function providerConfig(provider: Provider) {
  const id =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_ID
      : process.env.FACEBOOK_APP_ID;
  const secret =
    provider === "google"
      ? process.env.GOOGLE_CLIENT_SECRET
      : process.env.FACEBOOK_APP_SECRET;
  const base =
    provider === "google"
      ? "https://accounts.google.com/o/oauth2/v2/auth"
      : "https://www.facebook.com/v20.0/dialog/oauth";
  const token =
    provider === "google"
      ? "https://oauth2.googleapis.com/token"
      : "https://graph.facebook.com/v20.0/oauth/access_token";
  const profileUrl =
    provider === "google"
      ? "https://openidconnect.googleapis.com/v1/userinfo"
      : "https://graph.facebook.com/v20.0/me?fields=id,name,email";
  return {
    id,
    secret,
    base,
    token,
    profileUrl,
    redirect: new URL(`/api/auth/oauth/${provider}/callback`, env.WEB_ORIGIN)
      .href,
  };
}
auth.get("/oauth/config", (_req, res) =>
  res.json(
    Object.fromEntries(
      oauthProvider.options.map((key) => [
        key,
        Boolean(providerConfig(key).id && providerConfig(key).secret),
      ]),
    ),
  ),
);
async function oauthAccount(
  provider: Provider,
  id: string,
  mail: string,
  hoTen: string,
  mock: boolean,
) {
  const address = email.parse(mail);
  return transaction(async (tx) => {
    const found = await tx.taikhoan.findFirst({
      where: {
        OR: [{ Email: address }, { NhaCungCapOAuth: provider, OAuthId: id }],
      },
    });
    if (found) {
      const locked = lockError(found);
      if (locked) return fail(locked.status, locked.code, locked.message);
      if (found.OAuthId === id && found.NhaCungCapOAuth === provider)
        return found;
      if (mock || found.OAuthId || found.VaiTro !== ROLE.customer)
        return fail(
          409,
          "OAUTH_KHONG_LIEN_KET",
          "Email này đã có tài khoản. Hãy đăng nhập bằng phương thức đã đăng ký.",
        );
      return tx.taikhoan.update({
        where: { MaTK: found.MaTK },
        data: { OAuthId: id, NhaCungCapOAuth: provider },
      });
    }
    return tx.taikhoan.create({
      data: {
        Email: address,
        HoTen: hoTen,
        OAuthId: id,
        NhaCungCapOAuth: provider,
      },
    });
  });
}
auth.post(
  "/oauth/:provider/mock",
  limit(10),
  wrap(async (req, res) => {
    const p = input(oauthProvider, req.params.provider);
    const config = providerConfig(p);
    if (process.env.NODE_ENV === "production" || (config.id && config.secret))
      return fail(404, "OAUTH_MOCK_TAT", "Chế độ OAuth thử nghiệm chưa bật.");
    const b = input(z.object({ hoTen: name, email }), req.body);
    const row = await oauthAccount(
      p,
      `mock-${createHash("sha256").update(b.email).digest("hex")}`,
      b.email,
      b.hoTen,
      true,
    );
    signIn(req, res, row);
    res.json(
      await db.taikhoan.findUnique({
        where: { MaTK: row.MaTK },
        select: profileKeys,
      }),
    );
  }),
);
auth.get(
  "/oauth/:provider/start",
  limit(10),
  wrap(async (req, res) => {
    const p = input(oauthProvider, req.params.provider);
    const c = providerConfig(p);
    if (!c.id || !c.secret)
      return fail(400, "OAUTH_MOCK", "Nhà cung cấp đang ở chế độ thử nghiệm.");
    const state = randomUUID();
    res.cookie(
      "vnwatch_oauth",
      jwt.sign({ state, p }, env.JWT_SECRET, { expiresIn: "8m" }),
      { ...cookieOptions(req), maxAge: 480_000 },
    );
    const url = new URL(c.base);
    url.search = new URLSearchParams({
      response_type: "code",
      client_id: c.id,
      redirect_uri: c.redirect,
      scope: p === "google" ? "openid email profile" : "public_profile,email",
      state,
    }).toString();
    res.redirect(url.href);
  }),
);
auth.get(
  "/oauth/:provider/callback",
  limit(15),
  wrap(async (req, res) => {
    const p = input(oauthProvider, req.params.provider);
    const c = providerConfig(p);
    const b = input(
      z
        .object({ code: z.string().min(1).max(1000), state: z.string().uuid() })
        .passthrough(),
      req.query,
    );
    let state: jwt.JwtPayload;
    try {
      state = jwt.verify(req.cookies?.vnwatch_oauth ?? "", env.JWT_SECRET, {
        algorithms: ["HS256"],
      }) as jwt.JwtPayload;
    } catch {
      return fail(400, "OAUTH_STATE", "Phiên xác thực đã hết hạn.");
    }
    res.clearCookie("vnwatch_oauth", cookieOptions(req));
    if (state.p !== p || state.state !== b.state || !c.id || !c.secret)
      return fail(400, "OAUTH_STATE", "Phiên xác thực không hợp lệ.");
    const form = new URLSearchParams({
      client_id: c.id,
      client_secret: c.secret,
      redirect_uri: c.redirect,
      code: b.code,
      grant_type: "authorization_code",
    });
    const response = await fetch(c.token, {
      method: "POST",
      body: form,
      signal: AbortSignal.timeout(12000),
    });
    if (!response.ok)
      return fail(502, "OAUTH_LOI", "Nhà cung cấp xác thực chưa phản hồi.");
    const token = input(
      z.object({ access_token: z.string() }),
      await response.json(),
    );
    const profileResponse = await fetch(c.profileUrl, {
      headers: { authorization: `Bearer ${token.access_token}` },
      signal: AbortSignal.timeout(12000),
    });
    if (!profileResponse.ok)
      return fail(502, "OAUTH_LOI", "Chưa lấy được hồ sơ xác thực.");
    const info = input(
      z.object({
        sub: z.string().optional(),
        id: z.string().optional(),
        email,
        name,
        email_verified: z.boolean().optional(),
      }),
      await profileResponse.json(),
    );
    if (
      (p === "google" && info.email_verified !== true) ||
      !(info.sub || info.id)
    )
      return fail(400, "OAUTH_LOI", "Email chưa được nhà cung cấp xác minh.");
    const account = await oauthAccount(
      p,
      info.sub ?? info.id!,
      info.email,
      info.name,
      false,
    );
    signIn(req, res, account);
    res.redirect(account.VaiTro === ROLE.admin ? "/admin" : "/");
  }),
);
