const SCREEN = { w: 393, h: 852 } as const;
const BEZEL = 12;

/** The device's outer size: the screen plus its bezel each side. */
export const DEVICE = { w: SCREEN.w + BEZEL * 2, h: SCREEN.h + BEZEL * 2 } as const;
