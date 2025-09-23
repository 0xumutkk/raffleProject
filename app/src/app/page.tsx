'use client';

import { useState, useEffect } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { KeylessAuth } from '@/components/auth/KeylessAuth';
import { WalletModal } from '@/components/wallet/WalletModal';
import { RaffleCard } from '@/components/raffle/RaffleCard';
import { RaffleInfo } from '@/lib/types';
import { fairDrawContract } from '@/lib/contracts';
import { toast } from 'sonner';
import Link from 'next/link';

export default function Home() {
  const { account, connect, disconnect } = useWallet();
  const [raffles, setRaffles] = useState<RaffleInfo[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [keylessAddress, setKeylessAddress] = useState<string | null>(null);

  const currentAddress = account?.address || keylessAddress;

  useEffect(() => {
    loadRaffles();
    const interval = setInterval(loadRaffles, 5000); // Poll every 5 seconds
    return () => clearInterval(interval);
  }, []);

  const loadRaffles = async () => {
    try {
      const raffleIds = await fairDrawContract.getAllRaffles();
      const raffleData = await Promise.all(
        raffleIds.map(id => fairDrawContract.getRaffleInfo(id))
      );
      setRaffles(raffleData.filter(Boolean) as RaffleInfo[]);
    } catch (error) {
      console.error('Error loading raffles:', error);
      toast.error('Failed to load raffles');
    } finally {
      setIsLoading(false);
    }
  };

  const handleKeylessAuth = (address: string, provider: 'privy' | 'web3auth') => {
    setKeylessAddress(address);
    toast.success(`Signed in with ${provider}`);
  };

  const handleConnect = async () => {
    // This will be handled by the WalletModal
  };

  const handleDisconnect = () => {
    if (keylessAddress) {
      setKeylessAddress(null);
    } else {
      disconnect();
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800">
      {/* Header */}
      <header className="border-b bg-white/80 dark:bg-gray-900/80 backdrop-blur-sm">
        <div className="container mx-auto px-4 py-4 flex items-center justify-between">
          <motion.div
            initial={{ opacity: 0, x: -20 }}
            animate={{ opacity: 1, x: 0 }}
            className="flex items-center space-x-2"
          >
            <div className="w-8 h-8 bg-gradient-to-r from-blue-500 to-purple-600 rounded-lg flex items-center justify-center">
              <span className="text-white font-bold text-sm">FD</span>
            </div>
            <h1 className="text-2xl font-bold bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
              FairDraw
            </h1>
          </motion.div>

          <div className="flex items-center space-x-4">
            {currentAddress ? (
              <div className="flex items-center space-x-3">
                <div className="text-sm text-muted-foreground">
                  {currentAddress.slice(0, 6)}...{currentAddress.slice(-4)}
                </div>
                <Button onClick={handleDisconnect} variant="outline" size="sm">
                  Disconnect
                </Button>
              </div>
            ) : (
              <div className="flex items-center space-x-2">
                <WalletModal>
                  <Button variant="default">
                    Connect Wallet
                  </Button>
                </WalletModal>
                {process.env.NEXT_PUBLIC_USE_KEYLESS && (
                  <KeylessAuth onAuth={handleKeylessAuth} />
                )}
              </div>
            )}
          </div>
        </div>
      </header>

      {/* Main Content */}
      <main className="container mx-auto px-4 py-8">
        {/* Hero Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6 }}
          className="text-center mb-12"
        >
          <h2 className="text-4xl md:text-6xl font-bold mb-4 bg-gradient-to-r from-blue-600 to-purple-600 bg-clip-text text-transparent">
            Fair Raffles on Aptos
          </h2>
          <p className="text-xl text-muted-foreground mb-8 max-w-2xl mx-auto">
            Transparent, verifiable raffles with Fixed-Fee and Quadratic Weighted modes. 
            Built on Aptos testnet for maximum fairness.
          </p>
          <Link href="/create">
            <Button size="lg" className="text-lg px-8 py-3">
              Create Raffle
            </Button>
          </Link>
        </motion.div>

        {/* Raffles Section */}
        <motion.div
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, delay: 0.2 }}
        >
          <div className="flex items-center justify-between mb-6">
            <h3 className="text-2xl font-semibold">Active Raffles</h3>
            <Button onClick={loadRaffles} variant="outline" disabled={isLoading}>
              {isLoading ? 'Loading...' : 'Refresh'}
            </Button>
          </div>

          {isLoading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[1, 2, 3].map((i) => (
                <Card key={i} className="p-6 animate-pulse">
                  <div className="h-4 bg-gray-200 rounded mb-4"></div>
                  <div className="h-3 bg-gray-200 rounded mb-2"></div>
                  <div className="h-3 bg-gray-200 rounded w-2/3"></div>
                </Card>
              ))}
            </div>
          ) : raffles.length === 0 ? (
            <Card className="p-12 text-center">
              <div className="text-6xl mb-4">🎲</div>
              <h4 className="text-xl font-semibold mb-2">No raffles yet</h4>
              <p className="text-muted-foreground mb-4">
                Be the first to create a raffle and start the fun!
              </p>
              <Link href="/create">
                <Button>Create First Raffle</Button>
              </Link>
            </Card>
          ) : (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {raffles.map((raffle, index) => (
                <motion.div
                  key={raffle.id}
                  initial={{ opacity: 0, y: 20 }}
                  animate={{ opacity: 1, y: 0 }}
                  transition={{ duration: 0.4, delay: index * 0.1 }}
                >
                  <RaffleCard raffle={raffle} />
                </motion.div>
              ))}
            </div>
          )}
        </motion.div>
      </main>
    </div>
  );
}