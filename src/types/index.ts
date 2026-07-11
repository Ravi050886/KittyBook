export type GroupStatus = 'active' | 'completed' | 'archived';
export type PaymentStatus = 'pending' | 'paid';
export type PaymentMode = 'upi' | 'cash' | 'bank_transfer' | 'other';

export interface Organiser {
  id: string;
  name: string;
  phone: string;
  created_at: string;
  updated_at: string;
}

export interface Group {
  id: string;
  organiser_id: string;
  name: string;
  monthly_amount: number;
  duration: number;
  commission_rate: number;
  status: GroupStatus;
  start_date: string;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface Member {
  id: string;
  organiser_id: string;
  name: string;
  phone: string | null;
  share_token?: string;
  active: boolean;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

// A slot is one row in group_members. The same member can hold multiple slots in one group.
export interface GroupMemberSlot {
  slot_id: string;       // group_members.id — identifies this specific slot
  slot_number: number;
  group_id: string;
  member_id: string;
  name: string;
  phone: string | null;
  share_token?: string;
  active: boolean;
}

export interface UserSession {
  uid: string;
  phone: string;
  name?: string;
}

export interface DashboardMetrics {
  activeGroups: number;
  completedGroups: number;
  totalMembers: number;
}

export interface ActivityLog {
  id: string;
  message: string;
  timestamp: string;
}

export interface IAuthService {
  login(phone: string, pin: string): Promise<UserSession>;
  register(name: string, phone: string, pin: string): Promise<UserSession>;
  logout(): Promise<void>;
  getCurrentSession(): Promise<UserSession | null>;
  onSessionChange(callback: (session: UserSession | null) => void): () => void;
}

export interface GroupCycle {
  id: string;
  group_id: string;
  cycle_number: number;
  auction_date: string;
  winning_member_id: string | null;
  winning_bid_discount: number;
  organiser_commission: number;
  dividend_per_member: number;
  net_contribution: number;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;

  // Optional join
  winner?: Pick<Member, 'id' | 'name' | 'phone' | 'active'>;
}

export interface CyclePayment {
  id: string;
  group_id: string;
  cycle_number: number;
  group_member_id: string;
  amount_paid: number;
  status: PaymentStatus;
  payment_date: string | null;
  payment_mode: PaymentMode | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
  deleted_at: string | null;
}

export interface PassbookData {
  member: {
    id: string;
    name: string;
    phone: string | null;
  };
  groups: Array<{
    id: string;
    name: string;
    monthly_amount: number;
    duration: number;
    commission_rate: number;
    status: string;
    start_date: string;
    members_count: number;
  }>;
  cycles: Array<{
    id: string;
    group_id: string;
    cycle_number: number;
    auction_date: string;
    winning_bid_discount: number;
    organiser_commission: number;
    dividend_per_member: number;
    net_contribution: number;
    winning_member_id: string | null;
    winner_name: string | null;
  }>;
  payments: Array<{
    id: string;
    group_id: string;
    cycle_number: number;
    group_member_id: string;
    slot_number: number;
    amount_paid: number;
    status: string;
    payment_date: string | null;
    payment_mode: string | null;
    notes: string | null;
  }>;
}
