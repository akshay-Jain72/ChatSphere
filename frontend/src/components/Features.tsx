
const features = [
  {
    icon: "⚡",
    title: "Real-Time Messaging",
    description:
      "Send and receive messages instantly with a seamless real-time chatting experience.",
    color: "blue",
  },
  {
    icon: "🔒",
    title: "Private Conversations",
    description:
      "Enjoy personal conversations with authenticated access and secure communication.",
    color: "purple",
  },
  {
    icon: "👥",
    title: "Group Chats",
    description:
      "Create groups, manage members, assign roles, and stay connected with your team.",
    color: "pink",
  },
  {
    icon: "📁",
    title: "Media & File Sharing",
    description:
      "Share photos, videos, documents, and voice messages directly in your chats.",
    color: "green",
  },
  {
    icon: "✓",
    title: "Message Status",
    description:
      "Track message delivery and read receipts to stay updated on your conversations.",
    color: "orange",
  },
  {
    icon: "📹",
    title: "Audio & Video Calls",
    description:
      "Connect face-to-face or through voice calls with personal and group calling.",
    color: "cyan",
  },
];

const colorStyles: Record<string, string> = {
  blue: "bg-blue-500/10 text-blue-400 border-blue-500/20 group-hover:border-blue-400/50",
  purple:
    "bg-purple-500/10 text-purple-400 border-purple-500/20 group-hover:border-purple-400/50",
  pink: "bg-pink-500/10 text-pink-400 border-pink-500/20 group-hover:border-pink-400/50",
  green:
    "bg-green-500/10 text-green-400 border-green-500/20 group-hover:border-green-400/50",
  orange:
    "bg-orange-500/10 text-orange-400 border-orange-500/20 group-hover:border-orange-400/50",
  cyan: "bg-cyan-500/10 text-cyan-400 border-cyan-500/20 group-hover:border-cyan-400/50",
};

export default function Features() {
  return (
    <section
      id="features"
      className="relative overflow-hidden bg-slate-950 px-6 py-24 text-white"
    >
      {/* Background Effects */}
      <div className="pointer-events-none absolute left-0 top-40 h-72 w-72 rounded-full bg-blue-600/10 blur-[100px]" />
      <div className="pointer-events-none absolute bottom-10 right-0 h-72 w-72 rounded-full bg-purple-600/10 blur-[100px]" />

      <div className="relative mx-auto max-w-7xl">
        {/* Section Heading */}
        <div className="mx-auto mb-16 max-w-3xl text-center">
          <span className="inline-flex items-center gap-2 rounded-full border border-blue-500/20 bg-blue-500/10 px-4 py-2 text-xs font-semibold tracking-widest text-blue-400">
            <span className="h-2 w-2 rounded-full bg-blue-400" />
            POWERFUL FEATURES
          </span>

          <h2 className="mt-6 text-4xl font-bold leading-tight sm:text-5xl lg:text-6xl">
            Everything you need
            <br />
            to{" "}
            <span className="bg-gradient-to-r from-blue-400 to-purple-400 bg-clip-text text-transparent">
              stay connected.
            </span>
          </h2>

          <p className="mx-auto mt-6 max-w-2xl text-base leading-8 text-slate-400 sm:text-lg">
            More than just messaging. Discover a complete communication
            experience designed to bring people and teams closer together.
          </p>
        </div>

        {/* Feature Cards */}
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-3">
          {features.map((feature, index) => (
            <div
              key={feature.title}
              className="group relative overflow-hidden rounded-2xl border border-slate-800 bg-slate-900/70 p-8 transition-all duration-300 hover:-translate-y-2 hover:border-blue-500/40 hover:bg-slate-900 hover:shadow-xl hover:shadow-blue-950/30"
            >
              <div className="absolute right-0 top-0 h-28 w-28 rounded-full bg-blue-500/5 blur-2xl transition group-hover:bg-blue-500/10" />

              <div
                className={`relative mb-7 flex h-16 w-16 items-center justify-center rounded-2xl border text-3xl transition duration-300 group-hover:scale-110 ${colorStyles[feature.color]}`}
              >
                {feature.icon}
              </div>

              <div className="relative">
                <div className="mb-3 flex items-center justify-between">
                  <h3 className="text-xl font-semibold tracking-tight">
                    {feature.title}
                  </h3>

                  <span className="text-xs font-medium text-slate-600">
                    0{index + 1}
                  </span>
                </div>

                <p className="text-sm leading-7 text-slate-400 sm:text-base">
                  {feature.description}
                </p>
              </div>

              <div className="mt-7 h-px w-10 bg-gradient-to-r from-blue-500 to-purple-500 transition-all duration-300 group-hover:w-full" />
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
