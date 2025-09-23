import { Aptos, AptosConfig, Network } from '@aptos-labs/ts-sdk';

const network = (process.env.NEXT_PUBLIC_APTOS_NETWORK as Network) || Network.TESTNET;
const rpcUrl = process.env.NEXT_PUBLIC_APTOS_RPC_URL;

const config = new AptosConfig({
  network,
  ...(rpcUrl && { fullnode: rpcUrl }),
});

export const aptosClient = new Aptos(config);

export const FACTORY_ADDRESS = process.env.NEXT_PUBLIC_FACTORY_ADDRESS || '';

export const MODULE_ADDRESS = FACTORY_ADDRESS;

// Mock address for development when no factory is deployed
export const MOCK_FACTORY_ADDRESS = '0x1';

// Raffle status constants
export const RAFFLE_STATUS = {
  OPEN: 0,
  CLOSED: 1,
  SETTLED: 2,
} as const;

// Raffle mode constants
export const RAFFLE_MODE = {
  FIXED_FEE: 0,
  SQRT_WEIGHTED: 1,
} as const;

export type RaffleStatus = typeof RAFFLE_STATUS[keyof typeof RAFFLE_STATUS];
export type RaffleMode = typeof RAFFLE_MODE[keyof typeof RAFFLE_MODE];
