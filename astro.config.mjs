import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/postcss';
import vercel from '@astrojs/vercel';
export default defineConfig({output:'static',adapter:vercel(),trailingSlash:'always',vite:{css:{postcss:{plugins:[tailwindcss()]}}}});
