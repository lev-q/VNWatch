import express, { type ErrorRequestHandler } from "express";
import cors from "cors";
import helmet from "helmet";
import cookieParser from "cookie-parser";
import multer from "multer";
import { join } from "node:path";
import { Prisma } from "@prisma/client";
import { env, storage } from "./config";
import { ApiFault } from "./services/errors";
import { router } from "./boundary/routes";
import { M } from "@vnwatch/shared";

export function makeApp() {
  const app = express();
  app.disable("x-powered-by");
  if (process.env.TRUST_PROXY === "1") app.set("trust proxy", 1);
  app.use(
    helmet({
      strictTransportSecurity: env.WEB_ORIGIN.startsWith("https:")
        ? undefined
        : false,
    }),
  );
  const localOrigins = new Set([
    env.WEB_ORIGIN,
    "http://localhost:5173",
    "http://127.0.0.1:5173",
    "https://localhost:5173",
    "https://127.0.0.1:5173",
    "http://127.0.0.1:4173",
    "http://localhost:4173",
  ]);
  app.use(
    cors({
      origin: (origin, callback) =>
        callback(
          null,
          !origin ||
            origin === env.WEB_ORIGIN ||
            (process.env.NODE_ENV !== "production" && localOrigins.has(origin)),
        ),
      credentials: true,
    }),
  );
  app.use("/api", (req, res, next) => {
    const origin = req.get("origin");
    if (
      !["GET", "HEAD", "OPTIONS"].includes(req.method) &&
      origin &&
      origin !== env.WEB_ORIGIN &&
      !(process.env.NODE_ENV !== "production" && localOrigins.has(origin))
    )
      return res
        .status(403)
        .json({
          code: "ORIGIN_SAI",
          message: "Nguồn yêu cầu chưa được cho phép.",
        });
    res.setHeader("Cache-Control", "no-store");
    next();
  });
  app.use(cookieParser());
  app.use(
    express.json({
      limit: "128kb",
      verify: (req, _res, body) => {
        if (req.url === "/api/thanh-toan/vietqr/webhook")
          Reflect.set(req, "rawBody", body);
      },
    }),
  );
  app.use(
    "/uploads",
    express.static(join(storage, "uploads"), {
      fallthrough: false,
      index: false,
      maxAge: "1h",
      dotfiles: "deny",
    }),
  );
  app.use("/api", router);
  app.use((_req, res) =>
    res
      .status(404)
      .json({ code: "KHONG_TIM_THAY", message: "Không tìm thấy nội dung." }),
  );
  const handler: ErrorRequestHandler = (error, req, res, next) => {
    void next;
    if (error instanceof ApiFault)
      return void res
        .status(error.status)
        .json({
          code: error.code,
          message: error.message,
          errors: error.errors,
        });
    if (error instanceof multer.MulterError)
      return void res
        .status(422)
        .json({
          code: "ANH_LOI",
          message: M.ANH_LOI,
          errors: { images: "Ảnh tối đa 5 MB và tối đa 5 ảnh mỗi lượt." },
        });
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2002"
    )
      return void res
        .status(409)
        .json({
          code: "DU_LIEU_TRUNG",
          message: "Dữ liệu đã tồn tại. Vui lòng kiểm tra lại.",
        });
    if (
      error instanceof Prisma.PrismaClientKnownRequestError &&
      error.code === "P2025"
    )
      return void res
        .status(404)
        .json({ code: "KHONG_TIM_THAY", message: "Không tìm thấy nội dung." });
    const status =
      typeof error?.status === "number" &&
      [400, 404, 413].includes(error.status)
        ? error.status
        : 500;
    if (status >= 500)
      console.error(
        req.method,
        req.path,
        error instanceof Error ? error.message : String(error),
      );
    res
      .status(status)
      .json({
        code: "YEU_CAU_LOI",
        message:
          status >= 500
            ? "Máy chủ chưa thể xử lý yêu cầu."
            : "Yêu cầu không hợp lệ hoặc nội dung không tồn tại.",
      });
  };
  app.use(handler);
  return app;
}
