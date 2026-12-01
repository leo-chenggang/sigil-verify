"use client";
// 样品工作台（PHOTOGRAPHER 角色独立工作台）：收样 → 拍摄 → 上架 全流程
// 对齐权责分离：PHOTOGRAPHER 收样/拍摄，ADMIN/CERT_OFFICER 上架
import { useCallback, useEffect, useState } from "react";
import { useTranslations } from "next-intl";
import { fetchWithAuth } from "@/lib/apiClient";

type SampleItem = {
  id: string;
  sampleNo: string;
  status: string;
  trackingNo?: string | null;
  supplier?: { companyName: string };
};

const STATUS_BADGE: Record<string, { bg: string; fg: string }> = {
  SENT: { bg: "#f0f2f2", fg: "#565959" },
  RECEIVED: { bg: "#e6faf1", fg: "#008E89" },
  SHOOTING: { bg: "#fff8e1", fg: "#b8860b" },
  SHOOT_DONE: { bg: "#e6faf1", fg: "#008E89" },
  LISTED: { bg: "#e6faf1", fg: "#10F5A1" },
  REJECTED: { bg: "#fdeaea", fg: "#b12704" },
  RETURNED: { bg: "#f0f2f2", fg: "#565959" },
};

export default function SamplesPage() {
  const t = useTranslations();
  const [role, setRole] = useState("");
  const [list, setList] = useState<SampleItem[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);

  const canReceive = role === "MIG_PHOTOGRAPHER";
  const canShoot = role === "MIG_PHOTOGRAPHER";
  const canPublish = role === "MIG_ADMIN" || role === "MIG_CERT_OFFICER";

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const r = await fetchWithAuth("/api/samples");
      const json = await r.json();
      if (json.code === 0) setList(json.data.list);
      else setError(json.message || "加载失败");
    } catch {
      setError("请求失败");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    const u = localStorage.getItem("sigil-verify-user");
    if (u) { try { setRole(JSON.parse(u).role ?? ""); } catch {} }
    load();
  }, [load]);

  async function act(id: string, action: "receive" | "shoot-start" | "shoot-done" | "publish") {
    if (action === "shoot-start" || action === "shoot-done") {
      await postShoot(id, action === "shoot-start" ? "start" : "done");
    } else {
      try {
        const r = await fetchWithAuth(`/api/samples/${id}/${action === "publish" ? "publish" : "receive"}`, { method: "POST" });
        const json = await r.json();
        if (json.code === 0) load();
        else setError(json.message || "操作失败");
      } catch {
        setError("请求失败");
      }
    }
  }

  async function postShoot(id: string, a: "start" | "done") {
    try {
      const r = await fetchWithAuth(`/api/samples/${id}/shoot`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ action: a }),
      });
      const json = await r.json();
      if (json.code === 0) load();
      else setError(json.message || "操作失败");
    } catch {
      setError("请求失败");
    }
  }

  return (
    <div>
      <main className="sigil-main" style={{ maxWidth: 960 }}>
        <h1 className="sigil-h1">{t("samples.title")} <span className="sigil-badge">{t("samples.badge")}</span></h1>
        <p className="sigil-subtitle">{t("samples.subtitle")}</p>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        <section className="sigil-card" style={{ padding: 20 }}>
          {loading ? (
            <p style={{ color: "#565959", fontSize: 13 }}>…</p>
          ) : (
            <table className="sigil-table">
              <thead>
                <tr>
                  <th className="sigil-th">{t("samples.colSampleNo")}</th>
                  <th className="sigil-th">{t("samples.colSupplier")}</th>
                  <th className="sigil-th">{t("samples.colTracking")}</th>
                  <th className="sigil-th">{t("samples.colStatus")}</th>
                  <th className="sigil-th">{t("samples.colActions")}</th>
                </tr>
              </thead>
              <tbody>
                {list.map((s) => (
                  <tr key={s.id}>
                    <td className="sigil-td">{s.sampleNo}</td>
                    <td className="sigil-td">{s.supplier?.companyName}</td>
                    <td className="sigil-td">{s.trackingNo ?? "—"}</td>
                    <td className="sigil-td">
                      <span style={{ background: STATUS_BADGE[s.status]?.bg ?? "#f0f2f2", color: STATUS_BADGE[s.status]?.fg ?? "#565959", padding: "2px 10px", borderRadius: 12, fontSize: 12, fontWeight: 600 }}>{s.status}</span>
                    </td>
                    <td className="sigil-td" style={{ whiteSpace: "nowrap" }}>
                      {canReceive && s.status === "SENT" && (
                        <button onClick={() => act(s.id, "receive")} className="sigil-btn" style={{ fontSize: 12, padding: "3px 10px", background: "#e6faf1", color: "#008E89", border: "1px solid #d5d9d9", marginRight: 6 }}>{t("samples.receive")}</button>
                      )}
                      {canShoot && s.status === "RECEIVED" && (
                        <button onClick={() => act(s.id, "shoot-start")} className="sigil-btn" style={{ fontSize: 12, padding: "3px 10px", background: "#fff8e1", color: "#b8860b", border: "1px solid #d5d9d9", marginRight: 6 }}>{t("samples.shootStart")}</button>
                      )}
                      {canShoot && s.status === "SHOOTING" && (
                        <button onClick={() => act(s.id, "shoot-done")} className="sigil-btn" style={{ fontSize: 12, padding: "3px 10px", background: "#e6faf1", color: "#008E89", border: "1px solid #d5d9d9", marginRight: 6 }}>{t("samples.shootDone")}</button>
                      )}
                      {canPublish && s.status === "SHOOT_DONE" && (
                        <button onClick={() => act(s.id, "publish")} className="sigil-btn" style={{ fontSize: 12, padding: "3px 10px", background: "#10F5A1", color: "#0A1624", border: "1px solid #d5d9d9" }}>{t("samples.publish")}</button>
                      )}
                    </td>
                  </tr>
                ))}
                {list.length === 0 && !error && (
                  <tr><td colSpan={5} style={{ padding: "16px", textAlign: "center", color: "#565959" }}>{t("samples.empty")}</td></tr>
                )}
              </tbody>
            </table>
          )}
        </section>
      </main>
    </div>
  );
}
