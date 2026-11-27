import { Link, T } from "@/i18n/client";

export default function NotFound() {
  return (
    <div className="sky grid min-h-[80dvh] place-items-center px-5 pt-24 text-center">
      <div>
        <p className="tnum text-7xl font-bold tracking-tight"><T>{"KGL → ???"}</T></p>
        <h1 className="mt-4 text-2xl font-semibold"><T>{"This page missed its flight."}</T></h1>
        <p className="mt-2 text-ink-2"><T>{"The link may be old or mistyped."}</T></p>
        <Link href="/" className="btn btn-primary mt-8"><T>{"Back to home"}</T></Link>
      </div>
    </div>
  );
}
