module fairdraw::raffle_core {
    use std::signer;
    use std::vector;
    use std::table::{Self, Table};
    use std::option::{Self, Option};
    use std::event::{Self, EventHandle};
    use std::string::{Self, String};
    use aptos_framework::coin::{Self, Coin};
    use aptos_framework::aptos_coin::AptosCoin;
    use aptos_framework::timestamp;
    use aptos_framework::account;

    use fairdraw::errors;
    use fairdraw::math;

    // Raffle modes
    const FIXED_FEE: u8 = 0;
    const SQRT_WEIGHTED: u8 = 1;

    // Raffle status
    const OPEN: u8 = 0;
    const CLOSED: u8 = 1;
    const SETTLED: u8 = 2;

    struct RaffleConfig has copy, drop {
        entry_fee: u64,           // Entry fee in APT (octas)
        start_ts: u64,            // Start timestamp
        end_ts: u64,              // End timestamp
        mode: u8,                 // 0 = Fixed, 1 = SqrtWeighted
        fee_bps: u64,             // Fee in basis points (default 80 = 0.8%)
        beneficiary: address,     // Address to receive fees
    }

    struct Raffle has key {
        id: u64,
        config: RaffleConfig,
        status: u8,               // 0 = Open, 1 = Closed, 2 = Settled
        entrants: vector<address>,
        stakes: Table<address, u64>,  // Total stake per address
        total_weight: u128,       // Sum of all weights
        random_seed: Option<u128>,
        winner: Option<address>,
        pot: Coin<AptosCoin>,
        create_events: EventHandle<CreateEvent>,
        enter_events: EventHandle<EnterEvent>,
        close_events: EventHandle<CloseEvent>,
        seed_events: EventHandle<SeedEvent>,
        settle_events: EventHandle<SettleEvent>,
    }

    struct CreateEvent has copy, drop {
        raffle_id: u64,
        config_hash: u64,
    }

    struct EnterEvent has copy, drop {
        raffle_id: u64,
        user: address,
        amount: u64,
        weight: u64,
    }

    struct CloseEvent has copy, drop {
        raffle_id: u64,
    }

    struct SeedEvent has copy, drop {
        raffle_id: u64,
        seed: u128,
    }

    struct SettleEvent has copy, drop {
        raffle_id: u64,
        winner: address,
        prize: u64,
        fee: u64,
    }

    public fun create_raffle(
        account: &signer,
        id: u64,
        config: RaffleConfig,
    ): Raffle {
        let account_addr = signer::address_of(account);
        
        // Validate config
        assert!(config.entry_fee > 0, errors::invalid_config());
        assert!(config.start_ts < config.end_ts, errors::invalid_config());
        assert!(config.mode <= 1, errors::invalid_mode());
        assert!(config.fee_bps <= 10000, errors::invalid_config()); // Max 100%
        
        let pot = coin::withdraw<AptosCoin>(account, 0); // Start with empty pot
        
        Raffle {
            id,
            config,
            status: OPEN,
            entrants: vector::empty(),
            stakes: table::new(),
            total_weight: 0,
            random_seed: option::none(),
            winner: option::none(),
            pot,
            create_events: account::new_event_handle<CreateEvent>(account),
            enter_events: account::new_event_handle<EnterEvent>(account),
            close_events: account::new_event_handle<CloseEvent>(account),
            seed_events: account::new_event_handle<SeedEvent>(account),
            settle_events: account::new_event_handle<SettleEvent>(account),
        }
    }

    public fun enter_raffle(
        raffle: &mut Raffle,
        user: address,
        amount: u64,
    ) {
        assert!(raffle.status == OPEN, errors::not_open());
        assert!(timestamp::now_seconds() >= raffle.config.start_ts, errors::too_early());
        assert!(timestamp::now_seconds() <= raffle.config.end_ts, errors::too_late());
        assert!(amount >= raffle.config.entry_fee, errors::insufficient_fee());

        // Calculate weight based on mode
        let weight = if (raffle.config.mode == FIXED_FEE) {
            1
        } else {
            // SqrtWeighted mode: weight = sqrt(stake)
            let current_stake = if (table::contains(&raffle.stakes, user)) {
                *table::borrow(&raffle.stakes, user)
            } else {
                0
            };
            let new_stake = current_stake + amount;
            math::isqrt(new_stake)
        };

        // Update stakes
        if (table::contains(&raffle.stakes, user)) {
            let current_stake = table::borrow_mut(&mut raffle.stakes, user);
            *current_stake = *current_stake + amount;
        } else {
            table::add(&mut raffle.stakes, user, amount);
            vector::push_back(&mut raffle.entrants, user);
        };

        // Update total weight
        let weight_delta = if (raffle.config.mode == FIXED_FEE) {
            weight
        } else {
            // For sqrt weighted, we need to recalculate the total weight
            // This is a simplified approach - in production you might want to track weight deltas
            weight
        };
        
        raffle.total_weight = raffle.total_weight + (weight_delta as u128);

        // Emit event
        event::emit_event(&mut raffle.enter_events, EnterEvent {
            raffle_id: raffle.id,
            user,
            amount,
            weight: weight_delta,
        });
    }

    public fun close_raffle(raffle: &mut Raffle) {
        assert!(raffle.status == OPEN, errors::not_open());
        assert!(timestamp::now_seconds() > raffle.config.end_ts, errors::too_early());
        
        raffle.status = CLOSED;
        
        event::emit_event(&mut raffle.close_events, CloseEvent {
            raffle_id: raffle.id,
        });
    }

    public fun seed_randomness(raffle: &mut Raffle, seed: u128) {
        assert!(raffle.status == CLOSED, errors::not_open());
        assert!(option::is_none(&raffle.random_seed), errors::already_seeded());
        
        option::fill(&mut raffle.random_seed, seed);
        
        event::emit_event(&mut raffle.seed_events, SeedEvent {
            raffle_id: raffle.id,
            seed,
        });
    }

    public fun settle_raffle(raffle: &mut Raffle): (address, u64, u64) {
        assert!(raffle.status == CLOSED, errors::not_open());
        assert!(option::is_some(&raffle.random_seed), errors::no_random_seed());
        assert!(vector::length(&raffle.entrants) > 0, errors::no_entries());
        
        let seed = *option::borrow(&raffle.random_seed);
        let pot_amount = coin::value(&raffle.pot);
        
        // Calculate fee
        let fee = (pot_amount * raffle.config.fee_bps) / 10000;
        let prize = pot_amount - fee;
        
        // Select winner using weighted random selection
        let target = seed % raffle.total_weight;
        let mut cumulative_weight: u128 = 0;
        let mut winner = vector::borrow(&raffle.entrants, 0); // Default to first entrant
        
        let i = 0;
        let len = vector::length(&raffle.entrants);
        while (i < len) {
            let entrant = *vector::borrow(&raffle.entrants, i);
            let stake = *table::borrow(&raffle.stakes, entrant);
            let weight = if (raffle.config.mode == FIXED_FEE) {
                1
            } else {
                math::isqrt(stake)
            };
            
            cumulative_weight = cumulative_weight + (weight as u128);
            if (cumulative_weight > target) {
                winner = entrant;
                break
            };
            i = i + 1;
        };
        
        // Update raffle state
        raffle.status = SETTLED;
        option::fill(&mut raffle.winner, winner);
        
        event::emit_event(&mut raffle.settle_events, SettleEvent {
            raffle_id: raffle.id,
            winner,
            prize,
            fee,
        });
        
        (winner, prize, fee)
    }

    // Getters
    public fun get_raffle_id(raffle: &Raffle): u64 { raffle.id }
    public fun get_raffle_status(raffle: &Raffle): u8 { raffle.status }
    public fun get_raffle_config(raffle: &Raffle): RaffleConfig { raffle.config }
    public fun get_raffle_pot(raffle: &Raffle): u64 { coin::value(&raffle.pot) }
    public fun get_raffle_entrants_count(raffle: &Raffle): u64 { vector::length(&raffle.entrants) }
    public fun get_raffle_total_weight(raffle: &Raffle): u128 { raffle.total_weight }
    public fun get_raffle_random_seed(raffle: &Raffle): Option<u128> { raffle.random_seed }
    public fun get_raffle_winner(raffle: &Raffle): Option<address> { raffle.winner }
    
    public fun get_user_stake(raffle: &Raffle, user: address): u64 {
        if (table::contains(&raffle.stakes, user)) {
            *table::borrow(&raffle.stakes, user)
        } else {
            0
        }
    }

    // Destructor
    public fun destroy_raffle(raffle: Raffle) {
        let Raffle {
            id: _,
            config: _,
            status: _,
            entrants: _,
            stakes: _,
            total_weight: _,
            random_seed: _,
            winner: _,
            pot,
            create_events: _,
            enter_events: _,
            close_events: _,
            seed_events: _,
            settle_events: _,
        } = raffle;
        
        coin::destroy_zero(pot);
    }
}
