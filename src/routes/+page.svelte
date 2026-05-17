<script lang="ts">
  import { onMount } from 'svelte';
  import { ParaphraserState } from "$lib/paraphraser.svelte";
  import { CloudMLEngine, MockMLEngine } from "$lib/ml";
  
  import { Sparkles, Copy, Check, Loader2, AlertCircle } from 'lucide-svelte';
  import * as Card from '$lib/components/ui/card';
  import * as Alert from '$lib/components/ui/alert';
  import { Button } from '$lib/components/ui/button';
  import { Textarea } from '$lib/components/ui/textarea';
  import { Label } from '$lib/components/ui/label';
  // Note: Assuming you have a ThemeToggle component, if not we will comment it out
  // import ThemeToggle from '$lib/components/ThemeToggle.svelte';

  let inputText = $state("");
  let copySuccess = $state(false);
  let paraphraser = $state<ParaphraserState>(new ParaphraserState(new CloudMLEngine()));

  onMount(() => {
    // If we are in test mode, inject the MockMLEngine
    if (window.location.search.includes('mock=true')) {
      paraphraser = new ParaphraserState(new MockMLEngine());
    }
  });

  async function handleParaphrase() {
    await paraphraser.generate(inputText);
  }

  async function copyToClipboard() {
    if (paraphraser.outputText) {
      try {
        await navigator.clipboard.writeText(paraphraser.outputText);
        copySuccess = true;
        setTimeout(() => { copySuccess = false; }, 2000);
      } catch (err) {
        console.error('Failed to copy text: ', err);
      }
    }
  }

  let isBusy = $derived(paraphraser.status === 'loading' || paraphraser.status === 'generating');
</script>

<div class="min-h-screen bg-background text-foreground flex flex-col">
  <!-- Top Navigation -->
  <header class="border-b">
    <div class="container mx-auto px-4 h-16 flex items-center justify-between">
      <div class="flex items-center gap-2">
        <Sparkles class="h-5 w-5 text-primary" />
        <span class="font-bold text-lg tracking-tight">Repress</span>
      </div>
      <!-- <ThemeToggle /> -->
    </div>
  </header>

  <!-- Main Content -->
  <main class="flex-1 container mx-auto px-4 py-8 max-w-6xl flex flex-col gap-8">
    
    <!-- Hero -->
    <div class="text-center space-y-3 mt-4 mb-4">
      <h1 class="scroll-m-20 text-4xl font-extrabold tracking-tight lg:text-5xl">
        Local Paraphraser
      </h1>
      <p class="text-xl text-muted-foreground max-w-2xl mx-auto">
        Powered by Gemma 26B running securely via OpenRouter.
      </p>
    </div>

    <!-- Error Alert -->
    {#if paraphraser.errorMessage}
      <Alert.Root variant="destructive" class="max-w-2xl mx-auto w-full">
        <AlertCircle class="h-4 w-4" />
        <Alert.Title>Error</Alert.Title>
        <Alert.Description>{paraphraser.errorMessage}</Alert.Description>
      </Alert.Root>
    {/if}

    <!-- Interface Grid -->
    <div class="grid grid-cols-1 lg:grid-cols-2 gap-6 lg:gap-8">
      
      <!-- Input Side -->
      <Card.Root class="flex flex-col border-muted-foreground/20 shadow-sm">
        <Card.Header>
          <Card.Title>Original Text</Card.Title>
          <Card.Description>Enter the text you want to rewrite or improve.</Card.Description>
        </Card.Header>
        <Card.Content class="flex-1 flex flex-col gap-4">
          <Label for="input-text" class="sr-only">Original Text</Label>
          <Textarea 
            id="input-text" 
            bind:value={inputText} 
            placeholder="Type or paste your text here..."
            class="flex-1 min-h-[250px] resize-none text-base p-4"
            disabled={isBusy}
          />
        </Card.Content>
        <Card.Footer class="flex flex-col items-stretch gap-2 bg-muted/30 pt-4 rounded-b-xl">
          <Button 
            size="lg" 
            class="w-full text-base font-semibold shadow-sm transition-all"
            onclick={handleParaphrase} 
            disabled={isBusy || !inputText.trim()}
          >
            {#if paraphraser.status === 'loading'}
              <Loader2 class="mr-2 h-5 w-5 animate-spin" />
              Loading Model...
            {:else if paraphraser.status === 'generating'}
              <Loader2 class="mr-2 h-5 w-5 animate-spin" />
              Paraphrasing...
            {:else}
              <Sparkles class="mr-2 h-5 w-5" />
              Paraphrase
            {/if}
          </Button>
          
          <div class="h-5 flex items-center justify-center">
            {#if paraphraser.status === 'loading'}
              <p class="text-xs text-muted-foreground truncate px-2">{paraphraser.progressText}</p>
            {/if}
          </div>
        </Card.Footer>
      </Card.Root>

      <!-- Output Side -->
      <Card.Root class="flex flex-col border-muted-foreground/20 shadow-sm">
        <Card.Header class="flex flex-row items-start justify-between space-y-0">
          <div class="space-y-1.5">
            <Card.Title>Paraphrased Result</Card.Title>
            <Card.Description>Your enhanced text will appear here.</Card.Description>
          </div>
          <Button 
            variant={copySuccess ? "secondary" : "outline"} 
            size="sm" 
            class="h-8 shadow-sm transition-colors duration-300 {copySuccess ? 'bg-green-100 text-green-900 hover:bg-green-200 dark:bg-green-900/30 dark:text-green-400' : ''}"
            onclick={copyToClipboard} 
            disabled={!paraphraser.outputText}
          >
            {#if copySuccess}
              <Check class="mr-1.5 h-3.5 w-3.5" /> Copied!
            {:else}
              <Copy class="mr-1.5 h-3.5 w-3.5" /> Copy
            {/if}
          </Button>
        </Card.Header>
        <Card.Content class="flex-1 flex flex-col gap-4">
          <Label for="output-text" class="sr-only">Paraphrased Result</Label>
          <Textarea 
            id="output-text" 
            value={paraphraser.outputText} 
            placeholder="Awaiting input..."
            class="flex-1 min-h-[250px] resize-none text-base p-4 bg-muted/40 cursor-default focus-visible:ring-1"
            readonly
          />
        </Card.Content>
      </Card.Root>

    </div>
  </main>
</div>
