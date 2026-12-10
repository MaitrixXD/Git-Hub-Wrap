"use client";

import { motion, useReducedMotion } from "framer-motion";

const points = [
  {
    title: "Read-only access.",
    description: "We request permission to read your profile and contribution data. No repository write access.",
  },
  {
    title: "Your repositories stay private.",
    description: "Private repository details and source code aren’t collected for your recap.",
  },
  {
    title: "You’re in control.",
    description: "Connect when you’re ready. You can revoke access from your GitHub settings.",
  },
];

export function PrivacyRevealList() {
  const reduceMotion = useReducedMotion();

  return (
    <div className="landing-privacy__points">
      {points.map((point, index) => (
        <motion.article
          className="landing-privacy__point"
          key={point.title}
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={{ once: true, amount: 0.35 }}
          transition={reduceMotion ? { duration: 0.01 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: index * 0.18 }}
        >
          <span>{String(index + 1).padStart(2, "0")}</span>
          <div>
            <motion.h3
              initial={reduceMotion ? false : { opacity: 0, y: 10 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={reduceMotion ? { duration: 0.01 } : { duration: 0.42, ease: [0.22, 1, 0.36, 1], delay: index * 0.18 }}
            >
              {point.title}
            </motion.h3>
            <motion.p
              initial={reduceMotion ? false : { opacity: 0, y: 8 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true, amount: 0.35 }}
              transition={reduceMotion ? { duration: 0.01 } : { duration: 0.42, ease: [0.22, 1, 0.36, 1], delay: index * 0.18 + 0.12 }}
            >
              {point.description}
            </motion.p>
          </div>
          <motion.span
            className="landing-privacy__divider"
            aria-hidden="true"
            initial={reduceMotion ? false : { scaleX: 0 }}
            whileInView={{ scaleX: 1 }}
            viewport={{ once: true, amount: 0.35 }}
            transition={reduceMotion ? { duration: 0.01 } : { duration: 0.55, ease: [0.22, 1, 0.36, 1], delay: index * 0.18 + 0.28 }}
          />
        </motion.article>
      ))}
    </div>
  );
}

export function PrivacyTitleReveal() {
  const reduceMotion = useReducedMotion();

  return (
    <h2>
      <motion.span
        className="landing-privacy__title-line"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={reduceMotion ? { duration: 0.01 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1] }}
      >
        Your code
      </motion.span>
      <motion.span
        className="landing-privacy__title-line"
        initial={reduceMotion ? false : { opacity: 0, y: 16 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={reduceMotion ? { duration: 0.01 } : { duration: 0.5, ease: [0.22, 1, 0.36, 1], delay: 0.14 }}
      >
        <em>stays yours.</em>
      </motion.span>
    </h2>
  );
}

export function FinalHeadingReveal() {
  const reduceMotion = useReducedMotion();

  return (
    <h2 id="landing-final-title">
      <motion.span
        className="landing-final__title-line"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={reduceMotion ? { duration: 0.01 } : { duration: 0.52, ease: [0.22, 1, 0.36, 1] }}
      >
        The commits are the data.
      </motion.span>
      <motion.span
        className="landing-final__title-line"
        initial={reduceMotion ? false : { opacity: 0, y: 18 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={{ once: true, amount: 0.6 }}
        transition={reduceMotion ? { duration: 0.01 } : { duration: 0.52, ease: [0.22, 1, 0.36, 1], delay: 0.16 }}
      >
        <em>The story is yours.</em>
      </motion.span>
    </h2>
  );
}
