import { render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ActivityCard } from "@/features/activities/activity-card";
import { buildDemoActivities } from "@/services/mock/data";

vi.mock("next/image", () => ({
  // eslint-disable-next-line @next/next/no-img-element, jsx-a11y/alt-text
  default: (props: Record<string, unknown>) => <img {...(props as object)} />,
}));

const activity = { ...buildDemoActivities()[0]!, distanceKm: 2.5 };

describe("ActivityCard", () => {
  it("renders key information and links to the detail page", () => {
    render(<ActivityCard activity={activity} />);
    expect(screen.getByRole("link", { name: activity.title })).toHaveAttribute("href", `/activities/${activity.id}`);
    expect(screen.getByText("₹100")).toBeInTheDocument();
    expect(screen.getByText("3 spots left")).toBeInTheDocument();
    expect(screen.getByText("2.5 km away")).toBeInTheDocument();
  });

  it("labels demo content", () => {
    render(<ActivityCard activity={activity} />);
    expect(screen.getByText("Demo")).toBeInTheDocument();
  });

  it("shows Full when no spots remain", () => {
    render(<ActivityCard activity={{ ...activity, participantCount: 6, maxParticipants: 6, isDemo: false }} />);
    expect(screen.getAllByText("Full").length).toBeGreaterThan(0);
    expect(screen.queryByText("Demo")).not.toBeInTheDocument();
  });
});

describe("ActivityCard without a search origin", () => {
  it("hides distance when unknown", () => {
    render(<ActivityCard activity={{ ...activity, distanceKm: null }} />);
    expect(screen.queryByText(/km away/)).not.toBeInTheDocument();
  });
});
