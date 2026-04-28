import type { Metadata } from "next";
import Link from "next/link";
import { JetBrains_Mono } from "next/font/google";
import "./globals.css";

const jetbrainsMono = JetBrains_Mono({
  subsets: ["latin"],
  variable: "--font-jetbrains",
  display: "swap"
});

export const metadata: Metadata = {
  title: "rosomia — 로테이션 소개팅 모아보기",
  description:
    "흩어진 로테이션 소개팅 정보를 한곳에 모아 지역·가격·연령대를 한눈에 비교하고 바로 신청할 수 있도록 도와줍니다."
};

export default function RootLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="ko" className={jetbrainsMono.variable}>
      <body>
        <header className="masthead">
          <Link className="brand" href="/">
            <span className="brand-mark" aria-hidden="true" />
            rosomia
          </Link>
          <span className="masthead-tag">로테이션 소개팅, 한눈에 비교</span>
        </header>
        {children}
        <footer className="footer">
          rosomia는 정보 비교만 제공해요. 신청과 결제는 항상 주관사 페이지에서 직접
          진행됩니다.
        </footer>
      </body>
    </html>
  );
}
