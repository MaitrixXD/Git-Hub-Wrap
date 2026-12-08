import Link from "next/link";

export default function NotFound() {
  return (
    <main className="error-state">
      <p className="eyebrow">404 // LOST IN THE REPO</p>
      <h1>This page isn’t here.</h1>
      <p>Head back to the beginning and start with your GitHub profile.</p>
      <Link className="button button--primary" href="/">Back to CodeWrapped</Link>
    </main>
  );
}
