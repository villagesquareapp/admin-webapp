"use client";

import { Spinner } from "flowbite-react";
import { Button } from "@/app/components/shared/Button";
import { PrivatePictureGrid, usePrivateLinks } from "@/app/components/shared/PrivateFiles";
import { getPurseDisputeFiles, getPurseVerificationFiles } from "@/app/api/purse";
import { words } from "../markets/marketV2Ui";

export const KIND_LABEL: Record<string, string> = {
  identity: "BVN or NIN",
  selfie: "Selfie",
  id_document: "ID document",
  address: "Proof of address",
  cac: "CAC document",
  director: "Director",
  pin_reset: "PIN reset selfie",
};

export const FAILURE_LABEL: Record<string, string> = {
  not_verified: "Couldn't verify",
  no_face: "No clear face",
  blurry: "Too blurry",
  name_mismatch: "Name doesn't match",
  under_age: "Under the minimum age",
  not_found: "Not found",
  business_name: "Business name doesn't match",
};

export const CHECK_KIND: Record<string, string> = {
  pause: "Purse paused",
  info_request: "Information asked for",
  payment: "Payment on check",
  over_limit: "Over the level limit",
};

export const kindLabel = (k?: string | null) => (k ? KIND_LABEL[k] ?? words(k) : "—");

// Selfie and documents of a Purse check: short-lived links, each opening logged.
export const VerificationFiles = ({ id, count }: { id: string; count: number }) => {
  const links = usePrivateLinks(() => getPurseVerificationFiles(id));
  if (!count) return <span className="text-xs text-darklink">No files</span>;
  return (
    <div className="flex flex-col gap-2">
      {links.data ? (
        <span className="text-xs text-darklink">Links expire in {links.secondsLeft}s</span>
      ) : (
        <Button size="xs" color="light" onClick={links.open} disabled={links.loading} className="self-start">
          {links.loading && <Spinner size="sm" light />}
          Open {count} file{count > 1 ? "s" : ""}
        </Button>
      )}
      {links.data && (
        <PrivatePictureGrid
          photos={links.data.files}
          title="Purse check"
          note={`Links expire in ${links.secondsLeft}s`}
          className="grid grid-cols-1 sm:grid-cols-2 gap-2"
        />
      )}
    </div>
  );
};

export const DisputeFiles = ({ id, total }: { id: string; total: number }) => {
  const links = usePrivateLinks(() => getPurseDisputeFiles(id));
  if (!total) return <span className="text-xs text-darklink">No photos were sent</span>;
  return (
    <div className="flex flex-col gap-2">
      {links.data ? (
        <span className="text-xs text-darklink">Links expire in {links.secondsLeft}s</span>
      ) : (
        <Button size="xs" color="light" onClick={links.open} disabled={links.loading} className="self-start">
          {links.loading && <Spinner size="sm" light />}
          Open {total} photo{total > 1 ? "s" : ""}
        </Button>
      )}
      {links.data && (
        <PrivatePictureGrid
          photos={links.data.files}
          title="Problem photos"
          note={`Links expire in ${links.secondsLeft}s`}
          className="grid grid-cols-2 sm:grid-cols-3 gap-2"
        />
      )}
    </div>
  );
};
