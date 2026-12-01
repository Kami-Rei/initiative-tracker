<script lang="ts">
    import { Notice, setIcon } from "obsidian";
    import type InitiativeTracker from "src/main";
    import { tracker } from "src/tracker/stores/tracker";
    import { Creature } from "src/utils/creature";

    /**
     * Inline "quick add" button rendered from `add: 2: Goblin, Orc` in a note.
     * Every press adds fresh copies of the creatures to the current combat,
     * without touching players or the rest of the encounter.
     */
    export let creatures: Map<Creature, number | string>;
    export let plugin: InitiativeTracker;
    export let rollHP: boolean = plugin.data.rollHP;

    const isFixed = (count: number | string) =>
        count == null || count === "" || !isNaN(Number(count));

    const resolveCount = (count: number | string): number => {
        if (isFixed(count)) {
            const n = Number(count ?? 1);
            return n >= 1 ? Math.floor(n) : 1;
        }
        // Dice expression such as "1d4+1": roll on every press.
        const roller = plugin.getRoller(`${count}`);
        if (!roller) return 1;
        roller.rollSync();
        return Math.max(1, Math.floor(Number(roller.result)) || 1);
    };

    const displayName = (creature: Creature) =>
        creature.display && creature.display != creature.name
            ? creature.display
            : creature.name;

    const label = [...creatures]
        .map(([creature, count]) => {
            const name = displayName(creature);
            if (count == null || count === "" || Number(count) === 1)
                return name;
            return `${count} ${name}`;
        })
        .join(", ");

    let busy = false;
    const add = async () => {
        if (busy) return;
        busy = true;
        try {
            if (!plugin.view) {
                await plugin.addTrackerView();
            }
            const toAdd: Creature[] = [];
            for (const [creature, count] of creatures) {
                const n = resolveCount(count);
                for (let i = 0; i < n; i++) {
                    toAdd.push(Creature.new(creature));
                }
            }
            if (!toAdd.length) return;
            tracker.add(plugin, rollHP, ...toAdd);
            new Notice(
                `Added to combat: ${
                    toAdd.length == 1
                        ? displayName(toAdd[0])
                        : `${toAdd.length} creatures`
                }`
            );
        } finally {
            busy = false;
        }
    };

    const plusIcon = (node: HTMLElement) => {
        setIcon(node, "plus");
    };
</script>

<button
    class="initiative-tracker-quick-add"
    aria-label="Add to combat"
    disabled={busy}
    on:click|preventDefault|stopPropagation={add}
>
    <span class="initiative-tracker-quick-add-icon" use:plusIcon />
    <span>{label}</span>
</button>
