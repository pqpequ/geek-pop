// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig } from "astro/config";
import icon from "astro-icon";

// https://astro.build/config
export default defineConfig({
	site: 'https://elian.neftis.tv',
	integrations: [mdx(), sitemap(), icon()],
	redirects: {
		'/home/all-posts': '/all-posts',
		'/categorias/medios-digitales': '/category/medios-digitales',
		'/about': '/este-soy-yo',
	},
});
