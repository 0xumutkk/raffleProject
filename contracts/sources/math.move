module fairdraw::math {
    use std::error;

    /// Integer square root using Newton's method
    /// Returns floor(sqrt(x)) for x >= 0
    public fun isqrt(x: u64): u64 {
        if (x == 0) return 0;
        if (x < 4) return 1;
        
        let mut y = x;
        let mut z = (y + 1) / 2;
        
        while (z < y) {
            y = z;
            z = (y + x / y) / 2;
        };
        
        y
    }

    /// Power function for fractional exponents e ∈ (0,1]
    /// For MVP, we'll use stepwise approximation for e=0.5 (sqrt)
    /// For other exponents, we'll use a simple approximation
    public fun pow_frac(base: u64, exponent_numerator: u64, exponent_denominator: u64): u64 {
        // For MVP, only support e = 0.5 (sqrt) and e = 1.0 (linear)
        assert!(exponent_denominator > 0, error::invalid_argument(1));
        assert!(exponent_numerator <= exponent_denominator, error::invalid_argument(2));
        
        if (exponent_numerator == exponent_denominator) {
            // e = 1.0, return base
            base
        } else if (exponent_numerator * 2 == exponent_denominator) {
            // e = 0.5, return sqrt
            isqrt(base)
        } else {
            // For other fractional exponents, use a simple approximation
            // This is a basic implementation - in production, you'd want more sophisticated methods
            let scaled = (base as u128) * (exponent_numerator as u128) / (exponent_denominator as u128);
            (scaled as u64)
        }
    }

    #[test]
    public entry fun test_isqrt() {
        assert!(isqrt(0) == 0, 0);
        assert!(isqrt(1) == 1, 1);
        assert!(isqrt(4) == 2, 2);
        assert!(isqrt(9) == 3, 3);
        assert!(isqrt(16) == 4, 4);
        assert!(isqrt(25) == 5, 5);
        assert!(isqrt(100) == 10, 6);
        assert!(isqrt(10000) == 100, 7);
    }

    #[test]
    public entry fun test_pow_frac() {
        assert!(pow_frac(100, 1, 2) == 10, 0); // sqrt(100) = 10
        assert!(pow_frac(16, 1, 2) == 4, 1);   // sqrt(16) = 4
        assert!(pow_frac(25, 1, 2) == 5, 2);   // sqrt(25) = 5
        assert!(pow_frac(100, 1, 1) == 100, 3); // 100^1 = 100
    }
}
