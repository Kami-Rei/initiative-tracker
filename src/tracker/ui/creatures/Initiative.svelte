<script lang="ts">
    import { Notice } from "obsidian";

    import { createEventDispatcher } from "svelte";

    const dispatch = createEventDispatcher();

    export let initiative: number;

    export let modifier: number;

    let lastValid = "";
</script>

<div class="tree-item-flair-outer">
    {#key initiative}
        <input
            class="editable initiative tree-item-flair"
            inputmode="decimal"
            aria-label={`${initiative - modifier} + ${modifier}`}
            on:click={function (evt) {
                this.select();
            }}
            on:blur={function (evt) {
                const value = this.value;
                if (isNaN(Number(value))) {
                    new Notice("Enter a valid initiative.");
                    this.value = `${initiative}`;
                    return;
                }
                if (initiative == Number(value)) {
                    return;
                }
                dispatch("initiative", Number(value));
            }}
            on:keydown={function (evt) {
                if (evt.key === "Enter" || evt.key === "Tab") {
                    evt.preventDefault();
                    this.blur();
                    return;
                }
            }}
            on:focus={function () {
                lastValid = this.value;
            }}
            on:input={function () {
                // Validate the value, not key presses: Android keyboards
                // report key === "Unidentified", which used to block typing.
                if (/^-?\d*\.?\d*$/.test(this.value)) {
                    lastValid = this.value;
                } else {
                    this.value = lastValid;
                }
            }}
            value={initiative}
        />
    {/key}
</div>

<style>
    .tree-item-flair-outer::after {
        content: "";
    }
    .initiative {
        display: block;
        padding: 0;
        width: 20px;
        text-align: center;
        white-space: nowrap;
        user-select: all;
        border: 0;
        color: inherit;
    }
</style>
