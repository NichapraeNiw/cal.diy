export function getLocationCustomLabel(
  locations: unknown,
  locationValue?: string | null
): string | undefined {
  if (!locationValue || !Array.isArray(locations)) return undefined;

  const matchedLocation = locations.find((entry) => {
    if (!entry || typeof entry !== "object") return false;
    const location = entry as {
      address?: string;
      link?: string;
      hostPhoneNumber?: string;
      customLabel?: string;
    };
    if (!location.customLabel?.trim()) return false;
    return [location.address, location.link, location.hostPhoneNumber]
      .filter(Boolean)
      .includes(locationValue);
  });

  if (!matchedLocation || typeof matchedLocation !== "object") return undefined;
  const customLabel = (matchedLocation as { customLabel?: string }).customLabel?.trim();
  return customLabel || undefined;
}
