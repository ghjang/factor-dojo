<!--
  답 입력창: 텍스트로 치면 아래에 수식 모양이 실시간으로 그려진다.
  문법 오류는 제출 전에 바로 보여주고, 오류 위치를 표시한다.
  keys 를 주면 입력창 위에 도우미 버튼 줄을 둔다 (PLAN.md 2-2). 아이폰·아이패드에서 편하게.
-->
<script lang="ts">
	import { parse, astToLatex, type ParseResult } from '@factor-dojo/engine';
	import MathView from './MathView.svelte';
	import { parseErrorMessage } from '#lib/messages.ts';
	import { tick } from 'svelte';

	let {
		label,
		value = $bindable(''),
		placeholder = '',
		id,
		onsubmit,
		oninput,
		keys,
		disabled = false,
		large = false,
	}: {
		label: string;
		value?: string;
		placeholder?: string;
		id: string;
		onsubmit?: () => void;
		oninput?: () => void;
		/** 도우미 버튼 줄에 넣을 글자들 (예: x, ^2, (, ). 마지막에 지우기 버튼이 붙는다 */
		keys?: readonly string[];
		disabled?: boolean;
		/** 수련 화면용 큰 입력창 */
		large?: boolean;
	} = $props();

	let inputEl: HTMLInputElement | undefined = $state();

	/** 버튼에 보이는 글자 (넣는 글자는 그대로) */
	const KEY_LABEL: Record<string, string> = { '-': '−', '^2': '□²', '^3': '□³' };

	/** 커서 자리에 넣는다. 입력창에 초점이 없으면 맨 끝에 */
	async function insert(text: string) {
		const el = inputEl;
		if (!el || disabled) return;
		const focused = document.activeElement === el;
		const start = focused ? (el.selectionStart ?? value.length) : value.length;
		const end = focused ? (el.selectionEnd ?? value.length) : value.length;
		value = value.slice(0, start) + text + value.slice(end);
		oninput?.();
		await tick();
		if (focused) el.setSelectionRange(start + text.length, start + text.length);
	}

	async function backspace() {
		const el = inputEl;
		if (!el || disabled) return;
		const focused = document.activeElement === el;
		let start = focused ? (el.selectionStart ?? value.length) : value.length;
		const end = focused ? (el.selectionEnd ?? value.length) : value.length;
		if (start === end) start = Math.max(0, start - 1);
		value = value.slice(0, start) + value.slice(end);
		oninput?.();
		await tick();
		if (focused) el.setSelectionRange(start, start);
	}

	const result: ParseResult | null = $derived(value.trim() === '' ? null : parse(value));
</script>

<div class="answer-input" class:large>
	<label for={id}>{label}</label>
	{#if keys}
		<div class="keys" role="group" aria-label="입력 도우미">
			{#each keys as k (k)}
				<!-- pointerdown 기본 동작을 막아 입력창 초점(과 화면 키보드)을 그대로 둔다 -->
				<button type="button" tabindex="-1" {disabled} onpointerdown={(e) => e.preventDefault()} onclick={() => insert(k)}
					>{KEY_LABEL[k] ?? k}</button
				>
			{/each}
			<button
				type="button"
				class="del"
				tabindex="-1"
				aria-label="한 글자 지우기"
				{disabled}
				onpointerdown={(e) => e.preventDefault()}
				onclick={backspace}>⌫</button
			>
		</div>
	{/if}
	<input
		bind:this={inputEl}
		{id}
		{disabled}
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
			<span class="hint">입력하면 여기에 수식 모양이 보여</span>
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
		font-family: var(--font-mono);
		/* 16px 이상이어야 아이폰이 초점을 줄 때 화면을 확대하지 않는다 */
		font-size: 1.15rem;
		padding: 0.5rem 0.7rem;
		border: 1px solid var(--line);
		border-radius: 6px;
		background: var(--input-bg);
		color: var(--fg);
		min-width: 0;
	}
	.large input {
		font-size: 1.4rem;
		padding: 0.6rem 0.8rem;
	}
	.keys {
		display: flex;
		flex-wrap: wrap;
		gap: 0.3rem;
		max-width: 32rem;
	}
	.keys button {
		/* 폰에서도 한 줄에 들어가게 남은 폭을 나눠 쓴다 */
		flex: 1 1 0;
		min-width: 2.1rem;
		height: 2.4rem;
		padding: 0 0.3rem;
		border: 1px solid var(--line);
		border-radius: 8px;
		background: var(--card);
		color: var(--fg);
		font-family: var(--font-mono);
		font-size: 1.05rem;
		cursor: pointer;
		touch-action: manipulation;
	}
	.keys button:active {
		background: var(--accent-soft);
	}
	.keys .del {
		color: var(--muted);
	}
	.large .preview {
		min-height: 2.8rem;
		font-size: 1.15rem;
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
