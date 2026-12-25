import { resolveProfileTheme } from "@calcom/features/profile/lib/profileTheme";
import { useRouterQuery } from "@calcom/lib/hooks/useRouterQuery";
import useTheme from "@calcom/lib/hooks/useTheme";
import { fireEvent, render, screen } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import UserPage from "./users-public-view";

vi.mock("@calcom/lib/constants", async () => {
  return await vi.importActual("@calcom/lib/constants");
});

vi.mock("@calcom/lib/hooks/useRouterQuery", () => ({
  useRouterQuery: vi.fn(),
}));

function mockedUserPageComponentProps(
  props: Partial<React.ComponentProps<typeof UserPage>>
): React.ComponentProps<typeof UserPage> {
  return {
    themeBasis: "dark",
    safeBio: "My Bio",
    bookingPolicyHtml: "<p>Policy content</p>",
    serviceCategories: [],
    profileTheme: resolveProfileTheme(),
    profile: {
      name: "John Doe",
      image: "john-profile-url",
      theme: "dark",
      brandColor: "red",
      darkBrandColor: "black",
      organization: {
        requestedSlug: "slug",
        slug: "slug",
        id: 1,
        brandColor: null,
        darkBrandColor: null,
        theme: null,
      },
      allowSEOIndexing: true,
      username: "john",
    },
    users: [
      {
        name: "John Doe",
        username: "john",
        avatarUrl: "john-user-url",
        bio: "",
        verified: false,
        profile: {
          upId: "1",
          id: 1,
          username: "john",
          organizationId: null,
          organization: null,
        },
      },
    ],
    markdownStrippedBio: "My Bio",
    eventTypes: [],
    isOrgSEOIndexable: false,
    ...props,
    entity: {
      considerUnpublished: false,
      ...(props.entity ?? null),
    },
  };
}

const eventTypeWithOptions = {
  id: 15,
  title: "Vanilla",
  length: 120,
  schedulingType: null,
  recurringEvent: null,
  slug: "vanilla",
  hidden: false,
  price: 6000,
  currency: "cad",
  lockTimeZoneToggleOnBookingPage: false,
  lockedTimeZone: null,
  requiresConfirmation: false,
  requiresBookerEmailVerification: false,
  canSendCalVideoTranscriptionEmails: false,
  seatsPerTimeSlot: null,
  metadata: {
    serviceOptions: [
      { id: "set", name: "Vanilla set", price: 6000, duration: 120 },
      { id: "bottom", name: "Vanilla set + bottom lashes", price: 7000, duration: 135 },
    ],
  },
  eventTypeImageUrl: null,
  descriptionAsSafeHTML: "<p>Classic and Natural</p>",
} satisfies React.ComponentProps<typeof UserPage>["eventTypes"][number];

describe("UserPage Component", () => {
  it("should render with no throw", async () => {
    const mockData = {
      props: mockedUserPageComponentProps({
        entity: {
          considerUnpublished: false,
          orgSlug: "org1",
        },
      }),
    };

    vi.mocked(useRouterQuery).mockReturnValue({
      uid: "uid",
    });

    expect(() => render(<UserPage {...mockData.props} />)).not.toThrow();
  });

  it("opens the booking policy modal from the View the Policy button", () => {
    vi.mocked(useRouterQuery).mockReturnValue({});

    render(
      <UserPage
        {...mockedUserPageComponentProps({
          bookingPolicyHtml: "<p>Please arrive 10 minutes early.</p>",
        })}
      />
    );

    expect(screen.queryByRole("dialog")).toBeNull();
    fireEvent.click(screen.getByTestId("view-policy-button"));

    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-labelledby")).toBe("policy-dialog-title");
    expect(screen.getByText("Please arrive 10 minutes early.")).toBeTruthy();
  });

  it("groups services by configured categories and formats durations in hours and minutes", () => {
    vi.mocked(useRouterQuery).mockReturnValue({});

    render(
      <UserPage
        {...mockedUserPageComponentProps({
          serviceCategories: [
            { id: "signature", name: "Signature", description: "Signature sets", icon: "⭐" },
            { id: "classic", name: "Classic", description: "Our classic sets", icon: "✨" },
          ],
          eventTypes: [
            {
              ...eventTypeWithOptions,
              id: 15,
              title: "Classic Lashes",
              slug: "classic-lashes",
              metadata: {
                ...eventTypeWithOptions.metadata,
                serviceCategoryId: "classic",
              },
            },
            {
              ...eventTypeWithOptions,
              id: 16,
              title: "Signature Lashes",
              slug: "signature-lashes",
              metadata: {
                ...eventTypeWithOptions.metadata,
                serviceCategoryId: "signature",
              },
            },
          ],
        })}
      />
    );

    const sections = screen.getAllByTestId("service-category-section");
    expect(sections).toHaveLength(2);
    expect(sections[0].textContent).toContain("Classic");
    expect(sections[1].textContent).toContain("Signature");
    expect(screen.getAllByText(/2 hr/).length).toBeGreaterThan(0);
  });

  it("shows service options on click and continues to booking with the selected option", () => {
    vi.mocked(useRouterQuery).mockReturnValue({});

    render(
      <UserPage
        {...mockedUserPageComponentProps({
          eventTypes: [eventTypeWithOptions],
        })}
      />
    );

    const eventLink = screen.getByTestId("event-type-link");
    expect(screen.queryByRole("dialog")).toBeNull();

    fireEvent.click(eventLink, { button: 0 });

    const dialog = screen.getByRole("dialog");
    expect(dialog.getAttribute("aria-labelledby")).toBe("event-options-title");

    const optionButtons = screen.getAllByTestId("service-option");
    expect(optionButtons).toHaveLength(2);
    expect(screen.getByTestId("service-option-continue").hasAttribute("disabled")).toBe(true);

    fireEvent.click(optionButtons[1]);

    const continueLink = screen.getByTestId("service-option-continue");
    expect(continueLink.tagName).toBe("A");
    const href = continueLink.getAttribute("href") ?? "";
    expect(href.startsWith("/john/vanilla?")).toBe(true);
    expect(href).toContain("option=bottom");
    expect(href).not.toContain("notes=");
  });
});
