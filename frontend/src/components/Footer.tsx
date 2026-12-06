
import Link from "next/link";

export default function Footer() {
  return (
    <footer className="relative overflow-hidden border-t border-slate-800 bg-slate-950 px-6 pt-16 text-white">
      <div className="pointer-events-none absolute -bottom-32 left-1/2 h-64 w-96 -translate-x-1/2 rounded-full bg-blue-600/10 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl">
        <div className="grid gap-12 pb-12 md:grid-cols-2 lg:grid-cols-4">
          {/* Brand */}
          <div className="lg:col-span-2">
            <Link href="/" className="inline-block">
              <span className="text-3xl font-extrabold tracking-tight">
                <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
                  ChatSphere
                </span>
                <span className="text-white">.</span>
              </span>
            </Link>

            <p className="mt-4 max-w-md text-sm leading-7 text-slate-400">
              Bringing people closer through seamless real-time
              messaging, meaningful conversations, and modern
              communication experiences.
            </p>

            <div className="mt-6 inline-flex items-center gap-2 rounded-full border border-green-500/20 bg-green-500/10 px-3 py-2">
              <span className="h-2 w-2 animate-pulse rounded-full bg-green-400" />
              <span className="text-xs font-medium text-green-400">
                Stay Connected
              </span>
            </div>
          </div>

          {/* Navigation */}
          <div>
            <h3 className="mb-5 text-sm font-bold uppercase tracking-widest text-white">
              Explore
            </h3>

            <div className="flex flex-col gap-4 text-sm text-slate-400">
              <Link href="/" className="transition hover:translate-x-1 hover:text-blue-400">
                Home
              </Link>
              <a href="#features" className="transition hover:translate-x-1 hover:text-blue-400">
                Features
              </a>
              <a href="#about" className="transition hover:translate-x-1 hover:text-blue-400">
                About Us
              </a>
              <a href="#contact" className="transition hover:translate-x-1 hover:text-blue-400">
                Get Started
              </a>
            </div>
          </div>

          {/* Account */}
          <div>
            <h3 className="mb-5 text-sm font-bold uppercase tracking-widest text-white">
              Your Account
            </h3>

            <div className="flex flex-col gap-4 text-sm text-slate-400">
              <Link href="/login" className="transition hover:translate-x-1 hover:text-blue-400">
                Login
              </Link>
              <Link href="/signup" className="transition hover:translate-x-1 hover:text-blue-400">
                Create Account
              </Link>
            </div>
          </div>
        </div>

        {/* Bottom Bar */}
        <div className="flex flex-col items-center justify-between gap-4 border-t border-slate-800 py-7 text-center sm:flex-row sm:text-left">
          <p className="text-xs text-slate-500">
            © {new Date().getFullYear()} ChatSphere. All rights reserved.
          </p>

          <p className="text-xs text-slate-500">
            Built with care for better conversations.
            <span className="ml-1 text-blue-400">💙</span>
          </p>
        </div>
      </div>
    </footer>
  );
}
