"use client";
// MIG 认证工作台（登录后）：证书列表 + 过期预警（消费点——金鱼 drift 边界补齐）
// i18n 五语言全量 t() 包裹（诚实边界 1 补齐）
import { useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { fetchWithAuth } from "@/lib/apiClient";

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
      setError(t("verify.needLogin"));
      return;
    }
    fetchWithAuth("/api/certifications")
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setList(json.data.list);
        else setError(json.message || t("verify.loadFailed"));
      })
      .catch(() => setError(t("verify.requestFailed")));
    // 预警消费点（金鱼 drift 边界补齐）
    fetchWithAuth("/api/alerts")
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setAlerts(json.data.list);
      })
      .catch(() => {});
  }, [t]);

  return (
    <div>
      <header className="sigil-header" style={{ padding: "8px 16px" }}>
        <span className="sigil-brand-text">SIGIL<span style={{ color: "#10F5A1" }}>Verify</span></span>
        <span className="sigil-badge">{t("verify.badge")}</span>
        <nav className="sigil-nav">
          <a href="/cert" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.publicVerify")}</a>
          <a href="/supplier" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.supplier")}</a>
          <a href="/verify" style={{ color: "#fff", textDecoration: "none", fontWeight: 700 }}>{t("nav.workbench")}</a>
        </nav>
      </header>

      <main className="sigil-main" style={{ maxWidth: 960 }}>
        <h1 className="sigil-h1">{t("verify.title")}</h1>
        <p className="sigil-subtitle">{t("verify.subtitle")}</p>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        {/* 过期预警消费点 */}
        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20, marginBottom: 16 }}>
          <h2 className="sigil-h2">{t("verify.alertsTitle")}（{alerts.length}）</h2>
          {alerts.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>{t("verify.alertsEmpty")}</p>
          ) : (
            <table className="sigil-table">
              <thead>
                <tr>
                  <th className="sigil-th">{t("verify.colCertNo")}</th>
                  <th className="sigil-th">{t("verify.colAlertLevel")}</th>
                  <th className="sigil-th">{t("verify.colDueDate")}</th>
                  <th className="sigil-th">{t("verify.colStatus")}</th>
                </tr>
              </thead>
              <tbody>
                {alerts.map((a) => (
                  <tr key={a.id}>
                    <td className="sigil-td">{a.certification?.certNo}</td>
                    <td className="sigil-td">{a.alertLevel}</td>
                    <td className="sigil-td">{a.dueDate.slice(0, 10)}</td>
                    <td className="sigil-td">{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20 }}>
          <h2 className="sigil-h2">{t("verify.certList")}</h2>
          <table className="sigil-table">
            <thead>
              <tr>
                <th className="sigil-th">{t("verify.colCertNo")}</th>
                <th className="sigil-th">{t("verify.colHolder")}</th>
                <th className="sigil-th">{t("verify.colScope")}</th>
                <th className="sigil-th">{t("verify.colStatus")}</th>
              </tr>
            </thead>
            <tbody>
              {list.map((c) => (
                <tr key={c.id}>
                  <td className="sigil-td">{c.certNo}</td>
                  <td className="sigil-td">{c.supplier?.companyName}</td>
                  <td className="sigil-td">{c.scope}</td>
                  <td className="sigil-td">{c.status}</td>
                </tr>
              ))}
              {list.length === 0 && !error && (
                <tr>
                  <td colSpan={4} style={{ padding: "16px", textAlign: "center", color: "#565959" }}>{t("verify.empty")}</td>
                </tr>
              )}
            </tbody>
          </table>
        </section>
      </main>
    </div>
  );
}
