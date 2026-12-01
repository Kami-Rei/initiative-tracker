import { syntaxTree } from "@codemirror/language";
import { RangeSetBuilder } from "@codemirror/state";
import {
    Decoration,
    type DecorationSet,
    EditorView,
    ViewPlugin,
    type ViewUpdate,
    WidgetType
} from "@codemirror/view";
import { editorLivePreviewField, parseYaml } from "obsidian";
import type InitiativeTracker from "src/main";
import { EncounterParser } from "./index";
import AddButton from "./ui/AddButton.svelte";

/** Matches inline code like `add: 2: Goblin, Orc`. */
const QUICK_ADD = /`add:\s+([^`\n]+)`/g;

class QuickAddWidget extends WidgetType {
    private component: AddButton | null = null;

    constructor(
        private plugin: InitiativeTracker,
        private definitions: string,
        private source: string
    ) {
        super();
    }

    eq(other: QuickAddWidget) {
        return other.definitions === this.definitions;
    }

    toDOM(): HTMLElement {
        const target = createSpan("initiative-tracker-quick-add-container");
        void this.render(target);
        return target;
    }

    private async render(target: HTMLElement) {
        const statblocks = window["FantasyStatblocks"];
        if (
            this.plugin.canUseStatBlocks &&
            statblocks &&
            !statblocks.isResolved()
        ) {
            target.setText("Loading bestiary…");
            await new Promise<void>((resolve) => {
                const unload = statblocks.onResolved(() => {
                    unload();
                    resolve();
                });
            });
            target.empty();
        }
        let parsed;
        try {
            const creatures = parseYaml("[" + this.definitions.trim() + "]");
            parsed = await new EncounterParser(this.plugin).parse({
                creatures
            });
        } catch (e) {
            parsed = null;
        }
        if (!parsed?.creatures?.size) {
            // Not a creature list: show the code as it was written.
            target.createEl("code", { text: this.source.slice(1, -1) });
            return;
        }
        this.component = new AddButton({
            target,
            props: {
                creatures: parsed.creatures,
                rollHP: parsed.rollHP ?? this.plugin.data.rollHP,
                plugin: this.plugin
            }
        });
    }

    destroy() {
        this.component?.$destroy();
        this.component = null;
    }

    /** Let the button receive clicks/taps instead of moving the cursor. */
    ignoreEvent() {
        return true;
    }
}

/**
 * Renders `add: …` inline code as quick-add buttons in Live Preview.
 * The raw text comes back while the cursor is inside it, so it stays editable.
 */
export function quickAddLivePreview(plugin: InitiativeTracker) {
    return ViewPlugin.fromClass(
        class {
            decorations: DecorationSet;

            constructor(view: EditorView) {
                this.decorations = this.build(view);
            }

            update(update: ViewUpdate) {
                if (
                    update.docChanged ||
                    update.viewportChanged ||
                    update.selectionSet ||
                    update.startState.field(editorLivePreviewField, false) !==
                        update.state.field(editorLivePreviewField, false)
                ) {
                    this.decorations = this.build(update.view);
                }
            }

            build(view: EditorView): DecorationSet {
                const builder = new RangeSetBuilder<Decoration>();
                // Source mode shows plain markdown.
                if (!view.state.field(editorLivePreviewField, false)) {
                    return builder.finish();
                }
                const selection = view.state.selection;
                for (const { from, to } of view.visibleRanges) {
                    const text = view.state.doc.sliceString(from, to);
                    QUICK_ADD.lastIndex = 0;
                    let match: RegExpExecArray | null;
                    while ((match = QUICK_ADD.exec(text))) {
                        const start = from + match.index;
                        const end = start + match[0].length;
                        const touched = selection.ranges.some(
                            (r) => r.from <= end && r.to >= start
                        );
                        if (touched) continue;
                        // Only real inline code, not text inside code blocks.
                        const node = syntaxTree(view.state).resolveInner(
                            start + 1,
                            1
                        );
                        if (!node.name.includes("inline-code")) continue;
                        builder.add(
                            start,
                            end,
                            Decoration.replace({
                                widget: new QuickAddWidget(
                                    plugin,
                                    match[1],
                                    match[0]
                                )
                            })
                        );
                    }
                }
                return builder.finish();
            }
        },
        { decorations: (v) => v.decorations }
    );
}
