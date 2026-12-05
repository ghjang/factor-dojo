<script lang="ts">
	import 'katex/dist/katex.min.css';
	// Pretendard: 앱에 포함해서 배포 (CDN 금지). 쓰는 글자 범위의 조각 파일만 내려받는다.
	import 'pretendard/dist/web/variable/pretendardvariable-dynamic-subset.css';
	import '#lib/theme/themes.css';
	import favicon from '#lib/assets/favicon.svg';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();
</script>

<svelte:head>
	<link rel="icon" href={favicon} />
	<meta name="theme-color" content="#faf8f3" />
</svelte:head>

{@render children()}
