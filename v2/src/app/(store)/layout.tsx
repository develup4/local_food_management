"use client";
import { ClipboardList, House, LayoutGrid, LogOut, Pause, Play, Settings, Sprout, Truck, Users } from "lucide-react";
import Link from "next/link";
import { usePathname, useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { toast } from "sonner";
import { simulateSale } from "@/lib/actions";
import { getSession, setSession, useDb, useQuery } from "@/lib/hooks";
import { shipments } from "@/lib/queries";
import type { Session } from "@/lib/types";

const NAV = [
  { href: "/today/", label: "오늘", Icon: House }, { href: "/shelves/", label: "매대", Icon: LayoutGrid },
  { href: "/inbound/", label: "입고", Icon: Truck }, { href: "/products/", label: "상품", Icon: ClipboardList },
  { href: "/suppliers/", label: "공급자", Icon: Users },
];

export default function StoreLayout({ children }: { children: React.ReactNode }) {
  const { ready, error } = useDb();
  const router = useRouter();
  const [session, set] = useState<Session | null>(null);
  useEffect(() => { const s = getSession(); if (s) set(s); else router.replace("/"); }, [router]);
  if (error) return <p className="p-10 text-center">데이터베이스를 열지 못했습니다. 새로고침해 주세요.</p>;
  if (!ready || !session) return <p className="p-10 text-center text-dim">재고를 불러오는 중입니다</p>;
  return <Shell session={session}>{children}</Shell>;
}

function Shell({ session, children }: { session: Session; children: React.ReactNode }) {
  const path = usePathname();
  const router = useRouter();
  const arriving = useQuery(() => shipments().filter((s) => s.status === "sent").length);
  const [selling, setSelling] = useState(false);
  const farm = path.startsWith("/farm");

  useEffect(() => {
    if (!selling) return;
    let busy = false;
    const t = setInterval(async () => {
      if (busy) return;
      busy = true;
      try {
        const name = await simulateSale();
        if (name) toast.warning(`${name}이(가) 부족해 농가에 입고를 요청했습니다.`);
      } catch (e) { console.error(e); setSelling(false); }
      busy = false;
    }, 900);
    return () => clearInterval(t);
  }, [selling]);

  const badge = (href: string) => href === "/inbound/" && arriving > 0 &&
    <span className="rounded-full bg-corn px-1.5 text-xs leading-5 font-bold text-ink">{arriving}<span className="sr-only">건 오는 중</span></span>;
  return (
    <div className="pb-24 md:pb-10">
      <header className="sticky top-0 z-20 bg-egg-deep text-white">
        <div className="mx-auto flex h-14 max-w-7xl items-center gap-2 px-4 sm:px-6">
          <Link href="/today/" className="font-sign mr-3 text-xl whitespace-nowrap">로컬푸드</Link>
          <nav className="hidden h-full md:flex" aria-label="주 메뉴">
            {NAV.map(({ href, label }) => (
              <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
                className={`flex h-full items-center gap-1.5 border-b-4 px-4 pt-1 font-semibold ${path === href ? "border-corn" : "border-transparent text-white/80 hover:text-white"}`}>{label}{badge(href)}</Link>))}
          </nav>
          <div className="ml-auto flex items-center gap-1">
            <button type="button" onClick={() => setSelling(!selling)} aria-pressed={selling} title="가상의 손님이 매대에서 상품을 사 갑니다"
              className={`flex h-9 items-center gap-1.5 rounded px-3 text-sm font-semibold ${selling ? "bg-corn text-ink" : "border border-white/40 hover:border-white"}`}>
              {selling ? <Pause size={15} /> : <Play size={15} />}{selling ? "모의 영업 중" : "모의 영업"}
            </button>
            <Link href="/farm/" aria-current={farm ? "page" : undefined} title="농가 화면" aria-label="농가 화면" className={`p-2.5 ${farm ? "text-corn" : ""}`}><Sprout size={20} /></Link>
            <Link href="/settings/" title="설정" aria-label="설정" className={`p-2.5 ${path.startsWith("/settings") ? "text-corn" : ""}`}><Settings size={20} /></Link>
            <button type="button" title={`${session.name} 로그아웃`} aria-label="로그아웃" className="hidden p-2.5 sm:block" onClick={() => { setSession(null); router.replace("/"); }}><LogOut size={20} /></button>
          </div>
        </div>
      </header>
      <main className="mx-auto max-w-7xl px-4 py-6 sm:px-6 sm:py-8">{children}</main>
      <nav className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-white pb-[env(safe-area-inset-bottom)] md:hidden" aria-label="주 메뉴">
        {NAV.map(({ href, label, Icon }) => (
          <Link key={href} href={href} aria-current={path === href ? "page" : undefined}
            className={`relative flex flex-col items-center gap-0.5 border-t-4 py-2 text-xs font-semibold ${path === href ? "border-corn text-egg" : "border-transparent text-dim"}`}>
            <Icon size={21} />{label}<span className="absolute top-1 left-1/2 ml-2">{badge(href)}</span></Link>))}
      </nav>
    </div>
  );
}
