import { defineConfig } from 'vite';
import react from '@vitejs/plugin-react';

// GitHub Pages serves this repo at /topik-helper/ — without this base the CSS/JS 404 and the page is blank.
export default defineConfig({
  base: '/topik-helper/',
  plugins: [react()],
});
