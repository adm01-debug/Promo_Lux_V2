import { Star } from "lucide-react";
import { CompanyOpenHours } from "@/components/lux/CompanyOpenHours";
import { CompanyReviewsList } from "@/components/lux/CompanyReviewsList";

export interface GmbSnapshot {
  open_hours: unknown;
  rating: number | null;
  review_count: number | null;
}

interface GoogleTabProps {
  gmbData: GmbSnapshot | null;
  companyId: string;
}

export const GoogleTab = ({ gmbData, companyId }: GoogleTabProps) => (
  <>
    {gmbData?.rating != null && (
      <div className="flex items-center gap-3 text-xs text-muted-foreground">
        <div className="flex items-center gap-1">
          <Star className="h-3.5 w-3.5 fill-warning text-warning" />
          <span className="font-mono text-foreground font-semibold">{gmbData.rating.toFixed(1)}</span>
        </div>
        {gmbData.review_count != null && (
          <span>· {gmbData.review_count} avaliações totais</span>
        )}
      </div>
    )}
    <CompanyOpenHours data={gmbData?.open_hours} />
    <div>
      <div className="text-xs font-medium text-foreground mb-2 flex items-center gap-1.5">
        <Star className="h-3 w-3 text-primary" /> Avaliações recentes
      </div>
      <CompanyReviewsList companyId={companyId} />
    </div>
  </>
);
