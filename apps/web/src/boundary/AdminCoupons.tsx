import { useState, type FormEvent } from "react";
import { COUPON, formatDate, formatVND } from "@vnwatch/shared";
import { api, errorText, useRemote } from "../api";
import { Busy, Field, Modal, Notice } from "../components";

type Coupon = {
  MaCode: string;
  LoaiGiam: string;
  GiaTriGiam: string;
  GiaTriToiThieu: string;
  NgayBatDau: string;
  NgayHetHan: string;
  SoLuotToiDa: number;
  SoLuotDaDung: number;
  TrangThai: string;
};
const endpoint = "/admin/ma-giam-gia";
const localTime = (date: string | Date) =>
  new Date(+new Date(date) + 7 * 3600_000).toISOString().slice(0, 16);

export function AdminCoupons() {
  const list = useRemote<Coupon[]>(endpoint);
  const [form, setForm] = useState<Coupon | "new" | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const current = form === "new" ? null : form;
  function edit(value: Coupon | "new") {
    setError("");
    setForm(value);
  }
  async function save(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const fields = Object.fromEntries(new FormData(event.currentTarget));
    setBusy(true);
    setError("");
    try {
      await api(
        current ? `${endpoint}/${current.MaCode}` : endpoint,
        current ? "PUT" : "POST",
        {
          ...fields,
          NgayBatDau: new Date(`${fields.NgayBatDau}+07:00`).toISOString(),
          NgayHetHan: new Date(`${fields.NgayHetHan}+07:00`).toISOString(),
        },
      );
      setForm(null);
      list.reload();
    } catch (e) {
      setError(errorText(e));
    } finally {
      setBusy(false);
    }
  }
  return (
    <>
      <div className="section-heading">
        <h1>Quản lý mã giảm giá</h1>
        <button type="button" className="primary" onClick={() => edit("new")}>
          Thêm mã giảm giá
        </button>
      </div>
      {list.busy && <Busy />}
      {list.error && <Notice error>{list.error}</Notice>}
      {list.data && (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Mã</th>
                <th>Mức giảm</th>
                <th>Đơn tối thiểu</th>
                <th>Thời hạn</th>
                <th>Lượt dùng</th>
                <th>Trạng thái</th>
                <th>Thao tác</th>
              </tr>
            </thead>
            <tbody>
              {list.data.map((row) => (
                <tr key={row.MaCode}>
                  <td>{row.MaCode}</td>
                  <td>
                    {row.LoaiGiam === COUPON.percent
                      ? `${Number(row.GiaTriGiam)}%`
                      : formatVND(row.GiaTriGiam)}
                  </td>
                  <td>{formatVND(row.GiaTriToiThieu)}</td>
                  <td>
                    {formatDate(row.NgayBatDau, true)} –{" "}
                    {formatDate(row.NgayHetHan, true)}
                  </td>
                  <td>
                    {row.SoLuotDaDung}/{row.SoLuotToiDa}
                  </td>
                  <td>{row.TrangThai}</td>
                  <td>
                    <button
                      type="button"
                      className="text-button"
                      onClick={() => edit(row)}
                    >
                      Chỉnh sửa
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {form && (
        <Modal
          title={current ? `Chỉnh sửa ${current.MaCode}` : "Thêm mã giảm giá"}
          close={() => {
            if (!busy) setForm(null);
          }}
        >
          <form className="stack" onSubmit={save}>
            <Field label="Mã giảm giá">
              <input
                name="MaCode"
                defaultValue={current?.MaCode}
                readOnly={!!current}
                required
                minLength={3}
                maxLength={30}
                pattern="[A-Za-z0-9\-]+"
              />
            </Field>
            <Field label="Loại giảm giá">
              <select
                name="LoaiGiam"
                defaultValue={current?.LoaiGiam ?? COUPON.percent}
              >
                <option value={COUPON.percent}>Phần trăm</option>
                <option value={COUPON.amount}>Số tiền</option>
              </select>
            </Field>
            <Field label="Giá trị giảm">
              <input
                name="GiaTriGiam"
                type="number"
                defaultValue={current?.GiaTriGiam}
                min={1}
                required
              />
            </Field>
            <Field label="Giá trị đơn tối thiểu (đ)">
              <input
                name="GiaTriToiThieu"
                type="number"
                defaultValue={current?.GiaTriToiThieu ?? 0}
                min={0}
                required
              />
            </Field>
            <Field label="Bắt đầu (giờ Việt Nam)">
              <input
                name="NgayBatDau"
                type="datetime-local"
                defaultValue={localTime(current?.NgayBatDau ?? new Date())}
                required
              />
            </Field>
            <Field label="Hết hạn (giờ Việt Nam)">
              <input
                name="NgayHetHan"
                type="datetime-local"
                defaultValue={localTime(
                  current?.NgayHetHan ?? new Date(Date.now() + 30 * 86400_000),
                )}
                required
              />
            </Field>
            <Field label="Giới hạn lượt dùng">
              <input
                name="SoLuotToiDa"
                type="number"
                defaultValue={current?.SoLuotToiDa ?? 40}
                min={Math.max(1, current?.SoLuotDaDung ?? 0)}
                required
              />
            </Field>
            <Field label="Trạng thái">
              <select
                name="TrangThai"
                defaultValue={current?.TrangThai ?? COUPON.active}
              >
                <option>{COUPON.active}</option>
                <option>{COUPON.inactive}</option>
              </select>
            </Field>
            {error && <Notice error>{error}</Notice>}
            <button className="primary" disabled={busy}>
              Lưu mã giảm giá
            </button>
          </form>
        </Modal>
      )}
    </>
  );
}
