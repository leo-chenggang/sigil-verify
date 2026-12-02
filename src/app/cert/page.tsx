"use client";
// 公开核验端（买家免登录）：证书编号查询 + 四态结果 + 上传文件核验 + 扫码 + 拖拽 + 链上 explorer
// 四态（Blocker-2 修正）：GENUINE / NOT_FOUND / MISMATCH / EXPIRED
// 对齐顶级竞品（SGS eCERT / Fidaty / BrandedMark）：扫码核验 + explorer 链接 + 拖拽上传
import { useRef, useState } from "react";
import { useTranslations } from "next-intl";
import { useSearchParams } from "next/navigation";
import { Html5Qrcode } from "html5-qrcode";

const EXPLORER = process.env.NEXT_PUBLIC_BLOCKCHAIN_EXPLORER || "https://sepolia.etherscan.io/tx/"; // 默认 Sepolia Etherscan（配置 NEXT_PUBLIC_BLOCKCHAIN_EXPLORER 可切主网 etherscan.io/tx/）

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
  origin?: string | null;
  material?: string | null;
  manufactureDate?: string | null;
  dupAlert?: boolean;
  anchor?: { txid?: string | null; anchorStatus?: string } | null;
};

export default function CertPage() {
  const t = useTranslations();
  const searchParams = useSearchParams();
  const [certNo, setCertNo] = useState(searchParams.get("certNo") ?? "");
  const [result, setResult] = useState<VerifyResult | null>(null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [dragging, setDragging] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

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

  // 扫码核验（html5-qrcode 文件扫描：选二维码图片 → 读出 certNo 自动填入，无需相机 HTTPS）
  async function scanQR() {
    const input = document.createElement("input");
    input.type = "file";
    input.accept = "image/*";
    input.onchange = async (e) => {
      const file = (e.target as HTMLInputElement).files?.[0];
      if (!file) return;
      try {
        const html5QrCode = new Html5Qrcode("qr-reader-temp");
        const decoded = await html5QrCode.scanFile(file, true);
        if (decoded) {
          setCertNo(decoded);
          // 自动核验扫出的编号
          const res = await fetch(`/api/certifications/${encodeURIComponent(decoded)}/verify`);
          const json = await res.json();
          setResult(json.data as VerifyResult);
        }
      } catch {
        setError(t("cert.scanFailed"));
      }
    };
    input.click();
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
            <button onClick={verify} disabled={loading} data-testid="verify-button" className="sigil-btn" style={{ background: "#10F5A1", color: "#0A1624", padding: "0 20px" }}>
              {loading ? "…" : t("cert.verifyButton")}
            </button>
          </div>
          <div style={{ display: "flex", gap: 12, marginTop: 10, alignItems: "center" }}>
            <button onClick={scanQR} className="sigil-btn" style={{ background: "#142636", color: "#fff", fontSize: 13, padding: "6px 14px" }}>
              📷 {t("cert.scanButton")}
            </button>
            <span style={{ fontSize: 12, color: "#565959" }}>{t("cert.scanDesc")}</span>
          </div>
          <p style={{ fontSize: 12, color: "#565959", marginTop: 8 }}>{t("cert.hint")}</p>
        </section>

        {error && (
          <section style={{ background: "#fdf3f2", border: "1px solid #b12704", borderRadius: 6, padding: 16, marginBottom: 16, color: "#b12704" }}>
            {error}
          </section>
        )}

        {result && <ResultCard result={result} />}

        {/* 上传文件核验（拖拽 + 点击，对齐上传三铁律） */}
        <section className="sigil-card" style={{ padding: 20 }}>
          <h2 className="sigil-h2" style={{ marginBottom: 8 }}>{t("cert.uploadButton")}</h2>
          <p className="sigil-subtitle" style={{ marginBottom: 12 }}>{t("cert.uploadDesc")}</p>
          <div
            onDragOver={(e) => { e.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              const f = e.dataTransfer.files?.[0];
              if (f) verifyFile(f);
            }}
            onClick={() => fileInputRef.current?.click()}
            style={{
              border: dragging ? "2px dashed #00C9A7" : "2px dashed #d5d9d9",
              borderRadius: 8,
              padding: "28px 16px",
              textAlign: "center",
              cursor: "pointer",
              background: dragging ? "#f0faf5" : "#fafafa",
              transition: "border-color 0.15s, background 0.15s",
            }}
          >
            <p style={{ fontSize: 14, color: "#565959" }}>{t("cert.dragDrop")}</p>
            <p style={{ fontSize: 12, color: "#999", marginTop: 6 }}>.pdf / image · ≤20MB</p>
          </div>
          <input
            ref={fileInputRef}
            type="file"
            accept=".pdf,image/*"
            onChange={(e) => e.target.files?.[0] && verifyFile(e.target.files[0])}
            style={{ display: "none" }}
          />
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
        {result.dupAlert && (
          <p style={{ background: "#fff8f0", border: "1px solid #d5d9d9", borderRadius: 6, padding: "8px 12px", fontSize: 12, color: "#b12704", marginBottom: 12 }}>
            ⚠ {t("cert.dupAlert")}
          </p>
        )}
        <table className="sigil-table">
          <tbody>
            <Row label={t("cert.colCertNo")} value={result.certNo} />
            <Row label={t("cert.colHolder")} value={result.supplier} />
            <Row label={t("cert.colScope")} value={result.scope} />
            <Row label={t("cert.colValidity")} value={`${fmtDate(result.validFrom)} 至 ${fmtDate(result.validTo)}`} />
            {result.origin && <Row label={t("cert.colOrigin")} value={result.origin} />}
            {result.material && <Row label={t("cert.colMaterial")} value={result.material} />}
            {result.manufactureDate && <Row label={t("cert.colManufactureDate")} value={fmtDate(result.manufactureDate)} />}
            {result.anchor?.txid ? (
              <Row
                label={t("cert.colTxid")}
                value={
                  EXPLORER ? (
                    <a href={`${EXPLORER}${result.anchor.txid}`} target="_blank" rel="noopener noreferrer" style={{ color: "#008E89", textDecoration: "underline" }}>
                      {result.anchor.txid.slice(0, 16)}… ↗
                    </a>
                  ) : (
                    `${result.anchor.txid.slice(0, 10)}…（${result.anchor.anchorStatus}）`
                  )
                }
              />
            ) : (
              result.anchor && <Row label={t("cert.colTxid")} value={t("cert.anchorPending")} />
            )}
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

function Row({ label, value }: { label: string; value?: React.ReactNode }) {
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
