import { useEffect, useRef, type ReactNode } from "react";
import { Link, useLocation, useNavigate } from "react-router-dom";
import {
  ArrowUpRight,
  Check,
  ChevronLeft,
  ChevronRight,
  X,
} from "lucide-react";
import { formatVND } from "@vnwatch/shared";
import type { Product } from "./types";

export function Brand({ light = false }: { light?: boolean }) {
  return (
    <Link
      to="/"
      className={`logo ${light ? "logo-light" : ""}`}
      aria-label="VNWatch, trang chủ"
    >
      <span className="logo-mark" aria-hidden="true">
        <i />
        <b />
      </span>
      <span>
        VN<span className="logo-watch">WATCH</span>
      </span>
    </Link>
  );
}
export function Notice({
  children,
  error = false,
}: {
  children: ReactNode;
  error?: boolean;
}) {
  return (
    <div
      className={`notice ${error ? "error" : ""}`}
      role={error ? "alert" : "status"}
    >
      {!error && <Check size={17} />}
      <span>{children}</span>
    </div>
  );
}
export function Busy() {
  return (
    <p className="busy" role="status">
      <i /> Đang tải…
    </p>
  );
}
export function Modal({
  title,
  close,
  children,
  wide = false,
}: {
  title: string;
  close: () => void;
  children: ReactNode;
  wide?: boolean;
}) {
  const dialog = useRef<HTMLDialogElement>(null);
  useEffect(() => {
    const d = dialog.current;
    const before = document.activeElement as HTMLElement | null;
    d?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      d?.close();
      document.body.style.overflow = overflow;
      before?.focus();
    };
  }, []);
  return (
    <dialog
      ref={dialog}
      className={wide ? "modal wide" : "modal"}
      aria-label={title}
      onCancel={(event) => {
        event.preventDefault();
        close();
      }}
      onClick={(event) => {
        if (event.target === event.currentTarget) close();
      }}
    >
      <div className="modal-inner">
        <div className="modal-heading">
          <h2>{title}</h2>
          <button
            type="button"
            className="icon"
            aria-label="Đóng"
            onClick={close}
          >
            <X />
          </button>
        </div>
        {children}
      </div>
    </dialog>
  );
}
export function PageHead({
  title,
  description,
  children,
  back,
}: {
  title: string;
  description?: string;
  children?: ReactNode;
  back?: string;
}) {
  const navigate = useNavigate();
  const location = useLocation();
  function goBack() {
    const backTo = location.state?.backTo;
    if (typeof backTo === "string" && /^\/(?![\\/])/.test(backTo)) {
      navigate(backTo, { replace: true });
    } else if (window.history.state?.idx > 0) {
      navigate(-1);
    } else if (back) {
      navigate(back, { replace: true });
    }
  }
  return (
    <div className="page-heading">
      <div>
        {back ? (
          <button
            type="button"
            className="breadcrumb text-button"
            onClick={goBack}
          >
            ← Quay lại
          </button>
        ) : (
          <Link to="/" className="breadcrumb">
            Trang chủ
          </Link>
        )}
        <h1>{title}</h1>
        {description && <p>{description}</p>}
      </div>
      {children}
    </div>
  );
}
export function Field({
  label,
  children,
  error,
}: {
  label: string;
  children: ReactNode;
  error?: string;
}) {
  return (
    <label className="field">
      <span>{label}</span>
      {children}
      {error && <small className="field-error">{error}</small>}
    </label>
  );
}
export function Price({ p }: { p: Pick<Product, "GiaBan" | "GiaGoc"> }) {
  return (
    <span className="price">
      <strong>{formatVND(p.GiaBan)}</strong>
      {Number(p.GiaGoc) > Number(p.GiaBan) && <del>{formatVND(p.GiaGoc)}</del>}
    </span>
  );
}
export function Paging({
  current,
  total,
  change,
}: {
  current: number;
  total: number;
  change: (n: number) => void;
}) {
  if (total < 2) return null;
  return (
    <div className="pagination">
      <button
        type="button"
        aria-label="Trang trước"
        className="outline"
        disabled={current <= 1}
        onClick={() => change(current - 1)}
      >
        <ChevronLeft size={17} />
      </button>
      <span>
        Trang {current} / {total}
      </span>
      <button
        type="button"
        aria-label="Trang sau"
        className="outline"
        disabled={current >= total}
        onClick={() => change(current + 1)}
      >
        <ChevronRight size={17} />
      </button>
    </div>
  );
}
export function InlineLink({
  to,
  children,
}: {
  to: string;
  children: ReactNode;
}) {
  return (
    <Link className="inline-link" to={to}>
      {children}
      <ArrowUpRight size={15} />
    </Link>
  );
}
