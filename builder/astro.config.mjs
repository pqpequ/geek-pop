// @ts-check

import mdx from '@astrojs/mdx';
import sitemap from '@astrojs/sitemap';
import { defineConfig, fontProviders } from "astro/config";
import icon from "astro-icon";

// https://astro.build/config
export default defineConfig({
	site: 'https://elian.neftis.tv',
	integrations: [mdx(), sitemap(), icon()],
	fonts: [{
		provider: fontProviders.fontsource(),
		name: "Raleway Variable",
		cssVariable: "--font-raleway",
	}, {
		provider: fontProviders.fontsource(),
		name: "Lato",
		cssVariable: "--font-lato",
	}]
});
