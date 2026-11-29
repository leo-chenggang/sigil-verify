"use client";
// SSO 跳转页：接收 portal 签发的 verify token，存 localStorage，跳认证工作台 /verify
import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

export default function SsoPage() {
  const router = useRouter();
  const searchParams = useSearchParams();

  useEffect(() => {
    const token = searchParams.get("token");
    if (token) {
      localStorage.setItem("sigil-verify-token", token);
      router.replace("/verify");
    } else {
      router.replace("/login");
    }
  }, [router, searchParams]);

  return (
    <div style={{ textAlign: "center", padding: "60px 16px", color: "#565959" }}>SSO 跳转中…</div>
  );
}
