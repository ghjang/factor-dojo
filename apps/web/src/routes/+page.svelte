<!--
  앱 첫 화면 (임시). 홈(주간 목표·잔디 등)은 6단계.
  실험실은 메뉴에 넣지 않는다. 주소(/lab)로 들어간다 (PLAN.md 5-4).
-->
<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<svelte:head>
	<title>factor-dojo</title>
</svelte:head>

<main>
	<h1>factor-dojo</h1>
	<p class="lead">매일 조금씩, 인수분해 수련.</p>
	<p class="muted">문제를 보고 종이에 풀고, 답만 쳐.</p>
	<a class="start" href={resolve('/practice')}>수련 시작 ▶</a>
</main>

<style>
	main {
		max-width: 40rem;
		margin: 0 auto;
		padding: 4rem 1.2rem;
		display: flex;
		flex-direction: column;
		align-items: flex-start;
		gap: 0.3rem;
	}
	h1 {
		margin: 0;
		font-size: 2rem;
		letter-spacing: -0.01em;
	}
	.lead {
		margin: 0;
		font-size: 1.15rem;
	}
	.muted {
		margin: 0 0 1.4rem;
		color: var(--muted);
	}
	.start {
		display: inline-block;
		padding: 0.7rem 1.6rem;
		border-radius: 10px;
		background: var(--accent);
		color: var(--accent-fg);
		text-decoration: none;
		font-weight: 600;
		font-size: 1.1rem;
	}
</style>
