import { format } from 'date-fns';
import { motion } from 'framer-motion';
import { MP, Transaction } from '../lib/types';

interface TransactionListProps {
  transactions: Transaction[];
  mps: MP[];
}

export default function TransactionList({ transactions, mps }: TransactionListProps) {
  const getMpDetails = (mpId: number) => {
    return mps.find(mp => mp.id === mpId);
  };

  return (
    <div className="space-y-4">
      {transactions.map((transaction, index) => {
        const mp = getMpDetails(transaction.mpId);
        return (
          <motion.div
            key={transaction.id}
            initial={{ opacity: 0, y: 20 }}
            animate={{ opacity: 1, y: 0 }}
            transition={{ delay: index * 0.1 }}
            className="bg-white rounded-lg shadow-lg p-6 hover:shadow-xl transition-shadow"
          >
            <div className="flex items-start space-x-4">
              {mp && (
                <div className="flex-shrink-0">
                  <img
                    src={mp.photoUrl}
                    alt={mp.name}
                    className="w-16 h-16 rounded-full object-cover"
                  />
                </div>
              )}
              <div className="flex-grow">
                <div className="flex justify-between items-start">
                  <div>
                    <h3 className="text-lg font-semibold">{transaction.description}</h3>
                    <p className="text-gray-600">{mp?.name} - {mp?.committee}</p>
                  </div>
                  <div className="text-right">
                    <p className="text-xl font-bold text-green-600">€{transaction.amount.toFixed(2)}</p>
                    <p className="text-sm text-gray-500">
                      {format(new Date(transaction.date), 'MMM d, yyyy')}
                    </p>
                  </div>
                </div>
                <div className="mt-4 grid grid-cols-2 gap-4">
                  <div>
                    <p className="text-sm font-medium text-gray-500">Goal</p>
                    <p className="text-gray-700">{transaction.goal}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Timeline</p>
                    <p className="text-gray-700">{transaction.timeline}</p>
                  </div>
                  <div>
                    <p className="text-sm font-medium text-gray-500">Company</p>
                    <p className="text-gray-700">{transaction.company}</p>
                  </div>
                </div>
              </div>
            </div>
          </motion.div>
        );
      })}
    </div>
  );
} 