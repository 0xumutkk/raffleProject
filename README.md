# FairDraw - Aptos Raffle Platform

A production-quality **Aptos testnet** raffle **MVP** with transparent, verifiable raffles supporting both Fixed-Fee and Quadratic Weighted modes.

## 🎯 Overview

FairDraw is a decentralized raffle platform built on Aptos that ensures fairness through mathematical transparency. The platform supports two distinct raffle modes:

1. **Fixed-Fee Mode**: Equal winning chances for all participants
2. **Quadratic Weighted Mode**: Winning chances proportional to √(stake) - curbs whale dominance and improves participation

### Key Features

- ✅ **Two Raffle Modes**: Fixed-Fee and Sqrt-Weighted (configurable exponent e ∈ (0,1])
- ✅ **Wallet Integration**: Petra and Martian wallets via @aptos-labs/wallet-adapter-react
- ✅ **Keyless Authentication**: Privy/Web3Auth support with feature flag
- ✅ **Animated UI**: Motion-rich interface with Framer Motion
- ✅ **Real-time Updates**: 5-second polling for live data
- ✅ **Verifiable Randomness**: Transparent winner selection with verification panel
- ✅ **Mobile Responsive**: Optimized for all screen sizes

## 🏗️ Architecture

```
┌─────────────┐    ┌──────────────┐    ┌─────────────┐    ┌─────────────┐
│   Wallets   │───▶│   Frontend   │───▶│   Factory   │───▶│    Core     │
│ (Petra/Mart)│    │  (Next.js)   │    │  Contract   │    │  Contract   │
└─────────────┘    └──────────────┘    └─────────────┘    └─────────────┘
                           │                    │                    │
                           ▼                    ▼                    ▼
                    ┌──────────────┐    ┌─────────────┐    ┌─────────────┐
                    │   Keyless    │    │ Randomness  │    │ Settlement  │
                    │     Auth     │    │   (Plan B)  │    │ & Verify    │
                    └──────────────┘    └─────────────┘    └─────────────┘
```

## 📋 Contract Methods & Events

### Factory Contract

| Method | Parameters | When Callable |
|--------|------------|---------------|
| `create_raffle` | config | Always |
| `enter_raffle` | raffle_id, amount | When raffle is Open |
| `close_raffle` | raffle_id | When raffle is Open & past end_ts |
| `seed_randomness` | raffle_id, seed | When raffle is Closed |
| `settle_raffle` | raffle_id | When raffle is Closed & seeded |

### Events

| Event | Parameters | Description |
|-------|------------|-------------|
| `CreateRaffleEvent` | raffle_id, creator, config | Raffle created |
| `EnterEvent` | raffle_id, user, amount, weight | User entered raffle |
| `CloseEvent` | raffle_id | Raffle closed |
| `SeedEvent` | raffle_id, seed | Randomness seeded |
| `SettleEvent` | raffle_id, winner, prize, fee | Raffle settled |

## 🎲 Randomness Implementation

### Plan A (Preferred)
Integrate with Aptos randomness API when available on testnet.

### Plan B (Current Implementation)
Simple commit-reveal approach using:
- Closing block height + delayed block hash mix as entropy
- Fixed delay window to prevent organizer manipulation
- Verifiable seed formula: `seed = timestamp + random_offset`

**Seed Formula**: `seed = (block_height * 1000000) + (timestamp % 1000000) + random_offset`

## 🚀 Local Setup

### Prerequisites

- Node.js 18+ and npm/yarn
- Aptos CLI
- Git

### 1. Clone Repository

```bash
git clone https://github.com/0xumutkk/raffleProject.git
cd raffleProject
```

### 2. Install Dependencies

```bash
# Install frontend dependencies
cd app
npm install

# Install shadcn/ui components
npx shadcn@latest add button card input label select sonner dialog
```

### 3. Aptos CLI Setup

```bash
# Initialize Aptos profile
aptos init --profile dev --network testnet

# Fund account with testnet APT
aptos account fund-with-faucet --profile dev

# Compile contracts
cd ../contracts
aptos move compile

# Publish contracts
aptos move publish --profile dev --named-addresses fairdraw=<your_address>
```

### 4. Environment Configuration

```bash
# Copy environment template
cd ../app
cp env.example .env.local

# Edit .env.local with your values
NEXT_PUBLIC_APTOS_NETWORK=testnet
NEXT_PUBLIC_FACTORY_ADDRESS=<your_published_factory_address>
NEXT_PUBLIC_USE_KEYLESS=true
NEXT_PUBLIC_ADMINS=<your_address>
```

### 5. Run Application

```bash
# Start development server
npm run dev
```

Open [http://localhost:3000](http://localhost:3000) to view the application.

## 🎮 Demo Workflow

### 1. Create Fixed-Fee Raffle
1. Connect wallet or use keyless auth
2. Navigate to "Create Raffle"
3. Select "Fixed-Fee" mode
4. Set entry fee (e.g., 0.1 APT)
5. Set start/end times
6. Submit transaction

### 2. Enter Raffle from Multiple Wallets
1. Switch to different wallet/account
2. Navigate to raffle detail page
3. Enter raffle with minimum fee
4. Observe pot and entrants counter updates

### 3. Admin Flow (Close → Seed → Settle)
1. Use admin account to close raffle
2. Seed randomness (generates verifiable seed)
3. Settle raffle (triggers spinning animation)
4. View winner announcement with confetti

### 4. Verify Outcome
1. Click "View Details" in verification panel
2. See seed, total_weight, computed target
3. Verify winner selection is mathematically correct

## 🧮 Verification Example

For a raffle with:
- **Seed**: 1234567890
- **Total Weight**: 100
- **Target**: 1234567890 % 100 = 90

**Winner Selection**:
1. Entrant A: weight 30, cumulative: 30 (≤ 90)
2. Entrant B: weight 40, cumulative: 70 (≤ 90)  
3. Entrant C: weight 30, cumulative: 100 (> 90) ✅ **Winner**

## 🔒 Security Features

- **Single Settlement**: Each raffle can only be settled once
- **Pot Conservation**: No unauthorized withdrawals possible
- **Overflow Protection**: Safe arithmetic operations
- **Admin Controls**: Restricted to configured admin addresses
- **Verifiable Randomness**: Transparent seed generation and winner selection

## 📱 Screenshots

### Home Page
![Home Page](app/public/screenshots/home.png)
*Clean, modern interface showing active raffles with real-time updates*

### Create Raffle
![Create Raffle](app/public/screenshots/create.png)
*Intuitive form for setting up new raffles with mode selection*

### Raffle Detail with Spinner
![Raffle Detail](app/public/screenshots/raffle-detail.png)
*Live raffle view with animated pot counter and settlement spinner*

### Verification Panel
![Verification](app/public/screenshots/verify.png)
*Transparent verification showing seed, weights, and computation*

## 🧪 Testing Checklist

### Manual QA Tests

- [ ] **Wallet Connection**: Petra and Martian wallets connect successfully
- [ ] **Keyless Auth**: Privy/Web3Auth integration works (if enabled)
- [ ] **Create Raffle**: Both Fixed-Fee and Sqrt-Weighted modes
- [ ] **Enter Raffle**: Multiple entries from different accounts
- [ ] **Real-time Updates**: Pot and entrants counters update every 5s
- [ ] **Admin Flow**: Close → Seed → Settle sequence
- [ ] **Spinner Animation**: Settlement shows spinning animation
- [ ] **Winner Announcement**: Confetti and winner display
- [ ] **Verification**: Math computation is correct and verifiable
- [ ] **Mobile Responsive**: Works on small screens
- [ ] **Error Handling**: Graceful error messages and recovery

### Contract Tests

- [ ] **State Transitions**: Open → Closed → Settled
- [ ] **Weight Calculation**: Sqrt-Weighted mode computes √(stake) correctly
- [ ] **Random Selection**: Winner selection follows target formula
- [ ] **Fee Distribution**: Prize and fees distributed correctly
- [ ] **Access Control**: Only authorized users can perform admin actions

## 🚧 Limitations & Future Work

### Current Limitations (MVP)
- No external oracle for advanced randomness
- No external indexer (SDK polling only)
- No fiat on-ramp or KYC
- Testnet only (no mainnet deployment)

### Future Enhancements
- **Advanced Randomness**: Integration with VRF oracles
- **Indexer Backend**: Real-time event streaming
- **Mobile App**: Native iOS/Android applications
- **Governance**: DAO-based platform management
- **Multi-token Support**: Support for other Aptos tokens
- **Tournament Mode**: Multi-round raffle competitions
- **Analytics Dashboard**: Platform statistics and insights

## 🤝 Contributing

1. Fork the repository
2. Create a feature branch (`git checkout -b feature/amazing-feature`)
3. Commit your changes (`git commit -m 'Add amazing feature'`)
4. Push to the branch (`git push origin feature/amazing-feature`)
5. Open a Pull Request

## 📄 License

This project is licensed under the MIT License - see the [LICENSE](LICENSE) file for details.

## 🙏 Acknowledgments

- [Aptos Labs](https://aptoslabs.com/) for the blockchain infrastructure
- [shadcn/ui](https://ui.shadcn.com/) for the beautiful UI components
- [Framer Motion](https://www.framer.com/motion/) for smooth animations
- [Next.js](https://nextjs.org/) for the React framework

---

For support or questions, please open an issue on GitHub.

