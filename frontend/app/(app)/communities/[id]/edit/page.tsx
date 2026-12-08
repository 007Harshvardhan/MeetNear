import { ChevronLeft } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Container } from "@/components/layout/container";
import { CommunityForm } from "@/features/communities/community-form";
import { fromCommunityInput } from "@/features/communities/community-schema";
import { requestCookieHeader } from "@/lib/session";
import { services } from "@/services";

export const metadata: Metadata = { title: "Edit community" };

type Props = { params: Promise<{ id: string }> };

export default async function EditCommunityPage({ params }: Props) {
  const { id } = await params;
  const cookieHeader = await requestCookieHeader();
  const [input, categories, cities] = await Promise.all([
    services.communities.editable(id, { cookieHeader }),
    services.catalog.categories(),
    services.account.cities(),
  ]);
  if (!input) notFound(); // not the organiser, or no such community

  return (
    <Container className="py-10 md:py-14">
      <Link href={`/communities/${id}`} className="inline-flex items-center gap-1 text-sm font-medium text-muted-foreground hover:text-foreground">
        <ChevronLeft className="size-4" aria-hidden /> Back to community
      </Link>
      <h1 className="mb-8 mt-4 text-3xl font-extrabold">Edit community</h1>
      <CommunityForm mode="edit" slug={id} categories={categories} cities={cities} initial={fromCommunityInput(input)} />
    </Container>
  );
}
