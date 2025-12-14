export const downloadFile = (blob: Blob, filename: string): Promise<void> => {
    return new Promise((resolve, reject) => {
        try {
            const url = URL.createObjectURL(blob);
            const a = document.createElement("a");

            a.href = url;
            a.download = filename;
            a.style.display = "none";
            document.body.appendChild(a);
            a.click();

            requestAnimationFrame(() => {
                document.body.removeChild(a);
                URL.revokeObjectURL(url);
                resolve();
            });
        } catch (error) {
            reject(error);
        }
    });
};

export const printFile = (blob: Blob): Promise<void> => {
    return new Promise((resolve, reject) => {
        const url = URL.createObjectURL(blob);
        const iframe = document.createElement("iframe");
        let cleaned = false;

        const cleanup = () => {
            if (cleaned) return;
            cleaned = true;

            iframe.onload = null;
            iframe.onerror = null;

            if (iframe.parentNode === document.body) {
                document.body.removeChild(iframe);
            }

            URL.revokeObjectURL(url);
            resolve();
        };

        iframe.style.cssText = `
      position: fixed;
      width: 0;
      height: 0;
      border: 0;
      visibility: hidden;
    `;

        iframe.onload = () => {
            try {
                iframe.contentWindow?.print();
                iframe.contentWindow?.addEventListener("afterprint", cleanup);

                // fallback
                setTimeout(cleanup, 5000);
            } catch (error) {
                cleanup();
                reject(error);
            }
        };

        iframe.onerror = () => {
            cleanup();
            reject(new Error("Failed to load PDF for printing"));
        };

        iframe.src = url;
        document.body.appendChild(iframe);
    });
};

export const shareFile = async (blob: Blob, filename: string): Promise<void> => {
    const file = new File([blob], filename, { type: "application/pdf" });

    if (!navigator.share || !navigator.canShare?.({ files: [file] })) {
        const err = new Error("Web Share API not supported");
        err.name = "NotSupportedError";
        throw err;
    }

    try {
        await navigator.share({
            files: [file],
            title: "Lab Reports",
            text: "Please find attached lab reports",
        });
    } catch (error: any) {
        if (error?.name === "AbortError") return;
        throw error;
    }
};
