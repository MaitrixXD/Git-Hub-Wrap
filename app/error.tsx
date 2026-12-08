"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RevealMain } from "@/components/ui/reveal";

export default function GlobalError({ error, reset }: { error: Error & { digest?: string }; reset: () => void }) {
  useEffect(() => {
    console.error("CodeWrapped application error", error);
  }, [error]);

  return (
    <RevealMain className="error-state" role="alert">
      <p className="eyebrow">A SMALL DETOUR</p>
      <h1>That didn’t go to plan.</h1>
      <p>The page hit an unexpected problem. Your work is safe; try loading it again.</p>
      <Button onClick={reset}>Try again</Button>
    </RevealMain>
  );
}
