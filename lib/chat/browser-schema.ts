import { z } from "zod";

// Run before constructing the shared schemas: Zod's optional JIT otherwise
// probes Function(), producing a CSP violation even when it catches the error.
// Interpret the same schemas in browsers; never relax script-src for validation.
if (typeof window !== "undefined") z.config({ jitless: true });

export { z };
