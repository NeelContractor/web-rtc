import { useEffect, useRef, useState } from "react";

export const Sender = () => {
  const [socket, setSocket] = useState<WebSocket | null>(null);
  const [pc, setPc] = useState<RTCPeerConnection | null>(null);
  const [stream, setStream] = useState<MediaStream | null>(null);
  const [connected, setConnected] = useState(false);

  const localVideoRef = useRef<HTMLVideoElement>(null);
  const roomId = "room1";

  useEffect(() => {
    const s = new WebSocket("ws://localhost:8080");
    setSocket(s);

    s.onopen = () => {
      s.send(JSON.stringify({ type: "sender", roomId }));
    };

    return () => s.close();
  }, []);

  const start = async () => {
    if (!socket) return;

    const peer = new RTCPeerConnection({
      iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
    });

    setPc(peer);

    peer.onicecandidate = (e) => {
      if (e.candidate) {
        socket.send(JSON.stringify({ type: "iceCandidate", candidate: e.candidate, roomId }));
      }
    };

    socket.onmessage = async (event) => {
      const msg = JSON.parse(event.data);

      if (msg.type === "createAnswer") {
        await peer.setRemoteDescription(msg.sdp);
        setConnected(true);
      }

      if (msg.type === "iceCandidate") {
        await peer.addIceCandidate(msg.candidate);
      }
    };

    const media = await navigator.mediaDevices.getUserMedia({
      video: true,
      audio: true,
    });

    setStream(media);

    if (localVideoRef.current) {
      localVideoRef.current.srcObject = media;
    }

    media.getTracks().forEach((track) => peer.addTrack(track, media));

    const offer = await peer.createOffer();
    await peer.setLocalDescription(offer);

    socket.send(JSON.stringify({ type: "createOffer", sdp: offer, roomId }));
  };

  const stop = () => {
    stream?.getTracks().forEach((t) => t.stop());
    pc?.close();

    setStream(null);
    setPc(null);
    setConnected(false);

    if (localVideoRef.current) localVideoRef.current.srcObject = null;

    socket?.send(JSON.stringify({ type: "stop", roomId }));
  };

  return (
    <div className="h-screen bg-slate-950 text-white flex flex-col items-center justify-center">
      {/* MAIN VIDEO */}
      <div className="relative w-[800px] rounded-2xl overflow-hidden shadow-2xl bg-black">
        <video
          ref={localVideoRef}
          autoPlay
          muted
          playsInline
          className="w-full h-full object-cover"
        />

        {/* status badge */}
        <div className="absolute top-3 left-3 bg-black/60 px-3 py-1 rounded-lg text-sm">
          {connected ? "🟢 Connected" : "Waiting for receiver"}
        </div>
      </div>

      {/* CONTROLS */}
      <div className="flex gap-4 mt-6">
        <button
          onClick={start}
          className="bg-green-500 hover:bg-green-600 px-6 py-3 rounded-xl font-semibold shadow"
        >
          Start Camera
        </button>

        <button
          onClick={stop}
          className="bg-red-500 hover:bg-red-600 px-6 py-3 rounded-xl font-semibold shadow"
        >
          Stop Camera
        </button>
      </div>
    </div>
  );
};

// import { useEffect, useRef, useState } from "react";

// export const Sender = () => {
//   const [socket, setSocket] = useState<WebSocket | null>(null);
//   const [pc, setPc] = useState<RTCPeerConnection | null>(null);
//   const [stream, setStream] = useState<MediaStream | null>(null);

//   const videoRef = useRef<HTMLVideoElement | null>(null);
//   const roomId = "room1";

//   useEffect(() => {
//     const s = new WebSocket("ws://localhost:8080");
//     setSocket(s);

//     s.onopen = () => {
//       s.send(JSON.stringify({ type: "sender", roomId }));
//     };

//     return () => {
//       s.close();
//     };
//   }, []);

//   // ▶️ START CAMERA
//   const start = async () => {
//     if (!socket) return;

//     const peer = new RTCPeerConnection({
//       iceServers: [{ urls: "stun:stun.l.google.com:19302" }],
//     });

//     setPc(peer);

//     peer.onicecandidate = (e) => {
//       if (e.candidate) {
//         socket.send(
//           JSON.stringify({
//             type: "iceCandidate",
//             candidate: e.candidate,
//             roomId,
//           })
//         );
//       }
//     };

//     socket.onmessage = async (event) => {
//       const msg = JSON.parse(event.data);

//       if (msg.type === "createAnswer") {
//         await peer.setRemoteDescription(msg.sdp);
//       }

//       if (msg.type === "iceCandidate") {
//         await peer.addIceCandidate(msg.candidate);
//       }
//     };

//     const media = await navigator.mediaDevices.getUserMedia({
//       video: true,
//       audio: true,
//     });

//     setStream(media);

//     // show local video
//     if (videoRef.current) {
//       videoRef.current.srcObject = media;
//     }

//     media.getTracks().forEach((track) => peer.addTrack(track, media));

//     const offer = await peer.createOffer();
//     await peer.setLocalDescription(offer);

//     socket.send(
//       JSON.stringify({
//         type: "createOffer",
//         sdp: offer,
//         roomId,
//       })
//     );
//   };

//   // 🛑 STOP CAMERA
//   const stop = () => {
//     console.log("Stopping camera");

//     // stop media tracks
//     stream?.getTracks().forEach((track) => track.stop());
//     setStream(null);

//     // close peer connection
//     pc?.close();
//     setPc(null);

//     // remove video
//     if (videoRef.current) {
//       videoRef.current.srcObject = null;
//     }

//     // optional: notify receiver
//     socket?.send(
//       JSON.stringify({
//         type: "stop",
//         roomId,
//       })
//     );
//   };

//   return (
//     <div>
//       <h2>Sender</h2>

//       <video
//         ref={videoRef}
//         autoPlay
//         muted
//         playsInline
//         style={{ width: 400, borderRadius: 12 }}
//       />

//       <div style={{ marginTop: 20 }}>
//         <button onClick={start}>Start Camera</button>
//         <button onClick={stop} style={{ marginLeft: 10 }}>
//           Stop Camera
//         </button>
//       </div>
//     </div>
//   );
// };
