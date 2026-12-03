import Image from "next/image";
import Link from "next/link";
import type { Category } from "@/types/domain";

export function CategoryCard({ category }: { category: Category }) {
  return (
    <Link
      href={`/discover?cat=${category.slug}`}
      className="group relative block aspect-[4/5] overflow-hidden rounded-lg bg-surface-muted shadow-card transition-shadow hover:shadow-card-hover"
    >
      <Image
        src={category.imageUrl.replace("w=800", "w=480")}
        alt=""
        fill
        sizes="(min-width: 1024px) 200px, (min-width: 640px) 25vw, 45vw"
        className="object-cover transition-transform duration-500 ease-out-soft group-hover:scale-105"
      />
      <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-black/10 to-transparent" aria-hidden />
      <span className="absolute inset-x-0 bottom-0 p-3.5 font-display text-base font-bold text-white">{category.name}</span>
    </Link>
  );
}
