import { ImageIcon } from "lucide-react";

export function CartThumb({ image, name, size = "h-20 w-20" }: { image: string | null; name: string; size?: string }) {
  return (
    <div
      className={`${size} shrink-0 overflow-hidden rounded-xl bg-gradient-to-br from-gold-100 to-gold-200 dark:from-gold-950 dark:to-neutral-900`}
    >
      {image ? (
        // eslint-disable-next-line @next/next/no-img-element
        <img src={image} alt={name} className="h-full w-full object-cover" />
      ) : (
        <div className="flex h-full w-full items-center justify-center">
          <ImageIcon className="h-6 w-6 text-gold-300" />
        </div>
      )}
    </div>
  );
}

export function SummaryRows({ totalItems, subtotal, total, format }: { totalItems: number; subtotal: number; total: number; format: (n: number) => string }) {
  return (
    <>
      <div className="mt-4 space-y-2 text-sm">
        <div className="flex justify-between text-slate-500 dark:text-neutral-400">
          <span>Items</span>
          <span>{totalItems}</span>
        </div>
        <div className="flex justify-between text-slate-600 dark:text-neutral-300">
          <span>Subtotal</span>
          <span>{format(subtotal)}</span>
        </div>
      </div>
      <div className="my-4 border-t border-slate-200 dark:border-neutral-800" />
      <div className="flex justify-between text-base font-bold text-slate-900 dark:text-white">
        <span>Total</span>
        
        <span>{format(total)}</span>
      </div>
    </>
  );
}
