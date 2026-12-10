"use client";

import { motion, useReducedMotion } from "framer-motion";

const permissions = [
  "Contribution history from your GitHub calendar.",
  "Public repository statistics and current language totals.",
  "Public pull requests, issues, and reviews where available.",
  "No repository write permission is requested.",
];

const viewport = { once: true, amount: 0.4 } as const;
const ease = [0.22, 1, 0.36, 1] as const;

export function ConnectTitleReveal({ year }: { year: number }) {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <h1 id="connect-title">
        <motion.span
          className="connect-title__line"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={reduceMotion ? { duration: 0.01 } : { duration: 0.5, ease }}
        >
          We found your
        </motion.span>
        <motion.span
          className="connect-title__line"
          initial={reduceMotion ? false : { opacity: 0, y: 16 }}
          whileInView={{ opacity: 1, y: 0 }}
          viewport={viewport}
          transition={reduceMotion ? { duration: 0.01 } : { duration: 0.5, ease, delay: 0.13 }}
        >
          GitHub.
        </motion.span>
      </h1>
      <motion.p
        className="connect-intro__lead"
        initial={reduceMotion ? false : { opacity: 0, y: 10 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewport}
        transition={reduceMotion ? { duration: 0.01 } : { duration: 0.42, ease, delay: 0.12 }}
      >
        One quick connection, and we’ll turn your coding activity into your {year} developer story.
      </motion.p>
    </>
  );
}

export function ConnectPermissionReveal() {
  const reduceMotion = useReducedMotion();

  return (
    <>
      <motion.h2
        id="permissions-title"
        initial={reduceMotion ? false : { opacity: 0, y: 12 }}
        whileInView={{ opacity: 1, y: 0 }}
        viewport={viewport}
        transition={reduceMotion ? { duration: 0.01 } : { duration: 0.48, ease }}
      >
        Let’s get the complete picture.
      </motion.h2>
      <ul className="permission-list">
        {permissions.map((permission, index) => (
          <motion.li
            key={permission}
            initial={reduceMotion ? false : { opacity: 0, y: 10 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={viewport}
            transition={reduceMotion ? { duration: 0.01 } : { duration: 0.42, ease, delay: index * 0.15 }}
          >
            {permission}
          </motion.li>
        ))}
      </ul>
    </>
  );
}
