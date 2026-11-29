"use client";
// 公开核验端（买家免登录）：证书编号查询 + 四态结果 + 上传文件核验
// 四态（Blocker-2 修正）：GENUINE / NOT_FOUND / MISMATCH / EXPIRED
// UI/UX 全量迁移（诚实边界 1）：内联 style → 统一 class + i18n 全量 t() 包裹
import { useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";

type VerifyResult = {
  verified: boolean;
  status: "GENUINE" | "NOT_FOUND" | "MISMATCH" | "EXPIRED";
  certNo?: string;
  certBody?: string;
  supplier?: string;
  scope?: string;
  certType?: string;
  validFrom?: string;
  validTo?: string;
  anchor?: { txid?: string | null; anchorStatus?: string } | null;
};

export default function CertPage() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const [certNo, setCertNo] = useState(searchParams.get("certNo") ?? "");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  async function verify() {
    if (!certNo.trim()) return;
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const res = await fetch(`/api/certifications/${encodeURIComponent(certNo.trim())}/verify`);
      const json = await res.json();
      setResult(json.data as VerifyResult);
    } catch {
      setError(t("cert.verifyFailed"));
    } finally {
      setLoading(false);
    }
  }

  async function verifyFile(file: File) {
    setLoading(true);
    setError(null);
    setResult(null);
    try {
      const fd = new FormData();
      fd.append("file", file);
      const res = await fetch(`/api/certifications/${encodeURIComponent(certNo.trim())}/verify`, {
        method: "POST",
        body: fd,
      });
      const json = await res.json();
      setResult(json.data as VerifyResult);
    } catch {
      setError(t("cert.fileFailed"));
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <main className="sigil-main" style={{ maxWidth: 760 }}>
        <section className="sigil-card" style={{ padding: 20, marginBottom: 16 }}>
          <h1 className="sigil-h1">{t("cert.title")}</h1>
          <p className="sigil-subtitle">{t("cert.subtitle")}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={certNo}
              onChange={(e) => setCertNo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && verify()}
              placeholder={t("cert.inputPlaceholder")}
              className="sigil-input"
              style={{ flex: 1 }}
            />
            <button onClick={verify} disabled={loading} className="sigil-btn" style={{ background: "#10F5A1", color: "#0A1624", padding: "0 20px" }}>
              {loading ? "…" : t("cert.verifyButton")}
            </button>
          </div>
          <p style={{ fontSize: 12, color: "#565959", marginTop: 8 }}>{t("cert.hint")}</p>
        </section>

        {error && (
          <section style={{ background: "#fdf3f2", border: "1px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16, color: "#b12704" }}>
            {error}
          </section>
        )}

        {result && <ResultCard result={result} />}

        <section className="sigil-card" style={{ padding: 20 }}>
          <h2 className="sigil-h2" style={{ marginBottom: 8 }}>{t("cert.uploadButton")}</h2>
          <p className="sigil-subtitle" style={{ marginBottom: 12 }}>{t("cert.uploadDesc")}</p>
          <input type="file" accept=".pdf,image/*" onChange={(e) => e.target.files?.[0] && verifyFile(e.target.files[0])} style={{ fontSize: 13 }} />
          <p style={{ fontSize: 12, color: "#999", marginTop: 8 }}>{t("cert.uploadNote")}</p>
        </section>
      </main>
    </div>
  );
}

function ResultCard({ result }: { result: VerifyResult }) {
  const t = useTranslations();
  if (result.status === "GENUINE") {
    return (
      <section style={{ background: "#f0faf5", border: "1px solid #d5d9d9", borderLeft: "4px solid #10F5A1", borderRadius: 6, padding: 16, marginBottom: 16 }}>
        <h2 className="sigil-h2" style={{ marginBottom: 8 }}>
          <span style={{ background: "#10F5A1", color: "#fff", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>✓ {t("cert.genuine")} GENUINE</span>
          {" "}{t("cert.genuineDesc")}
        </h2>
        <table className="sigil-table">
          <tbody>
            <Row label={t("cert.colCertNo")} value={result.certNo} />
            <Row label={t("cert.colHolder")} value={result.supplier} />
            <Row label={t("cert.colScope")} value={result.scope} />
            <Row label={t("cert.colValidity")} value={`${fmtDate(result.validFrom)} 至 ${fmtDate(result.validTo)}`} />
            {result.anchor?.txid && <Row label={t("cert.colAnchor")} value={`${result.anchor.txid.slice(0, 10)}…（${result.anchor.anchorStatus}）`} />}
          </tbody>
        </table>
      </section>
    );
  }

  if (result.status === "NOT_FOUND") {
    return (
      <section style={{ background: "#fff8f0", border: "1px solid #d5d9d9", borderLeft: "4px solid #10F5A1", borderRadius: 6, padding: 16, marginBottom: 16 }}>
        <h2 className="sigil-h2" style={{ marginBottom: 8 }}>
          <span style={{ background: "#10F5A1", color: "#0f1111", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>{t("cert.notFound")} NOT FOUND</span>
        </h2>
        <p style={{ color: "#565959", fontSize: 13 }}>{t("cert.notFoundDesc")}</p>
      </section>
    );
  }

  if (result.status === "MISMATCH") {
    return (
      <section style={{ background: "#fdf3f2", border: "1px solid #d5d9d9", borderLeft: "4px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16 }}>
        <h2 className="sigil-h2" style={{ marginBottom: 8 }}>
          <span style={{ background: "#b12704", color: "#fff", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>{t("cert.mismatch")} MISMATCH</span>
        </h2>
        <p style={{ color: "#b12704", fontSize: 13 }}>{t("cert.mismatchDesc")}</p>
      </section>
    );
  }

  return (
    <section style={{ background: "#fdf3f2", border: "1px solid #d5d9d9", borderLeft: "4px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16 }}>
      <h2 className="sigil-h2" style={{ marginBottom: 8 }}>
        <span style={{ background: "#b12704", color: "#fff", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>{t("cert.expired")} EXPIRED</span>
      </h2>
      <p style={{ color: "#565959", fontSize: 13 }}>{t("cert.expiredDesc")}（{fmtDate(result.validTo)}）</p>
    </section>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <tr>
      <td className="sigil-td" style={{ color: "#565959", width: 140 }}>{label}</td>
      <td className="sigil-td" style={{ fontWeight: 500 }}>{value}</td>
    </tr>
  );
}

function fmtDate(s?: string) {
  if (!s) return "";
  return new Date(s).toISOString().slice(0, 10);
}
