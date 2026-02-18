import { useEffect, useRef, useState } from "react";

export const Receiver = () => {
  const videoRef = useRef<HTMLVideoElement>(null);
  const [connected, setConnected] = useState(false);

  const roomId = "room1";

  useEffect(() => {
    const socket = new WebSocket("ws://localhost:8080");

    socket.onopen = () => {
      socket.send(JSON.stringify({ type: "receiver", roomId }));
    };

    const pc = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    const remoteStream = new MediaStream();
    if (videoRef.current) videoRef.current.srcObject = remoteStream;

    pc.ontrack = (event) => {
      remoteStream.addTrack(event.track);
      setConnected(true);
    };

    pc.onicecandidate = (e) => {
      if (e.candidate) {
        socket.send(JSON.stringify({ type: "iceCandidate", candidate: e.candidate, roomId }));
      }
    };

    socket.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === "createOffer") {
        await pc.setRemoteDescription(msg.sdp);

        const answer = await pc.createAnswer();
        await pc.setLocalDescription(answer);

        socket.send(JSON.stringify({ type: "createAnswer", sdp: answer, roomId }));
      }

      if (msg.type === "iceCandidate") {
        await pc.addIceCandidate(msg.candidate);
      }

      if (msg.type === "stop") {
        setConnected(false);
        remoteStream.getTracks().forEach((t) => t.stop());
      }
    };
  }, []);

  return (
    <div className="h-screen bg-black flex items-center justify-center">
      <div className="relative w-[900px] rounded-2xl overflow-hidden shadow-2xl bg-black">
        <video
          ref={videoRef}
          autoPlay
          playsInline
          className="w-full h-full object-cover"
        />

        <div className="absolute top-3 left-3 bg-black/60 px-3 py-1 rounded-lg text-sm text-white">
          {connected ? "📡 Receiving video" : "Waiting for sender"}
        </div>
      </div>
    </div>
  );
};
