import { CloudMLEngine, type MLEngineInterface } from './ml';

export type ParaphraserStatus = 'idle' | 'loading' | 'ready' | 'generating' | 'error';

/**
 * Encapsulates the state and orchestration of the paraphrasing feature.
 * Provides a deep interface for UI components to bind to.
 */
export class ParaphraserState {
    status = $state<ParaphraserStatus>('idle');
    progressText = $state("");
    errorMessage = $state("");
    outputText = $state("");
    
    private engine: MLEngineInterface;

    constructor(engine: MLEngineInterface = new CloudMLEngine()) {
        this.engine = engine;
    }

    /**
     * Initializes the underlying ML engine.
     */
    async initialize() {
        if (this.status === 'ready' || this.status === 'loading' || this.status === 'generating') return;
        
        this.status = 'loading';
        this.errorMessage = "";
        
        try {
            await this.engine.initialize((p) => {
                this.progressText = p;
            });
            this.status = 'ready';
        } catch (err: any) {
            console.error("Initialization Error:", err);
            this.errorMessage = err.message || "Failed to load the AI model.";
            this.status = 'error';
            // Allow retry from error state
        }
    }

    /**
     * Generates a paraphrase for the given input.
     * Auto-initializes the engine if it hasn't been already.
     */
    async generate(input: string) {
        if (!input.trim()) return;
        
        // Auto-initialize if not ready
        if (this.status !== 'ready') {
            await this.initialize();
            if (this.status === 'error') return; // initialization failed
        }
        
        this.status = 'generating';
        this.outputText = "";
        this.errorMessage = "";

        try {
            await this.engine.paraphrase(input, (chunk) => {
                this.outputText += chunk;
            });
            this.status = 'ready';
        } catch (err: any) {
            console.error(err);
            this.errorMessage = "An error occurred during generation.";
            this.status = 'error'; // We transition to error but next generate() attempt will auto-retry
        }
    }
}
