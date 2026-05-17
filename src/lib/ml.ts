const SYSTEM_PROMPT = "You are a helpful assistant. Paraphrase the following text clearly and naturally. Do not add any extra conversational filler, just return the paraphrased text.";

export interface MLEngineInterface {
    initialize(onProgress: (progress: string) => void): Promise<void>;
    paraphrase(text: string, onChunk: (chunk: string) => void): Promise<void>;
}

/**
 * An adapter for the OpenRouter Cloud API.
 * This directly calls OpenRouter. 
 * NOTE: The API key is hardcoded for prototype purposes. 
 */
export class CloudMLEngine implements MLEngineInterface {
    private apiKey: string;

    // TODO: Replace with your actual API key via environment variables before deploying
    constructor(apiKey: string = "YOUR_OPENROUTER_API_KEY_HERE") {
        this.apiKey = apiKey;
    }

    /**
     * Initializes the engine. 
     */
    async initialize(onProgress: (progress: string) => void): Promise<void> {
        onProgress("Connecting to OpenRouter...");
        await new Promise(r => setTimeout(r, 400));
    }

    /**
     * Streams a paraphrase of the provided text by calling OpenRouter.
     */
    async paraphrase(text: string, onChunk: (chunk: string) => void, retryModel?: string): Promise<void> {
        const messages = [
            { role: "system", content: SYSTEM_PROMPT },
            { role: "user", content: text }
        ];

        const targetModel = retryModel || "google/gemma-4-26b-a4b-it:free";

        try {
            const response = await fetch("https://openrouter.ai/api/v1/chat/completions", {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                    'Authorization': `Bearer ${this.apiKey}`,
                    'HTTP-Referer': 'https://repress.app',
                    'X-Title': 'Repress Desktop App'
                },
                body: JSON.stringify({ 
                    model: targetModel,
                    messages,
                    stream: true,
                    temperature: 0.7
                })
            });

            if (!response.ok) {
                const errText = await response.text();
                
                // If it's a rate limit on the primary free model, automatically fall back to another free model
                if (response.status === 429 && !retryModel) {
                    console.warn(`Model ${targetModel} is rate limited. Falling back to Gemma 2 9B...`);
                    return this.paraphrase(text, onChunk, "google/gemma-2-9b-it:free");
                }

                // Parse the OpenRouter error nicely
                let errMsg = errText;
                try {
                    const parsed = JSON.parse(errText);
                    if (parsed.error?.metadata?.raw) {
                        errMsg = parsed.error.metadata.raw;
                    } else if (parsed.error?.message) {
                        errMsg = parsed.error.message;
                    }
                } catch(e) {}

                throw new Error(errMsg);
            }

            if (!response.body) {
                throw new Error("No response body returned from proxy");
            }

            const reader = response.body.getReader();
            const decoder = new TextDecoder();
            let buffer = "";

            while (true) {
                const { done, value } = await reader.read();
                if (done) break;

                buffer += decoder.decode(value, { stream: true });
                const lines = buffer.split('\n');
                
                // Keep the last incomplete line in the buffer
                buffer = lines.pop() || "";

                for (const line of lines) {
                    if (line.startsWith("data: ") && line.trim() !== "data: [DONE]") {
                        try {
                            const jsonStr = line.substring(6);
                            const parsed = JSON.parse(jsonStr);
                            const content = parsed.choices?.[0]?.delta?.content;
                            if (content) {
                                onChunk(content);
                            }
                        } catch (e) {
                            console.warn("Failed to parse SSE line:", line, e);
                        }
                    }
                }
            }
        } catch (err: any) {
            console.error("Cloud inference failed:", err);
            throw new Error(`Failed to generate text. Ensure the proxy is running. Details: ${err?.message || err}`);
        }
    }
}

/**
 * A fake engine for testing purposes that resolves instantly.
 */
export class MockMLEngine implements MLEngineInterface {
    async initialize(onProgress: (progress: string) => void): Promise<void> {
        onProgress("Loading mock model...");
        await new Promise(r => setTimeout(r, 50));
        onProgress("Mock model loaded.");
    }

    async paraphrase(text: string, onChunk: (chunk: string) => void): Promise<void> {
        const words = ("This is a fake paraphrased version of your text.").split(" ");
        for (const word of words) {
            await new Promise(r => setTimeout(r, 20));
            onChunk(word + " ");
        }
    }
}