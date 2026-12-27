export function netmaskFromCidr(cidr: number): number {
  return cidr === 0 ? 0 : (0xffffffff << (32 - cidr)) >>> 0
}

/** Netmask'taki 1 bitleri ardışık olmalı */
export function isContiguousMask(mask: number): boolean {
  const inverted = ~mask >>> 0
  return (inverted & (inverted + 1)) === 0
}

/** /31 ve /32'de ağ ve yayın adresi ayrılmaz (RFC 3021) */
export function hostRange(network: number, cidr: number) {
  const total = 2 ** (32 - cidr)
  const last = network + total - 1
  return cidr >= 31
    ? { first: network, last, usable: total, broadcast: last }
    : { first: network + 1, last: last - 1, usable: total - 2, broadcast: last }
}
