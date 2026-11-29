"use client";
// 大屏 logo intro 动画（对齐 SIGIL 设计LOGO源码.svg + 逆向 Vercel/Apple/Slack intro）
// 效果：深空夜幕全屏 → 盾牌+立体S+青绿发光对勾 fade+scale 进入 → SIGIL 字标 stagger → 副标题 fade-up → Hold → 放大淡出过渡到首页
// 逆向标准：easing cubic-bezier(0.16,1,0.3,1)（无 overshoot 的 calm premium）+ sessionStorage play-once + prefers-reduced-motion
import { useEffect, useState } from "react";
import { motion, AnimatePresence } from "framer-motion";
import { usePathname } from "next/navigation";

const EASE = [0.16, 1, 0.3, 1] as const;

export default function IntroOverlay() {
  const [show, setShow] = useState(false);
  const [reduced, setReduced] = useState(false);
  const pathname = usePathname();

  // 首次挂载（首页刷新）：显示 intro
  useEffect(() => {
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) {
      setReduced(true);
      return;
    }
    setShow(true);
    const t = setTimeout(() => setShow(false), 2600);
    return () => clearTimeout(t);
  }, []);

  // 工作流触发：登录成功（localStorage flag）跳工作台时显示 intro
  useEffect(() => {
    if (reduced) return;
    const trigger = localStorage.getItem("sigil-intro-trigger");
    if (trigger) {
      localStorage.removeItem("sigil-intro-trigger");
      setShow(true);
      const t = setTimeout(() => setShow(false), 2600);
      return () => clearTimeout(t);
    }
  }, [pathname, reduced]);

  return (
    <AnimatePresence>
      {show && !reduced && (
        <motion.div
          key="intro"
          initial={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.55, ease: "easeIn" }}
          style={{
            position: "fixed",
            inset: 0,
            zIndex: 9999,
            display: "flex",
            flexDirection: "column",
            alignItems: "center",
            justifyContent: "center",
            background: "radial-gradient(1200px 700px at 50% 35%, #142636 0%, #0A1624 50%, #050A10 100%)",
            overflow: "hidden",
          }}
        >
          {/* 盾牌 + 立体 S + 青绿发光对勾（复用 SIGIL 设计LOGO源码.svg 的 path） */}
          <motion.svg
            width="min(46vw, 280px)"
            height="auto"
            viewBox="0 0 800 880"
            aria-label="SIGIL"
            initial={{ opacity: 0, scale: 0.85 }}
            animate={{ opacity: 1, scale: 1 }}
            transition={{ duration: 0.8, ease: EASE }}
          >
            <defs>
              <radialGradient id="intro-bg" cx="50%" cy="35%" r="75%">
                <stop offset="0%" stopColor="#142636" />
                <stop offset="50%" stopColor="#0A1624" />
                <stop offset="100%" stopColor="#050A10" />
              </radialGradient>
              <linearGradient id="intro-shield" x1="15%" y1="5%" x2="85%" y2="95%">
                <stop offset="0%" stopColor="#5B87A8" />
                <stop offset="40%" stopColor="#2D4D68" />
                <stop offset="75%" stopColor="#122230" />
                <stop offset="100%" stopColor="#3C668A" />
              </linearGradient>
              <linearGradient id="intro-inner" x1="20%" y1="0%" x2="80%" y2="100%">
                <stop offset="0%" stopColor="#12202E" />
                <stop offset="50%" stopColor="#09121B" />
                <stop offset="100%" stopColor="#04080D" />
              </linearGradient>
              <linearGradient id="intro-sFace" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#C5DEEE" />
                <stop offset="45%" stopColor="#729BBF" />
                <stop offset="100%" stopColor="#375D80" />
              </linearGradient>
              <linearGradient id="intro-sDark" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#223C54" />
                <stop offset="100%" stopColor="#0F1B26" />
              </linearGradient>
              <linearGradient id="intro-green" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#A5FFD6" />
                <stop offset="35%" stopColor="#10F5A1" />
                <stop offset="80%" stopColor="#00C9A7" />
                <stop offset="100%" stopColor="#008E89" />
              </linearGradient>
              <linearGradient id="intro-greenDark" x1="0%" y1="0%" x2="100%" y2="100%">
                <stop offset="0%" stopColor="#008E89" />
                <stop offset="100%" stopColor="#004D47" />
              </linearGradient>
              <linearGradient id="intro-text" x1="0%" y1="0%" x2="0%" y2="100%">
                <stop offset="0%" stopColor="#FFFFFF" />
                <stop offset="60%" stopColor="#D0E8F2" />
                <stop offset="100%" stopColor="#76B5BC" />
              </linearGradient>
              <filter id="intro-glow" x="-30%" y="-30%" width="160%" height="160%">
                <feGaussianBlur stdDeviation="8" result="blur" />
                <feComponentTransfer in="blur" result="glow">
                  <feFuncA type="linear" slope="0.8" />
                </feComponentTransfer>
                <feMerge>
                  <feMergeNode in="glow" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="intro-shadow" x="-20%" y="-20%" width="140%" height="140%">
                <feDropShadow dx="0" dy="20" stdDeviation="18" floodColor="#000000" floodOpacity="0.8" />
              </filter>
            </defs>
            <g filter="url(#intro-shadow)" transform="translate(400, 315)">
              <path d="M 0 -225 L 185 -148 L 165 55 C 152 145 86 205 0 242 C -86 205 -152 145 -165 55 L -185 -148 Z" fill="url(#intro-shield)" stroke="#74A2C7" strokeWidth="2" />
              <path d="M 0 -210 L 170 -138 L 152 50 C 140 132 78 188 0 223 C -78 188 -140 132 -152 50 L -170 -138 Z" fill="none" stroke="url(#intro-green)" strokeWidth="3" opacity="0.85" filter="url(#intro-glow)" />
              <path d="M 0 -198 L 156 -128 L 139 46 C 127 123 72 175 0 208 C -72 175 -127 123 -139 46 L -156 -128 Z" fill="url(#intro-inner)" stroke="#193046" strokeWidth="3" />
              <g>
                <path d="M -88 -92 L 42 -152 L 82 -118 L -38 -62 L -38 -22 L 76 28 L 76 92 L -46 148 L -88 112 L 26 60 L 26 42 L -88 -8 Z" fill="url(#intro-sDark)" />
                <path d="M -96 -102 L 34 -162 L 74 -128 L -46 -72 L -46 -32 L 68 18 L 68 82 L -54 138 L -96 102 L 18 50 L 18 32 L -96 -18 Z" fill="url(#intro-sFace)" stroke="#E6F2FC" strokeWidth="1.5" />
              </g>
              <g>
                <path d="M -78 36 L -22 92 L 116 -96 L 88 -118 L -22 36 L -54 6 Z" fill="url(#intro-greenDark)" />
                <path d="M -84 26 L -24 86 L 122 -106 L 92 -128 L -24 28 L -58 -4 Z" fill="url(#intro-green)" stroke="#FFFFFF" strokeWidth="2.5" filter="url(#intro-glow)" />
              </g>
            </g>
          </motion.svg>

          {/* SIGIL 字标（stagger 字母进入，对齐源文件 Montserrat 800 letter-spacing 14） */}
          <motion.div
            initial={{ opacity: 0, y: 16 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.5, ease: EASE }}
            style={{
              marginTop: 24,
              fontFamily: "'Montserrat', 'Futura', 'Segoe UI', 'Arial Black', sans-serif",
              fontSize: "clamp(40px, 8vw, 88px)",
              fontWeight: 800,
              letterSpacing: "0.14em",
              color: "#fff",
              textShadow: "0 2px 20px rgba(16,245,161,0.25)",
            }}
          >
            SIGIL
          </motion.div>

          {/* 副标题 INDUSTRIAL VERIFICATION PLATFORM（青绿 + 两侧发光点） */}
          <motion.div
            initial={{ opacity: 0, y: 12 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ duration: 0.6, delay: 0.75, ease: EASE }}
            style={{ marginTop: 14, display: "flex", alignItems: "center", gap: 14 }}
          >
            <motion.span
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.9 }}
              style={{ width: 8, height: 8, borderRadius: "50%", background: "#10F5A1", boxShadow: "0 0 12px #10F5A1" }}
            />
            <span
              style={{
                fontFamily: "'Inter', 'Segoe UI', 'Roboto', sans-serif",
                fontSize: "clamp(10px, 1.8vw, 16px)",
                fontWeight: 700,
                letterSpacing: "0.34em",
                color: "#00C9A7",
                textTransform: "uppercase",
              }}
            >
              Industrial Verification Platform
            </span>
            <motion.span
              initial={{ opacity: 0, scale: 0 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.4, delay: 0.9 }}
              style={{ width: 8, height: 8, borderRadius: "50%", background: "#10F5A1", boxShadow: "0 0 12px #10F5A1" }}
            />
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
}
