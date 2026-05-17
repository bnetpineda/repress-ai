import { test, expect } from '@playwright/test';

test.describe('Paraphraser E2E', () => {
    test('User can input text and see paraphrased output', async ({ page }) => {
        // Navigate to the app with the mock engine injected
        await page.goto('/?mock=true');
        
        // Ensure UI is rendered
        await expect(page.getByRole('heading', { name: 'Local Paraphraser' })).toBeVisible();

        const inputTextArea = page.locator('textarea#input-text');
        const outputTextArea = page.locator('textarea#output-text');
        const paraphraseBtn = page.getByRole('button', { name: 'Paraphrase' });

        // Initially button is disabled
        await expect(paraphraseBtn).toBeDisabled();

        // Type something
        await inputTextArea.fill('Hello world, I need this paraphrased.');

        // Button should be enabled
        await expect(paraphraseBtn).toBeEnabled();

        // Click it
        await paraphraseBtn.click();

        // Expect the button to show "Loading Model..." then "Paraphrasing..."
        // Since we are mocking, it happens fast. Let's just check the output gets populated.
        await expect(outputTextArea).toHaveValue(/This is a fake paraphrased version/);

        // Expect the copy button to be enabled
        const copyBtn = page.getByRole('button', { name: 'Copy to Clipboard' });
        await expect(copyBtn).toBeEnabled();
    });
});