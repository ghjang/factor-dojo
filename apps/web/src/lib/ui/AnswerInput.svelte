<!--
  답 입력창: 텍스트로 치면 아래에 수식 모양이 실시간으로 그려진다.
  문법 오류는 제출 전에 바로 보여주고, 오류 위치를 표시한다.
-->
<script lang="ts">
	import { parse, astToLatex, type ParseResult } from '@factor-dojo/engine';
	import MathView from './MathView.svelte';
	import { parseErrorMessage } from '#lib/messages.ts';

	let {
		label,
		value = $bindable(''),
		placeholder = '',
		id,
		onsubmit,
		oninput,
	}: {
		label: string;
		value?: string;
		placeholder?: string;
		id: string;
		onsubmit?: () => void;
		oninput?: () => void;
	} = $props();

	const result: ParseResult | null = $derived(value.trim() === '' ? null : parse(value));
</script>

<div class="answer-input">
	<label for={id}>{label}</label>
	<input
		{id}
		type="text"
		bind:value
		{placeholder}
		autocomplete="off"
		autocapitalize="off"
		spellcheck="false"
		inputmode="text"
		oninput={() => oninput?.()}
		onkeydown={(e) => {
			if (e.key === 'Enter') onsubmit?.();
		}}
	/>
	<div class="preview" aria-live="polite">
		{#if result === null}
			<span class="hint">입력하면 여기에 수식 모양이 보여요</span>
		{:else if result.ok}
			<MathView latex={astToLatex(result.ast)} />
		{:else}
			<div class="error">
				<span>⚠️ {parseErrorMessage(result.error, value)}</span>
				<code class="where"
					>{value.slice(0, result.error.pos)}<mark>{value[result.error.pos] ?? ' '}</mark>{value.slice(
						result.error.pos + 1,
					)}</code
				>
			</div>
		{/if}
	</div>
</div>

<style>
	.answer-input {
		display: flex;
		flex-direction: column;
		gap: 0.35rem;
	}
	label {
		font-size: 0.9rem;
		color: var(--muted);
	}
	input {
		font: inherit;
		font-family: ui-monospace, 'Cascadia Code', Consolas, monospace;
		font-size: 1.15rem;
		padding: 0.5rem 0.7rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: white;
	}
	input:focus {
		outline: 2px solid var(--accent);
		outline-offset: 1px;
	}
	.preview {
		min-height: 2.2rem;
		display: flex;
		align-items: center;
	}
	.hint {
		color: var(--muted);
		font-size: 0.85rem;
	}
	.error {
		display: flex;
		flex-direction: column;
		gap: 0.2rem;
		color: var(--wrong);
		font-size: 0.95rem;
	}
	.where {
		color: var(--fg);
		white-space: pre;
	}
	mark {
		background: var(--diff-bg);
		outline: 1px solid var(--wrong);
	}
</style>
