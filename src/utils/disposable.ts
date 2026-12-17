export interface Disposable {
	dispose(): void;
}

export function createDisposable(dispose: () => void): Disposable {
	return { dispose };
}
