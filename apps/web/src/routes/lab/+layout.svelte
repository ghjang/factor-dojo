<!--
  실험실 틀. 앱 화면과 한눈에 구분되도록 줄무늬 띠 + 모눈 배경을 쓴다.
  도구마다 탭 하나, 도구 내용은 점선 테두리 안에 둔다.
-->
<script lang="ts">
	import { page } from '$app/state';
	import { resolve } from '$app/paths';
	import { LAB_TOOLS } from '#lib/lab/tools.ts';
	import type { LayoutProps } from './$types';

	let { children }: LayoutProps = $props();

	const current = $derived(LAB_TOOLS.find((t) => page.url.pathname.startsWith(resolve(t.path))));
</script>

<div class="lab">
	<header class="band">
		<div class="band-inner">
			<a class="title" href={resolve('/lab')}><span aria-hidden="true">🧪</span> 실험실</a>
			<span class="what">개발·확인용 도구 모음 · 기록은 안 남아</span>
			<a class="back" href={resolve('/')}>← 앱으로</a>
		</div>
	</header>

	<nav class="tabs" aria-label="실험실 도구">
		{#each LAB_TOOLS as t (t.path)}
			<a href={resolve(t.path)} aria-current={current?.path === t.path ? 'page' : undefined}>
				<span aria-hidden="true">{t.icon}</span>
				{t.name}
			</a>
		{/each}
	</nav>

	<main>
		{#if current}
			<section class="frame">
				<header class="frame-head">
					<h1><span aria-hidden="true">{current.icon}</span> {current.name}</h1>
					<span class="badge">{current.addedIn}에 추가</span>
					<p>{current.summary}</p>
				</header>
				{@render children()}
			</section>
		{:else}
			{@render children()}
		{/if}
	</main>
</div>

<style>
	.lab {
		--lab: #5b4b8a;
		--lab-soft: #ece8f6;
		min-height: 100vh;
		/* 모눈 배경: 앱 화면(종이)과 구분 */
		background-color: #f6f5fa;
		background-image:
			linear-gradient(#e6e3ef 1px, transparent 1px),
			linear-gradient(90deg, #e6e3ef 1px, transparent 1px);
		background-size: 22px 22px;
	}
	.band {
		background: repeating-linear-gradient(-45deg, var(--lab), var(--lab) 14px, #6a5a9b 14px, #6a5a9b 28px);
		color: white;
	}
	.band-inner {
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.6rem 1rem;
		display: flex;
		align-items: baseline;
		flex-wrap: wrap;
		gap: 0.4rem 0.9rem;
	}
	.band a {
		color: white;
		text-decoration: none;
	}
	.title {
		font-weight: bold;
		font-size: 1.15rem;
	}
	.what {
		opacity: 0.85;
		font-size: 0.9rem;
	}
	.back {
		margin-left: auto;
		font-size: 0.9rem;
		opacity: 0.9;
	}
	.tabs {
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.8rem 1rem 0;
		display: flex;
		flex-wrap: wrap;
		gap: 0.4rem;
	}
	.tabs a {
		padding: 0.35rem 0.9rem;
		border: 1px solid var(--lab);
		border-radius: 999px;
		color: var(--lab);
		background: white;
		text-decoration: none;
		font-size: 0.95rem;
	}
	.tabs a[aria-current='page'] {
		background: var(--lab);
		color: white;
	}
	main {
		max-width: 46rem;
		margin: 0 auto;
		padding: 0.8rem 1rem 4rem;
	}
	.frame {
		border: 2px dashed var(--lab);
		border-radius: 12px;
		padding: 1rem;
		background: rgba(255, 255, 255, 0.6);
		display: flex;
		flex-direction: column;
		gap: 1rem;
	}
	.frame-head {
		display: flex;
		flex-wrap: wrap;
		align-items: center;
		gap: 0.3rem 0.6rem;
		padding-bottom: 0.7rem;
		border-bottom: 1px solid var(--lab-soft);
	}
	.frame-head h1 {
		margin: 0;
		font-size: 1.25rem;
	}
	.frame-head p {
		flex-basis: 100%;
		margin: 0;
		color: var(--muted);
		font-size: 0.95rem;
	}
	.badge {
		font-size: 0.75rem;
		padding: 0.1rem 0.5rem;
		border-radius: 4px;
		background: var(--lab-soft);
		color: var(--lab);
	}
</style>
