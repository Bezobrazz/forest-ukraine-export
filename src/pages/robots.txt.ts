import type { APIRoute } from 'astro';
import { robotsContent } from '../lib/seo';
export const prerender = true;
export const GET: APIRoute = () => new Response(robotsContent, {
  headers: { 'Content-Type': 'text/plain; charset=utf-8' },
});
