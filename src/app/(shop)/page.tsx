import Link from "next/link";
import { BadgeCheck, Headset, ShieldCheck, Sparkles, Truck } from "lucide-react";
import { CategoryGrid, ProductRow } from "./home-sections";

const sectionHeader = (title: string, subtitle: string, href: string) => (
  <div className="anim-fade-up mb-8 flex items-end justify-between">
    <div>
      <h2 className="text-2xl font-bold text-slate-900 dark:text-white">{title}</h2>
      <p className="mt-1 text-sm text-slate-500 dark:text-neutral-400">{subtitle}</p>
    </div>
    <Link href={href} className="text-sm font-semibold text-gold-600 hover:text-gold-500 dark:text-gold-400">
      View all
    </Link>
  </div>
);

const features = [
  { icon: Truck, title: "Fast Delivery", body: "Get your orders quickly and reliably.", tone: "bg-gold-500/10 text-gold-600 dark:text-gold-400" },
  { icon: ShieldCheck, title: "Secure Payment", body: "Your transactions are safe with us.", tone: "bg-emerald-500/10 text-emerald-600 dark:text-emerald-400" },
  { icon: BadgeCheck, title: "Quality Products", body: "Carefully vetted for lasting value.", tone: "bg-amber-500/10 text-amber-600 dark:text-amber-400" },
  { icon: Headset, title: "24/7 Support", body: "We're here whenever you need us.", tone: "bg-gold-700/10 text-gold-800 dark:text-gold-400" },
];

export default function HomePage() {
  return (
    <>
      <section className="relative overflow-hidden">
        <div className="absolute inset-0 -z-10 bg-gradient-to-br from-gold-600 via-gold-500 to-gold-800" />
        <div className="mx-auto max-w-7xl px-4 py-24 sm:px-6 lg:px-8 lg:py-32">
          <div className="anim-fade-up max-w-2xl">
            <span className="inline-flex items-center gap-2 rounded-full bg-white/15 px-4 py-1.5 text-xs font-semibold text-white backdrop-blur">
              <Sparkles className="h-3.5 w-3.5" /> New season, new essentials
            </span>
            <h1 className="mt-6 text-4xl font-bold tracking-tight text-white sm:text-5xl lg:text-6xl">
              Shop smarter with curated everyday essentials
            </h1>
            <p className="mt-5 max-w-xl text-lg text-gold-100">
              Discover thoughtfully sourced products across every category, delivered fast with quality you can trust.
            </p>
            <div className="mt-8 flex flex-wrap gap-4">
              <Link
                href="/products"
                className="rounded-full bg-white px-7 py-3 text-sm font-semibold text-gold-700 shadow-lg transition-transform hover:scale-105"
              >
                Shop Now
              </Link>
              <Link
                href="/products?sort=newest"
                className="rounded-full border border-white/40 px-7 py-3 text-sm font-semibold text-white transition-colors hover:bg-white/10"
              >
                New Arrivals
              </Link>
            </div>
          </div>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {sectionHeader("Shop by Category", "Find exactly what you're looking for", "/products")}
        <CategoryGrid />
      </section>

      <section className="mx-auto max-w-7xl px-4 pb-4 sm:px-6 lg:px-8">
        <div className="anim-fade-up overflow-hidden rounded-3xl bg-gradient-to-r from-amber-400 via-orange-400 to-rose-400 px-8 py-10 text-center shadow-lg sm:px-16">
          <h3 className="text-2xl font-bold text-white sm:text-3xl">Free shipping on your orders</h3>
          <p className="mt-2 text-sm text-amber-50">No code needed - just add items to your cart and check out.</p>
        </div>
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {sectionHeader("New Arrivals", "Freshly added to our catalog", "/products?sort=newest")}
        <ProductRow sort="newest" />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        {sectionHeader("Great Value Picks", "Quality essentials at the best prices", "/products?sort=price_asc")}
        <ProductRow sort="price_asc" />
      </section>

      <section className="mx-auto max-w-7xl px-4 py-16 sm:px-6 lg:px-8">
        <h2 className="anim-fade-up mb-8 text-center text-2xl font-bold text-slate-900 dark:text-white">Why Choose Us</h2>
        <div className="grid grid-cols-1 gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {features.map(({ icon: Icon, title, body, tone }) => (
            <div
              key={title}
              className="anim-fade-up rounded-2xl border border-slate-200 bg-white p-6 text-center shadow-sm dark:border-neutral-800 dark:bg-neutral-900"
            >
              <span className={`mx-auto flex h-12 w-12 items-center justify-center rounded-2xl ${tone}`}>
                <Icon className="h-6 w-6" />
              </span>
              <h3 className="mt-4 text-sm font-semibold text-slate-800 dark:text-neutral-100">{title}</h3>
              <p className="mt-1 text-xs text-slate-500 dark:text-neutral-400">{body}</p>
            </div>
          ))}
        </div>
      </section>
    </>
  );
}
