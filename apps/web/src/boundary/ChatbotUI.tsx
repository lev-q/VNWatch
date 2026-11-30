import { useEffect, useRef, useState, type FormEvent } from "react";
import { Link, useLocation } from "react-router-dom";
import {
  History as HistoryIcon,
  MessageCircle,
  Plus,
  Send,
  X,
} from "lucide-react";
import { CHAT, formatVND, M, ROLE, SENDER } from "@vnwatch/shared";
import { api, errorText } from "../api";
import { Field, Notice } from "../components";
import { useShop } from "../shop";
import type { Conversation, History, Product } from "../types";
import { ChatHistoryList } from "./ChatHistoryList";

const topics = [
  "Tư vấn chọn đồng hồ",
  "Tìm dây đeo đồng hồ",
  "Chính sách bảo hành & đổi trả",
  "Giao hàng và thanh toán",
  "Tra cứu đơn hàng",
  "Gặp nhân viên tư vấn",
];
export function ChatbotUI() {
  const { user, ready } = useShop();
  const location = useLocation();
  const [open, setOpen] = useState(false),
    [storedHistory, setHistory] = useState<History | null>(null),
    [draft, setDraft] = useState(""),
    [showHistory, setShowHistory] = useState(false),
    [loadingOlder, setLoadingOlder] = useState(false),
    [busy, setBusy] = useState(false),
    [error, setError] = useState("");
  const [failed, setFailed] = useState<{
      noiDung: string;
      clientMsgId: string;
    } | null>(null),
    [notice, setNotice] = useState(""),
    [products, setProducts] = useState<Record<string, Product>>({});
  const thread = useRef<HTMLDivElement>(null);
  const field = useRef<HTMLInputElement>(null);
  const scrollAnchor = useRef<{ top: number; height: number }>();
  const configKey = `vnwatch.chat.${user?.MaTK ?? "guest"}`;
  const previousIdentity = useRef(configKey);
  const history = previousIdentity.current === configKey ? storedHistory : null;
  const id = history?.current.MaHoiThoai;
  const canViewHistory = ready && user?.VaiTro === ROLE.customer;
  const offline =
    history?.current.TrangThai === CHAT.waiting &&
    !history.online &&
    !history.hasContact;
  const activeId = useRef<string>();
  useEffect(() => {
    if (previousIdentity.current !== configKey) {
      previousIdentity.current = configKey;
      activeId.current = undefined;
      scrollAnchor.current = undefined;
      setHistory(null);
      setDraft("");
      setShowHistory(false);
      setLoadingOlder(false);
      setFailed(null);
      setProducts({});
      setBusy(false);
      setNotice("");
      setError("");
    }
  }, [configKey]);
  useEffect(() => {
    setOpen(false);
  }, [location.pathname]);
  useEffect(() => {
    if (!open || !ready || id) return;
    let alive = true;
    let stored: string | null = null;
    try {
      stored = localStorage.getItem(configKey);
    } catch {
      // A conversation still works with storage disabled.
    }
    setError("");
    setBusy(true);
    void api<Conversation>(
      "/chatbot/hoi-thoai",
      "POST",
      stored ? { id: stored } : {},
    )
      .then(async (row) => {
        if (!alive) return;
        remember(row.MaHoiThoai);
        const saved = await api<History>(
          `/chatbot/hoi-thoai/${row.MaHoiThoai}`,
        );
        if (alive) {
          activeId.current = row.MaHoiThoai;
          setHistory(saved);
        }
      })
      .catch((e) => {
        if (alive) setError(errorText(e));
      })
      .finally(() => {
        if (alive) setBusy(false);
      });
    return () => {
      alive = false;
    };
  }, [open, ready, id, configKey]);
  useEffect(() => {
    if (
      !open ||
      !id ||
      ![CHAT.waiting, CHAT.staff].some((s) => s === history?.current.TrangThai)
    )
      return;
    let alive = true;
    const poll = () => {
      void api<History>(`/chatbot/hoi-thoai/${id}`)
        .then((value) => {
          if (alive && activeId.current === id) refreshMessages(value);
        })
        .catch(() => undefined);
    };
    const timer = setInterval(poll, 3000);
    return () => {
      alive = false;
      clearInterval(timer);
    };
  }, [open, id, history?.current.TrangThai]);
  useEffect(() => {
    const ids = Array.from(
      new Set(history?.messages.flatMap((m) => m.products ?? []) ?? []),
    );
    if (!ids.length) return;
    const request = new AbortController();
    for (let start = 0; start < ids.length; start += 30)
      void api<Product[]>(
        "/chatbot/san-pham",
        "POST",
        { ids: ids.slice(start, start + 30) },
        { signal: request.signal },
      )
        .then((rows) => {
          if (!request.signal.aborted)
            setProducts((current) => ({
              ...current,
              ...Object.fromEntries(rows.map((i) => [i.MaSP, i])),
            }));
        })
        .catch(() => undefined);
    return () => {
      request.abort();
    };
  }, [history?.messages.length, id]);
  useEffect(() => {
    const el = thread.current;
    if (!el) return;
    const anchor = scrollAnchor.current;
    scrollAnchor.current = undefined;
    el.scrollTop = anchor
      ? anchor.top + el.scrollHeight - anchor.height
      : el.scrollHeight;
  }, [history?.messages.length, open, busy, showHistory]);
  useEffect(() => {
    if (open && !showHistory) field.current?.focus();
  }, [open, id, showHistory]);
  function remember(id: string) {
    try {
      localStorage.setItem(configKey, id);
    } catch {
      // A conversation still works with storage disabled.
    }
  }
  function refreshMessages(next: History) {
    setHistory((current) => {
      if (current?.current.MaHoiThoai !== next.current.MaHoiThoai)
        return current;
      const older = current.messages.filter(
        (message) => message.id < (next.messages[0]?.id ?? Infinity),
      );
      return older.length
        ? {
            ...next,
            messages: [...older, ...next.messages],
            hasOlder: current.hasOlder,
          }
        : next;
    });
  }
  function activateChat(next: History) {
    remember(next.current.MaHoiThoai);
    activeId.current = next.current.MaHoiThoai;
    scrollAnchor.current = undefined;
    setHistory(next);
    setShowHistory(false);
    setDraft("");
    setFailed(null);
    setNotice("");
    setProducts({});
  }
  async function selectChat(threadId: string) {
    if (busy || loadingOlder) return;
    setBusy(true);
    setError("");
    try {
      const next = await api<History>(`/chatbot/hoi-thoai/${threadId}`);
      if (previousIdentity.current === configKey) activateChat(next);
    } catch (e) {
      if (previousIdentity.current === configKey) setError(errorText(e));
    } finally {
      if (previousIdentity.current === configKey) setBusy(false);
    }
  }
  async function loadOlderMessages() {
    const before = history?.messages[0]?.id;
    if (!id || before === undefined || busy || loadingOlder) return;
    setLoadingOlder(true);
    setError("");
    try {
      const older = await api<History>(
        `/chatbot/hoi-thoai/${id}?before=${before}`,
      );
      if (activeId.current !== id) return;
      const element = thread.current;
      if (element)
        scrollAnchor.current = {
          top: element.scrollTop,
          height: element.scrollHeight,
        };
      setHistory((current) =>
        current?.current.MaHoiThoai === id
          ? {
              ...current,
              messages: [...older.messages, ...current.messages],
              hasOlder: older.hasOlder,
            }
          : current,
      );
    } catch (e) {
      if (activeId.current === id) setError(errorText(e));
    } finally {
      if (previousIdentity.current === configKey) setLoadingOlder(false);
    }
  }
  async function startNewChat() {
    if (busy || loadingOlder || !ready) return;
    setBusy(true);
    setError("");
    try {
      const row = await api<Conversation>("/chatbot/hoi-thoai", "POST", {});
      if (previousIdentity.current !== configKey) return;
      activateChat({ current: row, messages: [] });
    } catch (e) {
      if (previousIdentity.current === configKey) setError(errorText(e));
    } finally {
      if (previousIdentity.current === configKey) setBusy(false);
    }
  }
  async function clickGui(
    text: string,
    again?: { noiDung: string; clientMsgId: string },
  ) {
    if (!id || busy || loadingOlder) return;
    const noiDung = text.trim();
    if (!noiDung) return;
    const request = again ?? { noiDung, clientMsgId: crypto.randomUUID() };
    setBusy(true);
    setError("");
    setNotice("");
    setDraft("");
    try {
      const next = await api<History>(
        `/chatbot/hoi-thoai/${id}/tin-nhan`,
        "POST",
        request,
      );
      if (previousIdentity.current !== configKey) return;
      refreshMessages(next);
      setFailed(null);
    } catch (e) {
      if (previousIdentity.current !== configKey) return;
      setError(errorText(e));
      setFailed(request);
      const latest = await api<History>(`/chatbot/hoi-thoai/${id}`).catch(
        () => null,
      );
      if (latest && previousIdentity.current === configKey)
        refreshMessages(latest);
    } finally {
      if (previousIdentity.current === configKey) setBusy(false);
    }
  }
  async function handoff() {
    if (!id || busy || loadingOlder) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<{ online: boolean }>(
        `/chatbot/hoi-thoai/${id}/chuyen-tiep`,
        "POST",
        {},
      );
      if (previousIdentity.current !== configKey) return;
      setFailed(null);
      setNotice(
        r.online
          ? "Đã chuyển tiếp. Nhân viên sẽ phản hồi trong khung chat."
          : "Nhân viên hiện chưa trực tuyến. Bạn có thể để lại thông tin.",
      );
      const next = await api<History>(`/chatbot/hoi-thoai/${id}`);
      if (previousIdentity.current === configKey) refreshMessages(next);
    } catch (e) {
      if (previousIdentity.current === configKey) setError(errorText(e));
    } finally {
      if (previousIdentity.current === configKey) setBusy(false);
    }
  }
  async function contact(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    if (!id || busy || loadingOlder) return;
    setBusy(true);
    setError("");
    try {
      const r = await api<{ message: string }>(
        `/chatbot/hoi-thoai/${id}/lien-he`,
        "POST",
        Object.fromEntries(new FormData(e.currentTarget)),
      );
      if (previousIdentity.current !== configKey) return;
      setNotice(r.message);
      setHistory((current) =>
        current?.current.MaHoiThoai === id
          ? { ...current, hasContact: true }
          : current,
      );
    } catch (e) {
      if (previousIdentity.current === configKey) setError(errorText(e));
    } finally {
      if (previousIdentity.current === configKey) setBusy(false);
    }
  }
  const send = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    void clickGui(draft);
  };
  return (
    <>
      {!open && (
        <button
          className="chat-launch"
          aria-label="Mở trợ lý VNWatch"
          onClick={() => setOpen(true)}
        >
          <MessageCircle size={21} /> <span>Tư vấn viên</span>
        </button>
      )}
      {open && (
        <aside className="chat-panel" aria-label="Trợ lý VNWatch">
          <header className="chat-heading">
            <div className="chat-logo">
              <MessageCircle size={22} />
            </div>
            <div>
              <strong>Trợ lý VNWatch</strong>
              <small>Tư vấn mua sắm và tra cứu đơn</small>
            </div>
            <div className="chat-heading-controls">
              <button
                className="chat-new"
                type="button"
                disabled={busy || loadingOlder || !ready}
                onClick={() => void startNewChat()}
              >
                <Plus size={16} aria-hidden="true" />
                Đoạn chat mới
              </button>
              <button
                className="icon"
                type="button"
                aria-label="Đóng khung chat"
                onClick={() => setOpen(false)}
              >
                <X />
              </button>
            </div>
            {canViewHistory && (
              <button
                className="chat-new chat-history-toggle"
                type="button"
                disabled={busy || loadingOlder}
                aria-expanded={showHistory}
                aria-controls={showHistory ? "vnwatch-chat-history" : undefined}
                onClick={() => {
                  setError("");
                  setShowHistory(!showHistory);
                }}
              >
                <HistoryIcon size={16} aria-hidden="true" />
                {showHistory ? "Quay lại hội thoại" : "Lịch sử chat"}
              </button>
            )}
          </header>
          {showHistory && canViewHistory ? (
            <ChatHistoryList
              key={configKey}
              currentId={id}
              disabled={busy}
              error={error}
              onSelect={(threadId) => void selectChat(threadId)}
            />
          ) : (
            <>
              <div className="chat-thread" ref={thread}>
                <div className="bubble bot">
                  <p>
                    Xin chào! Mình có thể giúp bạn chọn đồng hồ, tìm dây đeo,
                    xem chính sách hoặc tra cứu đơn hàng. Ví dụ, bạn có thể hỏi
                    “Đồng hồ tự động mặt 40 mm, từ 5 đến 10 triệu”.
                  </p>
                </div>
                {!history?.messages.length && (
                  <div className="chat-topics">
                    {topics.map((topic) => (
                      <button
                        type="button"
                        key={topic}
                        disabled={!id || busy}
                        onClick={() => void clickGui(topic)}
                      >
                        {topic}
                      </button>
                    ))}
                  </div>
                )}
                {history?.hasOlder && (
                  <button
                    type="button"
                    className="outline"
                    disabled={busy || loadingOlder}
                    onClick={() => void loadOlderMessages()}
                  >
                    {loadingOlder
                      ? "Đang tải tin nhắn…"
                      : "Xem tin nhắn cũ hơn"}
                  </button>
                )}
                {history?.messages.map((m) => (
                  <div
                    className={`bubble ${m.sender === SENDER.customer ? "customer" : "bot"}`}
                    key={m.id}
                  >
                    {m.sender === SENDER.staff && (
                      <strong>Nhân viên VNWatch</strong>
                    )}
                    <p>{m.text}</p>
                    {m.link && <Link to={m.link}>Xem thêm</Link>}
                    {m.products?.map(
                      (pid) =>
                        products[pid] && (
                          <Link
                            className="chat-product"
                            key={pid}
                            to={`/san-pham/${pid}`}
                          >
                            {products[pid].HinhAnh && (
                              <img
                                src={products[pid].HinhAnh!}
                                alt=""
                                loading="lazy"
                              />
                            )}
                            <span>
                              <strong>{products[pid].TenSP}</strong>
                              <small>
                                {formatVND(products[pid].GiaBan)} ·{" "}
                                {products[pid].SoLuongTon
                                  ? "Còn hàng"
                                  : "Hết hàng"}
                              </small>
                              {m.reasons?.[pid] && (
                                <small>{m.reasons[pid]}</small>
                              )}
                            </span>
                          </Link>
                        ),
                    )}
                    {m.handoff &&
                      m.id === history.messages.at(-1)?.id &&
                      history.current.TrangThai === CHAT.bot && (
                        <div className="actions">
                          <button
                            className="outline"
                            type="button"
                            disabled={busy}
                            onClick={() => void handoff()}
                          >
                            {M.CHATBOT_NUT_CHUYEN_TIEP}
                          </button>
                          <button
                            type="button"
                            className="outline"
                            disabled={busy}
                            onClick={() => void clickGui("Để sau")}
                          >
                            Để sau
                          </button>
                        </div>
                      )}
                  </div>
                ))}
                {busy && (
                  <div className="bubble bot" role="status">
                    <p>{M.CHATBOT_DANG_XU_LY}</p>
                  </div>
                )}
                {notice && <Notice>{notice}</Notice>}
                {error && <Notice error>{error}</Notice>}
                {failed && (
                  <div className="actions">
                    <button
                      className="outline"
                      disabled={busy}
                      type="button"
                      onClick={() => void clickGui(failed.noiDung, failed)}
                    >
                      {M.CHATBOT_NUT_THU_LAI}
                    </button>
                    <button
                      className="outline"
                      disabled={busy}
                      type="button"
                      onClick={() => void handoff()}
                    >
                      {M.CHATBOT_NUT_LIEN_HE}
                    </button>
                  </div>
                )}
                {offline && (
                  <form className="stack" onSubmit={contact}>
                    <p>
                      Nhân viên hiện chưa trực tuyến. Bạn có thể để lại thông
                      tin để được hỗ trợ sau.
                    </p>
                    <Field label="Họ tên">
                      <input name="hoTen" required maxLength={100} />
                    </Field>
                    <Field label="Email hoặc số điện thoại">
                      <input name="lienHe" required maxLength={100} />
                    </Field>
                    <button className="primary" disabled={busy}>
                      Để lại thông tin
                    </button>
                  </form>
                )}
              </div>
              <form className="chat-input" onSubmit={send}>
                <input
                  ref={field}
                  aria-label="Nhập câu hỏi"
                  placeholder="Nhập câu hỏi của bạn"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  maxLength={1000}
                  disabled={!id || history?.current.TrangThai === CHAT.closed}
                />
                <button
                  type="submit"
                  className="primary"
                  aria-label="Gửi câu hỏi"
                  disabled={!draft.trim() || busy || loadingOlder || !id}
                >
                  <Send size={18} />
                </button>
              </form>
            </>
          )}
        </aside>
      )}
    </>
  );
}
