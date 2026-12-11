export interface Notice {
  readonly id: string;
  readonly buyer: string;
  readonly supplier: string;
  readonly supplierId: string;
  readonly title: string;
  readonly published: string;
  readonly valueGBP: number | null;
  readonly source: string;
}
