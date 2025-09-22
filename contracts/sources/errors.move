module fairdraw::errors {
    use std::error;

    // Raffle state errors
    const NOT_OPEN: u64 = 1;
    const TOO_EARLY: u64 = 2;
    const TOO_LATE: u64 = 3;
    const ALREADY_CLOSED: u64 = 4;
    const ALREADY_SETTLED: u64 = 5;
    const NO_ENTRIES: u64 = 6;

    // Authorization errors
    const UNAUTHORIZED: u64 = 7;
    const INVALID_MODE: u64 = 8;

    // Math/overflow errors
    const OVERFLOW: u64 = 9;
    const INSUFFICIENT_FEE: u64 = 10;
    const INVALID_AMOUNT: u64 = 11;

    // Randomness errors
    const NO_RANDOM_SEED: u64 = 12;
    const ALREADY_SEEDED: u64 = 13;

    // Raffle not found
    const RAFFLE_NOT_FOUND: u64 = 14;

    // Invalid configuration
    const INVALID_CONFIG: u64 = 15;

    public fun not_open(): u64 { NOT_OPEN }
    public fun too_early(): u64 { TOO_EARLY }
    public fun too_late(): u64 { TOO_LATE }
    public fun already_closed(): u64 { ALREADY_CLOSED }
    public fun already_settled(): u64 { ALREADY_SETTLED }
    public fun no_entries(): u64 { NO_ENTRIES }
    public fun unauthorized(): u64 { UNAUTHORIZED }
    public fun invalid_mode(): u64 { INVALID_MODE }
    public fun overflow(): u64 { OVERFLOW }
    public fun insufficient_fee(): u64 { INSUFFICIENT_FEE }
    public fun invalid_amount(): u64 { INVALID_AMOUNT }
    public fun no_random_seed(): u64 { NO_RANDOM_SEED }
    public fun already_seeded(): u64 { ALREADY_SEEDED }
    public fun raffle_not_found(): u64 { RAFFLE_NOT_FOUND }
    public fun invalid_config(): u64 { INVALID_CONFIG }
}
