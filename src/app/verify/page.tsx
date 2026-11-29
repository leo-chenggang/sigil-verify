"use client";
// MIG 认证工作台（登录后）：证书列表 + 过期预警（消费点——金鱼 drift 边界补齐）
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";

type CertItem = {
  id: string;
  certNo: string;
  scope: string;
  status: string;
  validTo: string;
  supplier?: { companyName: string };
};

type AlertItem = {
  id: string;
  alertLevel: string;
  dueDate: string;
  status: string;
  certification?: { certNo: string; validTo: string };
};

export default function VerifyPage() {
  const t = useTranslations();
  const [list, setList] = useState<CertItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("sigil-verify-token");
    if (!token) {
      setError("请先登录");
      return;
    }
    fetch("/api/certifications", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setList(json.data.list);
        else setError(json.message || "加载失败");
      })
      .catch(() => setError("请求失败"));
    // 预警消费点（金鱼 drift 边界补齐）
    fetch("/api/alerts", { headers: { Authorization: `Bearer ${token}` } })
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setAlerts(json.data.list);
      })
      .catch(() => {});
  }, []);

  return (
    <div>
      <header style={{ background: "#0A1624", color: "#fff", padding: "8px 16px", display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>SIGIL<span style={{ color: "#10F5A1" }}>Verify</span></span>
        <span style={{ fontSize: 11, color: "#ccc", border: "1px solid #555", padding: "2px 8px", borderRadius: 3 }}>认证工作台</span>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 12 }}>
          <a href="/cert" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.publicVerify")}</a>
          <a href="/supplier" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.supplier")}</a>
          <a href="/verify" style={{ color: "#fff", textDecoration: "none", fontWeight: 700 }}>{t("nav.workbench")}</a>
        </nav>
      </header>

      <main style={{ maxWidth: 960, margin: "24px auto", padding: "0 16px" }}>
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>认证工作台</h1>
        <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>
          MIG-SIGIL 认证团队 · 权责分离（审核员取证 ≠ 认证负责人决定）
        </p>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        {/* 过期预警消费点 */}
        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>过期预警（{alerts.length}）</h2>
          {alerts.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>暂无过期预警</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>证书编号</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>预警级别</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>到期日</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>状态</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id}>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{a.certification?.certNo}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{a.alertLevel}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{a.dueDate.slice(0, 10)}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>证书列表</h2>
          <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
            <thead>
              <tr>
                <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>证书编号</th>
                <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>持证人</th>
                <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>认证范围</th>
                <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>状态</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{c.certNo}</td>
                  <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{c.supplier?.companyName}</td>
                  <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{c.scope}</td>
                  <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{c.status}</td>
                </tr>
              ))}
              {list.length === 0 && !error && (
                <tr>
                  <td colSpan={4} style={{ padding: "16px", textAlign: "center", color: "#565959" }}>暂无证书</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
