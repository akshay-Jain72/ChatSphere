export default function About() {
  return (
    <section id="about" className="bg-slate-900 px-6 py-24 text-white">
      <div className="mx-auto grid max-w-7xl items-center gap-14 md:grid-cols-2">
        <div>
          <p className="mb-3 font-semibold text-blue-500">
            ABOUT CHATSPHERE
          </p>

          <h2 className="text-4xl font-bold leading-tight md:text-5xl">
            Communication
            <span className="text-blue-500"> without limits.</span>
          </h2>

          <p className="mt-6 leading-8 text-slate-400">
            ChatSphere is designed to bring people closer through
            simple, reliable, and modern messaging. Whether you
            are talking to friends or collaborating with a team,
            everything stays in one place.
          </p>

          <p className="mt-4 leading-8 text-slate-400">
            Our goal is to make every conversation easier,
            faster, and more meaningful.
          </p>
        </div>

        <div className="rounded-3xl border border-blue-500/20 bg-slate-950 p-8">
          <div className="grid grid-cols-2 gap-5">
            <div className="rounded-2xl bg-slate-900 p-6">
              <p className="text-4xl font-bold text-blue-500">24/7</p>
              <p className="mt-2 text-sm text-slate-400">
                Stay Connected
              </p>
            </div>

            <div className="rounded-2xl bg-slate-900 p-6">
              <p className="text-4xl font-bold text-blue-500">Fast</p>
              <p className="mt-2 text-sm text-slate-400">
                Real-Time Chats
              </p>
            </div>

            <div className="col-span-2 rounded-2xl bg-slate-900 p-6">
              <p className="text-2xl font-bold">
                One platform. Every conversation.
              </p>
              <p className="mt-3 text-slate-400">
                Bringing people, ideas, and teams together.
              </p>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}