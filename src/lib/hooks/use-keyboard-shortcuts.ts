import { useEffect, useRef } from "react";

export interface ShortcutConfig {
    key: string;
    ctrlKey?: boolean;
    metaKey?: boolean;
    shiftKey?: boolean;
    altKey?: boolean;
    action: (e: KeyboardEvent) => void;
}

export function useKeyboardShortcuts(shortcuts: ShortcutConfig[]) {
    const latestShortcuts = useRef(shortcuts);

    // Update ref on every render so the event listener works with fresh state/callbacks
    useEffect(() => {
        latestShortcuts.current = shortcuts;
    });

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // We iterate through all shortcuts to find a match
            latestShortcuts.current.forEach((config) => {
                if (e.key.toLowerCase() !== config.key.toLowerCase()) return;

                // Strict modifier check
                if (!!config.ctrlKey !== e.ctrlKey) return;
                if (!!config.metaKey !== e.metaKey) return;
                if (!!config.shiftKey !== e.shiftKey) return;
                if (!!config.altKey !== e.altKey) return;

                e.preventDefault();
                config.action(e);
            });
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => window.removeEventListener("keydown", handleKeyDown);
    }, []); // Empty dependency array ensures listener is attached only once
}
