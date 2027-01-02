import { defineConfig } from 'astro/config';
import tailwindcss from '@tailwindcss/postcss';
import vercel from '@astrojs/vercel';
export default defineConfig({site:'https://pinebarkukraine.com',output:'static',adapter:vercel(),trailingSlash:'always',vite:{css:{postcss:{plugins:[tailwindcss()]}}}});
