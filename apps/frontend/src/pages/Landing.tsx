import { Button } from "@/components/ui/button";
import { Orb } from "@/components/ui/orb";
import type { AgentState } from "@/components/ui/orb";
import { ArrowRight, FileText, GitBranch, MessageSquare, Sparkles } from "lucide-react";
import { useMemo, useState } from "react";
import { useNavigate } from "react-router";

const features = [
    {
        icon: GitBranch,
        title: "Built from your GitHub",
        body: "Share your profile and the interviewer reads your real projects before the first question.",
    },
    {
        icon: FileText,
        title: "Reads your resume",
        body: "Upload your PDF resume and the questions match your experience, skills, and projects.",
    },
    {
        icon: MessageSquare,
        title: "Live voice conversation",
        body: "Talk out loud. The AI listens, follows up, and keeps the pace of a real technical round.",
    },
    {
        icon: Sparkles,
        title: "Score and feedback",
        body: "Finish the session and get a score plus notes on what landed and what to tighten next.",
    },
];

const steps = [
    { n: "01", title: "Add your GitHub and resume", body: "Paste your profile and upload your PDF resume so the interviewer knows you." },
    { n: "02", title: "Talk through the round", body: "Answer like you would on a call — short, clear, and honest." },
    { n: "03", title: "Review the tape", body: "Read the transcript, score, and feedback while it is still fresh." },
];

export function Landing() {
    const navigate = useNavigate();
    const [pointer, setPointer] = useState({ x: 70, y: 30 });
    const [orbState, setOrbState] = useState<AgentState>(null);

    const spotlight = useMemo(
        () => ({
            background: `radial-gradient(620px circle at ${pointer.x}% ${pointer.y}%, rgba(59,130,246,0.22), transparent 55%)`,
        }),
        [pointer],
    );

    function goSetup() {
        navigate("/interviewsetup");
    }

    return (
        <div
            className="relative min-h-screen w-full overflow-x-hidden bg-black text-white"
            onMouseMove={(e) => {
                setPointer({
                    x: (e.clientX / window.innerWidth) * 100,
                    y: (e.clientY / window.innerHeight) * 100,
                });
            }}
        >
            <div className="pointer-events-none fixed inset-0 z-0" style={spotlight} />
            <div className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
            <div className="pointer-events-none absolute -top-32 left-1/2 z-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-blue-500/20 blur-[120px]" />

            <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
                <div className="flex items-center gap-3">
                    <span className="relative flex h-9 w-9 items-center justify-center">
                        <span className="absolute inset-0 animate-pulse rounded-full bg-blue-500/40 blur-sm" />
                        <span className="relative h-2.5 w-2.5 rounded-full bg-blue-400" />
                    </span>
                    <span className="text-sm font-medium tracking-[0.22em] text-zinc-300">AI INTERVIEWER</span>
                </div>
                <Button
                    onClick={goSetup}
                    variant="outline"
                    className="border-zinc-700 bg-zinc-950/60 text-white hover:bg-zinc-900 hover:text-white"
                >
                    Start interview
                </Button>
            </header>

            <main className="relative z-10 mx-auto w-full max-w-6xl px-6 pb-24 pt-4">
                <section className="grid items-center gap-8 md:grid-cols-2">
                    <div>
                        <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1 text-xs uppercase tracking-[0.18em] text-zinc-400">
                            <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                            Voice mock interviews
                        </p>
                        <h1 className="max-w-xl text-4xl font-semibold leading-[1.08] tracking-tight text-white sm:text-5xl md:text-6xl">
                            Practice the round before it counts.
                        </h1>
                        <p className="mt-5 max-w-lg text-base leading-relaxed text-zinc-400 sm:text-lg">
                            A spoken technical interview that knows your GitHub and resume, asks follow-ups, and tells you how you did.
                        </p>
                        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center">
                            <Button
                                onClick={goSetup}
                                size="lg"
                                className="group h-12 rounded-full bg-white px-7 text-base text-black hover:bg-zinc-200"
                            >
                                Start interview
                                <ArrowRight className="transition-transform group-hover:translate-x-1" />
                            </Button>
                            <a
                                href="#how-it-works"
                                className="inline-flex h-12 items-center justify-center rounded-full px-4 text-sm text-zinc-400 transition-colors hover:text-white"
                            >
                                See how it works
                            </a>
                        </div>
                    </div>

                    <div
                        className="relative mx-auto flex h-[320px] w-full max-w-sm cursor-pointer flex-col items-center justify-center md:h-[420px]"
                        onMouseEnter={() => setOrbState("talking")}
                        onMouseLeave={() => setOrbState(null)}
                    >
                        <div className="absolute inset-8 rounded-full bg-blue-500/15 blur-3xl" />
                        <div className="relative h-64 w-64 md:h-80 md:w-80">
                            <Orb agentState={orbState} colors={["#60A5FA", "#3B82F6"]} />
                        </div>
                        <p className="mt-2 text-xs uppercase tracking-[0.28em] text-zinc-500">
                            {orbState === "talking" ? "Listening in" : "Hover the interviewer"}
                        </p>
                    </div>
                </section>

                <section className="mt-16 grid gap-4 md:grid-cols-3">
                    {features.map((feature) => {
                        const Icon = feature.icon;
                        return (
                            <button
                                key={feature.title}
                                type="button"
                                onClick={goSetup}
                                className="group rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 text-left transition-all duration-300 hover:-translate-y-1 hover:border-blue-500/40 hover:bg-zinc-900/90 hover:shadow-[0_0_40px_rgba(59,130,246,0.12)]"
                            >
                                <Icon className="mb-4 h-5 w-5 text-zinc-400 transition-colors group-hover:text-blue-400" />
                                <h2 className="text-lg font-medium text-white">{feature.title}</h2>
                                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{feature.body}</p>
                            </button>
                        );
                    })}
                </section>

                <section id="how-it-works" className="mt-24 scroll-mt-24">
                    <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">How it works</p>
                    <h2 className="mt-2 text-3xl font-semibold tracking-tight">Three steps. Then you are in the room.</h2>
                    <div className="mt-10 grid gap-6 md:grid-cols-3">
                        {steps.map((step) => (
                            <div
                                key={step.n}
                                className="rounded-2xl border border-zinc-800 bg-zinc-950/40 p-6 transition-colors hover:border-zinc-600"
                            >
                                <span className="text-4xl font-semibold text-zinc-800">{step.n}</span>
                                <h3 className="mt-4 text-lg font-medium text-white">{step.title}</h3>
                                <p className="mt-2 text-sm leading-relaxed text-zinc-400">{step.body}</p>
                            </div>
                        ))}
                    </div>
                </section>
            </main>
        </div>
    );
}
