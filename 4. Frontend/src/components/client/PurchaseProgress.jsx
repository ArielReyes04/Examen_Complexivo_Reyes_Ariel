import React from 'react';
import { Check } from 'lucide-react';
import { cn } from '../../utils/cn';

const STEPS = [
  { id: 'seats', label: 'Asientos' },
  { id: 'payment', label: 'Pago' },
  { id: 'confirmation', label: 'Confirmación' }
];

export default function PurchaseProgress({ currentStep, className = '' }) {
  const currentIndex = Math.max(STEPS.findIndex(step => step.id === currentStep), 0);

  return (
    <div className={cn('bg-slate-900 border border-slate-800 rounded-2xl p-4 md:p-5', className)}>
      <div className="flex items-center justify-between gap-3">
        {STEPS.map((step, index) => {
          const isCompleted = index < currentIndex;
          const isCurrent = index === currentIndex;

          return (
            <React.Fragment key={step.id}>
              <div className="flex items-center gap-3 min-w-0">
                <div
                  className={cn(
                    'w-8 h-8 rounded-full flex items-center justify-center text-xs font-bold border transition-colors shrink-0',
                    isCompleted && 'bg-emerald-500/20 text-emerald-400 border-emerald-500/40',
                    isCurrent && 'bg-cyan-500/20 text-cyan-400 border-cyan-500/40',
                    !isCompleted && !isCurrent && 'bg-slate-800 text-slate-500 border-slate-700'
                  )}
                >
                  {isCompleted ? <Check size={14} /> : index + 1}
                </div>
                <div className="min-w-0">
                  <p
                    className={cn(
                      'text-sm font-semibold truncate',
                      isCurrent ? 'text-slate-100' : 'text-slate-400'
                    )}
                  >
                    {step.label}
                  </p>
                </div>
              </div>

              {index < STEPS.length - 1 && (
                <div
                  className={cn(
                    'h-[2px] flex-1 rounded-full transition-colors',
                    index < currentIndex ? 'bg-emerald-500/50' : 'bg-slate-700'
                  )}
                />
              )}
            </React.Fragment>
          );
        })}
      </div>
    </div>
  );
}
