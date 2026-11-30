import Link from "next/link";

export default function CTA() {
  return (
    <section id="contact" className="bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto max-w-5xl rounded-3xl border border-blue-500/20 bg-gradient-to-br from-blue-950 to-slate-900 px-8 py-16 text-center">
        <h2 className="text-4xl font-bold md:text-5xl">
          Ready to start
          <span className="text-blue-500"> connecting?</span>
        </h2>

        <p className="mx-auto mt-5 max-w-2xl leading-7 text-slate-400">
          Join ChatSphere and experience a better way to
          communicate with the people who matter.
        </p>

        <Link
          href="/signup"
          className="mt-9 inline-block rounded-xl bg-blue-600 px-8 py-4 font-semibold text-white transition hover:bg-blue-700"
        >
          Create Your Free Account →
        </Link>
      </div>
    </section>
  );
}