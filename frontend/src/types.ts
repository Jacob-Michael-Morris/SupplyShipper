export interface Shipment {
  id: string;
  description: string;
  reason: string;
  origin: string;
  destination: string;
  pickupDate: string;
  eta: string;
  items: string;
  pickupBy: string;
  attachments: string[];
  status: string;
  createdAt: string;
  updatedAt: string;
}
export interface Item {
  id: string;
  description: string;
  owner: string;
  quantity: number;
  status: string;
  weight: number | '';
  length: number | '';
  width: number | '';
  height: number | '';
  location: string;
  notes: string;
  createdAt: string;
  updatedAt: string;
}
export interface DataSet {
  version: number;
  shipments: Shipment[];
  items: Item[];
  allowReset: boolean;
}
export interface ShipmentInput {
  description: string;
  reason: string;
  origin: string;
  destination: string;
  pickupDate: string;
  eta: string;
  items: string;
  pickupBy: string;
  attachments: string[];
  status?: string;
}
export interface ItemInput {
  description: string;
  owner: string;
  quantity: string;
  status: string;
  weight: string;
  length: string;
  width: string;
  height: string;
  location: string;
  notes: string;
}
export type Errors = Record<string,string>;
export type RecordModal = {kind:'shipment'|'item';mode:'view'|'edit';id:string};
