/** 180000 -> "Rp 180.000" */
export function rupiah(value: number): string {
  return "Rp " + new Intl.NumberFormat("id-ID").format(value);
}
