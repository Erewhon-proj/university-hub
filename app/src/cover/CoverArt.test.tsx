import { render, screen } from "@testing-library/react-native";

import { CoverArt, landCopy } from "./CoverArt";

type Node = { type: string; props: Record<string, unknown>; children: (Node | string)[] | null };

/** Every rendered element of a type, in drawing order. */
function allOfType(node: Node | (Node | string)[] | string | null, type: string): Node[] {
  if (node === null || typeof node === "string") return [];
  if (Array.isArray(node)) return node.flatMap((child) => allOfType(child, type));
  const own = node.type === type ? [node] : [];
  return [...own, ...allOfType(node.children, type)];
}

describe("CoverArt", () => {
  it("gives each drawing of the same cover its own sky gradient", async () => {
    // arrange
    await render(
      <>
        <CoverArt cover="city" />
        <CoverArt cover="city" />
      </>,
    );

    // act
    const drawings = allOfType(screen.toJSON() as Node | Node[], "RNSVGSvgView");
    const gradients = drawings.map(
      (drawing) => allOfType(drawing, "RNSVGLinearGradient")[0].props.name,
    );
    // The sky is the first rectangle of a drawing.
    const skies = drawings.map((drawing) => allOfType(drawing, "RNSVGRect")[0].props.fill);

    // assert
    expect(gradients).toHaveLength(2);
    expect(gradients[0]).not.toBe(gradients[1]);
    expect(gradients[0]).toMatch(/^cover-sky-[\w-]+$/);
    expect(skies).toEqual(gradients.map((name) => expect.objectContaining({ brushRef: name })));
  });
});

describe("landCopy", () => {
  it.each([
    ["leaves the canvas in place", 0, "translate(0 0)"],
    ["mirrors the copy on the right about the right edge", 1, "translate(639 0) scale(-1 1)"],
    ["mirrors the copy on the left about the left edge", -1, "translate(1 0) scale(-1 1)"],
    ["moves the second copy on the right a whole canvas", 2, "translate(638 0)"],
    ["moves the second copy on the left a whole canvas", -2, "translate(-638 0)"],
  ])("%s", (_case, index, expected) => {
    // act
    const transform = landCopy(index);

    // assert
    expect(transform).toBe(expected);
  });
});
