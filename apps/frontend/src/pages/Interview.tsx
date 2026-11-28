import axios from "axios";
import { useEffect, useMemo, useState, useRef } from "react";
import { useNavigate, useParams } from "react-router";
import { toast } from "sonner";
import { Loader2, PhoneOff } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Orb } from "@/components/ui/orb";

const BACKEND_URL = process.env.BUN_PUBLIC_BACKEND_URL;

function useVolumeLevel(stream: MediaStream | null) {
    const volumeRef = useRef(0);

    useEffect(() => {
        if (!stream) return;

        const audioContext = new AudioContext();
        const source = audioContext.createMediaStreamSource(stream);
        const analyser = audioContext.createAnalyser();
        source.connect(analyser);

        const dataArray = new Uint8Array(analyser.frequencyBinCount);
        let frame = 0;

        function update() {
            analyser.getByteFrequencyData(dataArray);
            const avg = dataArray.reduce((a, b) => a + b, 0) / dataArray.length;
            const boosted = Math.min(1, (avg / 255) * 3); // multiply by 3, clamp to 1
            volumeRef.current = boosted;
            frame = requestAnimationFrame(update);
        }
        update();

        return () => {
            cancelAnimationFrame(frame); // stop the loop when we clean up
            audioContext.close();
        };
    }, [stream]);

    return volumeRef;
}

function formatTime(total: number) {
    const m = Math.floor(total / 60).toString().padStart(2, "0");
    const s = (total % 60).toString().padStart(2, "0");
    return `${m}:${s}`;
}

export function Interview() {
    const navigate = useNavigate();
    const audioelement = useRef<null | HTMLAudioElement>(null);
    const peerconnection = useRef<null | RTCPeerConnection>(null);
    const deepgramsocket = useRef<null | WebSocket>(null);
    const hasStarted = useRef(false); // guards against StrictMode double-run / duplicate messages

    const [userStream, setUserStream] = useState<MediaStream | null>(null);
    const [aiStream, setAiStream] = useState<MediaStream | null>(null);
    const inputVolumeRef = useVolumeLevel(userStream);
    const outputVolumeRef = useVolumeLevel(aiStream);

    const [status, setStatus] = useState<"connecting" | "live" | "ending">("connecting");
    const [seconds, setSeconds] = useState(0);
    const [pointer, setPointer] = useState({ x: 70, y: 30 });

    const { id } = useParams<{ id: string }>();

    const spotlight = useMemo(
        () => ({
            background: `radial-gradient(620px circle at ${pointer.x}% ${pointer.y}%, rgba(59,130,246,0.22), transparent 55%)`,
        }),
        [pointer],
    );

    async function fetchtoken() {
        try {
            const response = await axios.post(`${BACKEND_URL}/api/v1/session/${id}`);
            const data = response.data;
            return data.value;
        } catch (error) {
            console.error("error while getting the token", error);
        }
    }

    async function startconnection() {
        const ephemeralKey = await fetchtoken();
        const pc = new RTCPeerConnection();
        peerconnection.current = pc;

        pc.ontrack = async (event) => {
            console.log("TRACK RECEIVED", event);
            const mediastream = event.streams[0];
            if (mediastream) {
                setAiStream(mediastream);
                if (audioelement.current) {
                    audioelement.current.srcObject = mediastream;
                }
            }
        };

        const stream = await navigator.mediaDevices.getUserMedia({
            audio: {
                echoCancellation: true,
                noiseSuppression: true,
                autoGainControl: true,
            },
        });
        setUserStream(stream);
        const track = stream.getTracks()[0];
        if (track) {
            pc.addTrack(track, stream);
        }

        startTranscription(stream);

        const dc = pc.createDataChannel("oai-channel");
        dc.addEventListener("open", () => {
            dc.send(JSON.stringify({ type: "response.create" }));
        });        

        const offer = await pc.createOffer();
        await pc.setLocalDescription(offer);

        const sdpResponse = await fetch("https://api.openai.com/v1/realtime/calls", {
            method: "POST",
            body: offer.sdp,
            headers: {
                Authorization: `Bearer ${ephemeralKey}`,
                "Content-Type": "application/sdp",
            },
        });

        const answer: RTCSessionDescriptionInit = {
            type: "answer",
            sdp: await sdpResponse.text(),
        };

        await pc.setRemoteDescription(answer);
        setStatus("live"); // connection is ready

        dc.addEventListener("message", (e) => {
            const data = JSON.parse(e.data);

            if (data.type === "response.output_audio_transcript.done") {
                axios.post(`${BACKEND_URL}/api/v1/message/${id}`, {
                    type: "Assistant",
                    content: data.transcript,
                });
            }
        });
    }

    async function startTranscription(stream: MediaStream) {
        const token = await axios.post(`${BACKEND_URL}/api/v1/deepgram-token`);
        const dgkey = token.data.access_token;

        const socket = new WebSocket(
            `wss://api.deepgram.com/v1/listen?punctuate=true&model=nova-2&language=en-US`,
            ["bearer", dgkey],
        );
        deepgramsocket.current = socket;

        socket.onopen = () => {
            const recorder = new MediaRecorder(stream, { mimeType: "audio/webm" });
            recorder.ondataavailable = (event) => {
                if (event.data.size > 0 && socket.readyState === WebSocket.OPEN) {
                    socket.send(event.data);
                }
            };
            recorder.start(1000);
        };

        socket.onerror = (err) => {
            console.log("DEEPGRAM SOCKET ERROR", err);
        };

        socket.onclose = (e) => {
            console.log("DEEPGRAM SOCKET CLOSED", e.code, e.reason);
        };

        socket.onmessage = (message) => {
            const received = JSON.parse(message.data.toString());
            const transcript = received.channel?.alternatives?.[0]?.transcript;

            if (transcript && received.is_final) {
                axios.post(`${BACKEND_URL}/api/v1/message/${id}`, {
                    type: "User",
                    content: transcript,
                });
            }
        };
    }

    function endInterview() {
        setStatus("ending");

        peerconnection.current?.close();
        deepgramsocket.current?.close();
        userStream?.getTracks().forEach((t) => t.stop());

        // no await: the backend keeps working in the background
        axios.patch(`${BACKEND_URL}/api/v1/interview/${id}/end`).catch((error) => {
            console.error("error while ending interview", error);
            toast.error("Could not finish the interview on the server.");
        });

        navigate(`/result/${id}`);
    }

    useEffect(() => {
        if (hasStarted.current) return;
        hasStarted.current = true;
        startconnection().catch((error) => {
            console.error("error while starting connection", error);
            toast.error("Could not start the interview. Check your mic and try again.");
        });
    }, []);

    // simple timer, runs only while the interview is live
    useEffect(() => {
        if (status !== "live") return;
        const timer = setInterval(() => setSeconds((s) => s + 1), 1000);
        return () => clearInterval(timer);
    }, [status]);

    const isLive = status === "live";

    return (
        <div
            className="relative flex min-h-screen w-full flex-col overflow-x-hidden bg-black text-white"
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

                <div className="flex items-center gap-3">
                    <span className="inline-flex items-center gap-2 rounded-full border border-zinc-800 bg-zinc-950/70 px-3 py-1 text-xs uppercase tracking-[0.18em] text-zinc-400">
                        <span
                            className={`h-1.5 w-1.5 rounded-full ${
                                isLive ? "animate-pulse bg-emerald-400" : "animate-pulse bg-amber-400"
                            }`}
                        />
                        {status === "connecting" && "Connecting"}
                        {status === "live" && "Live"}
                        {status === "ending" && "Ending"}
                    </span>
                    <span className="w-14 text-right font-mono text-sm tabular-nums text-zinc-400">
                        {formatTime(seconds)}
                    </span>
                </div>
            </header>

            {/* main */}
            <main className="relative z-10 mx-auto flex w-full max-w-6xl flex-1 flex-col items-center justify-center px-6 pb-10">
                <div className="grid w-full gap-6 md:grid-cols-2">
                    {/* You */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 transition-all duration-300 hover:border-emerald-500/40 hover:shadow-[0_0_40px_rgba(34,197,94,0.12)]">
                        <div className="relative h-56 w-56 md:h-64 md:w-64">
                            <div className="absolute inset-6 rounded-full bg-emerald-500/10 blur-3xl" />
                            <div className="relative h-full w-full">
                                <Orb
                                    volumeMode="manual"
                                    getInputVolume={() => inputVolumeRef.current}
                                    getOutputVolume={() => inputVolumeRef.current}
                                    colors={["#4ADE80", "#22C55E"]}
                                />
                            </div>
                        </div>
                        <p className="mt-4 text-xs uppercase tracking-[0.28em] text-zinc-500">You</p>
                    </div>

                    {/* AI */}
                    <div className="flex flex-col items-center justify-center rounded-2xl border border-zinc-800 bg-zinc-950/50 p-6 transition-all duration-300 hover:border-blue-500/40 hover:shadow-[0_0_40px_rgba(59,130,246,0.12)]">
                        <div className="relative h-56 w-56 md:h-64 md:w-64">
                            <div className="absolute inset-6 rounded-full bg-blue-500/15 blur-3xl" />
                            <div className="relative h-full w-full">
                                <Orb
                                    volumeMode="manual"
                                    getInputVolume={() => outputVolumeRef.current}
                                    getOutputVolume={() => outputVolumeRef.current}
                                    colors={["#60A5FA", "#3B82F6"]}
                                />
                            </div>
                        </div>
                        <p className="mt-4 text-xs uppercase tracking-[0.28em] text-zinc-500">AI Interviewer</p>
                    </div>
                </div>

                {/* bottom - end button */}
                <div className="mt-10 flex flex-col items-center gap-3">
                    <Button
                        onClick={endInterview}
                        disabled={status === "ending"}
                        size="lg"
                        className="h-12 rounded-full bg-red-600 px-8 text-base text-white hover:bg-red-700"
                    >
                        {status === "ending" ? (
                            <>
                                <Loader2 className="animate-spin" />
                                Ending...
                            </>
                        ) : (
                            <>
                                <PhoneOff />
                                End interview
                            </>
                        )}
                    </Button>
                    <p className="text-xs uppercase tracking-[0.28em] text-zinc-600">
                        Speak clearly · Take your time
                    </p>
                </div>
            </main>

            <audio ref={audioelement} autoPlay></audio>
        </div>
    );
}