import Link from "next/link";
import type { Route } from "next";
import type { RotationEvent } from "@/lib/types";

const freshnessLabels: Record<RotationEvent["freshnessStatus"], string> = {
  fresh: "최신 정보",
  needs_review: "확인 필요",
  stale: "오래된 정보",
  incomplete: "정보 부족"
};

const KOREAN_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

interface DateLabel {
  full: string;
  weekday: string;
}

function formatCardDate(date: string | null): DateLabel {
  if (!date) return { full: "날짜 미정", weekday: "" };

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) {
    return { full: date, weekday: "" };
  }

  return {
    full: `${parsed.getMonth() + 1}월 ${parsed.getDate()}일`,
    weekday: KOREAN_WEEKDAYS[parsed.getDay()] ?? ""
  };
}

type MetaVariant = "primary" | "footnote" | "muted";

interface MetaLine {
  label?: string;
  value: string;
  variant: MetaVariant;
}

function formatWon(value: number): string {
  return `₩${value.toLocaleString("ko-KR")}`;
}

function buildPriceLines(event: RotationEvent): MetaLine[] {
  const hasSplit =
    typeof event.priceMan === "number" || typeof event.priceWoman === "number";

  if (hasSplit) {
    const lines: MetaLine[] = [];
    lines.push(
      typeof event.priceMan === "number"
        ? { label: "남", value: formatWon(event.priceMan), variant: "primary" }
        : { label: "남", value: "—", variant: "muted" }
    );
    lines.push(
      typeof event.priceWoman === "number"
        ? { label: "여", value: formatWon(event.priceWoman), variant: "primary" }
        : { label: "여", value: "—", variant: "muted" }
    );
    return lines;
  }

  if (typeof event.priceCommon === "number") {
    return [
      { value: formatWon(event.priceCommon), variant: "primary" },
      { value: "남녀 동일가", variant: "footnote" }
    ];
  }

  return [
    {
      value: event.priceText ?? "가격 미정",
      variant: event.priceText ? "primary" : "muted"
    },
    { value: "", variant: "footnote" }
  ];
}

function formatAgeRange(min: number | null, max: number | null): string | null {
  if (typeof min === "number" && typeof max === "number") return `${min}-${max}세`;
  if (typeof min === "number") return `${min}세+`;
  if (typeof max === "number") return `~${max}세`;
  return null;
}

function buildAgeLines(event: RotationEvent): MetaLine[] {
  const hasSplit =
    event.ageManMin !== null ||
    event.ageManMax !== null ||
    event.ageWomanMin !== null ||
    event.ageWomanMax !== null;

  if (hasSplit) {
    const man = formatAgeRange(event.ageManMin, event.ageManMax);
    const woman = formatAgeRange(event.ageWomanMin, event.ageWomanMax);
    return [
      man
        ? { label: "남", value: man, variant: "primary" }
        : { label: "남", value: "—", variant: "muted" },
      woman
        ? { label: "여", value: woman, variant: "primary" }
        : { label: "여", value: "—", variant: "muted" }
    ];
  }

  const common = formatAgeRange(event.ageMin, event.ageMax);
  if (common) {
    return [
      { value: common, variant: "primary" },
      { value: "남녀 동일", variant: "footnote" }
    ];
  }

  return [
    {
      value: event.ageRangeText ?? "연령 미정",
      variant: event.ageRangeText ? "primary" : "muted"
    },
    { value: "", variant: "footnote" }
  ];
}

function MetaLineRow({ line }: { line: MetaLine }) {
  return (
    <div className={`meta-line meta-line-${line.variant}`}>
      <span className="meta-line-label" aria-hidden={!line.label}>
        {line.label ?? ""}
      </span>
      <span className="meta-line-value">{line.value}</span>
    </div>
  );
}

export function EventCard({ event }: { event: RotationEvent }) {
  const dateLabel = formatCardDate(event.date);
  const priceLines = buildPriceLines(event);
  const ageLines = buildAgeLines(event);

  return (
    <Link
      href={`/events/${event.id}` as Route}
      className="card reveal"
      aria-label={`${event.title} 자세히 보기`}
    >
      <div className="card-top">
        <span className="card-date">
          {dateLabel.full}
          {dateLabel.weekday ? <span className="weekday">({dateLabel.weekday})</span> : null}
        </span>
        <span className={`status status-${event.freshnessStatus}`}>
          {freshnessLabels[event.freshnessStatus]}
        </span>
      </div>

      <div>
        {event.region ? <span className="card-region">{event.region}</span> : null}
        <h3 className="card-title">{event.title}</h3>
        {event.concept ? <p className="card-concept">{event.concept}</p> : null}
      </div>

      <dl className="card-meta">
        <div>
          <dt>가격</dt>
          <dd className="meta-stack meta-stack-price">
            {priceLines.map((line, index) => (
              <MetaLineRow key={`price-${index}`} line={line} />
            ))}
          </dd>
        </div>
        <div>
          <dt>연령</dt>
          <dd className="meta-stack">
            {ageLines.map((line, index) => (
              <MetaLineRow key={`age-${index}`} line={line} />
            ))}
          </dd>
        </div>
      </dl>

      <div className="card-extras">
        {event.capacity ? <span>정원 {event.capacity}명</span> : null}
        {event.genderPriceNotes ? <span>{event.genderPriceNotes}</span> : null}
      </div>

      <div className="card-cta">
        <span>자세히 보기</span>
        <span className="arrow" aria-hidden="true">→</span>
      </div>
    </Link>
  );
}
