import ConfigRow from "../ConfigRow/ConfigRow";
import ConfigSection from "../ConfigSection/ConfigSection";
import type { ConfigResponse, StatusResponse } from "../../api/types";
import {
  LIVE_FEE_VENUES,
  feeSourceText,
  liveTakerFeeText,
  missingFeeCauseText,
  venueFeeLabel,
} from "../../lib/venueFees";
import { useState } from "react";

interface LiveVenueFeesProps {
  config: ConfigResponse;
  status: StatusResponse | null;
}

const LiveVenueFees = ({ config, status }: LiveVenueFeesProps) => {
  const [open, setOpen] = useState(true);
  const venueFees = status?.venue_fees ?? {};

  return (
    <ConfigSection title="Live venue fees" isOpen={open} onToggle={() => setOpen((value) => !value)}>
      <ConfigRow
        label="Hyperliquid wallet (fee lookup)"
        value={
          config.hl_wallet_configured
            ? config.hl_wallet_address || "configured"
            : "Not set — real HL fees stay unavailable"
        }
      />
      <ConfigRow
        label="Maker fees"
        value="No live venue source — maker is not shown as a live fee"
      />
      {LIVE_FEE_VENUES.map((venue) => {
        const item = venueFees[venue];
        const label = venueFeeLabel(venue);
        return (
          <div key={venue}>
            <ConfigRow label={`${label} live taker fee (per side)`} value={liveTakerFeeText(item)} />
            <ConfigRow label={`${label} fee source`} value={feeSourceText(item)} />
            <ConfigRow
              label={`${label} Settings fallback (not live)`}
              value={item?.config_fallback_taker_fee_per_side ?? "—"}
              unit={item ? "%" : undefined}
            />
            {venue === "lighter" && (
              <>
                <ConfigRow
                  label="Lighter symbols with a live fee"
                  value={item?.live_symbol_count ?? 0}
                />
                <ConfigRow
                  label="Lighter missing-symbol coverage"
                  value={
                    item?.missing_symbols && item.missing_symbols.length > 0
                      ? item.missing_symbols.join(", ")
                      : item?.missing_real_fee
                        ? `${item.missing_real_fee} last-pass legs`
                        : "None"
                  }
                />
              </>
            )}
            <ConfigRow
              label={`${label} missing-fee causes`}
              value={missingFeeCauseText(item)}
            />
            {item?.failure_detail ? (
              <ConfigRow label={`${label} fee fetch failure`} value={item.failure_detail} />
            ) : null}
          </div>
        );
      })}
    </ConfigSection>
  );
};

export default LiveVenueFees;
