"use client";

import { useState } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";

export function ProfileConnect({ profile, year }: { profile: string; year: number }) {
  const [pending, setPending] = useState(false);

  return (
    <div className="connect-permissions__buttons">
      <form action="/api/auth/github" method="get" onSubmit={() => setPending(true)}>
        <input type="hidden" name="profile" value={`https://github.com/${profile}`} />
        <input type="hidden" name="year" value={year} />
        <Button className="connect-submit" type="submit" disabled={pending}>
          {pending ? "Opening GitHub…" : "Continue with GitHub"} <span aria-hidden="true">↗</span>
        </Button>
      </form>
      <Link className="button button--quiet" href="/">Change GitHub profile</Link>
      <p className="connect-permissions__fine">READ-ONLY PROFILE ACCESS // NO REPOSITORY WRITE PERMISSION</p>
    </div>
  );
}
