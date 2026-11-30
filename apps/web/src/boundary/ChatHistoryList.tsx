import { useState } from "react";
import { formatDate } from "@vnwatch/shared";
import { useRemote } from "../api";
import { Busy, Notice } from "../components";
import type { Conversation } from "../types";

export function ChatHistoryList({
  currentId,
  disabled,
  error,
  onSelect,
}: {
  currentId?: string;
  disabled: boolean;
  error: string;
  onSelect: (id: string) => void;
}) {
  const [page, setPage] = useState(1);
  const {
    data,
    busy,
    error: loadError,
    reload,
  } = useRemote<{
    data: Conversation[];
    hasMore: boolean;
  }>(`/chatbot/hoi-thoai?trang=${page}`);
  return (
    <section
      className="chat-thread chat-history"
      id="vnwatch-chat-history"
      aria-label="Lịch sử chat"
    >
      <h2>Lịch sử chat</h2>
      {busy && <Busy />}
      {loadError && (
        <>
          <Notice error>{loadError}</Notice>
          <button type="button" className="outline" onClick={reload}>
            Thử lại
          </button>
        </>
      )}
      {error && <Notice error>{error}</Notice>}
      {data?.data.length === 0 && <p>Bạn chưa có đoạn chat nào ở trang này.</p>}
      {data && data.data.length > 0 && (
        <ul className="chat-history-list">
          {data.data.map((row) => (
            <li key={row.MaHoiThoai}>
              <button
                type="button"
                className="chat-history-item"
                disabled={disabled}
                aria-current={row.MaHoiThoai === currentId ? "true" : undefined}
                onClick={() => onSelect(row.MaHoiThoai)}
              >
                <strong>{row.TieuDe || "Hội thoại tư vấn"}</strong>
                <time dateTime={row.NgayCapNhat}>
                  {formatDate(row.NgayCapNhat, true)}
                </time>
              </button>
            </li>
          ))}
        </ul>
      )}
      {(page > 1 || data?.hasMore) && (
        <div className="actions">
          <button
            type="button"
            className="outline"
            disabled={disabled || busy || page === 1}
            onClick={() => setPage(page - 1)}
          >
            Trang trước
          </button>
          <button
            type="button"
            className="outline"
            disabled={disabled || busy || !data?.hasMore}
            onClick={() => setPage(page + 1)}
          >
            Trang sau
          </button>
        </div>
      )}
    </section>
  );
}
