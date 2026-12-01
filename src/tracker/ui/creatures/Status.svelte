<script lang="ts">
    import { ExtraButtonComponent, Notice, setIcon } from "obsidian";
    import type { Condition } from "src/types/creatures";
    import { createEventDispatcher } from "svelte";
    
    const dispatch = createEventDispatcher();

    export let status: Condition;
    if (isNaN(status.amount) || status.amount < 0) {
        status.amount = status.startingAmount;
    }
    const deleteIcon = (node: HTMLElement) => {
        new ExtraButtonComponent(node).setIcon("cross-in-box");
    };
    const minus = (node: HTMLElement) => {
        setIcon(node, "minus");
    };
    const plus = (node: HTMLElement) => {
        setIcon(node, "plus");
    };
</script>

<!-- svelte-ignore a11y-unknown-aria-attribute -->
<div class="tag initiative-tracker-status">
    <!-- svelte-ignore a11y-click-events-have-key-events a11y-no-static-element-interactions -->
    <span
        class="status-name"
        aria-label-classes="initiative-tracker-condition-tooltip"
        aria-label={status.description?.length ? status.description : null}
        on:click={() => {
            // Tooltips need hover, and long names may be cut off in narrow
            // panels: tapping the name shows it in full.
            new Notice(
                status.description?.length
                    ? `${status.name}: ${status.description}`
                    : status.name,
                status.description?.length ? 8000 : 3000
            );
        }}
        >{status.name}</span
    >
    {#if status.duration > 0}
        <span
            class="duration"
            aria-label={`${status.duration} round${status.duration == 1 ? "" : "s"} left`}
            >⏱{status.duration}</span
        >
    {/if}
    {#if status.hasAmount}
        <div class="amount">
            <div
                class="icon status-step"
                use:minus
                on:click={() => {
                    status.amount--;
                    if (status.amount <= 0) dispatch("remove");
                }}
            />
            <span>{status.amount}</span>
            <div class="icon status-step" use:plus on:click={() => status.amount++} />
        </div>
    {/if}
    <div class="status-remove" use:deleteIcon on:click={() => dispatch("remove")} />
</div>

<style>
    .amount,
    .tag {
        display: flex;
        align-items: center;
        gap: 0.125rem;
    }
    .tag {
        color: var(--text-muted);
        font-size: small;
        width: fit-content;
        border-color: var(--border-color);
        border-radius: 0.25rem;
    }
    .tag :global(.clickable-icon) {
        margin: 0;
    }
    .duration {
        font-variant-numeric: tabular-nums;
        color: var(--text-accent);
        white-space: nowrap;
    }
    .icon {
        display: flex;
        align-items: center;
    }
</style>
