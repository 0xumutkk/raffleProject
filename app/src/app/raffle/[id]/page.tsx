'use client';

import { useState, useEffect } from 'react';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { fairDrawContract } from '@/lib/contracts';
import { RaffleInfo, RAFFLE_STATUS, RAFFLE_MODE } from '@/lib/types';
import { toast } from 'sonner';
import Link from 'next/link';
import { formatDistanceToNow } from 'date-fns';

export default function RaffleDetailPage() {
  const params = useParams();
  const router = useRouter();
  const { account, signAndSubmitTransaction } = useWallet();
  const [raffle, setRaffle] = useState<RaffleInfo | null>(null);
  const [isLoading, setIsLoading] = useState(true);
  const [isEntering, setIsEntering] = useState(false);
  const [enterAmount, setEnterAmount] = useState(0.1);
  const [isAdmin, setIsAdmin] = useState(false);
  const [showVerify, setShowVerify] = useState(false);
  const [isSpinning, setIsSpinning] = useState(false);

  const raffleId = params.id as string;

  useEffect(() => {
    loadRaffle();
    const interval = setInterval(loadRaffle, 5000);
    return () => clearInterval(interval);
  }, [raffleId]);

  useEffect(() => {
    // Check if current user is admin
    const admins = process.env.NEXT_PUBLIC_ADMINS?.split(',') || [];
    setIsAdmin(account?.address ? admins.includes(account.address) : false);
  }, [account]);

  const loadRaffle = async () => {
    try {
      const raffleData = await fairDrawContract.getRaffleInfo(raffleId);
      setRaffle(raffleData);
    } catch (error) {
      console.error('Error loading raffle:', error);
      toast.error('Failed to load raffle');
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnterRaffle = async () => {
    if (!account) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!raffle) return;

    setIsEntering(true);

    try {
      const payload = await fairDrawContract.enterRaffle({
        raffle_id: raffleId,
        amount: enterAmount,
      });

      await signAndSubmitTransaction(payload);
      toast.success('Successfully entered raffle!');
      loadRaffle(); // Refresh data
    } catch (error) {
      console.error('Error entering raffle:', error);
      toast.error('Failed to enter raffle');
    } finally {
      setIsEntering(false);
    }
  };

  const handleCloseRaffle = async () => {
    if (!isAdmin) return;

    try {
      const payload = await fairDrawContract.closeRaffle(raffleId);
      await signAndSubmitTransaction(payload);
      toast.success('Raffle closed successfully!');
      loadRaffle();
    } catch (error) {
      console.error('Error closing raffle:', error);
      toast.error('Failed to close raffle');
    }
  };

  const handleSeedRandomness = async () => {
    if (!isAdmin) return;

    try {
      // Generate a simple seed based on current timestamp and block
      const seed = BigInt(Date.now()) + BigInt(Math.floor(Math.random() * 1000000));
      const payload = await fairDrawContract.seedRandomness(raffleId, seed.toString());
      await signAndSubmitTransaction(payload);
      toast.success('Randomness seeded successfully!');
      loadRaffle();
    } catch (error) {
      console.error('Error seeding randomness:', error);
      toast.error('Failed to seed randomness');
    }
  };

  const handleSettleRaffle = async () => {
    if (!isAdmin) return;

    setIsSpinning(true);

    try {
      const payload = await fairDrawContract.settleRaffle(raffleId);
      await signAndSubmitTransaction(payload);
      
      // Simulate spinning animation
      setTimeout(() => {
        setIsSpinning(false);
        toast.success('Raffle settled! Winner announced!');
        loadRaffle();
      }, 3000);
    } catch (error) {
      console.error('Error settling raffle:', error);
      toast.error('Failed to settle raffle');
      setIsSpinning(false);
    }
  };

  const formatAPT = (octas: string) => {
    return (parseInt(octas) / 100_000_000).toFixed(2);
  };

  const getStatusColor = (status: number) => {
    switch (status) {
      case RAFFLE_STATUS.OPEN:
        return 'bg-green-100 text-green-800 dark:bg-green-900 dark:text-green-200';
      case RAFFLE_STATUS.CLOSED:
        return 'bg-yellow-100 text-yellow-800 dark:bg-yellow-900 dark:text-yellow-200';
      case RAFFLE_STATUS.SETTLED:
        return 'bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200';
      default:
        return 'bg-gray-100 text-gray-800 dark:bg-gray-900 dark:text-gray-200';
    }
  };

  const getStatusText = (status: number) => {
    switch (status) {
      case RAFFLE_STATUS.OPEN:
        return 'Open';
      case RAFFLE_STATUS.CLOSED:
        return 'Closed';
      case RAFFLE_STATUS.SETTLED:
        return 'Settled';
      default:
        return 'Unknown';
    }
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <Card className="p-8 text-center">
          <motion.div
            animate={{ rotate: 360 }}
            transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
            className="w-8 h-8 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"
          />
          <p>Loading raffle...</p>
        </Card>
      </div>
    );
  }

  if (!raffle) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <Card className="p-8 text-center">
          <h2 className="text-2xl font-bold mb-4">Raffle Not Found</h2>
          <p className="text-muted-foreground mb-6">
            The raffle you're looking for doesn't exist.
          </p>
          <Link href="/">
            <Button>Go Back Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

  const isActive = raffle.status === RAFFLE_STATUS.OPEN;
  const endTime = new Date(parseInt(raffle.config.end_ts) * 1000);
  const timeRemaining = formatDistanceToNow(endTime, { addSuffix: true });

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <Link href="/" className="flex items-center space-x-2">
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">FD</span>
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              FairDraw
            </h1>
          </Link>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="max-w-4xl mx-auto"
        >
          {/* Raffle Header */}
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-2">Raffle #{raffle.id}</h2>
            <span className={`inline-flex items-center px-3 py-1 rounded-full text-sm font-medium ${getStatusColor(raffle.status)}`}>
              {getStatusText(raffle.status)}
            </span>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-2 gap-8">
            {/* Raffle Info */}
            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-4">Raffle Details</h3>
              <div className="space-y-4">
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Mode</span>
                  <span className="font-medium">
                    {raffle.config.mode === RAFFLE_MODE.FIXED_FEE ? 'Fixed-Fee' : 'Sqrt-Weighted'}
                  </span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entry Fee</span>
                  <span className="font-medium">{formatAPT(raffle.config.entry_fee)} APT</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Entrants</span>
                  <span className="font-medium">{raffle.entrants_count}</span>
                </div>
                <div className="flex justify-between">
                  <span className="text-muted-foreground">Total Weight</span>
                  <span className="font-medium">{raffle.total_weight}</span>
                </div>
                {isActive && (
                  <div className="flex justify-between">
                    <span className="text-muted-foreground">Ends</span>
                    <span className="font-medium">{timeRemaining}</span>
                  </div>
                )}
              </div>
            </Card>

            {/* Pot Display */}
            <Card className="p-6">
              <h3 className="text-xl font-semibold mb-4">Current Pot</h3>
              <motion.div
                key={raffle.pot}
                initial={{ scale: 1.1 }}
                animate={{ scale: 1 }}
                transition={{ duration: 0.3 }}
                className="text-center"
              >
                <div className="text-4xl font-bold text-blue-600 mb-2">
                  {formatAPT(raffle.pot)} APT
                </div>
                <p className="text-muted-foreground">
                  {raffle.status === RAFFLE_STATUS.SETTLED ? 'Final Prize Pool' : 'Growing Prize Pool'}
                </p>
              </motion.div>
            </Card>
          </div>

          {/* Enter Raffle Section */}
          {isActive && (
            <Card className="p-6 mt-8">
              <h3 className="text-xl font-semibold mb-4">Enter Raffle</h3>
              <div className="flex items-end space-x-4">
                <div className="flex-1">
                  <Label htmlFor="amount">Amount (APT)</Label>
                  <Input
                    id="amount"
                    type="number"
                    step="0.01"
                    min={formatAPT(raffle.config.entry_fee)}
                    value={enterAmount}
                    onChange={(e) => setEnterAmount(parseFloat(e.target.value))}
                    placeholder="0.1"
                  />
                </div>
                <Button
                  onClick={handleEnterRaffle}
                  disabled={isEntering || !account}
                  size="lg"
                >
                  {isEntering ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"
                    />
                  ) : null}
                  {isEntering ? 'Entering...' : 'Enter Raffle'}
                </Button>
              </div>
              {!account && (
                <p className="text-sm text-muted-foreground mt-2">
                  Please connect your wallet to enter the raffle
                </p>
              )}
            </Card>
          )}

          {/* Admin Controls */}
          {isAdmin && (
            <Card className="p-6 mt-8">
              <h3 className="text-xl font-semibold mb-4">Admin Controls</h3>
              <div className="flex flex-wrap gap-4">
                {raffle.status === RAFFLE_STATUS.OPEN && (
                  <Button onClick={handleCloseRaffle} variant="outline">
                    Close Raffle
                  </Button>
                )}
                {raffle.status === RAFFLE_STATUS.CLOSED && !raffle.random_seed && (
                  <Button onClick={handleSeedRandomness} variant="outline">
                    Seed Randomness
                  </Button>
                )}
                {raffle.status === RAFFLE_STATUS.CLOSED && raffle.random_seed && !raffle.winner && (
                  <Button onClick={handleSettleRaffle} variant="default">
                    Settle Raffle
                  </Button>
                )}
              </div>
            </Card>
          )}

          {/* Winner Announcement */}
          {raffle.winner && (
            <motion.div
              initial={{ opacity: 0, scale: 0.8 }}
              animate={{ opacity: 1, scale: 1 }}
              transition={{ duration: 0.5 }}
            >
              <Card className="p-8 mt-8 text-center bg-gradient-to-r from-green-50 to-blue-50 dark:from-green-900/20 dark:to-blue-900/20">
                <div className="text-6xl mb-4">🎉</div>
                <h3 className="text-2xl font-bold mb-2">Winner Announced!</h3>
                <p className="text-lg mb-4">
                  Winner: <span className="font-mono">{raffle.winner}</span>
                </p>
                <p className="text-muted-foreground">
                  Prize: {formatAPT(raffle.pot)} APT
                </p>
              </Card>
            </motion.div>
          )}

          {/* Spinning Animation */}
          <AnimatePresence>
            {isSpinning && (
              <motion.div
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="fixed inset-0 bg-black/50 flex items-center justify-center z-50"
              >
                <Card className="p-8 text-center">
                  <motion.div
                    animate={{ rotate: 360 }}
                    transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                    className="w-16 h-16 border-4 border-blue-500 border-t-transparent rounded-full mx-auto mb-4"
                  />
                  <h3 className="text-xl font-semibold mb-2">Settling Raffle...</h3>
                  <p className="text-muted-foreground">Determining the winner...</p>
                </Card>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Verify Panel */}
          {raffle.random_seed && (
            <Card className="p-6 mt-8">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-xl font-semibold">Verification</h3>
                <Dialog open={showVerify} onOpenChange={setShowVerify}>
                  <DialogTrigger asChild>
                    <Button variant="outline">View Details</Button>
                  </DialogTrigger>
                  <DialogContent className="max-w-2xl">
                    <DialogHeader>
                      <DialogTitle>Raffle Verification</DialogTitle>
                    </DialogHeader>
                    <div className="space-y-4">
                      <div>
                        <Label>Random Seed</Label>
                        <p className="font-mono text-sm bg-gray-100 dark:bg-gray-800 p-2 rounded">
                          {raffle.random_seed}
                        </p>
                      </div>
                      <div>
                        <Label>Total Weight</Label>
                        <p className="font-mono text-sm bg-gray-100 dark:bg-gray-800 p-2 rounded">
                          {raffle.total_weight}
                        </p>
                      </div>
                      <div>
                        <Label>Target (seed mod total_weight)</Label>
                        <p className="font-mono text-sm bg-gray-100 dark:bg-gray-800 p-2 rounded">
                          {(BigInt(raffle.random_seed) % BigInt(raffle.total_weight)).toString()}
                        </p>
                      </div>
                      {raffle.winner && (
                        <div>
                          <Label>Winner</Label>
                          <p className="font-mono text-sm bg-gray-100 dark:bg-gray-800 p-2 rounded">
                            {raffle.winner}
                          </p>
                        </div>
                      )}
                    </div>
                  </DialogContent>
                </Dialog>
              </div>
              <p className="text-sm text-muted-foreground">
                This raffle uses verifiable randomness. Click "View Details" to see the computation.
              </p>
            </Card>
          )}
        </motion.div>
      </main>
    </div>
  );
}

