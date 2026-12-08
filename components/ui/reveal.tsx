"use client";

import { motion, useReducedMotion, type HTMLMotionProps } from "framer-motion";

const revealTransition = {
  duration: 0.58,
  ease: [0.22, 1, 0.36, 1] as const,
};

export function RevealSection({
  children,
  ...props
}: HTMLMotionProps<"section">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.section
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 24 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.16 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : revealTransition}
    >
      {children}
    </motion.section>
  );
}

export function RevealBlock({
  children,
  ...props
}: HTMLMotionProps<"div">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.div
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : revealTransition}
    >
      {children}
    </motion.div>
  );
}

export function RevealArticle({
  children,
  ...props
}: HTMLMotionProps<"article">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.article
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 20, scale: 0.985 }}
      whileInView={{ opacity: 1, y: 0, scale: 1 }}
      viewport={{ once: true, amount: 0.12 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : revealTransition}
    >
      {children}
    </motion.article>
  );
}

export function RevealHeader({ children, ...props }: HTMLMotionProps<"header">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.header
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: -10 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : revealTransition}
    >
      {children}
    </motion.header>
  );
}

export function RevealFooter({ children, ...props }: HTMLMotionProps<"footer">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.footer
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 10 }}
      whileInView={{ opacity: 1, y: 0 }}
      viewport={{ once: true, amount: 0.2 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : revealTransition}
    >
      {children}
    </motion.footer>
  );
}

export function RevealNav({ children, ...props }: HTMLMotionProps<"nav">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.nav
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 8 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : { ...revealTransition, delay: 0.12 }}
    >
      {children}
    </motion.nav>
  );
}

export function RevealMain({ children, ...props }: HTMLMotionProps<"main">) {
  const shouldReduceMotion = useReducedMotion();

  return (
    <motion.main
      {...props}
      initial={shouldReduceMotion ? false : { opacity: 0, y: 18 }}
      animate={{ opacity: 1, y: 0 }}
      transition={shouldReduceMotion ? { duration: 0.01 } : revealTransition}
    >
      {children}
    </motion.main>
  );
}
