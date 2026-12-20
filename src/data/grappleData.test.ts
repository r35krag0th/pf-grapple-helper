import { describe, expect, it } from "vitest";
import {
  grappledTree,
  grapplerTree,
  outsideTree,
  type DecisionTree,
} from "./grappleData";

// Structural checks on the decision trees. These catch broken links and
// orphaned nodes when rules text is edited; they do not check the rules
// themselves against the Core Rulebook.
const trees: Record<string, DecisionTree> = {
  grapplerTree,
  grappledTree,
  outsideTree,
};

function reachableFrom(tree: DecisionTree, startId: string): Set<string> {
  const seen = new Set<string>();
  const queue = [startId];
  while (queue.length > 0) {
    const id = queue.pop()!;
    if (seen.has(id) || !tree.nodes[id]) continue;
    seen.add(id);
    for (const choice of tree.nodes[id].choices ?? []) {
      if (choice.nextNodeId) queue.push(choice.nextNodeId);
    }
  }
  return seen;
}

describe.each(Object.entries(trees))("%s", (_name, tree) => {
  it("has a start node", () => {
    expect(tree.nodes[tree.startNodeId]).toBeDefined();
  });

  it("keys every node by its own id", () => {
    for (const [key, node] of Object.entries(tree.nodes)) {
      expect(node.id, key).toBe(key);
    }
  });

  it("only links to nodes that exist", () => {
    for (const node of Object.values(tree.nodes)) {
      for (const choice of node.choices ?? []) {
        if (choice.nextNodeId === null) continue;
        expect(tree.nodes[choice.nextNodeId], `${node.id} -> ${choice.nextNodeId}`).toBeDefined();
      }
    }
  });

  it("gives each choice in a node a unique id", () => {
    for (const node of Object.values(tree.nodes)) {
      const ids = (node.choices ?? []).map((c) => c.id);
      expect(new Set(ids).size, node.id).toBe(ids.length);
    }
  });

  it("offers choices on every question and info node, and none on results", () => {
    for (const node of Object.values(tree.nodes)) {
      if (node.type === "result") {
        expect(node.choices ?? [], node.id).toHaveLength(0);
      } else {
        expect((node.choices ?? []).length, node.id).toBeGreaterThan(0);
      }
    }
  });

  it("reaches every node from the start", () => {
    const seen = reachableFrom(tree, tree.startNodeId);
    const orphans = Object.keys(tree.nodes).filter((id) => !seen.has(id));
    expect(orphans).toEqual([]);
  });

  it("can reach a result from every node", () => {
    for (const id of Object.keys(tree.nodes)) {
      const results = [...reachableFrom(tree, id)].filter(
        (n) => tree.nodes[n].type === "result",
      );
      expect(results.length, id).toBeGreaterThan(0);
    }
  });
});
