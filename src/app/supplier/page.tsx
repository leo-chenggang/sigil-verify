"use client";
// 商家认证端（登录后）：入驻申请 + 寄样入口（简化）
export default function SupplierPage() {
  return (
    <div>
      <header style={{ background: "#131921", color: "#fff", padding: "8px 16px", display: "flex", alignItems: "center", gap: 16 }}>
        <span style={{ fontWeight: 700, fontSize: 18 }}>SIGIL<span style={{ color: "#ff9900" }}>Verify</span></span>
        <span style={{ fontSize: 11, color: "#ccc", border: "1px solid #555", padding: "2px 8px", borderRadius: 3 }}>商家认证</span>
        <nav style={{ marginLeft: "auto", display: "flex", gap: 12 }}>
          <a href="/cert" style={{ color: "#ccc", textDecoration: "none" }}>公开核验</a>
          <a href="/supplier" style={{ color: "#fff", textDecoration: "none", fontWeight: 700 }}>商家认证</a>
          <a href="/verify" style={{ color: "#ccc", textDecoration: "none" }}>认证工作台</a>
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
            <Field label="公司名称" placeholder="惠东某某鞋业有限公司" required />
            <Field label="统一社会信用代码" placeholder="18 位社会信用代码" required />
            <Field label="联系人" placeholder="联系人姓名" />
            <p style={{ fontSize: 12, color: "#664d03", background: "#fff3cd", padding: "8px 12px", borderRadius: 4 }}>
              ⚠️ 首次上传资质需同意《个人信息出境告知同意书》（PIPL 单独同意，阻断式）
            </p>
            <button style={{ background: "#ffd814", border: "none", borderRadius: 4, padding: "10px", fontWeight: 700, cursor: "pointer" }}>
              提交入驻申请
            </button>
          </div>
        </section>
      </main>
    </div>
  );
}

function Field({ label, placeholder, required }: { label: string; placeholder: string; required?: boolean }) {
  return (
    <div>
      <label style={{ display: "block", fontSize: 13, fontWeight: 600, marginBottom: 4 }}>
        {label} {required && <span style={{ color: "#b12704" }}>*</span>}
      </label>
      <input placeholder={placeholder} style={{ width: "100%", border: "1px solid #d5d9d9", borderRadius: 4, padding: "8px 12px", fontSize: 14 }} />
    </div>
  );
}
