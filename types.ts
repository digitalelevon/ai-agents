export interface Product {
  id: string;
  name: string;
  price: number;
  image: string;
  description: string;
}

export type ConnectionState = 'disconnected' | 'connecting' | 'connected' | 'error';

export interface AudioVisualizerProps {
  isActive: boolean;
  barColor?: string;
}
