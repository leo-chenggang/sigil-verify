"use client";
// MIG 认证工作台（登录后）：证书列表 + 搜索/状态过滤/分页 + 状态徽章 + 行内操作 + 签发入口 + 过期预警
// 对齐顶级竞品（Infisical/Cerberus/Unqork 数据表格）：搜索 + 过滤 + 分页 + 状态徽章 + 行内操作 + 签发
// 全栈补齐（审计结论）：后端能力（搜索/分页/过滤/签发/暂停/撤销）前端消费落地
import { useCallback, useEffect, useState } from "react";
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

type Supplier = { id: string; companyName: string; uscc?: string; auditStatus?: string };

const STATUS_OPTS = ["ALL", "ACTIVE", "SUSPENDED", "REVOKED", "EXPIRED"] as const;

export default function VerifyPage() {
  const t = useTranslations();
  const [role, setRole] = useState<string>("");
  const [list, setList] = useState<CertItem[]>([]);
  const [alerts, setAlerts] = useState<AlertItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  // 搜索 + 过滤 + 分页（后端已支持，前端消费落地）
  const [keyword, setKeyword] = useState("");
  const [status, setStatus] = useState<string>("ALL");
  const [page, setPage] = useState(1);
  const [total, setTotal] = useState(0);
  const pageSize = 20;
  // 统计卡片（dashboard）
  const [stats, setStats] = useState({ active: 0, revoked: 0 });
  // 日志 tab（MIG_ADMIN 可见：审计日志 + 核验日志）
  const [logTab, setLogTab] = useState<"audit" | "verify" | null>(null);
  const [auditLogs, setAuditLogs] = useState<any[]>([]);
  const [verifyLogs, setVerifyLogs] = useState<any[]>([]);
  const [hotCerts, setHotCerts] = useState<any[]>([]);
  // 签发弹窗
  const [showIssue, setShowIssue] = useState(false);
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [issueForm, setIssueForm] = useState({
    certNo: "", supplierId: "", scope: "", validFrom: "", validTo: "", certType: "PRODUCT",
    origin: "", material: "", manufactureDate: "",
  });
  const [issueError, setIssueError] = useState<string | null>(null);

  const canCreate = role === "MIG_CERT_OFFICER" || role === "MIG_ADMIN";
  const canSuspend = role === "MIG_CERT_OFFICER";
  const canRevoke = role === "MIG_ADMIN";

  const load = useCallback(async (kw: string, st: string, pg: number) => {
    setLoading(true);
    setError(null);
    const token = localStorage.getItem("sigil-verify-token");
    if (!token) {
      setError(t("verify.needLogin"));
      setLoading(false);
      return;
    }
    try {
      const params = new URLSearchParams();
      if (kw.trim()) params.set("keyword", kw.trim());
      if (st !== "ALL") params.set("status", st);
      params.set("page", String(pg));
      params.set("pageSize", String(pageSize));
      const r = await fetchWithAuth(`/api/certifications?${params}`);
      const json = await r.json();
      if (json.code === 0) {
        setList(json.data.list);
        setTotal(json.data.total);
      } else setError(json.message || t("verify.loadFailed"));
    } catch {
      setError(t("verify.requestFailed"));
    } finally {
      setLoading(false);
    }
  }, [t]);

  useEffect(() => {
    const u = localStorage.getItem("sigil-verify-user");
    if (u) {
      try { setRole(JSON.parse(u).role ?? ""); } catch {}
    }
    load(keyword, status, page);
    // 预警消费点
    fetchWithAuth("/api/alerts").then((r) => r.json()).then((j) => {
      if (j.code === 0) setAlerts(j.data.list);
    }).catch(() => {});
    // 统计卡片（活跃 + 已撤销计数）
    fetchWithAuth("/api/certifications?status=ACTIVE&pageSize=1").then((r) => r.json()).then((j) => {
      if (j.code === 0) setStats((s) => ({ ...s, active: j.data.total }));
    }).catch(() => {});
    fetchWithAuth("/api/certifications?status=REVOKED&pageSize=1").then((r) => r.json()).then((j) => {
      if (j.code === 0) setStats((s) => ({ ...s, revoked: j.data.total }));
    }).catch(() => {});
    // 审计 + 核验日志（MIG_ADMIN）
    if (role === "MIG_ADMIN") {
      fetchWithAuth("/api/audit-logs?pageSize=50").then((r) => r.json()).then((j) => {
        if (j.code === 0) setAuditLogs(j.data.list);
      }).catch(() => {});
      fetchWithAuth("/api/verification-logs?pageSize=50").then((r) => r.json()).then((j) => {
        if (j.code === 0) { setVerifyLogs(j.data.list); setHotCerts(j.data.hot ?? []); }
      }).catch(() => {});
    }
  }, []); // 仅挂载加载一次

  // 操作：暂停/撤销（危险操作需 confirm 命名记录）
  async function act(certNo: string, action: "suspend" | "revoke") {
    const verb = action === "suspend" ? t("verify.suspend") : t("verify.revoke");
    if (!window.confirm(`${verb} ${certNo}？`)) return;
    try {
      const r = await fetchWithAuth(`/api/certifications/${encodeURIComponent(certNo)}/${action}`, { method: "POST" });
      const json = await r.json();
      if (json.code === 0) load(keyword, status, page);
      else setError(json.message || t("verify.actionFailed"));
    } catch {
      setError(t("verify.requestFailed"));
    }
  }

  // 打开签发弹窗（拉供应商下拉）
  async function openIssue() {
    setIssueError(null);
    setShowIssue(true);
    try {
      const r = await fetchWithAuth("/api/suppliers");
      const json = await r.json();
      if (json.code === 0) setSuppliers(json.data.list);
    } catch {}
  }

  async function submitIssue() {
    setIssueError(null);
    if (!issueForm.certNo.trim() || !issueForm.supplierId || !issueForm.scope.trim() || !issueForm.validFrom || !issueForm.validTo) {
      setIssueError(t("verify.issueRequired"));
      return;
    }
    try {
      const r = await fetchWithAuth("/api/certifications", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(issueForm),
      });
      const json = await r.json();
      if (json.code === 0) {
        setShowIssue(false);
        setIssueForm({ certNo: "", supplierId: "", scope: "", validFrom: "", validTo: "", certType: "PRODUCT", origin: "", material: "", manufactureDate: "" });
        load(keyword, status, page);
      } else setIssueError(json.message || t("verify.issueFailed"));
    } catch {
      setIssueError(t("verify.requestFailed"));
    }
  }

  const totalPages = Math.max(1, Math.ceil(total / pageSize));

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
        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between" }}>
          <div>
            <h1 className="sigil-h1">{t("verify.title")}</h1>
            <p className="sigil-subtitle">{t("verify.subtitle")}</p>
          </div>
          {canCreate && (
            <button onClick={openIssue} className="sigil-btn" style={{ background: "#10F5A1", color: "#0A1624" }}>
              + {t("verify.issueButton")}
            </button>
          )}
        </div>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        {/* 统计卡片（dashboard，大型项目标准） */}
        <div style={{ display: "grid", gridTemplateColumns: "repeat(auto-fit, minmax(140px, 1fr))", gap: 12, marginBottom: 16 }}>
          <StatCard label={t("verify.statsTotal")} value={status === "ALL" ? total : total} color="#008E89" />
          <StatCard label={t("verify.statsActive")} value={stats.active} color="#10F5A1" />
          <StatCard label={t("verify.statsExpiring")} value={alerts.length} color="#b8860b" />
          <StatCard label={t("verify.statsRevoked")} value={stats.revoked} color="#b12704" />
        </div>

        {/* 过期预警消费点 */}
        <section className="sigil-card" style={{ padding: 20, marginBottom: 16 }}>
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
                    <td className="sigil-td"><AlertBadge level={a.alertLevel} /></td>
                    <td className="sigil-td">{a.dueDate.slice(0, 10)}</td>
                    <td className="sigil-td">{a.status}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </section>

        {/* 证书列表（搜索 + 过滤 + 分页 + 徽章 + 行内操作） */}
        <section className="sigil-card" style={{ padding: 20 }}>
          <div style={{ display: "flex", alignItems: "center", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            <h2 className="sigil-h2" style={{ marginRight: 8 }}>{t("verify.certList")}（{total}）</h2>
            <input
              value={keyword}
              onChange={(e) => setKeyword(e.target.value)}
              onKeyDown={(e) => { if (e.key === "Enter") { setPage(1); load(keyword, status, 1); } }}
              placeholder={t("verify.searchPlaceholder")}
              className="sigil-input"
              style={{ width: 220 }}
            />
            <button onClick={() => { setPage(1); load(keyword, status, 1); }} className="sigil-btn" style={{ background: "#142636", color: "#fff", fontSize: 13, padding: "6px 14px" }}>
              {t("verify.searchButton")}
            </button>
          </div>

          {/* 状态过滤 chips */}
          <div style={{ display: "flex", gap: 8, marginBottom: 12, flexWrap: "wrap" }}>
            {STATUS_OPTS.map((s) => (
              <button
                key={s}
                onClick={() => { setStatus(s); setPage(1); load(keyword, s, 1); }}
                className="sigil-btn"
                style={{
                  background: status === s ? "#10F5A1" : "#f0f2f2",
                  color: status === s ? "#0A1624" : "#565959",
                  fontSize: 12,
                  padding: "4px 12px",
                  border: "1px solid #d5d9d9",
                  borderRadius: 14,
                }}
              >
                {s}
              </button>
            ))}
          </div>

          {loading ? (
            <p style={{ color: "#565959", fontSize: 13 }}>{t("verify.loading")}</p>
          ) : (
            <table className="sigil-table">
              <thead>
                <tr>
                  <th className="sigil-th">{t("verify.colCertNo")}</th>
                  <th className="sigil-th">{t("verify.colHolder")}</th>
                  <th className="sigil-th">{t("verify.colScope")}</th>
                  <th className="sigil-th">{t("verify.colStatus")}</th>
                  {(canSuspend || canRevoke) && <th className="sigil-th">{t("verify.colActions")}</th>}
                </tr>
              </thead>
              <tbody>
                {list.map((c) => (
                  <tr key={c.id}>
                    <td className="sigil-td">
                      <a href={`/cert?certNo=${encodeURIComponent(c.certNo)}`} style={{ color: "#008E89", textDecoration: "underline" }}>{c.certNo}</a>
                    </td>
                    <td className="sigil-td">{c.supplier?.companyName}</td>
                    <td className="sigil-td">{c.scope}</td>
                    <td className="sigil-td"><StatusBadge status={c.status} /></td>
                    {(canSuspend || canRevoke) && (
                      <td className="sigil-td" style={{ whiteSpace: "nowrap" }}>
                        {canSuspend && c.status === "ACTIVE" && (
                          <button onClick={() => act(c.certNo, "suspend")} className="sigil-btn" style={{ fontSize: 12, padding: "3px 10px", background: "#fff8f0", color: "#b12704", border: "1px solid #d5d9d9", marginRight: 6 }}>
                            {t("verify.suspend")}
                          </button>
                        )}
                        {canRevoke && (c.status === "ACTIVE" || c.status === "SUSPENDED") && (
                          <button onClick={() => act(c.certNo, "revoke")} className="sigil-btn" style={{ fontSize: 12, padding: "3px 10px", background: "#fdf3f2", color: "#b12704", border: "1px solid #d5d9d9" }}>
                            {t("verify.revoke")}
                          </button>
                        )}
                      </td>
                    )}
                  </tr>
                ))}
                {list.length === 0 && !error && (
                  <tr>
                    <td colSpan={5} style={{ padding: "16px", textAlign: "center", color: "#565959" }}>{t("verify.empty")}</td>
                  </tr>
                )}
              </tbody>
            </table>
          )}

          {/* 分页 */}
          {totalPages > 1 && (
            <div style={{ display: "flex", gap: 8, alignItems: "center", justifyContent: "center", marginTop: 12 }}>
              <button disabled={page <= 1} onClick={() => { setPage(page - 1); load(keyword, status, page - 1); }} className="sigil-btn" style={{ fontSize: 12, padding: "4px 12px", background: "#f0f2f2", color: "#565959", border: "1px solid #d5d9d9" }}>
                ←
              </button>
              <span style={{ fontSize: 13, color: "#565959" }}>{page} / {totalPages}</span>
              <button disabled={page >= totalPages} onClick={() => { setPage(page + 1); load(keyword, status, page + 1); }} className="sigil-btn" style={{ fontSize: 12, padding: "4px 12px", background: "#f0f2f2", color: "#565959", border: "1px solid #d5d9d9" }}>
                →
              </button>
            </div>
          )}
        </section>

        {/* 日志 tab（MIG_ADMIN：审计日志 + 核验日志，等保三级审计可查 + 复制检测闭环） */}
        {role === "MIG_ADMIN" && (
          <section className="sigil-card" style={{ padding: 20, marginTop: 16 }}>
            <div style={{ display: "flex", gap: 8, marginBottom: 12 }}>
              <button onClick={() => setLogTab(logTab === "audit" ? null : "audit")} className="sigil-btn" style={{ background: logTab === "audit" ? "#10F5A1" : "#f0f2f2", color: logTab === "audit" ? "#0A1624" : "#565959", fontSize: 13 }}>
                {t("verify.auditTab")}
              </button>
              <button onClick={() => setLogTab(logTab === "verify" ? null : "verify")} className="sigil-btn" style={{ background: logTab === "verify" ? "#10F5A1" : "#f0f2f2", color: logTab === "verify" ? "#0A1624" : "#565959", fontSize: 13 }}>
                {t("verify.verifyLogTab")}
              </button>
            </div>

            {logTab === "audit" && (
              <table className="sigil-table">
                <thead>
                  <tr>
                    <th className="sigil-th">{t("verify.colTime")}</th>
                    <th className="sigil-th">{t("verify.colActor")}</th>
                    <th className="sigil-th">{t("verify.colAction")}</th>
                    <th className="sigil-th">{t("verify.colTarget")}</th>
                  </tr>
                </thead>
                <tbody>
                  {auditLogs.map((a) => (
                    <tr key={a.id}>
                      <td className="sigil-td">{a.createdAt.slice(0, 19).replace("T", " ")}</td>
                      <td className="sigil-td">{a.actorRole}</td>
                      <td className="sigil-td">{a.action}</td>
                      <td className="sigil-td">{a.targetType}:{a.targetId.slice(0, 12)}…</td>
                    </tr>
                  ))}
                  {auditLogs.length === 0 && <tr><td colSpan={4} style={{ padding: 12, textAlign: "center", color: "#565959" }}>{t("verify.empty")}</td></tr>}
                </tbody>
              </table>
            )}

            {logTab === "verify" && (
              <div>
                {hotCerts.length > 0 && (
                  <div style={{ marginBottom: 12 }}>
                    <h3 className="sigil-h2" style={{ fontSize: 14 }}>{t("verify.hotTitle")}</h3>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 6 }}>
                      {hotCerts.map((h) => (
                        <span key={h.certNo} style={{ background: "#fdf3f2", color: "#b12704", padding: "3px 10px", borderRadius: 12, fontSize: 12 }}>
                          {h.certNo} × {h._count?.certNo ?? h._count ?? "?"}
                        </span>
                      ))}
                    </div>
                  </div>
                )}
                <table className="sigil-table">
                  <thead>
                    <tr>
                      <th className="sigil-th">{t("verify.colTime")}</th>
                      <th className="sigil-th">{t("verify.colCertNo")}</th>
                      <th className="sigil-th">IP</th>
                      <th className="sigil-th">{t("verify.colStatus")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {verifyLogs.map((v) => (
                      <tr key={v.id}>
                        <td className="sigil-td">{v.createdAt.slice(0, 19).replace("T", " ")}</td>
                        <td className="sigil-td">{v.certNo}</td>
                        <td className="sigil-td">{v.ip}</td>
                        <td className="sigil-td">{v.result}</td>
                      </tr>
                    ))}
                    {verifyLogs.length === 0 && <tr><td colSpan={4} style={{ padding: 12, textAlign: "center", color: "#565959" }}>{t("verify.empty")}</td></tr>}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        )}
      </main>

      {/* 签发弹窗 */}
      {showIssue && (
        <div style={{ position: "fixed", inset: 0, background: "rgba(10,22,36,0.6)", display: "flex", alignItems: "center", justifyContent: "center", zIndex: 50 }}>
          <div className="sigil-card" style={{ width: 480, padding: 24, background: "#fff" }}>
            <h2 className="sigil-h2" style={{ marginBottom: 12 }}>{t("verify.issueTitle")}</h2>
            {issueError && <p style={{ color: "#b12704", fontSize: 13 }}>{issueError}</p>}
            <div style={{ display: "flex", flexDirection: "column", gap: 10 }}>
              <input placeholder={t("verify.issueCertNo")} className="sigil-input" value={issueForm.certNo} onChange={(e) => setIssueForm({ ...issueForm, certNo: e.target.value })} />
              <select className="sigil-input" value={issueForm.supplierId} onChange={(e) => setIssueForm({ ...issueForm, supplierId: e.target.value })}>
                <option value="">{t("verify.issueSupplier")}</option>
                {suppliers.map((s) => (
                  <option key={s.id} value={s.id}>{s.companyName}{s.auditStatus !== "APPROVED" ? `（${s.auditStatus}）` : ""}</option>
                ))}
              </select>
              <input placeholder={t("verify.issueScope")} className="sigil-input" value={issueForm.scope} onChange={(e) => setIssueForm({ ...issueForm, scope: e.target.value })} />
              <div style={{ display: "flex", gap: 8 }}>
                <input type="date" className="sigil-input" value={issueForm.validFrom} onChange={(e) => setIssueForm({ ...issueForm, validFrom: e.target.value })} />
                <input type="date" className="sigil-input" value={issueForm.validTo} onChange={(e) => setIssueForm({ ...issueForm, validTo: e.target.value })} />
              </div>
              <div style={{ display: "flex", gap: 8 }}>
                <input placeholder={t("verify.issueOrigin")} className="sigil-input" value={issueForm.origin} onChange={(e) => setIssueForm({ ...issueForm, origin: e.target.value })} />
                <input placeholder={t("verify.issueMaterial")} className="sigil-input" value={issueForm.material} onChange={(e) => setIssueForm({ ...issueForm, material: e.target.value })} />
              </div>
              <input type="date" className="sigil-input" value={issueForm.manufactureDate} onChange={(e) => setIssueForm({ ...issueForm, manufactureDate: e.target.value })} />
              <div style={{ display: "flex", gap: 8, justifyContent: "flex-end", marginTop: 4 }}>
                <button onClick={() => setShowIssue(false)} className="sigil-btn" style={{ background: "#f0f2f2", color: "#565959" }}>{t("verify.cancel")}</button>
                <button onClick={submitIssue} className="sigil-btn" style={{ background: "#10F5A1", color: "#0A1624" }}>{t("verify.issueSubmit")}</button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div className="sigil-card" style={{ padding: 16, borderTop: `3px solid ${color}` }}>
      <p style={{ fontSize: 12, color: "#565959", marginBottom: 4 }}>{label}</p>
      <p style={{ fontSize: 24, fontWeight: 700, color: "#0f1111" }}>{value}</p>
    </div>
  );
}

function StatusBadge({ status }: { status: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    ACTIVE: { bg: "#e6faf1", fg: "#008E89" },
    SUSPENDED: { bg: "#fff8e1", fg: "#b8860b" },
    REVOKED: { bg: "#fdeaea", fg: "#b12704" },
    EXPIRED: { bg: "#f0f2f2", fg: "#565959" },
  };
  const c = map[status] ?? { bg: "#f0f2f2", fg: "#565959" };
  return <span style={{ background: c.bg, color: c.fg, padding: "2px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{status}</span>;
}

function AlertBadge({ level }: { level: string }) {
  const map: Record<string, { bg: string; fg: string }> = {
    CRITICAL: { bg: "#fdeaea", fg: "#b12704" },
    WARNING: { bg: "#fff8e1", fg: "#b8860b" },
    INFO: { bg: "#e6faf1", fg: "#008E89" },
  };
  const c = map[level] ?? { bg: "#f0f2f2", fg: "#565959" };
  return <span style={{ background: c.bg, color: c.fg, padding: "2px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{level}</span>;
}
