"use client";
// 商家详情（MIG 角色）：审核 findings + 资质 qualifications 消费点（金鱼 drift 边界补齐 + 轻量后台）
import { useEffect, useState } from "react";
import { useParams } from "next/navigation";

type Finding = { id: string; findingType: string; content: string; severity: string; createdAt: string };
type Qual = { id: string; qualType: string; fileSha256: string; createdAt: string };

export default function SupplierDetailPage() {
  const { id } = useParams<{ id: string }>();
  const [findings, setFindings] = useState<Finding[]>([]);
  const [quals, setQuals] = useState<Qual[]>([]);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const token = localStorage.getItem("sigil-verify-token");
    if (!token) {
      setError("请先登录");
      return;
    }
    const h = { Authorization: `Bearer ${token}` };
    fetch(`/api/suppliers/${id}/audit/findings`, { headers: h })
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setFindings(json.data.list);
        else setError(json.message);
      })
      .catch(() => setError("请求失败"));
    fetch(`/api/suppliers/${id}/qualifications`, { headers: h })
      .then((r) => r.json())
      .then((json) => {
        if (json.code === 0) setQuals(json.data.list);
      })
      .catch(() => {});
  }, [id]);

  return (
    <div>
      <header style={{ background: "#131921", color: "#fff", padding: "8px 16px", display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>SIGIL<span style={{ color: "#ff9900" }}>Verify</span></span>
        <span style={{ fontSize: 11, color: "#ccc", border: "1px solid #555", padding: "2px 8px", borderRadius: 3 }}>商家审核详情</span>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 12 }}>
          <a href="/verify" style={{ color: "#ccc", textDecoration: "none" }}>返回工作台</a>
        </nav>
      </header>

      <main style={{ maxWidth: 960, margin: "24px auto", padding: "0 16px" }}>
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>商家审核详情</h1>
        <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>供应商 ID：{id}</p>

        {error && <p style={{ color: "#b12704" }}>{error}</p>}

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20, marginBottom: 16 }}>
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>审核取证 Findings（{findings.length}）</h2>
          {findings.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>暂无取证记录</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>类型</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>严重度</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>内容</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>时间</th>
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
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>资质材料（{quals.length}）</h2>
          {quals.length === 0 ? (
            <p style={{ color: "#565959", fontSize: 13 }}>暂无资质上传</p>
          ) : (
            <table style={{ width: "100%", borderCollapse: "collapse", fontSize: 13 }}>
              <thead>
                <tr>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>资质类型</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>文件哈希</th>
                  <th style={{ textAlign: "left", background: "#f0f2f2", padding: "8px 10px" }}>上传时间</th>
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
