'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { useRouter } from 'next/navigation';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { useWallet } from '@aptos-labs/wallet-adapter-react';
import { fairDrawContract } from '@/lib/contracts';
import { CreateRaffleParams, RAFFLE_MODE } from '@/lib/types';
import { toast } from 'sonner';
import Link from 'next/link';

export default function CreateRafflePage() {
  const router = useRouter();
  const { account, signAndSubmitTransaction } = useWallet();
  const [isLoading, setIsLoading] = useState(false);
  const [formData, setFormData] = useState<CreateRaffleParams>({
    name: '',
    mode: RAFFLE_MODE.FIXED_FEE,
    entry_fee: 0.1,
    start_ts: Math.floor(Date.now() / 1000),
    end_ts: Math.floor(Date.now() / 1000) + 86400, // 24 hours from now
    fee_bps: 80, // 0.8%
    beneficiary: account?.address || '',
  });

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    
    if (!account) {
      toast.error('Please connect your wallet first');
      return;
    }

    if (!formData.beneficiary) {
      toast.error('Please enter a beneficiary address');
      return;
    }

    setIsLoading(true);

    try {
      const payload = await fairDrawContract.createRaffle(formData);
      
      const response = await signAndSubmitTransaction(payload);
      
      toast.success('Raffle created successfully!');
      router.push(`/raffle/${response.hash}`);
    } catch (error) {
      console.error('Error creating raffle:', error);
      toast.error('Failed to create raffle');
    } finally {
      setIsLoading(false);
    }
  };

  const handleInputChange = (field: keyof CreateRaffleParams, value: any) => {
    setFormData(prev => ({
      ...prev,
      [field]: value
    }));
  };

  if (!account) {
    return (
      <div className="min-h-screen bg-gradient-to-br from-blue-50 to-indigo-100 dark:from-gray-900 dark:to-gray-800 flex items-center justify-center">
        <Card className="p-8 text-center max-w-md">
          <h2 className="text-2xl font-bold mb-4">Connect Wallet Required</h2>
          <p className="text-muted-foreground mb-6">
            You need to connect your wallet to create a raffle.
          </p>
          <Link href="/">
            <Button>Go Back Home</Button>
          </Link>
        </Card>
      </div>
    );
  }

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
          className="max-w-2xl mx-auto"
        >
          <div className="text-center mb-8">
            <h2 className="text-3xl font-bold mb-4">Create New Raffle</h2>
            <p className="text-muted-foreground">
              Set up a fair and transparent raffle on Aptos testnet
            </p>
          </div>

          <Card className="p-8">
            <form onSubmit={handleSubmit} className="space-y-6">
              {/* Raffle Name */}
              <div className="space-y-2">
                <Label htmlFor="name">Raffle Name</Label>
                <Input
                  id="name"
                  type="text"
                  placeholder="Enter raffle name"
                  value={formData.name}
                  onChange={(e) => handleInputChange('name', e.target.value)}
                  required
                />
              </div>

              {/* Raffle Mode */}
              <div className="space-y-2">
                <Label htmlFor="mode">Raffle Mode</Label>
                <Select
                  value={formData.mode.toString()}
                  onValueChange={(value) => handleInputChange('mode', parseInt(value))}
                >
                  <SelectTrigger>
                    <SelectValue placeholder="Select raffle mode" />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value={RAFFLE_MODE.FIXED_FEE.toString()}>
                      Fixed-Fee (Equal chance for all)
                    </SelectItem>
                    <SelectItem value={RAFFLE_MODE.SQRT_WEIGHTED.toString()}>
                      Sqrt-Weighted (Chance ∝ √stake)
                    </SelectItem>
                  </SelectContent>
                </Select>
                <p className="text-sm text-muted-foreground">
                  {formData.mode === RAFFLE_MODE.FIXED_FEE 
                    ? 'All participants have equal winning chances'
                    : 'Winning chances are proportional to the square root of stake'
                  }
                </p>
              </div>

              {/* Entry Fee */}
              <div className="space-y-2">
                <Label htmlFor="entry_fee">Entry Fee (APT)</Label>
                <Input
                  id="entry_fee"
                  type="number"
                  step="0.01"
                  min="0.01"
                  placeholder="0.1"
                  value={formData.entry_fee}
                  onChange={(e) => handleInputChange('entry_fee', parseFloat(e.target.value))}
                  required
                />
              </div>

              {/* Start Time */}
              <div className="space-y-2">
                <Label htmlFor="start_ts">Start Time</Label>
                <Input
                  id="start_ts"
                  type="datetime-local"
                  value={new Date(formData.start_ts * 1000).toISOString().slice(0, 16)}
                  onChange={(e) => handleInputChange('start_ts', Math.floor(new Date(e.target.value).getTime() / 1000))}
                  required
                />
              </div>

              {/* End Time */}
              <div className="space-y-2">
                <Label htmlFor="end_ts">End Time</Label>
                <Input
                  id="end_ts"
                  type="datetime-local"
                  value={new Date(formData.end_ts * 1000).toISOString().slice(0, 16)}
                  onChange={(e) => handleInputChange('end_ts', Math.floor(new Date(e.target.value).getTime() / 1000))}
                  required
                />
              </div>

              {/* Fee Basis Points */}
              <div className="space-y-2">
                <Label htmlFor="fee_bps">Platform Fee (%)</Label>
                <Input
                  id="fee_bps"
                  type="number"
                  min="0"
                  max="1000"
                  step="1"
                  placeholder="80"
                  value={formData.fee_bps / 100}
                  onChange={(e) => handleInputChange('fee_bps', parseFloat(e.target.value) * 100)}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Platform fee in percentage (default: 0.8%)
                </p>
              </div>

              {/* Beneficiary */}
              <div className="space-y-2">
                <Label htmlFor="beneficiary">Beneficiary Address</Label>
                <Input
                  id="beneficiary"
                  type="text"
                  placeholder="0x..."
                  value={formData.beneficiary}
                  onChange={(e) => handleInputChange('beneficiary', e.target.value)}
                  required
                />
                <p className="text-sm text-muted-foreground">
                  Address that will receive the platform fees
                </p>
              </div>

              {/* Submit Button */}
              <div className="pt-6">
                <Button
                  type="submit"
                  className="w-full"
                  size="lg"
                  disabled={isLoading}
                >
                  {isLoading ? (
                    <motion.div
                      animate={{ rotate: 360 }}
                      transition={{ duration: 1, repeat: Infinity, ease: "linear" }}
                      className="w-4 h-4 border-2 border-current border-t-transparent rounded-full mr-2"
                    />
                  ) : null}
                  {isLoading ? 'Creating Raffle...' : 'Create Raffle'}
                </Button>
              </div>
            </form>
          </Card>
        </motion.div>
      </main>
    </div>
  );
}

