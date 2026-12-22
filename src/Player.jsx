import { useEffect, useRef, useState } from 'react';
import { createPortal } from 'react-dom';

const MOBILE = '(max-width: 768px)';

export function useIsMobile() {
    const [isMobile, setIsMobile] = useState(() => window.matchMedia(MOBILE).matches);

    useEffect(() => {
        const query = window.matchMedia(MOBILE);
        const update = () => setIsMobile(query.matches);
        query.addEventListener('change', update);
        return () => query.removeEventListener('change', update);
    }, []);

    return isMobile;
}

function Player({ src, onClose }) {
    const boxRef = useRef(null);

    useEffect(() => {
        const oldOverflow = document.body.style.overflow;
        document.body.style.overflow = 'hidden';

        // Go fullscreen, then turn sideways on phones that allow it
        boxRef.current?.requestFullscreen?.()
            .then(() => window.screen.orientation?.lock?.('landscape'))
            .catch(() => {}); // Not supported: the player still fills the window

        return () => {
            document.body.style.overflow = oldOverflow;
            if (document.fullscreenElement) {
                document.exitFullscreen().catch(() => {});
            }
        };
    }, []);

    // Rendered directly in <body> so no parent layout can push it around
    return createPortal(
        <div ref={boxRef} className="fullscreenPlayerOverlay"
            style={{ position: 'fixed', inset: 0, width: '100%', height: '100dvh' }}>
            <iframe
                src={src}
                title="Video player"
                allow="autoplay; fullscreen; encrypted-media; picture-in-picture"
                allowFullScreen
                referrerPolicy="no-referrer"
                sandbox="allow-scripts allow-same-origin"
                style={{ position: 'absolute', inset: 0, width: '100%', height: '100%', border: 0 }}
            />
            <button className="backBtn" onClick={onClose}>⬅ Back</button>
        </div>,
        document.body
    );
}

export default Player;