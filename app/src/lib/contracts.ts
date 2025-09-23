import { aptosClient, MODULE_ADDRESS, MOCK_FACTORY_ADDRESS } from './aptos';
import { RaffleInfo, CreateRaffleParams, EnterRaffleParams } from './types';

export class FairDrawContract {
  private moduleAddress: string;

  constructor(moduleAddress: string = MODULE_ADDRESS || MOCK_FACTORY_ADDRESS) {
    this.moduleAddress = moduleAddress;
  }

  async createRaffle(params: CreateRaffleParams) {
    const payload = {
      type: 'entry_function_payload',
      function: `${this.moduleAddress}::raffle_factory::create_raffle`,
      arguments: [
        params.entry_fee * 100_000_000, // Convert APT to octas
        params.start_ts,
        params.end_ts,
        params.mode,
        params.fee_bps,
        params.beneficiary,
      ],
      type_arguments: [],
    };

    return payload;
  }

  async enterRaffle(params: EnterRaffleParams) {
    const payload = {
      type: 'entry_function_payload',
      function: `${this.moduleAddress}::raffle_factory::enter_raffle`,
      arguments: [
        parseInt(params.raffle_id),
        params.amount * 100_000_000, // Convert APT to octas
      ],
      type_arguments: [],
    };

    return payload;
  }

  async closeRaffle(raffleId: string) {
    const payload = {
      type: 'entry_function_payload',
      function: `${this.moduleAddress}::raffle_factory::close_raffle`,
      arguments: [parseInt(raffleId)],
      type_arguments: [],
    };

    return payload;
  }

  async seedRandomness(raffleId: string, seed: string) {
    const payload = {
      type: 'entry_function_payload',
      function: `${this.moduleAddress}::raffle_factory::seed_randomness`,
      arguments: [parseInt(raffleId), BigInt(seed)],
      type_arguments: [],
    };

    return payload;
  }

  async settleRaffle(raffleId: string) {
    const payload = {
      type: 'entry_function_payload',
      function: `${this.moduleAddress}::raffle_factory::settle_raffle`,
      arguments: [parseInt(raffleId)],
      type_arguments: [],
    };

    return payload;
  }

  async getRaffleInfo(raffleId: string): Promise<RaffleInfo | null> {
    try {
      const resource = await aptosClient.getAccountResource({
        accountAddress: this.moduleAddress,
        resourceType: `${this.moduleAddress}::raffle_factory::Factory`,
      });

      // This is a simplified version - in a real implementation,
      // you'd need to call a view function or parse the resource data
      return null;
    } catch (error) {
      console.error('Error fetching raffle info:', error);
      return null;
    }
  }

  async getAllRaffles(): Promise<string[]> {
    try {
      // Return empty array if no factory address is set
      if (!this.moduleAddress || this.moduleAddress === MOCK_FACTORY_ADDRESS) {
        return [];
      }

      const resource = await aptosClient.getAccountResource({
        accountAddress: this.moduleAddress,
        resourceType: `${this.moduleAddress}::raffle_factory::Factory`,
      });

      // Parse the resource to get all raffle IDs
      // This is simplified - you'd need proper parsing
      return [];
    } catch (error) {
      console.error('Error fetching all raffles:', error);
      return [];
    }
  }

  async getUserStake(raffleId: string, userAddress: string): Promise<string> {
    try {
      const resource = await aptosClient.getAccountResource({
        accountAddress: this.moduleAddress,
        resourceType: `${this.moduleAddress}::raffle_factory::Factory`,
      });

      // Parse user stake from resource
      return '0';
    } catch (error) {
      console.error('Error fetching user stake:', error);
      return '0';
    }
  }
}

export const fairDrawContract = new FairDrawContract();
