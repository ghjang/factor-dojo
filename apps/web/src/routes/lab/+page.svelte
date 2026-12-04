<!-- 실험실 첫 화면: 도구 목록 -->
<script lang="ts">
	import { resolve } from '$app/paths';
	import { LAB_TOOLS } from '#lib/lab/tools.ts';
</script>

<svelte:head>
	<title>실험실 · factor-dojo</title>
</svelte:head>

<p class="intro">
	손으로 직접 만져 보며 확인할 거리가 생길 때마다 여기에 도구가 하나씩 늘어나. 앱 화면과 섞이지 않게 따로 둬.
</p>

<ul class="tools">
	{#each LAB_TOOLS as t (t.path)}
		<li>
			<a href={resolve(t.path)}>
				<span class="icon" aria-hidden="true">{t.icon}</span>
				<span class="body">
					<span class="name"><b>{t.name}</b> <span class="badge">{t.addedIn}</span></span>
					<span class="summary">{t.summary}</span>
				</span>
			</a>
		</li>
	{/each}
</ul>

<style>
	.intro {
		color: var(--muted);
		margin: 0.4rem 0 1rem;
	}
	.tools {
		list-style: none;
		margin: 0;
		padding: 0;
		display: grid;
		gap: 0.6rem;
	}
	.tools a {
		display: flex;
		gap: 0.8rem;
		align-items: flex-start;
		padding: 0.9rem 1rem;
		border: 2px dashed #5b4b8a;
		border-radius: 12px;
		background: white;
		color: inherit;
		text-decoration: none;
	}
	.tools a:hover {
		border-style: solid;
	}
	.icon {
		font-size: 1.6rem;
		line-height: 1;
	}
	.body {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
	}
	.name {
		display: flex;
		align-items: center;
		gap: 0.5rem;
	}
	.badge {
		font-size: 0.75rem;
		padding: 0.05rem 0.45rem;
		border-radius: 4px;
		background: #ece8f6;
		color: #5b4b8a;
	}
	.summary {
		color: var(--muted);
		font-size: 0.95rem;
	}
</style>
