"use client";

import Link from "next/link";
import { motion, useReducedMotion } from "framer-motion";

export function SiteHeader() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.header
      className="site-header"
      initial={shouldReduceMotion ? false : { opacity: 0, y: -12 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <div className="site-header__inner">
        <Link className="brand" href="/" aria-label="CodeWrapped home">
          <span className="brand__mark" aria-hidden="true">&lt;/&gt;</span>
          <span>CodeWrapped</span>
          <span className="brand__year">// 2026</span>
        </Link>
        <nav className="site-nav" aria-label="Main navigation">
          <a href="#how-it-works">HOW IT WORKS</a>
          <a href="#preview">THE RECAP</a>
          <span className="site-nav__status"><span /> READ-ONLY BY DESIGN</span>
        </nav>
      </div>
    </motion.header>
  );
}
