import { describe, expect, it } from "vitest";

import { groupItemsByType } from "@/lib/item-groups";

function item(id: string, typeName: string) {
  return { id, typeName };
}

describe("groupItemsByType", () => {
  it("returns no groups for no items", () => {
    expect(groupItemsByType([])).toEqual([]);
  });

  it("orders groups like the sidebar's system types, whatever order the items come in", () => {
    const groups = groupItemsByType([
      item("1", "link"),
      item("2", "image"),
      item("3", "snippet"),
      item("4", "file"),
      item("5", "note"),
      item("6", "command"),
      item("7", "prompt"),
    ]);

    expect(groups.map((group) => group.typeName)).toEqual([
      "snippet",
      "prompt",
      "command",
      "note",
      "file",
      "image",
      "link",
    ]);
  });

  it("keeps each group's items in their original order", () => {
    const groups = groupItemsByType([
      item("pinned-snippet", "snippet"),
      item("new-link", "link"),
      item("old-snippet", "snippet"),
    ]);

    expect(groups).toEqual([
      { typeName: "snippet", items: [item("pinned-snippet", "snippet"), item("old-snippet", "snippet")] },
      { typeName: "link", items: [item("new-link", "link")] },
    ]);
  });

  it("puts custom types after the system types, sorted by name", () => {
    const groups = groupItemsByType([item("1", "recipe"), item("2", "link"), item("3", "bookmark")]);

    expect(groups.map((group) => group.typeName)).toEqual(["link", "bookmark", "recipe"]);
  });

  it("only creates groups for types that have items", () => {
    expect(groupItemsByType([item("1", "note")]).map((group) => group.typeName)).toEqual(["note"]);
  });
});
