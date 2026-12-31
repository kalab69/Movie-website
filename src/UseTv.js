import { useEffect } from 'react';
import { useNavigate } from 'react-router-dom';

// Is this a TV? User-agent check, plus ?tv=1 so you can test on your laptop.
export const isTv =
    /Tizen|Web0S|WebOS|SMART-TV|SmartTV|HbbTV|VIDAA|NetCast|AFT|Android.*TV/i.test(navigator.userAgent) ||
    new URLSearchParams(window.location.search).get('tv') === '1';

const FOCUSABLE = 'a[href], button:not([disabled]), input, select, textarea, [tabindex]:not([tabindex="-1"])';

const DIRECTIONS = {
    ArrowLeft: [-1, 0],
    ArrowRight: [1, 0],
    ArrowUp: [0, -1],
    ArrowDown: [0, 1],
};

// Adds a "tv" class to <body> and moves focus with the arrow keys.
export function useTvNavigation() {
    useEffect(() => {
        if (!isTv) return;
        document.body.classList.add('tv');

        function onKeyDown(e) {
            const dir = DIRECTIONS[e.key];
            if (!dir) return;

            const current = document.activeElement;

            // Let Left/Right move the text cursor inside the search box
            if (current && current.tagName === 'INPUT' && dir[0] !== 0) return;

            const all = Array.from(document.querySelectorAll(FOCUSABLE))
                .filter(el => el.getClientRects().length > 0);

            // Nothing focused yet: start at the first item
            if (!current || !all.includes(current)) {
                if (all[0]) {
                    all[0].focus();
                    e.preventDefault();
                }
                return;
            }

            const from = current.getBoundingClientRect();
            const fx = from.left + from.width / 2;
            const fy = from.top + from.height / 2;

            let best = null;
            let bestScore = Infinity;

            for (const el of all) {
                if (el === current) continue;
                const r = el.getBoundingClientRect();
                const dx = r.left + r.width / 2 - fx;
                const dy = r.top + r.height / 2 - fy;
                const along = dx * dir[0] + dy * dir[1];             // distance in the pressed direction
                if (along <= 0) continue;                           // behind or level
                const across = Math.abs(dx * dir[1]) + Math.abs(dy * dir[0]);  // sideways offset
                const score = along + across * 2;                   // prefer items in a straight line
                if (score < bestScore) {
                    best = el;
                    bestScore = score;
                }
            }

            if (best) {
                e.preventDefault();
                best.focus();
                best.scrollIntoView({ block: 'center', inline: 'center', behavior: 'smooth' });
            }
        }

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, []);
}

// Back button on TV remotes. Key codes differ by brand.
export function useTvBackKey() {
    const navigate = useNavigate();

    useEffect(() => {
        if (!isTv) return;

        function onKeyDown(e) {
            if (e.target.tagName === 'INPUT') return;   // don't hijack typing
            const isBack = e.keyCode === 10009 ||       // Samsung Tizen
                           e.keyCode === 461 ||         // LG webOS
                           e.key === 'GoBack';
            if (isBack) {
                e.preventDefault();
                navigate(-1);
            }
        }

        window.addEventListener('keydown', onKeyDown);
        return () => window.removeEventListener('keydown', onKeyDown);
    }, [navigate]);
}