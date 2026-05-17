import { prebuiltAppConfig } from '@mlc-ai/web-llm';
const model = prebuiltAppConfig.model_list.find(m => m.model_id === 'gemma3-1b-it-q4f16_1-MLC');
console.log(JSON.stringify(model, null, 2));