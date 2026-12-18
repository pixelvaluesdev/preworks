type AddressSource = {
  plotAddress?: unknown;
  address?: unknown;
  city?: unknown;
  pinCode?: unknown;
};

export const formatFullAddress = (source?: AddressSource | null): string => {
  if (!source) return '';

  const parts = [
    source.plotAddress,
    source.address,
    source.city,
    source.pinCode,
  ]
    .map(value => (typeof value === 'string' ? value.trim() : ''))
    .filter(Boolean);

  return [...new Set(parts)].join(', ');
};
