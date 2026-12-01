<script lang="ts">
    import { setIcon } from "obsidian";

    import type InitiativeTracker from "src/main";
    import { tracker } from "src/tracker/stores/tracker";
    import { START_ENCOUNTER } from "src/utils";
    import { Creature } from "src/utils/creature";
    import type { StackRoller } from "@javalent/dice-roller";
    import { setContext } from "svelte";

    export let creatures: Map<Creature, number | string>;

    export let plugin: InitiativeTracker;

    export let rollHP: boolean = plugin.data.rollHP;

    const creatureMap: Map<Creature, number> = new Map();
    const rollerMap: Map<Creature, StackRoller> = new Map();

    for (let [creature, count] of creatures) {
        let number: number = Number(count);
        if (plugin.canUseDiceRoller) {
            let roller = plugin.getRoller(`${count}`);
            if (!roller) {
                creatureMap.set(creature, number);
            } else {
                roller.on("new-result", () => {
                    creatureMap.set(creature, roller.result);
                });
                rollerMap.set(creature, roller);
                roller.rollSync();
            }
        } else {
            creatureMap.set(creature, number);
        }
    }

    const lucide = (node: HTMLElement, icon: string) => {
        setIcon(node, icon);
    };
    const open = async () => {
        if (!plugin.view) {
            await plugin.addTrackerView();
        }

        const view = plugin.view;
        const creatures: Creature[] = [...creatureMap]
            .map(([creature, number]) => {
                if (isNaN(Number(number)) || number < 1) return [creature];
                return [...Array(number).keys()].map((v) =>
                    Creature.new(creature)
                );
            })
            .flat();

        tracker.new(plugin, {
            creatures: creatures.map((c) => c.toJSON()),
            name: null,
            state: false,
            round: 1,
            logFile: null,
            newLog: true,
            roll: true
        });
        plugin.app.workspace.revealLeaf(view.leaf);
    };


    const add = async (evt: MouseEvent) => {
        if (!plugin.view) {
            await plugin.addTrackerView();
        }
        const creatures: Creature[] = [...creatureMap]
            .map(([creature, number]) => {
                // Always add a fresh copy: re-adding the same object made
                // repeated presses share one creature.
                if (isNaN(Number(number)) || number < 1)
                    return [Creature.new(creature)];
                return [...Array(number).keys()].map((v) =>
                    Creature.new(creature)
                );
            })
            .flat();
        tracker.add(plugin, rollHP, ...creatures);
    };

    const rollerEl = (node: HTMLElement, creature: Creature) => {
        if (
            plugin.canUseDiceRoller &&
            rollerMap.has(creature) &&
            !rollerMap.get(creature)!.isStatic
        ) {
            node.appendChild(
                rollerMap.get(creature)?.containerEl ??
                    createSpan({ text: `${creatureMap.get(creature)}` })
            );
        } else {
            node.setText(`${creatureMap.get(creature)}`);
        }
    };

    const joiner = (index: number, length: number) => {
        if (length == 1 || index == 0) return "";
        const delim = length > 2 ? "," : "";
        if (index == length - 1) return `${delim} and `;
        return `${delim} `;
    };
    const label = (creature: Creature) => {
        if (!creature) return;
        let label = [];
        if (creature.hp) {
            label.push(`HP: ${creature.hp}`);
        }
        if (creature.ac) {
            label.push(`AC: ${creature.ac}`);
        }
        if (creature.modifier) {
            label.push(`MOD: ${creature.modifier}`);
        }
        return `${label.join(", ")}`;
    };
</script>

<span class="encounter-line encounter-row">
    <span>
        {#if creatures.size}
            {#each [...creatures] as [creature, count], index}
                <span aria-label={label(creature)}
                    >{joiner(index, creatures.size)}<strong
                        use:rollerEl={creature}
                    />
                    <span
                        class="creature-name"
                        on:click={(evt) => plugin.openCombatant(creature, evt.ctrlKey || evt.metaKey)}
                        >{#if creature.display && creature.display != creature.name}{creature.display}{count ==
                            1
                                ? ""
                                : "s"} ({creature.name}){:else}{creature.name}{count ==
                            1
                                ? ""
                                : "s"}{/if}</span
                    ></span
                >
            {/each}
        {:else}
            -
        {/if}
    </span>
    <span class="icons initiative-tracker-encounter-buttons">
        <button
            class="initiative-tracker-encounter-button"
            aria-label="Replace the tracker with this encounter"
            on:click|stopPropagation={open}
            ><span use:lucide={START_ENCOUNTER} />Start</button
        >
        <button
            class="initiative-tracker-encounter-button"
            aria-label="Add these creatures to the current combat"
            on:click|stopPropagation={add}
            ><span use:lucide={"plus"} />Add</button
        >
    </span>
</span>

<style>
    .creature-name {
        cursor: pointer;
    }
    .encounter-line {
        display: inline-flex;
        flex-wrap: wrap;
        align-items: center;
        gap: 0.25rem 1rem;
    }
    .icons {
        display: flex;
    }
    .icons > span :global(.clickable-icon) {
        margin-right: 0;
    }
</style>
