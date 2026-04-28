import Link from "next/link";
import { notFound } from "next/navigation";
import { formatAgeRange, formatPrice } from "@/lib/event-format";
import { getPublicRotationEventById } from "@/lib/data";
import type { RotationEvent } from "@/lib/types";

interface DetailProps {
  params: Promise<{ id: string }>;
}

const freshnessLabels: Record<RotationEvent["freshnessStatus"], string> = {
  fresh: "최신 정보",
  needs_review: "확인 필요",
  stale: "오래된 정보",
  incomplete: "정보 부족"
};

const KOREAN_WEEKDAYS = ["일", "월", "화", "수", "목", "금", "토"];

function formatHeadlineDate(date: string | null): { primary: string; small: string } {
  if (!date) return { primary: "날짜 미정", small: "" };

  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return { primary: date, small: "" };

  return {
    primary: `${parsed.getMonth() + 1}월 ${parsed.getDate()}일`,
    small: `${KOREAN_WEEKDAYS[parsed.getDay()] ?? ""}요일`
  };
}

function formatHeadlinePrice(event: RotationEvent): { primary: string; small: string; isAccent: boolean } {
  const formatWon = (value: number) => `₩${value.toLocaleString("ko-KR")}`;

  if (typeof event.priceCommon === "number") {
    return { primary: formatWon(event.priceCommon), small: "공통 가격", isAccent: true };
  }

  if (typeof event.priceMan === "number" && typeof event.priceWoman === "number") {
    const min = Math.min(event.priceMan, event.priceWoman);
    const max = Math.max(event.priceMan, event.priceWoman);
    return {
      primary: `${formatWon(min)}~${formatWon(max)}`,
      small: "성별 가격 상이",
      isAccent: true
    };
  }

  return { primary: event.priceText ?? "가격 미정", small: "", isAccent: Boolean(event.priceText) };
}

function formatHeadlineAge(event: RotationEvent): { primary: string; small: string } {
  const range = formatAgeRange(event);
  if (!range) return { primary: "연령 미정", small: "" };
  return { primary: range, small: "참여 연령대" };
}

export default async function EventDetail({ params }: DetailProps) {
  const { id } = await params;
  const event = await getPublicRotationEventById(id);
  if (!event) notFound();

  const dateLabel = formatHeadlineDate(event.date);
  const priceLabel = formatHeadlinePrice(event);
  const ageLabel = formatHeadlineAge(event);
  const fullPriceText = formatPrice(event);

  const lastChecked = event.lastCheckedAt
    ? new Date(event.lastCheckedAt).toLocaleString("ko-KR")
    : "확인 전";

  return (
    <main className="page">
      <article className="detail">
        <Link className="detail-back" href="/">
          ← 모임 목록
        </Link>

        <div className="detail-tags reveal-soft">
          <span className={`status status-${event.freshnessStatus}`}>
            {freshnessLabels[event.freshnessStatus]}
          </span>
          {event.region ? <span className="pill">{event.region}</span> : null}
        </div>

        <h1 className="detail-title reveal-soft">{event.title}</h1>
        {event.concept ? <p className="detail-concept reveal-soft">{event.concept}</p> : null}

        <dl className="detail-headline reveal">
          <div>
            <dt>날짜</dt>
            <dd>
              {dateLabel.primary}
              {dateLabel.small ? <small>{dateLabel.small}</small> : null}
            </dd>
          </div>
          <div>
            <dt>가격</dt>
            <dd className={priceLabel.isAccent ? "is-accent" : ""}>
              {priceLabel.primary}
              {priceLabel.small ? <small>{priceLabel.small}</small> : null}
            </dd>
          </div>
          <div>
            <dt>연령</dt>
            <dd>
              {ageLabel.primary}
              {ageLabel.small ? <small>{ageLabel.small}</small> : null}
            </dd>
          </div>
          {event.capacity ? (
            <div>
              <dt>정원</dt>
              <dd>
                {event.capacity}명
                <small>모집 인원</small>
              </dd>
            </div>
          ) : null}
        </dl>

        {event.applicationUrl ? (
          <div className="reveal">
            <a className="detail-cta" href={event.applicationUrl} target="_blank" rel="noreferrer">
              주관사 페이지에서 신청하기
              <span className="arrow" aria-hidden="true">→</span>
            </a>
            <p className="detail-note">
              신청과 결제는 주관사 페이지에서 직접 진행됩니다. rosomia는 정보 비교만
              제공합니다.
            </p>
          </div>
        ) : (
          <div className="empty">
            <h3>아직 신청 링크가 준비되지 않았어요.</h3>
            <p>주관사 페이지에서 모집이 시작되면 다시 안내해 드릴게요.</p>
          </div>
        )}

        <section className="detail-section reveal-soft">
          <h3>모임 자세히</h3>
          <dl>
            {event.region ? (
              <div className="detail-row">
                <dt>지역</dt>
                <dd>{event.region}</dd>
              </div>
            ) : null}
            {fullPriceText ? (
              <div className="detail-row">
                <dt>가격 안내</dt>
                <dd>{fullPriceText}</dd>
              </div>
            ) : null}
            {event.genderPriceNotes ? (
              <div className="detail-row">
                <dt>비고</dt>
                <dd>{event.genderPriceNotes}</dd>
              </div>
            ) : null}
            {event.ageRangeText ? (
              <div className="detail-row">
                <dt>연령 안내</dt>
                <dd>{event.ageRangeText}</dd>
              </div>
            ) : null}
            {event.sourceUrl ? (
              <div className="detail-row">
                <dt>원문</dt>
                <dd>
                  <a href={event.sourceUrl} target="_blank" rel="noreferrer" style={{ color: "var(--accent-deep)", textDecoration: "underline" }}>
                    출처 페이지 열기
                  </a>
                </dd>
              </div>
            ) : null}
            <div className="detail-row">
              <dt>최근 확인</dt>
              <dd>{lastChecked}</dd>
            </div>
          </dl>
        </section>
      </article>
    </main>
  );
}
