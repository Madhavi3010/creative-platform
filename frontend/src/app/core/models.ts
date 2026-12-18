export type Role = 'Sales' | 'Admin' | 'Evaluator' | 'Perfumer' | 'Shipper' | 'Sampler';
export interface User { id: string; displayName: string; username: string; roles: Role[]; }
export interface Project { id: number; name: string; customerName: string; projectType: string; status: 'New' | 'Open' | 'Closed'; application?: string; deadline?: string; description?: string; }
export interface NewProject { name: string; customerId: number; projectTypeId: number; applicationId: number; dosage: number; volume: number; projectManagerId?: number; description: string; }
