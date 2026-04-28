import Link from "next/link";
import { EventCard } from "@/components/EventCard";
import { getPublicRotationEvents } from "@/lib/data";
import { filterAndSortEvents, publicEventSortOptions } from "@/lib/filters";

interface HomeProps {
  searchParams: Promise<{
    region?: string;
    maxPrice?: string;
    minAge?: string;
    maxAge?: string;
    sort?: string;
  }>;
}

export default async function Home({ searchParams }: HomeProps) {
  const params = await searchParams;
  const events = await getPublicRotationEvents();
  const filteredEvents = filterAndSortEvents(events, {
    region: params.region || undefined,
    maxPrice: parseOptionalNumber(params.maxPrice),
    minAge: parseOptionalNumber(params.minAge),
    maxAge: parseOptionalNumber(params.maxAge),
    sort: publicEventSortOptions.some((option) => option.value === params.sort)
      ? (params.sort as (typeof publicEventSortOptions)[number]["value"])
      : "date_asc"
  });
  const regions = Array.from(
    new Set(events.map((event) => event.region).filter(Boolean))
  ) as string[];
  const prices = events
    .flatMap((event) => [event.priceMin, event.priceMax])
    .filter((price): price is number => typeof price === "number");

  const minPriceLabel = prices.length > 0
    ? Math.min(...prices).toLocaleString("ko-KR")
    : null;

  const regionCounts = new Map<string, number>();
  for (const event of events) {
    if (event.region) {
      regionCounts.set(event.region, (regionCounts.get(event.region) ?? 0) + 1);
    }
  }

  const advancedFiltersActive = Boolean(
    params.maxPrice || params.minAge || params.maxAge || (params.sort && params.sort !== "date_asc")
  );

  return (
    <main className="page">
      <section className="hero">
        <h1>이번 주, 마음에 드는 로테이션 소개팅을 골라보세요.</h1>
        <p>
          인스타그램과 블로그를 일일이 돌지 않아도 됩니다. 승인된 주관사 채널의 정보만
          모아 지역·가격·연령대를 한눈에 비교하고, 마음에 드는 모임은 바로 주관사
          페이지로 연결해 드려요.
        </p>
        <div className="hero-stats" aria-label="요약 정보">
          <div className="hero-stat">
            <span className="label">전체 모임</span>
            <span className="value">
              {events.length}
              <span className="unit">개</span>
            </span>
          </div>
          <div className="hero-stat">
            <span className="label">활동 지역</span>
            <span className="value">
              {regions.length}
              <span className="unit">곳</span>
            </span>
          </div>
          <div className="hero-stat">
            <span className="label">최저가</span>
            <span className="value">
              {minPriceLabel ? `₩${minPriceLabel}` : "—"}
              <span className="unit">부터</span>
            </span>
          </div>
          <div className="hero-stat">
            <span className="label">정보 갱신</span>
            <span className="value">
              매일
              <span className="unit">09시</span>
            </span>
          </div>
        </div>
      </section>

      <section className="filterbar reveal-soft" aria-label="필터">
        <div className="region-chips" role="navigation" aria-label="지역 빠른 필터">
          <span className="chip-label">지역</span>
          <Link className="chip" data-active={!params.region} href="/">
            전체 <span className="count">{events.length}</span>
          </Link>
          {regions.map((region) => (
            <Link
              key={region}
              className="chip"
              data-active={params.region === region}
              href={`/?region=${encodeURIComponent(region)}`}
            >
              {region} <span className="count">{regionCounts.get(region) ?? 0}</span>
            </Link>
          ))}
        </div>

        <details className="advanced" open={advancedFiltersActive}>
          <summary>가격·연령대로 더 자세히 거르기</summary>
          <form className="filter-form" action="/" aria-label="이벤트 필터와 정렬">
            <input type="hidden" name="region" value={params.region ?? ""} />
            <label>
              최대 가격
              <input
                name="maxPrice"
                inputMode="numeric"
                placeholder="50000"
                defaultValue={params.maxPrice ?? ""}
              />
            </label>
            <label>
              최소 연령
              <input
                name="minAge"
                inputMode="numeric"
                placeholder="28"
                defaultValue={params.minAge ?? ""}
              />
            </label>
            <label>
              최대 연령
              <input
                name="maxAge"
                inputMode="numeric"
                placeholder="34"
                defaultValue={params.maxAge ?? ""}
              />
            </label>
            <label>
              정렬
              <select name="sort" defaultValue={params.sort ?? "date_asc"}>
                {publicEventSortOptions.map((option) => (
                  <option key={option.value} value={option.value}>
                    {option.label}
                  </option>
                ))}
              </select>
            </label>
            <button className="btn-apply" type="submit">
              적용하기
            </button>
          </form>
        </details>
      </section>

      <section aria-labelledby="events-heading">
        <header className="grid-head">
          <h2 id="events-heading">
            {params.region ? `${params.region}에서 열리는 모임` : "전체 모임"}
          </h2>
          <span className="count">
            <strong>{filteredEvents.length}</strong> / {events.length}개 표시 중
          </span>
        </header>

        {filteredEvents.length === 0 ? (
          <div className="empty">
            <h3>지금은 보여드릴 모임이 없어요.</h3>
            <p>
              필터를 살짝 조정해 보시거나, 승인된 주관사 채널에서 새 모임이 등록될
              때까지 잠시만 기다려 주세요.
            </p>
          </div>
        ) : (
          <div className="grid">
            {filteredEvents.map((event) => (
              <EventCard event={event} key={event.id} />
            ))}
          </div>
        )}
      </section>
    </main>
  );
}

function parseOptionalNumber(value: string | undefined): number | undefined {
  if (!value) return undefined;
  const parsed = Number(value);
  return Number.isFinite(parsed) ? parsed : undefined;
}
