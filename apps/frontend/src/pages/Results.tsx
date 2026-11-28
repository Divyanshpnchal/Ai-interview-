import axios from "axios";
import { useEffect, useMemo, useState } from "react";
import { useNavigate, useParams } from "react-router";
import { ArrowRight, Bot, User } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Orb } from "@/components/ui/orb";

const BACKEND_URL = process.env.BUN_PUBLIC_BACKEND_URL;

type MessageType = {
    id: number;
    interviewID: number;
    type: string;
    content: string;
    createdAt: string;
};

export function Results() {
    const { id } = useParams<{ id: string }>();
    const navigate = useNavigate();
    const [message, setMessage] = useState<MessageType[] | null>(null);
    const [score, setScore] = useState<number | null>(null);
    const [feedback, setFeedback] = useState<string | null>(null);
    const [pointer, setPointer] = useState({ x: 70, y: 30 });
    const [status , setStatus ] = useState<string | null>(null)

    const spotlight = useMemo(
        () => ({
            background: `radial-gradient(620px circle at ${pointer.x}% ${pointer.y}%, rgba(59,130,246,0.22), transparent 55%)`,
        }),
        [pointer],
    );

    async function fetchinterviewmessages() {
        try {
            const response = await axios.get(`${BACKEND_URL}/api/v1/result/${id}`);
            const messages = response.data.messages;
            setMessage(messages);
            setScore(response.data.score);
            setFeedback(response.data.feedback);
            setStatus(response.data.status);
        } catch (error) {
            console.error("something got wrong while fetching the messages", error);
        }
    }

    const isFailed = status === "Failed";
    const isFinished = score !== null || isFailed;
    const isScoring = !isFinished;

    useEffect(() => {
        if (isFinished) return; // already done, no polling needed

        fetchinterviewmessages();
        const timer = setInterval(fetchinterviewmessages, 3000);

        return () => clearInterval(timer); // stops the timer on cleanup
    }, [isFinished, id]);    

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
            {/* background layers (same as landing) */}
            <div className="pointer-events-none fixed inset-0 z-0" style={spotlight} />
            <div className="pointer-events-none fixed inset-0 z-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.04)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.04)_1px,transparent_1px)] bg-[size:64px_64px] [mask-image:radial-gradient(ellipse_at_center,black,transparent_75%)]" />
            <div className="pointer-events-none absolute -top-32 left-1/2 z-0 h-72 w-[42rem] -translate-x-1/2 rounded-full bg-blue-500/20 blur-[120px]" />

            {/* header */}
            <header className="relative z-10 mx-auto flex w-full max-w-6xl items-center justify-between px-6 py-6">
                <div className="flex items-center gap-3">
                    <span className="relative flex h-9 w-9 items-center justify-center">
                        <span className="absolute inset-0 animate-pulse rounded-full bg-blue-500/40 blur-sm" />
                        <span className="relative h-2.5 w-2.5 rounded-full bg-blue-400" />
                    </span>
                    <span onClick={()=>navigate("/")} className="text-sm font-medium tracking-[0.22em] text-zinc-300">AI INTERVIEWER</span>
                </div>
                <Button
                    onClick={() => navigate("/interviewsetup")}
                    variant="outline"
                    className="border-zinc-700 bg-zinc-950/60 text-white hover:bg-zinc-900 hover:text-white"
                >
                    New interview
                </Button>
            </header>

            {/* main */}
            <main className="relative z-10 mx-auto w-full max-w-3xl px-6 pb-20 pt-4">
                <p className="mb-4 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1 text-xs uppercase tracking-[0.18em] text-zinc-400">
                    <span
                        className={`h-1.5 w-1.5 rounded-full ${
                            isFailed
                                ? "bg-red-500"
                                : isScoring
                                ? "animate-pulse bg-amber-400"
                                : "animate-pulse bg-emerald-400"
                        }`}
                    />
                    {isFailed ? "Scoring failed" : isScoring ? "Scoring" : "Round complete"}
                </p>
                <h1 className="text-3xl font-semibold tracking-tight sm:text-4xl">Review the tape.</h1>

                {/* score + feedback card */}
                <section className="mt-8 rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 transition-all duration-300 hover:border-blue-500/40 hover:shadow-[0_0_40px_rgba(59,130,246,0.12)]">
                    {isFailed ? (
                        <div>
                            <p className="text-lg font-medium text-white">Scoring failed</p>
                            <p className="mt-1 text-sm text-zinc-400">
                                We could not score this interview. Your conversation is saved below.
                            </p>
                        </div>
                    ) : isScoring ? (
                        <div className="flex items-center gap-5">
                            <div className="relative h-20 w-20 shrink-0">
                                <div className="absolute inset-2 rounded-full bg-blue-500/15 blur-2xl" />
                                <div className="relative h-full w-full">
                                    <Orb agentState="talking" colors={["#60A5FA", "#3B82F6"]} />
                                </div>
                            </div>
                            <div>
                                <p className="text-lg font-medium text-white">Scoring in progress...</p>
                                <p className="mt-1 text-sm text-zinc-400">
                                    The interviewer is reading your answers. This takes a few seconds.
                                </p>
                            </div>
                        </div>
                    ) : (
                        <div className="flex flex-col gap-5">
                            <div>
                                <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">Interview score</p>
                                <p className="mt-2 text-5xl font-semibold text-white">
                                    {score}
                                    <span className="text-xl font-normal text-zinc-500">/10</span>
                                </p>
                                <div className="mt-4 h-1.5 w-full overflow-hidden rounded-full bg-zinc-800">
                                    <div
                                        className="h-full rounded-full bg-blue-500 transition-all duration-700"
                                        style={{ width: `${Math.min(100, Math.max(0, (score ?? 0) * 10))}%` }}
                                    />
                                </div>
                            </div>
                            <div className="border-t border-zinc-800 pt-5">
                                <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">Feedback</p>
                                <p className="mt-2 whitespace-pre-line text-sm leading-relaxed text-zinc-300">
                                    {feedback}
                                </p>
                            </div>
                        </div>
                    )}
                </section>

                {/* transcript */}
                <section className="mt-12">
                    <p className="text-xs uppercase tracking-[0.22em] text-zinc-500">Transcript</p>
                    <h2 className="mt-2 text-2xl font-semibold tracking-tight">Conversation</h2>

                    <div className="custom-scrollbar mt-6 flex max-h-[55vh] flex-col gap-5 overflow-y-auto rounded-2xl border border-zinc-800 bg-zinc-950/40 p-5">
                        {message === null && <p className="text-sm text-zinc-500">Loading transcript...</p>}
                        {message?.length === 0 && <p className="text-sm text-zinc-500">No messages were saved.</p>}
                        {message?.map((m) => (
                            <Message key={m.id} content={m.content} type={m.type} />
                        ))}
                    </div>
                </section>

                <div className="mt-10 flex justify-center">
                    <Button
                        onClick={() => navigate("/interviewsetup")}
                        size="lg"
                        className="group h-12 rounded-full bg-white px-7 text-base text-black hover:bg-zinc-200"
                    >
                        Practice again
                        <ArrowRight className="transition-transform group-hover:translate-x-1" />
                    </Button>
                </div>
            </main>

            {/* hide scrollbar - scoped to this page */}
            <style>{`
                .custom-scrollbar::-webkit-scrollbar {
                    display: none;
                }
                .custom-scrollbar {
                    scrollbar-width: none;
                    -ms-overflow-style: none;
                }
            `}</style>
        </div>
    );
}

function Message(props: { content: string; type: string }) {
    const isUser = props.type === "User";

    return (
        <div className={`flex items-start gap-3 ${isUser ? "flex-row-reverse" : ""}`}>
            <div
                className={`flex h-8 w-8 shrink-0 items-center justify-center rounded-full ${
                    isUser ? "bg-emerald-500" : "bg-blue-500"
                }`}
            >
                {isUser ? <User className="h-4 w-4 text-white" /> : <Bot className="h-4 w-4 text-white" />}
            </div>
            <div
                className={`max-w-[75%] rounded-2xl px-4 py-3 ${
                    isUser
                        ? "rounded-tr-sm bg-white text-black"
                        : "rounded-tl-sm border border-zinc-800 bg-zinc-900 text-zinc-100"
                }`}
            >
                <p className="text-sm leading-relaxed">{props.content}</p>
            </div>
        </div>
    );
}