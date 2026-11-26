// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from "astro/config";
import icon from "astro-icon";
import node from '@astrojs/node';

// https://astro.build/config
export default defineConfig({
	site: 'https://elian.neftis.tv',
	output: 'server',
	adapter: node({
		mode: 'standalone',
	}),
	integrations: [mdx(), sitemap(), icon()],
	redirects: {
		'/home/all-posts': '/all-posts',
		'/categorias/medios-digitales': '/category/medios-digitales',
		'/about': '/este-soy-yo',
	},
});
