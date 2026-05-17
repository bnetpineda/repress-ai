import { describe, it, expect, vi } from 'vitest';
import { ParaphraserState } from './paraphraser.svelte';
import type { MLEngineInterface } from './ml';

// Simple synchronous mock engine for instant unit testing
class SyncMockMLEngine implements MLEngineInterface {
    public throwOnInitialize = false;
    public throwOnGenerate = false;

    async initialize(onProgress: (progress: string) => void): Promise<void> {
        if (this.throwOnInitialize) {
            throw new Error("Mock initialization error");
        }
        onProgress("Loaded instantly");
    }

    async paraphrase(text: string, onChunk: (chunk: string) => void): Promise<void> {
        if (this.throwOnGenerate) {
            throw new Error("Mock generation error");
        }
        onChunk("Paraphrased: " + text);
    }
}

describe('ParaphraserState', () => {
    it('initializes correctly and transitions to ready', async () => {
        const engine = new SyncMockMLEngine();
        const paraphraser = new ParaphraserState(engine);

        expect(paraphraser.status).toBe('idle');
        
        await paraphraser.initialize();
        
        expect(paraphraser.status).toBe('ready');
        expect(paraphraser.progressText).toBe('Loaded instantly');
        expect(paraphraser.errorMessage).toBe('');
    });

    it('handles initialization errors', async () => {
        const engine = new SyncMockMLEngine();
        engine.throwOnInitialize = true;
        const paraphraser = new ParaphraserState(engine);

        await paraphraser.initialize();
        
        expect(paraphraser.status).toBe('error');
        expect(paraphraser.errorMessage).toBe('Mock initialization error');
    });

    it('generates text and auto-initializes if needed', async () => {
        const engine = new SyncMockMLEngine();
        const paraphraser = new ParaphraserState(engine);

        // It is currently 'idle', calling generate should auto-initialize
        await paraphraser.generate('hello');
        
        expect(paraphraser.status).toBe('ready'); // transitions back to ready after done
        expect(paraphraser.outputText).toBe('Paraphrased: hello');
    });

    it('handles generation errors', async () => {
        const engine = new SyncMockMLEngine();
        engine.throwOnGenerate = true;
        const paraphraser = new ParaphraserState(engine);

        // We manually initialize first so we bypass the auto-initialize logic for this test
        await paraphraser.initialize();
        await paraphraser.generate('hello');
        
        expect(paraphraser.status).toBe('error');
        expect(paraphraser.errorMessage).toBe('An error occurred during generation.');
    });
});
