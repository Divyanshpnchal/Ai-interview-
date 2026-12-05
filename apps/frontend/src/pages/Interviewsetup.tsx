import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { Orb } from "@/components/ui/orb";
import type { AgentState } from "@/components/ui/orb";
import { ArrowLeft, ArrowRight, GitBranch, Loader2 } from "lucide-react";
import { useMemo, useState } from "react";
import { toast } from "sonner";
import axios from "axios";
import { useNavigate } from "react-router";

const BACKEND_URL = process.env.BUN_PUBLIC_BACKEND_URL;

export function Interviewsetup() {
    const [gitlink, setGitlink] = useState("");
    const [loading, setLoading] = useState(false);
    const [pointer, setPointer] = useState({ x: 70, y: 30 });
    const [file , setFile] = useState<any>(null)
    const navigate = useNavigate();

    const orbState: AgentState = loading ? "talking" : null;

    const spotlight = useMemo(
        () => ({
            background: `radial-gradient(620px circle at ${pointer.x}% ${pointer.y}%, rgba(59,130,246,0.22), transparent 55%)`,
        }),
        [pointer],
    );

    async function handleclick() {
        if (!gitlink.trim()) {
            toast.error("Please fill the fields");
            return;
        }
        try {
            
            setLoading(true);
            
            const formData = new FormData();
            formData.append("gitlink" , gitlink.trim());
            formData.append("uploadedFile" , file);
            console.log(file , "this is the file ");
            console.log([...formData.entries()]);
            const response = await axios.post(`${BACKEND_URL}/api/v1/pre-interview`, formData);
            toast.success("Interview Created");
            const userid = response.data.id;
            navigate(`/interview/${userid}`);

        } catch (error) {
            if (axios.isAxiosError(error)) {
                console.log(error.response?.status, error.response?.data);
            }
            console.log("problem in handleclick")
            toast.error("Something went wrong ..");
        } finally {
            setLoading(false);
        }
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
                    onClick={() => navigate("/")}
                    variant="outline"
                    className="border-zinc-700 bg-zinc-950/60 text-white hover:bg-zinc-900 hover:text-white"
                >
                    <ArrowLeft className="h-4 w-4" />
                    Back
                </Button>
            </header>

            {/* main */}
            <main className="relative z-10 mx-auto flex w-full max-w-xl flex-col items-center px-6 pb-24 pt-4">
                <div className="relative flex h-44 w-44 items-center justify-center">
                    <div className="absolute inset-4 rounded-full bg-blue-500/15 blur-3xl" />
                    <div className="relative h-40 w-40">
                        <Orb agentState={orbState} colors={["#60A5FA", "#3B82F6"]} />
                    </div>
                </div>

                <p className="mb-4 mt-4 inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1 text-xs uppercase tracking-[0.18em] text-zinc-400">
                    <span className="h-1.5 w-1.5 animate-pulse rounded-full bg-emerald-400" />
                    Step 01 · Setup
                </p>

                <h1 className="text-center text-3xl font-semibold leading-[1.1] tracking-tight sm:text-4xl">
                    Tell us where to find you.
                </h1>
                <p className="mt-3 max-w-md text-center text-base leading-relaxed text-zinc-400">
                    Paste your GitHub profile and Resume . The interviewer reads your projects before the first question.
                </p>

                <form 
                    onSubmit={(e) => {
                        e.preventDefault();
                        handleclick();
                    }}
                    className="mt-8 w-full rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 transition-all duration-300 hover:border-blue-500/40 hover:shadow-[0_0_40px_rgba(59,130,246,0.12)]"
                >
                    <label
                        htmlFor="gitlink"
                        className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-zinc-500"
                    >
                        <GitBranch className="h-4 w-4 text-zinc-400" />
                        GitHub profile link
                    </label>

                    <Input
                        id="gitlink"
                        value={gitlink}
                        onChange={(e) => setGitlink(e.target.value)}
                        placeholder="https://github.com/your-username"
                        disabled={loading}
                        className="h-12 rounded-xl border-zinc-800 bg-black/60 px-4 text-white placeholder:text-zinc-600 focus-visible:border-blue-500/60 focus-visible:ring-blue-500/20"
                    />
                 


                    {/* File Upload */}
                    <div className="mt-6">
                        <label
                            htmlFor="file"
                            className="mb-3 flex items-center gap-2 text-xs uppercase tracking-[0.22em] text-zinc-500"
                        >
                            Upload your resume
                        </label>

                        <Input
                            id="file"
                            type="file"
                            accept=".pdf,.doc,.docx"
                            disabled={loading}
                            onChange={(e) => setFile(e.target.files?.[0] || null)}
                            className="h-12 rounded-xl border-zinc-800 bg-black/60 px-4 py-2 text-white file:mr-4 file:rounded-lg file:border-0 file:bg-zinc-800 file:px-3 file:py-1 file:text-white"
                        />

                        {file && (
                            <p className="mt-2 text-sm text-zinc-400">
                                Selected: {file.name}
                            </p>
                        )}

             
                    </div>
                
                    <Button
                        type="submit"
                        size="lg"
                        disabled={loading}
                        className="group mt-4 h-12 w-full rounded-full bg-white text-base text-black hover:bg-zinc-200"
                    >
                        {loading ? (
                            <>
                                <Loader2 className="animate-spin" />
                                Preparing your round...
                            </>
                        ) : (
                            <>
                                Continue
                                <ArrowRight className="transition-transform group-hover:translate-x-1" />
                            </>
                        )}
                    </Button>                
                
                </form>

                <p className="mt-6 text-xs uppercase tracking-[0.28em] text-zinc-600">
                    Voice round · Score · Feedback
                </p>
            </main>
        </div>
    );
}