"use client";

import { motion, useReducedMotion } from "framer-motion";

export function SiteFooter() {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.footer
      className="site-footer"
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : { duration: 0.45, ease: [0.22, 1, 0.36, 1] }}
    >
      <span>CODEWRAPPED // YOUR YEAR IN CODE</span>
      <span>BUILT FOR THE THINGS YOU SHIPPED.</span>
    </motion.footer>
  );
}
