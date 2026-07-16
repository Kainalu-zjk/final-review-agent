export function createLazyValue<T>(factory: () => T): () => T {
  let value: T | undefined;

  return () => {
    value ??= factory();
    return value;
  };
}
