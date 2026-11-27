import Link from "next/link";

export default function NotFound() {
  return (
    <div className="sky grid min-h-[80dvh] place-items-center px-5 pt-24 text-center">
      <div>
        <p className="tnum text-7xl font-bold tracking-tight">KGL → ???</p>
        <h1 className="mt-4 text-2xl font-semibold">This page missed its flight.</h1>
        <p className="mt-2 text-ink-2">The link may be old or mistyped.</p>
        <Link href="/" className="btn btn-primary mt-8">Back to home</Link>
      </div>
    </div>
  );
}
