import { useEffect, useRef } from "react";

interface KeySequenceConfig {
    sequence: string[]; // e.g. ["g", "d"]
    action: () => void;
    timeout?: number;
}

export function useKeySequence(sequences: KeySequenceConfig[]) {
    const latestSequences = useRef(sequences);
    const bufferRef = useRef<string[]>([]);
    const timeoutRef = useRef<NodeJS.Timeout | undefined>(undefined);

    useEffect(() => {
        latestSequences.current = sequences;
    });

    useEffect(() => {
        const handleKeyDown = (e: KeyboardEvent) => {
            // Ignore inputs/text areas
            const target = e.target as HTMLElement;
            if (
                (target.tagName === "INPUT" && target.getAttribute('type') !== 'checkbox' && target.getAttribute('type') !== 'radio') ||
                target.tagName === "TEXTAREA" ||
                target.isContentEditable
            ) {
                return;
            }

            const key = e.key.toLowerCase();
            bufferRef.current.push(key);

            // Reset buffer after timeout
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
            timeoutRef.current = setTimeout(() => {
                bufferRef.current = [];
            }, 500); // 500ms timeout for sequence

            // Check sequences
            latestSequences.current.forEach((config) => {
                const requiredSequence = config.sequence.map(k => k.toLowerCase());
                const buffer = bufferRef.current;

                // Check if buffer ends with required sequence
                if (buffer.length >= requiredSequence.length) {
                    const recentKeys = buffer.slice(-requiredSequence.length);
                    if (recentKeys.every((k, i) => k === requiredSequence[i])) {
                        e.preventDefault();
                        config.action();
                        bufferRef.current = [];
                    }
                }
            });
        };

        window.addEventListener("keydown", handleKeyDown);
        return () => {
            window.removeEventListener("keydown", handleKeyDown);
            if (timeoutRef.current) clearTimeout(timeoutRef.current);
        };
    }, []);
}
