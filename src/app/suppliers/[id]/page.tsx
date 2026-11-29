"use client";
// 商家详情（MIG 角色）：审核 findings + 资质 qualifications 消费点（金鱼 drift 边界补齐 + 轻量后台）
// i18n 五语言 t() 包裹（诚实边界补齐）+ fetchWithAuth 自动续期
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";
import { useTranslations } from "next-intl";
import { fetchWithAuth } from "@/lib/apiClient";

type Finding = { id: string; findingType: string; content: string; severity: string; createdAt: string };
type Qual = { id: string; qualType: string; fileSha256: string; createdAt: string };

export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const t = useTranslations();
  const [findings, setFindings] = useState<Finding[]>([]);
  const [quals, setQuals] = useState<Qual[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("sigil-verify-token");
    if (!token) {
      setError(t("supplierDetail.needLogin"));
      return;
    }
    fetchWithAuth(`/api/suppliers/${id}/audit/findings`)
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setFindings(json.data.list);
        else setError(json.message);
      })
      .catch(() => setError(t("supplierDetail.requestFailed")));
    fetchWithAuth(`/api/suppliers/${id}/qualifications`)
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setQuals(json.data.list);
      })
      .catch(() => {});
  }, [id, t]);

  return (
    <div>
      <header className="sigil-header" style={{ padding: "8px 16px" }}>
        <span className="sigil-brand-text">SIGIL<span style={{ color: "#10F5A1" }}>Verify</span></span>
        <span className="sigil-badge">{t("supplierDetail.badge")}</span>
        <nav className="sigil-nav">
          <a href="/verify" style={{ color: "#ccc", textDecoration: "none" }}>{t("supplierDetail.back")}</a>
        </nav>
      </header>

      <main className="sigil-main" style={{ maxWidth: 960 }}>
        <h1 className="sigil-h1">{t("supplierDetail.title")}</h1>
        <p className="sigil-subtitle">{t("supplierDetail.supplierId")}：{id}</p>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20, marginBottom: 16 }}>
          <h2 className="sigil-h2">{t("supplierDetail.findings")}（{findings.length}）</h2>
          {findings.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>{t("supplierDetail.findingsEmpty")}</p>
          ) : (
            <table className="sigil-table">
              <thead>
                <tr>
                  <th className="sigil-th">{t("supplierDetail.colType")}</th>
                  <th className="sigil-th">{t("supplierDetail.colSeverity")}</th>
                  <th className="sigil-th">{t("supplierDetail.colContent")}</th>
                  <th className="sigil-th">{t("supplierDetail.colTime")}</th>
                </tr>
              </thead>
              <tbody>
                {findings.map((f) => (
                  <tr key={f.id}>
                    <td className="sigil-td">{f.findingType}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9", color: f.severity === "CRITICAL" ? "#b12704" : "#565959" }}>{f.severity}</td>
                    <td className="sigil-td">{f.content}</td>
                    <td className="sigil-td">{f.createdAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20 }}>
          <h2 className="sigil-h2">{t("supplierDetail.quals")}（{quals.length}）</h2>
          {quals.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>{t("supplierDetail.qualsEmpty")}</p>
          ) : (
            <table className="sigil-table">
              <thead>
                <tr>
                  <th className="sigil-th">{t("supplierDetail.colQualType")}</th>
                  <th className="sigil-th">{t("supplierDetail.colHash")}</th>
                  <th className="sigil-th">{t("supplierDetail.colUploadTime")}</th>
                </tr>
              </thead>
              <tbody>
                {quals.map((q) => (
                  <tr key={q.id}>
                    <td className="sigil-td">{q.qualType}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9", fontSize: 11, color: "#565959" }}>{q.fileSha256.slice(0, 16)}…</td>
                    <td className="sigil-td">{q.createdAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
