export type EffortPopoverFrame = {
  readonly x: number;
  readonly y: number;
  readonly width: number;
  readonly height: number;
};

export function placeComposerEffortPopover(
  anchor: EffortPopoverFrame,
  viewport: EffortPopoverFrame,
  desiredHeight: number,
) {
  const gap = 8;
  const width = Math.min(224, viewport.width);
  const right = anchor.x + anchor.width + gap;
  const left = anchor.x - gap - width;
  const edge = viewport.x + viewport.width;
  const preferredX = right + width <= edge || left < viewport.x ? right : left;
  const height = Math.min(desiredHeight, viewport.height);
  return {
    left: Math.max(viewport.x, Math.min(preferredX, edge - width)),
    top: Math.max(viewport.y, Math.min(anchor.y, viewport.y + viewport.height - height)),
    width,
    maxHeight: height,
  };
}
