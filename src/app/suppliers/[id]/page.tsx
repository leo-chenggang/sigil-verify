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
      <header style={{ background: "#0A1624", color: "#fff", padding: "8px 16px", display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>SIGIL<span style={{ color: "#10F5A1" }}>Verify</span></span>
        <span style={{ fontSize: 11, color: "#ccc", border: "1px solid #555", padding: "2px 8px", borderRadius: 3 }}>{t("supplierDetail.badge")}</span>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 12 }}>
          <a href="/verify" style={{ color: "#ccc", textDecoration: "none" }}>{t("supplierDetail.back")}</a>
        </nav>
      </header>

      <main style={{ maxWidth: 960, margin: "24px auto", padding: "0 16px" }}>
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>{t("supplierDetail.title")}</h1>
        <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>{t("supplierDetail.supplierId")}：{id}</p>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>{t("supplierDetail.findings")}（{findings.length}）</h2>
          {findings.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>{t("supplierDetail.findingsEmpty")}</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colType")}</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colSeverity")}</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colContent")}</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colTime")}</th>
                </tr>
              </thead>
              <tbody>
                {findings.map((f) => (
                  <tr key={f.id}>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{f.findingType}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9", color: f.severity === "CRITICAL" ? "#b12704" : "#565959" }}>{f.severity}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{f.content}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{f.createdAt.slice(0, 10)}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>{t("supplierDetail.quals")}（{quals.length}）</h2>
          {quals.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>{t("supplierDetail.qualsEmpty")}</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colQualType")}</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colHash")}</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>{t("supplierDetail.colUploadTime")}</th>
                </tr>
              </thead>
              <tbody>
                {quals.map((q) => (
                  <tr key={q.id}>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{q.qualType}</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9", fontSize: 11, color: "#565959" }}>{q.fileSha256.slice(0, 16)}…</td>
                    <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9" }}>{q.createdAt.slice(0, 10)}</td>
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
