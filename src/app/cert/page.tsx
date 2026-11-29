"use client";
// 公开核验端（买家免登录）：证书编号查询 + 四态结果 + 上传文件核验
// 四态（Blocker-2 修正）：GENUINE / NOT_FOUND / MISMATCH / EXPIRED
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
      setError("核验请求失败，请重试");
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
      setError("文件核验失败，请重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <header style={{ background: "#0A1624", color: "#fff", padding: "8px 16px", display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>SIGIL<span style={{ color: "#10F5A1" }}>Verify</span></span>
        <span style={{ fontSize: 11, color: "#ccc", border: "1px solid #555", padding: "2px 8px", borderRadius: 3 }}>Trust Sigil · 验真认证</span>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 12 }}>
          <a href="/cert" style={{ color: "#fff", textDecoration: "none", fontWeight: 700 }}>{t("nav.publicVerify")}</a>
          <a href="/supplier" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.supplier")}</a>
          <a href="/verify" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.workbench")}</a>
        </nav>
      </header>

      <main style={{ maxWidth: 760, margin: "24px auto", padding: "0 16px" }}>
        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20, marginBottom: 16 }}>
          <h1 style={{ fontSize: 20, marginBottom: 4 }}>{t("cert.title")}</h1>
          <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>{t("cert.subtitle")}</p>
          <div style={{ display: "flex", gap: 8 }}>
            <input
              value={certNo}
              onChange={(e) => setCertNo(e.target.value)}
              onKeyDown={(e) => e.key === "Enter" && verify()}
              placeholder={t("cert.inputPlaceholder")}
              style={{ flex: 1, border: "1px solid #d5d9d9", borderRadius: 4, padding: "8px 12px", fontSize: 14 }}
            />
            <button
              onClick={verify}
              disabled={loading}
              style={{ background: "#10F5A1", border: "none", borderRadius: 4, padding: "0 20px", fontWeight: 700, cursor: "pointer", fontSize: 14 }}
            >
              {loading ? "…" : t("cert.verifyButton")}
            </button>
          </div>
          <p style={{ fontSize: 12, color: "#565959", marginTop: 8 }}>多维搜索：证书编号 · 持证人公司名 · 品类（完整多维搜索后台端提供）</p>
        </section>

        {error && (
          <section style={{ background: "#fdf3f2", border: "1px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16, color: "#b12704" }}>
            {error}
          </section>
        )}

        {result && <ResultCard result={result} />}

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 8 }}>{t("cert.uploadButton")}</h2>
          <p style={{ color: "#565959", fontSize: 13, marginBottom: 12 }}>
            上传证书/报告 PDF，平台重算哈希与链上锚定比对，检测是否被篡改。
          </p>
          <input
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => e.target.files?.[0] && verifyFile(e.target.files[0])}
            style={{ fontSize: 13 }}
          />
          <p style={{ fontSize: 12, color: "#999", marginTop: 8 }}>仅凭编号不能核验报告内容，需提交完整文件（无缺页/涂改/压缩）</p>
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
        <h2 style={{ fontSize: 16, marginBottom: 8 }}>
          <span style={{ background: "#10F5A1", color: "#fff", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>✓ {t("cert.genuine")} GENUINE</span>
          {" "}该证书由 SIGIL 签发且未被篡改
        </h2>
        <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
          <tbody>
            <Row label="证书编号" value={result.certNo} />
            <Row label="持证人" value={result.supplier} />
            <Row label="认证范围" value={result.scope} />
            <Row label="有效期" value={`${fmtDate(result.validFrom)} 至 ${fmtDate(result.validTo)}`} />
            {result.anchor?.txid && <Row label="链上存证" value={`${result.anchor.txid.slice(0, 10)}…（${result.anchor.anchorStatus}）`} />}
          </tbody>
        </table>
      </section>
    );
  }

  if (result.status === "NOT_FOUND") {
    return (
      <section style={{ background: "#fff8f0", border: "1px solid #d5d9d9", borderLeft: "4px solid #10F5A1", borderRadius: 6, padding: 16, marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, marginBottom: 8 }}>
          <span style={{ background: "#10F5A1", color: "#0f1111", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>{t("cert.notFound")} NOT FOUND</span>
        </h2>
        <p style={{ color: "#565959", fontSize: 13 }}>该编号未在我们的在线库中，可能编号有误或证书已被撤销/下架。请核对编号后重试。</p>
      </section>
    );
  }

  if (result.status === "MISMATCH") {
    return (
      <section style={{ background: "#fdf3f2", border: "1px solid #d5d9d9", borderLeft: "4px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16 }}>
        <h2 style={{ fontSize: 16, marginBottom: 8 }}>
          <span style={{ background: "#b12704", color: "#fff", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>{t("cert.mismatch")} MISMATCH</span>
        </h2>
        <p style={{ color: "#b12704", fontSize: 13 }}>上传文件与链上锚定哈希不一致，疑似被篡改。已转人工核验。</p>
      </section>
    );
  }

  // EXPIRED
  return (
    <section style={{ background: "#fdf3f2", border: "1px solid #d5d9d9", borderLeft: "4px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16 }}>
      <h2 style={{ fontSize: 16, marginBottom: 8 }}>
        <span style={{ background: "#b12704", color: "#fff", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>{t("cert.expired")} EXPIRED</span>
      </h2>
      <p style={{ color: "#565959", fontSize: 13 }}>该证书已超过有效期（{fmtDate(result.validTo)}）。只展示有效证书，过期自动下架。</p>
    </section>
  );
}

function Row({ label, value }: { label: string; value?: string }) {
  if (!value) return null;
  return (
    <tr>
      <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9", color: "#565959", width: 140 }}>{label}</td>
      <td style={{ padding: "8px 10px", borderBottom: "1px solid #d5d9d9", fontWeight: 500 }}>{value}</td>
    </tr>
  );
}

function fmtDate(s?: string) {
  if (!s) return "";
  return new Date(s).toISOString().slice(0, 10);
}
