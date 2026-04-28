import { AdminDashboard } from "@/components/AdminDashboard";
import { isAdminConfigured, isAdminSession } from "@/lib/admin-auth";
import { getAdminDashboardData } from "@/lib/data";
import { loginAdmin, logoutAdmin } from "./actions";

interface AdminPageProps {
  searchParams: Promise<{
    error?: string;
    notice?: string;
  }>;
}

export default async function AdminPage({ searchParams }: AdminPageProps) {
  const params = await searchParams;
  const configured = isAdminConfigured();
  const admin = await isAdminSession();

  if (!configured) {
    return (
      <main className="page">
        <section className="panel">
          <span className="eyebrow">private admin</span>
          <h1>Admin 비활성화</h1>
          <p>
            공개 사용자는 이벤트 정보를 로그인 없이 볼 수 있지만, 이벤트 관리 페이지는
            비공개입니다. `.env`에 `ADMIN_PASSWORD`와 `ADMIN_SESSION_SECRET`을 설정하면
            admin 페이지를 사용할 수 있습니다.
          </p>
        </section>
      </main>
    );
  }

  if (!admin) {
    return (
      <main className="page">
        <section className="panel">
          <span className="eyebrow">private admin</span>
          <h1>관리자 인증</h1>
          <p>
            이벤트 승인과 freshness 확인은 관리자만 접근할 수 있습니다.
          </p>
          {params.error ? <div className="alert">오류: {params.error}</div> : null}
          <form action={loginAdmin} className="form-stack">
            <label>
              Admin password
              <input name="password" type="password" autoComplete="current-password" required />
            </label>
            <button className="cta" type="submit">
              Admin 입장
            </button>
          </form>
        </section>
      </main>
    );
  }

  const data = await getAdminDashboardData();

  return (
    <main className="page">
      <section className="toolbar" style={{ display: "flex", justifyContent: "space-between", alignItems: "flex-start", gap: "1rem", marginBottom: "1.5rem" }}>
        <div>
          <span className="eyebrow">private admin</span>
          <h1>이벤트 승인과 관리</h1>
          <p>
            검토 대기 이벤트를 승인하면 메인에 노출됩니다. 보류·거절된 이벤트는 공개되지 않으며
            언제든 다시 검토 대기로 되돌릴 수 있습니다.
          </p>
        </div>
        <form action={logoutAdmin}>
          <button className="cta secondary-button" type="submit">
            로그아웃
          </button>
        </form>
      </section>

      {params.notice ? <div className="alert">알림: {params.notice}</div> : null}
      {params.error ? <div className="alert">오류: {params.error}</div> : null}

      <AdminDashboard data={data} />
    </main>
  );
}
