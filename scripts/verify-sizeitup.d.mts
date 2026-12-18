export interface VerifyRow { pos: number; uid: string; ok: boolean; problems: string[]; value?: number; nums?: number[] }
export function verify(data: unknown): VerifyRow[];
export function numbersIn(text: string): number[];
