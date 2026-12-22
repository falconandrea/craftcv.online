"use client";

import { useEffect, useState, useRef } from "react";
import { pdf } from "@react-pdf/renderer";
import { CVDocument } from "@/components/pdf/cv-document";
import { retryFailedFontLoads } from "@/components/pdf/cv-font";
import type { CVState } from "@/state/types";

export function PDFPreviewInner({ cv, isTyping }: { cv: CVState; isTyping: boolean }) {
    const [displayUrl, setDisplayUrl] = useState<string | null>(null);
    // The CV snapshot the current PDF was built from; the preview is stale
    // (generating) whenever it differs from the CV passed in.
    const [builtCv, setBuiltCv] = useState<CVState | null>(null);
    const isGenerating = builtCv !== cv;
    const [hasFailed, setHasFailed] = useState(false);
    const prevUrlRef = useRef<string | null>(null);

    useEffect(() => {
        let cancelled = false;

        const generate = async () => {
            try {
                // pdf().toBlob() is identical to what the download button uses — we know it works
                const blob = await pdf(<CVDocument cv={cv} />).toBlob();
                if (cancelled) return;

                // Revoke old blob URL to free memory
                if (prevUrlRef.current) URL.revokeObjectURL(prevUrlRef.current);

                const url = URL.createObjectURL(blob);
                prevUrlRef.current = url;
                setDisplayUrl(url);
                setHasFailed(false);
            } catch (err) {
                console.error("PDF preview error:", err);
                retryFailedFontLoads();
                if (!cancelled) setHasFailed(true);
            } finally {
                if (!cancelled) setBuiltCv(cv);
            }
        };

        generate();
        return () => { cancelled = true; };
    }, [cv]);

    // Show overlay when: user is actively typing (parent controlled) OR PDF is regenerating
    const showOverlay = isTyping || isGenerating;

    return (
        <div className="w-full h-full relative bg-zinc-100 dark:bg-zinc-900">
            {/* Overlay — fully opaque on initial load, semi-transparent while updating */}
            <div
                className={`absolute inset-0 z-10 flex flex-col items-center justify-center transition-opacity duration-300 ${showOverlay ? "opacity-100 pointer-events-auto" : "opacity-0 pointer-events-none"
                    } ${displayUrl
                        ? "bg-white/80 dark:bg-black/80 backdrop-blur-sm"
                        : "bg-zinc-100 dark:bg-zinc-900"
                    }`}
            >
                <div className="w-8 h-8 border-4 border-zinc-300 border-t-zinc-700 dark:border-zinc-600 dark:border-t-zinc-200 rounded-full animate-spin mb-4" />
                <p className="font-medium text-zinc-700 dark:text-zinc-300">
                    {displayUrl ? "Updating preview..." : "Loading preview..."}
                </p>
            </div>

            {/* Iframe — src only updates when a new blob is FULLY ready, so no flash */}
            {/* A failed render must not leave the previous PDF on screen as if it were current */}
            {hasFailed ? (
                <div role="alert" className="h-full flex items-center justify-center p-6 text-center font-medium text-zinc-700 dark:text-zinc-300">
                    Could not generate the PDF preview. Check your connection, then edit your CV to try again.
                </div>
            ) : displayUrl && (
                <iframe
                    src={displayUrl}
                    className="w-full h-full border-none"
                    title="CV PDF Preview"
                />
            )}
        </div>
    );
}
