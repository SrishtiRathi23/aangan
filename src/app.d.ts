// See https://svelte.dev/docs/kit/types#app.d.ts
declare global {
  namespace App {
    interface Locals {
      requestId: string;
      lang: 'en' | 'hi';
    }
    interface PageData {
      lang: 'en' | 'hi';
    }
  }
}

export {};
