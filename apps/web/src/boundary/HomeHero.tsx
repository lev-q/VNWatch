import { useEffect, useRef, useState, type TouchEvent } from "react";
import { ChevronLeft, ChevronRight, Pause, Play } from "lucide-react";
import { Link } from "react-router-dom";

const banners = [
  {
    image: "/images/vnwatch-hero.webp",
    label: "Bộ sưu tập VNWatch",
    title: ["Dấu ấn", "thời gian"],
    description:
      "Chọn chiếc đồng hồ hợp với phong cách của bạn, từ vẻ thanh lịch cổ điển đến thiết kế thể thao.",
    action: "Khám phá bộ sưu tập",
    link: "#san-pham",
  },
  {
    image: "/images/vnwatch-hero-japan.webp",
    label: "Thiết kế Nhật Bản",
    title: ["Nhịp sống", "năng động"],
    description: "Khám phá Seiko với những thiết kế phù hợp để đeo mỗi ngày.",
    action: "Xem đồng hồ Seiko",
    link: "/thuong-hieu/Seiko",
  },
  {
    image: "/images/vnwatch-hero-swiss.webp",
    label: "Phong cách Thụy Sĩ",
    title: ["Vẻ đẹp", "cổ điển"],
    description:
      "Khám phá các mẫu Longines với mặt số thanh lịch và đường nét tinh tế.",
    action: "Xem đồng hồ Longines",
    link: "/thuong-hieu/Longines",
  },
];
const motionQuery = "(prefers-reduced-motion: reduce)";
const interval = 7200;
const initialFrame = { current: 0, previous: -1, direction: 1 };

export function HomeHero() {
  const [frame, setFrame] = useState(initialFrame);
  const [autoplay, setAutoplay] = useState(true);
  const [reducedMotion, setReducedMotion] = useState(
    () => window.matchMedia(motionQuery).matches,
  );
  const [hovered, setHovered] = useState(false);
  const [visible, setVisible] = useState(false);
  const [foreground, setForeground] = useState(() => !document.hidden);
  const region = useRef<HTMLElement>(null);
  const touchStart = useRef<{ x: number; y: number } | null>(null);
  const rotating =
    autoplay && !reducedMotion && !hovered && visible && foreground;

  useEffect(() => {
    const preferences = window.matchMedia(motionQuery);
    const updateMotion = () => setReducedMotion(preferences.matches);
    const updateForeground = () => setForeground(!document.hidden);
    preferences.addEventListener("change", updateMotion);
    document.addEventListener("visibilitychange", updateForeground);
    const observer = new IntersectionObserver(
      ([entry]) => setVisible(entry.intersectionRatio >= 0.5),
      { threshold: 0.5 },
    );
    if (region.current) observer.observe(region.current);
    return () => {
      preferences.removeEventListener("change", updateMotion);
      document.removeEventListener("visibilitychange", updateForeground);
      observer.disconnect();
    };
  }, []);

  useEffect(() => {
    if (!rotating) return;
    const timer = window.setTimeout(() => {
      setFrame(({ current }) => ({
        current: (current + 1) % banners.length,
        previous: current,
        direction: 1,
      }));
    }, interval);
    return () => window.clearTimeout(timer);
  }, [rotating, frame.current]);

  function select(index: number, direction = Math.sign(index - frame.current)) {
    const next = (index + banners.length) % banners.length;
    if (next === frame.current) return;
    setAutoplay(false);
    setFrame({ current: next, previous: frame.current, direction });
  }

  function finishSwipe(event: TouchEvent<HTMLDivElement>) {
    const start = touchStart.current;
    touchStart.current = null;
    if (!start || event.touches.length || event.changedTouches.length !== 1)
      return;
    const touch = event.changedTouches[0];
    const x = touch.clientX - start.x;
    const y = touch.clientY - start.y;
    if (Math.abs(x) < 48 || Math.abs(x) < Math.abs(y) * 1.35) return;
    const direction = x < 0 ? 1 : -1;
    select(frame.current + direction, direction);
  }

  return (
    <section
      ref={region}
      className="hero"
      aria-label="Bộ sưu tập VNWatch"
      aria-roledescription="băng chuyền"
      data-direction={frame.direction < 0 ? "back" : "forward"}
      onPointerEnter={(event) => {
        if (event.pointerType === "mouse") setHovered(true);
      }}
      onPointerLeave={() => setHovered(false)}
      onFocusCapture={(event) => {
        if (
          event.target.matches(":focus-visible") &&
          !event.currentTarget.contains(event.relatedTarget)
        ) {
          setAutoplay(false);
        }
      }}
    >
      <div
        className="wrap hero-controls"
        aria-label="Điều khiển banner"
        role="group"
      >
        {!reducedMotion && (
          <button
            type="button"
            className="hero-control"
            onClick={() => setAutoplay((value) => !value)}
            aria-label={autoplay ? "Tạm dừng banner" : "Tự động chuyển banner"}
            title={autoplay ? "Tạm dừng banner" : "Tự động chuyển banner"}
          >
            {autoplay ? (
              <Pause size={17} aria-hidden />
            ) : (
              <Play size={17} aria-hidden />
            )}
          </button>
        )}
        <button
          type="button"
          className="hero-control"
          onClick={() => select(frame.current - 1, -1)}
          aria-label="Banner trước"
        >
          <ChevronLeft size={20} aria-hidden />
        </button>
        {banners.map((item, index) => (
          <button
            key={item.image}
            type="button"
            className="hero-dot"
            aria-label={item.label}
            aria-pressed={index === frame.current}
            onClick={() => select(index)}
          >
            <span />
          </button>
        ))}
        <button
          type="button"
          className="hero-control"
          onClick={() => select(frame.current + 1, 1)}
          aria-label="Banner tiếp theo"
        >
          <ChevronRight size={20} aria-hidden />
        </button>
      </div>
      <div
        className="hero-stage"
        aria-live={rotating ? "off" : "polite"}
        onTouchStart={(event) => {
          const touch = event.touches[0];
          touchStart.current =
            event.touches.length === 1
              ? { x: touch.clientX, y: touch.clientY }
              : null;
        }}
        onTouchEnd={finishSwipe}
        onTouchCancel={() => {
          touchStart.current = null;
        }}
      >
        {banners.map((item, index) => {
          const current = index === frame.current;
          const state = current
            ? frame.previous < 0
              ? "initial"
              : "current"
            : index === frame.previous
              ? "previous"
              : "hidden";
          return (
            <div
              key={item.image}
              className="hero-slide"
              data-state={state}
              aria-hidden={!current}
            >
              <img
                src={item.image}
                alt=""
                fetchPriority={index === 0 ? "high" : "low"}
                decoding={index === 0 ? "auto" : "async"}
                draggable={false}
              />
              <div className="wrap hero-inner">
                <div>
                  <p className="eyebrow">{item.label}</p>
                  <h1>
                    {item.title[0]}
                    <br />
                    {item.title[1]}
                    <span>.</span>
                  </h1>
                  <p>{item.description}</p>
                  <Link
                    className="hero-cta"
                    to={item.link}
                    tabIndex={current ? undefined : -1}
                  >
                    {item.action}
                  </Link>
                </div>
              </div>
            </div>
          );
        })}
      </div>
      {rotating && (
        <span key={frame.current} className="hero-progress" aria-hidden />
      )}
    </section>
  );
}
