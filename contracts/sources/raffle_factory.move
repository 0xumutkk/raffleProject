module fairdraw::raffle_factory {
    use std::signer;
    use std::vector;
    use std::table::{Self, Table};
    use std::option::{Self, Option};
    use std::event::{Self, EventHandle};
    use aptos_framework::coin::{Self, Coin};
    use aptos_framework::aptos_coin::AptosCoin;
    use aptos_framework::timestamp;
    use aptos_framework::account;
    use aptos_framework::resource_account;

    use fairdraw::errors;
    use fairdraw::raffle_core::{Self, Raffle, RaffleConfig};

    struct Factory has key {
        raffles: Table<u64, Raffle>,
        next_raffle_id: u64,
        treasury: Coin<AptosCoin>,
        create_events: EventHandle<CreateRaffleEvent>,
    }

    struct CreateRaffleEvent has copy, drop {
        raffle_id: u64,
        creator: address,
        config: RaffleConfig,
    }

    public fun initialize(account: &signer) {
        let account_addr = signer::address_of(account);
        
        move_to(account, Factory {
            raffles: table::new(),
            next_raffle_id: 0,
            treasury: coin::withdraw<AptosCoin>(account, 0),
            create_events: account::new_event_handle<CreateRaffleEvent>(account),
        });
    }

    public fun create_raffle(
        factory: &mut Factory,
        creator: &signer,
        config: RaffleConfig,
    ): u64 {
        let creator_addr = signer::address_of(creator);
        let raffle_id = factory.next_raffle_id;
        
        // Create the raffle
        let raffle = raffle_core::create_raffle(creator, raffle_id, config);
        
        // Store the raffle
        table::add(&mut factory.raffles, raffle_id, raffle);
        
        // Increment next ID
        factory.next_raffle_id = factory.next_raffle_id + 1;
        
        // Emit event
        event::emit_event(&mut factory.create_events, CreateRaffleEvent {
            raffle_id,
            creator: creator_addr,
            config,
        });
        
        raffle_id
    }

    public fun enter_raffle(
        factory: &mut Factory,
        user: &signer,
        raffle_id: u64,
        amount: u64,
    ) {
        assert!(table::contains(&factory.raffles, raffle_id), errors::raffle_not_found());
        
        let raffle = table::borrow_mut(&mut factory.raffles, raffle_id);
        
        // Transfer APT from user to raffle pot
        let payment = coin::withdraw<AptosCoin>(user, amount);
        coin::merge(&mut raffle.pot, payment);
        
        // Enter the raffle
        raffle_core::enter_raffle(raffle, signer::address_of(user), amount);
    }

    public fun close_raffle(
        factory: &mut Factory,
        raffle_id: u64,
    ) {
        assert!(table::contains(&factory.raffles, raffle_id), errors::raffle_not_found());
        
        let raffle = table::borrow_mut(&mut factory.raffles, raffle_id);
        raffle_core::close_raffle(raffle);
    }

    public fun seed_randomness(
        factory: &mut Factory,
        raffle_id: u64,
        seed: u128,
    ) {
        assert!(table::contains(&factory.raffles, raffle_id), errors::raffle_not_found());
        
        let raffle = table::borrow_mut(&mut factory.raffles, raffle_id);
        raffle_core::seed_randomness(raffle, seed);
    }

    public fun settle_raffle(
        factory: &mut Factory,
        raffle_id: u64,
    ): (address, u64, u64) {
        assert!(table::contains(&factory.raffles, raffle_id), errors::raffle_not_found());
        
        let raffle = table::borrow_mut(&mut factory.raffles, raffle_id);
        let (winner, prize, fee) = raffle_core::settle_raffle(raffle);
        
        // Transfer prize to winner
        let prize_coin = coin::extract(&mut raffle.pot, prize);
        coin::deposit(winner, prize_coin);
        
        // Transfer fee to treasury
        let fee_coin = coin::extract(&mut raffle.pot, fee);
        coin::merge(&mut factory.treasury, fee_coin);
        
        (winner, prize, fee)
    }

    // Getters
    public fun get_raffle_count(factory: &Factory): u64 { factory.next_raffle_id }
    
    public fun get_raffle_info(factory: &Factory, raffle_id: u64): (u64, u8, u64, u64, u64, u128, Option<u128>, Option<address>) {
        assert!(table::contains(&factory.raffles, raffle_id), errors::raffle_not_found());
        
        let raffle = table::borrow(&factory.raffles, raffle_id);
        (
            raffle_core::get_raffle_id(raffle),
            raffle_core::get_raffle_status(raffle),
            raffle_core::get_raffle_pot(raffle),
            raffle_core::get_raffle_entrants_count(raffle),
            raffle_core::get_raffle_config(raffle).entry_fee,
            raffle_core::get_raffle_total_weight(raffle),
            raffle_core::get_raffle_random_seed(raffle),
            raffle_core::get_raffle_winner(raffle),
        )
    }

    public fun get_user_stake(factory: &Factory, raffle_id: u64, user: address): u64 {
        assert!(table::contains(&factory.raffles, raffle_id), errors::raffle_not_found());
        
        let raffle = table::borrow(&factory.raffles, raffle_id);
        raffle_core::get_user_stake(raffle, user)
    }

    // Admin functions
    public fun withdraw_treasury(
        factory: &mut Factory,
        admin: &signer,
        amount: u64,
    ) {
        // In production, you'd want proper admin controls
        let treasury_coin = coin::extract(&mut factory.treasury, amount);
        coin::deposit(signer::address_of(admin), treasury_coin);
    }

    // View functions for frontend
    public fun get_all_raffle_ids(factory: &Factory): vector<u64> {
        let mut ids = vector::empty();
        let mut i = 0;
        while (i < factory.next_raffle_id) {
            if (table::contains(&factory.raffles, i)) {
                vector::push_back(&mut ids, i);
            };
            i = i + 1;
        };
        ids
    }
}
