# rosomia event import JSON format

Use this format when you collect rotation dating event details manually and want to import them through `/admin`.
Imported events are automatically placed in the **검토 대기 (candidate)** queue — the admin approves them
individually before they appear publicly. The JSON itself only contains event rows; no channel/source metadata
is needed.

The import format intentionally avoids display strings such as `priceText` when possible. Enter numbers into small,
predictable fields, then rosomia joins them into Korean labels on the frontend.

## Recommended shape

```json
{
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
    }
  ]
}
```

## Same price / same age example

```json
{
  "events": [
    {
      "title": "홍대 캐주얼 로테이션",
      "date": "2026-05-24",
      "region": "서울 홍대",
      "applicationUrl": "https://example.com/apply/hongdae",
      "priceCommon": 50000,
      "ageMin": 25,
      "ageMax": 33
    }
  ]
}
```

## Field rules

| Field | Required? | Format / note |
|---|---:|---|
| `title` | Yes | Event name. Import is rejected if missing. |
| `date` | Public listing required | `YYYY-MM-DD`. Use `null` if unknown; incomplete rows stay out of public listing. |
| `region` | Public listing required | Short comparable label, e.g. `서울 강남`, `서울 홍대`. |
| `applicationUrl` | Public listing required | Organizer/application link users should open. |
| `sourceUrl` | Optional | Original post/page URL used as evidence. |
| `priceMan` | Price required unless `priceWoman`/`priceCommon` exists | Number only, no comma or `원`, e.g. `55000`. |
| `priceWoman` | Price required unless `priceMan`/`priceCommon` exists | Number only, no comma or `원`, e.g. `35000`. |
| `priceCommon` | Price required unless gender price exists | Use when everyone pays the same price. |
| `ageMin` / `ageMax` | Age required unless gender age exists | Use when the same age range applies to everyone. |
| `ageManMin` / `ageManMax` | Age required unless common/gender counterpart exists | Use for male-specific age range. |
| `ageWomanMin` / `ageWomanMax` | Age required unless common/gender counterpart exists | Use for female-specific age range. |
| `capacity` | Optional | Number only, e.g. `16`; use `null` if unknown. |
| `concept` | Optional | Short theme/concept text. |

## Input tips

- Prefer `priceMan`/`priceWoman` or `priceCommon`; do not write `55,000원` in JSON.
- Prefer `ageMin`/`ageMax` or gender-specific age fields; do not write `28-34세` in JSON.
- Keep unknown optional fields omitted or set to `null`; do not invent values.
- Put one event per object in `events`.
- Legacy `priceText` and `ageRangeText` are still accepted as fallback, but new imports should avoid them.
- Incomplete rows can be imported for review, but only complete rows from an approved source channel appear publicly.
