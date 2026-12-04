import adapter from '@sveltejs/adapter-static';
import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vite';

export default defineConfig({
	plugins: [
		sveltekit({
			compilerOptions: {
				// Force runes mode for the project, except for libraries. Can be removed in svelte 6.
				runes: ({ filename }) =>
					filename.split(/[/\\]/).includes('node_modules') ? undefined : true
			},

			// GitHub Pages 정적 배포. 모든 페이지를 빌드할 때 미리 만든다 (src/routes/+layout.ts 의 prerender).
			adapter: adapter(),

			// https://ghjang.github.io/factor-dojo/ 아래에서 동작하도록. 개발 서버도 같은 경로를 쓴다.
			paths: {
				base: '/factor-dojo'
			}
		})
	]
});
