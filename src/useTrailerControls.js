import { useRef, useState } from 'react';

export default function useTrailerControls() {
    const frameRef = useRef(null);
    const [isMuted, setIsMuted] = useState(true);
    const [isPaused, setIsPaused] = useState(false);

    // Send a command to the YouTube player without reloading it
    function send(func) {
        frameRef.current?.contentWindow?.postMessage(
            JSON.stringify({ event: 'command', func, args: [] }), '*'
        );
    }

    function toggleMute() {
        send(isMuted ? 'unMute' : 'mute');
        setIsMuted(m => !m);
    }

    function togglePause() {
        send(isPaused ? 'playVideo' : 'pauseVideo');
        setIsPaused(p => !p);
    }

    function reset() {
        setIsMuted(true);
        setIsPaused(false);
    }

    return { frameRef, isMuted, isPaused, toggleMute, togglePause, reset };
}