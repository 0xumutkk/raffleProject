'use client';

import { motion } from 'framer-motion';
import { Card } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { RaffleInfo } from '@/lib/types';
import { RAFFLE_STATUS, RAFFLE_MODE } from '@/lib/aptos';
import { formatDistanceToNow } from 'date-fns';
import Link from 'next/link';

interface RaffleCardProps {
  raffle: RaffleInfo;
}

export function RaffleCard({ raffle }: RaffleCardProps) {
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

  const getModeText = (mode: number) => {
    switch (mode) {
      case RAFFLE_MODE.FIXED_FEE:
        return 'Fixed-Fee';
      case RAFFLE_MODE.SQRT_WEIGHTED:
        return 'Sqrt-Weighted';
      default:
        return 'Unknown';
    }
  };

  const formatAPT = (octas: string) => {
    return (parseInt(octas) / 100_000_000).toFixed(2);
  };

  const isActive = raffle.status === RAFFLE_STATUS.OPEN;
  const endTime = new Date(parseInt(raffle.config.end_ts) * 1000);
  const timeRemaining = formatDistanceToNow(endTime, { addSuffix: true });

  return (
    <motion.div
      whileHover={{ y: -4 }}
      transition={{ duration: 0.2 }}
    >
      <Card className="p-6 h-full flex flex-col">
        <div className="flex items-start justify-between mb-4">
          <div>
            <h3 className="font-semibold text-lg mb-1">
              Raffle #{raffle.id}
            </h3>
            <span className={`inline-flex items-center px-2.5 py-0.5 rounded-full text-xs font-medium ${getStatusColor(raffle.status)}`}>
              {getStatusText(raffle.status)}
            </span>
          </div>
          <div className="text-right">
            <div className="text-sm text-muted-foreground">Mode</div>
            <div className="font-medium">{getModeText(raffle.config.mode)}</div>
          </div>
        </div>

        <div className="space-y-3 mb-6 flex-1">
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Entry Fee</span>
            <span className="font-medium">{formatAPT(raffle.config.entry_fee)} APT</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Pot</span>
            <span className="font-medium text-lg">{formatAPT(raffle.pot)} APT</span>
          </div>
          
          <div className="flex justify-between">
            <span className="text-sm text-muted-foreground">Entrants</span>
            <span className="font-medium">{raffle.entrants_count}</span>
          </div>

          {isActive && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Ends</span>
              <span className="font-medium text-sm">{timeRemaining}</span>
            </div>
          )}

          {raffle.winner && (
            <div className="flex justify-between">
              <span className="text-sm text-muted-foreground">Winner</span>
              <span className="font-medium text-sm">
                {raffle.winner.slice(0, 6)}...{raffle.winner.slice(-4)}
              </span>
            </div>
          )}
        </div>

        <div className="pt-4 border-t">
          <Link href={`/raffle/${raffle.id}`}>
            <Button className="w-full" variant={isActive ? "default" : "outline"}>
              {isActive ? 'Enter Raffle' : 'View Details'}
            </Button>
          </Link>
        </div>
      </Card>
    </motion.div>
  );
}
