const features = [
  {
    icon: "⚡",
    title: "Real-Time Messaging",
    description:
      "Send and receive messages instantly with a smooth real-time chatting experience.",
  },
  {
    icon: "🔒",
    title: "Private Conversations",
    description:
      "Keep your personal conversations private and secure.",
  },
  {
    icon: "👥",
    title: "Group Chats",
    description:
      "Create groups, connect with friends, and collaborate with your team.",
  },
  {
    icon: "📁",
    title: "File Sharing",
    description:
      "Share documents, images, and important files with ease.",
  },
  {
    icon: "✓",
    title: "Message Status",
    description:
      "Know when your messages are sent, delivered, and read.",
  },
  {
    icon: "🌐",
    title: "Stay Connected",
    description:
      "Access your conversations from a clean and responsive interface.",
  },
];

export default function Features() {
  return (
    <section id="features" className="bg-slate-950 px-6 py-24 text-white">
      <div className="mx-auto max-w-7xl">
        <div className="mx-auto mb-16 max-w-2xl text-center">
          <p className="mb-3 font-semibold text-blue-500">OUR FEATURES</p>

          <h2 className="text-4xl font-bold md:text-5xl">
            Everything you need to
            <span className="text-blue-500"> connect</span>
          </h2>

          <p className="mt-5 text-slate-400">
            Powerful features that make communication simple,
            fast, and meaningful.
          </p>
        </div>

        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature) => (
            <div
              key={feature.title}
              className="rounded-2xl border border-white/10 bg-slate-900 p-8 transition hover:-translate-y-1 hover:border-blue-500/50"
            >
              <div className="mb-5 flex h-14 w-14 items-center justify-center rounded-xl bg-blue-500/10 text-3xl">
                {feature.icon}
              </div>

              <h3 className="mb-3 text-xl font-semibold">
                {feature.title}
              </h3>

              <p className="leading-7 text-slate-400">
                {feature.description}
              </p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}