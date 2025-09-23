import { RaffleStatus, RaffleMode } from './aptos';

// Re-export for convenience
export { RAFFLE_STATUS, RAFFLE_MODE } from './aptos';

export interface RaffleConfig {
  entry_fee: string;
  start_ts: string;
  end_ts: string;
  mode: RaffleMode;
  fee_bps: string;
  beneficiary: string;
}

export interface RaffleInfo {
  id: string;
  status: RaffleStatus;
  pot: string;
  entrants_count: string;
  entry_fee: string;
  total_weight: string;
  random_seed?: string;
  winner?: string;
  config: RaffleConfig;
}

export interface CreateRaffleParams {
  name: string;
  mode: RaffleMode;
  entry_fee: number;
  start_ts: number;
  end_ts: number;
  fee_bps: number;
  beneficiary: string;
}

export interface EnterRaffleParams {
  raffle_id: string;
  amount: number;
}

export interface UserStake {
  address: string;
  stake: string;
  weight: string;
}

export interface VerifyData {
  seed: string;
  total_weight: string;
  target: string;
  winner: string;
  computation_steps: string[];
}
