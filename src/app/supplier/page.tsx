"use client";
// 商家认证端：入驻申请 + 寄样入口
// 金鱼 drift 3.7 修复：静态 mock → 接 register API（注册 + 建 CertSupplier）
import { useState } from "react";
import { useTranslations } from "next-intl";

export default function SupplierPage() {
  const t = useTranslations();
  const [form, setForm] = useState({ companyName: "", email: "", name: "", password: "" });
  const [msg, setMsg] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function submit() {
    if (!form.companyName || !form.email || !form.name || !form.password) {
      setMsg("公司名称/邮箱/联系人/密码必填");
      return;
    }
    if (form.password.length < 8) {
      setMsg("密码至少 8 位");
      return;
    }
    setLoading(true);
    setMsg(null);
    try {
      const r = await fetch("/api/auth/register", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(form),
      });
      const json = await r.json();
      if (json.code === 0) {
        setMsg(`入驻成功，商家 ID：${json.data.supplierId ?? "（未绑定）"}。请等待 MIG 审核。`);
      } else {
        setMsg(json.message || "入驻失败");
      }
    } catch {
      setMsg("请求失败，请稍后重试");
    } finally {
      setLoading(false);
    }
  }

  return (
    <div>
      <header style={{ background: "#0A1624", color: "#fff", padding: "8px 16px", display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>SIGIL<span style={{ color: "#10F5A1" }}>Verify</span></span>
        <span style={{ fontSize: 11, color: "#ccc", border: "1px solid #555", padding: "2px 8px", borderRadius: 3 }}>商家认证</span>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 12 }}>
          <a href="/cert" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.publicVerify")}</a>
          <a href="/supplier" style={{ color: "#fff", textDecoration: "none", fontWeight: 700 }}>{t("nav.supplier")}</a>
          <a href="/verify" style={{ color: "#ccc", textDecoration: "none" }}>{t("nav.workbench")}</a>
        </nav>
      </header>

      <main style={{ maxWidth: 760, margin: "24px auto", padding: "0 16px" }}>
        <h1 style={{ fontSize: 20, marginBottom: 4 }}>商家入驻认证</h1>
        <p style={{ color: "#565959", fontSize: 13, marginBottom: 16 }}>
          有约束认证入驻：提交资质 → 文档审核 → 现场核验 → 通过/驳回
        </p>

        <section style={{ background: "#fff", border: "1px solid #d5d9d9", borderRadius: 6, padding: 20 }}>
          <h2 style={{ fontSize: 16, marginBottom: 12 }}>入驻申请</h2>
          <div style={{ display: "grid", gap: 12 }}>
            <Field label="公司名称" placeholder="惠东某某鞋业有限公司" value={form.companyName} onChange={(v) => setForm({ ...form, companyName: v })} required />
            <Field label="邮箱" placeholder="company@example.com" value={form.email} onChange={(v) => setForm({ ...form, email: v })} required />
            <Field label="联系人" placeholder="联系人姓名" value={form.name} onChange={(v) => setForm({ ...form, name: v })} required />
            <Field label="登录密码" placeholder="至少 8 位" type="password" value={form.password} onChange={(v) => setForm({ ...form, password: v })} required />
            <p style={{ fontSize: 12, color: "#664d03", background: "#fff3cd", padding: "8px 12px", borderRadius: 4 }}>
              ⚠️ 首次上传资质需同意《个人信息出境告知同意书》（PIPL 单独同意，阻断式）
            </p>
            {msg && <p style={{ fontSize: 13, color: msg.startsWith("入驻成功") ? "#10F5A1" : "#b12704" }}>{msg}</p>}
            <button
              onClick={submit}
              disabled={loading}
              style={{ background: "#00C9A7", border: "none", borderRadius: 4, padding: "10px", fontWeight: 700, cursor: loading ? "not-allowed" : "pointer", opacity: loading ? 0.6 : 1 }}
            >
              {loading ? "提交中..." : "提交入驻申请"}
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

function Field({ label, placeholder, value, onChange, required, type }: { label: string; placeholder: string; value: string; onChange: (v: string) => void; required?: boolean; type?: string }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
        {label} {required && <span style={{ color: "#b12704" }}>*</span>}
      </label>
      <input
        type={type ?? "text"}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        placeholder={placeholder}
        style={{ width: "100%", border: "1px solid #d5d9d9", borderRadius: 4, padding: "8px 12px", fontSize: 14 }}
      />
    </div>
  );
}
