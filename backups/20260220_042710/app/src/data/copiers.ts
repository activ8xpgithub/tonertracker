export interface TonerLevel {
  color: string;
  level: number;
  name: string;
}

export interface Copier {
  id: number;
  name: string;
  manufacturer: string | null;
  model: string;
  isColor: boolean;
  ipAddress: string | null;
  serialNumber: string | null;
  assetNumber: string | null;
  isActive: boolean;
  notes: string | null;
  building: string | null;
  room: string | null;
  adminUser: string | null;
  adminPass: string | null;
  openWorkOrders: number;
  toners: TonerLevel[];
}
