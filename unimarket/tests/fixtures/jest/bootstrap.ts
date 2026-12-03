// Technical fixture only: no UniMarket business behavior or provider.
export async function syntheticProbe(value: number): Promise<{ doubled: number }> {
  return { doubled: value * 2 };
}
