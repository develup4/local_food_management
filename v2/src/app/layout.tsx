import type { Metadata, Viewport } from "next";
import "@fontsource/ibm-plex-sans-kr/400.css";
import "@fontsource/ibm-plex-sans-kr/600.css";
import "@fontsource/ibm-plex-sans-kr/700.css";
import "@fontsource/do-hyeon/400.css";
import "./globals.css";
import { Toaster } from "sonner";

export const metadata: Metadata = {
  title: "로컬푸드 재고관리",
  description: "저울이 알려주는 로컬푸드 매장 재고. 매대가 비면 농가에 바로 입고를 요청합니다.",
};
export const viewport: Viewport = { themeColor: "#371849" };

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="ko">
      <body>
        {children}
        <Toaster position="top-center" offset={68} mobileOffset={{ top: 68 }} richColors toastOptions={{ style: { fontFamily: "var(--font-sans)", fontSize: 15 } }} />
      </body>
    </html>
  );
}
