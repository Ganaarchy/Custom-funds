export interface Trade {
  date: string;
  open: number;
  close: number;
  low: number;
  high: number;
  volume: number;
  valueMnt: number;
  deals: number;
}

export interface NavPoint {
  date: string;
  nav: number;
}

export interface BlockTrade {
  date: string;
  low: number;
  high: number;
  volume: number;
  valueMnt: number;
  deals: number;
}
