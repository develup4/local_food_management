"use client";
import { useRouter } from "next/navigation";
import { useEffect, useState } from "react";
import { Crate } from "@/components/crate";
import { Field } from "@/components/ui";
import { login, register } from "@/lib/actions";
import { getSession, setSession, useDb } from "@/lib/hooks";
import type { Shape } from "@/lib/types";

const CRATES: [number, string, Shape][] = [[88, "#6FA83A", "leaf"], [64, "#E03A2F", "round"], [22, "#EE7B22", "long"], [76, "#D9B458", "round"], [47, "#EB2F4F", "round"], [94, "#7FA6D6", "bottle"]];

export default function LoginPage() {
  const { ready, error: dbError } = useDb();
  const router = useRouter();
  const [joining, setJoining] = useState(false);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  useEffect(() => { if (getSession()) router.replace("/today/"); }, [router]);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setBusy(true); setError("");
    const r = await (joining ? register : login)(new FormData(e.currentTarget));
    setBusy(false);
    if (r.session) { setSession(r.session); router.push("/today/"); } else setError(r.error ?? "");
  }
  return (
    <main className="grid min-h-dvh lg:grid-cols-[1.2fr_1fr]">
      <section className="flex flex-col justify-between gap-6 overflow-hidden bg-egg-deep px-5 pt-8 text-white sm:px-10 lg:pt-14">
        <div>
          <h1 className="font-sign text-5xl leading-[1.08] sm:text-6xl xl:text-7xl">매대가 비면<br />밭에서 압니다</h1>
          <p className="mt-4 max-w-md text-lg text-white/85">저울이 매대의 무게를 재고, 부족해지면 농가에 바로 입고를 요청하는 로컬푸드 재고관리 시스템입니다.</p>
        </div>
        <div className="-mb-1 grid grid-cols-3 gap-2 sm:gap-4">
          {CRATES.map(([l, t, s], i) => <div key={i} className={i > 2 ? "hidden lg:block" : ""}><Crate level={l} safe={30} tint={t} shape={s} /></div>)}
        </div>
      </section>
      <section className="flex items-center bg-white px-5 py-8 sm:px-10">
        <form key={joining ? "join" : "login"} onSubmit={submit} className="mx-auto w-full max-w-sm space-y-4">
          <h2 className="title">{joining ? "매장관리자 가입" : "로그인"}</h2>
          <Field label="아이디"><input name="id" className="field" autoComplete="username" autoCapitalize="off" defaultValue={joining ? "" : "demo"} required /></Field>
          {joining && <Field label="이름"><input name="name" className="field" autoComplete="name" required /></Field>}
          <Field label="비밀번호"><input name="pw" type="password" className="field" autoComplete={joining ? "new-password" : "current-password"} defaultValue={joining ? "" : "1234"} minLength={4} required /></Field>
          {(error || dbError) && <p role="alert" className="rounded bg-persimmon-soft px-3 py-2 font-semibold text-persimmon">{dbError ? "데이터베이스를 열지 못했습니다. 새로고침해 주세요." : error}</p>}
          <button className="btn-main w-full" disabled={!ready || busy}>{!ready && !dbError ? "여는 중" : joining ? "가입하고 시작하기" : "로그인"}</button>
          {!joining && <p className="rounded bg-paper px-3 py-2 text-center">데모 계정 <b>demo</b>, 비밀번호 <b>1234</b></p>}
          <button type="button" className="btn-line w-full" onClick={() => { setJoining(!joining); setError(""); }}>{joining ? "로그인으로 돌아가기" : "새 계정 만들기"}</button>
          <p className="text-sm text-dim">가입 정보와 재고 데이터는 이 브라우저에만 저장됩니다. 다른 곳에서 쓰는 비밀번호는 넣지 마세요.</p>
        </form>
      </section>
    </main>
  );
}
