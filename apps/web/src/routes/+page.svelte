<!--
  앱 첫 화면 (임시). 2단계에서 수련 화면이 들어온다.
-->
<script lang="ts">
	import { resolve } from '$app/paths';
</script>

<svelte:head>
	<title>factor-dojo</title>
</svelte:head>

<main>
	<h1>factor-dojo</h1>
	<p>매일 조금씩, 인수분해 수련.</p>
	<p class="muted">수련 화면은 2단계에서 생겨. 지금은 실험실에서 채점을 써 볼 수 있어.</p>
	<p><a href={resolve('/lab')}>🧪 실험실로</a></p>
</main>

<style>
	main {
		max-width: 46rem;
		margin: 0 auto;
		padding: 3rem 1rem;
	}
	h1 {
		margin: 0 0 0.3rem;
	}
	.muted {
		color: var(--muted);
	}
	a {
		color: var(--accent);
	}
</style>
