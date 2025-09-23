'use client';

import { useState } from 'react';
import { motion } from 'framer-motion';
import { Button } from '@/components/ui/button';
import { Dialog, DialogContent, DialogHeader, DialogTitle, DialogTrigger } from '@/components/ui/dialog';
import { useWallet } from '@aptos-labs/wallet-adapter-react';

interface WalletModalProps {
  children: React.ReactNode;
}

export function WalletModal({ children }: WalletModalProps) {
  const { connect, wallets } = useWallet();
  const [isOpen, setIsOpen] = useState(false);

  const handleWalletConnect = async (walletName: string) => {
    try {
      await connect(walletName);
      setIsOpen(false);
    } catch (error) {
      console.error('Wallet connection failed:', error);
    }
  };

  return (
    <Dialog open={isOpen} onOpenChange={setIsOpen}>
      <DialogTrigger asChild>
        {children}
      </DialogTrigger>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle>Connect Wallet</DialogTitle>
        </DialogHeader>
        <div className="space-y-3">
          {wallets.map((wallet) => (
            <motion.div
              key={wallet.name}
              whileHover={{ scale: 1.02 }}
              whileTap={{ scale: 0.98 }}
            >
              <Button
                onClick={() => handleWalletConnect(wallet.name)}
                variant="outline"
                className="w-full justify-start h-12"
                disabled={!wallet.readyState}
              >
                <div className="flex items-center space-x-3">
                  <img
                    src={wallet.icon}
                    alt={wallet.name}
                    className="w-6 h-6"
                  />
                  <div className="text-left">
                    <div className="font-medium">{wallet.name}</div>
                    <div className="text-xs text-muted-foreground">
                      {wallet.readyState === 'Installed' ? 'Ready' : 'Not Installed'}
                    </div>
                  </div>
                </div>
              </Button>
            </motion.div>
          ))}
          
          {wallets.length === 0 && (
            <div className="text-center py-8 text-muted-foreground">
              <p>No wallets detected</p>
              <p className="text-sm mt-2">
                Please install Petra or Martian wallet
              </p>
            </div>
          )}
        </div>
      </DialogContent>
    </Dialog>
  );
}

