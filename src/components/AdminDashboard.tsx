import {
  createEvent,
  deactivateEvent,
  importEventsFromJson,
  markEventChecked,
  setEventApproval,
  updateEvent
} from "@/app/admin/actions";
import { formatAgeRange, formatPrice } from "@/lib/event-format";
import type { AdminDashboardData, RotationEvent } from "@/lib/types";

const freshnessOptions = ["fresh", "needs_review", "stale", "incomplete"] as const;

const freshnessLabels: Record<RotationEvent["freshnessStatus"], string> = {
  fresh: "최신 정보",
  needs_review: "확인 필요",
  stale: "오래된 정보",
  incomplete: "정보 부족"
};

const approvalLabels: Record<RotationEvent["approvalStatus"], string> = {
  candidate: "검토 대기",
  approved: "공개 중",
  paused: "보류",
  rejected: "거절"
};

function formatDate(date: string | null): string {
  if (!date) return "날짜 미정";
  const parsed = new Date(date);
  if (Number.isNaN(parsed.getTime())) return date;
  return parsed.toLocaleDateString("ko-KR", { year: "2-digit", month: "2-digit", day: "2-digit" });
}

function EventSummary({ event }: { event: RotationEvent }) {
  return (
    <div className="form-stack" style={{ gap: "0.3rem" }}>
      <strong style={{ fontSize: "1rem", letterSpacing: "-0.015em" }}>{event.title}</strong>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.84rem", color: "var(--ink-soft)" }}>
        <span>{formatDate(event.date)}</span>
        {event.region ? <span>· {event.region}</span> : null}
        {event.capacity ? <span>· 정원 {event.capacity}명</span> : null}
      </div>
      <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap", fontSize: "0.84rem", color: "var(--ink-soft)" }}>
        <span>{formatPrice(event) ?? "가격 미정"}</span>
        <span>· {formatAgeRange(event) ?? "연령 미정"}</span>
      </div>
      <div className="badge-row" style={{ marginTop: "0.25rem" }}>
        <span className={`status-pill status-${event.freshnessStatus}`}>{freshnessLabels[event.freshnessStatus]}</span>
        {event.applicationUrl ? (
          <a className="badge" href={event.applicationUrl} target="_blank" rel="noreferrer">
            신청 페이지 ↗
          </a>
        ) : null}
        {event.sourceUrl ? (
          <a className="badge" href={event.sourceUrl} target="_blank" rel="noreferrer">
            원문 ↗
          </a>
        ) : null}
      </div>
    </div>
  );
}

function ApprovalActions({
  event,
  options
}: {
  event: RotationEvent;
  options: Array<{ status: RotationEvent["approvalStatus"]; label: string; variant?: "primary" | "secondary" }>;
}) {
  return (
    <form action={setEventApproval} style={{ display: "flex", gap: "0.4rem", flexWrap: "wrap" }}>
      <input type="hidden" name="eventId" value={event.id} />
      {options.map((option) => (
        <button
          key={option.status}
          type="submit"
          name="approvalStatus"
          value={option.status}
          className={`cta ${option.variant === "secondary" ? "secondary-button" : ""}`}
          style={{ padding: "0.5rem 0.85rem", fontSize: "0.8rem", letterSpacing: "0.02em" }}
        >
          {option.label}
        </button>
      ))}
    </form>
  );
}

export function AdminDashboard({ data }: { data: AdminDashboardData }) {
  return (
    <div className="admin-layout">
      <section className="admin-card" style={{ gridColumn: "1 / -1" }}>
        <h2>
          검토 대기 <span style={{ color: "var(--accent)" }}>· {data.pendingEvents.length}건</span>
        </h2>
        <p>새로 가져온 이벤트는 승인 전까지 공개되지 않습니다. 한 번에 하나씩 빠르게 확인하세요.</p>
        {data.pendingEvents.length === 0 ? (
          <p style={{ color: "var(--ink-faint)" }}>검토 대기 중인 이벤트가 없습니다.</p>
        ) : (
          <div className="form-stack">
            {data.pendingEvents.map((event) => (
              <div key={event.id} className="admin-card" style={{ display: "grid", gap: "0.85rem" }}>
                <EventSummary event={event} />
                <ApprovalActions
                  event={event}
                  options={[
                    { status: "approved", label: "✓ 승인" },
                    { status: "paused", label: "⏸ 보류", variant: "secondary" },
                    { status: "rejected", label: "✕ 거절", variant: "secondary" }
                  ]}
                />
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-card" style={{ gridColumn: "1 / -1" }}>
        <h2>
          공개 중 <span style={{ color: "var(--mint)" }}>· {data.approvedEvents.length}건</span>
        </h2>
        <p>현재 사용자에게 노출되고 있는 이벤트입니다. 보류하거나 freshness를 갱신할 수 있습니다.</p>
        {data.approvedEvents.length === 0 ? (
          <p style={{ color: "var(--ink-faint)" }}>아직 공개된 이벤트가 없습니다.</p>
        ) : (
          <div className="form-stack">
            {data.approvedEvents.map((event) => (
              <div key={event.id} className="admin-card" style={{ display: "grid", gap: "0.85rem" }}>
                <EventSummary event={event} />
                <div style={{ display: "flex", gap: "0.5rem", flexWrap: "wrap" }}>
                  <ApprovalActions
                    event={event}
                    options={[
                      { status: "paused", label: "⏸ 일시 보류", variant: "secondary" },
                      { status: "rejected", label: "✕ 거절", variant: "secondary" }
                    ]}
                  />
                  <form action={deactivateEvent}>
                    <input name="eventId" type="hidden" value={event.id} />
                    <button
                      className="cta secondary-button"
                      type="submit"
                      style={{ padding: "0.5rem 0.85rem", fontSize: "0.8rem" }}
                    >
                      비활성화
                    </button>
                  </form>
                </div>
                <details>
                  <summary style={{ cursor: "pointer", fontSize: "0.84rem", color: "var(--ink-soft)" }}>
                    freshness 확인 기록 남기기
                  </summary>
                  <form action={markEventChecked} className="form-stack" style={{ marginTop: "0.6rem" }}>
                    <input name="eventId" type="hidden" value={event.id} />
                    <label>
                      결과
                      <select name="result" defaultValue="fresh">
                        {freshnessOptions.map((status) => (
                          <option key={status} value={status}>
                            {freshnessLabels[status]}
                          </option>
                        ))}
                      </select>
                    </label>
                    <label>
                      메모
                      <textarea name="notes" rows={2} placeholder="확인 메모 (선택)" />
                    </label>
                    <button className="cta" type="submit">
                      확인 기록 저장
                    </button>
                  </form>
                </details>
              </div>
            ))}
          </div>
        )}
      </section>

      <section className="admin-card" style={{ gridColumn: "1 / -1" }}>
        <h2>
          보류·거절·비활성 <span style={{ color: "var(--ink-faint)" }}>· {data.hiddenEvents.length}건</span>
        </h2>
        <p>현재 공개되지 않는 이벤트입니다. 다시 검토 대기로 돌릴 수 있습니다.</p>
        {data.hiddenEvents.length === 0 ? (
          <p style={{ color: "var(--ink-faint)" }}>숨겨진 이벤트가 없습니다.</p>
        ) : (
          <details>
            <summary style={{ cursor: "pointer", fontSize: "0.92rem", color: "var(--ink-soft)" }}>
              {data.hiddenEvents.length}건 펼쳐 보기
            </summary>
            <div className="form-stack" style={{ marginTop: "0.8rem" }}>
              {data.hiddenEvents.map((event) => (
                <div key={event.id} className="admin-card" style={{ display: "grid", gap: "0.6rem" }}>
                  <div style={{ display: "flex", justifyContent: "space-between", gap: "0.5rem", flexWrap: "wrap" }}>
                    <strong>{event.title}</strong>
                    <span className="badge">{approvalLabels[event.approvalStatus]}{event.isActive ? "" : " · 비활성"}</span>
                  </div>
                  <div style={{ fontSize: "0.84rem", color: "var(--ink-soft)" }}>
                    {formatDate(event.date)} · {event.region ?? "지역 미정"}
                  </div>
                  <ApprovalActions
                    event={event}
                    options={[
                      { status: "candidate", label: "↩ 검토 대기로", variant: "secondary" },
                      { status: "approved", label: "✓ 곧바로 승인" }
                    ]}
                  />
                </div>
              ))}
            </div>
          </details>
        )}
      </section>

      <section className="admin-card">
        <h2>오늘 확인할 이벤트</h2>
        <p>승인된 이벤트 중 freshness 갱신이 필요한 항목입니다.</p>
        {data.dueEvents.length === 0 ? (
          <p style={{ color: "var(--ink-faint)" }}>현재 확인 예정 이벤트가 없습니다.</p>
        ) : (
          <div className="form-stack">
            {data.dueEvents.map((event) => (
              <form key={event.id} action={markEventChecked} className="admin-card form-stack">
                <input name="eventId" type="hidden" value={event.id} />
                <strong>{event.title}</strong>
                <span className={`status-pill status-${event.freshnessStatus}`}>
                  {freshnessLabels[event.freshnessStatus]}
                </span>
                <select name="result" defaultValue="fresh">
                  {freshnessOptions.map((status) => (
                    <option key={status} value={status}>
                      {freshnessLabels[status]}
                    </option>
                  ))}
                </select>
                <textarea name="notes" placeholder="확인 메모" rows={2} />
                <button className="cta" type="submit">
                  확인 완료 기록
                </button>
              </form>
            ))}
          </div>
        )}
      </section>

      <section className="admin-card">
        <h2>신규 이벤트 직접 추가</h2>
        <p>한 건씩 직접 입력합니다. 필수 필드가 채워지면 곧바로 공개로 등록됩니다.</p>
        <form action={createEvent} className="form-stack">
          <label>
            제목
            <input name="title" required />
          </label>
          <label>
            날짜
            <input name="date" type="date" />
          </label>
          <label>
            지역
            <input name="region" placeholder="예: 서울 강남" />
          </label>
          <label>
            신청/주관사 링크
            <input name="applicationUrl" type="url" />
          </label>
          <label>
            원본 링크
            <input name="sourceUrl" type="url" />
          </label>
          <label>
            가격
            <input name="priceText" placeholder="예: 남성 49,000원 / 여성 29,000원" />
          </label>
          <label>
            연령대
            <input name="ageRangeText" placeholder="예: 28-34세" />
          </label>
          <label>
            컨셉
            <input name="concept" />
          </label>
          <label>
            인원수
            <input name="capacity" inputMode="numeric" />
          </label>
          <button className="cta" type="submit">
            이벤트 생성 (즉시 공개)
          </button>
        </form>
      </section>

      <section className="admin-card">
        <h2>LLM JSON 가져오기</h2>
        <p>
          여러 이벤트를 한꺼번에 가져옵니다. import한 이벤트는 자동으로 <strong>검토 대기</strong>
          상태가 되며, 위쪽 검토 대기 섹션에서 승인하면 공개됩니다.
        </p>
        <details>
          <summary>JSON 포맷 보기</summary>
          <pre className="code-sample">{`{
  "events": [
    {
      "title": "강남 직장인 로테이션",
      "date": "2026-05-20",
      "region": "서울 강남",
      "applicationUrl": "https://example.com/apply",
      "sourceUrl": "https://example.com/source",
      "priceMan": 55000,
      "priceWoman": 35000,
      "ageManMin": 28,
      "ageManMax": 34,
      "ageWomanMin": 26,
      "ageWomanMax": 32,
      "capacity": 16,
      "concept": "직장인 와인바",
      "genderPriceNotes": "성별 가격 상이"
    }
  ]
}`}</pre>
          <p>
            공통 가격은 <code>priceCommon</code>, 공통 연령대는 <code>ageMin</code>/<code>ageMax</code>.
            전체 포맷은 <code>docs/event-import-json-format.md</code> 참고.
          </p>
        </details>
        <form action={importEventsFromJson} className="form-stack">
          <label>
            JSON 파일
            <input name="jsonFile" type="file" accept="application/json,.json" />
          </label>
          <label>
            또는 JSON 붙여넣기
            <textarea
              name="jsonPayload"
              rows={8}
              placeholder='{"events":[{"title":"홍대 캐주얼 로테이션","date":"2026-05-24","region":"서울 홍대","applicationUrl":"https://...","priceMan":49000,"priceWoman":29000,"ageMin":25,"ageMax":33}]}'
            />
          </label>
          <button className="cta" type="submit">
            JSON 가져오기 (검토 대기로)
          </button>
        </form>
      </section>

      <section className="admin-card" style={{ gridColumn: "1 / -1" }}>
        <h2>이벤트 편집</h2>
        <p>승인 상태와 무관하게 모든 이벤트를 수정할 수 있습니다.</p>
        <div className="form-stack">
          {data.events.map((event) => (
            <details key={event.id} className="admin-card">
              <summary>
                <strong>{event.title}</strong> — {approvalLabels[event.approvalStatus]} · {event.isActive ? "active" : "inactive"} · {freshnessLabels[event.freshnessStatus]}
              </summary>
              <form action={updateEvent} className="form-stack">
                <input name="eventId" type="hidden" value={event.id} />
                <label>
                  제목
                  <input name="title" defaultValue={event.title} required />
                </label>
                <label>
                  날짜
                  <input name="date" type="date" defaultValue={event.date ?? ""} />
                </label>
                <label>
                  지역
                  <input name="region" defaultValue={event.region ?? ""} />
                </label>
                <label>
                  신청/주관사 링크
                  <input name="applicationUrl" type="url" defaultValue={event.applicationUrl ?? ""} />
                </label>
                <label>
                  원본 링크
                  <input name="sourceUrl" type="url" defaultValue={event.sourceUrl ?? ""} />
                </label>
                <label>
                  가격
                  <input name="priceText" defaultValue={event.priceText ?? ""} />
                </label>
                <label>
                  연령대
                  <input name="ageRangeText" defaultValue={event.ageRangeText ?? ""} />
                </label>
                <label>
                  컨셉
                  <input name="concept" defaultValue={event.concept ?? ""} />
                </label>
                <label>
                  인원수
                  <input name="capacity" inputMode="numeric" defaultValue={event.capacity ?? ""} />
                </label>
                <button className="cta" type="submit">
                  이벤트 수정
                </button>
              </form>
            </details>
          ))}
        </div>
      </section>

      <section className="admin-card" style={{ gridColumn: "1 / -1" }}>
        <h2>정보 미완성 이벤트</h2>
        <p>필수 필드(날짜·지역·링크·가격·연령대)가 빠진 이벤트는 승인되어도 공개되지 않습니다.</p>
        {data.incompleteEvents.length === 0 ? (
          <p style={{ color: "var(--ink-faint)" }}>미완성 이벤트가 없습니다.</p>
        ) : (
          <ul>
            {data.incompleteEvents.map((event) => (
              <li key={event.id}>
                <strong>{event.title}</strong> — {approvalLabels[event.approvalStatus]}
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
