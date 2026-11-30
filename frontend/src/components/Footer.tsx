import Link from "next/link";

export default function Footer() {
  return (
    <footer className="border-t border-white/10 bg-slate-950 px-6 py-10 text-white">
      <div className="mx-auto flex max-w-7xl flex-col items-center justify-between gap-6 md:flex-row">
        <div>
          <Link href="/" className="text-2xl font-bold text-blue-500">
            ChatSphere<span className="text-white">.</span>
          </Link>

          <p className="mt-2 text-sm text-slate-500">
            Connect. Communicate. Collaborate.
          </p>
        </div>

        <div className="flex flex-wrap justify-center gap-6 text-sm text-slate-400">
          <Link href="/" className="hover:text-blue-400">Home</Link>
          <a href="#features" className="hover:text-blue-400">Features</a>
          <a href="#about" className="hover:text-blue-400">About</a>
          <Link href="/login" className="hover:text-blue-400">Login</Link>
          <Link href="/signup" className="hover:text-blue-400">Sign Up</Link>
        </div>
      </div>

      <div className="mx-auto mt-8 max-w-7xl border-t border-white/10 pt-6 text-center text-sm text-slate-500">
        © {new Date().getFullYear()} ChatSphere. All rights reserved.
      </div>
    </footer>
  );
}