import { ClerkProviderWrapper } from "@/components/clerk-provider-wrapper";
import { EarlyAccessBanner } from "@/components/sprint/EarlyAccessBanner";

export default function SprintLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <ClerkProviderWrapper>
      <EarlyAccessBanner />
      {children}
    </ClerkProviderWrapper>
  );
}
